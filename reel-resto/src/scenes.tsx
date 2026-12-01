import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, Easing} from 'remotion';
import {C, CASCADE_STEP, FALL, ef, f, scene} from './data';
import {INTER, MONO, SERIF, Glitch, Shatter, Particles, Flash, Odometer, Cursor, Ripple, cardStyle, clamp, ease, easeIn, useSpring} from './fx';
import {BigQ, BookIcon, Cart, Confetti, ITEMS, Loupe, MENU, MenuHeader, MenuRows, PRICE32, Plate, Waiter, Wallet, paper} from './kit';

const centerAt = (y: number): React.CSSProperties => ({
  position: 'absolute',
  left: 0,
  width: 1080,
  top: y,
  display: 'flex',
  justifyContent: 'center',
  transform: 'translateY(-50%)',
});

/** squash & stretch amorti après un impact (t = frames depuis l'impact) */
const squash = (t: number, k = 1) => {
  if (t < 0) return {sx: 1, sy: 1};
  const s = Math.exp(-t / 5) * Math.cos(t * 0.8) * k;
  return {sx: 1 + 0.07 * s, sy: 1 - 0.09 * s};
};

/* ================================================================== MENU "HÉROS" (hook + fin du CTA = boucle) */
const L0 = {x: PRICE32.x, y: PRICE32.y};
const Q0 = {x: 952, y: 660};

export const HeroMenu: React.FC<{
  menuSx?: number;
  menuSy?: number;
  loupe?: {x: number; y: number; s: number; rot: number} | null;
  q: number;
  priceColor?: string;
}> = ({menuSx = 1, menuSy = 1, loupe = {...L0, s: 1, rot: 0}, q, priceColor}) => (
  <>
    <div
      style={{
        ...paper,
        position: 'absolute',
        left: MENU.x,
        top: MENU.y,
        width: MENU.w,
        height: MENU.h,
        transform: `scale(${menuSx}, ${menuSy})`,
        transformOrigin: '50% 100%',
      }}
    >
      <div style={{position: 'absolute', top: 56, left: 0, right: 0}}>
        <MenuHeader />
      </div>
      <MenuRows priceStyle={(i) => (i === 1 && priceColor ? {color: priceColor} : {})} />
      <div style={{position: 'absolute', bottom: 40, left: 0, right: 0, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontSize: 24, color: C.muted}}>
        ✦ Bon appétit ✦
      </div>
    </div>
    {loupe && <Loupe x={loupe.x} y={loupe.y} s={loupe.s} rot={loupe.rot} textColor={priceColor ?? C.ink} />}
    <BigQ x={Q0.x} y={Q0.y} s={q} />
  </>
);

/* ================================================================== 1. HOOK */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const qOut = ef('hook', 'qOut');
  const slam = ef('hook', 'slam');
  const lin = ef('hook', 'loupeIn');
  const hit = ef('hook', 'loupeHit');
  const qIn = ef('hook', 'qIn');
  const cash = ef('hook', 'cash');
  const qBack = useSpring(qIn, {damping: 8, stiffness: 260, mass: 0.7});
  let q = frame < qOut ? 1 : interpolate(frame, [qOut, qOut + 5], [1, 0], {...clamp, easing: easeIn});
  if (frame >= qIn) q = qBack * 1.2;
  // loupe : repart, puis fonce sur le prix
  let loupe: {x: number; y: number; s: number; rot: number} | null = {...L0, s: 1, rot: 0};
  if (frame >= qOut && frame < lin) {
    const p = interpolate(frame, [qOut, qOut + 8], [0, 1], {...clamp, easing: easeIn});
    loupe = {x: L0.x + 520 * p, y: L0.y + 760 * p, s: 1, rot: 30 * p};
    if (p >= 1) loupe = null;
  } else if (frame >= lin) {
    const p = interpolate(frame, [lin, hit], [0, 1], {...clamp, easing: Easing.bezier(0.2, 0, 0.1, 1)});
    const bob = frame > hit ? Math.sin((frame - hit) / 7) * 5 : 0;
    loupe = {x: -260 + (L0.x + 260) * p, y: 180 + (L0.y - 180) * p + bob, s: 2.2 - 1.2 * p, rot: -25 * (1 - p)};
  }
  const {sx, sy} = squash(frame - slam, 1.2);
  const flick = frame >= cash && Math.floor((frame - cash) / 3) % 2 === 0 && frame < cash + 18;
  return (
    <AbsoluteFill>
      <HeroMenu menuSx={sx} menuSy={sy} loupe={loupe} q={q} priceColor={frame >= cash ? (flick ? C.red : '#B3261E') : undefined} />
      {/* l'argent qui s'envole du prix */}
      {frame >= cash &&
        Array.from({length: 16}).map((_, i) => {
          const t = frame - cash;
          const a = -Math.PI / 2 + (random(`ch${i}`) - 0.5) * 2.2;
          const sp = 16 + random(`cs${i}`) * 18;
          const x = L0.x + Math.cos(a) * sp * t;
          const y = L0.y + Math.sin(a) * sp * t + 0.8 * t * t;
          return (
            <span
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                fontFamily: INTER,
                fontWeight: 900,
                fontSize: 50 + random(`cz${i}`) * 50,
                color: i % 3 ? C.red : C.yellow,
                opacity: interpolate(t, [0, 22, 32], [1, 1, 0], clamp),
                transform: `rotate(${(random(`cr${i}`) - 0.5) * 30 * t}deg)`,
                textShadow: '0 0 20px rgba(255,59,59,0.6)',
              }}
            >
              $
            </span>
          );
        })}
      <Flash at={qIn} color={C.red} peak={0.28} len={8} />
      <Flash at={hit} color="#FFFFFF" peak={0.12} len={4} />
    </AbsoluteFill>
  );
};

