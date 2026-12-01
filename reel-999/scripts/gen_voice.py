"""Génère la voix off scène par scène (edge-tts) + timings mot à mot -> src/timings.json"""
import asyncio, json, os, subprocess, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = json.load(open(os.path.join(ROOT, "script.json"), encoding="utf-8"))
PROXY = os.environ.get("HTTPS_PROXY") or None

def dur(p):
    return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p],capture_output=True,text=True).stdout)

async def one(scene):
    text = " ".join(c["voix"] for c in scene["chunks"])
    out = os.path.join(ROOT, "public", "voix", f"{scene['id']}.mp3")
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
    return {"id": scene["id"], "file": f"voix/{scene['id']}.mp3", "duration": dur(out), "chunks": chunks}

async def main():
    res = []
    for sc in S["scenes"]:
        r = await one(sc); res.append(r); print(sc["id"], round(r["duration"], 2), "s")
    gap = S["gapSeconds"]; t = 0
    for r in res:
        r["start"] = round(t, 3); t += r["duration"] + gap
    override = os.path.exists(os.path.join(ROOT, "public", "voix.mp3"))
    json.dump({"fps": 30, "gap": gap, "total": t, "voiceOverride": override, "scenes": res},
              open(os.path.join(ROOT, "src", "timings.json"), "w"), ensure_ascii=False, indent=1)
    print("TOTAL", round(t, 2), "s | override voix.mp3:", override)

asyncio.run(main())
