"""Normalisation du texte français pour la synthèse vocale et la comparaison ASR."""
import re, unicodedata
from num2words import num2words

SUBS = [
    (r"Mohammed-V", "Mohammed Cinq"),
    (r"\bAl-Hilal\b", "Al Hilal"),
    (r"\bCAF\b", "CAF"),
]

def _num(m):
    return num2words(int(m.group(0)), lang="fr")

def for_tts(t: str) -> str:
    for a, b in SUBS:
        t = re.sub(a, b, t)
    # saisons 1956-1957 / 2025-2026 -> "1956, 1957"
    t = re.sub(r"\b(\d{4})-(\d{4})\b", r"\1, \2", t)
    t = re.sub(r"\b\d+\b", _num, t)
    return t

def _ord(m):
    return num2words(int(m.group(1)), lang="fr", to="ordinal")


def for_compare(t: str) -> str:
    t = re.sub(r"\b(\d+)(?:e|ème|eme)\b", _ord, t)
    t = for_tts(t).lower()
    t = unicodedata.normalize("NFD", t)
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = re.sub(r"[^a-z ]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()
