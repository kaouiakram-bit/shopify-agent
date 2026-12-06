import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { TimelineShot } from "../../server/lib/types";
import { ZelligeBackground } from "./Zellige";

export const FADE = 24;

/** Plan illustré : effet Ken Burns, fond flouté pour les images verticales, traitement « archive ». */
export const Shot: React.FC<{ shot: TimelineShot; fadeIn: boolean }> = ({ shot, fadeIn }) => {
  const frame = useCurrentFrame();
  const total = shot.duration + FADE;
  const p = interpolate(frame, [0, total], [0, 1], { extrapolateRight: "clamp", easing: Easing.bezier(0.33, 0, 0.67, 1) });
  const kb = shot.kenBurns;
  const scale = kb.fromScale + (kb.toScale - kb.fromScale) * p;
  const x = kb.fromX + (kb.toX - kb.fromX) * p;
  const y = kb.fromY + (kb.toY - kb.fromY) * p;
  const opacity = fadeIn ? interpolate(frame, [0, FADE], [0, 1], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) }) : 1;
  if (!shot.asset) return <AbsoluteFill style={{ opacity }}><ZelligeBackground /></AbsoluteFill>;
  const src = staticFile(shot.asset);
  // Étalonnage « cinéma » : tons chauds, noirs denses, saturation maîtrisée.
  const filter = shot.isHistoric ? "sepia(0.34) contrast(1.1) brightness(0.92) saturate(0.9)" : "sepia(0.12) saturate(1.08) contrast(1.08) brightness(0.97)";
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
