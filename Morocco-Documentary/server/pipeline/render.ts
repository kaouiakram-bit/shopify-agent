import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { config } from "../lib/config.js";
import { projectDir, projectFile } from "../lib/store.js";
import { run } from "../lib/util.js";
import type { Timeline } from "../lib/types.js";
import { clipCues, toSrt, toVtt } from "./subtitles.js";

export function detectBrowser(): string | null {
  if (config.browserExecutable) return config.browserExecutable;
  const base = "/opt/pw-browsers";
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base).filter((x) => x.startsWith("chromium_headless_shell-"))) {
      const p = path.join(base, d, "chrome-headless-shell-linux64", "chrome-headless-shell");
      if (fs.existsSync(p)) return p;
    }
  }
  return null; // Remotion téléchargera son propre navigateur
}

export async function renderVideo(opts: {
  projectId: string;
  timeline: Timeline;
  kind: "preview" | "full";
  previewSeconds: number;
  onProgress?: (p: number) => void;
  log: (m: string) => void;
}): Promise<{ file: string; seconds: number; subtitles: string }> {
  const { projectId, timeline, kind } = opts;
  const outDir = projectFile(projectId, "out");
  fs.mkdirSync(outDir, { recursive: true });
  opts.log("Préparation du moteur Remotion (bundle)…");
  const serveUrl = await bundle({
    entryPoint: path.join(config.root, "remotion", "index.ts"),
    publicDir: projectDir(projectId),
    outDir: path.join(config.dataDir, "bundles", projectId),
  });
  const inputProps = { timeline };
  const browserExecutable = detectBrowser();
  const composition = await selectComposition({ serveUrl, id: "Documentary", inputProps, browserExecutable });
  const lastFrame = kind === "preview" ? Math.min(timeline.durationInFrames, Math.round(opts.previewSeconds * timeline.fps)) - 1 : timeline.durationInFrames - 1;
  const raw = path.join(outDir, `${kind}.raw.mp4`);
  const final = path.join(outDir, `${kind}.mp4`);
  const seconds = (lastFrame + 1) / timeline.fps;
  opts.log(`Rendu ${kind === "preview" ? "de l'extrait" : "complet"} : ${seconds.toFixed(0)} s, ${timeline.width}×${timeline.height} @ ${timeline.fps} i/s`);
  let lastLogged = -1;
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: "h264",
    crf: 21,
    x264Preset: "slow",
    pixelFormat: "yuv420p",
    audioBitrate: "192k",
    outputLocation: raw,
    frameRange: [0, lastFrame],
    browserExecutable,
    concurrency: config.renderConcurrency ?? undefined,
    chromiumOptions: { gl: "swangle" },
    onProgress: ({ progress }) => {
      opts.onProgress?.(progress);
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== lastLogged) {
        lastLogged = pct;
        opts.log(`Rendu ${kind} : ${pct} %`);
      }
    },
  });
  // Mastering audio FFmpeg : normalisation diffusion (-16 LUFS), vidéo copiée sans perte, lecture web rapide
  await run("ffmpeg", ["-y", "-i", raw, "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
  fs.rmSync(raw, { force: true });
  const cues = kind === "preview" ? clipCues(timeline.cues, seconds) : timeline.cues;
  fs.writeFileSync(path.join(outDir, `${kind}.ar.srt`), toSrt(cues));
  fs.writeFileSync(path.join(outDir, `${kind}.ar.vtt`), toVtt(cues));
  opts.log(`Vidéo prête : out/${kind}.mp4`);
  return { file: `out/${kind}.mp4`, seconds, subtitles: `out/${kind}.ar.srt` };
}
