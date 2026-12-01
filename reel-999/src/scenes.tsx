import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, Easing} from 'remotion';
import {C, PRICE_Y, ROLL, ef, f, scene} from './data';
import {
  INTER,
  MONO,
  Glitch,
  Shatter,
  Particles,
  Flash,
  Odometer,
  Cursor,
  Ripple,
  cardStyle,
  clamp,
  ease,
  easeIn,
  useSpring,
} from './fx';

const HERO = 210; // taille du prix héros (JetBrains Mono : chasse = 0,6 em)
const CH = HERO * 0.6;

/* Prix héros centré (hook + CTA), rendu identique => boucle sans couture */
const HeroText: React.FC<{text: string; color: string; glow?: boolean}> = ({text, color, glow}) => (
  <div
    style={{
      fontFamily: MONO,
      fontWeight: 800,
      fontSize: HERO,
      lineHeight: 1,
      color,
      whiteSpace: 'pre',
      textShadow: glow ? `0 0 60px rgba(255,230,0,0.45), 0 0 140px rgba(255,230,0,0.25)` : '0 0 50px rgba(255,255,255,0.12)',
    }}
  >
    {text}
  </div>
);

const centerAt = (y: number): React.CSSProperties => ({
  position: 'absolute',
  left: 0,
  width: 1080,
  top: y,
  display: 'flex',
  justifyContent: 'center',
  transform: 'translateY(-50%)',
});

/* ================================================================== 1. HOOK */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const sh = ef('hook', 'shatter');
  const p10 = ef('hook', 'pas10');
  // glitch : fort sur la 1re frame (raccord avec la fin du CTA), puis micro-glitchs, montée avant l'éclatement
  const spike = random(`hk${Math.floor(frame / 2)}`) > 0.8 ? 0.3 : 0;
  const gi = Math.max(interpolate(frame, [0, 7], [0.8, 0], clamp), spike, interpolate(frame, [sh - 7, sh], [0, 0.7], clamp));
  const zoom = 1 + 0.06 * interpolate(frame, [0, sh], [0, 1], {...clamp, easing: easeIn});
  const nine = useSpring(sh + 1, {damping: 9, stiffness: 190, mass: 0.8});
  const restOut = interpolate(frame, [sh, sh + 5], [1, 0], clamp);
  const ninGlitch = interpolate(frame, [sh + 1, sh + 7], [0.6, 0], clamp);
  const p10s = useSpring(p10, {damping: 12, stiffness: 240});
  const strike = interpolate(frame, [p10 + 4, p10 + 11], [0, 1], {...clamp, easing: ease});
  const breathe = 1 + 0.012 * Math.sin((frame - sh) / 9);

  return (
    <AbsoluteFill>
      {/* 10,00 $ */}
      {frame < sh + 30 && (
        <div style={{...centerAt(PRICE_Y), transform: `translateY(-50%) scale(${zoom})`}}>
          {frame < sh ? (
            <Glitch intensity={gi} seed="hk" render={(c) => <HeroText text="10,00 $" color={c ?? C.white} />} />
          ) : (
            <div style={{display: 'flex'}}>
              <Shatter at={sh} w={CH * 2} h={HERO} seed="ten" power={1.25}>
                <HeroText text="10" color={C.white} />
              </Shatter>
              <div style={{opacity: restOut}}>
                <Glitch intensity={1} seed="rest" render={(c) => <HeroText text=",00 $" color={c ?? C.white} />} />
              </div>
            </div>
          )}
        </div>
      )}
      {/* 9,99 $ */}
      {frame >= sh + 1 && (
        <div style={{...centerAt(PRICE_Y), transform: `translateY(-50%) scale(${(0.25 + 0.75 * nine) * breathe})`, opacity: Math.min(1, nine * 2)}}>
          <Glitch intensity={ninGlitch} seed="nine" render={(c) => <HeroText text="9,99 $" color={c ?? C.yellow} glow={!c} />} />
        </div>
      )}
      {/* ≠ 10,00 $ */}
      {frame >= p10 && (
        <div style={{...centerAt(PRICE_Y + 215), opacity: p10s, transform: `translateY(-50%) scale(${0.6 + 0.4 * p10s})`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: MONO, fontWeight: 800, fontSize: 84, color: C.red}}>
            <span>≠</span>
            <span style={{position: 'relative'}}>
              10,00 $
              <span
                style={{
                  position: 'absolute',
                  left: -8,
                  top: '52%',
                  height: 9,
                  width: `calc(${strike * 100}% + 16px)`,
                  background: C.red,
                  borderRadius: 5,
                  boxShadow: `0 0 18px ${C.red}`,
                }}
              />
            </span>
          </div>
        </div>
      )}
      <Particles at={sh} x={540 - CH * 2.5} y={PRICE_Y} seed="hkp" n={56} speed={1.2} />
      <Flash at={sh} color={C.yellow} peak={0.4} len={8} />
    </AbsoluteFill>
  );
};

