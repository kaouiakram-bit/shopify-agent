import { config } from "../lib/config.js";
import { getCity, loadProject, log, projectFile, saveProject } from "../lib/store.js";
import { readJson, writeJson } from "../lib/util.js";
import { STAGES, type Asset, type DocScript, type Project, type StageName, type Timeline } from "../lib/types.js";
import { runResearch } from "./research.js";
import { runScript } from "./script.js";
import { runAssets } from "./assets.js";
import { runVoice, type NarrationManifest } from "./voice.js";
import { runMusic } from "./music.js";
import { buildTimeline } from "./timeline.js";
import { renderVideo } from "./render.js";
import { approve, assertApprovedForFullRender, productionFingerprint } from "./approval.js";

// File d'attente : une production à la fois (le rendu sollicite toute la machine).
let queue: Promise<unknown> = Promise.resolve();
const running = new Set<string>();
export const isRunning = (id: string) => running.has(id);

function enqueue(id: string, job: () => Promise<void>) {
  running.add(id);
  queue = queue.then(job).catch((e) => console.error(e)).finally(() => running.delete(id));
  return queue;
}

async function stage(p: Project, name: StageName, fn: () => Promise<string | void>) {
  if (p.stages[name].status === "done") return;
  p.stages[name] = { status: "running", startedAt: new Date().toISOString(), progress: 0 };
  saveProject(p);
  try {
    const msg = await fn();
    p.stages[name] = { ...p.stages[name], status: "done", endedAt: new Date().toISOString(), progress: 1, message: msg || undefined };
    saveProject(p);
  } catch (e) {
    p.stages[name] = { ...p.stages[name], status: "error", endedAt: new Date().toISOString(), message: (e as Error).message };
    p.status = "error";
    log(p, `ERREUR (${name}) : ${(e as Error).message}`);
    throw e;
  }
}

const progress = (p: Project, name: StageName) => (v: number) => {
  p.stages[name].progress = v;
  saveProject(p);
};

/** Production automatique jusqu'à l'extrait de 60 secondes (puis attente de validation). */
export async function produceUntilPreview(id: string) {
  const p = loadProject(id);
  const city = getCity(p.city);
  const L = (m: string) => log(p, m);
  p.status = "running";
  p.warnings = [];
  saveProject(p);
  try {
    await stage(p, "research", async () => {
      const r = await runResearch(id, city, L);
      p.warnings.push(...r.notes.filter((n) => !n.startsWith("Article introuvable")));
      return `${r.articles.length} articles, ${r.archives.length} documents d'archives`;
    });
    await stage(p, "script", async () => {
      const { script, warnings } = await runScript(id, city, { targetSeconds: p.settings.targetSeconds, useClaude: p.settings.useClaude, dialect: p.settings.dialect || "darija" }, L);
      p.warnings.push(...warnings);
      return `${script.chapters.length} chapitres (${script.origin})`;
    });
    const script = readJson<DocScript>(projectFile(id, "script.json"));
    await stage(p, "assets", async () => {
      const { assets, warnings } = await runAssets(id, city, script, L);
      p.warnings.push(...warnings);
      return `${assets.length} médias libres`;
    });
    await stage(p, "voice", async () => {
      const m = await runVoice(id, script, p.settings.voiceProvider, L, progress(p, "voice"));
      p.voiceUsed = { provider: m.provider, voice: m.voice };
      if (m.provider !== "elevenlabs") p.warnings.push("Voix de prévisualisation utilisée : votre voix clonée sera appliquée dès que la clé ElevenLabs et votre enregistrement seront fournis.");
      return `${m.provider} · ${m.voice}`;
    });
    const narration = readJson<NarrationManifest>(projectFile(id, "narration.json"));
    const estSeconds = narration.clips.reduce((s, c) => s + c.duration, 0) + 200;
    await stage(p, "music", async () => {
      await runMusic(id, Math.max(estSeconds, p.settings.targetSeconds + 60), L);
    });
    await stage(p, "timeline", async () => {
      const { timeline, warnings } = buildTimeline({
        script,
        narration,
        assets: readJson<Asset[]>(projectFile(id, "assets.json")),
        city,
        fps: p.settings.fps,
        width: p.settings.width,
        height: p.settings.height,
        targetSeconds: p.settings.targetSeconds,
        musicSrc: "audio/music.mp3",
      });
      p.warnings.push(...warnings);
      writeJson(projectFile(id, "timeline.json"), timeline);
      const secs = timeline.durationInFrames / timeline.fps;
      L(`Montage : ${timeline.scenes.length} scènes, durée totale ${Math.floor(secs / 60)} min ${Math.round(secs % 60)} s, ${timeline.cues.length} sous-titres`);
      return `${Math.floor(secs / 60)} min ${Math.round(secs % 60)} s`;
    });
    await stage(p, "preview", async () => {
      const timeline = readJson<Timeline>(projectFile(id, "timeline.json"));
      const r = await renderVideo({ projectId: id, timeline, kind: "preview", previewSeconds: p.settings.previewSeconds, log: L, onProgress: progress(p, "preview") });
      p.preview = { file: r.file, seconds: r.seconds, fingerprint: productionFingerprint(id), renderedAt: new Date().toISOString() };
      return `${Math.round(r.seconds)} s`;
    });
    p.stages.full = { status: "blocked", message: "En attente de votre validation de l'extrait de 60 secondes." };
    p.status = "awaiting_approval";
    L("✅ Extrait de 60 secondes prêt. Validation obligatoire avant la production complète.");
  } catch {
    p.status = "error";
    saveProject(p);
  }
}

export async function produceFull(id: string) {
  const p = loadProject(id);
  assertApprovedForFullRender(p); // règle obligatoire
  const L = (m: string) => log(p, m);
  p.status = "rendering_full";
  p.stages.full = { status: "pending" };
  saveProject(p);
  try {
    await stage(p, "full", async () => {
      const timeline = readJson<Timeline>(projectFile(id, "timeline.json"));
      const r = await renderVideo({ projectId: id, timeline, kind: "full", previewSeconds: p.settings.previewSeconds, log: L, onProgress: progress(p, "full") });
      p.final = { file: r.file, seconds: r.seconds, subtitles: r.subtitles, renderedAt: new Date().toISOString() };
      return `${Math.floor(r.seconds / 60)} min ${Math.round(r.seconds % 60)} s`;
    });
    p.status = "completed";
    L("🎬 Documentaire complet terminé.");
  } catch {
    p.status = "error";
    saveProject(p);
  }
}

export function startPreview(id: string) {
  return enqueue(id, () => produceUntilPreview(id));
}

export function startFull(id: string) {
  const p = loadProject(id);
  assertApprovedForFullRender(p); // vérifié avant mise en file
  return enqueue(id, () => produceFull(id));
}

export function approvePreview(id: string, fingerprint: string, notes?: string) {
  const p = loadProject(id);
  approve(p, fingerprint, notes);
  p.stages.full = { status: "pending", message: "Extrait validé : production complète autorisée." };
  log(p, `Extrait validé${notes ? ` (${notes})` : ""}.`);
  return p;
}

export function requestChanges(id: string, notes: string) {
  const p = loadProject(id);
  p.rejections.push({ at: new Date().toISOString(), notes });
  p.status = "changes_requested";
  p.approval = undefined;
  log(p, `Modifications demandées : ${notes}`);
  return p;
}

export { STAGES, config };
