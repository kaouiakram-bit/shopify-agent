export type VisualKind = "image" | "map" | "archive" | "video" | "title" | "quote";

export interface SegmentVisual {
  kind: VisualKind;
  /** Requête de recherche Wikimedia Commons pour illustrer le segment. */
  query?: string;
  /** Fichiers Commons imposés (ex. "File:El Jadida cistern.jpg"), prioritaires sur la recherche. */
  pin?: string[];
  /** Légende à l'écran (lieu / date), en arabe. */
  caption?: string;
}

export interface Segment {
  id: string;
  text: string;
  visual: SegmentVisual;
}

export interface Chapter {
  id: string;
  title: string;
  segments: Segment[];
}

export interface FactCheck {
  claim: string;
  status: "verified" | "to_verify";
  source?: string;
}

export interface DocScript {
  city: string;
  language: "ar";
  /** "darija" = arabe marocain parlé (par défaut) ; "msa" = arabe standard (fusha). */
  dialect?: "darija" | "msa";
  title: string;
  subtitle: string;
  logline: string;
  origin: "curated" | "claude" | "auto-draft";
  chapters: Chapter[];
  sources: { title: string; url: string }[];
  factCheck: FactCheck[];
}

export interface City {
  slug: string;
  nameAr: string;
  nameFr: string;
  historicName?: string;
  region: string;
  wiki: { ar: string; fr: string; en: string };
  extraWiki?: Partial<Record<"ar" | "fr" | "en", string[]>>;
  commonsQueries: string[];
  archiveQueries: string[];
  unesco?: boolean;
  featured?: boolean;
}

export interface Asset {
  id: string;
  file: string; // relatif au dossier projet
  title: string; // titre Commons ou identifiant
  source: "wikimedia" | "internet-archive" | "pexels" | "pixabay" | "local" | "generated";
  sourceUrl: string;
  author: string;
  license: string;
  licenseUrl?: string;
  width: number;
  height: number;
  type: "image" | "video";
  isHistoric: boolean;
  segmentIds: string[];
}

export const STAGES = ["research", "script", "assets", "voice", "music", "timeline", "preview", "full"] as const;
export type StageName = (typeof STAGES)[number];
export type StageStatus = "pending" | "running" | "done" | "error" | "skipped" | "blocked";

export interface StageState {
  status: StageStatus;
  message?: string;
  progress?: number;
  startedAt?: string;
  endedAt?: string;
}

export type ProjectStatus =
  | "created" | "running" | "awaiting_approval" | "changes_requested" | "approved" | "rendering_full" | "completed" | "error";

export interface ProjectSettings {
  voiceProvider: "auto" | "elevenlabs" | "edge" | "silent";
  targetSeconds: number;
  previewSeconds: number;
  width: number;
  height: number;
  fps: number;
  useClaude: boolean;
  dialect: "darija" | "msa";
}

export interface Project {
  id: string;
  city: string;
  createdAt: string;
  updatedAt: string;
  status: ProjectStatus;
  settings: ProjectSettings;
  stages: Record<StageName, StageState>;
  preview?: { file: string; fingerprint: string; renderedAt: string; seconds: number };
  approval?: { fingerprint: string; approvedAt: string; notes?: string };
  rejections: { at: string; notes: string }[];
  final?: { file: string; renderedAt: string; seconds: number; subtitles: string };
  voiceUsed?: { provider: string; voice: string };
  warnings: string[];
  logs: string[];
}

export interface TimelineShot {
  asset: string; // chemin relatif
  type: "image" | "video";
  start: number; // frames
  duration: number; // frames
  kenBurns: { fromScale: number; toScale: number; fromX: number; toX: number; fromY: number; toY: number };
  isHistoric: boolean;
  credit: string;
  aspect: number; // largeur / hauteur
}

export interface TimelineScene {
  kind: "intro" | "chapter" | "segment" | "outro";
  start: number;
  duration: number;
  title?: string;
  subtitle?: string;
  chapterIndex?: number;
  caption?: string;
  shots: TimelineShot[];
}

export interface Cue { start: number; end: number; text: string } // secondes

export interface Timeline {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  title: string;
  subtitle: string;
  cityNameFr: string;
  scenes: TimelineScene[];
  narration: { src: string; start: number; duration: number }[]; // frames
  music?: { src: string; volume: number };
  cues: Cue[];
  credits: { section: string; lines: string[] }[];
}