/* ================================================================== 2. LE PIÈGE */
const Earbuds: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size * 0.85} viewBox="0 0 260 220">
    <defs>
      <linearGradient id="case" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FAFAFA" />
        <stop offset="1" stopColor="#CFCFCF" />
      </linearGradient>
      <linearGradient id="bud" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#D6D6D6" />
      </linearGradient>
    </defs>
    <ellipse cx="130" cy="206" rx="96" ry="9" fill="rgba(0,0,0,0.55)" />
    <rect x="38" y="96" width="184" height="106" rx="48" fill="url(#case)" />
    <path d="M44 128 H216" stroke="#A9A9A9" strokeWidth="3" />
    <circle cx="130" cy="168" r="5" fill={C.green} />
    {/* écouteur gauche */}
    <g transform="rotate(-16 92 70)">
      <rect x="82" y="64" width="22" height="78" rx="11" fill="url(#bud)" />
      <circle cx="92" cy="58" r="30" fill="url(#bud)" />
      <circle cx="88" cy="56" r="12" fill="#2A2A2A" />
    </g>
    {/* écouteur droit */}
    <g transform="rotate(16 168 70)">
      <rect x="156" y="64" width="22" height="78" rx="11" fill="url(#bud)" />
      <circle cx="168" cy="58" r="30" fill="url(#bud)" />
      <circle cx="172" cy="56" r="12" fill="#2A2A2A" />
    </g>
  </svg>
);

const CARD_W = 400;
const CARD_H = 610;
const CARD_TOP = 405;
const L_X = 100;
const R_X = 580;
const PRICE_CY = CARD_TOP + CARD_H - 92;

const ProductCard: React.FC<{x: number; price: string; lit: number; hot: boolean; selected: number}> = ({x, price, lit, hot, selected}) => {
  const priceColor = hot ? C.yellow : C.white;
  return (
    <div
      style={{
        ...cardStyle,
        left: x,
        top: CARD_TOP,
        width: CARD_W,
        height: CARD_H,
        border: selected > 0 ? `3px solid rgba(255,230,0,${selected})` : cardStyle.border,
        boxShadow: `${cardStyle.boxShadow}${selected > 0 ? `, 0 0 70px rgba(255,230,0,${0.35 * selected})` : ''}`,
      }}
    >
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.07), transparent 60%)'}} />
      <div style={{position: 'absolute', top: 34, left: 36, right: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 40, letterSpacing: 8, color: C.white}}>SONIQ</span>
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 20, letterSpacing: 2, color: C.gray}}>PULSE</span>
      </div>
      <div style={{position: 'absolute', top: 88, left: 36, fontFamily: INTER, fontWeight: 600, fontSize: 21, color: 'rgba(255,255,255,0.45)'}}>
        Écouteurs sans fil
      </div>
      <div style={{position: 'absolute', top: 150, left: 0, width: CARD_W, display: 'flex', justifyContent: 'center'}}>
        <Earbuds size={290} />
      </div>
      <div style={{position: 'absolute', top: CARD_H - 170, left: 36, right: 36, height: 1.5, background: 'rgba(255,255,255,0.08)'}} />
      <div
        style={{
          position: 'absolute',
          top: CARD_H - 140,
          left: 0,
          width: CARD_W,
          display: 'flex',
          justifyContent: 'center',
          fontFamily: MONO,
          fontWeight: 800,
          fontSize: 74,
          color: priceColor,
          opacity: 0.35 + 0.65 * lit,
          transform: `scale(${1 + 0.12 * Math.sin(Math.PI * Math.min(1, lit))})`,
          textShadow: hot && lit > 0 ? '0 0 34px rgba(255,230,0,0.5)' : undefined,
        }}
      >
        {price}
      </div>
    </div>
  );
};

type Key = {t: number; x: number; y: number};
const pathAt = (keys: Key[], frame: number) => {
  if (frame <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (frame <= b.t) {
      const p = interpolate(frame, [a.t, b.t], [0, 1], {...clamp, easing: Easing.bezier(0.45, 0, 0.2, 1)});
      return {t: frame, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p};
    }
  }
  return keys[keys.length - 1];
};

