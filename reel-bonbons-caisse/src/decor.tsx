/* Décor « bonbons à la caisse » : MARCHÉ ZÉBRA (enseigne fictive), présentoir à bonbons, enfant, adulte,
   étagère de céréales CHOCO-FUSÉE, carte de la file en serpentin, pile « patience », icônes. Tout est inventé. */
import React from 'react';
import {interpolate, random, spring, useCurrentFrame} from 'remotion';
import {C, FPS} from './data';
import {INTER, MONO, clamp} from './fx';

const CANDY = ['#FF3B3B', '#FFE600', '#22C55E', '#38BDF8', '#F472B6', '#FB923C', '#A78BFA'];
const BRANDS = ['SUCRETTI', 'CROKO', 'GLOUPS', 'BONBONZ'];

/* ------------------------------------------------------------------ PRÉSENTOIR À BONBONS */
export const CandyRack: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  popAt?: number; // cascade d'apparition (frames)
  glow?: number;
  hiddenDetail?: boolean;
}> = ({x, y, w, h, popAt, glow = 0, hiddenDetail}) => {
  const frame = useCurrentFrame();
  const shelves = 4;
  const sh = (h - 30) / shelves;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 14,
          background: 'linear-gradient(180deg, #232323, #161616)',
          border: '3px solid #3A3A3A',
          boxShadow: `0 30px 60px rgba(0,0,0,0.6)${glow > 0 ? `, 0 0 ${80 * glow}px rgba(255,230,0,${0.5 * glow})` : ''}`,
        }}
      />
      {/* rail du haut + détail caché (discret) */}
      <div style={{position: 'absolute', left: 0, right: 0, top: -26, height: 26, borderRadius: '10px 10px 0 0', background: '#2C2C2C', border: '3px solid #3A3A3A', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {hiddenDetail && (
          <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 13, letterSpacing: 1.5, color: 'rgba(255,230,0,0.75)'}}>↕ 1 m · À HAUTEUR D'ENFANT</span>
        )}
      </div>
      {Array.from({length: shelves}).map((_, s) => (
        <div key={s} style={{position: 'absolute', left: 12, right: 12, top: 14 + s * sh, height: sh}}>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, background: '#4A4A4A', borderRadius: 3}} />
          <div style={{position: 'absolute', left: 6, right: 6, bottom: 8, height: sh - 22, display: 'flex', gap: 6, alignItems: 'flex-end'}}>
            {Array.from({length: 5}).map((__, b) => {
              const k = s * 5 + b;
              const col = CANDY[(k * 3 + s) % CANDY.length];
              const p = popAt != null ? spring({frame: frame - (popAt + k * 0.9), fps: FPS, config: {damping: 8, stiffness: 300, mass: 0.5}}) : 1;
              const hh = (0.62 + random(`ch${k}`) * 0.38) * (sh - 22);
              return (
                <div
                  key={b}
                  style={{
                    flex: 1,
                    height: hh,
                    borderRadius: 7,
                    background: `linear-gradient(160deg, ${col}, ${col}CC)`,
                    border: '2px solid rgba(0,0,0,0.25)',
                    transform: `scale(${popAt != null ? Math.max(0, p) : 1})`,
                    transformOrigin: '50% 100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  <span style={{fontFamily: INTER, fontWeight: 900, fontSize: Math.max(8, w / 34), color: 'rgba(0,0,0,0.55)', transform: 'rotate(-90deg)', whiteSpace: 'nowrap'}}>
                    {BRANDS[k % BRANDS.length]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ ENFANT (géométrique) */
export const Kid: React.FC<{x: number; y: number; h: number; mood: 'cry' | 'want' | 'happy' | 'neutral'; look?: number; enter?: number; arms?: 'up' | 'down'}> = ({
  x,
  y,
  h,
  mood,
  look = 0,
  enter = -100,
  arms = 'down',
}) => {
  const frame = useCurrentFrame();
  const t = frame - enter;
  if (t < 0) return null;
  const sp = spring({frame: t, fps: FPS, config: {damping: 8, stiffness: 200, mass: 0.7}});
  const sq = Math.exp(-t / 5) * Math.cos(t * 0.75);
  const w = h * 0.53;
  const jump = mood === 'cry' ? Math.abs(Math.sin(frame / 3.2)) * 10 : 0;
  const skin = '#F5C9A0';
  return (
    <div style={{position: 'absolute', left: x, top: y + (1 - sp) * 300 - jump, width: w, height: h, transform: `scale(${1 + 0.1 * sq}, ${1 - 0.12 * sq})`, transformOrigin: '50% 100%'}}>
      <svg width={w} height={h} viewBox="0 0 160 300">
        <ellipse cx="80" cy="296" rx="56" ry="6" fill="rgba(0,0,0,0.45)" />
        <rect x="52" y="212" width="22" height="82" rx="10" fill="#1E3A8A" />
        <rect x="86" y="212" width="22" height="82" rx="10" fill="#1E3A8A" />
        {arms === 'up' ? (
          <>
            <path d="M44 130 L14 70" stroke={skin} strokeWidth={16} strokeLinecap="round" />
            <path d="M116 130 L146 70" stroke={skin} strokeWidth={16} strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M42 130 L30 200" stroke={skin} strokeWidth={16} strokeLinecap="round" />
            <path d="M118 130 L130 200" stroke={skin} strokeWidth={16} strokeLinecap="round" />
          </>
        )}
        <rect x="38" y="110" width="84" height="112" rx="30" fill="#38BDF8" />
        <path d="M60 150 h40" stroke="#0EA5E9" strokeWidth={8} />
        <circle cx="80" cy="62" r="50" fill={skin} />
        <path d="M34 54 Q40 8 84 12 Q124 12 128 52 Q112 30 84 32 Q60 30 34 54 Z" fill="#7C4A1E" />
        {mood === 'want' ? (
          <>
            <path d="M60 58 l8 -7 l8 7 l-8 10 z" fill={C.red} transform={`translate(${look * 4} 0)`} />
            <path d="M88 58 l8 -7 l8 7 l-8 10 z" fill={C.red} transform={`translate(${look * 4} 0)`} />
          </>
        ) : mood === 'cry' ? (
          <>
            <path d="M58 56 L74 62 M90 62 L106 56" stroke="#1A1410" strokeWidth={5} strokeLinecap="round" />
            <path d="M64 68 q-4 14 0 22" stroke="#7DD3FC" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.9} />
            <path d="M100 68 q4 14 0 22" stroke="#7DD3FC" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.9} />
          </>
        ) : (
          <>
            <circle cx={66 + look * 5} cy="60" r="6" fill="#1A1410" />
            <circle cx={96 + look * 5} cy="60" r="6" fill="#1A1410" />
          </>
        )}
        {mood === 'cry' ? (
          <ellipse cx="80" cy="88" rx={14 + Math.sin(frame / 2) * 2} ry={12 + Math.abs(Math.sin(frame / 2.5)) * 5} fill="#7F1D1D" />
        ) : mood === 'happy' || mood === 'want' ? (
          <path d="M66 84 Q80 98 94 84" stroke="#1A1410" strokeWidth={5} fill="none" strokeLinecap="round" />
        ) : (
          <path d="M70 88 H90" stroke="#1A1410" strokeWidth={5} strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
};

/** adulte : silhouette simple (c'est « toi ») */
export const Adult: React.FC<{x: number; y: number; h: number}> = ({x, y, h}) => {
  const w = h * 0.36;
  return (
    <svg style={{position: 'absolute', left: x, top: y}} width={w} height={h} viewBox="0 0 180 500">
      <ellipse cx="90" cy="496" rx="70" ry="6" fill="rgba(0,0,0,0.45)" />
      <rect x="52" y="300" width="32" height="196" rx="14" fill="#3F3F46" />
      <rect x="96" y="300" width="32" height="196" rx="14" fill="#3F3F46" />
      <rect x="34" y="120" width="112" height="200" rx="40" fill="#52525B" />
      <path d="M36 150 L18 300 M144 150 L162 300" stroke="#52525B" strokeWidth={22} strokeLinecap="round" />
      <circle cx="90" cy="64" r="50" fill="#71717A" />
      <circle cx="74" cy="60" r="6" fill="#F5F5F5" />
      <circle cx="106" cy="60" r="6" fill="#F5F5F5" />
    </svg>
  );
};

/** ligne pointillée de hauteur des yeux */
export const EyeLine: React.FC<{y: number; x0: number; x1: number; p: number; color: string; label: string; labelX?: number}> = ({y, x0, x1, p, color, label, labelX}) =>
  p <= 0 ? null : (
    <>
      <div style={{position: 'absolute', left: x0, top: y - 3, width: (x1 - x0) * p, height: 0, borderTop: `6px dashed ${color}`, filter: `drop-shadow(0 0 10px ${color})`}} />
      <div
        style={{
          position: 'absolute',
          left: labelX ?? x1 - 200,
          top: y - 58,
          opacity: Math.min(1, p * 1.5),
          padding: '6px 14px',
          borderRadius: 10,
          background: color,
          color: '#0A0A0A',
          fontFamily: MONO,
          fontWeight: 800,
          fontSize: 24,
          letterSpacing: 2,
        }}
      >
        {label}
      </div>
    </>
  );

/* ------------------------------------------------------------------ CAISSE (décor du hook = image de boucle) */
export const CheckoutScene: React.FC<{dim?: number; banner?: number}> = ({dim = 0, banner = 1}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{position: 'absolute', inset: 0, filter: dim > 0 ? `brightness(${1 - 0.6 * dim})` : undefined}}>
      {/* enseigne fictive */}
      <div style={{position: 'absolute', left: 240, top: 390, width: 600, height: 92, opacity: banner, borderRadius: 18, background: '#101010', border: '3px solid #2E2E2E', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, overflow: 'hidden'}}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{position: 'absolute', left: i < 2 ? 10 + i * 26 : 540 + (i - 2) * 26, top: -10, width: 12, height: 120, background: '#F5F5F5', transform: 'skewX(-20deg)', opacity: 0.9}} />
        ))}
        <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 52, letterSpacing: 6, color: C.white}}>
          MARCHÉ <span style={{color: C.yellow}}>ZÉBRA</span>
        </span>
      </div>
      {/* sol */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1228, height: 90, background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0))'}} />
      <div style={{position: 'absolute', left: 40, right: 40, top: 1228, height: 3, background: 'rgba(255,255,255,0.18)'}} />
      {/* poteau de caisse */}
      <div style={{position: 'absolute', left: 925, top: 560, width: 14, height: 400, background: '#3A3A3A'}} />
      <div style={{position: 'absolute', left: 852, top: 520, width: 160, height: 70, borderRadius: 14, background: '#111', border: `3px solid ${C.green}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: `0 0 30px rgba(34,197,94,0.35)`}}>
        <div style={{width: 14, height: 14, borderRadius: 7, background: C.green, opacity: 0.6 + 0.4 * Math.sin(frame / 6)}} />
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 26, color: C.white, letterSpacing: 2}}>CAISSE</span>
      </div>
      {/* comptoir + tapis */}
      <div style={{position: 'absolute', left: 470, top: 960, width: 550, height: 270, borderRadius: '18px 18px 0 0', background: 'linear-gradient(180deg, #2B2B2B, #1C1C1C)', border: '3px solid #383838'}} />
      <div style={{position: 'absolute', left: 480, top: 960, width: 530, height: 42, borderRadius: 12, background: `repeating-linear-gradient(90deg, #121212 0 36px, #1E1E1E 36px 40px)`, backgroundPosition: `${-(frame * 2) % 40}px 0`}} />
      {/* caisse enregistreuse */}
      <div style={{position: 'absolute', left: 800, top: 790, width: 170, height: 120, borderRadius: 14, background: '#151515', border: '3px solid #3A3A3A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 18, color: C.gray}}>TOTAL</span>
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 30, color: C.green}}>0,00 $</span>
      </div>
      <div style={{position: 'absolute', left: 872, top: 910, width: 26, height: 52, background: '#333'}} />
      {/* présentoir à bonbons, à hauteur d'enfant */}
      <CandyRack x={110} y={790} w={340} h={440} hiddenDetail />
    </div>
  );
};

/* ------------------------------------------------------------------ ÉTAGÈRE DE CÉRÉALES */
export const CerealShelf: React.FC<{popAt: number; look: number}> = ({popAt, look}) => {
  const frame = useCurrentFrame();
  const rows = [
    {y: 420, label: "SON D'AVOINE", col: '#B8A98F', text: '#3B3226'},
    {y: 620, label: 'GRANOLA', col: '#D6C3A1', text: '#3B3226'},
  ];
  return (
    <div style={{position: 'absolute', left: 150, top: 380, width: 780, height: 850}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 16, background: 'linear-gradient(180deg, #1F1F1F, #151515)', border: '3px solid #333'}} />
      {rows.map((r, i) => (
        <div key={i} style={{position: 'absolute', left: 20, right: 20, top: r.y - 380 + 20, height: 170, display: 'flex', gap: 14, alignItems: 'flex-end'}}>
          {[0, 1, 2, 3].map((b) => (
            <div key={b} style={{flex: 1, height: 150, borderRadius: 8, background: r.col, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.75}}>
              <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 18, color: r.text, textAlign: 'center'}}>{r.label}</span>
            </div>
          ))}
          <div style={{position: 'absolute', left: -20, right: -20, bottom: -14, height: 12, background: '#444'}} />
        </div>
      ))}
      {/* tablette du bas : mascottes à hauteur d'enfant */}
      <div style={{position: 'absolute', left: 20, right: 20, top: 440, height: 190, display: 'flex', gap: 14, alignItems: 'flex-end'}}>
        {[0, 1, 2, 3].map((b) => {
          const p = spring({frame: frame - (popAt + b * 3), fps: FPS, config: {damping: 7, stiffness: 260, mass: 0.6}});
          const t = frame - (popAt + b * 3);
          const sq = t >= 0 ? Math.exp(-t / 5) * Math.cos(t * 0.8) : 0;
          return (
            <div
              key={b}
              style={{
                flex: 1,
                height: 180,
                borderRadius: 10,
                background: b % 2 ? 'linear-gradient(160deg, #FF3B3B, #B91C1C)' : 'linear-gradient(160deg, #FB923C, #EA580C)',
                border: '3px solid rgba(0,0,0,0.3)',
                transform: `scale(${Math.max(0, p) * (1 + 0.1 * sq)}, ${Math.max(0, p) * (1 - 0.12 * sq)})`,
                transformOrigin: '50% 100%',
                position: 'relative',
                boxShadow: '0 0 30px rgba(255,120,60,0.35)',
              }}
            >
              <div style={{position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', fontFamily: INTER, fontWeight: 900, fontSize: 17, color: C.yellow, lineHeight: 1}}>
                CHOCO-
                <br />
                FUSÉE
              </div>
              {/* mascotte : un raton géométrique */}
              <svg style={{position: 'absolute', left: '50%', top: 62, transform: 'translateX(-50%)'}} width={110} height={100} viewBox="0 0 110 100">
                <path d="M18 30 L28 6 L44 26 Z M92 30 L82 6 L66 26 Z" fill="#6B7280" />
                <circle cx="55" cy="54" r="40" fill="#9CA3AF" />
                <path d="M18 50 Q55 30 92 50 L92 62 Q55 46 18 62 Z" fill="#374151" />
                <circle cx="40" cy="54" r="11" fill="#FFFFFF" />
                <circle cx="70" cy="54" r="11" fill="#FFFFFF" />
                <circle cx={40 - 4 * look} cy={54 + 5 * look} r="5" fill="#111" />
                <circle cx={70 - 4 * look} cy={54 + 5 * look} r="5" fill="#111" />
                <path d="M44 74 Q55 84 66 74" stroke="#111" strokeWidth={4} fill="none" strokeLinecap="round" />
              </svg>
            </div>
          );
        })}
        <div style={{position: 'absolute', left: -20, right: -20, bottom: -14, height: 12, background: '#444'}} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ PILE « TA PATIENCE » */
export const Battery: React.FC<{v: number}> = ({v}) => {
  const frame = useCurrentFrame();
  const col = v > 0.5 ? C.green : v > 0.25 ? C.yellow : C.red;
  const blink = v < 0.2 ? 0.55 + 0.45 * Math.sin(frame / 2) : 1;
  return (
    <div style={{display: 'flex', alignItems: 'center'}}>
      <div style={{width: 440, height: 170, borderRadius: 28, border: '8px solid #E5E5E5', padding: 12, position: 'relative'}}>
        <div style={{width: `${Math.max(4, v * 100)}%`, height: '100%', borderRadius: 14, background: col, opacity: blink, boxShadow: `0 0 30px ${col}`}} />
        <span style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 64, color: '#FFFFFF', textShadow: '0 3px 12px rgba(0,0,0,0.8)'}}>
          {Math.round(v * 100)} %
        </span>
      </div>
      <div style={{width: 22, height: 70, borderRadius: '0 10px 10px 0', background: '#E5E5E5'}} />
    </div>
  );
};

/* ------------------------------------------------------------------ ICÔNES */
export const IconCircle: React.FC<{p: number; color: string; children: React.ReactNode; size?: number}> = ({p, color, children, size = 180}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      background: `${color}22`,
      border: `5px solid ${color}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transform: `scale(${Math.max(0, p)}) rotate(${(1 - Math.min(1, p)) * -20}deg)`,
      boxShadow: `0 0 ${40 * Math.min(1, p)}px ${color}66`,
    }}
  >
    {children}
  </div>
);
const st = (c: string, w = 2.4) => ({fill: 'none', stroke: c, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const});
export const EyeIcon: React.FC<{c: string}> = ({c}) => (
  <svg width={96} height={96} viewBox="0 0 24 24">
    <path d="M2 12 Q12 3 22 12 Q12 21 2 12 Z" {...st(c)} />
    <circle cx="12" cy="12" r="3.6" fill={c} />
  </svg>
);
export const HandIcon: React.FC<{c: string}> = ({c}) => (
  <svg width={96} height={96} viewBox="0 0 24 24">
    <path d="M7 12 V6.5 a1.5 1.5 0 0 1 3 0 V11 M10 11 V5 a1.5 1.5 0 0 1 3 0 V11 M13 11 V6 a1.5 1.5 0 0 1 3 0 V12 M16 12 V9 a1.5 1.5 0 0 1 3 0 V15 a6 6 0 0 1 -6 6 h-1 a6 6 0 0 1 -5 -3 L4 14 a1.5 1.5 0 0 1 2.4 -1.8 L7 13" {...st(c, 1.8)} />
  </svg>
);
export const BubbleIcon: React.FC<{c: string}> = ({c}) => (
  <svg width={96} height={96} viewBox="0 0 24 24">
    <path d="M4 5 H20 a1 1 0 0 1 1 1 V15 a1 1 0 0 1 -1 1 H10 L5 20 V16 H4 a1 1 0 0 1 -1 -1 V6 a1 1 0 0 1 1 -1 Z" {...st(c)} />
    <path d="M12 7.5 V11.5 M12 13.5 V13.6" {...st(c, 2.6)} />
  </svg>
);
export const RegisterIcon: React.FC<{c: string}> = ({c}) => (
  <svg width={80} height={80} viewBox="0 0 24 24">
    <rect x="3" y="11" width="18" height="9" rx="1.5" {...st(c)} />
    <rect x="6" y="4" width="10" height="5" rx="1" {...st(c)} />
    <path d="M11 9 V11 M7 15 H9 M11 15 H13 M15 15 H17" {...st(c)} />
  </svg>
);
export const ListIcon: React.FC<{c: string}> = ({c}) => (
  <svg width={80} height={80} viewBox="0 0 24 24">
    <rect x="5" y="3.5" width="14" height="18" rx="2" {...st(c)} />
    <path d="M9 3.5 V2.5 H15 V3.5 M8 9 L9.2 10.2 L11 8.4 M13 9.4 H16 M8 14 L9.2 15.2 L11 13.4 M13 14.4 H16" {...st(c, 1.8)} />
  </svg>
);
export const DoorIcon: React.FC<{c: string}> = ({c}) => (
  <svg width={80} height={80} viewBox="0 0 24 24">
    <path d="M5 21 V4 a1 1 0 0 1 1 -1 H15 a1 1 0 0 1 1 1 V21 M3 21 H18" {...st(c)} />
    <circle cx="13" cy="12.5" r="0.9" fill={c} />
    <path d="M18 9 L20 11 L23 7" {...st(c, 2)} />
  </svg>
);