/* ================================================================== 2. LE PIÈGE (écran partagé) */
const TOP = {x: 90, y: 400, w: 900, h: 330};
const BOT = {x: 90, y: 790, w: 900, h: 330};
const PRICE_FS = 72;
const PCH = PRICE_FS * 0.6;
const TOP_PRICE_RIGHT = TOP.x + TOP.w - 44;
const TOP_PRICE_LEFT = TOP_PRICE_RIGHT - PCH * 7;
const ROW_CY = 205;

export const Piege: React.FC = () => {
  const frame = useCurrentFrame();
  const dol = ef('piege', 'dollar');
  const zer = ef('piege', 'zeros');
  const chi = ef('piege', 'chiffre');
  const dis = ef('piege', 'discret');
  const wink = ef('piege', 'wink');
  const st = ef('piege', 'stamp');
  const frz = ef('piege', 'freeze');
  const slots = ef('piege', 'slots');
  const pire = ef('piege', 'pire');
  const inT = useSpring(0, {damping: 14, stiffness: 170});
  const inB = useSpring(3, {damping: 14, stiffness: 170});
  const ring = interpolate(frame, [dol, dol + 8], [0, 1], {...clamp, easing: ease});
  const ul = interpolate(frame, [zer, zer + 7], [0, 1], {...clamp, easing: ease});
  const big = useSpring(chi, {damping: 9, stiffness: 220});
  const small = useSpring(dis, {damping: 12, stiffness: 200});
  const pScale = frame < dis ? 1 + 1.3 * big : 2.3 - 1.55 * small;
  const ghostD = interpolate(frame, [dol + 2, dol + 6, zer - 4, zer], [0, 1, 1, 0], clamp);
  const ghostZ = interpolate(frame, [zer, zer + 3], [1, 0], clamp);
  // tampon
  const sIn = interpolate(frame, [st - 4, st], [0, 1], {...clamp, easing: easeIn});
  const settle = useSpring(st, {damping: 8, stiffness: 300});
  const sScale = frame < st ? 3 - 2.06 * sIn : 0.94 + 0.06 * settle;
  // gel (ralenti dramatique)
  const fz = interpolate(frame, [frz, frz + 6], [0, 1], clamp);
  const push = interpolate(frame, [frz, pire], [1, 1.07], {...clamp, easing: Easing.inOut(Easing.quad)});
  const slotP = useSpring(slots, {damping: 9, stiffness: 220});
  const pireT = frame - pire;
  const jitter = pireT >= 0 ? Math.sin(pireT * 2.6) * 14 * Math.exp(-pireT / 8) : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{filter: fz > 0 ? `grayscale(${0.85 * fz}) brightness(${1 - 0.5 * fz})` : undefined, transform: `scale(${push})`}}>
        {/* menu honnête */}
        <div style={{...cardStyle, left: TOP.x, top: TOP.y, width: TOP.w, height: TOP.h, transform: `translateX(${(1 - inT) * -1100}px) skewX(${(1 - inT) * 12}deg)`, filter: inT < 0.9 ? `blur(${(1 - inT) * 20}px)` : undefined}}>
          <div style={{position: 'absolute', top: 30, left: 44, fontFamily: MONO, fontWeight: 800, fontSize: 24, letterSpacing: 4, color: 'rgba(255,255,255,0.5)'}}>
            MENU HONNÊTE
          </div>
          <div style={{position: 'absolute', left: 44, right: 44, top: ROW_CY - 44, display: 'flex', alignItems: 'baseline', gap: 14}}>
            <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 54, color: C.white, whiteSpace: 'nowrap'}}>Saumon grillé</span>
            <span style={{flex: 1, borderBottom: '5px dotted rgba(255,255,255,0.3)', transform: 'translateY(-14px)'}} />
            <span style={{fontFamily: MONO, fontWeight: 800, fontSize: PRICE_FS, color: C.red, textShadow: '0 0 40px rgba(255,59,59,0.5)', whiteSpace: 'pre'}}>32,00 $</span>
          </div>
        </div>
        {/* cercle autour du $ */}
        {ring > 0 && (
          <svg style={{position: 'absolute', left: TOP_PRICE_RIGHT - PCH / 2 - 60, top: TOP.y + ROW_CY - 62, transform: `scale(${0.6 + 0.4 * ring})`}} width={120} height={120}>
            <circle cx={60} cy={60} r={52} fill="none" stroke={C.yellow} strokeWidth={7} strokeDasharray={330} strokeDashoffset={330 * (1 - ring)} strokeLinecap="round" />
          </svg>
        )}
        {/* soulignement ,00 */}
        <div
          style={{
            position: 'absolute',
            left: TOP_PRICE_LEFT + PCH * 2,
            top: TOP.y + ROW_CY + 30,
            width: PCH * 3 * ul,
            height: 9,
            borderRadius: 5,
            background: C.yellow,
            boxShadow: `0 0 18px ${C.yellow}`,
          }}
        />
        {/* menu du restaurant */}
        <div style={{...paper, position: 'absolute', left: BOT.x, top: BOT.y, width: BOT.w, height: BOT.h, transform: `translateX(${(1 - inB) * 1100}px) skewX(${(1 - inB) * -12}deg)`}}>
          <div style={{position: 'absolute', top: 30, left: 44, fontFamily: SERIF, fontWeight: 700, fontSize: 26, letterSpacing: 6, color: C.ink}}>MAISON LUMA</div>
          <div style={{position: 'absolute', left: 44, right: 44, top: ROW_CY - 44, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
            <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 54, color: C.ink}}>Saumon grillé</span>
            <span style={{display: 'flex', alignItems: 'baseline', gap: 10, marginRight: 120}}>
              <span
                style={{
                  fontFamily: SERIF,
                  fontWeight: 700,
                  fontSize: 38,
                  color: frame >= chi && frame < dis + 4 ? C.ink : C.muted,
                  display: 'inline-block',
                  transform: `scale(${pScale})`,
                  transformOrigin: '50% 70%',
                  opacity: frame >= dis ? 0.75 : 1,
                }}
              >
                32
              </span>
              {/* fantômes de ce qui manque */}
              <span style={{position: 'relative', width: 0}}>
                <span style={{position: 'absolute', left: 4, bottom: -6, padding: '0 8px', border: `3px dashed ${C.red}`, borderRadius: 8, fontFamily: MONO, fontWeight: 800, fontSize: 34, color: C.red, opacity: ghostD * (0.55 + 0.45 * Math.sin(frame / 2)), whiteSpace: 'nowrap'}}>
                  $
                </span>
                <span style={{position: 'absolute', left: 4, bottom: -6, padding: '0 8px', border: `3px dashed ${C.red}`, borderRadius: 8, fontFamily: MONO, fontWeight: 800, fontSize: 34, color: C.red, opacity: frame >= zer - 3 ? ghostZ : 0, whiteSpace: 'nowrap'}}>
                  ,00
                </span>
              </span>
            </span>
          </div>
        </div>
        <Particles at={zer} x={BOT.x + BOT.w - 20} y={BOT.y + ROW_CY - 10} seed="z00" n={26} colors={[C.red, '#ffffff']} speed={0.5} />
        <Waiter x={40} y={1030} enter={dis - 6} mood="smirk" winkAt={wink} size={220} />
        {frame >= st - 4 && (
          <div style={{...centerAt(BOT.y + BOT.h / 2 - 6), transform: `translateY(-50%) rotate(-9deg) scale(${sScale})`, opacity: sIn}}>
            <div
              style={{
                padding: '2px 40px 10px',
                border: `12px solid ${C.red}`,
                borderRadius: 26,
                boxShadow: `0 0 0 6px rgba(243,234,219,0.9), 0 0 0 12px ${C.red}, 0 30px 100px rgba(255,59,59,0.45)`,
                fontFamily: INTER,
                fontWeight: 900,
                fontSize: 150,
                letterSpacing: 8,
                color: C.red,
                background: 'rgba(243,234,219,0.35)',
                filter: 'url(#rough)',
              }}
            >
              PIÉGÉ
            </div>
          </div>
        )}
      </AbsoluteFill>
      {/* 1/3 … le troisième est pire (boucle ouverte) */}
      {frame >= slots && (
        <div style={{...centerAt(760), transform: `translateY(-50%) scale(${0.3 + 0.7 * slotP})`, opacity: Math.min(1, slotP * 2)}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30}}>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 76, color: C.white, letterSpacing: -1, textShadow: '0 10px 40px rgba(0,0,0,0.8)'}}>
              PIÈGE <span style={{color: C.yellow}}>1</span>/3
            </span>
            <div style={{display: 'flex', gap: 34}}>
              {[0, 1, 2].map((i) => {
                const isPire = i === 2 && pireT >= 0;
                return (
                  <div
                    key={i}
                    style={{
                      width: 190,
                      height: 190,
                      borderRadius: 34,
                      background: i === 0 ? C.yellow : isPire ? C.red : '#161616',
                      border: i === 0 || isPire ? 'none' : '4px solid rgba(255,255,255,0.18)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: MONO,
                      fontWeight: 800,
                      fontSize: 110,
                      color: i === 0 ? '#0A0A0A' : isPire ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                      transform: i === 2 ? `translateX(${jitter}px) rotate(${jitter * 0.4}deg) scale(${isPire ? 1.1 : 1})` : undefined,
                      boxShadow: i === 0 ? `0 0 50px ${C.yellow}` : isPire ? `0 0 70px ${C.red}` : undefined,
                    }}
                  >
                    {i === 0 ? '1' : isPire ? '!' : '?'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <Particles at={st} x={540} y={BOT.y + BOT.h / 2} seed="stp" n={34} colors={[C.red, '#FFFFFF', '#7a1f1f']} speed={1.1} />
      <Flash at={st} color={C.red} peak={0.3} len={9} />
      <Flash at={pire} color={C.red} peak={0.35} len={9} />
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
const Gauge: React.FC<{y: number; label: string; color: string; value: number; show: number}> = ({y, label, color, value, show}) => (
  <div style={{position: 'absolute', left: 140, top: y, width: 800, opacity: show, transform: `translateY(${(1 - show) * 60}px)`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontWeight: 800, fontSize: 26, letterSpacing: 3, color}}>
      <span>{label}</span>
      <span>{value > 0.99 ? 'MAX' : `${Math.round(value * 100)} %`}</span>
    </div>
    <div style={{marginTop: 10, height: 36, borderRadius: 18, background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.12)', overflow: 'visible', position: 'relative'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${Math.max(4, Math.min(104, value * 100))}%`,
          borderRadius: 18,
          background: color,
          boxShadow: `0 0 ${10 + 30 * value}px ${color}`,
        }}
      />
    </div>
  </div>
);

export const Pourquoi: React.FC = () => {
  const frame = useCurrentFrame();
  const sym = ef('pourquoi', 'symbole');
  const dou = ef('pourquoi', 'douleur');
  const cor = ef('pourquoi', 'cornell');
  const dis = ef('pourquoi', 'dissolve');
  const drp = ef('pourquoi', 'drop');
  const env = ef('pourquoi', 'envie');
  const plat = ef('pourquoi', 'plat');
  const prix = ef('pourquoi', 'prix');
  const dIn = useSpring(0, {damping: 8, stiffness: 220, mass: 0.8});
  const {sx, sy} = squash(frame - 6, 1.4);
  const wig = frame >= sym && frame < sym + 12 ? Math.sin((frame - sym) * 1.4) * 8 * (1 - (frame - sym) / 12) : 0;
  const beatT = frame >= dou && frame < dis ? (frame - dou) % 13 : 99;
  const beat = beatT < 6 ? 1 + 0.07 * Math.sin((beatT / 6) * Math.PI) : 1;
  const gShow = useSpring(dou + 4, {damping: 14, stiffness: 180});
  const pain = frame < drp ? 0.86 : interpolate(frame, [drp, drp + 10], [0.86, 0.06], {...clamp, easing: ease});
  const wantS = useSpring(env, {damping: 7, stiffness: 160});
  const want = frame < env ? 0.24 : 0.24 + 0.8 * wantS;
  const plateP = useSpring(plat, {damping: 8, stiffness: 220, mass: 0.7});
  const pq = squash(frame - plat - 3, 1.3);
  const cornP = useSpring(cor, {damping: 13, stiffness: 200});
  const tagIn = useSpring(prix - 9, {damping: 11, stiffness: 260});
  const tagOut = interpolate(frame, [prix, prix + 10], [0, 1], {...clamp, easing: easeIn});

  const dollar = (color?: string) => (
    <span
      style={{
        fontFamily: INTER,
        fontWeight: 900,
        fontSize: 560,
        lineHeight: 1,
        color: color ?? C.red,
        textShadow: color ? undefined : `0 0 ${80 + 40 * (beat - 1) * 14}px rgba(255,59,59,0.55)`,
        WebkitTextStroke: frame >= sym && frame < sym + 8 && !color ? '6px #FFFFFF' : undefined,
        display: 'block',
      }}
    >
      $
    </span>
  );
  return (
    <AbsoluteFill>
      {/* anneaux de "douleur" */}
      {frame >= dou &&
        frame < dis + 6 &&
        [0, 1, 2].map((k) => {
          const t = (frame - dou - k * 13 + 39) % 39;
          return (
            <div
              key={k}
              style={{
                position: 'absolute',
                left: 540 - (180 + t * 7),
                top: 640 - (180 + t * 7),
                width: (180 + t * 7) * 2,
                height: (180 + t * 7) * 2,
                borderRadius: '50%',
                border: `6px solid ${C.red}`,
                opacity: interpolate(t, [0, 39], [0.6, 0], clamp),
              }}
            />
          );
        })}
      {/* le $ géant, puis sa dissolution */}
      <div style={{position: 'absolute', left: 540 - 180, top: 640 - 300, width: 360, height: 600, transform: `scale(${dIn * sx * beat}, ${dIn * sy * beat}) rotate(${wig}deg)`, transformOrigin: '50% 90%'}}>
        <Shatter at={dis} w={360} h={600} seed="dol" power={0.45} gravity={-0.22} life={34}>
          <div style={{width: 360, height: 600, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{dollar()}</div>
        </Shatter>
      </div>
      <Particles at={dis} x={540} y={640} seed="dsv" n={60} colors={[C.red, '#FF9A9A', '#FFFFFF']} speed={0.45} />
      {/* assiette qui remplace le $ */}
      {frame >= plat && (
        <div style={{position: 'absolute', left: 540 - 230, top: 640 - 260, transform: `scale(${plateP * pq.sx}, ${plateP * pq.sy})`, transformOrigin: '50% 80%'}}>
          <Plate size={460} />
        </div>
      )}
      {/* le prix qu'on ignore */}
      {frame >= prix - 9 && (
        <div
          style={{
            position: 'absolute',
            left: 770 + tagOut * 420,
            top: 540 - tagOut * 120,
            transform: `scale(${tagIn}) rotate(${-8 + tagOut * 160}deg)`,
            opacity: 1 - tagOut,
            padding: '8px 22px',
            borderRadius: 14,
            background: C.cream,
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 54,
            color: C.muted,
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
          }}
        >
          32
        </div>
      )}
      <Gauge y={985} label="DOULEUR DE PAYER" color={C.red} value={pain} show={gShow} />
      <Gauge y={1120} label="ENVIE DU PLAT" color={C.yellow} value={want} show={gShow} />
      <Particles at={env + 4} x={140 + 800} y={1170} seed="env" n={30} colors={[C.yellow, '#FFFFFF']} speed={0.6} />
      {frame >= cor && (
        <div style={{...centerAt(430), opacity: cornP, transform: `translateY(-50%) scale(${0.7 + 0.3 * cornP})`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', borderRadius: 14, background: 'rgba(255,230,0,0.08)', border: '1.5px solid rgba(255,230,0,0.35)'}}>
            <BookIcon />
            <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 24, letterSpacing: 2, color: 'rgba(255,255,255,0.85)'}}>ÉTUDE · UNIVERSITÉ CORNELL</span>
          </div>
        </div>
      )}
      <Flash at={dis} color="#FFFFFF" peak={0.15} len={6} />
      <Flash at={env} color={C.yellow} peak={0.15} len={6} />
    </AbsoluteFill>
  );
};

/* ================================================================== 4. LES AUTRES PIÈGES */
const AM = {x: 160, y: 420, w: 760, h: 760};
const AROW = (i: number) => 300 + i * 140;
const DESC_WORDS = ['sauvage,', 'beurre', 'noisette,', 'pêché', 'à', 'la', 'ligne.'];
const STEPS = ['24', '27', '31', '36'];

export const Autres: React.FC = () => {
  const frame = useCurrentFrame();
  const sc = scene('autres');
  const mIn = ef('autres', 'menuIn');
  const wtf = ef('autres', 'wtf');
  const land = ef('autres', 'land');
  const reste = ef('autres', 'reste');
  const raison = ef('autres', 'raison');
  const spot = ef('autres', 'spot');
  const desc = ef('autres', 'desc');
  const cIn = ef('autres', 'cardIn');
  const dSteps = [ef('autres', 'd1'), ef('autres', 'd2'), ef('autres', 'd3')];
  const long = ef('autres', 'long');
  const paies = ef('autres', 'paies');
  const sweat = ef('autres', 'sweat');
  const fallStart = land - f(FALL);

  const n2 = useSpring(2, {damping: 8, stiffness: 240, mass: 0.8});
  const n2sq = squash(frame - 5, 1.4);
  const n2out = interpolate(frame, [mIn - 3, mIn + 5], [0, 1], {...clamp, easing: easeIn});
  const page = interpolate(frame, [mIn, mIn + 9], [0, 1], {...clamp, easing: ease});
  const inv = frame >= wtf && frame < wtf + 3;
  const fp = interpolate(frame, [fallStart, land], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const plaqueY = -420 + (AM.y + 120 + 420) * fp;
  const pl = squash(frame - land, 1.6);
  const menuSq = squash(frame - land - 1, 0.9);
  const shrink = interpolate(frame, [land + 2, land + 10], [1, 0.7], {...clamp, easing: ease});
  const stick = useSpring(raison, {damping: 8, stiffness: 280, mass: 0.6});
  const spotO = interpolate(frame, [spot, spot + 5, desc - 1, desc + 2], [0, 1, 1, 0], clamp);
  const sX = 540 + Math.sin((frame - spot) / 5) * 300;
  const big3 = useSpring(desc, {damping: 7, stiffness: 260, mass: 0.7});
  const big3Out = interpolate(frame, [cIn - 6, cIn], [0, 1], clamp);
  const card = useSpring(cIn, {damping: 13, stiffness: 190});
  const menuGone = frame >= desc;
  // description mot par mot (calée sur la voix)
  const descChunk = sc.chunks[5];
  const wordFrames = descChunk.words.slice(1).map((w) => f(w.t));
  const shown = wordFrames.filter((wf) => frame >= wf).length;
  const stepIdx = dSteps.filter((s) => frame >= s).length; // 0..3
  const ruler = interpolate(shown, [0, DESC_WORDS.length], [0.12, 1]);
  const rulerW = ruler;
  const longP = useSpring(long, {damping: 9, stiffness: 260});
  const payP = useSpring(paies, {damping: 9, stiffness: 260});

  return (
    <AbsoluteFill style={{filter: inv ? 'invert(1) hue-rotate(180deg)' : undefined}}>
      {/* N°2 cinétique */}
      {frame < mIn + 6 && (
        <div style={{...centerAt(700), transform: `translateY(-50%) scale(${n2 * n2sq.sx * (1 + 1.5 * n2out)}, ${n2 * n2sq.sy * (1 + 1.5 * n2out)}) rotate(-4deg)`, opacity: 1 - n2out, filter: n2out > 0 ? `blur(${n2out * 20}px)` : undefined}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 90, color: C.white, letterSpacing: 6}}>PIÈGE</span>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 300, lineHeight: 0.9, color: C.red, textShadow: '0 0 90px rgba(255,59,59,0.5)'}}>N°2</span>
          </div>
        </div>
      )}
      {/* menu (tourne comme une page) */}
      {frame >= mIn && !menuGone && (
        <div style={{position: 'absolute', left: AM.x, top: AM.y, width: AM.w, height: AM.h, transformOrigin: '0% 50%', transform: `perspective(1600px) rotateY(${(1 - page) * -85}deg) scale(${menuSq.sx}, ${menuSq.sy})`, opacity: page}}>
          <div style={{...paper, position: 'absolute', inset: 0}}>
            <div style={{position: 'absolute', top: 46, left: 0, right: 0}}>
              <MenuHeader small />
            </div>
            {ITEMS.map((it, i) => {
              const bt = frame - (reste + i * 3);
              const bounce = bt >= 0 && bt < 8 ? 1 + 0.3 * Math.sin((bt / 8) * Math.PI) : 1;
              return (
                <div key={i} style={{position: 'absolute', left: 56, right: 56, top: AROW(i), display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                  <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 44, color: C.ink}}>{it.name}</span>
                  <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 44, color: frame >= land ? '#A89886' : C.muted, display: 'inline-block', transform: `scale(${shrink * bounce})`, transformOrigin: '100% 70%'}}>
                    {it.price}
                  </span>
                </div>
              );
            })}
          </div>
          {frame >= raison && (
            <div
              style={{
                position: 'absolute',
                right: -40,
                top: AROW(1) + 70,
                transform: `rotate(-7deg) scale(${stick})`,
                padding: '10px 22px',
                background: C.yellow,
                color: '#0A0A0A',
                fontFamily: INTER,
                fontWeight: 900,
                fontSize: 34,
                borderRadius: 10,
                boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
              }}
            >
              « RAISONNABLE ! »
            </div>
          )}
        </div>
      )}
      {/* le homard qui tombe comme une enclume */}
      {frame >= fallStart && !menuGone && (
        <div
          style={{
            position: 'absolute',
            left: AM.x + 30,
            top: plaqueY,
            width: AM.w - 60,
            height: 140,
            borderRadius: 18,
            background: 'linear-gradient(160deg, #1d1d1d, #0b0b0b)',
            border: `4px solid ${C.gold}`,
            boxShadow: '0 30px 70px rgba(0,0,0,0.75), 0 0 50px rgba(201,162,75,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 40px',
            transform: frame < land ? `scaleY(${1 + 0.35 * fp}) scaleX(${1 - 0.06 * fp})` : `scale(${pl.sx}, ${pl.sy})`,
            transformOrigin: '50% 100%',
            filter: frame < land ? `blur(${4 * fp}px)` : undefined,
          }}
        >
          <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 48, color: C.gold, letterSpacing: 2}}>Homard entier</span>
          <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 84, color: '#FFD54A', textShadow: '0 0 30px rgba(255,213,74,0.5)'}}>89</span>
        </div>
      )}
      <Particles at={land} x={AM.x + 60} y={AM.y + 260} seed="dl" n={18} colors={['#D8CBB5', '#ffffff']} speed={0.55} />
      <Particles at={land} x={AM.x + AM.w - 60} y={AM.y + 260} seed="dr" n={18} colors={['#D8CBB5', '#ffffff']} speed={0.55} />
      {/* projecteur + suspense */}
      {spotO > 0 && <AbsoluteFill style={{background: `radial-gradient(circle at ${sX}px 760px, rgba(255,255,230,0.10) 0px, rgba(0,0,0,0.88) 230px)`, opacity: spotO}} />}
      {/* PIÈGE 3/3 */}
      {frame >= desc && big3Out < 1 && (
        <div style={{...centerAt(720), transform: `translateY(-50%) scale(${big3 * (1 - 0.4 * big3Out)}) rotate(${(1 - big3) * -12}deg)`, opacity: 1 - big3Out}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 100, color: C.white, letterSpacing: 4}}>PIÈGE</span>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 300, lineHeight: 0.95, color: '#FFD54A', textShadow: '0 0 90px rgba(255,213,74,0.6)'}}>3/3</span>
          </div>
        </div>
      )}
      <Confetti at={desc} x={540} y={760} seed="gold" />
      {/* carte description + prix qui grimpe */}
      {frame >= cIn && (
        <div style={{...cardStyle, ...paper, position: 'absolute', left: 110, top: 470, width: 860, height: 600, transform: `translateY(${(1 - card) * 900}px) rotate(${(1 - card) * 8}deg)`}}>
          <div style={{position: 'absolute', top: 54, left: 60, fontFamily: SERIF, fontWeight: 700, fontSize: 80, color: C.ink}}>Saumon</div>
          <div style={{position: 'absolute', top: 170, left: 60, width: 740, display: 'flex', flexWrap: 'wrap', gap: '4px 16px'}}>
            {DESC_WORDS.map((w, i) => {
              const wf = wordFrames[i] ?? 9999;
              const p = interpolate(frame, [wf, wf + 5], [0, 1], {...clamp, easing: ease});
              return (
                <span key={i} style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 58, color: C.ink, opacity: p, transform: `translateY(${(1 - p) * 26}px) scale(${0.8 + 0.2 * p})`, display: 'inline-block'}}>
                  {w}
                </span>
              );
            })}
          </div>
          {/* règle "longueur" */}
          <div style={{position: 'absolute', left: 60, top: 400, width: 500}}>
            <div style={{fontFamily: MONO, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: frame >= long ? '#B88A00' : C.muted}}>LONGUEUR {frame >= long ? '↑' : ''}</div>
            <div style={{marginTop: 8, height: 14, width: 500 * rulerW * (1 + 0.04 * longP * Math.sin(frame / 2)), borderRadius: 7, background: frame >= long ? '#E8B931' : '#C9B89C'}} />
          </div>
          {/* prix qui monte */}
          <div style={{position: 'absolute', right: 60, top: 420, display: 'flex', flexDirection: 'column', alignItems: 'flex-end'}}>
            <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: frame >= paies ? C.red : C.muted, transform: `scale(${frame >= paies ? 1 + 0.2 * (1 - payP) : 1})`}}>
              PRIX {frame >= paies ? '↑' : ''}
            </span>
            <div style={{filter: frame >= paies ? `drop-shadow(0 0 ${14 + 10 * Math.sin(frame / 3)}px rgba(255,59,59,0.7))` : undefined}}>
              <Odometer
                from={STEPS[Math.max(0, stepIdx - 1)]}
                to={STEPS[stepIdx]}
                start={stepIdx === 0 ? 0 : dSteps[stepIdx - 1]}
                dur={8}
                size={110}
                color={frame >= paies ? C.red : stepIdx === 0 ? C.ink : '#B3261E'}
              />
            </div>
          </div>
        </div>
      )}
      <Waiter x={30} y={1040} enter={paies - 8} mood="flat" sweatAt={sweat} size={220} />
      <Flash at={land} color="#FFFFFF" peak={0.2} len={6} />
      <Flash at={desc} color="#FFD54A" peak={0.35} len={10} />
    </AbsoluteFill>
  );
};

