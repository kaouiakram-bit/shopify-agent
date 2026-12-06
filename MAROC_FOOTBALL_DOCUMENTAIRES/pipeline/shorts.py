"""Shorts 9:16 (1080x1920) tirés de la vidéo finale : plage de phrases, titre en haut, sous-titres incrustés.
Usage : python shorts.py club_dir video.mp4 shorts.json
shorts.json : [{"id": "short1", "title": "…", "from": ["S02", 0], "to": ["S02", 7]}]
"""
import json, os, subprocess, sys, textwrap

club, video, cfg = sys.argv[1:4]
T = json.load(open(os.path.join(club, "edit/timings.json")))
S = T["sentences"]
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"


def find(sc, k):
    return next(s for s in S if s["scene"] == sc and s["k"] == k)


def ts(x):
    ms = int(round(max(0, x) * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


outdir = os.path.join(club, "shorts"); os.makedirs(outdir, exist_ok=True)
for sh in json.load(open(cfg)):
    a = find(*sh["from"])["start"] - 0.4
    last = find(*sh["to"]); b = last["end"] + 1.2
    srt = os.path.join(outdir, sh["id"] + ".srt")
    with open(srt, "w", encoding="utf-8") as f:
        i = 1
        for s in S:
            if s["start"] >= a and s["end"] <= b + 0.01:
                lines = textwrap.wrap(s["text"], 26)
                groups = [lines[j:j + 2] for j in range(0, len(lines), 2)]
                tot = sum(len(" ".join(g)) for g in groups); t0 = s["start"] - a
                for g in groups:
                    d = (s["end"] - s["start"]) * len(" ".join(g)) / tot
                    f.write(f"{i}\n{ts(t0)} --> {ts(t0 + d)}\n" + "\n".join(g) + "\n\n"); i += 1; t0 += d
    title = sh["title"].replace("'", "’").replace(":", "\\:")
    vf = (
        "[0:v]split[a][b];"
        "[a]scale=-2:1920,crop=1080:1920,boxblur=30:2,eq=brightness=-0.25[bg];"
        "[b]scale=1080:-2[fg];"
        "[bg][fg]overlay=0:(H-h)/2-80,"
        f"drawtext=fontfile={FONT}:text='{title}':fontcolor=0xF3EDE4:fontsize=74:x=(w-text_w)/2:y=230:"
        "box=1:boxcolor=0xC8102E@1:boxborderw=26,"
        f"subtitles={srt}:force_style='FontName=Inter Display,FontSize=17,Bold=1,PrimaryColour=&H00E4EDF3,"
        "OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV=120'"
    )
    out = os.path.join(outdir, sh["id"] + ".mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{a:.2f}", "-to", f"{b:.2f}", "-i", video,
                    "-filter_complex", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-af", "afade=t=out:st=" + f"{b-a-0.8:.2f}" + ":d=0.8", out], check=True)
    print(sh["id"], f"{b-a:.1f}s", out)
