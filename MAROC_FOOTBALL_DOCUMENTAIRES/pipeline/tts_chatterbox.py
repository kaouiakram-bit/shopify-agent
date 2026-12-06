"""Narration with Chatterbox Multilingual, sentence by sentence, keeping the best take.

Channel voice = Chatterbox's built-in default conditioning (synthetic, not a clone of any
real person) + fixed generation settings in assets/voice/voice_profile.json.

Usage:
  python tts_chatterbox.py SENTENCES.json OUT_DIR [--takes 2] [--limit N] [--start K] [--device cpu|mps|cuda]
SENTENCES.json = [{"id": "s001", "audio": "a_xxx", "text": "...", "tts": "..."}, ...] (from build_sentences.py)
Writes OUT_DIR/<audio>.wav (best take) and OUT_DIR/takes_<start>.json (scores of every take).
Takes: the first take is kept if it scores well; extra takes are only generated when it does not.
Best take = closest speaking rate to target, with no long internal silence and no clipping.
Already generated sentences are skipped, so the script can be stopped and resumed.
"""
import argparse, json, os, time
import numpy as np
import torch
import torchaudio as ta

HERE = os.path.dirname(os.path.abspath(__file__))
PROFILE = os.path.join(HERE, "..", "assets", "voice", "voice_profile.json")
GOOD_ENOUGH = -2.5  # score above which the first take is accepted without retakes


def pick_device(forced):
    if forced:
        return forced
    if torch.backends.mps.is_available():
        return "mps"
    if torch.cuda.is_available():
        return "cuda"
    return "cpu"


def score(wav, sr, text, target_cps):
    x = wav.squeeze().cpu().numpy()
    dur = len(x) / sr
    if dur < 0.3:
        return -1e9, {"dur": dur}
    peak = float(np.abs(x).max())
    frame = int(sr * 0.02)
    n = len(x) // frame
    rms = np.sqrt((x[: n * frame].reshape(n, frame) ** 2).mean(axis=1) + 1e-12)
    silent = rms < 0.01
    idx = np.where(~silent)[0]
    core = silent[idx[0]: idx[-1] + 1] if len(idx) else silent
    longest, cur = 0, 0
    for s in core:
        cur = cur + 1 if s else 0
        longest = max(longest, cur)
    longest_s = longest * 0.02
    cps = len(text) / max(dur, 0.1)
    s = -abs(cps - target_cps)
    if longest_s > 0.9:
        s -= 10 * (longest_s - 0.9)
    if peak > 0.99:
        s -= 3
    if cps < target_cps * 0.55 or cps > target_cps * 1.6:  # truncated or rambling take
        s -= 20
    return s, {"dur": round(dur, 2), "cps": round(cps, 2), "longest_pause": round(longest_s, 2), "peak": round(peak, 3)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sentences")
    ap.add_argument("out")
    ap.add_argument("--takes", type=int, default=2, help="max takes per sentence")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--start", type=int, default=0)
    ap.add_argument("--device", default="")
    a = ap.parse_args()
    prof = json.load(open(PROFILE))
    os.makedirs(a.out, exist_ok=True)
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    dev = pick_device(a.device)
    if dev == "cpu":
        torch.set_num_threads(os.cpu_count() or 4)
    print("device:", dev, flush=True)
    t0 = time.time()
    model = ChatterboxMultilingualTTS.from_pretrained(device=dev)
    print(f"model loaded in {time.time()-t0:.0f}s", flush=True)
    sents = json.load(open(a.sentences))[a.start:]
    if a.limit:
        sents = sents[: a.limit]
    log_path = os.path.join(a.out, f"takes_{a.start:03d}.json")
    log = json.load(open(log_path)) if os.path.exists(log_path) else {}
    for s in sents:
        stem = s.get("audio", s["id"])
        dst = os.path.join(a.out, stem + ".wav")
        if os.path.exists(dst):
            continue
        best, takes = None, []
        for k in range(a.takes):
            torch.manual_seed(prof["seed"] + k)
            t1 = time.time()
            with torch.inference_mode():
                wav = model.generate(
                    s.get("tts", s["text"]),
                    language_id=prof["language_id"],
                    exaggeration=prof["exaggeration"],
                    cfg_weight=prof["cfg_weight"],
                    temperature=prof["temperature"],
                )
            sc, info = score(wav, model.sr, s.get("tts", s["text"]), prof["target_cps"])
            info.update({"take": k, "score": round(sc, 2), "gen_s": round(time.time() - t1, 1)})
            takes.append(info)
            if best is None or sc > best[0]:
                best = (sc, wav, k)
            if sc >= GOOD_ENOUGH:
                break
        ta.save(dst, best[1].cpu(), model.sr)
        log[stem] = {"id": s["id"], "text": s.get("tts", s["text"]), "chosen": best[2], "takes": takes}
        json.dump(log, open(log_path, "w"), ensure_ascii=False, indent=1)
        print(s["id"], "chosen take", best[2], takes[best[2]], flush=True)


if __name__ == "__main__":
    main()
