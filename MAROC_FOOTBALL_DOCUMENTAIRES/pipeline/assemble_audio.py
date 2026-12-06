"""Assemble la narration (meilleures prises) en une piste continue + timings.json + sous-titres .srt.

- ralentissement léger (atempo) : Chatterbox parle vite, on ramène vers un débit documentaire
- pauses entre phrases, et entre scènes (cartes de chapitre)
Usage : python assemble_audio.py narration.tsv takes_dir out_dir [--tempo 0.9]
"""
import argparse, hashlib, json, os, subprocess, textwrap
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("tsv"); ap.add_argument("takes"); ap.add_argument("out")
ap.add_argument("--tempo", type=float, default=0.9)
ap.add_argument("--scenes", default="")
a = ap.parse_args()
SR = 48000
LEAD = 1.0            # silence au tout début
PAUSE = 0.6           # entre phrases
SCENE_GAP = 3.2       # carte de chapitre entre scènes
TITLE_GAP = 5.0       # carte-titre après la scène d'ouverture
TAIL = 6.0            # générique de fin


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af", f"atempo={a.tempo}",
                          "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


rows = [l.rstrip("\n").split("\t") for l in open(a.tsv, encoding="utf-8") if l.strip()]
if a.scenes:
    rows = [r for r in rows if r[0] in a.scenes.split(",")]
man = json.load(open(os.path.join(a.takes, "manifest.json")))
chunks, t = [np.zeros(int(LEAD * SR), np.float32)], LEAD
sentences, scenes = [], []
prev = None
for i, (scene, text) in enumerate(rows):
    if scene != prev:
        if prev is not None:
            gap = TITLE_GAP if prev == "S01" else SCENE_GAP
            scenes[-1]["end"] = t
            scenes.append(dict(id=f"gap_{scene}", kind="title" if prev == "S01" else "chapter",
                               next=scene, start=t, end=t + gap))
            chunks.append(np.zeros(int(gap * SR), np.float32)); t += gap
        scenes.append(dict(id=scene, kind="scene", start=t))
        prev = scene; k = 0
    h = hashlib.sha1(text.encode()).hexdigest()[:10]
    if h not in man:
        raise SystemExit(f"phrase non générée : {scene} {text}")
    y = load(os.path.join(a.takes, man[h]["file"]))
    sentences.append(dict(scene=scene, k=k, text=text, start=round(t, 3), end=round(t + len(y) / SR, 3)))
    chunks.append(y); t += len(y) / SR
    p = PAUSE + (0.25 if text.endswith(".") and len(text) > 90 else 0)
    chunks.append(np.zeros(int(p * SR), np.float32)); t += p
    k += 1
scenes[-1]["end"] = t
scenes.append(dict(id="outro", kind="outro", start=t, end=t + TAIL))
chunks.append(np.zeros(int(TAIL * SR), np.float32)); t += TAIL

os.makedirs(a.out, exist_ok=True)
pcm = np.concatenate(chunks)
pcm = np.clip(pcm, -1, 1)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                os.path.join(a.out, "narration_raw.wav")], input=pcm.tobytes(), check=True)
json.dump(dict(duration=t, scenes=scenes, sentences=sentences), open(os.path.join(a.out, "timings.json"), "w"),
          ensure_ascii=False, indent=1)


def ts(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


cues = []
for s in sentences:
    lines = textwrap.wrap(s["text"], 42)
    groups = [lines[i:i + 2] for i in range(0, len(lines), 2)]
    total = sum(len(" ".join(g)) for g in groups); t0 = s["start"]; dur = s["end"] - s["start"]
    for g in groups:
        d = dur * len(" ".join(g)) / total
        cues.append((t0, t0 + d, "\n".join(g))); t0 += d
with open(os.path.join(a.out, "sous_titres_fr.srt"), "w", encoding="utf-8") as f:
    for i, (b, e, txt) in enumerate(cues, 1):
        f.write(f"{i}\n{ts(b)} --> {ts(e)}\n{txt}\n\n")
print(f"durée totale {t/60:.2f} min, {len(sentences)} phrases, {len(cues)} sous-titres")
