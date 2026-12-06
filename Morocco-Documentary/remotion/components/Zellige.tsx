import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { theme } from "../theme";

/** Étoile à huit branches (motif zellige / khatam). */
export const Star8: React.FC<{ size: number; stroke?: string; strokeWidth?: number; fill?: string; rotate?: number }> = ({ size, stroke = theme.gold, strokeWidth = 2, fill = "none", rotate = 0 }) => {
  const s = size / 2;
  const sq = (r: number) => `M ${s - r} ${s - r} H ${s + r} V ${s + r} H ${s - r} Z`;
  const r = size * 0.33;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: `rotate(${rotate}deg)` }}>
      <path d={sq(r)} stroke={stroke} strokeWidth={strokeWidth} fill={fill} />
      <path d={sq(r)} stroke={stroke} strokeWidth={strokeWidth} fill={fill} transform={`rotate(45 ${s} ${s})`} />
      <circle cx={s} cy={s} r={r * 0.42} stroke={stroke} strokeWidth={strokeWidth} fill="none" />
    </svg>
  );
};

/** Fond animé géométrique (utilisé si aucune image n'est disponible). */
export const ZelligeBackground: React.FC<{ opacity?: number; color?: string }> = ({ opacity = 1, color = theme.majorelle }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 900], [1, 1.25], { extrapolateRight: "clamp" });
  const tile = 160;
  const s = tile / 2;
  const r = tile * 0.3;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, ${color} 0%, ${theme.ink} 75%)`, opacity }}>
      <svg width="100%" height="100%" style={{ transform: `scale(${scale})`, opacity: 0.22 }}>
        <defs>
          <pattern id="khatam" width={tile} height={tile} patternUnits="userSpaceOnUse">
            <rect x={s - r} y={s - r} width={r * 2} height={r * 2} fill="none" stroke={theme.gold} strokeWidth={1.5} />
            <rect x={s - r} y={s - r} width={r * 2} height={r * 2} fill="none" stroke={theme.gold} strokeWidth={1.5} transform={`rotate(45 ${s} ${s})`} />
            <path d={`M0 ${s} H${s - r * 1.41} M${s + r * 1.41} ${s} H${tile} M${s} 0 V${s - r * 1.41} M${s} ${s + r * 1.41} V${tile}`} stroke={theme.gold} strokeWidth={1} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#khatam)" />
      </svg>
    </AbsoluteFill>
  );
};
