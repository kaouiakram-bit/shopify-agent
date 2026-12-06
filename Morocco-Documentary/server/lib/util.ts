import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { config } from "./config.js";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function readJson<T>(file: string, fallback?: T): T {
  if (!fs.existsSync(file)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Fichier introuvable : ${file}`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

export function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

export function sha256(...parts: (string | Buffer)[]) {
  const h = crypto.createHash("sha256");
  for (const p of parts) h.update(p);
  return h.digest("hex");
}

/** fetch avec User-Agent identifiable, délais et reprises (respect des limites Wikimedia). */
export async function httpFetch(url: string, init: RequestInit = {}, retries = 6): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "User-Agent": config.userAgent, ...(init.headers || {}) },
        signal: AbortSignal.timeout(60_000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status} sur ${new URL(url).host}`);
        const ra = Number(res.headers.get("retry-after")) || 0;
        const wait = Math.min(Math.max(ra * 1000, 2000 * 2 ** i), 90_000);
        if (i < retries) console.warn(`  ↻ ${new URL(url).host} : HTTP ${res.status}, nouvel essai dans ${Math.round(wait / 1000)} s`);
        await sleep(wait);
        continue;
      }
      return res;
    } catch (e) {
      lastErr = e;
      await sleep(1000 * 2 ** i);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export async function httpJson<T = any>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await httpFetch(url, init);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url} : ${text.slice(0, 200)}`);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Réponse non JSON de ${url} : ${text.slice(0, 200)}`);
  }
}

const binCache = new Map<string, string>();
/**
 * FFmpeg / FFprobe : version du système si elle existe, sinon la version intégrée au projet
 * (paquets ffmpeg-static / ffprobe-static), pour qu'aucune installation manuelle ne soit nécessaire.
 */
export function resolveBin(cmd: string): string {
  if (cmd !== "ffmpeg" && cmd !== "ffprobe") return cmd;
  const cached = binCache.get(cmd);
  if (cached) return cached;
  let found = process.env[cmd === "ffmpeg" ? "FFMPEG_PATH" : "FFPROBE_PATH"] || "";
  if (!found && spawnSync(cmd, ["-version"], { stdio: "ignore" }).status === 0) found = cmd;
  if (!found) {
    try {
      const req = createRequire(import.meta.url);
      const mod = req(cmd === "ffmpeg" ? "ffmpeg-static" : "ffprobe-static");
      const p = typeof mod === "string" ? mod : mod?.path;
      if (p && fs.existsSync(p)) found = p;
    } catch {
      /* paquet intégré absent */
    }
  }
  found ||= cmd;
  binCache.set(cmd, found);
  return found;
}

export function run(cmd: string, args: string[], opts: { cwd?: string; input?: string } = {}): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const p = spawn(resolveBin(cmd), args, { cwd: opts.cwd, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (d) => (stdout += d));
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", reject);
    p.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${cmd} a échoué (code ${code}) : ${stderr.slice(-800)}`));
    });
    if (opts.input) p.stdin.write(opts.input);
    p.stdin.end();
  });
}

export async function commandExists(cmd: string, args = ["-version"]) {
  try {
    await run(cmd, args);
    return true;
  } catch {
    return false;
  }
}

export async function probeDuration(file: string): Promise<number> {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file]);
  const d = parseFloat(stdout.trim());
  if (!Number.isFinite(d)) throw new Error(`Durée illisible pour ${file}`);
  return d;
}

export function slugify(s: string) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 60) || "x";
}

export function pythonCmd() {
  return process.platform === "win32" ? "python" : "python3";
}
