import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { TimelineShot } from "../../server/lib/types";
import { ZelligeBackground } from "./Zellige";

export const FADE = 18;

/** Plan illustré : effet Ken Burns, fond flouté pour les images verticales, traitement « archive ». */
export const Shot: React.FC<{ shot: TimelineShot; fadeIn: boolean }> = ({ shot, fadeIn }) => {
  const frame = useCurrentFrame();
  const total = shot.duration + FADE;
  const p = interpolate(frame, [0, total], [0, 1], { extrapolateRight: "clamp" });
  const kb = shot.kenBurns;
  const scale = kb.fromScale + (kb.toScale - kb.fromScale) * p;
  const x = kb.fromX + (kb.toX - kb.fromX) * p;
  const y = kb.fromY + (kb.toY - kb.fromY) * p;
  const opacity = fadeIn ? interpolate(frame, [0, FADE], [0, 1], { extrapolateRight: "clamp" }) : 1;
  if (!shot.asset) return <AbsoluteFill style={{ opacity }}><ZelligeBackground /></AbsoluteFill>;
  const src = staticFile(shot.asset);
  const filter = shot.isHistoric ? "sepia(0.28) contrast(1.06) brightness(0.95)" : "saturate(1.05) contrast(1.03)";
  const cover = shot.aspect >= 1.3;
  const transform = `scale(${scale}) translate(${x}%, ${y}%)`;
  const media = (style: React.CSSProperties) =>
    shot.type === "video" ? <OffthreadVideo src={src} muted style={style} /> : <Img src={src} style={style} />;
  return (
    <AbsoluteFill style={{ opacity, backgroundColor: "#000", overflow: "hidden" }}>
      {!cover && (
        <AbsoluteFill style={{ filter: "blur(40px) brightness(0.45)", transform: "scale(1.2)" }}>
          {media({ width: "100%", height: "100%", objectFit: "cover" })}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ transform, filter }}>
        {media({ width: "100%", height: "100%", objectFit: cover ? "cover" : "contain" })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
