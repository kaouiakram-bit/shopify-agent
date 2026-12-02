/* Kit de la série : personnage (serveur / caissier), menu, loupe, compteur de pièges, confettis,
   compteur de pièges, confettis, assiette, portefeuille, panier. */
import React from 'react';
import {interpolate, random, spring, useCurrentFrame} from 'remotion';
import {C, FPS} from './data';
import {INTER, MONO, SERIF, clamp} from './fx';

/* ------------------------------------------------------------------ SERVEUR */
export type Mood = 'smirk' | 'flat' | 'sad';
export const Waiter: React.FC<{
  x: number;
  y: number;
  enter: number; // frame d'entrée (relative à la séquence)
  mood: Mood;
  winkAt?: number;
  sweatAt?: number;
  size?: number;
  outfit?: 'waiter' | 'cashier';
}> = ({x, y, enter, mood, winkAt, sweatAt, size = 240, outfit = 'waiter'}) => {
  const frame = useCurrentFrame();
  const t = frame - enter;
  if (t < 0) return null;
  const sp = spring({frame: t, fps: FPS, config: {damping: 8, stiffness: 180, mass: 0.7}});
  // squash & stretch à l'arrivée
  const sq = Math.exp(-t / 5) * Math.cos(t * 0.75);
  const sx = 1 + 0.12 * sq;
  const sy = 1 - 0.14 * sq;
  const bob = Math.sin(t / 7) * 4;
  const wink = winkAt != null ? interpolate(frame - winkAt, [0, 2, 9, 12], [0, 1, 1, 0], clamp) : 0;
  const worried = sweatAt != null && frame >= sweatAt;
  const ink = '#1A1410';
  const skin = '#F0C29B';
  const mouth =
    mood === 'smirk' ? 'M102 146 Q126 156 146 138' : mood === 'flat' ? 'M106 148 L140 148' : 'M104 155 Q123 139 142 155';
  const drops = sweatAt != null ? [0, 12, 24].map((d) => frame - sweatAt - d) : [];
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y + (1 - sp) * 380 + bob,
        width: size,
        height: size * 1.25,
        transform: `scale(${sx}, ${sy})`,
        transformOrigin: '50% 100%',
        filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.6))',
      }}
    >
      <svg width={size} height={size * 1.25} viewBox="0 0 240 300">
        <path d="M26 300 L46 204 Q120 176 194 204 L214 300 Z" fill="#141414" stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
        <rect x="108" y="158" width="24" height="34" fill="#E2AE85" />
        {outfit === 'cashier' ? (
          <>
            {/* tablier vert + porte-nom (caissier du MARCHÉ ZÉBRA) */}
            <path d="M80 200 L160 200 L172 300 L68 300 Z" fill="#15803D" />
            <path d="M92 200 L104 176 M148 200 L136 176" stroke="#15803D" strokeWidth={8} strokeLinecap="round" />
            <rect x="126" y="222" width="34" height="18" rx="4" fill={C.yellow} />
            <path d="M131 231 H155" stroke="#0A0A0A" strokeWidth={3} />
          </>
        ) : (
          <>
            <path d="M94 192 L120 262 L146 192 Z" fill="#F5F5F5" />
            <path d="M120 202 L92 188 L92 216 Z" fill={C.red} />
            <path d="M120 202 L148 188 L148 216 Z" fill={C.red} />
            <circle cx="120" cy="202" r="7" fill="#C42B2B" />
          </>
        )}
        <circle cx="58" cy="114" r="13" fill={skin} />
        <circle cx="182" cy="114" r="13" fill={skin} />
        <circle cx="120" cy="108" r="64" fill={skin} />
        <path d="M56 100 Q58 38 120 40 Q184 38 186 98 Q172 66 132 64 Q118 76 92 70 Q70 74 56 100 Z" fill={ink} />
        <circle cx="92" cy="130" r="10" fill="#FF6B6B" opacity={0.25} />
        <circle cx="150" cy="130" r="10" fill="#FF6B6B" opacity={0.25} />
        {/* sourcils : inquiets quand il transpire */}
        <path d={worried ? 'M88 84 L108 90' : 'M88 88 L108 84'} stroke={ink} strokeWidth={5} strokeLinecap="round" />
        <path d={worried ? 'M132 90 L152 84' : 'M132 82 L152 86'} stroke={ink} strokeWidth={5} strokeLinecap="round" />
        <circle cx="100" cy="106" r="7" fill={ink} />
        {wink > 0.5 ? (
          <path d="M131 107 Q140 100 149 107" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        ) : (
          <circle cx="140" cy="106" r="7" fill={ink} />
        )}
        <path d="M98 131 Q109 122 120 129 Q131 122 142 131 Q131 137 120 133 Q109 137 98 131 Z" fill={ink} />
        <path d={mouth} stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        {drops.map((d, i) =>
          d < 0 ? null : (
            <path
              key={i}
              d="M0 -12 Q7 0 0 6 Q-7 0 0 -12 Z"
              fill="#7DD3FC"
              opacity={interpolate(d, [0, 4, 26, 34], [0, 1, 1, 0], clamp)}
              transform={`translate(${[180, 60, 172][i]} ${[66, 74, 86][i] + d * 1.8}) scale(${2.6 + 0.3 * i})`}
              stroke="#0369A1"
              strokeWidth={0.6}
            />
          ),
        )}
      </svg>
      {wink > 0 && (
        <div
          style={{
            position: 'absolute',
            left: size * 0.68,
            top: size * 0.18,
            fontSize: 54,
            color: C.yellow,
            transform: `scale(${wink}) rotate(${wink * 40}deg)`,
            textShadow: `0 0 20px ${C.yellow}`,
            fontFamily: INTER,
            fontWeight: 900,
          }}
        >
          ✦
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ MENU MAISON LUMA */
export const MENU = {x: 160, y: 400, w: 760, h: 800};
export const ITEMS = [
  {name: 'Tartare de bœuf', desc: "câpres, jaune d'œuf, croûtons", price: '24'},
  {name: 'Saumon grillé', desc: 'beurre blanc, légumes du marché', price: '32'},
  {name: 'Velouté de courge', desc: 'crème fraîche, graines grillées', price: '18'},
];
export const ROW_Y = (i: number) => 250 + i * 175; // relatif au menu
/** centre du prix "32" (coordonnées écran) */
export const PRICE32 = {x: MENU.x + MENU.w - 56 - 26, y: MENU.y + ROW_Y(1) + 26};

export const paper: React.CSSProperties = {
  background: `radial-gradient(circle at 30% 20%, #FBF5EA 0%, ${C.cream} 55%, #E9DCC6 100%)`,
  boxShadow: '0 50px 110px rgba(0,0,0,0.7), inset 0 0 0 10px #F3EADB, inset 0 0 0 12px rgba(201,162,75,0.7)',
  borderRadius: 18,
  overflow: 'hidden',
};

export const MenuHeader: React.FC<{small?: boolean}> = ({small}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: small ? 4 : 10}}>
    <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: small ? 34 : 62, letterSpacing: small ? 6 : 10, color: C.ink}}>
      MAISON LUMA
    </span>
    <div style={{display: 'flex', alignItems: 'center', gap: 16, color: C.gold}}>
      <div style={{width: small ? 50 : 90, height: 2, background: C.gold}} />
      <span style={{fontFamily: INTER, fontWeight: 600, fontSize: small ? 16 : 22, letterSpacing: 6, color: C.muted}}>BISTRO</span>
      <div style={{width: small ? 50 : 90, height: 2, background: C.gold}} />
    </div>
  </div>
);

