import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, Easing} from 'remotion';
import {C, ef, f} from './data';
import {INTER, MONO, Particles, Flash, Odometer, Cursor, Ripple, cardStyle, clamp, ease, easeIn, useSpring} from './fx';
import {Confetti, Waiter} from './kit';
import {Bottle, CheckDot, ChipsBag, DialScale, Eye, FormatBadge, Jar, PriceTag, ShelfLabel, tremble} from './decor';

const centerAt = (y: number): React.CSSProperties => ({
  position: 'absolute',
  left: 0,
  width: 1080,
  top: y,
  display: 'flex',
  justifyContent: 'center',
  transform: 'translateY(-50%)',
});
const squash = (t: number, k = 1) => {
  if (t < 0) return {sx: 1, sy: 1};
  const s = Math.exp(-t / 5) * Math.cos(t * 0.8) * k;
  return {sx: 1 + 0.07 * s, sy: 1 - 0.09 * s};
};

const Stamp: React.FC<{at: number; y: number; text?: string; color?: string}> = ({at, y, text = 'PIÉGÉ', color = C.red}) => {
  const frame = useCurrentFrame();
  const sIn = interpolate(frame, [at - 4, at], [0, 1], {...clamp, easing: easeIn});
  const settle = useSpring(at, {damping: 8, stiffness: 300});
  if (frame < at - 4) return null;
  const sc = frame < at ? 3 - 2.06 * sIn : 0.94 + 0.06 * settle;
  return (
    <div style={{...centerAt(y), transform: `translateY(-50%) rotate(-9deg) scale(${sc})`, opacity: sIn}}>
      <div style={{padding: '2px 40px 10px', border: `12px solid ${color}`, borderRadius: 26, boxShadow: `0 0 0 6px rgba(10,10,10,0.85), 0 0 0 12px ${color}, 0 30px 100px rgba(255,59,59,0.45)`, fontFamily: INTER, fontWeight: 900, fontSize: 150, letterSpacing: 8, color, background: 'rgba(10,10,10,0.6)', filter: 'url(#rough)'}}>
        {text}
      </div>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="rough">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={4} />
          <feDisplacementMap in="SourceGraphic" scale={10} />
        </filter>
      </svg>
    </div>
  );
};

