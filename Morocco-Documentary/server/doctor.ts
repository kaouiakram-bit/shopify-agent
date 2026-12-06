import fs from "node:fs";
import path from "node:path";
import { config } from "./lib/config.js";
import { commandExists, run } from "./lib/util.js";
import { edgeAvailable } from "./pipeline/voice.js";
import { detectBrowser } from "./pipeline/render.js";
import { loadVoiceProfile } from "./pipeline/voiceClone.js";

export interface Check { id: string; label: string; ok: boolean; required: boolean; detail: string }

export async function doctor(): Promise<{ checks: Check[]; ready: boolean; actions: string[] }> {
  const checks: Check[] = [];
  const add = (c: Check) => checks.push(c);
  add({ id: "node", label: "Node.js ≥ 20", ok: Number(process.versions.node.split(".")[0]) >= 20, required: true, detail: process.versions.node });
  const ff = await commandExists("ffmpeg");
  let ffv = "";
  if (ff) ffv = (await run("ffmpeg", ["-version"])).stdout.split("\n")[0];
  add({ id: "ffmpeg", label: "FFmpeg", ok: ff && (await commandExists("ffprobe")), required: true, detail: ffv || "introuvable" });
  add({ id: "deps", label: "Dépendances installées", ok: fs.existsSync(path.join(config.root, "node_modules", "remotion")), required: true, detail: "npm install" });
  const browser = detectBrowser();
  add({ id: "browser", label: "Navigateur de rendu", ok: true, required: false, detail: browser || "téléchargé automatiquement par Remotion au premier rendu" });
  const edge = await edgeAvailable();
  add({ id: "edge", label: "Voix de prévisualisation (edge-tts)", ok: edge, required: false, detail: edge ? config.edgeVoice : "pip install edge-tts" });
  add({ id: "anthropic", label: "Clé Claude (scénarios IA)", ok: Boolean(config.keys.anthropic), required: false, detail: config.keys.anthropic ? "configurée" : "absente — scénarios préparés ou brouillons automatiques" });
  add({ id: "elevenlabs", label: "Clé ElevenLabs (voix naturelle + clonage)", ok: Boolean(config.keys.elevenlabs), required: false, detail: config.keys.elevenlabs ? "configurée" : "absente — voix de prévisualisation utilisée" });
  const vp = loadVoiceProfile();
  add({ id: "voice", label: "Votre voix clonée", ok: vp?.status === "cloned", required: false, detail: vp?.status === "cloned" ? `voice_id ${vp.voiceId}` : vp?.status === "sample_ready" ? "enregistrement reçu, clonage en attente de la clé" : "enregistrement pas encore fourni" });
  add({ id: "pexels", label: "Clé Pexels (vidéos modernes, optionnel)", ok: Boolean(config.keys.pexels), required: false, detail: config.keys.pexels ? "configurée" : "absente (optionnel)" });
  const actions: string[] = [];
  if (!config.keys.elevenlabs) actions.push("Créer un compte ElevenLabs (offre Starter ou plus pour le clonage) et coller la clé API dans Réglages.");
  if (vp?.status !== "cloned") actions.push("Enregistrer 1 à 3 minutes de votre voix en arabe (au moment du clonage).");
  if (!config.keys.anthropic) actions.push("Optionnel : clé Claude (console Anthropic) pour écrire automatiquement les scénarios des autres villes.");
  return { checks, ready: checks.filter((c) => c.required).every((c) => c.ok), actions };
}