export const MenuRows: React.FC<{priceStyle?: (i: number) => React.CSSProperties; priceText?: (i: number) => React.ReactNode}> = ({
  priceStyle,
  priceText,
}) => (
  <>
    {ITEMS.map((it, i) => (
      <div key={i} style={{position: 'absolute', left: 56, right: 56, top: ROW_Y(i)}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 46, color: C.ink}}>{it.name}</span>
          <span
            style={{
              fontFamily: SERIF,
              fontWeight: 700,
              fontSize: 40,
              color: C.muted,
              display: 'inline-block',
              transformOrigin: '50% 60%',
              ...(priceStyle ? priceStyle(i) : {}),
            }}
          >
            {priceText ? priceText(i) : it.price}
          </span>
        </div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 27, color: C.muted, marginTop: 6}}>{it.desc}</div>
      </div>
    ))}
  </>
);

/* ------------------------------------------------------------------ LOUPE */
export const Loupe: React.FC<{x: number; y: number; s?: number; rot?: number; text?: string; textColor?: string}> = ({
  x,
  y,
  s = 1,
  rot = 0,
  text = '32',
  textColor = C.ink,
}) => {
  const r = 118;
  return (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, transform: `scale(${s}) rotate(${rot}deg)`}}>
      <div
        style={{
          position: 'absolute',
          left: r * 1.55,
          top: r * 1.55,
          width: 44,
          height: 170,
          borderRadius: 22,
          background: 'linear-gradient(90deg, #2a2a2a, #0e0e0e)',
          transform: 'rotate(-45deg)',
          transformOrigin: '50% 0%',
          boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: `radial-gradient(circle at 40% 35%, #FFFDF6 0%, ${C.cream} 70%)`,
          border: '16px solid #161616',
          boxShadow: '0 30px 70px rgba(0,0,0,0.7), inset 0 0 30px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: 120,
          color: textColor,
          overflow: 'hidden',
        }}
      >
        {text}
        <div
          style={{
            position: 'absolute',
            left: 26,
            top: 18,
            width: 90,
            height: 46,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.65)',
            transform: 'rotate(-30deg)',
            filter: 'blur(4px)',
          }}
        />
      </div>
    </div>
  );
};