export const Piege: React.FC = () => {
  const frame = useCurrentFrame();
  const cards = ef('piege', 'cards');
  const pl = ef('piege', 'priceL');
  const pr = ef('piege', 'priceR');
  const ci = ef('piege', 'cursorIn');
  const ck = ef('piege', 'click');
  const st = ef('piege', 'stamp');
  const inL = useSpring(cards, {damping: 15, stiffness: 150});
  const inR = useSpring(cards + 3, {damping: 15, stiffness: 150});
  const label = useSpring(ef('piege', 'label'), {damping: 14, stiffness: 200});
  const litL = interpolate(frame, [pl, pl + 6], [0, 1], clamp);
  const litR = interpolate(frame, [pr, pr + 6], [0, 1], clamp);
  const sel = interpolate(frame, [ck, ck + 4], [0, 1], clamp);
  const lx = L_X + CARD_W / 2;
  const rx = R_X + CARD_W / 2;
  const keys: Key[] = [
    {t: ci, x: 960, y: 1480},
    {t: ci + 13, x: lx + 20, y: PRICE_CY + 10},
    {t: ci + 22, x: lx + 34, y: PRICE_CY + 4},
    {t: ci + 36, x: rx + 10, y: PRICE_CY + 14},
    {t: ci + 42, x: rx - 70, y: PRICE_CY + 22},
    {t: ck - 2, x: rx + 6, y: PRICE_CY + 6},
  ];
  const cur = pathAt(keys, frame);
  const press = interpolate(frame, [ck - 1, ck + 1, ck + 5], [0, 1, 0], clamp);
  const curOp = interpolate(frame, [ci, ci + 4, st + 6, st + 12], [0, 1, 1, 0], clamp);
  // tampon : part de très grand et s'écrase exactement sur la frame "stamp"
  const sIn = interpolate(frame, [st - 4, st], [0, 1], {...clamp, easing: easeIn});
  const settle = useSpring(st, {damping: 8, stiffness: 300});
  const sScale = frame < st ? 3 - 2.06 * sIn : 0.94 + 0.06 * settle;
  const dim = interpolate(frame, [st, st + 6], [0, 0.45], clamp);

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          top: 318,
          left: 0,
          width: 1080,
          display: 'flex',
          justifyContent: 'center',
          opacity: label,
          transform: `translateY(${(1 - label) * 20}px)`,
        }}
      >
        <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 30, letterSpacing: 6, color: 'rgba(255,255,255,0.5)'}}>
          // RAYON AUDIO · 2 CHOIX
        </span>
      </div>
      <div style={{transform: `translateX(${(1 - inL) * -700}px) rotate(${(1 - inL) * -8}deg)`}}>
        <ProductCard x={L_X} price="20,00 $" lit={litL} hot={false} selected={0} />
      </div>
      <div style={{transform: `translateX(${(1 - inR) * 700}px) rotate(${(1 - inR) * 8}deg)`}}>
        <ProductCard x={R_X} price="19,99 $" lit={litR} hot selected={sel} />
      </div>
      {/* étagère */}
      <div
        style={{
          position: 'absolute',
          top: CARD_TOP + CARD_H + 28,
          left: 80,
          width: 920,
          height: 3,
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)',
          opacity: inL,
        }}
      />
      <AbsoluteFill style={{background: '#000', opacity: dim}} />
      <Ripple at={ck} x={cur.x} y={cur.y} />
      {frame >= ci && <Cursor x={cur.x} y={cur.y} press={press} opacity={curOp} />}
      {frame >= st - 4 && (
        <div style={{...centerAt(CARD_TOP + CARD_H / 2 - 10), transform: `translateY(-50%) rotate(-12deg) scale(${sScale})`, opacity: sIn}}>
          <div
            style={{
              padding: '6px 46px 14px',
              border: `13px solid ${C.red}`,
              borderRadius: 28,
              boxShadow: `0 0 0 7px rgba(10,10,10,0.9), 0 0 0 14px ${C.red}, 0 30px 120px rgba(255,59,59,0.45)`,
              fontFamily: INTER,
              fontWeight: 900,
              fontSize: 176,
              letterSpacing: 8,
              color: C.red,
              background: 'rgba(10,10,10,0.55)',
              filter: 'url(#rough)',
            }}
          >
            PIÉGÉ
          </div>
        </div>
      )}
      <Particles at={st} x={540} y={CARD_TOP + CARD_H / 2} seed="stp" n={40} colors={[C.red, '#FFFFFF', '#7a1f1f']} speed={1.1} />
      <Flash at={st} color={C.red} peak={0.32} len={10} />
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="rough">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={4} />
          <feDisplacementMap in="SourceGraphic" scale={10} />
        </filter>
      </svg>
    </AbsoluteFill>
  );
};

