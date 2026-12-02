import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {INTER, MONO, SERIF} from './fonts';
import {C, FPS, H, W, f, SCENES, TOTAL_FRAMES, SERIES} from './data';

export {INTER, MONO, SERIF};

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export const easeIn = Easing.bezier(0.55, 0, 1, 0.45);

export const useSpring = (start: number, config: {damping?: number; stiffness?: number; mass?: number} = {}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - start, fps, config: {damping: 13, stiffness: 160, mass: 0.9, ...config}});
};

/* ------------------------------------------------------------------ FOND */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const ph = (frame / TOTAL_FRAMES) * Math.PI * 2; // période = durée totale => boucle parfaite
  const gx = 540 + Math.sin(ph * 3) * 120;
  const gy = 760 + Math.cos(ph * 2) * 90;
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 540px 760px, rgba(255,255,255,0.075) 0px, rgba(255,255,255,0.02) 520px, rgba(0,0,0,0) 1000px)`,
        }}
      />
      <AbsoluteFill
        style={{background: `radial-gradient(circle at ${gx}px ${gy}px, rgba(255,230,0,0.045) 0px, rgba(255,230,0,0) 620px)`}}
      />
      {/* grille technique très discrète */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          backgroundPosition: '18px 24px',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 42%, black 0%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 70% 55% at 50% 42%, black 0%, transparent 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const i = frame % 8;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Img src={staticFile(`grain/${i}.png`)} style={{width: W, height: H, opacity: 0.04, imageRendering: 'pixelated'}} />
    </AbsoluteFill>
  );
};

export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{background: 'radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.72) 100%)', pointerEvents: 'none'}}
  />
);

/* ------------------------------------------------------------------ SHAKE caméra */
export type ShakeEv = {at: number; amp: number; decay?: number};
export const Shake: React.FC<{events: ShakeEv[]; children: React.ReactNode}> = ({events, children}) => {
  const frame = useCurrentFrame();
  let a = 0;
  for (const e of events) {
    const d = frame - e.at;
    if (d >= 0) a += e.amp * Math.exp(-d / (e.decay ?? 5));
  }
  const x = a * (Math.sin(frame * 2.7) * 0.6 + (random(`sx${frame}`) - 0.5) * 0.8);
  const y = a * (Math.cos(frame * 3.1) * 0.6 + (random(`sy${frame}`) - 0.5) * 0.8);
  const r = a * 0.03 * (random(`sr${frame}`) - 0.5);
  return <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) rotate(${r}deg)`}}>{children}</AbsoluteFill>;
};

/* ------------------------------------------------------------------ FLASH */
export const Flash: React.FC<{at: number; color: string; peak?: number; len?: number}> = ({at, color, peak = 0.5, len = 8}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame - at, [0, 1, len], [0, peak, 0], clamp);
  if (o <= 0) return null;
  return <AbsoluteFill style={{background: color, opacity: o, mixBlendMode: 'screen', pointerEvents: 'none'}} />;
};

/* ------------------------------------------------------------------ GLITCH RGB */
export const Glitch: React.FC<{intensity: number; seed?: string; render: (color?: string) => React.ReactNode}> = ({
  intensity,
  seed = 'g',
  render,
}) => {
  const frame = useCurrentFrame();
  if (intensity < 0.02) return <>{render()}</>;
  const k = Math.floor(frame / 2);
  const off = intensity * 22;
  const slices = 7;
  const layers: React.ReactNode[] = [];
  for (let i = 0; i < slices; i++) {
    const top = (i / slices) * 100;
    const bot = 100 - ((i + 1) / slices) * 100;
    const dx = (random(`${seed}${k}-${i}`) - 0.5) * 2 * intensity * 70 * (random(`${seed}${k}-${i}b`) > 0.55 ? 1 : 0.15);
    layers.push(
      <div key={i} style={{position: 'absolute', inset: 0, clipPath: `inset(${top}% 0 ${bot}% 0)`, transform: `translateX(${dx}px)`}}>
        {render()}
      </div>,
    );
  }
  return (
    <div style={{position: 'relative'}}>
      <div style={{visibility: 'hidden'}}>{render()}</div>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${off}px, ${-off * 0.3}px)`, mixBlendMode: 'screen', opacity: 0.85}}>
        {render('#FF2A4F')}
      </div>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${-off}px, ${off * 0.3}px)`, mixBlendMode: 'screen', opacity: 0.85}}>
        {render('#00E5FF')}
      </div>
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'normal'}}>{layers}</div>
    </div>
  );
};

