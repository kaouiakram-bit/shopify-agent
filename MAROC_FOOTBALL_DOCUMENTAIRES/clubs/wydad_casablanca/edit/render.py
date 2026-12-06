"""Assemble the Wydad episode: narration + music + stills -> 1920x1080 MP4 + SRT.

Run from this folder with the TTS venv python:
    python render.py            # full render
    python render.py --preview 60   # first 60 s only, quick check
Inputs : ../script/sentences.json, ../audio/final/<audio>.wav (fallback ../audio/sentences),
         ../visuals/generated/*.png, ../../../assets/music/generated/*.wav
Outputs: out/wydad_v1.mp4, out/wydad_v1.srt, out/timeline.json, out/mix.wav
"""
import argparse, json, os, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.join(HERE, "..")
GEN = os.path.join(EP, "visuals", "generated")
MUSIC = os.path.join(EP, "..", "..", "assets", "music", "generated")
OUT = os.path.join(HERE, "out")
SR = 48000
FPS = 25
W, H = 1920, 1080
LEAD = 1.0          # silence before the first sentence
PAUSE = 0.55        # between sentences
GAP = 2.2           # extra silence at a chapter change (title card)
TAIL = 6.0          # after the last sentence (end card)
XF = 0.5            # crossfade between shots
ALLOW_MISSING = False

# (sentence text prefix, image, motion, offset from sentence start in s)
# offset "gap" = start of the chapter gap before that sentence
SHOTS = [
    ("Une finale de Ligue", "c00_rades_titre", "in", -LEAD),
    ("Normalement", "p00_rades", "pan_r", 0),
    ("Ce soir-là", "c00_var", "in", 0),
    ("Il faudra plus", "c00_procedure", "in", 0),
    ("Et celui-là", "c00_piscine", "in", 0),
    ("Casablanca, à la fin", "c01_titre", "in", "gap"),
    ("Casablanca, à la fin", "m01_casa", "in", 0.3),
    ("Dans la ville", "p01_casa_aerienne", "pan_r", 0),
    ("Un petit groupe", "p01_casa_port", "pan_l", 0),
    ("Il la trouve", "c01_waterpolo", "out", 0),
    ("Le 8 mai 1937", "c01_fondation", "in", 0),
    ("Celui qui mène", "c01_benjelloun", "in", 0),
    ("Et le nom", "c01_nom", "in", 0),
    ("Deux ans plus tard", "c01_1939", "in", 0),
    ("C'est elle qui", "p01_casa_1930s", "in", 0),
    ("Quand on remonte", "c02_titre", "in", "gap"),
    ("Quand on remonte", "c02_frise", "pan_r", 0.3),
    ("Le Wydad traverse", "p02_wydad1950", "in", 0),
    ("Il devient l'un", "p02_derby1957", "out", 0),
    ("Son stade historique", "p02_stade", "pan_r", 0),
    ("Il s'appelle Badou", "c03_titre", "in", "gap"),
    ("Il s'appelle Badou", "p03_zaki", "in", 0.3),
    ("Il arrive au Wydad", "c03_wydad", "in", 0),
    ("En 1986, le Maroc", "c03_mondial86", "in", 0),
    ("Dans les buts", "p03_zaki", "out", 0),
    ("La même année", "c03_ballon", "in", 0),
    ("Mais en club", "c02_frise", "pan_l", 0),
    ("En 1992, le Wydad", "c04_titre", "in", "gap"),
    ("En 1992, le Wydad", "m04_soudan", "in", 0.3),
    ("Le match aller", "p02_stade", "pan_l", 0),
    ("Quatre-vingt-septième", "s04_score", "in", 0),
    ("Dix ans plus tard", "c05_titre", "in", "gap"),
    ("Dix ans plus tard", "m05_kumasi", "in", 0.3),
    ("À l'aller, à Casablanca", "s05_score", "in", 0),
    ("La Ligue des champions, elle", "c06_titre", "in", "gap"),
    ("En 2011", "s06_2011", "in", 0),
    ("Il faut patienter", "m06_alex", "in", 0),
    ("Tout se joue au retour", "p06_gradins", "pan_r", 0),
    ("Un à zéro. Deux", "s06_2017", "in", 0),
    ("Vingt-cinq ans après 1992", "c06_25ans", "in", 0),
    ("Deux ans plus tard, nous", "c07_titre", "in", "gap"),
    ("Deux ans plus tard, nous", "p07_rades", "pan_l", 0.3),
    ("La suite se joue", "t07_0", "still", 0),
    ("Le comité exécutif", "t07_1", "still", 0),
    ("Le trente et un juillet", "t07_2", "still", 0),
    ("Début août", "t07_3", "still", 0),
    ("Le Wydad fait appel", "t07_4", "still", 0),
    ("Trois ans plus tard, le Wydad", "c08_titre", "in", "gap"),
    ("Trois ans plus tard, le Wydad", "p08_stade", "in", 0.3),
    ("Cette fois", "c08_lieu", "in", 0),
    ("Sur le banc", "c08_regragui", "in", 0),
    ("Quarante-huitième", "s08_score", "in", 0),
    ("Le Wydad remporte", "c08_trois", "in", 0),
    ("Regragui quitte", "c08_selection", "in", 0),
    ("En 2023", "c09_titre", "in", "gap"),
    ("En 2023", "p08_stade", "pan_l", 0.3),
    ("Al Ahly gagne", "s09_2023", "in", 0),
    ("En 2025", "m09_usa", "in", 0),
    ("Phil Foden", "s09_cdm", "in", 0),
    ("Au Maroc, la saison", "c09_botola", "in", 0),
    ("Cinquième, pour ce club", "c10_titre", "in", "gap"),
    ("Cinquième, pour ce club", "c02_frise", "pan_r", 0.3),
    ("Tout ça a commencé", "c10_piscine", "in", 0),
    ("Prochain épisode", "c10_fin", "in", 0),
]
MUSIC_BY_CHAPTER = {"00": "tension", "01": "calm", "02": "calm", "03": "calm", "04": "lift", "05": "lift",
                    "06": "lift", "07": "tension", "08": "lift", "09": "calm", "10": "calm"}