const Slots: React.FC<{at: number; pire: number}> = ({at, pire}) => {
  const frame = useCurrentFrame();
  const p = useSpring(at, {damping: 9, stiffness: 220});
  if (frame < at) return null;
  const pt = frame - pire;
  const jitter = pt >= 0 ? Math.sin(pt * 2.6) * 14 * Math.exp(-pt / 8) : 0;
  return (
    <div style={{...centerAt(760), transform: `translateY(-50%) scale(${0.3 + 0.7 * p})`, opacity: Math.min(1, p * 2)}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30}}>
        <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 76, color: C.white, textShadow: '0 10px 40px rgba(0,0,0,0.8)'}}>
          PIÈGE <span style={{color: C.yellow}}>1</span>/3
        </span>
        <div style={{display: 'flex', gap: 34}}>
          {[0, 1, 2].map((i) => {
            const isPire = i === 2 && pt >= 0;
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
  );
};

/* ================================================================== IMAGE DE BOUCLE (1re image = dernière) */
export const BAG_W = 520;
export const BAG_X = 540 - BAG_W / 2 - 40;
export const BAG_Y = 410;
export const HeroBag: React.FC<{xray?: number; fill?: number; detail?: 'full' | 'after' | 'none'; sx?: number; sy?: number; swing?: number; tagIn?: number}> = ({
  xray = 0,
  fill = 0.5,
  detail = 'full',
  sx = 1,
  sy = 1,
  swing = 0,
  tagIn = 1,
}) => (
  <>
    <div style={{position: 'absolute', left: BAG_X, top: BAG_Y, transform: `scale(${sx}, ${sy})`, transformOrigin: '50% 100%'}}>
      <ChipsBag w={BAG_W} xray={xray} fill={fill} detail={detail} />
    </div>
    <div style={{position: 'absolute', left: BAG_X + BAG_W - 60, top: BAG_Y + 330, transform: `scale(${tagIn})`, transformOrigin: '50% 0%'}}>
      <PriceTag swing={swing} />
    </div>
  </>
);

/* ================================================================== 1. HOOK */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const punch = ef('hook', 'punch');
  const price = ef('hook', 'price');
  const xr = ef('hook', 'xray');
  const air = ef('hook', 'air');
  const moins = ef('hook', 'moins');
  const {sx, sy} = squash(frame - punch, 1.4);
  const swing = frame >= price ? Math.sin((frame - price) * 0.5) * 16 * Math.exp(-(frame - price) / 14) : 0;
  const tagP = frame >= price ? 1 + 0.15 * Math.sin(Math.min(1, (frame - price) / 6) * Math.PI) : 1;
  const xray = interpolate(frame, [xr, air], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  const scanY = interpolate(frame, [xr, air], [BAG_Y - 20, BAG_Y + BAG_W * 1.4], clamp);
  const fill = frame < moins ? 0.5 : 0.5 - 0.06 * Math.min(1, (frame - moins) / 4);
  const airLbl = useSpring(air, {damping: 9, stiffness: 260});
  // détail caché : visible une demi-seconde
  const detail = frame < 15 ? 'full' : 'after';
  return (
    <AbsoluteFill>
      <HeroBag xray={xray} fill={fill} detail={detail} sx={sx} sy={sy} swing={swing} tagIn={tagP} />
      {frame >= xr && frame < air + 3 && (
        <div style={{position: 'absolute', left: BAG_X - 40, top: scanY, width: BAG_W + 80, height: 6, background: '#E0F2FE', boxShadow: '0 0 30px #7DD3FC, 0 0 60px #38BDF8'}} />
      )}
      {frame >= air && (
        <div style={{...centerAt(BAG_Y + BAG_W * 1.4 + 50), transform: `translateY(-50%) scale(${airLbl})`}}>
          <div style={{padding: '10px 18px', borderRadius: 12, background: '#082F49', border: '3px solid #7DD3FC', fontFamily: MONO, fontWeight: 800, fontSize: 30, color: '#E0F2FE', whiteSpace: 'nowrap'}}>
            ↑ RAYONS X
          </div>
        </div>
      )}
      <Flash at={punch} color="#FFFFFF" peak={0.12} len={4} />
      <Flash at={xr} color="#38BDF8" peak={0.2} len={6} />
      <Flash at={moins} color={C.red} peak={0.28} len={8} />
    </AbsoluteFill>
  );
};

/* ================================================================== 2. LE PIÈGE */
const PB = {w: 300, y: 470, xl: 110, xr: 670};
export const Piege: React.FC = () => {
  const frame = useCurrentFrame();
  const redu = ef('piege', 'redu');
  const bags = ef('piege', 'bags');
  const prix = ef('piege', 'prix');
  const sac = ef('piege', 'sac');
  const pour = ef('piege', 'pour');
  const weigh = ef('piege', 'weigh');
  const stamp = ef('piege', 'stamp');
  const frz = ef('piege', 'freeze');
  const slots = ef('piege', 'slots');
  const pire = ef('piege', 'pire');
  const word = useSpring(redu, {damping: 8, stiffness: 260, mass: 0.7});
  const wsq = squash(frame - redu - 3, 1.5);
  const up = interpolate(frame, [bags - 4, bags + 6], [0, 1], {...clamp, easing: ease});
  const bL = useSpring(bags, {damping: 13, stiffness: 190});
  const bR = useSpring(bags + 3, {damping: 13, stiffness: 190});
  const tagL = useSpring(prix, {damping: 8, stiffness: 300, mass: 0.6});
  const tagR = useSpring(prix + 3, {damping: 8, stiffness: 300, mass: 0.6});
  const eq = useSpring(sac, {damping: 8, stiffness: 300, mass: 0.6});
  const scales = useSpring(pour - 4, {damping: 14, stiffness: 200});
  const tilt = interpolate(frame, [pour, pour + 6, weigh, weigh + 6], [0, 1, 1, 0], clamp);
  const gL = interpolate(frame, [pour, weigh], [0, 200], {...clamp, easing: Easing.out(Easing.quad)}) + tremble(frame, weigh, 12);
  const gR = interpolate(frame, [pour, weigh], [0, 185], {...clamp, easing: Easing.out(Easing.quad)}) + tremble(frame, weigh, 16);
  const read = useSpring(weigh, {damping: 9, stiffness: 260});
  const fz = interpolate(frame, [frz, frz + 6], [0, 1], clamp);
  const push = interpolate(frame, [frz, pire], [1, 1.07], {...clamp, easing: Easing.inOut(Easing.quad)});
  const falling = frame >= pour && frame < weigh + 4;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{filter: fz > 0 ? `grayscale(${0.85 * fz}) brightness(${1 - 0.5 * fz})` : undefined, transform: `scale(${push})`}}>
        {/* le mot qui claque */}
        <div style={{position: 'absolute', left: 0, width: 1080, top: 700 + (395 - 700) * up, display: 'flex', justifyContent: 'center', transform: `translateY(-50%) scale(${word * wsq.sx * (1 - 0.55 * up)}, ${word * wsq.sy * (1 - 0.55 * up)}) rotate(${-3 + 3 * up}deg)`}}>
          <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 118, letterSpacing: -3, color: C.red, textShadow: '0 0 80px rgba(255,59,59,0.5)', whiteSpace: 'nowrap'}}>RÉDUFLATION</span>
        </div>
        {frame >= bags && (
          <>
            {[
              {x: PB.xl, p: bL, label: 'AVANT', g: gL, tag: tagL, weight: '200 g', col: C.white},
              {x: PB.xr, p: bR, label: 'MAINTENANT', g: gR, tag: tagR, weight: '185 g', col: C.red},
            ].map((b, i) => (
              <React.Fragment key={i}>
                <div style={{position: 'absolute', left: b.x, top: PB.y, width: PB.w, transform: `translateX(${(1 - b.p) * (i ? 800 : -800)}px) rotate(${(i ? 1 : -1) * 18 * tilt}deg)`, transformOrigin: '50% 100%'}}>
                  <div style={{textAlign: 'center', fontFamily: MONO, fontWeight: 800, fontSize: 30, letterSpacing: 4, color: i ? C.red : 'rgba(255,255,255,0.75)', marginBottom: 10}}>{b.label}</div>
                  <ChipsBag w={PB.w} detail="after" weight={b.weight} />
                  {frame >= prix + i * 3 && (
                    <div style={{position: 'absolute', left: PB.w - 70, top: 270, transform: `scale(${b.tag})`, transformOrigin: '50% 0%'}}>
                      <PriceTag size={40} />
                    </div>
                  )}
                </div>
                {frame >= pour - 4 && (
                  <div style={{position: 'absolute', left: b.x + PB.w / 2 - 130, top: 950, transform: `translateY(${(1 - scales) * 400}px)`}}>
                    <DialScale grams={b.g} color={i ? C.red : '#111'} />
                    {frame >= weigh && (
                      <div style={{position: 'absolute', left: 0, right: 0, top: -64, display: 'flex', justifyContent: 'center', transform: `scale(${read})`}}>
                        <span style={{padding: '4px 16px', borderRadius: 10, background: i ? C.red : '#F5F5F5', color: i ? '#fff' : '#111', fontFamily: MONO, fontWeight: 800, fontSize: 44}}>{b.weight}</span>
                      </div>
                    )}
                  </div>
                )}
                {/* chips qui tombent */}
                {falling &&
                  Array.from({length: 8}).map((_, k) => {
                    const t = (frame - pour - k * 1.6 + 40) % 14;
                    return <div key={k} style={{position: 'absolute', left: b.x + PB.w / 2 - 20 + ((k * 37) % 50) - 25, top: 880 + t * 6, width: 34, height: 20, borderRadius: '50%', background: '#F4C542', border: '3px solid #C98A12', transform: `rotate(${k * 40 + t * 20}deg)`, opacity: frame < weigh ? 1 : 0}} />;
                  })}
              </React.Fragment>
            ))}
            {frame >= sac && (
              <div style={{position: 'absolute', left: 540 - 50, top: PB.y + 220, width: 100, textAlign: 'center', transform: `scale(${eq})`, fontFamily: INTER, fontWeight: 900, fontSize: 110, color: C.yellow, textShadow: '0 0 40px rgba(255,230,0,0.6)'}}>=</div>
            )}
          </>
        )}
        <Stamp at={stamp} y={960} />
      </AbsoluteFill>
      <Slots at={slots} pire={pire} />
      <Particles at={stamp} x={540} y={960} seed="stp" n={34} colors={[C.red, '#FFFFFF', '#7a1f1f']} speed={1.1} />
      <Flash at={redu} color={C.red} peak={0.2} len={6} />
      <Flash at={stamp} color={C.red} peak={0.3} len={9} />
      <Flash at={pire} color={C.red} peak={0.35} len={9} />
    </AbsoluteFill>
  );
};