/* ------------------------------------------------------------------ ÉCLATEMENT EN FRAGMENTS */
type Tri = {pts: [number, number][]; cx: number; cy: number};
const makeShards = (w: number, h: number, cols: number, rows: number, seed: string): Tri[] => {
  const P: [number, number][][] = [];
  for (let r = 0; r <= rows; r++) {
    P.push([]);
    for (let c = 0; c <= cols; c++) {
      const edge = r === 0 || c === 0 || r === rows || c === cols;
      const jx = edge ? 0 : (random(`${seed}x${r}${c}`) - 0.5) * (w / cols) * 0.7;
      const jy = edge ? 0 : (random(`${seed}y${r}${c}`) - 0.5) * (h / rows) * 0.7;
      P[r].push([(c / cols) * w + jx, (r / rows) * h + jy]);
    }
  }
  const tris: Tri[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = P[r][c], b = P[r][c + 1], d = P[r + 1][c], e = P[r + 1][c + 1];
      const flip = random(`${seed}f${r}${c}`) > 0.5;
      const t1: [number, number][] = flip ? [a, b, e] : [a, b, d];
      const t2: [number, number][] = flip ? [a, e, d] : [b, e, d];
      for (const t of [t1, t2]) tris.push({pts: t, cx: (t[0][0] + t[1][0] + t[2][0]) / 3, cy: (t[0][1] + t[1][1] + t[2][1]) / 3});
    }
  return tris;
};