def load_voice(stem):
    for d in ("final", "sentences"):
        p = os.path.join(EP, "audio", d, stem + ".wav")
        if os.path.exists(p):
            x, sr = sf.read(p, dtype="float32")
            if x.ndim > 1:
                x = x.mean(1)
            return resample_poly(x, SR, sr).astype(np.float32), d
    if ALLOW_MISSING:
        return None, "missing"
    raise FileNotFoundError(stem)


def build_audio(sents):
    """Place each sentence on the timeline; return voice track + timings."""
    t = LEAD
    pieces, timing, prev_ch = [], [], None
    for s in sents:
        ch = s["section"][:2]
        if prev_ch is not None and ch != prev_ch:
            t += GAP
        x, src = load_voice(s["audio"])
        if x is None:  # preview only: silent placeholder of the expected length
            x = np.zeros(int(len(s["tts"]) / 14.5 * SR), np.float32)
        timing.append({"id": s["id"], "text": s["text"], "chapter": ch, "start": t, "end": t + len(x) / SR,
                       "src": src, "gap_before": prev_ch is not None and ch != prev_ch})
        pieces.append((t, x))
        t += len(x) / SR + PAUSE
        prev_ch = ch
    total = t - PAUSE + TAIL
    voice = np.zeros(int(total * SR) + SR, np.float32)
    for st, x in pieces:
        i = int(st * SR)
        voice[i:i + len(x)] += x
    return voice[: int(total * SR)], timing, total