/* ================================================================== 3. POURQUOI */
const Gauge: React.FC<{y: number; label: React.ReactNode; status: string; statusOn: boolean; color: string; value: number; show: number}> = ({y, label, status, statusOn, color, value, show}) => (
  <div style={{position: 'absolute', left: 120, top: y, width: 840, opacity: show, transform: `translateY(${(1 - show) * 60}px)`}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: MONO, fontWeight: 800, fontSize: 28, letterSpacing: 2, color: 'rgba(255,255,255,0.85)'}}>
      <span>{label}</span>
      <span style={{color, opacity: statusOn ? 1 : 0, fontSize: 30}}>{status}</span>
    </div>
    <div style={{marginTop: 10, height: 40, borderRadius: 20, background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.12)', position: 'relative'}}>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(3, Math.min(104, value * 100))}%`, borderRadius: 20, background: color, boxShadow: `0 0 ${10 + 40 * value}px ${color}`}} />
    </div>
  </div>
);

export const Pourquoi: React.FC = () => {
  const frame = useCurrentFrame();
  const sb = ef('pourquoi', 'scanBag');
  const sp = ef('pourquoi', 'scanPrice');
  const sk = ef('pourquoi', 'skip');
  const ga = ef('pourquoi', 'gauges');
  const g15 = ef('pourquoi', 'g15');
  const inap = ef('pourquoi', 'inap');
  const hausse = ef('pourquoi', 'hausse');
  const non = ef('pourquoi', 'non');
  const bagX = 240;
  const bagY = 430;
  const bw = 330;
  // trajet de l'œil : sac -> prix -> (saute le poids)
  const pts = [
    {t: 0, x: 540, y: 380},
    {t: sb, x: bagX + bw / 2, y: bagY + 200},
    {t: sp, x: bagX + bw + 120, y: bagY + 210},
    {t: sk, x: bagX + bw - 70, y: bagY + bw * 1.4 - 60},
    {t: sk + 6, x: 900, y: bagY + bw * 1.4 + 40},
  ];
  let ex = pts[0].x;
  let ey = pts[0].y;
  for (let i = 0; i < pts.length - 1; i++) {
    if (frame >= pts[i].t) {
      const p = interpolate(frame, [pts[i + 1].t - 8, pts[i + 1].t], [0, 1], {...clamp, easing: ease});
      ex = pts[i].x + (pts[i + 1].x - pts[i].x) * p;
      ey = pts[i].y + (pts[i + 1].y - pts[i].y) * p;
    }
  }
  const eyeIn = useSpring(0, {damping: 10, stiffness: 220});
  const c1 = useSpring(sb, {damping: 7, stiffness: 300, mass: 0.5});
  const c2 = useSpring(sp, {damping: 7, stiffness: 300, mass: 0.5});
  const c3 = useSpring(sk, {damping: 7, stiffness: 300, mass: 0.5});
  const shrink = interpolate(frame, [ga - 4, ga + 8], [0, 1], {...clamp, easing: ease});
  const gShow = useSpring(ga + 2, {damping: 14, stiffness: 180});
  const hv = useSpring(hausse, {damping: 6, stiffness: 160});
  const priceVal = frame < hausse ? 0.05 : 0.05 + 1.0 * hv;
  const pulse15 = frame >= g15 && frame < g15 + 10 ? 0.03 * Math.sin(((frame - g15) / 10) * Math.PI) : 0;
  const nonP = useSpring(non, {damping: 8, stiffness: 300, mass: 0.6});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `translateY(${-70 * shrink}px) scale(${1 - 0.3 * shrink})`, transformOrigin: '540px 380px'}}>
        <div style={{position: 'absolute', left: bagX, top: bagY}}>
          <ChipsBag w={bw} detail="after" />
          {/* zone floue : le poids que personne ne lit */}
          {frame >= sk && (
            <div style={{position: 'absolute', left: bw * 0.62, top: bw * 1.4 * 0.77, width: bw * 0.3, height: 60, borderRadius: 12, backdropFilter: 'blur(8px)', background: 'rgba(120,120,120,0.35)', border: '3px dashed rgba(255,255,255,0.6)'}} />
          )}
        </div>
        <div style={{position: 'absolute', left: bagX + bw + 50, top: bagY + 160}}>
          <PriceTag size={46} />
        </div>
        <div style={{position: 'absolute', left: bagX - 70, top: bagY + 80}}>
          <CheckDot p={c1} />
        </div>
        <div style={{position: 'absolute', left: bagX + bw + 230, top: bagY + 120}}>
          <CheckDot p={c2} />
        </div>
        <div style={{position: 'absolute', left: bagX + bw - 10, top: bagY + bw * 1.4 + 10}}>
          <CheckDot p={c3} ok={false} />
        </div>
        {frame >= sb - 2 && <div style={{position: 'absolute', left: bagX - 150, top: bagY + 160, fontFamily: MONO, fontWeight: 800, fontSize: 26, color: C.green, opacity: Math.min(1, c1)}}>TAILLE</div>}
        {frame >= sp - 2 && <div style={{position: 'absolute', left: bagX + bw + 222, top: bagY + 196, fontFamily: MONO, fontWeight: 800, fontSize: 26, color: C.green, opacity: Math.min(1, c2)}}>PRIX</div>}
        {frame >= sk && <div style={{position: 'absolute', left: bagX + bw + 70, top: bagY + bw * 1.4 + 26, fontFamily: MONO, fontWeight: 800, fontSize: 26, color: C.red, opacity: Math.min(1, c3)}}>POIDS ?</div>}
        <div style={{position: 'absolute', left: ex - 70, top: ey - 70, transform: `scale(${eyeIn})`}}>
          <Eye size={140} />
        </div>
      </AbsoluteFill>
      <Gauge y={985} label="HAUSSE DE PRIX" status="TU LE REMARQUES" statusOn={frame >= hausse} color={C.red} value={priceVal} show={gShow} />
      <Gauge y={1135} label={<span>15 g DE MOINS</span>} status="INVISIBLE" statusOn={frame >= inap} color="#A1A1AA" value={pulse15} show={gShow} />
      {frame >= non && (
        <div style={{position: 'absolute', left: 760, top: 920, transform: `scale(${nonP}) rotate(-10deg)`, padding: '6px 18px', borderRadius: 12, background: C.red, color: '#fff', fontFamily: INTER, fontWeight: 900, fontSize: 40}}>VU !</div>
      )}
      <Particles at={hausse} x={960} y={1025} seed="hs" n={36} colors={[C.red, '#FFFFFF', C.yellow]} speed={0.9} />
      <Waiter x={30} y={730} enter={inap - 10} mood="smirk" winkAt={inap} size={170} outfit="cashier" />
      <Flash at={hausse} color={C.red} peak={0.25} len={7} />
    </AbsoluteFill>
  );
};

