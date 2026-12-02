"""Bonbons à la caisse — SFX + musique synthétisés en code, cues partagés avec la vidéo, mixage -14 LUFS.
Sorties : public/sfx/*.wav, public/music_gen.wav, public/mix.wav, src/cues.json
"""
import json, os, subprocess
import numpy as np
from scipy import signal
import pyloudnorm as pyln

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
rng = np.random.default_rng(202)
T = json.load(open(os.path.join(ROOT, "src", "timings.json"), encoding="utf-8"))
P = lambda *a: os.path.join(ROOT, *a)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def save(path, x):
    x = np.asarray(x, np.float32)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "pcm_s16le", path], input=x.tobytes(), check=True)


def env(n, a, d, curve=4.0):
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-curve * np.maximum(t - a, 0) / max(d, 1e-4))


def norm(x, peak=1.0):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def bp(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


def sweep(f, n):
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


# ---------------------------------------------------------------- SFX
def sfx_whoosh(d=0.55):
    n = int(d * SR)
    f, t, Z = signal.stft(rng.standard_normal(n), SR, nperseg=1024)
    prog = np.clip(t / d, 0, 1)
    centre = 250 * (5000 / 250) ** (prog ** 1.4)
    mask = np.exp(-0.5 * ((np.log(f[:, None] + 1) - np.log(centre[None, :])) / 0.45) ** 2)
    _, y = signal.istft(Z * mask, SR, nperseg=1024)
    y = y[:n]
    tt = np.arange(n) / SR
    shape = np.where(tt < 0.85 * d, (tt / (0.85 * d)) ** 2, np.exp(-(tt - 0.85 * d) / 0.03))
    return norm(y * shape)


def sfx_tick():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return norm(hp(rng.standard_normal(n), 2500) * np.exp(-t / 0.0025) + np.sin(2 * np.pi * 3100 * t) * np.exp(-t / 0.008) * 0.6)


def sfx_impact():
    n = int(1.1 * SR); t = np.arange(n) / SR
    sub = sweep(38 + 85 * np.exp(-t / 0.07), n) * np.exp(-t / 0.38)
    sub = np.tanh(sub * 2.2) / np.tanh(2.2)
    body = lp(rng.standard_normal(n), 900) * np.exp(-t / 0.06) * 1.6
    crack = hp(rng.standard_normal(n), 3000) * np.exp(-t / 0.012) * 0.5
    tail = lp(rng.standard_normal(n), 300) * np.exp(-t / 0.35) * 0.25
    return norm(sub + body + crack + tail)


def sfx_pop(f0=380, f1=1280):
    n = int(0.16 * SR); t = np.arange(n) / SR
    y = sweep(f0 + (f1 - f0) * (1 - np.exp(-t / 0.02)), n) * env(n, 0.002, 0.05, 3)
    return norm(y + hp(rng.standard_normal(n), 4000) * np.exp(-t / 0.003) * 0.3)


def sfx_glitch(d=0.42):
    n = int(d * SR); y = np.zeros(n); pos = 0
    while pos < n:
        seg = int(rng.uniform(0.008, 0.045) * SR); kind = rng.integers(0, 4); tt = np.arange(seg) / SR
        if kind == 0: s = np.sign(np.sin(2 * np.pi * rng.uniform(200, 2400) * tt))
        elif kind == 1:
            hold = max(1, int(rng.uniform(20, 200))); s = np.repeat(rng.uniform(-1, 1, seg // hold + 1), hold)[:seg]
        elif kind == 2: s = np.zeros(seg)
        else: s = np.round(rng.standard_normal(seg) * 3) / 3
        y[pos:pos + seg] = s[: n - pos] * rng.uniform(0.4, 1.0); pos += seg
    y = hp(y, 150); y *= np.minimum(1, (n - np.arange(n)) / (0.03 * SR))
    return norm(y)


def bell(freqs, n, t0=0.0, dec=0.5):
    t = np.arange(n) / SR; t2 = np.maximum(t - t0, 0); g = (t >= t0).astype(float); y = np.zeros(n)
    for i, (fr, a) in enumerate(freqs):
        y += a * np.sin(2 * np.pi * fr * t2) * np.exp(-t2 / (dec / (1 + i * 0.4)))
    return y * g


def sfx_ding():
    n = int(1.4 * SR); t = np.arange(n) / SR
    ka = bp(rng.standard_normal(n), 1500, 6000) * np.exp(-t / 0.012) * 0.9
    ka2 = np.roll(bp(rng.standard_normal(n), 2000, 7000) * np.exp(-t / 0.01) * 0.6, int(0.045 * SR))
    b = bell([(1760, 1.0), (2217, 0.55), (3520, 0.45), (4186, 0.3), (5274, 0.2)], n, 0.07, 0.55)
    jingle = hp(rng.standard_normal(n), 6000) * np.exp(-np.maximum(t - 0.07, 0) / 0.12) * (t > 0.07) * 0.15
    return norm(ka + ka2 + b * 0.7 + jingle)


def sfx_riser(d):
    n = int(d * SR); t = np.arange(n) / SR; p = t / d
    f, tt, Z = signal.stft(rng.standard_normal(n), SR, nperseg=1024)
    centre = 400 * (7000 / 400) ** (np.clip(tt / d, 0, 1) ** 1.6)
    mask = np.exp(-0.5 * ((np.log(f[:, None] + 1) - np.log(centre[None, :])) / 0.5) ** 2)
    _, nz = signal.istft(Z * mask, SR, nperseg=1024); nz = nz[:n]
    tone = sweep(110 * (8 ** p ** 1.3), n) * 0.5 + sweep(110 * 1.5 * (8 ** p ** 1.3), n) * 0.25
    trem = 0.75 + 0.25 * np.sin(2 * np.pi * (4 + 18 * p) * t)
    y = (norm(nz) * 0.8 + tone) * (p ** 2.2) * trem
    y[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
    return norm(y)


def sfx_scratch():
    """record scratch : boucle musicale lue avant/arrière à vitesse variable"""
    src_n = int(1.0 * SR); st = np.arange(src_n) / SR
    src = sum(np.sign(np.sin(2 * np.pi * f * st)) for f in (220, 277, 330)) + lp(rng.standard_normal(src_n), 3000) * 0.6
    d = 0.42; n = int(d * SR); t = np.arange(n) / SR
    speed = np.where(t < 0.16, 2.6 * np.sin(np.pi * t / 0.16), -2.2 * np.sin(np.pi * (t - 0.16) / 0.26))
    pos = np.clip(0.3 * SR + np.cumsum(speed), 0, src_n - 1).astype(int)
    y = src[pos] * np.abs(speed) / 2.6
    y = bp(y, 300, 5000) + hp(rng.standard_normal(n), 2000) * 0.15 * np.abs(speed) / 2.6
    return norm(y * np.minimum(1, (n - np.arange(n)) / (0.02 * SR)))


def sfx_chime(big=False):
    notes = [1046.5, 1318.5, 1568.0] + ([2093.0] if big else [])
    n = int((1.3 if big else 0.9) * SR); y = np.zeros(n)
    for i, fr in enumerate(notes):
        y += bell([(fr, 1.0), (fr * 2.01, 0.35), (fr * 3.02, 0.12)], n, i * 0.065, 0.45 if big else 0.32)
    return norm(y)


def sfx_sparkle(d=0.7):
    n = int(d * SR); y = np.zeros(n)
    for _ in range(26):
        i = int(rng.uniform(0, d * 0.75) * SR); fr = rng.uniform(3000, 8500); m = int(0.06 * SR)
        tt = np.arange(m) / SR; blip = np.sin(2 * np.pi * fr * tt) * np.exp(-tt / 0.018) * rng.uniform(0.3, 1)
        j = min(n, i + m); y[i:j] += blip[: j - i]
    return norm(y * np.linspace(1, 0.3, n))


def sfx_clack():
    n = int(0.25 * SR); t = np.arange(n) / SR
    snap = bp(rng.standard_normal(n), 800, 5000) * np.exp(-t / 0.006)
    thump = np.sin(2 * np.pi * 130 * t) * np.exp(-t / 0.05) * 0.9
    snap2 = np.roll(bp(rng.standard_normal(n), 1500, 6000) * np.exp(-t / 0.004) * 0.5, int(0.03 * SR))
    return norm(snap + thump + snap2)


def sfx_drip():
    n = int(0.22 * SR); t = np.arange(n) / SR
    return norm(sweep(1500 * np.exp(-t / 0.05) + 380, n) * env(n, 0.003, 0.08, 3))


SFX = {"whoosh": sfx_whoosh(), "whooshShort": sfx_whoosh(0.3), "tick": sfx_tick(), "impact": sfx_impact(),
       "pop": sfx_pop(), "popHigh": sfx_pop(900, 2600), "glitch": sfx_glitch(), "glitchShort": sfx_glitch(0.2),
       "ding": sfx_ding(), "scratch": sfx_scratch(), "chime": sfx_chime(), "chimeBig": sfx_chime(True),
       "sparkle": sfx_sparkle(), "clack": sfx_clack(), "drip": sfx_drip()}
os.makedirs(P("public", "sfx"), exist_ok=True)
for k, v in SFX.items():
    save(P("public", "sfx", f"{k}.wav"), v * 0.9)

# ---------------------------------------------------------------- CUES (source unique vidéo + son)
S = {s["id"]: s for s in T["scenes"]}
w = lambda sid, ci, wi=0: S[sid]["chunks"][ci]["words"][wi]["t"]
ce = lambda sid, ci: S[sid]["chunks"][ci]["end"]
sdur = lambda sid: S[sid]["duration"] + T["gap"]

ev = {
    "hook": {"kid": w("hook", 0, 2), "zoomRack": w("hook", 1, 0), "hasard": w("hook", 1, 3), "prevu": w("hook", 2, 1)},
    "piege": {"candy": w("piege", 0, 2), "adult": w("piege", 1, 0), "adultEye": w("piege", 1, 3), "kidIn": w("piege", 2, 0),
              "kidEye": w("piege", 2, 2), "wait": w("piege", 3, 0), "rien": w("piege", 3, 5), "wink": w("piege", 3, 6) + 0.2,
              "stamp": ce("piege", 3), "freeze": w("piege", 4, 0), "slots": w("piege", 4, 4), "pire": w("piege", 5, 4)},
    "pourquoi": {"voit": w("pourquoi", 0, 1), "veut": w("pourquoi", 1, 1), "demande": w("pourquoi", 2, 1), "toi": w("pourquoi", 3, 0),
                 "fatigue": w("pourquoi", 3, 2), "oui": w("pourquoi", 4, 3), "efficace": w("pourquoi", 5, 0),
                 "wtf": w("pourquoi", 6, 1), "interdit": w("pourquoi", 6, 3), "malbouffe": w("pourquoi", 6, 5),
                 "magasins": w("pourquoi", 7, 5)},
    "autres": {"cereal": w("autres", 1, 1), "mascot": w("autres", 1, 3), "bas": w("autres", 2, 4), "spot": w("autres", 3, 0),
               "file": w("autres", 4, 1), "serp": w("autres", 4, 3), "bordee": w("autres", 5, 0), "bonbons": w("autres", 5, 2),
               "plus": w("autres", 6, 0), "attends": w("autres", 6, 2), "voit": w("autres", 7, 3)},
    "parade": {"tip1": w("parade", 1, 0), "check1": w("parade", 1, 4), "sub1": w("parade", 2, 0), "tip2": w("parade", 3, 0),
               "check2": w("parade", 4, 2), "tip3": w("parade", 5, 1), "check3": w("parade", 5, 5)},
    "cta": {"detail": w("cta", 0, 4), "arrow": w("cta", 1, 0), "btn": w("cta", 2, 0), "cal": w("cta", 3, 0)},
}
e = ev["piege"]; e["count1"] = e["stamp"] + 0.35
e = ev["autres"]; e["count2"] = e["bas"] + 0.3
e = ev["parade"]; e["cashier"] = e["tip2"] + 0.35
e = ev["cta"]; e["tap"] = e["btn"] + 0.6; e["morph"] = sdur("cta") - 0.40

cues = []
cue = lambda sid, t, name, db=0.0: cues.append((S[sid]["start"] + t, name, db))
riser = []  # (début absolu, durée, gain)
R = lambda sid, a, b, db=-6: riser.append((S[sid]["start"] + a, b - a, db))

e = ev["hook"]
cue("hook", e["kid"] - 0.1, "whooshShort", -6); cue("hook", e["kid"], "impact", 0); cue("hook", e["kid"], "glitchShort", -8)
cue("hook", e["zoomRack"] - 0.08, "whoosh", -3)
cue("hook", e["hasard"], "pop", -3)
cue("hook", e["prevu"], "scratch", -1); cue("hook", e["prevu"] + 0.02, "impact", -6)
e = ev["piege"]
cue("piege", -0.12, "whoosh", -4)
for i in range(6): cue("piege", e["candy"] + i * 0.06, "pop", -8 - i)
cue("piege", e["adult"] - 0.05, "whooshShort", -5)
cue("piege", e["adultEye"], "tick", -2); cue("piege", e["adultEye"] + 0.05, "glitchShort", -10)
cue("piege", e["kidIn"] - 0.05, "whooshShort", -5)
cue("piege", e["kidEye"], "ding", -4); cue("piege", e["kidEye"], "sparkle", -6)
for i in range(6): cue("piege", e["wait"] + i * 0.18, "tick", -10)
cue("piege", e["rien"] - 0.1, "pop", -6)
cue("piege", e["wink"], "sparkle", -4)
cue("piege", e["stamp"], "impact", 0)
cue("piege", e["count1"], "chime", -3)
cue("piege", e["freeze"], "tick", -2)
R("piege", e["freeze"], e["pire"], -6)
cue("piege", e["slots"], "impact", -8)
cue("piege", e["pire"], "impact", 0); cue("piege", e["pire"], "glitch", -6)
e = ev["pourquoi"]
cue("pourquoi", -0.12, "whoosh", -4)
cue("pourquoi", e["voit"], "pop", -2); cue("pourquoi", e["veut"], "pop", -2); cue("pourquoi", e["demande"], "pop", -1)
cue("pourquoi", e["toi"], "whooshShort", -6)
for i in range(5): cue("pourquoi", e["fatigue"] + i * 0.07, "tick", -6 - i)
cue("pourquoi", e["oui"], "ding", -3)
R("pourquoi", e["efficace"], e["wtf"], -5)
cue("pourquoi", e["wtf"], "scratch", 0)
cue("pourquoi", e["interdit"], "impact", 0)
cue("pourquoi", e["malbouffe"], "glitchShort", -6); cue("pourquoi", e["malbouffe"], "pop", -4)
cue("pourquoi", e["magasins"], "pop", -4)
e = ev["autres"]
cue("autres", -0.12, "whoosh", -4)
cue("autres", 0.1, "impact", -4)
cue("autres", e["cereal"] - 0.05, "whooshShort", -4)
cue("autres", e["mascot"], "pop", -2); cue("autres", e["mascot"] + 0.12, "popHigh", -8)
cue("autres", e["bas"], "tick", -2)
cue("autres", e["count2"], "chime", -3)
R("autres", e["spot"] - 0.2, e["serp"], -5)
k, tt = 0, e["spot"]
while tt < e["serp"] - 0.05:
    cue("autres", tt, "tick", -10); k += 1; tt += max(0.05, 0.22 - k * 0.025)
cue("autres", e["serp"], "impact", -3); cue("autres", e["serp"], "chimeBig", -1); cue("autres", e["serp"], "sparkle", -3)
for i in range(8): cue("autres", e["bordee"] + i * 0.06, "pop", -9)
cue("autres", e["bonbons"], "tick", -3)
for i in range(7): cue("autres", e["attends"] + i * 0.14, "tick", -8)
cue("autres", e["voit"], "drip", -4); cue("autres", e["voit"] + 0.4, "drip", -6)
e = ev["parade"]
cue("parade", -0.12, "whoosh", -4)
cue("parade", 0.08, "ding", -6); cue("parade", 0.08, "sparkle", -8)
for k in ["tip1", "tip2", "tip3"]: cue("parade", e[k] - 0.05, "whooshShort", -5)
for k in ["check1", "check2", "check3"]:
    cue("parade", e[k], "tick", -1); cue("parade", e[k] + 0.03, "ding", -2)
cue("parade", e["sub1"], "pop", -6)
cue("parade", e["cashier"], "pop", -6)
cue("parade", e["check3"] + 0.1, "sparkle", -4); cue("parade", e["check3"] + 0.2, "drip", -6)
e = ev["cta"]
cue("cta", -0.12, "whooshShort", -4)
cue("cta", e["detail"], "popHigh", -5)
cue("cta", e["arrow"], "whooshShort", -4); cue("cta", e["arrow"] + 0.05, "pop", -3)
cue("cta", e["btn"], "pop", -2)
cue("cta", e["tap"], "tick", -1); cue("cta", e["tap"] + 0.03, "ding", -7)
for i in range(4): cue("cta", e["cal"] + i * 0.1, "tick", -7)
cue("cta", e["morph"] - 0.12, "whoosh", -3)

json.dump({"ev": ev, "cascadeStep": 0.13, "fall": 0.5}, open(P("src", "cues.json"), "w"), indent=1)

# ---------------------------------------------------------------- VOIX
TOTAL = T["total"]
N = int(np.ceil(TOTAL * SR))
if T["voiceOverride"]:
    voice = load(P("public", "voix.mp3"))[:N]; voice = np.pad(voice, (0, max(0, N - len(voice))))
else:
    voice = np.zeros(N)
    for s in T["scenes"]:
        x = load(P("public", s["file"])); i = int(s["start"] * SR)
        voice[i:i + len(x)] += x[: N - i]
meter = pyln.Meter(SR)


def compress(x, thr_db=-24, ratio=3.0, att=0.004, relt=0.09):
    w8 = int(0.008 * SR)
    rms = np.sqrt(np.convolve(x * x, np.ones(w8) / w8, mode="same") + 1e-12)
    gr_db = np.minimum(0, (thr_db - 20 * np.log10(rms)) * (1 - 1 / ratio))
    out = np.empty_like(gr_db); a, r = np.exp(-1 / (att * SR)), np.exp(-1 / (relt * SR)); cur = 0.0
    for i in range(0, len(gr_db), 16):
        tg = gr_db[i:i + 16].min(); c = a if tg < cur else r
        cur = tg + (cur - tg) * c ** 16; out[i:i + 16] = cur
    return x * 10 ** (out / 20)


voice = hp(voice, 80)
voice = compress(voice / (np.abs(voice).max() + 1e-9), thr_db=-22, ratio=3.0)
voice = pyln.normalize.loudness(voice, meter.integrated_loudness(voice), -16.0)
LV = -16.0

# ---------------------------------------------------------------- MUSIQUE (tension -> soulagement -> tension)
relief0 = S["parade"]["start"] - 0.1
relief1 = S["cta"]["start"]
if os.path.exists(P("public", "music.mp3")):
    music = load(P("public", "music.mp3")); music = np.tile(music, int(np.ceil(N / len(music))))[:N]
else:
    BEAT = 60 / 90; t = np.arange(N) / SR; A1 = 55.0
    tense = [(0, [0, 3, 7]), (-4, [0, 4, 7]), (5, [0, 3, 7]), (7, [0, 4, 7])]   # Am F Dm E
    bright = [(3, [0, 4, 7]), (-2, [0, 4, 7]), (0, [0, 3, 7]), (-4, [0, 4, 7])]  # C G Am F
    bar = 4 * BEAT
    chord_at = lambda st: (bright if relief0 <= st < relief1 else tense)[int(st // bar) % 4]
    bass = np.zeros(N); pad = np.zeros(N); arp = np.zeros(N)
    step = BEAT / 2; k = 0
    while True:
        st = k * step; i = int(st * SR)
        if i >= N: break
        semi, iv = chord_at(st); f = A1 * 2 ** (semi / 12); n = int(step * SR); tt = np.arange(n) / SR
        note = (0.8 * np.sin(2 * np.pi * f * tt) + 0.35 * (2 * ((f * tt) % 1) - 1)) * env(n, 0.004, step * 0.9, 3.0) * (1.0 if k % 2 == 0 else 0.7)
        j = min(N, i + n); bass[i:j] += note[: j - i]
        if relief0 <= st < relief1:  # arpège lumineux pendant la parade
            fa = 440 * 2 ** ((semi + iv[k % 3] + 12 * (k % 2)) / 12)
            pl = np.sin(2 * np.pi * fa * tt) * env(n, 0.002, 0.18, 3) + 0.3 * np.sin(4 * np.pi * fa * tt) * env(n, 0.002, 0.08, 3)
            arp[i:j] += pl[: j - i]
        k += 1
    bass = lp(bass, 260, 4)
    b = 0
    while b * bar < TOTAL:
        st = b * bar; semi, iv = chord_at(st); root = 110 * 2 ** (semi / 12); n = int((bar + 0.6) * SR); i = int(st * SR)
        tt = np.arange(n) / SR; chord = np.zeros(n)
        for v in iv:
            for det in (-0.12, 0.0, 0.11):
                ff = root * 2 ** ((v + det) / 12); chord += 2 * ((ff * tt + rng.uniform()) % 1) - 1
        e_ = np.minimum(tt / 0.4, 1) * np.clip((bar + 0.6 - tt) / 0.6, 0, 1)
        j = min(N, i + n); pad[i:j] += (chord * e_)[: j - i]; b += 1
    bright_mask = ((t >= relief0) & (t < relief1)).astype(float)
    bright_mask = np.convolve(bright_mask, np.ones(int(0.2 * SR)) / int(0.2 * SR), mode="same")
    pad = lp(pad, 700, 4) * (1 - bright_mask) + lp(pad, 2200, 4) * bright_mask * 0.8
    kick = np.zeros(N); clock = np.zeros(N)
    kk = sfx_impact()[: int(0.35 * SR)] * env(int(0.35 * SR), 0.001, 0.12, 3); tk = sfx_tick()
    bb = 0
    while bb * BEAT < TOTAL:
        i = int(bb * BEAT * SR)
        if bb % 2 == 0: j = min(N, i + len(kk)); kick[i:j] += kk[: j - i]
        i2 = int((bb + 0.5) * BEAT * SR)
        if i2 < N: j = min(N, i2 + len(tk)); clock[i2:j] += tk[: j - i2] * 0.5
        bb += 1
    pump = 0.55 + 0.45 * np.minimum(((t % BEAT) / BEAT) / 0.35, 1)
    music = hp(bass + pad * 0.16 * pump + kick * 0.35 + lp(clock, 5000) * 0.08 + lp(arp, 6000) * 0.10, 30)
    save(P("public", "music_gen.wav"), norm(music, 0.8))

# ralentis / suspense : musique étouffée ; moment WTF : musique coupée net
def window(a, b, fade=0.08):
    x = np.zeros(N); i, j = int(a * SR), int(b * SR); x[i:j] = 1
    k = int(fade * SR); return np.convolve(x, np.ones(k) / k, mode="same")


muffle = np.zeros(N)
for (sid, a, b) in [("piege", "freeze", "pire"), ("autres", "spot", "serp"), ("pourquoi", "efficace", "wtf")]:
    muffle = np.maximum(muffle, window(S[sid]["start"] + ev[sid][a], S[sid]["start"] + ev[sid][b]))
music = music * (1 - muffle) + lp(music, 380, 2) * muffle * 1.3
wtf = S["pourquoi"]["start"] + ev["pourquoi"]["wtf"]
music *= 1 - window(wtf + 0.05, S["pourquoi"]["start"] + ev["pourquoi"]["interdit"], 0.03) * 0.92

music = pyln.normalize.loudness(music, meter.integrated_loudness(music), LV - 18)
venv = np.convolve(np.abs(voice), np.ones(int(0.03 * SR)) / int(0.03 * SR), mode="same")
active = (venv > 10 ** (-40 / 20)).astype(float)
duck = np.zeros(N); a_up, a_dn = np.exp(-1 / (0.04 * SR)), np.exp(-1 / (0.30 * SR)); g = 0.0
for i in range(0, N, 64):
    tgt = active[i]; coef = a_up if tgt > g else a_dn; g = tgt + (g - tgt) * coef ** 64; duck[i:i + 64] = g
music_d = music * 10 ** (-6 * duck / 20)  # -18 dB hors parole, -24 dB sous la voix

# ---------------------------------------------------------------- SFX bus
sfx_bus = np.zeros(N)
def place(x, tc):
    i = int(round(tc * SR))
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x)); sfx_bus[i:j] += x[: j - i]
for (tc, name, db) in cues:
    place(SFX[name] * 10 ** ((-12 + db) / 20), tc)
for (tc, d, db) in riser:
    place(sfx_riser(d) * 10 ** ((-12 + db) / 20), tc)

mix = voice + music_d + sfx_bus
ceil = 10 ** (-1.2 / 20)


def limit(x):
    up = signal.resample_poly(x, 4, 1)
    pk = np.abs(up).reshape(-1, 4).max(axis=1)[: len(x)]
    la = int(0.005 * SR)
    pk = np.lib.stride_tricks.sliding_window_view(np.pad(pk, (0, la)), la + 1).max(axis=1)
    gr = np.minimum(1, ceil / (pk + 1e-9)); rel = np.exp(-1 / (0.06 * SR)); gs = np.empty_like(gr); cur = 1.0
    for i in range(0, len(gr), 32):
        m = gr[i:i + 32].min(); cur = m if m < cur else m + (cur - m) * rel ** 32; gs[i:i + 32] = cur
    return x * gs


base, L0, target = mix, meter.integrated_loudness(mix), -14.0
for _ in range(6):
    mix = limit(base * 10 ** ((target - L0) / 20))
    target += -14.0 - meter.integrated_loudness(mix)
save(P("public", "mix.wav"), mix)
print("LUFS final:", round(meter.integrated_loudness(mix), 2), "| peak dBFS:",
      round(20 * np.log10(np.max(np.abs(mix))), 2), "| durée", round(len(mix) / SR, 2), "s | cues:", len(cues) + len(riser))
