"""Effets sonores + musique synthétisés en code, cues partagés avec la vidéo, mixage final.
Sorties : public/sfx/*.wav, public/music_gen.wav, public/mix.wav, src/cues.json
"""
import json, os, subprocess
import numpy as np
from scipy import signal
import pyloudnorm as pyln

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
rng = np.random.default_rng(999)
T = json.load(open(os.path.join(ROOT, "src", "timings.json"), encoding="utf-8"))
P = lambda *a: os.path.join(ROOT, *a)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def save(path, x):
    x = np.asarray(x, np.float32)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1" if x.ndim == 1 else "2",
                    "-i", "-", "-c:a", "pcm_s16le", path], input=x.tobytes(), check=True)


def env(n, a, d, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(t / max(a, 1e-4), 1.0) * np.exp(-curve * np.maximum(t - a, 0) / max(d, 1e-4))
    return e


def norm(x, peak=1.0):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


# ---------------------------------------------------------------- SFX
def sfx_whoosh(d=0.55):
    n = int(d * SR)
    noise = rng.standard_normal(n)
    f, t, Z = signal.stft(noise, SR, nperseg=1024)
    prog = np.clip(t / d, 0, 1)
    centre = 250 * (5000 / 250) ** (prog ** 1.4)  # balayage qui monte
    mask = np.exp(-0.5 * ((np.log(f[:, None] + 1) - np.log(centre[None, :])) / 0.45) ** 2)
    _, y = signal.istft(Z * mask, SR, nperseg=1024)
    y = y[:n]
    tt = np.arange(n) / SR
    shape = (tt / d) ** 2.2 * np.exp(-((tt - 0.82 * d) / (0.16 * d)) ** 2 * 0.0)  # montée
    shape = np.where(tt < 0.85 * d, (tt / (0.85 * d)) ** 2, np.exp(-(tt - 0.85 * d) / 0.03))
    return norm(y * shape)


def sfx_tick():
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    click = hp(rng.standard_normal(n), 2500) * np.exp(-t / 0.0025)
    tone = np.sin(2 * np.pi * 3100 * t) * np.exp(-t / 0.008) * 0.6
    return norm(click + tone)


def sfx_impact():
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    f = 38 + 85 * np.exp(-t / 0.07)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.38)
    sub = np.tanh(sub * 2.2) / np.tanh(2.2)
    body = lp(rng.standard_normal(n), 900) * np.exp(-t / 0.06) * 1.6
    crack = hp(rng.standard_normal(n), 3000) * np.exp(-t / 0.012) * 0.5
    tail = lp(rng.standard_normal(n), 300) * np.exp(-t / 0.35) * 0.25
    return norm(sub + body + crack + tail)


def sfx_pop():
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 380 + 900 * (1 - np.exp(-t / 0.02))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.05, 3)
    y += hp(rng.standard_normal(n), 4000) * np.exp(-t / 0.003) * 0.3
    return norm(y)


