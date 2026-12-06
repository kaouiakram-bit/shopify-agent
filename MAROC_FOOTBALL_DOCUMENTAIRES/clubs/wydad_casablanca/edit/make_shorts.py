"""Cut 3 vertical Shorts (1080x1920, <= 59 s) out of the rendered episode.

Run after render.py:  python make_shorts.py
Each Short = a run of whole sentences from out/timeline.json: the 16:9 picture sits in the middle,
a blurred copy fills the frame, a title is written on top and the subtitles are burned in.
Writes ../shorts/short_N.mp4 + short_N.srt
"""
import json, os, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.join(HERE, "..")
OUT = os.path.join(EP, "shorts")
FONTS = os.path.abspath(os.path.join(EP, "..", "..", "assets", "fonts"))
SRC = os.path.join(HERE, "out", "wydad_v1.mp4")

SHORTS = [  # (first sentence prefix, last sentence prefix, title lines)
    ("Casablanca, à la fin", "Deux ans plus tard, en 1939", ["Ce club de foot", "est né dans une piscine"]),
    ("Deux ans plus tard, nous", "L'Espérance garde le titre", ["Radès 2019 :", "la finale sans fin"]),
    ("Il faut patienter", "Vingt-cinq ans après 1992", ["2017 : la tête", "qui a attendu 25 ans"]),
]


def t(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    os.makedirs(OUT, exist_ok=True)
    tl = json.load(open(os.path.join(HERE, "out", "timeline.json")))["sentences"]
    for n, (a, b, title) in enumerate(SHORTS, 1):
        i = next(k for k, s in enumerate(tl) if s["text"].startswith(a))
        j = next(k for k, s in enumerate(tl) if s["text"].startswith(b))
        st, en = tl[i]["start"] - 0.4, tl[j]["end"] + 0.9
        if en - st > 59:
            print(f"short {n}: {en-st:.1f}s > 59 s, trimmed to whole sentences")
            while en - st > 59 and j > i:
                j -= 1
                en = tl[j]["end"] + 0.9
        srt = os.path.join(OUT, f"short_{n}.srt")
        with open(srt, "w", encoding="utf-8") as f:
            for k, s in enumerate(tl[i:j + 1], 1):
                f.write(f"{k}\n{t(s['start'] - st)} --> {t(s['end'] - st + 0.15)}\n{s['text']}\n\n")
        txt = os.path.join(OUT, f"_title_{n}.txt")
        open(txt, "w", encoding="utf-8").write("\n".join(title))
        dur = en - st
        vf = (f"[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=28,"
              f"eq=brightness=-0.18[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2-60[v1];"
              f"[v1]drawtext=fontfile={FONTS}/InterDisplay-Black.otf:textfile={txt}:fontsize=74:fontcolor=0xF2EDE4:"
              f"line_spacing=14:x=(w-text_w)/2:y=260:box=1:boxcolor=0xB0151E@0.92:boxborderw=26[v2];"
              f"[v2]subtitles={srt}:fontsdir={FONTS}:force_style='FontName=Inter,Bold=1,FontSize=15,"
              f"PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,"
              f"Alignment=2,MarginV=230,MarginL=40,MarginR=40'[v]")
        out = os.path.join(OUT, f"short_{n}.mp4")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{st:.3f}", "-t", f"{dur:.3f}", "-i", SRC,
                        "-filter_complex", vf, "-map", "[v]", "-map", "0:a",
                        "-af", f"afade=t=in:d=0.3,afade=t=out:st={dur - 0.6:.3f}:d=0.6",
                        "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out], check=True)
        os.remove(txt)
        print(f"short {n}: {dur:.1f}s -> {out}")


if __name__ == "__main__":
    main()
