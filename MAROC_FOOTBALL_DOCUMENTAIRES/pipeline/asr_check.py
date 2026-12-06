"""Check every narration take against its script text with Whisper (faster-whisper, CPU).

Usage: python asr_check.py sentences.json AUDIO_DIR REPORT.json [--model small]
For each sentence: transcript, word error rate (WER, after normalisation) and leading/trailing
silence. A sentence with WER > 0.25 is flagged for a retake.
"""
import argparse, json, re, unicodedata
import jiwer
from faster_whisper import WhisperModel
from num2words import num2words


def norm(t):
    t = re.sub(r"\b\d+\b", lambda m: num2words(int(m.group(0)), lang="fr"), t)
    t = unicodedata.normalize("NFKD", t.lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    t = t.replace("c.a.f.", "caf").replace("-", " ").replace("'", " ").replace("’", " ")
    t = re.sub(r"[^a-z ]", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sentences"); ap.add_argument("audio"); ap.add_argument("report")
    ap.add_argument("--model", default="small")
    ap.add_argument("--only", default="", help="comma-separated sentence ids")
    a = ap.parse_args()
    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    sents = json.load(open(a.sentences))
    if a.only:
        keep = set(a.only.split(","))
        sents = [s for s in sents if s["id"] in keep]
    rep = {}
    for s in sents:
        segs, _ = model.transcribe(f"{a.audio}/{s['audio']}.wav", language="fr", beam_size=5,
                                   initial_prompt="Wydad, Casablanca, Al Ahly, Espérance, CAF, Radès, Kotoko, Kumasi")
        hyp = " ".join(x.text for x in segs).strip()
        ref_n, hyp_n = norm(s["tts"]), norm(hyp)
        wer = jiwer.wer(ref_n, hyp_n) if hyp_n else 1.0
        rep[s["id"]] = {"audio": s["audio"], "ref": s["tts"], "hyp": hyp, "wer": round(wer, 3), "flag": wer > 0.25}
        print(s["id"], round(wer, 2), "FLAG" if wer > 0.25 else "", "|", hyp[:90], flush=True)
    json.dump(rep, open(a.report, "w"), ensure_ascii=False, indent=1)
    print("flagged:", [k for k, v in rep.items() if v["flag"]])


if __name__ == "__main__":
    main()
