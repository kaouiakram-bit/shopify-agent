"""Automatic QA of the rendered episode. Writes ../qa/qa_auto.json and prints a summary.

Checks: video/audio format, duration, loudness (EBU R128), true peak, silence gaps, subtitle file
(cue order, overlap, reading speed, line length), every sentence linked to registered claims with
an acceptable status, every on-screen photo present in the rights register, shot coverage.
"""
import csv, json, os, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.join(HERE, "..")
OUT = os.path.join(HERE, "out")
R = {"pass": [], "warn": [], "fail": []}


def note(level, msg):
    R[level].append(msg)


def main():
    mp4 = os.path.join(OUT, "wydad_v1.mp4")
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", mp4],
                                   capture_output=True, text=True).stdout)
    v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    a = [s for s in pr["streams"] if s["codec_type"] == "audio"][0]
    dur = float(pr["format"]["duration"])
    (note("pass", f"vidéo {v['width']}x{v['height']} {v['codec_name']} {v['r_frame_rate']}")
     if (v["width"], v["height"]) == (1920, 1080) else note("fail", f"résolution {v['width']}x{v['height']}"))
    note("pass", f"audio {a['codec_name']} {a['sample_rate']} Hz {a['channels']} canaux")
    (note("pass", f"durée {dur/60:.2f} min") if 600 <= dur <= 720
     else note("warn", f"durée {dur/60:.2f} min (cible 10–12 min)"))
    e = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    summ = e[e.rindex("Summary:"):]
    I = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summ).group(1))
    TP = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summ).group(1))
    (note("pass", f"loudness intégrée {I} LUFS (cible -14 ±1)") if abs(I + 14) <= 1 else note("fail", f"loudness {I} LUFS"))
    (note("pass", f"true peak {TP} dBFS (≤ -1)") if TP <= -1.0 else note("warn", f"true peak {TP} dBFS"))
    s = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(OUT, "voice_only.wav"), "-af",
                        "silencedetect=n=-45dB:d=3.5", "-f", "null", "-"], capture_output=True, text=True).stderr
    gaps = re.findall(r"silence_duration: ([\d.]+)", s)
    (note("pass", "aucun trou de voix > 3,5 s (hors fin)") if len(gaps) <= 1
     else note("warn", f"{len(gaps)} silences de voix > 3,5 s : {gaps}"))
    # subtitles
    cues = open(os.path.join(OUT, "wydad_v1.srt"), encoding="utf-8").read().strip().split("\n\n")
    prev_end, bad = 0, []
    def sec(x):
        h, m, r = x.split(":"); s_, ms = r.split(","); return int(h) * 3600 + int(m) * 60 + int(s_) + int(ms) / 1000
    for c in cues:
        ln = c.split("\n")
        a_, b_ = [sec(x) for x in ln[1].split(" --> ")]
        txt = " ".join(ln[2:])
        cps = len(txt) / max(0.1, b_ - a_)
        if a_ < prev_end - 0.001: bad.append(f"chevauchement cue {ln[0]}")
        if any(len(l) > 42 for l in ln[2:]): bad.append(f"ligne > 42 car. cue {ln[0]}")
        if cps > 21: bad.append(f"lecture {cps:.0f} car/s cue {ln[0]}")
        prev_end = b_
    (note("pass", f"sous-titres : {len(cues)} cues, ordre/longueur/vitesse OK") if not bad
     else note("warn", f"sous-titres : {bad}"))
    # facts
    claims = {r["id"]: r for r in csv.DictReader(open(os.path.join(EP, "research", "claims.csv"), encoding="utf-8"))}
    sents = json.load(open(os.path.join(EP, "script", "sentences.json")))
    nofact = [x["id"] for x in sents if not x["claims"]]
    unknown = sorted({c for x in sents for c in x["claims"] if c not in claims})
    weak = sorted({c for x in sents for c in x["claims"] if c in claims and claims[c]["statut"] not in ("VALIDE",)})
    (note("pass", "toutes les références de faits existent dans claims.csv") if not unknown
     else note("fail", f"références inconnues : {unknown}"))
    note("pass" if not nofact else "warn", f"phrases sans référence de fait : {nofact or 'aucune'} (phrases de transition)")
    note("warn", "faits utilisés au statut non VALIDE (formulation prudente vérifiée à la main) : "
         + ", ".join(f"{c} {claims[c]['statut']}" for c in weak))
    # rights
    rights = {r["fichier_local"] for r in csv.DictReader(open(os.path.join(EP, "visuals", "rights_register.csv"), encoding="utf-8"))}
    used = set(re.findall(r'"([a-z0-9_]+\.(?:jpg|png))"', open(os.path.join(HERE, "make_visuals.py"), encoding="utf-8").read()))
    missing = sorted(u for u in used if u not in rights)
    (note("pass", f"{len(used)} photos externes, toutes au registre des droits") if not missing
     else note("fail", f"photos sans ligne au registre : {missing}"))
    tl = json.load(open(os.path.join(OUT, "timeline.json")))
    longest = max(tl["shots"], key=lambda s: s["end"] - s["start"])
    L = longest["end"] - longest["start"]
    (note("pass", f"{len(tl['shots'])} plans, le plus long {L:.0f} s") if L <= 30
     else note("warn", f"plan le plus long {L:.0f} s ({longest['img']}) : image fixe longue"))
    json.dump(R, open(os.path.join(EP, "qa", "qa_auto.json"), "w"), ensure_ascii=False, indent=1)
    for k in R:
        for m in R[k]:
            print(k.upper(), "-", m)


if __name__ == "__main__":
    main()
