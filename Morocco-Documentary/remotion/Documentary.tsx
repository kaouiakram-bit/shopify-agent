import React, { useMemo, useState, useEffect } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile } from "remotion";
import type { Timeline } from "../server/lib/types";
import { FADE, Shot } from "./components/Shot";
import { ChapterCard, ColorGrade, Credits, Grain, ImageCredit, Letterbox, LightLeak, LowerThird, Subtitles, TitleCard, Vignette } from "./components/Overlays";

export interface DocumentaryProps {
  timeline: Timeline;
  [key: string]: unknown;
}

const FONTS = ['700 80px "Noto Kufi Arabic"', '400 40px "Noto Kufi Arabic"', '700 50px "Noto Naskh Arabic"', '500 40px "Noto Naskh Arabic"', '400 50px "Amiri"', '700 50px "Amiri"'];

export const Documentary: React.FC<DocumentaryProps> = ({ timeline }) => {
  const [handle] = useState(() => delayRender("Chargement des polices arabes"));
  useEffect(() => {
    Promise.all(FONTS.map((f) => document.fonts.load(f, "الجديدة")))
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);

  const shots = useMemo(() => timeline.scenes.flatMap((s) => s.shots), [timeline]);
  const speech = useMemo(() => timeline.narration.map((n) => [n.start, n.start + n.duration] as const), [timeline]);
  const total = timeline.durationInFrames;

  const musicVolume = (f: number) => {
    if (!timeline.music) return 0;
    const base = timeline.music.volume;
    const talking = speech.some(([a, b]) => f >= a - 8 && f <= b + 8);
    return talking ? base * 0.4 : base;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shots.map((shot, i) => (
        <Sequence key={`shot-${i}`} from={shot.start} durationInFrames={Math.min(shot.duration + FADE, total - shot.start)} layout="none">
          <AbsoluteFill>
            <Shot shot={shot} fadeIn={i > 0} />
          </AbsoluteFill>
        </Sequence>
      ))}
      <ColorGrade />
      <Vignette />
      {timeline.scenes.map((scene, i) =>
        i > 0 && (scene.kind === "intro" || scene.kind === "chapter") ? (
          <Sequence key={`leak-${i}`} from={Math.max(0, scene.start - 14)} durationInFrames={40} layout="none">
            <LightLeak duration={40} />
          </Sequence>
        ) : null,
      )}
      {timeline.scenes.map((scene, i) => (
        <Sequence key={`scene-${i}`} from={scene.start} durationInFrames={scene.duration} layout="none">
          {scene.kind === "intro" && <TitleCard title={scene.title || timeline.title} subtitle={scene.subtitle} cityFr={timeline.cityNameFr} duration={scene.duration} />}
          {scene.kind === "chapter" && <ChapterCard index={scene.chapterIndex || i} title={scene.title || ""} duration={scene.duration} />}
          {scene.kind === "segment" && scene.caption && <LowerThird text={scene.caption} duration={scene.duration} />}
          {scene.kind === "outro" && <Credits sections={timeline.credits} duration={scene.duration} title={timeline.title} />}
        </Sequence>
      ))}
      {shots.map((shot, i) =>
        shot.credit && timeline.scenes.find((s) => s.start <= shot.start && s.start + s.duration > shot.start)?.kind === "segment" ? (
          <Sequence key={`credit-${i}`} from={shot.start} durationInFrames={shot.duration} layout="none">
            <ImageCredit text={shot.credit} />
          </Sequence>
        ) : null,
      )}
      <Grain />
      <Letterbox />
      <Subtitles cues={timeline.cues} />
      {timeline.narration.map((n, i) => (
        <Sequence key={`vo-${i}`} from={n.start} durationInFrames={n.duration + 5} layout="none">
          <Audio src={staticFile(n.src)} />
        </Sequence>
      ))}
      {timeline.music && <Audio src={staticFile(timeline.music.src)} volume={musicVolume} />}
    </AbsoluteFill>
  );
};
