import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cue } from "../../server/lib/types";
import { theme, toArabicDigits } from "../theme";
import { Star8 } from "./Zellige";

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);

export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width="100%" height="100%">
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 12} />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

export const TitleCard: React.FC<{ title: string; subtitle?: string; cityFr: string; duration: number }> = ({ title, subtitle, cityFr, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 10, fps, config: { damping: 200 } });
  const sub = spring({ frame: frame - 35, fps, config: { damping: 200 } });
  const line = interpolate(frame, [20, 70], [0, 520], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const out = interpolate(frame, [duration - 20, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: out, background: "linear-gradient(180deg, rgba(11,20,32,0.35) 0%, rgba(11,20,32,0.8) 100%)" }}>
      <div style={{ opacity: enter, transform: `translateY(${(1 - enter) * 30}px)`, marginBottom: 10 }}>
        <Star8 size={110} rotate={frame * 0.3} strokeWidth={2.5} />
      </div>
      <div dir="rtl" style={{ fontFamily: theme.kufi, fontWeight: 700, fontSize: 170, color: theme.ivory, opacity: enter, transform: `scale(${0.92 + enter * 0.08})`, textShadow: "0 8px 40px rgba(0,0,0,0.6)", lineHeight: 1.3 }}>
        {title}
      </div>
      <div style={{ width: line, height: 3, background: `linear-gradient(90deg, transparent, ${theme.gold}, transparent)`, margin: "18px 0 26px" }} />
      {subtitle && (
        <div dir="rtl" style={{ fontFamily: theme.amiri, fontSize: 58, color: theme.gold, opacity: sub, transform: `translateY(${(1 - sub) * 20}px)` }}>
          {subtitle}
        </div>
      )}
      <div style={{ position: "absolute", bottom: 70, fontFamily: "Georgia, serif", letterSpacing: 14, fontSize: 26, color: theme.goldSoft, opacity: sub }}>
        {cityFr.toUpperCase()} · MAROC
      </div>
    </AbsoluteFill>
  );
};

export const ChapterCard: React.FC<{ index: number; title: string; duration: number }> = ({ index, title, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 6, fps, config: { damping: 200 } });
  const out = interpolate(frame, [duration - 14, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: "rgba(8,14,24,0.72)", opacity: out }}>
      <div dir="rtl" style={{ fontFamily: theme.kufi, fontSize: 36, color: theme.gold, letterSpacing: 2, opacity: enter }}>
        الفصل {toArabicDigits(index)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 28, margin: "18px 0" }}>
        <div style={{ width: 160 * enter, height: 2, background: theme.gold }} />
        <Star8 size={44} strokeWidth={2} rotate={45 * enter} />
        <div style={{ width: 160 * enter, height: 2, background: theme.gold }} />
      </div>
      <div dir="rtl" style={{ fontFamily: theme.kufi, fontWeight: 700, fontSize: 92, color: theme.ivory, opacity: enter, transform: `translateY(${(1 - enter) * 24}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.7)", padding: "0 120px", textAlign: "center", lineHeight: 1.4 }}>
        {title}
      </div>
    </AbsoluteFill>
  );
};

export const LowerThird: React.FC<{ text: string; duration: number }> = ({ text, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const visible = Math.min(duration, fps * 5.5);
  const enter = spring({ frame: frame - 12, fps, config: { damping: 200 } });
  const out = interpolate(frame, [visible - 15, visible], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (frame > visible) return null;
  return (
    <div dir="rtl" style={{ position: "absolute", top: 70, right: 90, display: "flex", alignItems: "stretch", gap: 18, opacity: enter * out, transform: `translateX(${(1 - enter) * 40}px)` }}>
      <div style={{ width: 6, background: theme.gold, borderRadius: 3 }} />
      <div style={{ fontFamily: theme.kufi, fontSize: 38, color: theme.ivory, background: "rgba(8,14,24,0.55)", padding: "10px 26px", borderRadius: 6, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>
        {text}
      </div>
    </div>
  );
};

export const ImageCredit: React.FC<{ text: string }> = ({ text }) =>
  text ? (
    <div style={{ position: "absolute", top: 26, left: 34, fontFamily: "Helvetica, Arial, sans-serif", fontSize: 17, color: "rgba(255,255,255,0.62)", textShadow: "0 1px 4px rgba(0,0,0,0.9)", maxWidth: 900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
      © {text}
    </div>
  ) : null;

/** Sous-titres arabes RTL, deux lignes maximum, apparition douce. */
export const Subtitles: React.FC<{ cues: Cue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cue = cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const local = t - cue.start;
  const opacity = Math.min(1, local / 0.15, (cue.end - t) / 0.12);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 78, pointerEvents: "none" }}>
      <div
        dir="rtl"
        lang="ar"
        style={{
          fontFamily: theme.naskh,
          fontWeight: 700,
          fontSize: 50,
          lineHeight: 1.55,
          color: "#fff",
          textAlign: "center",
          maxWidth: 1500,
          padding: "8px 30px 14px",
          background: "rgba(0,0,0,0.42)",
          borderRadius: 10,
          textShadow: "0 2px 6px rgba(0,0,0,0.9)",
          opacity,
          unicodeBidi: "plaintext",
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};

export const Credits: React.FC<{ sections: { section: string; lines: string[] }[]; duration: number; title: string }> = ({ sections, duration, title }) => {
  const frame = useCurrentFrame();
  const lines = sections.reduce((n, s) => n + s.lines.length + 2, 0);
  const contentHeight = 260 + lines * 44;
  const y = interpolate(frame, [20, duration - 10], [1080, -contentHeight + 300], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bg = interpolate(frame, [0, 25], [0, 0.82], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `rgba(6,10,18,${bg})`, overflow: "hidden" }}>
      <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center" }}>
        <div dir="rtl" style={{ fontFamily: theme.kufi, fontWeight: 700, fontSize: 80, color: theme.ivory, marginBottom: 60 }}>{title}</div>
        {sections.map((s) => (
          <div key={s.section} style={{ marginBottom: 40 }}>
            <div style={{ fontFamily: theme.kufi, fontSize: 34, color: theme.gold, marginBottom: 14 }}>{s.section}</div>
            {s.lines.map((l, i) => (
              <div key={i} style={{ fontFamily: `${theme.naskh}, Helvetica, sans-serif`, fontSize: 25, color: "rgba(246,239,225,0.85)", lineHeight: 1.75, unicodeBidi: "plaintext" }}>{l}</div>
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