/* ================================================================== 3. POURQUOI */
const P3_SIZE = 210;
const P3_CH = P3_SIZE * 0.6;
const P3_Y = 640;
const P3_TEXT = '19,99 $';
const P3_X0 = (1080 - P3_CH * P3_TEXT.length) / 2;
const BIN_Y = 900;
const BIN_W = 320;
const BIN_H = 190;
const BIN_L = 300;
const BIN_R = 780;

const Bin: React.FC<{cx: number; label: string; state: 'none' | 'bad' | 'good'; p: number}> = ({cx, label, state, p}) => {
  const col = state === 'bad' ? C.red : state === 'good' ? C.green : 'rgba(255,255,255,0.82)';
  return (
    <div style={{position: 'absolute', left: cx - BIN_W / 2, top: BIN_Y + (1 - p) * 360, opacity: p, width: BIN_W}}>
      <div
        style={{
          height: BIN_H,
          border: `8px solid ${col}`,
          borderTop: 'none',
          borderRadius: '0 0 36px 36px',
          background: state === 'none' ? 'rgba(255,255,255,0.03)' : `${col}14`,
          boxShadow: state === 'none' ? undefined : `0 0 60px ${col}55`,
        }}
      />
      <div style={{marginTop: 18, textAlign: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 62, color: col}}>{label}</div>
    </div>
  );
};

