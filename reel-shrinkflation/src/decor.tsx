/* Décor « réduflation » : sac CRUNCHO (marque inventée), balances, pot à fond creux, bouteille,
   badge « NOUVEAU FORMAT », étiquette de tablette (MARCHÉ ZÉBRA, enseigne inventée). */
import React from 'react';
import {interpolate, random, useCurrentFrame} from 'remotion';
import {C} from './data';
import {INTER, MONO, clamp} from './fx';

/* ------------------------------------------------------------------ SAC DE CHIPS */
const BAG_PATH = 'M24 44 Q8 220 24 380 L276 380 Q292 220 276 44 Z';
const crimp = (y: number) => {
  let d = `M20 ${y}`;
  for (let i = 0; i <= 26; i++) d += ` L${20 + i * 10} ${y + (i % 2 ? 10 : 0)}`;
  return d;
};
const chips = (n: number, y0: number, y1: number, seed: string) =>
  Array.from({length: n}).map((_, i) => ({
    x: 50 + random(`${seed}x${i}`) * 200,
    y: y0 + random(`${seed}y${i}`) * (y1 - y0),
    r: random(`${seed}r${i}`) * 180,
    s: 0.7 + random(`${seed}s${i}`) * 0.6,
  }));

export type Detail = 'full' | 'after' | 'none';
export const ChipsBag: React.FC<{
  w: number;
  xray?: number;
  fill?: number; // proportion remplie (vue rayons X)
  detail?: Detail;
  weight?: string;
  dim?: number;
}> = ({w, xray = 0, fill = 0.5, detail = 'after', weight = '185 g', dim = 0}) => {
  const frame = useCurrentFrame();
  const h = w * 1.4;
  const fillTop = 380 - fill * 330;
  return (
    <svg width={w} height={h} viewBox="0 0 300 420" style={{overflow: 'visible', filter: dim > 0 ? `brightness(${1 - 0.6 * dim}) grayscale(${dim})` : undefined}}>
      <defs>
        <linearGradient id="bagG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC93C" />
          <stop offset="0.55" stopColor="#FF7A00" />
          <stop offset="1" stopColor="#E63946" />
        </linearGradient>
        <clipPath id="bagClip">
          <path d={BAG_PATH} />
        </clipPath>
      </defs>
      <ellipse cx="150" cy="404" rx="130" ry="12" fill="rgba(0,0,0,0.5)" />
      {/* vue normale */}
      <g opacity={1 - xray}>
        <path d={BAG_PATH} fill="url(#bagG)" />
        <g clipPath="url(#bagClip)">
          <path d="M-20 300 L320 120 L320 170 L-20 350 Z" fill="rgba(255,255,255,0.16)" />
          <ellipse cx="150" cy="250" rx="95" ry="70" fill="rgba(255,255,255,0.18)" />
          {chips(7, 215, 290, 'nc').map((c, i) => (
            <ellipse key={i} cx={c.x * 0.6 + 60} cy={c.y} rx={26 * c.s} ry={16 * c.s} fill="#F4C542" stroke="#C98A12" strokeWidth={3} transform={`rotate(${c.r} ${c.x * 0.6 + 60} ${c.y})`} />
          ))}
        </g>
        <path d={crimp(28)} stroke="#B3261E" strokeWidth={5} fill="none" />
        <path d={crimp(378)} stroke="#B3261E" strokeWidth={5} fill="none" />
        <text x="150" y="150" textAnchor="middle" fontFamily={INTER} fontWeight={900} fontSize={66} fill="#FFFFFF" stroke="#7A1010" strokeWidth={6} paintOrder="stroke" transform="rotate(-8 150 150)">
          CRUNCHO
        </text>
        <rect x="88" y="172" width="124" height="30" rx="15" fill="#1A1A1A" />
        <text x="150" y="193" textAnchor="middle" fontFamily={INTER} fontWeight={900} fontSize={17} fill={C.yellow}>
          BBQ FUMÉ
        </text>
        {/* poids net : le détail caché */}
        {detail !== 'none' && (
          <g>
            <rect x="196" y="334" width="72" height={detail === 'full' ? 34 : 22} rx="4" fill="rgba(255,255,255,0.85)" />
            {detail === 'full' ? (
              <>
                <text x="232" y="348" textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill="#555">
                  200 g
                </text>
                <line x1="214" y1="344" x2="250" y2="344" stroke={C.red} strokeWidth={2.4} />
                <text x="232" y="363" textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill={C.red}>
                  185 g
                </text>
              </>
            ) : (
              <text x="232" y="350" textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={12} fill="#333">
                {weight}
              </text>
            )}
          </g>
        )}
      </g>
      {/* vue rayons X : moitié air */}
      {xray > 0 && (
        <g opacity={xray}>
          <path d={BAG_PATH} fill="rgba(8,37,69,0.88)" stroke="#7DD3FC" strokeWidth={4} />
          <g clipPath="url(#bagClip)">
            {Array.from({length: 14}).map((_, i) => (
              <line key={i} x1={0} y1={30 + i * 26} x2={300} y2={30 + i * 26} stroke="rgba(125,211,252,0.12)" strokeWidth={2} />
            ))}
            <rect x="0" y={fillTop} width="300" height={400 - fillTop} fill="rgba(125,211,252,0.12)" />
            {chips(26, fillTop + 14, 370, 'xc').map((c, i) => (
              <ellipse key={i} cx={c.x} cy={c.y} rx={24 * c.s} ry={14 * c.s} fill="rgba(224,242,254,0.85)" stroke="#7DD3FC" strokeWidth={2} transform={`rotate(${c.r} ${c.x} ${c.y})`} />
            ))}
            <line x1="10" y1={fillTop} x2="290" y2={fillTop} stroke="#FFFFFF" strokeWidth={3} strokeDasharray="10 8" />
            {Array.from({length: 9}).map((_, i) => (
              <circle key={i} cx={50 + random(`b${i}`) * 200} cy={fillTop - 20 - ((frame * (1 + i * 0.2) + i * 37) % Math.max(40, fillTop - 60))} r={4 + random(`br${i}`) * 6} fill="none" stroke="rgba(224,242,254,0.5)" strokeWidth={2} />
            ))}
            <text x="150" y={(fillTop + 50) / 2 + 20} textAnchor="middle" fontFamily={MONO} fontWeight={800} fontSize={48} fill="#E0F2FE" letterSpacing={8}>
              AIR
            </text>
          </g>
          <path d={crimp(28)} stroke="#7DD3FC" strokeWidth={4} fill="none" />
          <path d={crimp(378)} stroke="#7DD3FC" strokeWidth={4} fill="none" />
        </g>
      )}
    </svg>
  );
};

