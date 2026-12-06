import type { Asset, City, Cue, DocScript, Timeline, TimelineScene, TimelineShot } from "../lib/types.js";
import type { NarrationManifest } from "./voice.js";
import { splitCues } from "./subtitles.js";

export const INTRO_SEC = 7;
export const CHAPTER_SEC = 4;
export const SEG_PAD_SEC = 0.7;
export const NARRATION_LEAD_SEC = 0.25;
export const OUTRO_SEC = 16;
export const MAX_EXTRA_PAUSE_SEC = 3.5;

const KB_PATTERNS = [
  { fromScale: 1.05, toScale: 1.18, fromX: -2, toX: 2, fromY: 0, toY: -1 },
  { fromScale: 1.2, toScale: 1.06, fromX: 2, toX: -1, fromY: -1, toY: 1 },
  { fromScale: 1.08, toScale: 1.16, fromX: 0, toX: 0, fromY: 2, toY: -2 },
  { fromScale: 1.16, toScale: 1.04, fromX: -1, toX: 2, fromY: 1, toY: 0 },
];

export interface TimelineInput {
  script: DocScript;
  narration: NarrationManifest;
  assets: Asset[];
  city: City;
  fps: number;
  width: number;
  height: number;
  targetSeconds: number;
  musicSrc?: string;
  /** Ouverture « cold open » : le premier passage narré précède le titre (style documentaire premium). */
  coldOpen?: boolean;
}

const credit = (a: Asset) => `${a.author.slice(0, 60)} · ${a.license} · ${a.source === "wikimedia" ? "Wikimedia Commons" : a.source}`;

export function buildTimeline(input: TimelineInput): { timeline: Timeline; warnings: string[] } {
  const { script, narration, assets, city, fps } = input;
  const warnings: string[] = [];
  const f = (s: number) => Math.round(s * fps);
  const segments = script.chapters.flatMap((c) => c.segments);
  const clipOf = (id: string) => {
    const c = narration.clips.find((x) => x.segmentId === id);
    if (!c) throw new Error(`Narration manquante pour le segment ${id}`);
    return c;
  };

  // durée de base puis répartition des pauses pour approcher la durée cible
  const narrationSec = segments.reduce((s, seg) => s + clipOf(seg.id).duration + NARRATION_LEAD_SEC + SEG_PAD_SEC, 0);
  const base = INTRO_SEC + OUTRO_SEC + script.chapters.length * CHAPTER_SEC + narrationSec;
  let extra = 0;
  if (base < input.targetSeconds) {
    extra = Math.min(MAX_EXTRA_PAUSE_SEC, (input.targetSeconds - base) / segments.length);
    const reached = base + extra * segments.length;
    if (reached < input.targetSeconds - 20) warnings.push(`Durée estimée ${Math.round(reached)} s : inférieure à la cible (${input.targetSeconds} s). Allongez le scénario.`);
  } else if (base > input.targetSeconds + 60) {
    warnings.push(`Durée ${Math.round(base)} s : dépasse la cible de plus d'une minute. Raccourcissez le scénario.`);
  }

  const scenes: TimelineScene[] = [];
  const narrationTrack: Timeline["narration"] = [];
  const cues: Cue[] = [];
  let t = 0; // frames
  let kb = 0;
  const shot = (a: Asset | undefined, start: number, duration: number): TimelineShot => ({
    asset: a?.file || "",
    type: a?.type || "image",
    start,
    duration,
    kenBurns: KB_PATTERNS[kb++ % KB_PATTERNS.length],
    isHistoric: a?.isHistoric ?? false,
    credit: a ? credit(a) : "",
    aspect: a ? a.width / a.height : 16 / 9,
  });
  const assetsFor = (segId: string) => assets.filter((a) => a.segmentIds.includes(segId));
  const introAsset = assets.find((a) => a.isHistoric && a.width > a.height) || assets[0];

  const coldOpen = input.coldOpen !== false && script.chapters[0].segments.length > 1;
  const emitSegment = (seg: (typeof segments)[number]) => {
    const clip = clipOf(seg.id);
    const segFrames = f(NARRATION_LEAD_SEC + clip.duration + SEG_PAD_SEC + extra);
    const list = assetsFor(seg.id);
    const shots: TimelineShot[] = [];
    if (list.length === 0) shots.push(shot(undefined, t, segFrames));
    else {
      const each = Math.floor(segFrames / list.length);
      list.forEach((a, i) => shots.push(shot(a, t + i * each, i === list.length - 1 ? segFrames - each * i : each)));
    }
    scenes.push({ kind: "segment", start: t, duration: segFrames, caption: seg.visual.caption, shots });
    const nStart = t + f(NARRATION_LEAD_SEC);
    narrationTrack.push({ src: clip.file, start: nStart, duration: f(clip.duration) });
    cues.push(...splitCues(seg.text, nStart / fps, clip.duration));
    t += segFrames;
  };

  if (coldOpen) emitSegment(script.chapters[0].segments[0]);
  scenes.push({ kind: "intro", start: t, duration: f(INTRO_SEC), title: script.title, subtitle: script.subtitle, shots: [shot(introAsset, t, f(INTRO_SEC))] });
  t += f(INTRO_SEC);

  script.chapters.forEach((ch, ci) => {
    const segs = coldOpen && ci === 0 ? ch.segments.slice(1) : ch.segments;
    const chAsset = assetsFor(segs[0].id)[0];
    scenes.push({ kind: "chapter", start: t, duration: f(CHAPTER_SEC), title: ch.title, chapterIndex: ci + 1, shots: [shot(chAsset, t, f(CHAPTER_SEC))] });
    t += f(CHAPTER_SEC);
    for (const seg of segs) emitSegment(seg);
  });

  const outroAsset = assets.filter((a) => !a.isHistoric).slice(-1)[0] || introAsset;
  scenes.push({ kind: "outro", start: t, duration: f(OUTRO_SEC), title: script.title, shots: [shot(outroAsset, t, f(OUTRO_SEC))] });
  t += f(OUTRO_SEC);

  const timeline: Timeline = {
    fps,
    width: input.width,
    height: input.height,
    durationInFrames: t,
    title: script.title,
    subtitle: script.subtitle,
    cityNameFr: city.nameFr,
    scenes,
    narration: narrationTrack,
    music: input.musicSrc ? { src: input.musicSrc, volume: 0.22 } : undefined,
    cues,
    credits: [
      { section: "إنتاج · Production", lines: ["Morocco Documentary AI Studio"] },
      { section: "التعليق الصوتي · Narration", lines: [narration.provider === "elevenlabs" ? "صوت الراوي (مستنسخ بموافقته)" : narration.provider === "edge" ? "صوت اصطناعي مؤقت للمعاينة" : "—"] },
      { section: "المصادر · Sources", lines: script.sources.map((s) => s.title) },
      { section: "الصور · Images", lines: assets.map((a) => `${a.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, "")} — ${a.author.slice(0, 50)} — ${a.license}`) },
    ],
  };
  return { timeline, warnings };
}
