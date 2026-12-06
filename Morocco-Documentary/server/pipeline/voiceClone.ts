import fs from "node:fs";
import path from "node:path";
import { config, setEnvVar } from "../lib/config.js";
import { probeDuration, readJson, run, writeJson, httpFetch } from "../lib/util.js";

export interface VoiceProfile {
  status: "no_sample" | "sample_ready" | "cloned";
  samples: { file: string; duration: number; meanVolumeDb: number; uploadedAt: string }[];
  consent?: { name: string; confirmedAt: string; statement: string };
  voiceId?: string;
  provider?: "elevenlabs";
  clonedAt?: string;
  quality: { totalSeconds: number; ok: boolean; advice: string[] };
}

const profileFile = () => path.join(config.voiceDir, "voice.json");

export function loadVoiceProfile(): VoiceProfile | null {
  return readJson<VoiceProfile | null>(profileFile(), null);
}

function emptyProfile(): VoiceProfile {
  return { status: "no_sample", samples: [], quality: { totalSeconds: 0, ok: false, advice: [] } };
}

export const CONSENT_STATEMENT =
  "Je certifie que l'enregistrement fourni est ma propre voix et j'autorise sa reproduction synthétique uniquement pour mes documentaires.";

function assess(p: VoiceProfile) {
  const total = p.samples.reduce((s, x) => s + x.duration, 0);
  const advice: string[] = [];
  if (total < 60) advice.push("Enregistrez au moins 1 minute (idéalement 2 à 3 minutes) de lecture naturelle en arabe.");
  if (p.samples.some((s) => s.meanVolumeDb < -35)) advice.push("Le volume est faible : rapprochez-vous du micro.");
  if (p.samples.some((s) => s.meanVolumeDb > -10)) advice.push("Le son sature : éloignez légèrement le micro.");
  advice.push("Pièce calme, sans musique ni écho ; lisez un texte documentaire à votre rythme normal.");
  p.quality = { totalSeconds: Math.round(total), ok: total >= 60 && !p.samples.some((s) => s.meanVolumeDb < -35 || s.meanVolumeDb > -10), advice };
}

/** Reçoit un enregistrement (n'importe quel format audio/vidéo), le nettoie et l'analyse. */
export async function addVoiceSample(inputPath: string, originalName: string): Promise<VoiceProfile> {
  const dir = path.join(config.voiceDir, "samples");
  fs.mkdirSync(dir, { recursive: true });
  const p = loadVoiceProfile() || emptyProfile();
  const out = path.join(dir, `sample-${p.samples.length + 1}.wav`);
  // nettoyage : mono 44,1 kHz, filtre passe-haut, réduction de bruit douce, normalisation
  await run("ffmpeg", ["-y", "-i", inputPath, "-vn", "-ac", "1", "-ar", "44100", "-af", "highpass=f=70,lowpass=f=14000,afftdn=nf=-25,loudnorm=I=-18:TP=-2", out]);
  const duration = await probeDuration(out);
  const { stderr } = await run("ffmpeg", ["-i", out, "-af", "volumedetect", "-f", "null", "-"]);
  const meanVolumeDb = parseFloat(stderr.match(/mean_volume:\s*(-?[\d.]+)/)?.[1] || "-20");
  p.samples.push({ file: out, duration, meanVolumeDb, uploadedAt: new Date().toISOString() });
  if (p.status === "no_sample") p.status = "sample_ready";
  assess(p);
  writeJson(profileFile(), p);
  console.log(`Échantillon vocal ajouté (${originalName}, ${duration.toFixed(1)} s)`);
  return p;
}

export async function cloneVoice(opts: { consent: boolean; name: string }): Promise<VoiceProfile> {
  const p = loadVoiceProfile();
  if (!p || p.samples.length === 0) throw new Error("Aucun enregistrement de votre voix n'a encore été fourni.");
  if (!opts.consent) throw new Error("Le consentement explicite est obligatoire pour cloner une voix.");
  p.consent = { name: opts.name, confirmedAt: new Date().toISOString(), statement: CONSENT_STATEMENT };
  writeJson(profileFile(), p);
  if (!config.keys.elevenlabs) {
    throw new Error("Échantillon prêt. Il manque seulement la clé ELEVENLABS_API_KEY pour créer la voix clonée.");
  }
  const form = new FormData();
  form.append("name", `${opts.name} — Morocco Documentary`);
  form.append("description", "Voix de narration documentaire (clonée avec consentement du propriétaire).");
  form.append("remove_background_noise", "true");
  for (const s of p.samples) form.append("files", new Blob([fs.readFileSync(s.file)], { type: "audio/wav" }), path.basename(s.file));
  const res = await httpFetch("https://api.elevenlabs.io/v1/voices/add", { method: "POST", headers: { "xi-api-key": config.keys.elevenlabs }, body: form }, 1);
  const body = await res.text();
  if (!res.ok) throw new Error(`ElevenLabs a refusé le clonage (${res.status}) : ${body.slice(0, 300)}`);
  const { voice_id } = JSON.parse(body);
  p.voiceId = voice_id;
  p.provider = "elevenlabs";
  p.status = "cloned";
  p.clonedAt = new Date().toISOString();
  writeJson(profileFile(), p);
  setEnvVar("ELEVENLABS_VOICE_ID", voice_id);
  return p;
}

export function voiceStatus() {
  const p = loadVoiceProfile() || emptyProfile();
  return {
    ...p,
    samples: p.samples.map((s) => ({ ...s, file: path.basename(s.file) })),
    elevenlabsKey: Boolean(config.keys.elevenlabs),
    consentStatement: CONSENT_STATEMENT,
  };
}
