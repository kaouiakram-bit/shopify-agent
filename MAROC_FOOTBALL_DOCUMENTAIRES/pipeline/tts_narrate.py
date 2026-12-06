"""Narration phrase par phrase avec Chatterbox Multilingual (CPU).

Pour chaque phrase : jusqu'à N prises (graines différentes). Chaque prise est transcrite
par faster-whisper et notée (similarité texte attendu / texte entendu, débit plausible).
On garde la meilleure prise. Cache par empreinte du texte : une phrase modifiée seule
est régénérée.

Usage : python tts_narrate.py narration.tsv outdir [--scenes S01,S02] [--max-takes 3]
"""
import argparse, hashlib, json, os, sys, time
import numpy as np
import torch, torchaudio as ta
from rapidfuzz import fuzz

sys.path.insert(0, os.path.dirname(__file__))
from textnorm import for_tts, for_compare

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_REF = os.path.join(ROOT, "assets/voice/atlas_ref.wav")
GOOD = 90.0  # score au-delà duquel on n'essaie pas d'autre prise

ap = argparse.ArgumentParser()
ap.add_argument("tsv"); ap.add_argument("outdir")
ap.add_argument("--scenes", default="")
ap.add_argument("--max-takes", type=int, default=3)
ap.add_argument("--redo-below", type=float, default=0)
a = ap.parse_args()
os.makedirs(a.outdir, exist_ok=True)
torch.set_num_threads(os.cpu_count())

rows = [l.rstrip("\n").split("\t") for l in open(a.tsv, encoding="utf-8") if l.strip()]
if a.scenes:
    keep = set(a.scenes.split(","))
    rows = [r for r in rows if r[0] in keep]

from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
tts = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
tts.prepare_conditionals(VOICE_REF, exaggeration=0.45)
asr = WhisperModel("small", device="cpu", compute_type="int8")
SR = tts.sr


def trim(w, thr=0.01, pad=0.06):
    x = w.squeeze(0).numpy()
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return w
    s = max(0, idx[0] - int(pad * SR)); e = min(len(x), idx[-1] + int(pad * SR))
    return w[:, s:e]


def score(path, text):
    segs, _ = asr.transcribe(path, language="fr", beam_size=1)
    heard = " ".join(s.text for s in segs)
    ref, hyp = for_compare(text), for_compare(heard)
    sim = fuzz.ratio(ref, hyp)
    dur = ta.info(path).num_frames / SR
    cps = len(ref) / max(dur, 0.1)  # caractères/seconde
    pen = 0 if 11 <= cps <= 23 else 15  # débit anormal (bégaiement, coupure)
    return sim - pen, heard, dur, cps


manifest_path = os.path.join(a.outdir, "manifest.json")
manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}
t0 = time.time()
for i, (scene, text) in enumerate(rows):
    h = hashlib.sha1(text.encode()).hexdigest()[:10]
    best_path = os.path.join(a.outdir, f"{h}.wav")
    takes = []
    if h in manifest and os.path.exists(best_path):
        if manifest[h]["score"] >= a.redo_below:
            continue
        keep = os.path.join(a.outdir, f"{h}_prev.wav"); os.replace(best_path, keep)
        sc, heard, dur, cps = score(keep, text)  # re-note avec la normalisation actuelle
        takes.append(dict(file=keep, score=round(sc, 1), heard=heard.strip(), dur=round(dur, 2), cps=round(cps, 1)))
        if sc >= a.redo_below:
            os.replace(keep, best_path); manifest[h]["score"] = round(sc, 1); continue
    for k in range(a.max_takes):
        torch.manual_seed(1000 + 17 * k + i + (7919 if a.redo_below else 0))
        w = tts.generate(for_tts(text), language_id="fr", exaggeration=0.45,
                         cfg_weight=0.3, temperature=0.7)
        w = trim(w)
        p = os.path.join(a.outdir, f"{h}_t{k}.wav"); ta.save(p, w, SR)
        sc, heard, dur, cps = score(p, text)
        takes.append(dict(file=p, score=round(sc, 1), heard=heard.strip(), dur=round(dur, 2), cps=round(cps, 1)))
        if sc >= GOOD:
            break
    best = max(takes, key=lambda t: t["score"])
    os.replace(best["file"], best_path)
    for t in takes:
        if os.path.exists(t["file"]):
            os.remove(t["file"])
    manifest[h] = dict(scene=scene, text=text, file=os.path.basename(best_path), score=best["score"],
                       heard=best["heard"], dur=best["dur"], takes=len(takes),
                       all_scores=[t["score"] for t in takes])
    json.dump(manifest, open(manifest_path, "w"), ensure_ascii=False, indent=1)
    print(f"[{i+1}/{len(rows)}] {scene} score={best['score']} prises={len(takes)} dur={best['dur']}s "
          f"écoulé={time.time()-t0:.0f}s :: {text[:60]}", flush=True)
print("FIN", time.time() - t0)