/* ================================================================== 4. LES AUTRES PIÈGES */
export const Autres: React.FC = () => {
  const frame = useCurrentFrame();
  const pot = ef('autres', 'pot');
  const creux = ef('autres', 'creux');
  const bot = ef('autres', 'bottle');
  const mince = ef('autres', 'mince');
  const haut = ef('autres', 'hauteur');
  const spot = ef('autres', 'spot');
  const fmt = ef('autres', 'format');
  const gros = ef('autres', 'gros');
  const bonne = ef('autres', 'bonne');
  const souv = ef('autres', 'souvent');
  const flip = ef('autres', 'flip');
  const sweat = ef('autres', 'sweat');
  const n2 = useSpring(2, {damping: 8, stiffness: 240, mass: 0.8});
  const n2sq = squash(frame - 5, 1.4);
  const n2out = interpolate(frame, [pot - 4, pot + 3], [0, 1], {...clamp, easing: easeIn});
  const jarIn = useSpring(pot, {damping: 13, stiffness: 190});
  const cut = interpolate(frame, [creux, creux + 8], [0, 1], {...clamp, easing: ease});
  const botIn = useSpring(bot, {damping: 13, stiffness: 190});
  const slim = interpolate(frame, [mince, mince + 10], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  const line = interpolate(frame, [haut, haut + 8], [0, 1], {...clamp, easing: ease});
  const objOut = interpolate(frame, [spot, spot + 6], [0, 1], clamp);
  const spotO = interpolate(frame, [spot, spot + 5, fmt - 1, fmt + 2], [0, 1, 1, 0], clamp);
  const sX = 540 + Math.sin((frame - spot) / 5) * 300;
  const badge = useSpring(fmt, {damping: 7, stiffness: 240, mass: 0.7});
  const grosP = useSpring(gros, {damping: 8, stiffness: 220});
  const big = frame >= gros ? 1 + 0.22 * grosP : 1;
  const wob = frame >= bonne && frame < flip ? Math.sin((frame - bonne) / 3) * 4 : 0;
  const fl = interpolate(frame, [flip, flip + 8], [0, 1], {...clamp, easing: Easing.bezier(0.5, 0, 0.3, 1)});
  const inv = frame >= flip && frame < flip + 3;
  const tense = interpolate(frame, [souv, flip], [1, 0.93], clamp);
  return (
    <AbsoluteFill style={{filter: inv ? 'invert(1) hue-rotate(180deg)' : undefined}}>
      {frame < pot + 4 && (
        <div style={{...centerAt(720), transform: `translateY(-50%) scale(${n2 * n2sq.sx * (1 + 1.5 * n2out)}, ${n2 * n2sq.sy * (1 + 1.5 * n2out)}) rotate(-4deg)`, opacity: 1 - n2out, filter: n2out > 0 ? `blur(${n2out * 20}px)` : undefined}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 110, color: C.white, letterSpacing: 6}}>TRUC</span>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 360, lineHeight: 0.9, color: C.red, textShadow: '0 0 90px rgba(255,59,59,0.5)'}}>2</span>
          </div>
        </div>
      )}
      {frame >= pot && objOut < 1 && (
        <AbsoluteFill style={{opacity: 1 - objOut}}>
          <div style={{position: 'absolute', left: 100, top: 560, transform: `translateX(${(1 - jarIn) * -700}px)`}}>
            <Jar cut={cut} />
            {cut > 0.3 && (
              <div style={{position: 'absolute', left: 60, top: 530, padding: '6px 16px', borderRadius: 10, background: C.red, color: '#fff', fontFamily: MONO, fontWeight: 800, fontSize: 30, opacity: cut}}>FOND CREUX</div>
            )}
          </div>
          {frame >= bot && (
            <div style={{position: 'absolute', left: 660, top: 560, transform: `translateX(${(1 - botIn) * 700}px)`}}>
              <Bottle slim={slim} ghost={slim > 0} />
              {slim > 0.3 && (
                <div style={{position: 'absolute', left: 10, top: 530, padding: '6px 16px', borderRadius: 10, background: C.red, color: '#fff', fontFamily: MONO, fontWeight: 800, fontSize: 30, opacity: slim, whiteSpace: 'nowrap'}}>PLUS MINCE</div>
              )}
            </div>
          )}
          {/* même hauteur sur la tablette */}
          {line > 0 && (
            <>
              <div style={{position: 'absolute', left: 80, top: 578, width: 860 * line, height: 0, borderTop: `6px dashed ${C.yellow}`, filter: `drop-shadow(0 0 10px ${C.yellow})`}} />
              <div style={{position: 'absolute', left: 80, top: 1078, width: 860 * line, height: 0, borderTop: `6px dashed ${C.yellow}`}} />
              <div style={{position: 'absolute', left: 520, top: 590, width: 6, height: 480 * line, background: C.yellow}} />
              <div style={{position: 'absolute', left: 380, top: 790, padding: '8px 16px', borderRadius: 10, background: C.yellow, color: '#0A0A0A', fontFamily: MONO, fontWeight: 800, fontSize: 28, opacity: line, whiteSpace: 'nowrap'}}>MÊME HAUTEUR</div>
            </>
          )}
          <div style={{position: 'absolute', left: 60, right: 60, top: 1080, height: 14, borderRadius: 4, background: '#3F3F46', opacity: jarIn}} />
        </AbsoluteFill>
      )}
      {spotO > 0 && (
        <div style={{...centerAt(760), opacity: spotO, transform: `translateY(-50%) rotate(${Math.sin(frame / 3) * 3}deg)`}}>
          <div style={{width: 300, height: 300, borderRadius: 40, background: '#1A1A1A', border: '6px dashed rgba(255,230,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 900, fontSize: 200, color: C.yellow}}>?</div>
        </div>
      )}
      {spotO > 0 && <AbsoluteFill style={{background: `radial-gradient(circle at ${sX}px 760px, rgba(255,255,230,0.10) 0px, rgba(0,0,0,0.9) 230px)`, opacity: spotO}} />}
      {frame >= fmt && (
        <div style={{...centerAt(760), transform: `translateY(-50%) scale(${badge * big * tense}) rotate(${(1 - badge) * -30 + wob}deg)`}}>
          <FormatBadge flip={fl} />
        </div>
      )}
      <Confetti at={fmt} x={540} y={760} seed="gold" />
      <Particles at={bonne} x={540} y={600} seed="bn" n={30} colors={[C.yellow, '#FFFFFF']} speed={0.7} />
      <Particles at={flip} x={540} y={760} seed="fl" n={40} colors={[C.red, '#FFFFFF']} speed={1.1} />
      <Waiter x={40} y={1050} enter={souv} mood="flat" sweatAt={sweat} size={180} outfit="cashier" />
      <Flash at={fmt} color="#FFD54A" peak={0.35} len={10} />
      <Flash at={flip} color={C.red} peak={0.35} len={9} />
    </AbsoluteFill>
  );
};