/** grand point d'interrogation rouge, contour blanc */
export const BigQ: React.FC<{x: number; y: number; s: number; rot?: number; size?: number}> = ({x, y, s, rot = 10, size = 270}) =>
  s <= 0.01 ? null : (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${s}) rotate(${rot}deg)`,
        fontFamily: INTER,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1,
        color: C.red,
        WebkitTextStroke: '14px #FFFFFF',
        paintOrder: 'stroke fill',
        filter: 'drop-shadow(0 20px 40px rgba(255,59,59,0.55))',
      }}
    >
      ?
    </div>
  );

/* ------------------------------------------------------------------ COMPTEUR DE PIÈGES */
export const TrapCounter: React.FC<{fills: number[]; reset: number; greenFrom: number}> = ({fills, reset, greenFrom}) => {
  const frame = useCurrentFrame();
  const active = frame < reset;
  const n = active ? fills.filter((f) => frame >= f).length : 0;
  const green = active && frame >= greenFrom;
  const lastFill = [...fills].reverse().find((f) => frame >= f && active);
  const pop = lastFill != null ? spring({frame: frame - lastFill, fps: FPS, config: {damping: 7, stiffness: 300, mass: 0.6}}) : 1;
  const bump = lastFill != null ? 1 + 0.18 * Math.sin(Math.PI * Math.min(1, (frame - lastFill) / 8)) : 1;
  const col = green ? C.green : n === 3 ? '#FFD54A' : C.yellow;
  return (
    <div style={{position: 'absolute', top: 268, left: 0, width: 1080, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 22px',
          borderRadius: 18,
          background: 'rgba(10,10,10,0.75)',
          border: `2px solid ${n > 0 || green ? col : 'rgba(255,255,255,0.12)'}`,
          boxShadow: n > 0 ? `0 0 ${30 * (bump - 0.8)}px ${col}` : undefined,
          transform: `scale(${bump})`,
        }}
      >
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: green ? C.green : 'rgba(255,255,255,0.7)'}}>
          {green ? 'DÉJOUÉS' : 'PIÈGES'}
        </span>
        {[0, 1, 2].map((i) => {
          const on = i < n;
          const isNew = on && i === n - 1 && !green;
          return (
            <div
              key={i}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: on ? col : 'rgba(255,255,255,0.08)',
                border: on ? 'none' : '2px solid rgba(255,255,255,0.18)',
                transform: `scale(${isNew ? 0.4 + 0.6 * pop : 1})`,
                boxShadow: on ? `0 0 16px ${col}` : undefined,
              }}
            />
          );
        })}
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 26, color: n > 0 || green ? col : 'rgba(255,255,255,0.5)'}}>{n}/3</span>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ CONFETTIS DORÉS */
export const Confetti: React.FC<{at: number; x: number; y: number; n?: number; seed: string}> = ({at, x, y, n = 120, seed}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > 75) return null;
  const cols = ['#FFD54A', '#C9A24B', '#FFF3B0', '#FFFFFF', '#FFE600', '#E8B931'];
  return (
    <>
      {Array.from({length: n}).map((_, i) => {
        const a = -Math.PI / 2 + (random(`${seed}a${i}`) - 0.5) * Math.PI * 1.5;
        const sp = 18 + random(`${seed}s${i}`) * 34;
        const drag = 1 - Math.min(0.85, t / 40);
        const px = x + Math.cos(a) * sp * t * drag * 0.9 + Math.sin(t / 4 + i) * 10;
        const py = y + Math.sin(a) * sp * t * drag * 0.9 + 0.55 * t * t * 0.5;
        const wdt = 10 + random(`${seed}w${i}`) * 14;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px,
              top: py,
              width: wdt,
              height: wdt * 0.45,
              background: cols[i % cols.length],
              opacity: interpolate(t, [0, 55, 75], [1, 1, 0], clamp),
              transform: `rotate(${t * (8 + (i % 7) * 3)}deg) scaleY(${Math.cos(t / 3 + i)})`,
              boxShadow: '0 0 6px rgba(255,213,74,0.6)',
            }}
          />
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ ASSIETTE */
export const Plate: React.FC<{size: number}> = ({size}) => {
  const frame = useCurrentFrame();
  return (
    <svg width={size} height={size} viewBox="0 0 400 400">
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${150 + i * 50} 120 q -16 -26 0 -52 q 16 -26 0 -52`}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
          transform={`translate(${Math.sin(frame / 6 + i) * 6} ${-(frame % 30) * 0.6})`}
          opacity={0.5 + 0.5 * Math.sin(frame / 8 + i * 2)}
        />
      ))}
      <ellipse cx="200" cy="262" rx="190" ry="120" fill="#0d0d0d" opacity={0.5} />
      <ellipse cx="200" cy="245" rx="185" ry="118" fill="#F7F7F2" />
      <ellipse cx="200" cy="245" rx="135" ry="84" fill="#ECECE4" />
      <path d="M118 238 Q140 186 222 192 Q292 198 290 238 Q282 282 202 284 Q130 286 118 238 Z" fill="#F28C5B" />
      {[150, 185, 220, 255].map((xx) => (
        <path key={xx} d={`M${xx} 200 Q${xx - 14} 240 ${xx - 4} 280`} stroke="#F7B38E" strokeWidth={6} fill="none" />
      ))}
      <circle cx="270" cy="200" r="16" fill="#4CAF50" />
      <circle cx="290" cy="216" r="12" fill="#66BB6A" />
      <circle cx="128" cy="276" r="12" fill="#FFE600" opacity={0.85} />
    </svg>
  );
};

