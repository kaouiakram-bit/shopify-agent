import fs from "node:fs";
import path from "node:path";
import { config } from "../lib/config.js";
import { projectFile } from "../lib/store.js";
import { run } from "../lib/util.js";

/**
 * Musique de fond : utilise en priorité un fichier libre de droits déposé dans assets/music/
 * (ex. musique sous licence CC0 / achetée). Sinon, génère une nappe d'ambiance originale avec FFmpeg
 * (accord de ré mineur aux harmoniques lentes, sans aucun droit d'auteur).
 */
export async function runMusic(projectId: string, seconds: number, log: (m: string) => void): Promise<string> {
  const out = projectFile(projectId, "audio", "music.mp3");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const libDir = path.join(config.root, "assets", "music");
  const lib = fs.existsSync(libDir) ? fs.readdirSync(libDir).filter((f) => /\.(mp3|wav|m4a|ogg|flac)$/i.test(f)) : [];
  const D = Math.ceil(seconds) + 2;
  if (lib.length) {
    const src = path.join(libDir, lib[0]);
    await run("ffmpeg", ["-y", "-stream_loop", "-1", "-i", src, "-t", String(D), "-af", `afade=t=in:d=3,afade=t=out:st=${D - 6}:d=6,loudnorm=I=-20`, "-ac", "2", "-b:a", "192k", out]);
    log(`Musique : « ${lib[0]} » (bibliothèque locale) bouclée sur ${D} s`);
    return "audio/music.mp3";
  }
  const tones = [
    [73.42, 0.5, 0.11],
    [110.0, 0.32, 0.13],
    [146.83, 0.22, 0.1],
    [174.61, 0.16, 0.17],
    [220.0, 0.1, 0.12],
    [293.66, 0.05, 0.19],
  ];
  const args = ["-y"];
  tones.forEach(([f]) => args.push("-f", "lavfi", "-i", `sine=frequency=${f}:sample_rate=44100:duration=${D}`));
  const chains = tones.map(([, v, t], i) => `[${i}]volume=${v},tremolo=f=${t}:d=0.6[t${i}]`).join(";");
  const mix = tones.map((_, i) => `[t${i}]`).join("");
  args.push(
    "-filter_complex",
    `${chains};${mix}amix=inputs=${tones.length}:normalize=0,lowpass=f=1200,aecho=0.8:0.6:900|1700:0.35|0.25,afade=t=in:d=5,afade=t=out:st=${D - 8}:d=8,loudnorm=I=-22,pan=stereo|c0=c0|c1=c0[m]`,
    "-map", "[m]", "-b:a", "160k", out,
  );
  await run("ffmpeg", args);
  log(`Musique d'ambiance originale générée (${D} s). Déposez une musique libre dans assets/music/ pour la remplacer.`);
  return "audio/music.mp3";
}
