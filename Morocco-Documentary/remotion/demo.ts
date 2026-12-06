import type { Timeline } from "../server/lib/types";

/** Timeline de démonstration (sans fichiers) pour Remotion Studio. */
export const demoTimeline: Timeline = {
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: 30 * 20,
  title: "الجديدة",
  subtitle: "مازاغان — المدينة البرتغالية",
  cityNameFr: "El Jadida",
  scenes: [
    { kind: "intro", start: 0, duration: 210, title: "الجديدة", subtitle: "مازاغان — المدينة البرتغالية", shots: [] },
    { kind: "chapter", start: 210, duration: 120, title: "حصن على المحيط", chapterIndex: 1, shots: [] },
    { kind: "segment", start: 330, duration: 270, caption: "مازاغان، 1514", shots: [] },
  ],
  narration: [],
  cues: [
    { start: 11.2, end: 14.5, text: "على ساحل دكالة، حيث يلتقي المحيط بالسهول الخصبة،" },
    { start: 14.5, end: 19.5, text: "تقف مدينة حملت أسماء كثيرة عبر القرون." },
  ],
  credits: [],
};