export const Pourquoi: React.FC = () => {
  const frame = useCurrentFrame();
  const s0 = ef('pourquoi', 'scan');
  const s1 = ef('pourquoi', 'scanEnd');
  const one = ef('pourquoi', 'one');
  const bl = ef('pourquoi', 'blur');
  const cent = ef('pourquoi', 'cent');
  const bx = ef('pourquoi', 'boxes');
  const dr = ef('pourquoi', 'drop');
  const ld = ef('pourquoi', 'land');
  const cx = ef('pourquoi', 'cross');

  const lineX = interpolate(frame, [s0, s1], [P3_X0 - 40, P3_X0 + P3_CH * 7 + 40], {...clamp, easing: Easing.inOut(Easing.quad)});
  const lineOp = interpolate(frame, [s0 - 2, s0 + 2, s1 - 2, s1 + 6], [0, 1, 1, 0], clamp);
  const oneP = useSpring(one, {damping: 10, stiffness: 200});
  const blurP = interpolate(frame, [bl, bl + 10], [0, 1], {...clamp, easing: ease});
  const tag = useSpring(one + 4, {damping: 13, stiffness: 220});
  const centP = useSpring(cent, {damping: 12, stiffness: 240});
  const binsP = useSpring(bx, {damping: 14, stiffness: 140});
  const binsP2 = useSpring(bx + 3, {damping: 14, stiffness: 140});
  const fadeLabels = interpolate(frame, [dr - 4, dr + 2], [1, 0], clamp);
  // chute : on rapetisse et on se place au-dessus de la boîte "10 $", puis on tombe avec rebond
  const move = interpolate(frame, [dr, dr + 8], [0, 1], {...clamp, easing: ease});
  const fall = useSpring(dr + 6, {damping: 7, stiffness: 170, mass: 0.8});
  const sc = 1 - 0.68 * move;
  const gx = 540 + (BIN_L - 540) * move;
  const gyAbove = P3_Y + (BIN_Y - 120 - P3_Y) * move;
  const gy = frame < dr + 6 ? gyAbove : BIN_Y - 120 + (BIN_Y + BIN_H - 70 - (BIN_Y - 120)) * fall;
  const crossP = useSpring(cx, {damping: 10, stiffness: 260});

  return (
    <AbsoluteFill>
      {/* prix décomposé caractère par caractère */}
      <div style={{position: 'absolute', left: gx, top: gy, transform: `translate(-50%, -50%) scale(${sc})`}}>
        <div style={{display: 'flex', fontFamily: MONO, fontWeight: 800, fontSize: P3_SIZE, lineHeight: 1}}>
          {P3_TEXT.split('').map((ch, i) => {
            const cxp = P3_X0 + P3_CH * (i + 0.5);
            const near = Math.max(0, 1 - Math.abs(lineX - cxp) / 90) * lineOp;
            const isOne = i === 0;
            const isNine = i === 1;
            let blur = 0;
            let op = 1;
            if (!isOne) {
              if (isNine) {
                blur = 3 * blurP;
                op = 1 - 0.45 * blurP;
              } else if (i <= 4) {
                blur = 15 * blurP;
                op = 1 - 0.82 * blurP;
              } else {
                blur = 2 * blurP;
                op = 1 - 0.55 * blurP;
              }
            }
            const color = isOne && frame >= one ? C.yellow : C.white;
            return (
              <span
                key={i}
                style={{
                  width: P3_CH,
                  textAlign: 'center',
                  whiteSpace: 'pre',
                  display: 'inline-block',
                  color,
                  opacity: op,
                  filter: `${blur > 0.2 ? `blur(${blur}px) ` : ''}brightness(${1 + near * 0.9})`,
                  transform: isOne ? `scale(${1 + 0.42 * oneP}) translateY(${-6 * oneP}px)` : undefined,
                  transformOrigin: '50% 80%',
                  textShadow:
                    isOne && frame >= one
                      ? '0 0 50px rgba(255,230,0,0.6), 0 0 120px rgba(255,230,0,0.3)'
                      : near > 0.1
                        ? `0 0 ${40 * near}px rgba(255,255,255,0.7)`
                        : undefined,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </div>
      {/* ligne de scan */}
      {lineOp > 0 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: lineX - 190,
              top: P3_Y - 170,
              width: 190,
              height: 340,
              background: 'linear-gradient(90deg, rgba(255,230,0,0) 0%, rgba(255,230,0,0.16) 100%)',
              opacity: lineOp,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: lineX - 3,
              top: P3_Y - 185,
              width: 6,
              height: 370,
              borderRadius: 3,
              background: 'linear-gradient(180deg, rgba(255,255,255,0), #FFFBD0 20%, #FFFFFF 50%, #FFFBD0 80%, rgba(255,255,255,0))',
              boxShadow: `0 0 24px ${C.yellow}, 0 0 60px ${C.yellow}`,
              opacity: lineOp,
            }}
          />
        </>
      )}
      {/* étiquette "1er chiffre lu" */}
      {frame >= one + 4 && (
        <div
          style={{
            position: 'absolute',
            left: P3_X0 + P3_CH / 2,
            top: P3_Y - 205,
            transform: `translateX(-30%) scale(${tag})`,
            opacity: tag * fadeLabels,
            padding: '10px 20px',
            borderRadius: 14,
            background: C.yellow,
            color: '#0A0A0A',
            fontFamily: MONO,
            fontWeight: 800,
            fontSize: 28,
            letterSpacing: 2,
            whiteSpace: 'nowrap',
          }}
        >
          LU EN PREMIER
        </div>
      )}
      {/* écart de 1 ¢ */}
      {frame >= cent && (
        <div
          style={{
            position: 'absolute',
            left: P3_X0 + P3_CH * 3.5,
            top: P3_Y + 150,
            transform: `translateX(-50%) scale(${centP})`,
            opacity: centP * fadeLabels,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{width: 4, height: 34, background: C.red, borderRadius: 2}} />
          <div
            style={{
              padding: '10px 22px',
              borderRadius: 14,
              border: `3px solid ${C.red}`,
              color: C.red,
              fontFamily: MONO,
              fontWeight: 800,
              fontSize: 34,
              background: 'rgba(255,59,59,0.1)',
              whiteSpace: 'nowrap',
            }}
          >
            ÉCART : 1 ¢
          </div>
        </div>
      )}
      {frame >= bx && (
        <>
          <Bin cx={BIN_L} label="10 $" state={frame >= cx ? 'bad' : 'none'} p={binsP} />
          <Bin cx={BIN_R} label="20 $" state={frame >= cx + 8 ? 'good' : 'none'} p={binsP2} />
        </>
      )}
      {frame >= cx && (
        <div style={{position: 'absolute', left: BIN_L - 150, top: BIN_Y - 40, width: 300, height: 300, transform: `scale(${2 - crossP})`, opacity: Math.min(1, crossP * 1.6)}}>
          {[45, -45].map((r) => (
            <div
              key={r}
              style={{
                position: 'absolute',
                left: 0,
                top: 138,
                width: 300,
                height: 26,
                borderRadius: 13,
                background: C.red,
                transform: `rotate(${r}deg)`,
                boxShadow: `0 0 40px ${C.red}, 0 0 0 6px rgba(10,10,10,0.8)`,
              }}
            />
          ))}
        </div>
      )}
      <Particles at={ld} x={BIN_L} y={BIN_Y + BIN_H - 60} seed="land" n={22} colors={[C.yellow, '#ffffff']} speed={0.55} />
      <Flash at={cx} color={C.red} peak={0.22} len={8} />
    </AbsoluteFill>
  );
};

/* ================================================================== 4. PARTOUT */
const Icon: React.FC<{k: number}> = ({k}) => {
  const s = {fill: 'none', stroke: C.yellow, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  return (
    <svg width={64} height={64} viewBox="0 0 32 32">
      {k === 0 && (
        <g {...s}>
          <rect x="6" y="5" width="13" height="23" rx="2" />
          <rect x="9" y="9" width="7" height="6" rx="1" />
          <path d="M19 12 h3 l3 3 v9 a2 2 0 0 1 -4 0 v-5 h-2" />
          <path d="M4 28 h17" />
        </g>
      )}
      {k === 1 && (
        <g {...s}>
          <rect x="4" y="7" width="24" height="16" rx="3" />
          <path d="M14 11.5 l5 3.5 -5 3.5 z" />
          <path d="M10 27 h12" />
        </g>
      )}
      {k === 2 && (
        <g {...s}>
          <path d="M4 20 v-4 l3 -6 h14 l5 6 h1 a1 1 0 0 1 1 1 v3 z" />
          <circle cx="10" cy="21" r="3" />
          <circle cx="22" cy="21" r="3" />
          <path d="M8 16 h17" />
        </g>
      )}
      {k === 3 && (
        <g {...s}>
          <path d="M4 15 l12 -10 12 10" />
          <path d="M7 13 v14 h18 v-14" />
          <rect x="13" y="19" width="6" height="8" />
        </g>
      )}
    </svg>
  );
};

const PARTOUT = [
  {label: 'ESSENCE', price: '179,9 ¢', suf: '/L'},
  {label: 'ABONNEMENT', price: '14,99 $', suf: '/mois'},
  {label: 'AUTO', price: '29 999 $', suf: ''},
  {label: 'MAISON', price: '499 900 $', suf: ''},
];

const PunchCard: React.FC<{i: number; at: number; next: number | null}> = ({i, at, next}) => {
  const frame = useCurrentFrame();
  const p = useSpring(at, {damping: 12, stiffness: 320, mass: 0.7});
  const blur = interpolate(frame, [at, at + 4], [14, 0], clamp);
  const out = next == null ? 0 : interpolate(frame, [next, next + 6], [0, 1], {...clamp, easing: ease});
  if (frame < at || out >= 1) return null;
  const d = PARTOUT[i];
  const rot = (i % 2 ? 1 : -1) * 2.5 * (1 - p);
  return (
    <div
      style={{
        ...cardStyle,
        left: 130,
        top: 560,
        width: 820,
        height: 520,
        transform: `translateY(${-70 * out}px) scale(${(1.3 - 0.3 * p) * (1 - 0.16 * out)}) rotate(${rot}deg)`,
        filter: blur + out * 10 > 0.3 ? `blur(${blur + out * 10}px)` : undefined,
        opacity: 1 - out,
      }}
    >
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 20% 0%, rgba(255,230,0,0.09), transparent 55%)'}} />
      <div style={{position: 'absolute', top: 52, left: 56, display: 'flex', alignItems: 'center', gap: 24}}>
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 26,
            background: 'rgba(255,230,0,0.08)',
            border: '1.5px solid rgba(255,230,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon k={i} />
        </div>
        <span style={{fontFamily: INTER, fontWeight: 600, fontSize: 40, letterSpacing: 5, color: 'rgba(255,255,255,0.6)'}}>{d.label}</span>
      </div>
      <span style={{position: 'absolute', top: 60, right: 56, fontFamily: MONO, fontWeight: 800, fontSize: 28, color: 'rgba(255,255,255,0.3)'}}>
        0{i + 1}/04
      </span>
      <div style={{position: 'absolute', left: 56, bottom: 70, display: 'flex', alignItems: 'baseline', whiteSpace: 'pre'}}>
        <span
          style={{fontFamily: MONO, fontWeight: 800, fontSize: 124, lineHeight: 1, color: C.yellow, textShadow: '0 0 50px rgba(255,230,0,0.35)'}}
        >
          {d.price}
        </span>
        {d.suf && <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 56, color: 'rgba(255,255,255,0.45)', marginLeft: 6}}>{d.suf}</span>}
      </div>
    </div>
  );
};

export const Partout: React.FC = () => {
  const frame = useCurrentFrame();
  const t0 = ef('partout', 'title');
  const cs = ['c1', 'c2', 'c3', 'c4'].map((k) => ef('partout', k));
  const tp = useSpring(t0, {damping: 11, stiffness: 220});
  const up = interpolate(frame, [cs[0] - 4, cs[0] + 5], [0, 1], {...clamp, easing: ease});
  const tg = interpolate(frame, [t0, t0 + 6], [0.9, 0], clamp);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: 1080,
          top: 760 + (400 - 760) * up,
          display: 'flex',
          justifyContent: 'center',
          transform: `translateY(-50%) scale(${(0.5 + 0.5 * tp) * (1 - 0.55 * up)})`,
          opacity: Math.min(1, tp * 1.5),
        }}
      >
        <Glitch
          intensity={tg}
          seed="pt"
          render={(c) => (
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 190, letterSpacing: -4, color: c ?? C.red, textShadow: c ? undefined : '0 0 80px rgba(255,59,59,0.35)'}}>
              PARTOUT.
            </span>
          )}
        />
      </div>
      {cs.map((at, i) => (
        <PunchCard key={i} i={i} at={at} next={i < 3 ? cs[i + 1] : null} />
      ))}
      {/* progression 4 points */}
      <div style={{position: 'absolute', top: 1140, left: 0, width: 1080, display: 'flex', justifyContent: 'center', gap: 18, opacity: up}}>
        {cs.map((at, i) => (
          <div
            key={i}
            style={{
              width: frame >= at ? 46 : 14,
              height: 14,
              borderRadius: 7,
              background: frame >= at ? C.yellow : 'rgba(255,255,255,0.18)',
            }}
          />
        ))}
      </div>
      {cs.map((at, i) => (
        <Flash key={i} at={at} color="#FFFFFF" peak={0.1} len={5} />
      ))}
    </AbsoluteFill>
  );
};

