import fs from "node:fs";
import path from "node:path";
import { config } from "../lib/config.js";
import { projectFile } from "../lib/store.js";
import { httpFetch, probeDuration, pythonCmd, run, writeJson, readJson, sha256 } from "../lib/util.js";
import type { DocScript, ProjectSettings } from "../lib/types.js";
import { loadVoiceProfile } from "./voiceClone.js";
import { spokenDarija } from "./darija.js";

export type Provider = "elevenlabs" | "edge" | "silent";
export interface NarrationClip { segmentId: string; file: string; duration: number; textHash: string }
export interface NarrationManifest { provider: Provider; voice: string; clips: NarrationClip[] }

export async function edgeAvailable() {
  try {
    await run(pythonCmd(), ["-c", "import edge_tts"]);
    return true;
  } catch {
    return false;
  }
}

export async function resolveProvider(pref: ProjectSettings["voiceProvider"]): Promise<{ provider: Provider; voice: string; reason: string }> {
  const profile = loadVoiceProfile();
  const elVoice = config.keys.elevenlabsVoiceId || profile?.voiceId || "";
  if (pref === "elevenlabs" || pref === "auto") {
    if (config.keys.elevenlabs && elVoice) return { provider: "elevenlabs", voice: elVoice, reason: profile?.voiceId === elVoice ? "votre voix clonée" : "voix ElevenLabs configurée" };
    if (pref === "elevenlabs") throw new Error("ElevenLabs demandé mais ELEVENLABS_API_KEY ou la voix clonée manque.");
  }
  if ((pref === "edge" || pref === "auto") && (await edgeAvailable())) {
    return { provider: "edge", voice: config.edgeVoice, reason: "voix neuronale de prévisualisation (gratuite)" };
  }
  if (pref === "edge") throw new Error("edge-tts n'est pas installé (pip install edge-tts).");
  return { provider: "silent", voice: "none", reason: "aucun moteur vocal disponible : narration muette minutée" };
}

async function ttsElevenLabs(text: string, voiceId: string, out: string) {
  const res = await httpFetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": config.keys.elevenlabs, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: config.elevenlabsModel,
      language_code: "ar",
      voice_settings: { stability: 0.55, similarity_boost: 0.85, style: 0.15, use_speaker_boost: true },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status} : ${(await res.text()).slice(0, 300)}`);
  fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
}

async function ttsEdge(text: string, voice: string, out: string) {
  const txt = `${out}.txt`;
  fs.writeFileSync(txt, text);
  try {
    await run(pythonCmd(), ["-m", "edge_tts", "--voice", voice, `--rate=${config.edgeRate}`, "--file", txt, "--write-media", out]);
  } finally {
    fs.rmSync(txt, { force: true });
  }
}

async function silent(text: string, out: string) {
  const secs = Math.max(2, text.split(/\s+/).length / 1.9);
  await run("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", secs.toFixed(2), "-c:a", "libmp3lame", "-q:a", "6", out]);
}

/** Nettoie un clip : coupe les silences de début/fin, normalise le volume. */
async function polish(src: string, out: string) {
  await run("ffmpeg", [
    "-y", "-i", src,
    "-af", "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1,areverse,loudnorm=I=-18:TP=-2:LRA=9",
    "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "160k", out,
  ]);
}

export async function runVoice(
  projectId: string,
  script: DocScript,
  pref: ProjectSettings["voiceProvider"],
  log: (m: string) => void,
  onProgress?: (p: number) => void,
): Promise<NarrationManifest> {
  const { provider, voice, reason } = await resolveProvider(pref);
  log(`Voix : ${provider} (${reason})`);
  const dir = projectFile(projectId, "audio");
  fs.mkdirSync(dir, { recursive: true });
  const manifestFile = projectFile(projectId, "narration.json");
  const prev = readJson<NarrationManifest | null>(manifestFile, null);
  const segments = script.chapters.flatMap((c) => c.segments);
  const clips: NarrationClip[] = [];
  let i = 0;
  const speak = (t: string) => (script.dialect === "msa" ? t : spokenDarija(t));
  for (const seg of segments) {
    const spoken = speak(seg.text);
    const textHash = sha256(provider, voice, spoken).slice(0, 16);
    const rel = `audio/${seg.id}.mp3`;
    const out = path.join(dir, `${seg.id}.mp3`);
    const cached = prev?.clips.find((c) => c.segmentId === seg.id && c.textHash === textHash);
    if (cached && fs.existsSync(out)) {
      clips.push(cached);
    } else {
      const raw = path.join(dir, `${seg.id}.raw.mp3`);
      if (provider === "elevenlabs") await ttsElevenLabs(spoken, voice, raw);
      else if (provider === "edge") await ttsEdge(spoken, voice, raw);
      else await silent(spoken, raw);
      if (provider === "silent") fs.renameSync(raw, out);
      else {
        await polish(raw, out);
        fs.rmSync(raw, { force: true });
      }
      clips.push({ segmentId: seg.id, file: rel, duration: await probeDuration(out), textHash });
    }
    i++;
    onProgress?.(i / segments.length);
  }
  const total = clips.reduce((s, c) => s + c.duration, 0);
  log(`Narration générée : ${clips.length} segments, ${total.toFixed(1)} s au total.`);
  const manifest: NarrationManifest = { provider, voice, clips };
  writeJson(manifestFile, manifest);
  return manifest;
}