/* ================================================================== 5. LA PARADE */
export const Parade: React.FC = () => {
  const frame = useCurrentFrame();
  const oub = ef('parade', 'oublie');
  const emb = ef('parade', 'emballage');
  const net = ef('parade', 'net');
  const gr = ef('parade', 'grammes');
  const et = ef('parade', 'etiq');
  const chf = ef('parade', 'chiffre');
  const ment = ef('parade', 'ment');
  const cashier = ef('parade', 'cashier');
  const tint = interpolate(frame, [0, 10], [0, 1], clamp);
  const lab = useSpring(0, {damping: 13, stiffness: 190});
  const bagIn = useSpring(oub, {damping: 10, stiffness: 240});
  const xP = interpolate(frame, [emb, emb + 6], [0, 1], {...clamp, easing: ease});
  const bagOut = interpolate(frame, [et - 6, et], [0, 1], clamp);
  const netG = interpolate(frame, [net, net + 5], [0, 1], clamp);
  const unitG = frame >= gr ? 0.75 + 0.25 * Math.sin((frame - gr) / 4) : 0;
  const unitPunch = frame >= gr ? 1 + 0.06 * Math.sin(Math.min(1, (frame - gr) / 8) * Math.PI) : 1;
  const rows = useSpring(et, {damping: 13, stiffness: 200});
  const k = [useSpring(net, {damping: 7, stiffness: 300, mass: 0.5}), useSpring(gr, {damping: 7, stiffness: 300, mass: 0.5}), useSpring(chf, {damping: 7, stiffness: 300, mass: 0.5})];
  const diff = useSpring(chf + 4, {damping: 8, stiffness: 280, mass: 0.6});
  const mood = frame >= ment ? 'sad' : 'smirk';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 540px 760px, rgba(34,197,94,0.16), rgba(34,197,94,0) 700px)', opacity: tint}} />
      <div style={{position: 'absolute', left: 110, top: 400, transform: `translateY(${(1 - lab) * -600}px) scale(${unitPunch})`, transformOrigin: '50% 100%'}}>
        <ShelfLabel netGlow={netG} unitGlow={unitG} />
        <div style={{position: 'absolute', left: 300, top: 120}}>
          <CheckDot p={k[0]} size={60} />
        </div>
        <div style={{position: 'absolute', right: -24, bottom: 30}}>
          <CheckDot p={k[1]} size={64} />
        </div>
      </div>
      {/* "oublie la grosseur de l'emballage" */}
      {frame >= oub && bagOut < 1 && (
        <div style={{position: 'absolute', left: 540 - 130, top: 800, transform: `scale(${bagIn})`, opacity: 1 - bagOut}}>
          <ChipsBag w={260} detail="none" dim={xP * 0.5} />
          {xP > 0 && (
            <svg style={{position: 'absolute', left: -20, top: -10}} width={300} height={390} viewBox="0 0 300 390">
              <line x1="20" y1="20" x2={20 + 260 * xP} y2={20 + 350 * xP} stroke={C.red} strokeWidth={22} strokeLinecap="round" />
              {xP > 0.5 && <line x1="280" y1="20" x2={280 - 260 * (xP - 0.5) * 2} y2={20 + 350 * (xP - 0.5) * 2} stroke={C.red} strokeWidth={22} strokeLinecap="round" />}
            </svg>
          )}
        </div>
      )}
      {/* comparaison au prix / 100 g */}
      {frame >= et && (
        <div style={{position: 'absolute', left: 110, top: 790, width: 860, transform: `translateY(${(1 - rows) * 500}px)`, opacity: Math.min(1, rows * 1.5)}}>
          {[
            {lbl: 'AVANT · 200 g', v: '2,00', col: C.white, d: 0},
            {lbl: 'MAINTENANT · 185 g', v: '2,16', col: C.red, d: 6},
          ].map((r, i) => (
            <div key={i} style={{...cardStyle, position: 'relative', height: 140, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', border: i && frame >= chf ? `3px solid ${C.green}` : cardStyle.border}}>
              <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 28, letterSpacing: 2, color: 'rgba(255,255,255,0.7)'}}>{r.lbl}</span>
              <span style={{display: 'flex', alignItems: 'baseline', gap: 8}}>
                <Odometer from="0,00" to={r.v} start={et + 4 + r.d} dur={16} size={68} color={r.col} />
                <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 30, color: 'rgba(255,255,255,0.6)'}}>$ / 100 g</span>
              </span>
            </div>
          ))}
          <div style={{position: 'absolute', right: -20, top: 150}}>
            <CheckDot p={k[2]} size={64} />
          </div>
          {frame >= chf + 4 && (
            <div style={{position: 'absolute', left: 290, top: 128, transform: `scale(${diff}) rotate(-6deg)`, padding: '4px 14px', borderRadius: 10, background: C.yellow, color: '#0A0A0A', fontFamily: MONO, fontWeight: 800, fontSize: 30, whiteSpace: 'nowrap'}}>+8 % EN CACHETTE</div>
          )}
        </div>
      )}
      <Waiter x={30} y={1100} enter={cashier} mood={mood} sweatAt={ment} size={170} outfit="cashier" />
      <Particles at={net} x={420} y={560} seed="p1" n={20} colors={[C.green, '#ffffff']} speed={0.5} />
      <Particles at={gr} x={950} y={670} seed="p2" n={24} colors={[C.green, C.yellow, '#ffffff']} speed={0.6} />
      <Particles at={chf} x={950} y={1020} seed="p3" n={24} colors={[C.green, '#ffffff']} speed={0.6} />
      <Flash at={1} color={C.green} peak={0.22} len={8} />
      <Flash at={gr} color={C.yellow} peak={0.12} len={5} />
    </AbsoluteFill>
  );
};