def sfx_glitch(d=0.42):
    n = int(d * SR)
    y = np.zeros(n)
    pos = 0
    while pos < n:
        seg = int(rng.uniform(0.008, 0.045) * SR)
        kind = rng.integers(0, 4)
        tt = np.arange(seg) / SR
        if kind == 0:  # carré bitcrushé
            s = np.sign(np.sin(2 * np.pi * rng.uniform(200, 2400) * tt))
        elif kind == 1:  # sample & hold
            hold = max(1, int(rng.uniform(20, 200)))
            s = np.repeat(rng.uniform(-1, 1, seg // hold + 1), hold)[:seg]
        elif kind == 2:  # silence (stutter)
            s = np.zeros(seg)
        else:  # bruit crushé
            s = np.round(rng.standard_normal(seg) * 3) / 3
        y[pos:pos + seg] = s[: n - pos] * rng.uniform(0.4, 1.0)
        pos += seg
    y = hp(y, 150)
    t = np.arange(n) / SR
    y *= np.minimum(1, (n - np.arange(n)) / (0.03 * SR))
    return norm(y)


def sfx_ding():
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    # "ka" mécanique
    ka = bp(rng.standard_normal(n), 1500, 6000) * np.exp(-t / 0.012) * 0.9
    ka2 = np.roll(bp(rng.standard_normal(n), 2000, 7000) * np.exp(-t / 0.01) * 0.6, int(0.045 * SR))
    # "ching" : cloche, partiels inharmoniques
    t2 = np.maximum(t - 0.07, 0)
    gate = (t >= 0.07).astype(float)
    bell = np.zeros(n)
    for fr, a, dec in [(1760, 1.0, 0.55), (2217, 0.55, 0.4), (3520, 0.45, 0.3), (4186, 0.3, 0.22), (5274, 0.2, 0.15)]:
        bell += a * np.sin(2 * np.pi * fr * t2 + rng.uniform(0, 6)) * np.exp(-t2 / dec)
    bell *= gate * (1 + 0.15 * np.sin(2 * np.pi * 7 * t2))
    jingle = hp(rng.standard_normal(n), 6000) * np.exp(-t2 / 0.12) * gate * 0.15
    return norm(ka + ka2 + bell * 0.7 + jingle)


SFX = {"whoosh": sfx_whoosh(), "whooshShort": sfx_whoosh(0.3), "tick": sfx_tick(), "impact": sfx_impact(),
       "pop": sfx_pop(), "glitch": sfx_glitch(), "glitchShort": sfx_glitch(0.2), "ding": sfx_ding()}
os.makedirs(P("public", "sfx"), exist_ok=True)
for k, v in SFX.items():
    save(P("public", "sfx", f"{k}.wav"), v * 0.9)

# ---------------------------------------------------------------- CUES (source unique vidéo + son)
S = {s["id"]: s for s in T["scenes"]}


def w(sid, ci, wi=0):
    return S[sid]["chunks"][ci]["words"][wi]["t"]


def ce(sid, ci):
    return S[sid]["chunks"][ci]["end"]


def sdur(sid):
    return S[sid]["duration"] + T["gap"]


ev = {
    "hook": {"shatter": w("hook", 1, 0), "pas10": w("hook", 2, 0)},
    "piege": {"label": 0.1, "cards": w("piege", 1, 0) - 0.1, "priceL": w("piege", 2, 2), "priceR": w("piege", 3, 2),
              "cursorIn": ce("piege", 3) - 0.05, "click": ce("piege", 4) - 0.02},
    "pourquoi": {"scan": w("pourquoi", 1, 1) - 0.05, "scanEnd": w("pourquoi", 1, 3) + 0.45,
                 "one": w("pourquoi", 2, 3), "blur": w("pourquoi", 2, 4), "cent": w("pourquoi", 4, 3),
                 "boxes": w("pourquoi", 5, 0), "drop": w("pourquoi", 6, 0), "cross": w("pourquoi", 6, 3)},
    "partout": {"title": w("partout", 0, 0), "c1": w("partout", 1, 0), "c2": w("partout", 2, 1),
                "c3": w("partout", 3, 1), "c4": w("partout", 4, 2)},
    "parade": {"title": w("parade", 1, 0), "p1": w("parade", 2, 0), "r1": w("parade", 3, 1),
               "p2": w("parade", 4, 0), "r2": w("parade", 5, 1)},
    "cta": {"btn": w("cta", 0, 0), "tap": w("cta", 0, 0) + 0.75, "glitch": sdur("cta") - 0.95,
            "morph": sdur("cta") - 0.3},
}
ev["piege"]["stamp"] = ev["piege"]["click"] + 0.22
ev["pourquoi"]["land"] = ev["pourquoi"]["drop"] + 0.42
ROLL = 0.75  # durée du roulement odomètre (atterrit sur le mot "vingt"/"trente")

cues = []  # (temps absolu, sfx, gain dB)


def cue(sid, t, name, db=0.0):
    cues.append((S[sid]["start"] + t, name, db))


e = ev["hook"]
cue("hook", 0.0, "glitchShort", -4)
cue("hook", e["shatter"] - 0.3, "whooshShort", -3)
cue("hook", e["shatter"], "impact", 0)
cue("hook", e["shatter"], "glitch", -5)
cue("hook", e["pas10"], "pop", -2)
e = ev["piege"]
cue("piege", -0.12, "whooshShort", -5)
cue("piege", e["label"], "tick", -4)
cue("piege", e["cards"] - 0.12, "whoosh", -2)
cue("piege", e["priceL"], "pop", -3)
cue("piege", e["priceR"], "pop", -3)
cue("piege", e["click"], "tick", 0)
cue("piege", e["stamp"], "impact", 0)
e = ev["pourquoi"]
cue("pourquoi", -0.12, "whooshShort", -5)
cue("pourquoi", e["scan"], "whoosh", -6)
cue("pourquoi", e["one"], "pop", -1)
cue("pourquoi", e["blur"], "glitchShort", -8)
cue("pourquoi", e["cent"], "tick", -2)
cue("pourquoi", e["boxes"], "whooshShort", -4)
cue("pourquoi", e["land"], "pop", -1)
cue("pourquoi", e["cross"], "impact", -3)
cue("pourquoi", e["cross"], "glitchShort", -6)
e = ev["partout"]
cue("partout", -0.12, "whooshShort", -5)
cue("partout", e["title"], "pop", -3)
for k in ["c1", "c2", "c3", "c4"]:
    cue("partout", e[k], "tick", 0)
    cue("partout", e[k] - 0.08, "whooshShort", -9)
e = ev["parade"]
cue("parade", -0.12, "whooshShort", -5)
cue("parade", e["title"], "whooshShort", -4)
for p, r in [("p1", "r1"), ("p2", "r2")]:
    cue("parade", e[p], "pop", -3)
    for i in range(6):  # cliquetis de l'odomètre
        cue("parade", e[r] - ROLL + i * ROLL / 6, "tick", -14)
    cue("parade", e[r], "ding", -1)
e = ev["cta"]
cue("cta", -0.12, "whooshShort", -5)
cue("cta", e["btn"], "pop", -2)
cue("cta", e["tap"], "tick", -1)
cue("cta", e["glitch"], "glitch", -4)

json.dump({"ev": ev, "roll": ROLL}, open(P("src", "cues.json"), "w"), indent=1)

# ---------------------------------------------------------------- VOIX
TOTAL = T["total"]
N = int(np.ceil(TOTAL * SR))
if T["voiceOverride"]:
    voice = load(P("public", "voix.mp3"))[:N]
    voice = np.pad(voice, (0, max(0, N - len(voice))))
else:
    voice = np.zeros(N)
    for s in T["scenes"]:
        x = load(P("public", s["file"]))
        i = int(s["start"] * SR)
        voice[i:i + len(x)] += x[: N - i]
meter = pyln.Meter(SR)


def compress(x, thr_db=-24, ratio=3.0, att=0.004, relt=0.09, makeup=0.0):
    """compresseur voix : détection RMS 8 ms, gain lissé attaque/relâche"""
    w8 = int(0.008 * SR)
    rms = np.sqrt(np.convolve(x * x, np.ones(w8) / w8, mode="same") + 1e-12)
    lvl = 20 * np.log10(rms)
    gr_db = np.minimum(0, (thr_db - lvl) * (1 - 1 / ratio))
    out = np.empty_like(gr_db)
    a, r = np.exp(-1 / (att * SR)), np.exp(-1 / (relt * SR))
    cur = 0.0
    for i in range(0, len(gr_db), 16):
        tg = gr_db[i:i + 16].min()
        c = a if tg < cur else r
        cur = tg + (cur - tg) * c ** 16
        out[i:i + 16] = cur
    return x * 10 ** ((out + makeup) / 20)


voice = hp(voice, 80)
voice = voice / (np.abs(voice).max() + 1e-9)
voice = compress(voice, thr_db=-22, ratio=3.0)
voice = pyln.normalize.loudness(voice, meter.integrated_loudness(voice), -16.0)
LV = -16.0

# ---------------------------------------------------------------- MUSIQUE
if os.path.exists(P("public", "music.mp3")):
    music = load(P("public", "music.mp3"))
    reps = int(np.ceil(N / len(music)))
    music = np.tile(music, reps)[:N]
else:
    BEAT = 60 / 90
    t = np.arange(N) / SR
    A1 = 55.0
    prog = [(0, [0, 3, 7]), (-4, [0, 4, 7]), (5, [0, 3, 7]), (7, [0, 4, 7])]  # Am F Dm E (tension)
    bar2 = 8 * BEAT
    music = np.zeros(N)
    bass = np.zeros(N)
    pad = np.zeros(N)
    # basse pulsée en croches
    step = BEAT / 2
    k = 0
    while k * step < TOTAL + step:
        st = k * step
        ci = int(st // bar2) % 4
        root = A1 * 2 ** (prog[ci][0] / 12)
        f = root
        n = int(step * SR)
        i = int(st * SR)
        if i >= N:
            break
        tt = np.arange(n) / SR
        ph = 2 * np.pi * f * tt
        saw = 2 * ((f * tt) % 1) - 1
        note = (0.8 * np.sin(ph) + 0.35 * saw) * env(n, 0.004, step * 0.9, 3.0) * (1.0 if k % 2 == 0 else 0.7)
        j = min(N, i + n)
        bass[i:j] += note[: j - i]
        k += 1
    bass = lp(bass, 260, 4)
    # nappe sombre
    nb = int(np.ceil(TOTAL / bar2)) + 1
    for b in range(nb):
        st = b * bar2
        ci = b % 4
        root = 220 * 2 ** (prog[ci][0] / 12) / 2
        n = int((bar2 + 1.0) * SR)
        i = int(st * SR)
        if i >= N:
            break
        tt = np.arange(n) / SR
        chord = np.zeros(n)
        for iv in prog[ci][1]:
            fr = root * 2 ** (iv / 12)
            for det in (-0.12, 0.0, 0.11):
                ff = fr * 2 ** (det / 12)
                chord += 2 * ((ff * tt + rng.uniform()) % 1) - 1
        e_ = np.minimum(tt / 0.9, 1) * np.minimum(1, np.maximum(0, (bar2 + 1.0 - tt) / 1.0))
        j = min(N, i + n)
        pad[i:j] += (chord * e_)[: j - i]
    pad = lp(pad, 700, 4) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t))
    # pulsation sub sur les temps + tic d'horloge en contretemps (tension)
    kick = np.zeros(N)
    clock = np.zeros(N)
    kk = sfx_impact()[: int(0.35 * SR)] * env(int(0.35 * SR), 0.001, 0.12, 3)
    tk = sfx_tick()
    b = 0
    while b * BEAT < TOTAL:
        i = int(b * BEAT * SR)
        if b % 2 == 0:
            j = min(N, i + len(kk)); kick[i:j] += kk[: j - i]
        i2 = int((b + 0.5) * BEAT * SR)
        if i2 < N:
            j = min(N, i2 + len(tk)); clock[i2:j] += tk[: j - i2] * 0.5
        b += 1
    # pompe (sidechain) sur chaque temps
    phase = (t % BEAT) / BEAT
    pump = 0.55 + 0.45 * np.minimum(phase / 0.35, 1)
    music = (bass * 1.0 + pad * 0.16 * pump + kick * 0.35 + lp(clock, 5000) * 0.08)
    music = hp(music, 30)
    fo = int(0.25 * SR)
    music[-fo:] *= np.linspace(1, 0, fo)
    save(P("public", "music_gen.wav"), norm(music, 0.8))

# musique : -24 dB sous la voix (ducking), remonte à -18 dB hors parole
music = pyln.normalize.loudness(music, meter.integrated_loudness(music), LV - 18)
venv = np.abs(voice)
win = int(0.03 * SR)
venv = np.convolve(venv, np.ones(win) / win, mode="same")
active = (venv > 10 ** (-40 / 20)).astype(float)
# attaque 40 ms, relâche 300 ms
duck = np.zeros(N)
a_up, a_dn = np.exp(-1 / (0.04 * SR)), np.exp(-1 / (0.30 * SR))
g = 0.0
for i in range(0, N, 64):  # par blocs (rapide)
    tgt = active[i]
    coef = a_up if tgt > g else a_dn
    g = tgt + (g - tgt) * coef ** 64
    duck[i:i + 64] = g
gain_m = 10 ** (-6 * duck / 20)
music_d = music * gain_m

# ---------------------------------------------------------------- SFX bus : pics à -12 dBFS
sfx_bus = np.zeros(N)
for (tc, name, db) in cues:
    x = SFX[name] * 10 ** ((-12 + db) / 20)
    i = int(round(tc * SR))
    if i < 0:
        x = x[-i:]; i = 0
    j = min(N, i + len(x))
    sfx_bus[i:j] += x[: j - i]

mix = voice + music_d + sfx_bus
ceil = 10 ** (-1.2 / 20)


def limit(x):
    """limiteur look-ahead 5 ms, détection true-peak (suréchantillonnage x4)"""
    up = signal.resample_poly(x, 4, 1)
    pk = np.abs(up).reshape(-1, 4).max(axis=1)[: len(x)]
    la = int(0.005 * SR)
    pk = np.lib.stride_tricks.sliding_window_view(np.pad(pk, (0, la)), la + 1).max(axis=1)
    gr = np.minimum(1, ceil / (pk + 1e-9))
    rel = np.exp(-1 / (0.08 * SR))
    gs = np.empty_like(gr)
    cur = 1.0
    for i in range(0, len(gr), 32):
        m = gr[i:i + 32].min()
        cur = m if m < cur else m + (cur - m) * rel ** 32
        gs[i:i + 32] = cur
    return x * gs


base, L0, target = mix, meter.integrated_loudness(mix), -14.0
for _ in range(6):
    mix = limit(base * 10 ** ((target - L0) / 20))
    target += -14.0 - meter.integrated_loudness(mix)
save(P("public", "mix.wav"), mix)
print("LUFS final:", round(meter.integrated_loudness(mix), 2), "| peak dBFS:",
      round(20 * np.log10(np.max(np.abs(mix))), 2), "| durée", round(len(mix) / SR, 2), "s | cues:", len(cues))
