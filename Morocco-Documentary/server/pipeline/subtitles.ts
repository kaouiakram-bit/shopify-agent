import type { Cue } from "../lib/types.js";

const MAX_CHARS = 64; // ≈ 2 lignes de 32 caractères

/** Découpe un texte arabe en sous-titres lisibles et les répartit sur la durée de la narration. */
export function splitCues(text: string, startSec: number, durationSec: number): Cue[] {
  const phrases = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!؟?؛،:])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const ph of phrases) {
    if (ph.length <= MAX_CHARS) {
      chunks.push(ph);
      continue;
    }
    const words = ph.split(" ");
    const parts = Math.ceil(ph.length / MAX_CHARS);
    const target = ph.length / parts;
    let cur = "";
    for (const w of words) {
      if (cur && (cur + " " + w).length > target + 8) {
        chunks.push(cur);
        cur = w;
      } else cur = cur ? `${cur} ${w}` : w;
    }
    if (cur) chunks.push(cur);
  }
  const totalChars = chunks.reduce((s, c) => s + c.length, 0) || 1;
  const cues: Cue[] = [];
  let t = startSec;
  for (const c of chunks) {
    const d = (c.length / totalChars) * durationSec;
    cues.push({ start: round(t), end: round(t + d - 0.05), text: c });
    t += d;
  }
  return cues;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Coupe un sous-titre en deux lignes équilibrées. */
export function twoLines(text: string): string[] {
  if (text.length <= 34) return [text];
  const words = text.split(" ");
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const diff = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

const RLM = "‏";
const ts = (s: number, sep: string) => {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}${sep}${String(r).padStart(3, "0")}`;
};

/** SRT avec marques RTL (affichage correct de la ponctuation arabe dans les lecteurs). */
export function toSrt(cues: Cue[]) {
  return cues
    .map((c, i) => `${i + 1}\n${ts(c.start, ",")} --> ${ts(c.end, ",")}\n${twoLines(c.text).map((l) => RLM + l + RLM).join("\n")}\n`)
    .join("\n");
}

export function toVtt(cues: Cue[]) {
  return "WEBVTT\n\n" + cues.map((c) => `${ts(c.start, ".")} --> ${ts(c.end, ".")}\n${twoLines(c.text).map((l) => RLM + l + RLM).join("\n")}\n`).join("\n");
}

export function clipCues(cues: Cue[], maxSec: number): Cue[] {
  return cues.filter((c) => c.start < maxSec).map((c) => ({ ...c, end: Math.min(c.end, maxSec) }));
}
