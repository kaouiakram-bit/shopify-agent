import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cue } from "../../server/lib/types";
import { theme, toArabicDigits } from "../theme";
import { Star8 } from "./Zellige";

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);

/** Bandes cinéma 2.39:1 (format « scope ») qui se referment doucement à l'ouverture. */
export const Letterbox: React.FC = () => {
  const frame = useCurrentFrame();
  const h = interpolate(frame, [0, 45], [540, 138], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const bar: React.CSSProperties = { position: "absolute", left: 0, right: 0, height: h, background: "#000" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ ...bar, top: 0 }} />
      <div style={{ ...bar, bottom: 0 }} />
    </AbsoluteFill>
  );
};

/** Teinte chaude globale (lumière dorée de l'Atlantique) + légère ombre bleutée dans les noirs. */
export const ColorGrade: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "linear-gradient(160deg, rgba(255,184,108,0.10) 0%, rgba(0,0,0,0) 45%, rgba(20,40,70,0.14) 100%)", mixBlendMode: "soft-light" }} />
  </AbsoluteFill>
);

/** Fuite de lumière dorée pour les transitions entre scènes. */
export const LightLeak: React.FC<{ duration?: number }> = ({ duration = 36 }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, duration * 0.45, duration], [0, 0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const x = interpolate(frame, [0, duration], [-20, 70]);
  if (frame > duration) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: o, background: `radial-gradient(ellipse 60% 90% at ${x}% 40%, rgba(255,196,120,0.95) 0%, rgba(255,120,60,0.35) 40%, rgba(0,0,0,0) 75%)` }} />
  );
};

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

const ARABIC_ORDINALS = ["", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];

/** Carte de chapitre : grand numéro en filigrane, titre révélé par un masque, filet doré. */
export const ChapterCard: React.FC<{ index: number; title: string; duration: number }> = ({ index, title, duration }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 4, fps, config: { damping: 200, mass: 1.2 } });
  const reveal = interpolate(frame, [10, 40], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [duration - 18, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const drift = interpolate(frame, [0, duration], [0, -30]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: "radial-gradient(ellipse at center, rgba(8,14,24,0.55) 0%, rgba(4,8,14,0.9) 100%)", opacity: out }}>
      <div style={{ position: "absolute", fontFamily: theme.amiri, fontWeight: 700, fontSize: 620, color: "rgba(216,180,106,0.09)", transform: `translateX(${drift}px)`, lineHeight: 1 }}>
        {toArabicDigits(index)}
      </div>
      <div dir="rtl" style={{ fontFamily: theme.amiri, fontSize: 40, color: theme.gold, letterSpacing: 6, opacity: enter }}>
        الفصل {ARABIC_ORDINALS[index] || toArabicDigits(index)}
      </div>
      <div style={{ width: 420 * enter, height: 1.5, background: `linear-gradient(90deg, transparent, ${theme.gold}, transparent)`, margin: "26px 0 30px" }} />
      <div dir="rtl" style={{ fontFamily: theme.kufi, fontWeight: 700, fontSize: 96, color: theme.ivory, textShadow: "0 6px 40px rgba(0,0,0,0.8)", padding: "0 140px", textAlign: "center", lineHeight: 1.4, clipPath: `inset(0 0 0 ${100 - reveal}%)` }}>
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
    <div dir="rtl" style={{ position: "absolute", top: 172, right: 110, display: "flex", alignItems: "stretch", gap: 18, opacity: enter * out, transform: `translateX(${(1 - enter) * 40}px)` }}>
      <div style={{ width: 6, background: theme.gold, borderRadius: 3 }} />
      <div style={{ fontFamily: theme.kufi, color: theme.ivory, background: "linear-gradient(270deg, rgba(8,14,24,0.6), rgba(8,14,24,0))", padding: "8px 40px 8px 26px", fontSize: 34, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>
        {text}
      </div>
    </div>
  );
};

export const ImageCredit: React.FC<{ text: string }> = ({ text }) =>
  text ? (
    <div style={{ position: "absolute", top: 160, left: 40, fontFamily: "Helvetica, Arial, sans-serif", fontSize: 16, color: "rgba(255,255,255,0.55)", textShadow: "0 1px 4px rgba(0,0,0,0.9)", maxWidth: 900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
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
    <AbsoluteFill style={{ alignItems: "center", paddingBottom: 0, height: 138, top: "auto", bottom: 0, justifyContent: "center", pointerEvents: "none" }}>
      <div
        dir="rtl"
        lang="ar"
        style={{
          fontFamily: theme.naskh,
          fontWeight: 700,
          fontSize: 40,
          lineHeight: 1.42,
          color: "#fff",
          textAlign: "center",
          maxWidth: 1500,
          padding: "0 30px",
          textShadow: "0 0 3px rgba(0,0,0,1), 0 2px 8px rgba(0,0,0,0.95), 0 0 24px rgba(0,0,0,0.6)",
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
