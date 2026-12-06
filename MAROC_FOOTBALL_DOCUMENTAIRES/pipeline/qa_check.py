"""Contrôle qualité automatique d'une vidéo du pipeline. Écrit qa/rapport_qa.md.
À lancer avec le venv tts (faster-whisper, rapidfuzz). Usage : python qa_check.py club_dir video.mp4
"""
import csv, json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from textnorm import for_compare

club, video = sys.argv[1], sys.argv[2]
R = []  # (contrôle, statut, détail)


def add(name, ok, detail):
    R.append((name, "OK" if ok is True else ("ALERTE" if ok is None else "ÉCHEC"), detail))


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


# 1. format
p = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", video]).stdout)
v = [s for s in p["streams"] if s["codec_type"] == "video"][0]
a = [s for s in p["streams"] if s["codec_type"] == "audio"]
dur = float(p["format"]["duration"])
add("Résolution 1920x1080", v["width"] == 1920 and v["height"] == 1080, f"{v['width']}x{v['height']}, {v['codec_name']}, {v.get('r_frame_rate')}")
add("Piste audio présente", bool(a), f"{a[0]['codec_name']} {a[0]['sample_rate']} Hz {a[0]['channels']} can." if a else "aucune")
add("Durée 10-12 min", 600 <= dur <= 720 if True else None, f"{dur/60:.2f} min")
if not (600 <= dur <= 720):
    R[-1] = (R[-1][0], "ALERTE", R[-1][2])

# 2. loudness
o = run(["ffmpeg", "-nostats", "-i", video, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]); tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])
add("Loudness YouTube (-14 ±1,5 LUFS)", abs(I + 14) <= 1.5, f"intégré {I} LUFS, true peak {tp} dBFS")
add("True peak ≤ -1 dBTP", tp <= -1.0 if tp <= -1.0 else None, f"{tp} dBFS")

# 3. images noires / figées
o = run(["ffmpeg", "-nostats", "-i", video, "-vf", "blackdetect=d=1.0:pix_th=0.06", "-an", "-f", "null", "-"]).stderr
blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", o)
add("Pas d'écran noir > 1 s", not blacks, f"{len(blacks)} séquence(s) : {blacks[:5]}")
o = run(["ffmpeg", "-nostats", "-i", video, "-vf", "freezedetect=n=0.0005:d=8", "-an", "-f", "null", "-"]).stderr
fr = re.findall(r"freeze_start: ([\d.]+)", o)
add("Pas d'image figée > 8 s", True if not fr else None, f"{len(fr)} plan(s) figé(s) > 8 s : {[round(float(x)) for x in fr[:8]]}")

# 4. sous-titres
srt = open(os.path.join(club, "edit/sous_titres_fr.srt"), encoding="utf-8").read()
cues = re.findall(r"(\d\d):(\d\d):(\d\d),(\d{3}) --> (\d\d):(\d\d):(\d\d),(\d{3})\n(.+?)\n\n", srt, re.S)
ts = lambda h, m, s, ms: int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000
bad, prev = 0, 0
for c in cues:
    b, e = ts(*c[:4]), ts(*c[4:8])
    if e <= b or b < prev - 0.01 or e > dur:
        bad += 1
    if any(len(l) > 42 for l in c[8].split("\n")) or len(c[8].split("\n")) > 2:
        bad += 1
    prev = e
add("Sous-titres : ordre, durée, ≤2 lignes de 42 car.", bad == 0, f"{len(cues)} sous-titres, {bad} anomalie(s)")

# 5. narration réellement présente et conforme au script (ASR sur la vidéo finale)
from faster_whisper import WhisperModel
from rapidfuzz import fuzz
m = WhisperModel("small", device="cpu", compute_type="int8")
segs, _ = m.transcribe(video, language="fr", beam_size=1, vad_filter=True)
heard = " ".join(s.text for s in segs)
rows = [l.rstrip("\n").split("\t")[1] for l in open(os.path.join(club, "script/narration.tsv"), encoding="utf-8") if l.strip()]
sim = fuzz.ratio(for_compare(" ".join(rows)), for_compare(heard))
add("Narration finale ≈ script (ASR)", sim >= 90 if sim >= 90 else (None if sim >= 80 else False), f"similarité {sim:.1f} %")
man = json.load(open(os.path.join(club, "audio/takes/manifest.json")))
low = [(x["scene"], x["score"], x["text"][:60]) for x in man.values() if x["score"] < 85]
add("Prises de voix sous le seuil (score < 85)", True if not low else None, f"{len(low)} : {low[:6]}")

# 6. faits
claims = {c["id"]: c for c in csv.DictReader(open(os.path.join(club, "research/claims.csv"), encoding="utf-8"))}
script = open(os.path.join(club, "script/script.md"), encoding="utf-8").read()
refs = sorted(set(re.findall(r"\{(C\d+)\}", script)))
nonconf = [r for r in refs if r not in claims or not claims[r]["statut"].lower().startswith("confirm")]
add("Toutes les références du script sont « confirmé »", not nonconf, f"{len(refs)} références ; problèmes : {nonconf}")
unref = []
for blk in re.split(r"^## ", script, flags=re.M)[1:]:
    for line in blk.split("\n")[1:]:
        if re.search(r"\d", line) and "{C" not in line:
            unref.append(line.strip()[:70])
add("Phrases chiffrées sans référence", not unref, f"{unref[:5]}")
banned = ["plongeons", "véritable", "incontournable", "bien plus qu'un club", "scandale", "il est important de noter", "en définitive", "fascinant"]
hits = [b for b in banned if b in script.lower()]
add("Tics d'écriture / mots bannis", not hits, f"{hits}")

# 7. droits et crédits
desc = open(os.path.join(club, "youtube/description.md"), encoding="utf-8").read()
music = list(csv.DictReader(open(os.path.join(club, "music/credits.csv"), encoding="utf-8")))
miss = [x["piste"] for x in music if x["piste"] not in desc]
add("Crédits musique dans la description", not miss, f"manquants : {miss}")
add("Registre des droits visuels présent", os.path.exists(os.path.join(club, "visuals/rights_register.csv")), "visuals/rights_register.csv")
add("Chapitres dans la description (0:00 en premier)", "\n0:00 " in desc, "")

out = os.path.join(club, "qa/rapport_qa.md")
with open(out, "w", encoding="utf-8") as f:
    f.write(f"# Rapport QA automatique — {os.path.basename(video)}\n\n| Contrôle | Statut | Détail |\n|---|---|---|\n")
    for n, s, d in R:
        f.write(f"| {n} | {s} | {str(d).replace('|', '/')} |\n")
for r in R:
    print(*r, sep=" | ")
