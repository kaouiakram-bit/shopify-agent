import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";
import { readJson, writeJson } from "./util.js";
import { STAGES, type City, type Project, type ProjectSettings, type StageName, type StageState } from "./types.js";

export function listCities(): City[] {
  return readJson<City[]>(path.join(config.root, "config", "cities.json"));
}

export function getCity(slug: string): City {
  const c = listCities().find((x) => x.slug === slug);
  if (!c) throw new Error(`Ville inconnue : ${slug}`);
  return c;
}

export const projectDir = (id: string) => path.join(config.projectsDir, id);
export const projectFile = (id: string, ...p: string[]) => path.join(projectDir(id), ...p);

export function loadProject(id: string): Project {
  return readJson<Project>(projectFile(id, "project.json"));
}

export function saveProject(p: Project) {
  p.updatedAt = new Date().toISOString();
  writeJson(projectFile(p.id, "project.json"), p);
}

export function listProjects(): Project[] {
  if (!fs.existsSync(config.projectsDir)) return [];
  return fs
    .readdirSync(config.projectsDir)
    .filter((d) => fs.existsSync(path.join(config.projectsDir, d, "project.json")))
    .map((d) => loadProject(d))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function defaultSettings(): ProjectSettings {
  return {
    voiceProvider: "auto",
    targetSeconds: config.targetSeconds,
    previewSeconds: config.previewSeconds,
    width: config.width,
    height: config.height,
    fps: config.fps,
    useClaude: true,
    dialect: "darija",
  };
}

export function createProject(citySlug: string, settings: Partial<ProjectSettings> = {}): Project {
  getCity(citySlug);
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const id = `${citySlug}-${stamp}`;
  const stages = Object.fromEntries(STAGES.map((s) => [s, { status: "pending" } as StageState])) as Record<StageName, StageState>;
  const p: Project = {
    id,
    city: citySlug,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "created",
    settings: { ...defaultSettings(), ...settings },
    stages,
    rejections: [],
    warnings: [],
    logs: [],
  };
  fs.mkdirSync(projectDir(id), { recursive: true });
  saveProject(p);
  return p;
}

export function log(p: Project, msg: string) {
  const line = `[${new Date().toISOString().slice(11, 19)}] ${msg}`;
  p.logs.push(line);
  if (p.logs.length > 500) p.logs = p.logs.slice(-500);
  console.log(`[${p.id}] ${msg}`);
  saveProject(p);
}

/** Remet à "pending" une étape et toutes les suivantes (ex. après modification du script). */
export function invalidateFrom(p: Project, stage: StageName) {
  const idx = STAGES.indexOf(stage);
  for (const s of STAGES.slice(idx)) p.stages[s] = { status: "pending" };
  if (idx <= STAGES.indexOf("preview")) {
    p.preview = undefined;
    p.approval = undefined;
    p.final = undefined;
  }
  saveProject(p);
}