/* ================================================================== 5. LA PARADE */
const Check: React.FC<{p: number}> = ({p}) => (
  <div
    style={{
      width: 124,
      height: 124,
      borderRadius: 62,
      background: C.green,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transform: `scale(${p}) rotate(${(1 - p) * -40}deg)`,
      boxShadow: `0 0 50px rgba(34,197,94,${0.6 * p})`,
    }}
  >
    <svg width={70} height={70} viewBox="0 0 24 24">
      <path d="M4.5 12.5 L10 18 L19.5 6.5" fill="none" stroke="#0A0A0A" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </div>
);

const RoundRow: React.FC<{y: number; appear: number; land: number; from: string; to: string}> = ({y, appear, land, from, to}) => {
  const frame = useCurrentFrame();
  const a = useSpring(appear, {damping: 14, stiffness: 200});
  const c = useSpring(land, {damping: 9, stiffness: 260});
  const done = frame >= land;
  const rollStart = land - f(ROLL);
  const g = interpolate(frame, [land, land + 5], [0, 1], clamp);
  if (frame < appear) return null;
  return (
    <div
      style={{
        ...cardStyle,
        left: 100,
        top: y,
        width: 860,
        height: 230,
        transform: `translateX(${(1 - a) * 500}px)`,
        opacity: a,
        border: `${done ? 3 : 1.5}px solid ${done ? `rgba(34,197,94,${0.4 + 0.6 * g})` : 'rgba(255,255,255,0.09)'}`,
        boxShadow: `${cardStyle.boxShadow}, 0 0 ${60 * g}px rgba(34,197,94,${0.25 * g})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 30,
          left: 56,
          fontFamily: INTER,
          fontWeight: 600,
          fontSize: 26,
          letterSpacing: 4,
          color: done ? C.green : 'rgba(255,255,255,0.45)',
        }}
      >
        {done ? 'VRAI PRIX' : 'PRIX AFFICHÉ'}
      </div>
      <div style={{position: 'absolute', left: 50, top: 74}}>
        <Odometer from={from} to={to} start={rollStart} dur={f(ROLL)} size={112} color={frame >= land - 2 ? C.green : C.yellow} />
      </div>
      <div style={{position: 'absolute', right: 52, top: 53}}>
        {done ? (
          <Check p={c} />
        ) : (
          <div
            style={{
              width: 124,
              height: 124,
              borderRadius: 62,
              border: '4px dashed rgba(255,255,255,0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: INTER,
              fontWeight: 900,
              fontSize: 56,
              color: 'rgba(255,255,255,0.3)',
            }}
          >
            ?
          </div>
        )}
      </div>
    </div>
  );
};

export const Parade: React.FC = () => {
  const frame = useCurrentFrame();
  const t = ef('parade', 'title');
  const tp = useSpring(t, {damping: 12, stiffness: 200});
  const arrow = Math.sin((frame - t) / 6) * 6;
  return (
    <AbsoluteFill>
      {frame >= t && (
        <div style={{position: 'absolute', top: 300, left: 0, width: 1080, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: tp, transform: `translateY(${(1 - tp) * 40}px)`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 26}}>
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: 30,
                background: 'rgba(34,197,94,0.12)',
                border: `3px solid ${C.green}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width={64} height={64} viewBox="0 0 24 24" style={{transform: `translateY(${-Math.abs(arrow)}px)`}}>
                <path d="M12 20 V5 M5.5 11 L12 4.5 L18.5 11" fill="none" stroke={C.green} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 116, letterSpacing: -3, color: C.green, textShadow: '0 0 70px rgba(34,197,94,0.35)'}}>
              ARRONDIS
            </span>
          </div>
          <span style={{marginTop: 8, fontFamily: INTER, fontWeight: 600, fontSize: 40, letterSpacing: 6, color: 'rgba(255,255,255,0.6)'}}>
            TOUJOURS VERS LE HAUT
          </span>
        </div>
      )}
      <RoundRow y={600} appear={ef('parade', 'p1')} land={ef('parade', 'r1')} from="19,99 $" to="20,00 $" />
      <RoundRow y={880} appear={ef('parade', 'p2')} land={ef('parade', 'r2')} from="29 999 $" to="30 000 $" />
      <Particles at={ef('parade', 'r1')} x={845} y={715} seed="ck1" n={26} colors={[C.green, '#ffffff']} speed={0.6} />
      <Particles at={ef('parade', 'r2')} x={845} y={995} seed="ck2" n={26} colors={[C.green, '#ffffff']} speed={0.6} />
    </AbsoluteFill>
  );
};

