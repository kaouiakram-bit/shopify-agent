import fs from "node:fs";
import path from "node:path";
import express from "express";
import multer from "multer";
import { config, setEnvVar } from "./lib/config.js";
import { createProject, getCity, invalidateFrom, listCities, listProjects, loadProject, log, projectDir, projectFile, saveProject } from "./lib/store.js";
import { readJson, writeJson } from "./lib/util.js";
import { STAGES, type StageName } from "./lib/types.js";
import { approvePreview, isRunning, requestChanges, startFull, startPreview } from "./pipeline/orchestrator.js";
import { ApprovalError } from "./pipeline/approval.js";
import { validateScript, countWords, targetWords } from "./pipeline/script.js";
import { addVoiceSample, cloneVoice, voiceStatus } from "./pipeline/voiceClone.js";
import { doctor } from "./doctor.js";

const app = express();
app.use(express.json({ limit: "5mb" }));
const upload = multer({ dest: path.join(config.dataDir, "uploads"), limits: { fileSize: 200 * 1024 * 1024 } });

const wrap = (fn: (req: express.Request, res: express.Response) => unknown) => async (req: express.Request, res: express.Response) => {
  try {
    const out = await fn(req, res);
    if (out !== undefined && !res.headersSent) res.json(out);
  } catch (e) {
    const status = e instanceof ApprovalError ? 409 : 400;
    res.status(status).json({ error: (e as Error).message });
  }
};

const view = (id: string) => {
  const p = loadProject(id);
  const city = getCity(p.city);
  const scriptFile = projectFile(id, "script.json");
  const script = fs.existsSync(scriptFile) ? readJson<any>(scriptFile) : null;
  const assets = readJson<any[]>(projectFile(id, "assets.json"), []);
  const timeline = readJson<any>(projectFile(id, "timeline.json"), null);
  return {
    ...p,
    running: isRunning(id),
    cityInfo: city,
    script,
    scriptWords: script ? countWords(script) : 0,
    targetWords: targetWords(p.settings.targetSeconds),
    assets,
    durationSeconds: timeline ? timeline.durationInFrames / timeline.fps : null,
  };
};

app.get("/api/doctor", wrap(() => doctor()));
app.get("/api/cities", wrap(() => {
  const projects = listProjects();
  return listCities().map((c) => ({ ...c, hasCuratedScript: ["json", "darija.json", "fusha.json"].some((e) => fs.existsSync(path.join(config.root, "config", "scripts", `${c.slug}.${e}`))), projects: projects.filter((p) => p.city === c.slug).length }));
}));
app.get("/api/projects", wrap(() => listProjects().map((p) => ({ id: p.id, city: p.city, status: p.status, createdAt: p.createdAt, running: isRunning(p.id) }))));
app.post("/api/projects", wrap((req) => {
  const { city, settings } = req.body || {};
  const p = createProject(city, settings);
  startPreview(p.id);
  return view(p.id);
}));
app.get("/api/projects/:id", wrap((req) => view(req.params.id)));

app.put("/api/projects/:id/script", wrap((req) => {
  const p = loadProject(req.params.id);
  if (isRunning(p.id)) throw new Error("Production en cours : attendez la fin avant de modifier le scénario.");
  const s = validateScript(req.body);
  writeJson(projectFile(p.id, "script.json"), s);
  invalidateFrom(p, "assets");
  p.status = "changes_requested";
  log(p, "Scénario modifié : médias, voix, montage et extrait seront régénérés.");
  return view(p.id);
}));

app.post("/api/projects/:id/rerun", wrap((req) => {
  const p = loadProject(req.params.id);
  if (isRunning(p.id)) throw new Error("Production déjà en cours.");
  const from = (req.body?.from || "preview") as StageName;
  if (!STAGES.includes(from) || from === "full") throw new Error("Étape invalide.");
  if (from === "script") fs.rmSync(projectFile(p.id, "script.json"), { force: true });
  if (req.body?.voiceProvider) p.settings.voiceProvider = req.body.voiceProvider;
  invalidateFrom(p, from);
  startPreview(p.id);
  return view(p.id);
}));

app.post("/api/projects/:id/approve", wrap((req) => {
  approvePreview(req.params.id, req.body?.fingerprint, req.body?.notes);
  if (req.body?.startFull !== false) startFull(req.params.id);
  return view(req.params.id);
}));
app.post("/api/projects/:id/request-changes", wrap((req) => {
  requestChanges(req.params.id, String(req.body?.notes || ""));
  return view(req.params.id);
}));
app.post("/api/projects/:id/full", wrap((req) => {
  startFull(req.params.id);
  return view(req.params.id);
}));

app.get("/api/voice", wrap(() => voiceStatus()));
app.post("/api/voice/sample", upload.single("audio"), wrap(async (req) => {
  if (!req.file) throw new Error("Aucun fichier reçu.");
  try {
    await addVoiceSample(req.file.path, req.file.originalname);
  } finally {
    fs.rmSync(req.file.path, { force: true });
  }
  return voiceStatus();
}));
app.post("/api/voice/clone", wrap(async (req) => {
  await cloneVoice({ consent: req.body?.consent === true, name: String(req.body?.name || "Narrateur") });
  return voiceStatus();
}));

const ALLOWED_KEYS = ["ANTHROPIC_API_KEY", "ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID", "PEXELS_API_KEY", "PIXABAY_API_KEY", "EUROPEANA_API_KEY", "EDGE_TTS_VOICE"];
app.post("/api/settings", wrap((req) => {
  for (const [k, v] of Object.entries(req.body || {})) {
    if (!ALLOWED_KEYS.includes(k)) throw new Error(`Réglage non autorisé : ${k}`);
    setEnvVar(k, String(v).trim());
  }
  return doctor();
}));

// fichiers d'un projet (extrait, vidéo finale, images, sous-titres)
app.use("/files/:id", (req, res, next) => {
  const dir = projectDir(req.params.id);
  if (!fs.existsSync(dir) || req.path.includes("..")) return res.status(404).end();
  express.static(dir, { dotfiles: "deny" })(req, res, next);
});

// interface web
const dist = path.join(config.root, "web", "dist");
app.use(express.static(dist));
app.get(/^\/(?!api|files).*/, (_req, res) => {
  const index = path.join(dist, "index.html");
  if (fs.existsSync(index)) res.sendFile(index);
  else res.status(503).send("Interface non construite : lancez « npm run build:web ».");
});

// reprise des productions interrompues (redémarrage de l'ordinateur, etc.)
for (const p of listProjects()) {
  if (p.status === "running") {
    for (const s of STAGES) if (p.stages[s].status === "running") p.stages[s] = { status: "pending" };
    saveProject(p);
    startPreview(p.id);
  } else if (p.status === "rendering_full") {
    p.status = "approved";
    saveProject(p);
    try { startFull(p.id); } catch (e) { console.error(e); }
  }
}

app.listen(config.port, () => {
  console.log(`\n  🎬 Morocco Documentary AI Studio : http://localhost:${config.port}\n`);
});
