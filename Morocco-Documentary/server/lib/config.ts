import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { EnvHttpProxyAgent, setGlobalDispatcher } from "undici";

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, "..", "..");

// Crée .env à partir de .env.example au premier lancement (aucune manipulation manuelle).
const envFile = path.join(ROOT, ".env");
if (!fs.existsSync(envFile) && fs.existsSync(path.join(ROOT, ".env.example"))) {
  fs.copyFileSync(path.join(ROOT, ".env.example"), envFile);
}
dotenv.config({ path: envFile });

// Réseaux avec proxy (entreprise, cloud) : fetch respecte HTTPS_PROXY / NO_PROXY.
if (process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY) {
  setGlobalDispatcher(new EnvHttpProxyAgent());
}

const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

export const config = {
  root: ROOT,
  dataDir: process.env.DATA_DIR || path.join(ROOT, "data"),
  get projectsDir() { return path.join(this.dataDir, "projects"); },
  get voiceDir() { return path.join(this.dataDir, "voice"); },
  port: num(process.env.PORT, 4310),
  targetSeconds: num(process.env.TARGET_SECONDS, 600),
  previewSeconds: num(process.env.PREVIEW_SECONDS, 60),
  width: num(process.env.VIDEO_WIDTH, 1920),
  height: num(process.env.VIDEO_HEIGHT, 1080),
  fps: num(process.env.FPS, 30),
  renderConcurrency: process.env.RENDER_CONCURRENCY ? Number(process.env.RENDER_CONCURRENCY) : null,
  browserExecutable: process.env.REMOTION_BROWSER_EXECUTABLE || null,
  // Wikimedia demande un contact dans le User-Agent : renseignez WIKIMEDIA_CONTACT (e-mail ou URL) dans .env si besoin.
  userAgent: `MoroccoDocumentaryStudio/1.0 (educational documentary production tool${process.env.WIKIMEDIA_CONTACT ? `; ${process.env.WIKIMEDIA_CONTACT}` : ""})`,
  keys: {
    get anthropic() { return process.env.ANTHROPIC_API_KEY || ""; },
    get elevenlabs() { return process.env.ELEVENLABS_API_KEY || ""; },
    get elevenlabsVoiceId() { return process.env.ELEVENLABS_VOICE_ID || ""; },
    get pexels() { return process.env.PEXELS_API_KEY || ""; },
    get pixabay() { return process.env.PIXABAY_API_KEY || ""; },
    get europeana() { return process.env.EUROPEANA_API_KEY || ""; },
  },
  elevenlabsModel: process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2",
  edgeVoice: process.env.EDGE_TTS_VOICE || "ar-MA-JamalNeural",
  edgeRate: process.env.EDGE_TTS_RATE || "-6%",
};

/** Écrit/actualise une variable dans .env (utilisé après le clonage de voix). */
export function setEnvVar(key: string, value: string) {
  const content = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
  const re = new RegExp(`^${key}=.*$`, "m");
  const next = re.test(content) ? content.replace(re, `${key}=${value}`) : `${content.trimEnd()}\n${key}=${value}\n`;
  fs.writeFileSync(envFile, next);
  process.env[key] = value;
}
