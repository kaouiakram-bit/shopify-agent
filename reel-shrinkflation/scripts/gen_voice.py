"""Génère la voix off scène par scène (edge-tts) + timings mot à mot -> src/timings.json"""
import asyncio, json, os, subprocess, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(os.path.join(ROOT, "script.json"), encoding="utf-8"))
PROXY = os.environ.get("HTTPS_PROXY") or None

def dur(p):
    return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p],capture_output=True,text=True).stdout)

SR = 48000
MAX_GAP, MAX_GAP_SUSPENSE, LEAD, TAIL = 0.40, 0.55, 0.06, 0.18


def tighten(mp3, words, text, wav_out):
    """Resserre le rythme : pauses entre mots plafonnées, silences de début/fin coupés.
    Recalcule le timing des mots. Écrit un WAV."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    segs, shift_at = [], []  # (début, fin) en secondes à garder
    start = max(0.0, words[0]["t"] - LEAD)
    cur = start
    pos = 0
    for i in range(len(words) - 1):
        a, b = words[i], words[i + 1]
        end_a = a["t"] + a["d"]
        gap = b["t"] - end_a
        j = text.find(a["w"], pos); pos = j + len(a["w"]) if j >= 0 else pos
        after = text[pos:pos + 3]
        lim = MAX_GAP_SUSPENSE if "…" in after else MAX_GAP
        if gap > lim:
            cut_from = end_a + lim / 2
            cut_to = b["t"] - lim / 2
            segs.append((cur, cut_from)); cur = cut_to
    last = words[-1]
    segs.append((cur, min(len(x) / SR, last["t"] + last["d"] + TAIL)))
    out, newt, acc = [], [], 0.0
    mapping = []
    for (s0, s1) in segs:
        out.append(x[int(s0 * SR):int(s1 * SR)])
        mapping.append((s0, s1, acc)); acc += s1 - s0
    y = np.concatenate(out)
    fade = int(0.004 * SR)  # micro-fondus aux coupes (pas de clic)
    off = 0
    for o in out:
        n = len(o)
        if n > 2 * fade:
            y[off:off + fade] *= np.linspace(0, 1, fade); y[off + n - fade:off + n] *= np.linspace(1, 0, fade)
        off += n
    def remap(t):
        for (s0, s1, a0) in mapping:
            if t < s1: return a0 + max(0.0, t - s0)
        return acc
    for w in words: w["t"] = round(remap(w["t"]), 4)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s16le", wav_out], input=y.astype(np.float32).tobytes(), check=True)
    return words


def srt_time(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s_, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s_:02d},{ms:03d}"


async def one(scene, num):
    text = " ".join(c["voix"] for c in scene["chunks"])
    out = os.path.join(ROOT, "public", "voix", f"scene{num}.raw.mp3")
    for attempt in range(4):
        try:
            com = edge_tts.Communicate(text, S["voice"], rate=S["rate"], boundary="WordBoundary", proxy=PROXY)
            words, audio = [], bytearray()
            async for ch in com.stream():
                if ch["type"] == "audio": audio += ch["data"]
                elif ch["type"] == "WordBoundary":
                    words.append({"w": ch["text"], "t": ch["offset"]/1e7, "d": ch["duration"]/1e7})
            break
        except Exception as e:
            print("retry", scene["id"], e); await asyncio.sleep(2*(attempt+1))
    open(out, "wb").write(audio)
    wav = out.replace(".raw.mp3", ".wav")
    words = tighten(out, words, text, wav)
    os.remove(out)
    out = wav.replace(".wav", ".mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "192k", out], check=True)
    os.remove(wav)
    # sous-titres mot à mot (équivalent --write-subtitles, au niveau du mot)
    with open(out.replace(".mp3", ".srt"), "w", encoding="utf-8") as fh:
        for k, w in enumerate(words):
            fh.write(f"{k + 1}\n{srt_time(w['t'])} --> {srt_time(w['t'] + w['d'])}\n{w['w']}\n\n")
    # aligner les mots sur les offsets caractères -> début de chaque chunk
    pos, wpos = 0, []
    for w in words:
        i = text.find(w["w"], pos); i = pos if i < 0 else i
        wpos.append(i); pos = i + len(w["w"])
    chunks, start = [], 0
    for c in scene["chunks"]:
        cs, ce = start, start + len(c["voix"])
        idx = [k for k, p in enumerate(wpos) if cs <= p < ce]
        chunks.append({"ecran": c["ecran"], "voix": c["voix"],
                       "t": words[idx[0]]["t"] if idx else None,
                       "end": (words[idx[-1]]["t"] + words[idx[-1]]["d"]) if idx else None,
                       "words": [words[k] for k in idx]})
        start = ce + 1
    return {"id": scene["id"], "file": f"voix/scene{num}.mp3", "duration": dur(out), "chunks": chunks}

async def main():
    res = []
    for i, sc in enumerate(S["scenes"]):
        r = await one(sc, i + 1); res.append(r); print(sc["id"], round(r["duration"], 2), "s")
    gap = S["gapSeconds"]; t = 0
    for r in res:
        r["start"] = round(t, 3); t += r["duration"] + gap
    override = os.path.exists(os.path.join(ROOT, "public", "voix.mp3"))
    json.dump({"fps": 30, "gap": gap, "total": t, "voiceOverride": override, "scenes": res},
              open(os.path.join(ROOT, "src", "timings.json"), "w"), ensure_ascii=False, indent=1)
    print("TOTAL", round(t, 2), "s | override voix.mp3:", override)

asyncio.run(main())
