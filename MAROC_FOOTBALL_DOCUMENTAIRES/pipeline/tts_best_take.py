"""Generate narration and keep the best take, judged by speech recognition.

For each sentence of sentences.json:
  1. candidate takes = the take already in RAW_DIR (if any) + new takes (different seeds and
     settings) until one is good enough or --max-takes is reached;
  2. each take is transcribed by Whisper with word timings;
  3. the transcript prefix that best matches the script is kept: everything after it
     (Chatterbox sometimes adds babble at the end) and the silence before it are cut;
  4. the take with the lowest word error rate (WER) wins and is written to FINAL_DIR.
A sentence whose best WER stays above 0.35 is listed in the report as "to check by ear".

Usage: python tts_best_take.py sentences.json RAW_DIR FINAL_DIR REPORT.json [--max-takes 4]
"""
import argparse, json, os, time
import numpy as np
import soundfile as sf
import torch
import jiwer
from faster_whisper import WhisperModel

from asr_check import norm

HERE = os.path.dirname(os.path.abspath(__file__))
PROFILE = json.load(open(os.path.join(HERE, "..", "assets", "voice", "voice_profile.json")))
# settings tried in order for new takes: the channel profile first, then calmer variants
VARIANTS = [
    {"exaggeration": PROFILE["exaggeration"], "cfg_weight": PROFILE["cfg_weight"], "temperature": PROFILE["temperature"]},
    {"exaggeration": 0.4, "cfg_weight": 0.5, "temperature": 0.6},
    {"exaggeration": 0.4, "cfg_weight": 0.6, "temperature": 0.5},
    {"exaggeration": 0.35, "cfg_weight": 0.5, "temperature": 0.65},
    {"exaggeration": 0.45, "cfg_weight": 0.55, "temperature": 0.55},
]
GOOD = 0.12
CHECK = 0.35


def transcribe(asr, path):
    segs, _ = asr.transcribe(path, language="fr", beam_size=5, word_timestamps=True,
                             initial_prompt="Wydad, Casablanca, Al Ahly, Espérance, Caf, Radès, Kotoko, Kumasi")
    words = [w for s in segs for w in (s.words or [])]
    return words


def best_prefix(ref, words):
    """Return (wer, start_s, end_s, text) of the word prefix that best matches ref."""
    ref_n = norm(ref)
    best = (1.0 if not words else 9.9, 0.0, 0.0, "")
    for k in range(1, len(words) + 1):
        hyp = "".join(w.word for w in words[:k])
        hn = norm(hyp)
        if not hn:
            continue
        wer = jiwer.wer(ref_n, hn)
        if wer <= best[0]:
            best = (wer, words[0].start, words[k - 1].end, hyp.strip())
    return best


def trim(x, sr, start, end):
    a = max(0, int((start - 0.08) * sr))
    b = min(len(x), int((end + 0.22) * sr))
    y = x[a:b].copy()
    fade = int(0.03 * sr)
    if len(y) > 2 * fade:
        y[:fade] *= np.linspace(0, 1, fade)
        y[-fade:] *= np.linspace(1, 0, fade)
    return y


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sentences"); ap.add_argument("raw"); ap.add_argument("final"); ap.add_argument("report")
    ap.add_argument("--max-takes", type=int, default=4)
    ap.add_argument("--seed-offset", type=int, default=0, help="new seeds for a second pass on bad sentences")
    ap.add_argument("--asr", default="small", help="Whisper size used to judge takes (medium is stricter)")
    ap.add_argument("--only", default="", help="comma-separated sentence ids to redo")
    a = ap.parse_args()
    os.makedirs(a.raw, exist_ok=True); os.makedirs(a.final, exist_ok=True)
    rep = json.load(open(a.report)) if os.path.exists(a.report) else {}
    asr = WhisperModel(a.asr, device="cpu", compute_type="int8")
    tts = None
    torch.set_num_threads(os.cpu_count() or 4)
    for s in json.load(open(a.sentences)):
        stem = s["audio"]
        only = [x for x in a.only.split(",") if x]
        if only and s["id"] not in only:
            continue
        if not only and os.path.exists(f"{a.final}/{stem}.wav") and stem in rep:
            continue
        takes = []

        def consider(path, label):
            x, sr = sf.read(path, dtype="float32")
            words = transcribe(asr, path)
            wer, st, en, hyp = best_prefix(s["tts"], words)
            takes.append({"label": label, "wer": round(wer, 3), "hyp": hyp, "start": st, "end": en, "path": path, "sr": sr})
            print(s["id"], label, round(wer, 2), "|", hyp[:80], flush=True)
            return wer

        base = f"{a.raw}/{stem}.wav"
        best_wer = consider(base, "take0") if os.path.exists(base) else 9.9
        if only:  # second pass: earlier retakes compete again
            import glob
            for old in sorted(glob.glob(f"{a.raw}/{stem}_r*.wav")):
                best_wer = min(best_wer, consider(old, "old_" + os.path.basename(old)[len(stem) + 1:-4]))
        n = 0
        while best_wer > GOOD and n < a.max_takes:
            if tts is None:
                from chatterbox.mtl_tts import ChatterboxMultilingualTTS
                tts = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
            v = VARIANTS[n % len(VARIANTS)]
            torch.manual_seed(PROFILE["seed"] + 100 + n + a.seed_offset)
            t0 = time.time()
            with torch.inference_mode():
                wav = tts.generate(s["tts"], language_id="fr", **v)
            p = f"{a.raw}/{stem}_r{n+1}{'_o%d' % a.seed_offset if a.seed_offset else ''}.wav"
            sf.write(p, wav.squeeze().cpu().numpy(), tts.sr)
            w = consider(p, f"retake{n+1} ({time.time()-t0:.0f}s, {v})")
            best_wer = min(best_wer, w)
            n += 1
        b = min(takes, key=lambda t: t["wer"])
        x, sr = sf.read(b["path"], dtype="float32")
        y = trim(x, sr, b["start"], b["end"]) if b["end"] > 0 else x
        sf.write(f"{a.final}/{stem}.wav", y, sr)
        rep[stem] = {"id": s["id"], "ref": s["tts"], "chosen": b["label"], "wer": b["wer"], "hyp": b["hyp"],
                     "to_check": b["wer"] > CHECK, "takes": [{k: t[k] for k in ("label", "wer", "hyp")} for t in takes]}
        json.dump(rep, open(a.report, "w"), ensure_ascii=False, indent=1)
    bad = [v["id"] for v in rep.values() if v["to_check"]]
    print("DONE. to check by ear:", bad)


if __name__ == "__main__":
    main()
