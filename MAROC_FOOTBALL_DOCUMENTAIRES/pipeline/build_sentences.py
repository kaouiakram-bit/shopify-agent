"""Turn a script markdown (one narration sentence per line) into sentences.json.

Each entry: id, section, text (for subtitles), tts (spoken form: numbers in words,
pronunciation fixes), claims (list of claim ids),
audio (file stem = hash of the spoken text, so inserting sentences never invalidates generated audio).
Usage: python build_sentences.py script.md sentences.json
"""
import hashlib, json, re, sys
from num2words import num2words

PRONUNCIATION = {
    "Mohammed-V": "Mohammed Cinq",
    "CAF": "Caf",
    "Benjelloun": "Benjelloune",
    "Juventus": "Juventousse",
    "Al Ain": "Al Aïne",
}


def spoken(text):
    t = text
    for a, b in PRONUNCIATION.items():
        t = t.replace(a, b)
    # seasons like 2025-2026
    t = re.sub(r"\b(\d{4})-(\d{4})\b", lambda m: f"{m.group(1)} {m.group(2)}", t)
    # dates "8 mai" etc. and years / plain integers
    t = re.sub(r"\b\d+\b", lambda m: num2words(int(m.group(0)), lang="fr"), t)
    return t


def main(src, dst):
    out, section, n = [], "", 0
    for line in open(src, encoding="utf-8"):
        line = line.strip()
        if line.startswith("## "):
            section = line[3:]
            continue
        if not line or line.startswith(("#", "[VIS", "Format", "[Cxx", "Une ligne")):
            continue
        claims = re.findall(r"C\d\d", " ".join(re.findall(r"\[([^\]]*)\]", line)))
        text = re.sub(r"\s*\[[^\]]*\]", "", line).strip()
        n += 1
        tts = spoken(text)
        audio = "a_" + hashlib.sha1(tts.encode("utf-8")).hexdigest()[:10]
        out.append({"id": f"s{n:03d}", "audio": audio, "section": section, "text": text, "tts": tts, "claims": claims})
    json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    words = sum(len(s["text"].split()) for s in out)
    print(f"{len(out)} sentences, {words} words")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