/* ================================================================== 5. LA PARADE */
const PITEMS = [{name: 'Homard entier', price: '89'}, ...ITEMS.map((i) => ({name: i.name, price: i.price}))];
const PM = {x: 130, y: 400, w: 820, h: 700};
const PROW = (i: number) => 210 + i * 118;

export const Parade: React.FC = () => {
  const frame = useCurrentFrame();
  const cas = ef('parade', 'cascade');
  const swap = ef('parade', 'swap');
  const wIn = ef('parade', 'walletIn');
  const wai = ef('parade', 'waiter');
  const bud = ef('parade', 'budget');
  const close = ef('parade', 'close');
  const step = f(CASCADE_STEP);
  const tint = interpolate(frame, [0, 10], [0, 1], clamp);
  const shrink = interpolate(frame, [wIn - 4, wIn + 8], [0, 1], {...clamp, easing: ease});
  const wallet = useSpring(wIn, {damping: 10, stiffness: 200});
  const tag = useSpring(bud, {damping: 8, stiffness: 300, mass: 0.6});
  const cl = interpolate(frame, [close - 3, close + 1], [0, 1], {...clamp, easing: easeIn});
  const wsq = squash(frame - close - 1, 1.2);
  const arrow = interpolate(frame, [swap + 4, swap + 16], [0, 1], {...clamp, easing: ease});
  const mood = frame >= close ? 'sad' : frame >= bud ? 'flat' : 'smirk';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 540px 760px, rgba(34,197,94,0.16), rgba(34,197,94,0) 700px)', opacity: tint}} />
      <div style={{position: 'absolute', left: PM.x, top: PM.y, width: PM.w, height: PM.h, transform: `scale(${1 - 0.3 * shrink})`, transformOrigin: '50% 0%'}}>
        <div style={{...paper, position: 'absolute', inset: 0}}>
          <div style={{position: 'absolute', top: 46, left: 0, right: 0}}>
            <MenuHeader small />
          </div>
          {PITEMS.map((it, i) => {
            const at = cas + i * step;
            const p = interpolate(frame, [at, at + 5], [0, 1], {...clamp, easing: ease});
            const ck = useSpring(at, {damping: 8, stiffness: 300, mass: 0.5});
            const read = useSpring(swap + i * 2, {damping: 9, stiffness: 280, mass: 0.5});
            return (
              <div key={i} style={{position: 'absolute', left: 30, right: 44, top: PROW(i), display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                  <div style={{width: 46, height: 46, borderRadius: 23, background: C.green, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${frame >= at ? ck : 0})`, boxShadow: '0 0 20px rgba(34,197,94,0.6)'}}>
                    <svg width={30} height={30} viewBox="0 0 24 24">
                      <path d="M4.5 12.5 L10 18 L19.5 6.5" fill="none" stroke="#0A0A0A" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 42, color: frame >= swap ? '#9C8C7A' : C.ink}}>{it.name}</span>
                </div>
                <div style={{display: 'flex', alignItems: 'baseline', gap: 10}}>
                  <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 48, color: p > 0 ? '#15803D' : C.muted, whiteSpace: 'pre', transform: `scale(${frame >= swap ? 1 + 0.12 * read : 1})`, display: 'inline-block', transformOrigin: '100% 60%'}}>
                    {it.price}
                    <span style={{display: 'inline-block', overflow: 'hidden', width: `${p * 5 * 0.6}em`, verticalAlign: 'bottom', height: '1.2em'}}>
                      <span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 60}px)`, filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined}}>,00 $</span>
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
          {/* sens de lecture : prix -> plat */}
          {arrow > 0 && (
            <svg style={{position: 'absolute', left: 0, top: 0}} width={PM.w} height={PM.h}>
              <path
                d={`M ${PM.w - 120} ${PROW(2) + 64} Q ${PM.w / 2} ${PROW(2) + 140} 210 ${PROW(2) + 64}`}
                fill="none"
                stroke="#15803D"
                strokeWidth={6}
                strokeDasharray={900}
                strokeDashoffset={900 * (1 - arrow)}
                strokeLinecap="round"
              />
              {arrow > 0.95 && <path d={`M 226 ${PROW(2) + 48} L 206 ${PROW(2) + 64} L 228 ${PROW(2) + 80}`} fill="none" stroke="#15803D" strokeWidth={6} strokeLinecap="round" />}
            </svg>
          )}
        </div>
      </div>
      {/* portefeuille : budget fixé avant d'ouvrir le menu */}
      {frame >= wIn && (
        <div style={{position: 'absolute', left: 540 - 200 + 70, top: 1000, transform: `translateY(${(1 - wallet) * 500}px) scale(${wsq.sx}, ${wsq.sy})`, transformOrigin: '50% 100%'}}>
          <Wallet
            close={cl}
            note={
              <div style={{width: 320, height: 120, borderRadius: 12, background: '#E9F7EE', border: `3px solid ${C.green}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${frame >= bud ? 0.85 + 0.15 * tag : 0.85})`, boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>
                <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 34, color: '#15803D'}}>BUDGET : 40 $</span>
              </div>
            }
          />
        </div>
      )}
      <Particles at={close} x={610} y={1100} seed="wc" n={34} colors={[C.green, '#FFFFFF', C.yellow]} speed={0.8} />
      <Waiter x={50} y={1040} enter={wai} mood={mood} sweatAt={close} size={210} />
      <Flash at={1} color={C.green} peak={0.22} len={8} />
      <Flash at={close} color={C.green} peak={0.18} len={6} />
    </AbsoluteFill>
  );
};

/* ================================================================== 6. CTA (teaser N°03 + boucle) */
export const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const gl = ef('cta', 'glitch');
  const tom = ef('cta', 'tombe');
  const btn = ef('cta', 'btn');
  const tap = ef('cta', 'tap');
  const mo = ef('cta', 'morph');
  const tz = useSpring(1, {damping: 10, stiffness: 220});
  const sharp = frame >= gl && frame < gl + 4;
  const dropT = frame - tom;
  const dropY = dropT >= 0 ? 46 * (1 - Math.exp(-dropT / 3)) + Math.sin(dropT * 0.9) * 14 * Math.exp(-dropT / 6) : 0;
  const b = useSpring(btn, {damping: 11, stiffness: 220});
  const done = frame >= tap + 1;
  const squish = interpolate(frame, [tap - 1, tap + 1, tap + 6], [1, 0.9, 1], clamp);
  const out = interpolate(frame, [mo - 4, mo + 2], [1, 0], clamp);
  // retour au menu du début : arrive en zoom et se pose exactement sur la 1re image
  const back = interpolate(frame, [mo, mo + 9], [0, 1], {...clamp, easing: Easing.bezier(0.1, 0.8, 0.2, 1)});
  const cur = {x: 980 + (640 - 980) * interpolate(frame, [btn + 6, tap - 1], [0, 1], {...clamp, easing: ease}), y: 1500 + (1080 - 1500) * interpolate(frame, [btn + 6, tap - 1], [0, 1], {...clamp, easing: ease})};
  const curOp = interpolate(frame, [btn + 6, btn + 10, tap + 10, tap + 16], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{opacity: out}}>
        <div style={{...centerAt(430), transform: `translateY(-50%) scale(${tz})`}}>
          <div style={{padding: '12px 28px', borderRadius: 999, background: C.yellow, color: '#0A0A0A', fontFamily: MONO, fontWeight: 800, fontSize: 30, letterSpacing: 3}}>DEMAIN · PIÈGE N°03</div>
        </div>
        <div style={{...centerAt(760 + dropY), transform: `translateY(-50%) scale(${tz}) rotate(${dropT >= 0 ? Math.sin(dropT * 0.9) * 6 * Math.exp(-dropT / 6) : 0}deg)`}}>
          <div style={{filter: sharp ? undefined : 'blur(14px) grayscale(0.3)', opacity: 0.95}}>
            <Glitch intensity={sharp ? 0.8 : 0} seed="cart" render={(c) => <Cart size={460} color={c ?? C.yellow} />} />
          </div>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 900, fontSize: 220, color: '#FFFFFF', opacity: sharp ? 0 : 0.9, textShadow: '0 0 40px rgba(0,0,0,0.9)'}}>?</div>
        </div>
        {frame >= btn && (
          <div style={{...centerAt(1090), transform: `translateY(-50%) scale(${(0.5 + 0.5 * b) * squish})`, opacity: Math.min(1, b * 1.5)}}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                padding: '24px 54px',
                borderRadius: 999,
                background: done ? '#1A1A1A' : C.red,
                border: done ? `3px solid ${C.green}` : '3px solid rgba(255,255,255,0.15)',
                boxShadow: done ? '0 0 50px rgba(34,197,94,0.3)' : '0 20px 70px rgba(255,59,59,0.45)',
                fontFamily: INTER,
                fontWeight: 900,
                fontSize: 56,
                color: done ? C.green : '#FFFFFF',
              }}
            >
              {done ? '✓ ABONNÉ' : '+ ABONNE-TOI'}
            </div>
          </div>
        )}
        <Ripple at={tap} x={cur.x} y={cur.y} color={C.green} />
        {frame >= btn + 6 && frame < tap + 16 && <Cursor x={cur.x} y={cur.y} press={interpolate(frame, [tap - 1, tap, tap + 4], [0, 1, 0], clamp)} opacity={curOp} />}
      </AbsoluteFill>
      {frame >= mo && (
        <AbsoluteFill style={{transform: `scale(${1.6 - 0.6 * back})`, filter: back < 1 ? `blur(${(1 - back) * 22}px)` : undefined, opacity: Math.min(1, back * 2.5), transformOrigin: '540px 800px'}}>
          <HeroMenu q={1} />
        </AbsoluteFill>
      )}
      <Flash at={0} color="#FFFFFF" peak={0.25} len={4} />
    </AbsoluteFill>
  );
};