/** étiquette de prix suspendue */
export const PriceTag: React.FC<{text?: string; swing?: number; size?: number}> = ({text = '3,99 $', swing = 0, size = 54}) => (
  <div style={{transform: `rotate(${10 + swing}deg)`, transformOrigin: '50% -30px', position: 'relative'}}>
    <div style={{position: 'absolute', left: '50%', top: -34, width: 3, height: 36, background: 'rgba(255,255,255,0.6)'}} />
    <div style={{padding: '10px 22px 12px', borderRadius: 14, background: C.yellow, boxShadow: '0 16px 40px rgba(0,0,0,0.5)', fontFamily: MONO, fontWeight: 800, fontSize: size, color: '#0A0A0A', whiteSpace: 'nowrap', position: 'relative'}}>
      <div style={{position: 'absolute', left: '50%', top: 6, width: 10, height: 10, borderRadius: 5, background: '#0A0A0A', transform: 'translateX(-50%)'}} />
      <div style={{marginTop: 8}}>{text}</div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ BALANCE À CADRAN */
export const DialScale: React.FC<{grams: number; color: string; w?: number}> = ({grams, color, w = 260}) => {
  const ang = -115 + (Math.max(0, grams) / 250) * 230;
  return (
    <svg width={w} height={w * 0.86} viewBox="0 0 260 224">
      <ellipse cx="130" cy="26" rx="110" ry="16" fill="#D4D4D8" />
      <rect x="120" y="30" width="20" height="30" fill="#A1A1AA" />
      <rect x="20" y="56" width="220" height="160" rx="34" fill="#27272A" stroke="#52525B" strokeWidth={4} />
      <circle cx="130" cy="140" r="66" fill="#F4F4F5" />
      {Array.from({length: 11}).map((_, i) => {
        const a = ((-115 + i * 23) * Math.PI) / 180;
        return <line key={i} x1={130 + Math.sin(a) * 56} y1={140 - Math.cos(a) * 56} x2={130 + Math.sin(a) * 64} y2={140 - Math.cos(a) * 64} stroke="#3F3F46" strokeWidth={i % 2 ? 2 : 4} />;
      })}
      <line x1="130" y1="140" x2={130 + Math.sin((ang * Math.PI) / 180) * 54} y2={140 - Math.cos((ang * Math.PI) / 180) * 54} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <circle cx="130" cy="140" r="8" fill="#18181B" />
    </svg>
  );
};

/* ------------------------------------------------------------------ POT À FOND CREUX (vue en coupe) */
export const Jar: React.FC<{cut: number}> = ({cut}) => (
  <svg width={340} height={520} viewBox="0 0 340 520">
    <rect x="70" y="20" width="200" height="56" rx="12" fill="#B91C1C" />
    <rect x="40" y="76" width="260" height="420" rx="40" fill="rgba(255,255,255,0.10)" stroke="#E5E5E5" strokeWidth={6} />
    {/* contenu */}
    <path d={`M48 120 H292 V${430 - 0} Q292 488 250 488 H90 Q48 488 48 430 Z`} fill="#F59E0B" opacity={1 - cut * 0.15} />
    {/* fond creux révélé par la coupe */}
    <path d="M48 488 Q170 300 292 488 Z" fill="#0A0A0A" opacity={cut} />
    <path d="M48 488 Q170 300 292 488" fill="none" stroke={C.red} strokeWidth={6} strokeDasharray="12 8" opacity={cut} />
    {Array.from({length: 6}).map((_, i) => (
      <line key={i} x1={110 + i * 24} y1={480} x2={130 + i * 24} y2={430} stroke={C.red} strokeWidth={3} opacity={cut * 0.6} />
    ))}
    {/* face avant qui s'efface (coupe) */}
    <rect x="40" y="76" width="260" height="420" rx="40" fill="#F59E0B" opacity={(1 - cut) * 0.9} />
    <rect x="80" y="230" width="180" height="110" rx="14" fill="#FFFFFF" opacity={1 - cut} />
    <text x="170" y="296" textAnchor="middle" fontFamily={INTER} fontWeight={900} fontSize={34} fill="#B45309" opacity={1 - cut}>
      MIELLO
    </text>
  </svg>
);

/* ------------------------------------------------------------------ BOUTEILLE QUI S'AMINCIT */
export const Bottle: React.FC<{slim: number; ghost?: boolean}> = ({slim, ghost}) => {
  const k = 1 - 0.24 * slim;
  const body = (kk: number, fill: string, stroke: string, dash?: string) => {
    const half = 90 * kk;
    const cx = 120;
    return (
      <path
        d={`M${cx - 26} 20 H${cx + 26} V90 Q${cx + half} 130 ${cx + half} 190 V470 Q${cx + half} 500 ${cx + half - 30} 500 H${cx - half + 30} Q${cx - half} 500 ${cx - half} 470 V190 Q${cx - half} 130 ${cx - 26} 90 Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={5}
        strokeDasharray={dash}
      />
    );
  };
  return (
    <svg width={240} height={520} viewBox="0 0 240 520">
      {ghost && body(1, 'none', 'rgba(255,255,255,0.35)', '12 10')}
      {body(k, 'rgba(56,189,248,0.35)', '#7DD3FC')}
      <rect x={120 - 70 * k} y="250" width={140 * k} height="120" rx="10" fill="#0EA5E9" />
      <text x="120" y="318" textAnchor="middle" fontFamily={INTER} fontWeight={900} fontSize={30 * k + 4} fill="#FFFFFF">
        FRESKA
      </text>
      <rect x="94" y="0" width="52" height="26" rx="6" fill="#0369A1" />
    </svg>
  );
};

/* ------------------------------------------------------------------ BADGE « NOUVEAU FORMAT ! » qui se retourne */
const star = (n: number, r1: number, r2: number) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (i / (n * 2)) * Math.PI * 2;
    d += `${i ? 'L' : 'M'}${200 + Math.cos(a) * r} ${200 + Math.sin(a) * r} `;
  }
  return d + 'Z';
};
export const FormatBadge: React.FC<{flip: number}> = ({flip}) => {
  const back = flip > 0.5;
  const rot = flip * 180;
  return (
    <div style={{width: 400, height: 400, transform: `perspective(1200px) rotateY(${rot}deg)`, position: 'relative'}}>
      <div style={{position: 'absolute', inset: 0, transform: back ? 'rotateY(180deg)' : undefined}}>
        <svg width={400} height={400} viewBox="0 0 400 400">
          <path d={star(16, 195, 160)} fill={back ? C.red : C.yellow} stroke="#0A0A0A" strokeWidth={6} />
        </svg>
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: INTER, fontWeight: 900, color: back ? '#FFFFFF' : '#0A0A0A', lineHeight: 1}}>
          {back ? (
            <>
              <span style={{fontSize: 120, letterSpacing: -3}}>-10 %</span>
              <span style={{fontSize: 34, marginTop: 8}}>DE PRODUIT</span>
            </>
          ) : (
            <>
              <span style={{fontSize: 64}}>NOUVEAU</span>
              <span style={{fontSize: 64}}>FORMAT !</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ ÉTIQUETTE DE TABLETTE */
export const ShelfLabel: React.FC<{netGlow: number; unitGlow: number}> = ({netGlow, unitGlow}) => (
  <div style={{width: 860, height: 330, borderRadius: 18, background: '#FAFAFA', boxShadow: '0 40px 90px rgba(0,0,0,0.6)', overflow: 'hidden', position: 'relative'}}>
    <div style={{height: 52, background: '#14532D', display: 'flex', alignItems: 'center', padding: '0 26px', gap: 12}}>
      <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 26, color: '#FFFFFF', letterSpacing: 3}}>MARCHÉ</span>
      <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 26, color: C.yellow, letterSpacing: 3}}>ZÉBRA</span>
    </div>
    <div style={{position: 'absolute', left: 30, top: 78, fontFamily: INTER, fontWeight: 900, fontSize: 32, color: '#111'}}>CRUNCHO BBQ FUMÉ</div>
    <div
      style={{
        position: 'absolute',
        left: 24,
        top: 136,
        padding: '4px 10px',
        borderRadius: 10,
        border: `4px solid ${netGlow > 0 ? `rgba(34,197,94,${netGlow})` : 'transparent'}`,
        background: netGlow > 0 ? `rgba(34,197,94,${0.15 * netGlow})` : 'transparent',
        fontFamily: INTER,
        fontWeight: 600,
        fontSize: 32,
        color: '#333',
      }}
    >
      Poids net : <b>185 g</b>
    </div>
    <div style={{position: 'absolute', right: 30, top: 76, fontFamily: MONO, fontWeight: 800, fontSize: 96, color: '#111', lineHeight: 1}}>3,99 $</div>
    <div
      style={{
        position: 'absolute',
        left: 24,
        right: 24,
        bottom: 22,
        height: 78,
        borderRadius: 14,
        background: unitGlow > 0 ? `rgba(255,230,0,${0.25 + 0.75 * unitGlow})` : '#EFEFEF',
        boxShadow: unitGlow > 0 ? `0 0 ${50 * unitGlow}px rgba(255,230,0,0.9)` : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        fontFamily: MONO,
        fontWeight: 800,
        fontSize: 34,
        color: '#111',
      }}
    >
      <span>PRIX / 100 g</span>
      <span>2,16 $</span>
    </div>
  </div>
);

/* ------------------------------------------------------------------ ŒIL qui scanne */
export const Eye: React.FC<{size?: number; color?: string}> = ({size = 120, color = C.yellow}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M2 12 Q12 3 22 12 Q12 21 2 12 Z" fill="rgba(10,10,10,0.8)" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    <circle cx="12" cy="12" r="3.8" fill={color} />
    <circle cx="13.2" cy="10.8" r="1.1" fill="#FFFFFF" />
  </svg>
);

export const CheckDot: React.FC<{p: number; size?: number; ok?: boolean}> = ({p, size = 70, ok = true}) => (
  <div style={{width: size, height: size, borderRadius: size / 2, background: ok ? C.green : C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${Math.max(0, p)})`, boxShadow: `0 0 30px ${ok ? 'rgba(34,197,94,0.6)' : 'rgba(255,59,59,0.6)'}`}}>
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24">
      {ok ? (
        <path d="M4.5 12.5 L10 18 L19.5 6.5" fill="none" stroke="#0A0A0A" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="#FFFFFF" strokeWidth={3.6} strokeLinecap="round" />
      )}
    </svg>
  </div>
);

export const tremble = (frame: number, at: number, amp = 10) => {
  const t = frame - at;
  return t < 0 ? 0 : Math.sin(t * 1.9) * amp * Math.exp(-t / 9);
};
export {clamp, interpolate};