export const Shatter: React.FC<{
  at: number; // frame d'éclatement (relative)
  w: number;
  h: number;
  seed: string;
  children: React.ReactNode;
  power?: number;
  gravity?: number;
  life?: number;
}> = ({at, w, h, seed, children, power = 1, gravity = 0.9, life = 26}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return <div style={{width: w, height: h, position: 'relative'}}>{children}</div>;
  const tris = makeShards(w, h, 5, 4, seed);
  if (t > life) return <div style={{width: w, height: h}} />;
  return (
    <div style={{width: w, height: h, position: 'relative'}}>
      {tris.map((tr, i) => {
        const dx = tr.cx - w / 2;
        const dy = tr.cy - h / 2;
        const len = Math.hypot(dx, dy) + 1;
        const sp = (14 + random(`${seed}s${i}`) * 26) * power;
        const vx = (dx / len) * sp + (random(`${seed}vx${i}`) - 0.5) * 10;
        const vy = (dy / len) * sp - 6 + (random(`${seed}vy${i}`) - 0.5) * 10;
        const x = vx * t;
        const y = vy * t + gravity * t * t;
        const rot = (random(`${seed}r${i}`) - 0.5) * 34 * t;
        const sc = 1 - t / (life * 1.6);
        const op = interpolate(t, [0, life * 0.55, life], [1, 0.9, 0], clamp);
        const poly = tr.pts.map(([px, py]) => `${px}px ${py}px`).join(',');
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `polygon(${poly})`,
              transformOrigin: `${tr.cx}px ${tr.cy}px`,
              transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${sc})`,
              opacity: op,
              filter: t < 3 ? 'brightness(1.8)' : undefined,
            }}
          >
            {children}
          </div>
        );
      })}
    </div>
  );
};

export const Particles: React.FC<{at: number; x: number; y: number; n?: number; colors?: string[]; seed: string; speed?: number}> = ({
  at,
  x,
  y,
  n = 46,
  colors = [C.yellow, '#FFFFFF', C.red],
  seed,
  speed = 1,
}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > 34) return null;
  return (
    <>
      {Array.from({length: n}).map((_, i) => {
        const ang = random(`${seed}a${i}`) * Math.PI * 2;
        const sp = (10 + random(`${seed}p${i}`) * 34) * speed;
        const px = x + Math.cos(ang) * sp * t * (1 - t / 80);
        const py = y + Math.sin(ang) * sp * t * (1 - t / 80) + 0.7 * t * t;
        const s = 4 + random(`${seed}z${i}`) * 12;
        const op = interpolate(t, [0, 20, 34], [1, 0.8, 0], clamp);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px - s / 2,
              top: py - s / 2,
              width: s,
              height: s * (random(`${seed}h${i}`) > 0.5 ? 1 : 0.35),
              background: colors[i % colors.length],
              opacity: op,
              transform: `rotate(${t * 20 + i * 30}deg)`,
              boxShadow: `0 0 12px ${colors[i % colors.length]}`,
            }}
          />
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ ODOMÈTRE */
export const Odometer: React.FC<{
  from: string;
  to: string;
  start: number; // frame début roulement
  dur: number; // frames
  size: number;
  color: string;
}> = ({from, to, start, dur, size, color}) => {
  const frame = useCurrentFrame();
  const chars = to.split('');
  const fromC = from.split('');
  const digits = chars.map((c, i) => /\d/.test(c) && /\d/.test(fromC[i]));
  const changing = chars.map((c, i) => digits[i] && c !== fromC[i]);
  const nChanging = changing.filter(Boolean).length;
  let idx = 0;
  return (
    <div style={{display: 'flex', fontFamily: MONO, fontWeight: 800, fontSize: size, lineHeight: 1, color, letterSpacing: 0}}>
      {chars.map((c, i) => {
        if (!digits[i]) return <span key={i} style={{width: size * 0.6, textAlign: 'center', whiteSpace: 'pre'}}>{c}</span>;
        const a = parseInt(fromC[i], 10);
        let b = parseInt(c, 10);
        if (b < a) b += 10;
        const k = changing[i] ? idx++ : 0;
        // les chiffres de droite roulent un peu plus longtemps (cascade odomètre)
        const lag = nChanging > 1 ? ((nChanging - 1 - k) / (nChanging - 1)) * 0.35 : 0;
        const p = interpolate(frame, [start, start + dur * (1 - lag * 0.6)], [0, 1], {...clamp, easing: Easing.bezier(0.6, 0, 0.2, 1)});
        const v = a + (b - a) * p;
        const blur = changing[i] ? Math.min(6, Math.abs(b - a) * 1.2) * Math.sin(Math.PI * p) : 0;
        return (
          <span key={i} style={{width: size * 0.6, height: size * 1.04, overflow: 'hidden', position: 'relative', display: 'inline-block'}}>
            <span
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                transform: `translateY(${-v * size * 1.04}px)`,
                filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {Array.from({length: 21}).map((_, d) => (
                <span key={d} style={{height: size * 1.04, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {d % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ SOUS-TITRES */
const RED_WORDS = new Set(['PIÈGE', 'PIÈGE…', 'PIRE.', 'MOINS', 'MOINS.', 'RÉDUFLATION.', 'JAMAIS', 'POIDS.', 'INAPERÇU.', 'CREUX,', 'MINCE.']);
const GREEN_WORDS = new Set(['OUBLIE', 'NET,', 'SEUL', 'CHIFFRE', 'ABONNE-TOI']);
const wordColor = (w: string) => {
  if (/\d|\$|¢/.test(w)) return C.yellow;
  if (RED_WORDS.has(w)) return C.red;
  if (GREEN_WORDS.has(w)) return C.green;
  return C.white;
};

type Cap = {from: number; to: number; text: string; key: string; wf: number[]};
export const buildCaptions = (hideAfter: number): Cap[] => {
  const caps: Cap[] = [];
  SCENES.forEach((s) => {
    s.chunks.forEach((c, i) => {
      if (c.t == null) return;
      const from = s.from + f(c.t);
      const next = s.chunks[i + 1];
      const endSec = Math.min((c.end ?? c.t) + 0.55, next?.t ?? 1e9);
      let to = Math.min(s.from + f(endSec), s.from + s.dur);
      if (!next) to = Math.min(s.from + s.dur, s.from + f((c.end ?? c.t) + 0.7));
      to = Math.min(to, hideAfter);
      // typo FR : espaces insécables (ne jamais isoler « ? », « $ », « ¢ » ni couper « 30 000 »)
      const text = c.ecran.replace(/ ([?!:;$¢])/g, '\u00A0$1').replace(/(\d) (?=\d)/g, '$1\u00A0');
      // synchro mot à mot : chaque mot affiché apparaît quand le mot dit correspondant est prononcé
      const toks = text.split(' ');
      const vw = c.words;
      const wf = toks.map((_, k) => {
        const j = toks.length > 1 ? Math.round((k * (vw.length - 1)) / (toks.length - 1)) : 0;
        return vw.length ? s.from + f(vw[Math.min(j, vw.length - 1)].t) : from;
      });
      caps.push({from, to, text, key: `${s.id}${i}`, wf});
    });
  });
  return caps;
};

export const Captions: React.FC<{caps: Cap[]}> = ({caps}) => {
  const frame = useCurrentFrame();
  const cap = caps.find((c) => frame >= c.from && frame < c.to);
  if (!cap) return null;
  const t = frame - cap.from;
  const sp = spring({frame: t, fps: FPS, config: {damping: 14, stiffness: 260, mass: 0.6}});
  const out = interpolate(frame, [cap.to - 3, cap.to], [1, 0], clamp);
  const words = cap.text.split(' ');
  return (
    <div
      style={{
        position: 'absolute',
        left: 110,
        width: 860,
        top: 1335,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '0 26px',
        opacity: Math.min(1, sp * 1.4) * out,
        transform: `translateY(${(1 - sp) * 26}px) scale(${0.86 + 0.14 * sp})`,
      }}
    >
      {words.map((w, i) => {
        // kinetic typography : chaque mot claque (0 -> ~1,15 -> 1) avec une légère rotation
        const ws = spring({frame: frame - (cap.wf[i] ?? cap.from), fps: FPS, config: {damping: 12, stiffness: 340, mass: 0.5}});
        return (
          <span
            key={i}
            style={{
              fontFamily: INTER,
              fontWeight: 900,
              fontSize: 74,
              lineHeight: 1.12,
              color: wordColor(w),
              textShadow: '0 4px 0 rgba(0,0,0,0.55), 0 10px 34px rgba(0,0,0,0.85)',
              letterSpacing: -1,
              display: 'inline-block',
              opacity: Math.min(1, ws * 2),
              transform: `scale(${Math.min(ws, 1.08)}) rotate(${(1 - Math.min(ws, 1)) * (i % 2 ? 7 : -7)}deg)`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ EN-TÊTE série */
export const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const blink = 0.55 + 0.45 * Math.sin(frame / 5);
  return (
    <div style={{position: 'absolute', top: 214, left: 0, width: W, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '14px 26px',
          borderRadius: 999,
          border: '1.5px solid rgba(255,255,255,0.10)',
          background: 'rgba(255,255,255,0.035)',
        }}
      >
        <div style={{width: 14, height: 14, borderRadius: 7, background: C.red, opacity: blink, boxShadow: `0 0 14px ${C.red}`}} />
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: 'rgba(255,255,255,0.85)'}}>
          {SERIES.label}
        </span>
        <span style={{width: 1.5, height: 24, background: 'rgba(255,255,255,0.18)'}} />
        <span style={{fontFamily: INTER, fontWeight: 600, fontSize: 25, letterSpacing: 1, color: 'rgba(255,255,255,0.55)'}}>
          {SERIES.title}
        </span>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ CURSEUR */
export const Cursor: React.FC<{x: number; y: number; press: number; opacity?: number}> = ({x, y, press, opacity = 1}) => (
  <svg
    width={84}
    height={84}
    viewBox="0 0 24 24"
    style={{
      position: 'absolute',
      left: x - 14,
      top: y - 8,
      opacity,
      transform: `scale(${1 - press * 0.18})`,
      transformOrigin: '14px 8px',
      filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.7))',
    }}
  >
    <path d="M4 2 L4 19 L8.6 14.8 L11.6 21.4 L14.4 20.2 L11.4 13.8 L17.6 13.6 Z" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth={1.3} strokeLinejoin="round" />
  </svg>
);

export const Ripple: React.FC<{at: number; x: number; y: number; color?: string}> = ({at, x, y, color = C.yellow}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > 16) return null;
  const r = interpolate(t, [0, 16], [10, 110], {...clamp, easing: ease});
  return (
    <div
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        border: `5px solid ${color}`,
        opacity: interpolate(t, [0, 16], [0.9, 0], clamp),
      }}
    />
  );
};

/* ------------------------------------------------------------------ CARTE premium */
export const cardStyle: React.CSSProperties = {
  position: 'absolute',
  borderRadius: 40,
  background: 'linear-gradient(165deg, #1C1C1C 0%, #121212 55%, #0E0E0E 100%)',
  border: '1.5px solid rgba(255,255,255,0.09)',
  boxShadow: '0 40px 90px rgba(0,0,0,0.65), inset 0 1.5px 0 rgba(255,255,255,0.07)',
  overflow: 'hidden',
};

/** entrée de scène : zoom + flou rapide (masque la coupe) */
export const SceneIn: React.FC<{children: React.ReactNode; skip?: boolean}> = ({children, skip}) => {
  const frame = useCurrentFrame();
  if (skip) return <AbsoluteFill>{children}</AbsoluteFill>;
  const p = interpolate(frame, [0, 7], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{transform: `scale(${1.07 - 0.07 * p})`, filter: p < 1 ? `blur(${(1 - p) * 16}px)` : undefined, opacity: 0.3 + 0.7 * p}}>
      {children}
    </AbsoluteFill>
  );
};