/* ================================================================== 6. CTA (boucle) */
export const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const btn = ef('cta', 'btn');
  const tap = ef('cta', 'tap');
  const gl = ef('cta', 'glitch');
  const mo = ef('cta', 'morph');
  const b = useSpring(btn, {damping: 11, stiffness: 220});
  const done = frame >= tap + 1;
  const squish = interpolate(frame, [tap - 1, tap + 1, tap + 6], [1, 0.9, 1], clamp);
  const pulse = done ? 1 : 1 + 0.03 * Math.sin((frame - btn) / 4);
  const btnOut = interpolate(frame, [gl, mo], [1, 0], clamp);
  const gi = Math.max(interpolate(frame, [gl, gl + 10, mo], [0, 0.45, 0.8], clamp), random(`ct${Math.floor(frame / 2)}`) > 0.86 && frame > gl ? 0.6 : 0);
  const morphed = frame >= mo;
  const cur = pathAt(
    [
      {t: btn + 6, x: 980, y: 1500},
      {t: tap - 1, x: 640, y: 1012},
    ],
    frame,
  );
  const curOp = interpolate(frame, [btn + 6, btn + 10, tap + 10, tap + 16], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill>
      <div style={centerAt(PRICE_Y)}>
        <Glitch
          intensity={gi}
          seed="cta"
          render={(c) => (morphed ? <HeroText text="10,00 $" color={c ?? C.white} /> : <HeroText text="9,99 $" color={c ?? C.yellow} glow={!c} />)}
        />
      </div>
      {frame >= btn && (
        <div style={{...centerAt(990), transform: `translateY(-50%) scale(${(0.5 + 0.5 * b) * squish * pulse})`, opacity: Math.min(1, b * 1.5) * btnOut}}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '26px 56px',
              borderRadius: 999,
              background: done ? '#1A1A1A' : C.red,
              border: done ? `3px solid ${C.green}` : '3px solid rgba(255,255,255,0.15)',
              boxShadow: done ? '0 0 50px rgba(34,197,94,0.3)' : '0 20px 70px rgba(255,59,59,0.45)',
              fontFamily: INTER,
              fontWeight: 900,
              fontSize: 58,
              color: done ? C.green : '#FFFFFF',
              letterSpacing: 1,
            }}
          >
            {done ? (
              <>
                <svg width={52} height={52} viewBox="0 0 24 24">
                  <path d="M4.5 12.5 L10 18 L19.5 6.5" fill="none" stroke={C.green} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                ABONNÉ
              </>
            ) : (
              <>
                <span style={{fontSize: 66, marginTop: -6}}>+</span> ABONNE-TOI
              </>
            )}
          </div>
        </div>
      )}
      <Ripple at={tap} x={cur.x} y={cur.y} color={C.green} />
      {frame >= btn + 6 && frame < tap + 16 && <Cursor x={cur.x} y={cur.y} press={interpolate(frame, [tap - 1, tap, tap + 4], [0, 1, 0], clamp)} opacity={curOp} />}
      <Flash at={mo} color="#FFFFFF" peak={0.12} len={4} />
    </AbsoluteFill>
  );
};

export {scene};