def build_music(timing, total):
    tracks = {k: sf.read(os.path.join(MUSIC, k + ".wav"), dtype="float32")[0] for k in set(MUSIC_BY_CHAPTER.values())}
    n = int(total * SR)
    out = np.zeros((n, 2), np.float32)
    # chapter boundaries: chapter starts at the middle of its gap
    starts = []
    for tm in timing:
        if not starts or tm["chapter"] != starts[-1][1]:
            st = 0.0 if not starts else tm["start"] - GAP / 2 - PAUSE / 2
            starts.append((st, tm["chapter"]))
    xf = int(2.0 * SR)
    for k, (st, ch) in enumerate(starts):
        en = starts[k + 1][0] if k + 1 < len(starts) else total
        a, b = int(st * SR), min(n, int(en * SR) + xf)
        src = tracks[MUSIC_BY_CHAPTER[ch]]
        seg = np.concatenate([src] * (1 + (b - a) // len(src)))[: b - a].copy()
        f = min(xf, len(seg) // 2)
        if k:
            seg[:f] *= np.linspace(0, 1, f)[:, None]
        if k + 1 < len(starts):
            seg[-f:] *= np.linspace(1, 0, f)[:, None]
        out[a:b] += seg
    # ducking: -20 dB under the voice, -9 dB in pauses, smooth envelope
    mask = np.zeros(n, np.float32)
    for tm in timing:
        mask[int((tm["start"] - 0.15) * SR): int((tm["end"] + 0.1) * SR)] = 1
    k = int(0.25 * SR)
    mask = np.convolve(mask, np.ones(k) / k, mode="same")
    gain = 10 ** ((-9 - 11 * mask) / 20)
    fade_end = int(4 * SR)
    gain[-fade_end:] *= np.linspace(1, 0, fade_end)
    return out * gain[:, None]


def srt_time(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def split_line(txt, maxc=42):
    if len(txt) <= maxc:
        return [txt]
    words, best = txt.split(), None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        score = max(len(a), len(b))
        if best is None or score < best[0]:
            best = (score, a, b)
    return [best[1], best[2]]


def write_srt(timing, path):
    """One cue per sentence (long ones split in two at punctuation, else at the middle word).
    Each cue starts 0.1 s early and stays up into the following pause, never overlapping the next."""
    cues = []
    for tm in timing:
        txt = tm["text"]
        if len(txt) > 84:
            cands = [i for i, c in enumerate(txt) if c in ".,:;" and 20 < i < len(txt) - 15]
            if not cands:
                cands = [i for i, c in enumerate(txt) if c == " " and 25 < i < len(txt) - 20]
            i = min(cands, key=lambda j: abs(j - len(txt) / 2)) + 1
            a, b = txt[:i].strip(), txt[i:].strip()
            mid = tm["start"] + (tm["end"] - tm["start"]) * len(a) / len(txt)
            cues += [[tm["start"], mid, a], [mid, tm["end"], b]]
        else:
            cues.append([tm["start"], tm["end"], txt])
    starts = [max(0.0, c[0] - 0.1) if k == 0 or c[0] - cues[k - 1][1] > 0.2 else c[0] for k, c in enumerate(cues)]
    for k, c in enumerate(cues):
        limit = starts[k + 1] - 0.04 if k + 1 < len(cues) else c[1] + 1.0
        c[0], c[1] = starts[k], min(c[1] + 0.8, limit)
    with open(path, "w", encoding="utf-8") as f:
        for i, (a, b, txt) in enumerate(cues, 1):
            f.write(f"{i}\n{srt_time(a)} --> {srt_time(b)}\n" + "\n".join(split_line(txt)) + "\n\n")
    return len(cues)


def shot_times(timing, total):
    by_prefix = {}
    shots = []
    for pref, img, mot, off in SHOTS:
        m = [tm for tm in timing if tm["text"].startswith(pref)]
        if not m:
            print("WARNING anchor not found:", pref); continue
        tm = m[0]
        st = tm["start"] - GAP if off == "gap" else max(0.0, tm["start"] + off)
        if not os.path.exists(os.path.join(GEN, img + ".png")):
            print("WARNING image missing, shot skipped:", img); continue
        shots.append({"start": st, "img": img, "motion": mot, "anchor": tm["id"]})
    shots.sort(key=lambda s: s["start"])
    shots[0]["start"] = 0.0
    for a, b in zip(shots, shots[1:]):
        a["end"] = b["start"]
    shots[-1]["end"] = total
    return shots


_cache = {}


def img(name):
    if name not in _cache:
        im = Image.open(os.path.join(GEN, name + ".png")).convert("RGB")
        if im.size != (2112, 1188):
            im = im.resize((2112, 1188), Image.LANCZOS)
        _cache[name] = im
        if len(_cache) > 6:
            _cache.pop(next(iter(_cache)))
    return _cache[name]


def frame(shot, t):
    im = img(shot["img"])
    p = (t - shot["start"]) / max(0.1, shot["end"] - shot["start"] + XF)
    p = min(1.0, max(0.0, p))
    p = p * p * (3 - 2 * p)  # ease
    IW, IH = im.size
    m = shot["motion"]
    if m == "still":
        z, cx, cy = 1.0, 0.5, 0.5
    elif m == "in":
        z, cx, cy = 1.0 + 0.09 * p, 0.5, 0.5
    elif m == "out":
        z, cx, cy = 1.09 - 0.09 * p, 0.5, 0.5
    elif m == "pan_r":
        z, cx, cy = 1.0, 0.0 + p, 0.5
    else:  # pan_l
        z, cx, cy = 1.0, 1.0 - p, 0.5
    bw, bh = IW / z, IH / z
    bw, bh = min(bw, IW), min(bh, IH)
    # the canvas is 10 % larger than the frame: use that margin for the pans
    if m.startswith("pan"):
        bw, bh = IW / 1.1 * 1.0, IH / 1.1
    x0 = (IW - bw) * cx
    y0 = (IH - bh) * cy
    return im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + bw, y0 + bh))


def render_video(shots, total, path, limit=None):
    dur = min(total, limit) if limit else total
    nf = int(dur * FPS)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-tune", "stillimage", path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    k = 0
    for f in range(nf):
        t = f / FPS
        while k + 1 < len(shots) and t >= shots[k + 1]["start"]:
            k += 1
        a = frame(shots[k], t)
        # fade from black at start, to black at the very end
        if k + 1 < len(shots) and t > shots[k + 1]["start"] - XF:
            b = frame(shots[k + 1], t)
            a = Image.blend(a, b, (t - (shots[k + 1]["start"] - XF)) / XF)
        if t < 0.6:
            a = Image.blend(Image.new("RGB", (W, H)), a, t / 0.6)
        if t > dur - 1.5:
            a = Image.blend(Image.new("RGB", (W, H)), a, max(0, (dur - t) / 1.5))
        p.stdin.write(a.tobytes())
        if f % (FPS * 30) == 0:
            print(f"  video {t:6.1f}/{dur:.1f}s", flush=True)
    p.stdin.close()
    p.wait()
    return dur


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", type=float, default=None)
    ap.add_argument("--srt-only", action="store_true", help="rewrite the SRT from out/timeline.json")
    a = ap.parse_args()
    global ALLOW_MISSING
    ALLOW_MISSING = bool(a.preview)
    os.makedirs(OUT, exist_ok=True)
    if a.srt_only:
        tl = json.load(open(os.path.join(OUT, "timeline.json")))
        print(write_srt(tl["sentences"], os.path.join(OUT, "wydad_v1.srt")), "cues"); return
    sents = json.load(open(os.path.join(EP, "script", "sentences.json")))
    voice, timing, total = build_audio(sents)
    print(f"timeline {total:.1f}s = {total/60:.2f} min, {len(timing)} sentences, "
          f"{sum(t['src']=='sentences' for t in timing)} without a checked take")
    music = build_music(timing, total)
    mix = music + voice[:, None] * 1.0
    sf.write(os.path.join(OUT, "mix_raw.wav"), mix, SR)
    sf.write(os.path.join(OUT, "voice_only.wav"), voice, SR)
    n = write_srt(timing, os.path.join(OUT, "wydad_v1.srt"))
    shots = shot_times(timing, total)
    json.dump({"total": total, "sentences": timing, "shots": shots}, open(os.path.join(OUT, "timeline.json"), "w"),
              ensure_ascii=False, indent=1)
    print(f"{n} subtitle cues, {len(shots)} shots")
    tag = "preview" if a.preview else "wydad_v1"
    vid = os.path.join(OUT, f"_{tag}_video.mp4")
    dur = render_video(shots, total, vid, a.preview)
    # loudness: two-pass loudnorm to -14 LUFS, true peak -1.5 dB
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(OUT, "mix_raw.wav"), "-t", str(dur), "-af",
                           "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    js = json.loads(meas[meas.rindex("{"): meas.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", vid, "-i", os.path.join(OUT, "mix_raw.wav"),
                    "-t", str(dur), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", ln + ",aresample=48000",
                    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", os.path.join(OUT, f"{tag}.mp4")], check=True)
    os.remove(vid)
    print("written", os.path.join(OUT, f"{tag}.mp4"))


if __name__ == "__main__":
    main()
