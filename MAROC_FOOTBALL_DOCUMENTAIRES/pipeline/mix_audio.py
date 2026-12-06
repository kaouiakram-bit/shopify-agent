"""Mixage : lit de musique par blocs de scènes (fondus enchaînés) + atténuation sous la voix + normalisation.

Usage : python mix_audio.py timings.json narration_raw.wav cues.json out.wav
cues.json : [{"scenes": ["S01","S02"], "file": "chemin.mp3", "offset": 0}]
(les scènes de transition gap_Sxx suivent la scène qu'elles annoncent ; S01 inclut la carte-titre)
"""
import json, subprocess, sys
import numpy as np

SR = 48000
tim, narr_path, cues_path, out = sys.argv[1:5]
T = json.load(open(tim)); cues = json.load(open(cues_path))


def dec(path, ch=2, af="anull"):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-af", af, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch)


narr = dec(narr_path, 1)[:, 0]
N = len(narr)
bed = np.zeros((N, 2), np.float32)
owner = {}
for s in T["scenes"]:
    sid = s.get("next") if s["kind"] in ("chapter",) else s["id"]
    if s["kind"] == "title":
        sid = "S01"
    if s["kind"] == "outro":
        sid = T["scenes"][-2]["id"]
    owner.setdefault(sid, []).append((s["start"], s["end"]))
XF = 2.5
for c in cues:
    spans = [sp for sc in c["scenes"] for sp in owner.get(sc, [])]
    a, b = min(x[0] for x in spans), max(x[1] for x in spans)
    a0, b1 = max(0, a - XF / 2), min(N / SR, b + XF / 2)
    m = dec(c["file"], af="loudnorm=I=-16:TP=-2")
    m = m[int(c.get("offset", 0) * SR):]
    need = int((b1 - a0) * SR)
    while len(m) < need:  # boucle avec petit fondu si la piste est trop courte
        m = np.concatenate([m, m])
    m = m[:need].copy()
    f = int(XF * SR); ramp = np.linspace(0, 1, f, dtype=np.float32)[:, None]
    m[:f] *= ramp; m[-f:] *= ramp[::-1]
    i0 = int(a0 * SR); n = min(need, N - i0); bed[i0:i0 + n] += m[:n]

# enveloppe : voix présente -> musique basse ; cartes et silences -> musique plus présente
voice = np.zeros(N, np.float32)
for s in T["sentences"]:
    voice[int((s["start"] - 0.15) * SR):int((s["end"] + 0.25) * SR)] = 1
k = int(0.35 * SR); kern = np.ones(k, np.float32) / k
voice = np.convolve(voice, kern, mode="same")
gain = 10 ** ((-23 * voice + -11 * (1 - voice)) / 20)  # dB relatifs au niveau d'origine de la piste
bed *= gain[:, None]
mix = bed + narr[:, None] * 1.0
peak = np.abs(mix).max()
if peak > 0.98:
    mix *= 0.98 / peak
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), out], input=mix.astype(np.float32).tobytes(), check=True)
print("ok", N / SR)