/* ================================================================== 6. FIN EN BOUCLE */
export const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const det = ef('cta', 'detail');
  const arr = ef('cta', 'arrow');
  const btn = ef('cta', 'btn');
  const tap = ef('cta', 'tap');
  const cal = ef('cta', 'cal');
  const mo = ef('cta', 'morph');
  const flash = interpolate(frame, [det, det + 3, det + 16, det + 22], [0, 1, 1, 0], clamp);
  const a = useSpring(arr, {damping: 9, stiffness: 240});
  const bounce = frame >= arr ? -Math.abs(Math.sin((frame - arr) / 4)) * 40 : 0;
  const b = useSpring(btn, {damping: 11, stiffness: 220});
  const done = frame >= tap + 1;
  const squish = interpolate(frame, [tap - 1, tap + 1, tap + 6], [1, 0.9, 1], clamp);
  const calP = useSpring(cal, {damping: 10, stiffness: 240});
  const page = Math.min(7, Math.max(1, Math.floor((frame - cal) / 3) + 1));
  const out = interpolate(frame, [mo - 4, mo + 2], [1, 0], clamp);
  const back = interpolate(frame, [mo, mo + 9], [0, 1], {...clamp, easing: Easing.bezier(0.1, 0.8, 0.2, 1)});
  const cur = {x: 980 + (640 - 980) * interpolate(frame, [btn + 6, tap - 1], [0, 1], {...clamp, easing: ease}), y: 1500 + (1130 - 1500) * interpolate(frame, [btn + 6, tap - 1], [0, 1], {...clamp, easing: ease})};
  const curOp = interpolate(frame, [btn + 6, btn + 10, tap + 10, tap + 16], [0, 1, 1, 0], clamp);
  const dim = frame < mo ? 1 : 1 - back;
  return (
    <AbsoluteFill>
      {/* l'image du début, floue et sombre : on ne montre pas le détail en clair */}
      <AbsoluteFill style={{transform: frame >= mo ? `scale(${1.12 - 0.12 * back})` : 'scale(1.12)', filter: dim > 0.01 ? `blur(${6 * dim}px) brightness(${1 - 0.6 * dim})` : undefined, transformOrigin: '540px 800px'}}>
        <HeroBag detail="full" />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: out}}>
        {flash > 0 && (
          <div style={{...centerAt(700), opacity: flash, filter: 'blur(9px)'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 26, fontFamily: MONO, fontWeight: 800, fontSize: 110}}>
              <span style={{color: C.white, textDecoration: 'line-through'}}>200 g</span>
              <span style={{color: C.yellow}}>→</span>
              <span style={{color: C.red}}>185 g</span>
            </div>
          </div>
        )}
        {frame >= arr && (
          <div style={{...centerAt(820 + bounce), transform: `translateY(-50%) scale(${a})`}}>
            <svg width={150} height={190} viewBox="0 0 24 30">
              <path d="M12 28 V4 M3 12 L12 3 L21 12" fill="none" stroke={C.yellow} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
        {frame >= btn && (
          <div style={{...centerAt(1140), transform: `translateY(-50%) scale(${(0.5 + 0.5 * b) * squish})`, opacity: Math.min(1, b * 1.5)}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '24px 54px', borderRadius: 999, background: done ? '#1A1A1A' : C.red, border: done ? `3px solid ${C.green}` : '3px solid rgba(255,255,255,0.15)', boxShadow: done ? '0 0 50px rgba(34,197,94,0.3)' : '0 20px 70px rgba(255,59,59,0.45)', fontFamily: INTER, fontWeight: 900, fontSize: 56, color: done ? C.green : '#FFFFFF'}}>
              {done ? '✓ ABONNÉ' : '+ ABONNE-TOI'}
            </div>
          </div>
        )}
        {frame >= cal && (
          <div style={{position: 'absolute', left: 800, top: 960, transform: `scale(${calP}) rotate(8deg)`}}>
            <div style={{width: 150, height: 150, borderRadius: 22, background: '#F5F5F5', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.5)'}}>
              <div style={{height: 40, background: C.red, color: '#fff', fontFamily: MONO, fontWeight: 800, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>JOUR</div>
              <div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 900, fontSize: 80, color: '#111'}}>{page}</div>
            </div>
          </div>
        )}
        <Ripple at={tap} x={cur.x} y={cur.y} color={C.green} />
        {frame >= btn + 6 && frame < tap + 16 && <Cursor x={cur.x} y={cur.y} press={interpolate(frame, [tap - 1, tap, tap + 4], [0, 1, 0], clamp)} opacity={curOp} />}
      </AbsoluteFill>
      <Flash at={det} color={C.yellow} peak={0.15} len={5} />
    </AbsoluteFill>
  );
};

export {f};