/* ------------------------------------------------------------------ PORTEFEUILLE */
export const Wallet: React.FC<{close: number; note: React.ReactNode}> = ({close, note}) => (
  <div style={{position: 'relative', width: 400, height: 280}}>
    <div style={{position: 'absolute', left: 40, top: -50 + close * 120, width: 320, height: 150, transition: 'none', zIndex: 0}}>{note}</div>
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 90,
        width: 400,
        height: 190,
        borderRadius: 30,
        background: 'linear-gradient(160deg, #2B231E, #17120F)',
        border: `3px dashed ${C.green}`,
        outline: '10px solid #1F1915',
        boxShadow: '0 40px 80px rgba(0,0,0,0.7)',
        zIndex: 1,
      }}
    />
    {/* rabat qui se ferme */}
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 90,
        width: 400,
        height: 110,
        transformOrigin: '50% 0%',
        transform: `perspective(700px) rotateX(${180 - 180 * close}deg)`,
        borderRadius: '0 0 40px 40px',
        background: 'linear-gradient(180deg, #3A2F28, #241D18)',
        border: `3px dashed ${C.green}`,
        zIndex: 2,
        backfaceVisibility: 'visible',
        opacity: close > 0.02 ? 1 : 0,
      }}
    >
      <div style={{position: 'absolute', left: 175, bottom: 18, width: 50, height: 26, borderRadius: 13, background: C.green}} />
    </div>
  </div>
);

/* ------------------------------------------------------------------ PANIER */
export const Cart: React.FC<{size: number; color?: string}> = ({size, color = C.yellow}) => (
  <svg width={size} height={size * 0.85} viewBox="0 0 200 170">
    <g fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 22 H40 L62 112 H160 L180 48 H50" />
      <path d="M72 80 H168" />
      <path d="M96 48 V112 M128 48 V112" />
      <circle cx="76" cy="146" r="13" />
      <circle cx="148" cy="146" r="13" />
    </g>
  </svg>
);

export const BookIcon: React.FC = () => (
  <svg width={30} height={30} viewBox="0 0 24 24">
    <path d="M4 5 Q8 3 12 6 Q16 3 20 5 V19 Q16 17 12 20 Q8 17 4 19 Z M12 6 V20" fill="none" stroke={C.yellow} strokeWidth={2} strokeLinejoin="round" />
  </svg>
);
