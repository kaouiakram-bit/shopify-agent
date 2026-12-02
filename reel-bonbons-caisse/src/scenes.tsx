import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, Easing} from 'remotion';
import {C, ef, f, scene} from './data';
import {INTER, MONO, Particles, Flash, Cursor, Ripple, cardStyle, clamp, ease, easeIn, useSpring} from './fx';
import {Confetti, Waiter} from './kit';
import {Adult, Battery, BubbleIcon, CandyRack, CerealShelf, CheckoutScene, DoorIcon, EyeIcon, EyeLine, HandIcon, IconCircle, Kid, ListIcon, RegisterIcon} from './decor';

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

/** tampon PIÉGÉ (s'écrase pile sur la frame `at`) */
const Stamp: React.FC<{at: number; y: number; text?: string; color?: string}> = ({at, y, text = 'PIÉGÉ', color = C.red}) => {
  const frame = useCurrentFrame();
  const sIn = interpolate(frame, [at - 4, at], [0, 1], {...clamp, easing: easeIn});
  const settle = useSpring(at, {damping: 8, stiffness: 300});
  if (frame < at - 4) return null;
  const sc = frame < at ? 3 - 2.06 * sIn : 0.94 + 0.06 * settle;
  return (
    <div style={{...centerAt(y), transform: `translateY(-50%) rotate(-9deg) scale(${sc})`, opacity: sIn}}>
      <div
        style={{
          padding: '2px 40px 10px',
          border: `12px solid ${color}`,
          borderRadius: 26,
          boxShadow: `0 0 0 6px rgba(10,10,10,0.85), 0 0 0 12px ${color}, 0 30px 100px rgba(255,59,59,0.45)`,
          fontFamily: INTER,
          fontWeight: 900,
          fontSize: 150,
          letterSpacing: 8,
          color,
          background: 'rgba(10,10,10,0.55)',
          filter: 'url(#rough)',
        }}
      >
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

/** compteur géant 1/3 + boucle ouverte "le troisième est le pire" */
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

/* ================================================================== 1. HOOK */
const RACK_C = {x: 280, y: 1010};
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const kid = ef('hook', 'kid');
  const zr = ef('hook', 'zoomRack');
  const has = ef('hook', 'hasard');
  const pre = ef('hook', 'prevu');
  const z = interpolate(frame, [zr, zr + 8], [0, 1], {...clamp, easing: Easing.bezier(0.2, 0.9, 0.3, 1)});
  const bubble = useSpring(kid + 2, {damping: 8, stiffness: 260, mass: 0.6});
  const ring = interpolate(frame, [has, has + 8], [0, 1], {...clamp, easing: ease});
  const bp = interpolate(frame, [pre, pre + 6], [0, 1], clamp);
  const dim = interpolate(frame, [pre, pre + 4], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${1 + 0.45 * z})`, transformOrigin: `${RACK_C.x}px ${RACK_C.y}px`}}>
        <CheckoutScene dim={dim * 0.6} banner={1 - z} />
        <Kid x={520} y={830} h={400} mood="cry" arms="up" enter={kid} />
        {/* contour rouge : "pas un hasard" */}
        {ring > 0 && (
          <div style={{position: 'absolute', left: 90, top: 740, width: 380, height: 510, borderRadius: 22, border: `7px solid ${C.red}`, opacity: ring * (0.7 + 0.3 * Math.sin(frame / 3)), transform: `scale(${1.15 - 0.15 * ring})`, boxShadow: `0 0 40px ${C.red}`}} />
        )}
      </AbsoluteFill>
      {frame >= kid + 2 && (
          <div style={{position: 'absolute', left: 300, top: 640, transform: `scale(${bubble}) rotate(${(1 - bubble) * 10 - 3}deg)`, transformOrigin: '60% 100%'}}>
            <div style={{padding: '16px 26px', borderRadius: 26, background: '#FFFFFF', fontFamily: INTER, fontWeight: 900, fontSize: 40, color: C.red, boxShadow: '0 20px 50px rgba(0,0,0,0.5)', whiteSpace: 'nowrap'}}>
              JE VEUX DES BONBONS !
            </div>
            <div style={{position: 'absolute', left: 290, bottom: -22, width: 0, height: 0, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: '26px solid #FFFFFF'}} />
          </div>
        )}
      {/* "C'est prévu" : le plan du magasin apparaît */}
      {bp > 0 && (
        <AbsoluteFill style={{opacity: bp}}>
          <AbsoluteFill
            style={{
              backgroundImage: 'linear-gradient(rgba(56,189,248,0.22) 2px, transparent 2px), linear-gradient(90deg, rgba(56,189,248,0.22) 2px, transparent 2px)',
              backgroundSize: '60px 60px',
              backgroundColor: 'rgba(8,47,73,0.45)',
            }}
          />
          <svg style={{position: 'absolute', inset: 0}} width={1080} height={1920}>
            {[
              [100, 1240, 980, 1240],
              [80, 600, 80, 1240],
              [500, 600, 500, 1240],
              [80, 600, 1000, 600],
            ].map(([x1, y1, x2, y2], i) => {
              const len = Math.hypot(x2 - x1, y2 - y1);
              const d = interpolate(frame, [pre + i * 2, pre + i * 2 + 10], [len, 0], clamp);
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E0F2FE" strokeWidth={4} strokeDasharray={`${len}`} strokeDashoffset={d} />;
            })}
          </svg>
          <div style={{...centerAt(560), transform: `translateY(-50%) scale(${0.8 + 0.2 * bp})`}}>
            <div style={{padding: '10px 26px', border: '4px solid #E0F2FE', borderRadius: 12, fontFamily: MONO, fontWeight: 800, fontSize: 44, letterSpacing: 8, color: '#E0F2FE', background: 'rgba(8,47,73,0.8)'}}>PLAN DU MAGASIN</div>
          </div>
        </AbsoluteFill>
      )}
      <Flash at={kid} color={C.red} peak={0.22} len={7} />
      <Flash at={pre} color="#38BDF8" peak={0.3} len={7} />
    </AbsoluteFill>
  );
};

/* ================================================================== 2. LE PIÈGE */
const FLOOR = 1230;
export const Piege: React.FC = () => {
  const frame = useCurrentFrame();
  const candy = ef('piege', 'candy');
  const ad = ef('piege', 'adult');
  const adE = ef('piege', 'adultEye');
  const kIn = ef('piege', 'kidIn');
  const kE = ef('piege', 'kidEye');
  const wait = ef('piege', 'wait');
  const rien = ef('piege', 'rien');
  const wink = ef('piege', 'wink');
  const stamp = ef('piege', 'stamp');
  const frz = ef('piege', 'freeze');
  const slots = ef('piege', 'slots');
  const pire = ef('piege', 'pire');
  const adP = useSpring(ad, {damping: 14, stiffness: 170});
  const adLine = interpolate(frame, [adE, adE + 8], [0, 1], {...clamp, easing: ease});
  const kLine = interpolate(frame, [kE, kE + 8], [0, 1], {...clamp, easing: ease});
  const glow = frame >= kE ? 0.6 + 0.4 * Math.sin((frame - kE) / 3) : 0;
  const timerP = useSpring(wait, {damping: 10, stiffness: 240});
  const secs = Math.floor(interpolate(frame, [wait, stamp], [0, 252], clamp));
  const fz = interpolate(frame, [frz, frz + 6], [0, 1], clamp);
  const push = interpolate(frame, [frz, pire], [1, 1.07], {...clamp, easing: Easing.inOut(Easing.quad)});
  const look = frame >= wait ? -1 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{filter: fz > 0 ? `grayscale(${0.85 * fz}) brightness(${1 - 0.5 * fz})` : undefined, transform: `scale(${push})`}}>
        <div style={{position: 'absolute', left: 60, right: 60, top: FLOOR, height: 3, background: 'rgba(255,255,255,0.2)'}} />
        <CandyRack x={330} y={790} w={400} h={440} popAt={candy} glow={glow} />
        {frame >= ad && (
          <div style={{transform: `translateX(${(1 - adP) * -500}px)`}}>
            <Adult x={110} y={FLOOR - 720} h={720} />
          </div>
        )}
        <EyeLine y={FLOOR - 720 + 86} x0={190} x1={1000} p={adLine} color="#A1A1AA" label="TES YEUX" labelX={760} />
        {adLine > 0.6 && (
          <div style={{position: 'absolute', left: 520, top: FLOOR - 720 + 40, fontFamily: INTER, fontWeight: 900, fontSize: 80, color: C.red, opacity: interpolate(frame, [adE + 4, adE + 8], [0, 1], clamp)}}>✕</div>
        )}
        <Kid x={770} y={FLOOR - 420} h={420} mood={frame >= rien ? 'want' : 'neutral'} look={look} enter={kIn} />
        <EyeLine y={FLOOR - 420 + 62} x0={300} x1={880} p={kLine} color={C.yellow} label="SES YEUX" labelX={310} />
        {/* attente qui s'éternise */}
        {frame >= wait && (
          <div style={{position: 'absolute', left: 790, top: 650, transform: `scale(${timerP})`, padding: '10px 20px', borderRadius: 16, background: '#111', border: `3px solid ${C.yellow}`, fontFamily: MONO, fontWeight: 800, fontSize: 40, color: C.yellow}}>
            ⏱ {String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}
          </div>
        )}
        <Waiter x={30} y={1060} enter={rien - 4} mood="smirk" winkAt={wink} size={200} outfit="cashier" />
        <Stamp at={stamp} y={1000} />
      </AbsoluteFill>
      <Slots at={slots} pire={pire} />
      <Particles at={stamp} x={540} y={1000} seed="stp" n={34} colors={[C.red, '#FFFFFF', '#7a1f1f']} speed={1.1} />
      <Particles at={kE} x={530} y={FLOOR - 360} seed="kE" n={26} colors={[C.yellow, '#FFFFFF']} speed={0.6} />
      <Flash at={stamp} color={C.red} peak={0.3} len={9} />
      <Flash at={pire} color={C.red} peak={0.35} len={9} />
    </AbsoluteFill>
  );
};

/* ================================================================== 3. POURQUOI */
export const Pourquoi: React.FC = () => {
  const frame = useCurrentFrame();
  const voit = ef('pourquoi', 'voit');
  const veut = ef('pourquoi', 'veut');
  const dem = ef('pourquoi', 'demande');
  const toi = ef('pourquoi', 'toi');
  const fat = ef('pourquoi', 'fatigue');
  const oui = ef('pourquoi', 'oui');
  const eff = ef('pourquoi', 'efficace');
  const wtf = ef('pourquoi', 'wtf');
  const intd = ef('pourquoi', 'interdit');
  const mal = ef('pourquoi', 'malbouffe');
  const mag = ef('pourquoi', 'magasins');
  const i1 = useSpring(voit, {damping: 8, stiffness: 260});
  const i2 = useSpring(veut, {damping: 8, stiffness: 260});
  const i3 = useSpring(dem, {damping: 8, stiffness: 260});
  const batIn = useSpring(toi, {damping: 12, stiffness: 200});
  const bat = interpolate(frame, [fat, fat + 22], [1, 0.08], {...clamp, easing: Easing.in(Easing.quad)});
  const ouiP = useSpring(oui, {damping: 7, stiffness: 280, mass: 0.6});
  const part1Out = interpolate(frame, [eff, eff + 10], [0, 1], {...clamp, easing: ease});
  const tension = interpolate(frame, [eff, wtf], [1, 1.1], clamp);
  const inv = frame >= wtf && frame < wtf + 3;
  const doc = useSpring(wtf + 2, {damping: 12, stiffness: 200});
  const ban = interpolate(frame, [mal, mal + 8], [0, 1], {...clamp, easing: ease});
  const magP = useSpring(mag, {damping: 9, stiffness: 260});
  const arrow = (a: number) => (
    <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 60, color: 'rgba(255,255,255,0.5)', opacity: a}}>→</div>
  );
  return (
    <AbsoluteFill style={{filter: inv ? 'invert(1) hue-rotate(180deg)' : undefined}}>
      {frame < wtf + 4 && (
        <AbsoluteFill style={{opacity: 1 - part1Out * 0.75, transform: `scale(${tension})`, filter: part1Out > 0 ? `blur(${part1Out * 6}px)` : undefined}}>
          <div style={{position: 'absolute', top: 440, left: 0, width: 1080, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18}}>
            <IconCircle p={i1} color={C.yellow}>
              <EyeIcon c={C.yellow} />
            </IconCircle>
            {arrow(Math.min(1, i2))}
            <IconCircle p={i2} color="#F472B6">
              <HandIcon c="#F472B6" />
            </IconCircle>
            {arrow(Math.min(1, i3))}
            <IconCircle p={i3} color={C.red}>
              <BubbleIcon c={C.red} />
            </IconCircle>
          </div>
          <div style={{position: 'absolute', top: 650, left: 0, width: 1080, display: 'flex', justifyContent: 'center', gap: 152, fontFamily: MONO, fontWeight: 800, fontSize: 26, letterSpacing: 3, color: 'rgba(255,255,255,0.7)'}}>
            <span style={{opacity: Math.min(1, i1)}}>IL VOIT</span>
            <span style={{opacity: Math.min(1, i2)}}>IL VEUT</span>
            <span style={{opacity: Math.min(1, i3)}}>IL DEMANDE</span>
          </div>
          {frame >= toi && (
            <div style={{position: 'absolute', top: 780, left: 0, width: 1080, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: batIn, transform: `translateY(${(1 - batIn) * 80}px)`}}>
              <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 30, letterSpacing: 4, color: 'rgba(255,255,255,0.75)'}}>TA PATIENCE</span>
              <Battery v={bat} />
            </div>
          )}
          {frame >= oui && (
            <div style={{...centerAt(1130), transform: `translateY(-50%) scale(${ouiP}) rotate(${(1 - ouiP) * -14 - 4}deg)`}}>
              <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 130, color: C.green, textShadow: '0 0 60px rgba(34,197,94,0.5)'}}>« OUI… »</span>
            </div>
          )}
        </AbsoluteFill>
      )}
      {/* moment WTF : c'est tellement efficace que c'est interdit ailleurs */}
      {frame >= wtf && (
        <div style={{...centerAt(800), transform: `translateY(-50%) scale(${doc}) rotate(${(1 - doc) * 6}deg)`}}>
          <div style={{width: 820, borderRadius: 22, background: '#F5F1E8', padding: '40px 50px', boxShadow: '0 40px 100px rgba(0,0,0,0.7)', position: 'relative'}}>
            <div style={{fontFamily: MONO, fontWeight: 800, fontSize: 24, letterSpacing: 4, color: '#6B6255'}}>RÈGLEMENT · EN VIGUEUR DEPUIS OCT. 2022</div>
            <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 92, color: '#1A1A1A', marginTop: 6}}>ANGLETERRE</div>
            <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 36, color: '#3B3226', marginTop: 6}}>Malbouffe près des caisses</div>
            <div style={{marginTop: 26, display: 'flex', alignItems: 'center', gap: 30}}>
              <div style={{position: 'relative', width: 180, height: 180}}>
                <svg style={{position: 'absolute', inset: 30}} width={120} height={120} viewBox="0 0 120 120">
                  {[[30, 40, '#FF3B3B'], [80, 50, '#FFE600'], [52, 86, '#38BDF8']].map(([cx, cy, col], i) => (
                    <g key={i} transform={`translate(${cx} ${cy}) rotate(${-20 + i * 25})`}>
                      <path d="M-30 -10 L-16 0 L-30 10 Z M30 -10 L16 0 L30 10 Z" fill={col as string} opacity={0.8} />
                      <ellipse cx="0" cy="0" rx="17" ry="13" fill={col as string} />
                    </g>
                  ))}
                </svg>
                {ban > 0 && (
                  <svg style={{position: 'absolute', inset: 0}} width={180} height={180} viewBox="0 0 180 180">
                    <circle cx="90" cy="90" r="78" fill="none" stroke={C.red} strokeWidth={14} strokeDasharray={490} strokeDashoffset={490 * (1 - ban)} />
                    {ban > 0.6 && <line x1="35" y1="145" x2="145" y2="35" stroke={C.red} strokeWidth={14} strokeLinecap="round" />}
                  </svg>
                )}
              </div>
              {frame >= mag && (
                <div style={{transform: `scale(${magP})`, padding: '12px 20px', borderRadius: 12, background: '#1A1A1A', color: C.white, fontFamily: MONO, fontWeight: 800, fontSize: 30, letterSpacing: 2}}>
                  GRANDS MAGASINS
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {frame >= wtf && <Stamp at={intd} y={1150} text="INTERDIT" />}
      <Flash at={wtf} color="#FFFFFF" peak={0.35} len={5} />
      <Flash at={intd} color={C.red} peak={0.25} len={7} />
      <Particles at={oui} x={540} y={1130} seed="oui" n={28} colors={[C.green, '#ffffff']} speed={0.6} />
    </AbsoluteFill>
  );
};

/* ================================================================== 4. LES AUTRES PIÈGES */
// carte de la file en serpentin (vue de dessus)
const ROWS = [540, 720, 900, 1080];
const PX0 = 200;
const PX1 = 880;
const PATH: [number, number][] = [];
ROWS.forEach((y, i) => {
  const a: [number, number] = [i % 2 ? PX1 : PX0, y];
  const b: [number, number] = [i % 2 ? PX0 : PX1, y];
  PATH.push(a, b);
});
const segLen = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
const TOTAL_LEN = segLen.reduce((a, b) => a + b, 0);
const along = (d: number): [number, number] => {
  let acc = 0;
  for (let i = 0; i < segLen.length; i++) {
    if (d <= acc + segLen[i]) {
      const t = (d - acc) / segLen[i];
      return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * t, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * t];
    }
    acc += segLen[i];
  }
  return PATH[PATH.length - 1];
};
const RACKS = ROWS.flatMap((y, r) => [0, 1, 2, 3].flatMap((k) => [-1, 1].map((side) => ({x: PX0 + 60 + k * 170, y: y + side * 58, r, k, side}))));

export const Autres: React.FC = () => {
  const frame = useCurrentFrame();
  const cer = ef('autres', 'cereal');
  const masc = ef('autres', 'mascot');
  const bas = ef('autres', 'bas');
  const spot = ef('autres', 'spot');
  const serp = ef('autres', 'serp');
  const bord = ef('autres', 'bordee');
  const plus = ef('autres', 'plus');
  const voit = ef('autres', 'voit');
  const n2 = useSpring(2, {damping: 8, stiffness: 240, mass: 0.8});
  const n2sq = squash(frame - 5, 1.4);
  const n2out = interpolate(frame, [cer - 4, cer + 3], [0, 1], {...clamp, easing: easeIn});
  const shelfIn = useSpring(cer, {damping: 14, stiffness: 180});
  const kidLine = interpolate(frame, [bas, bas + 8], [0, 1], {...clamp, easing: ease});
  const look = interpolate(frame, [bas, bas + 6], [0, 1], clamp);
  const spotO = interpolate(frame, [spot, spot + 5, serp - 1, serp + 2], [0, 1, 1, 0], clamp);
  const sX = 540 + Math.sin((frame - spot) / 5) * 300;
  const big3 = useSpring(serp, {damping: 7, stiffness: 260, mass: 0.7});
  const mapIn = bord - 8;
  const big3Out = interpolate(frame, [mapIn - 6, mapIn], [0, 1], clamp);
  const draw = interpolate(frame, [mapIn, mapIn + 14], [0, 1], {...clamp, easing: ease});
  const walk = interpolate(frame, [plus, voit + 8], [0, 0.78], {...clamp, easing: Easing.inOut(Easing.quad)});
  const [dx, dy] = along(walk * TOTAL_LEN);
  const seen = RACKS.filter((r) => {
    // un présentoir est "vu" quand le point passe à sa hauteur
    const rowStart = segLen.slice(0, r.r * 2).reduce((a, b) => a + b, 0) + (r.r > 0 ? 0 : 0);
    const xIn = r.r % 2 ? PX1 - r.x : r.x - PX0;
    return walk * TOTAL_LEN >= rowStart + xIn;
  }).length;
  const shown = frame < mapIn + 1 ? 0 : RACKS.filter((_, i) => frame >= bord + i * 0.6).length;
  return (
    <AbsoluteFill>
      {frame < cer + 4 && (
        <div style={{...centerAt(720), transform: `translateY(-50%) scale(${n2 * n2sq.sx * (1 + 1.5 * n2out)}, ${n2 * n2sq.sy * (1 + 1.5 * n2out)}) rotate(-4deg)`, opacity: 1 - n2out, filter: n2out > 0 ? `blur(${n2out * 20}px)` : undefined}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 110, color: C.white, letterSpacing: 6}}>PIÈGE</span>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 360, lineHeight: 0.9, color: C.red, textShadow: '0 0 90px rgba(255,59,59,0.5)'}}>2</span>
          </div>
        </div>
      )}
      {frame >= cer && frame < serp && (
        <AbsoluteFill style={{transform: `translateX(${(1 - shelfIn) * 1100}px) skewX(${(1 - shelfIn) * -10}deg)`}}>
          <div style={{position: 'absolute', left: 60, right: 60, top: FLOOR, height: 3, background: 'rgba(255,255,255,0.2)'}} />
          <CerealShelf popAt={masc} look={look} />
          <div style={{position: 'absolute', left: 170, top: 400, padding: '6px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.08)', fontFamily: MONO, fontWeight: 800, fontSize: 22, letterSpacing: 2, color: 'rgba(255,255,255,0.6)'}}>
            ↑ À HAUTEUR D'ADULTE
          </div>
          <Kid x={40} y={FLOOR - 420} h={420} mood={frame >= bas + 6 ? 'want' : 'neutral'} look={1} enter={bas - 6} />
          <EyeLine y={FLOOR - 420 + 62} x0={150} x1={930} p={kidLine} color={C.yellow} label="SES YEUX" labelX={700} />
        </AbsoluteFill>
      )}
      {spotO > 0 && <AbsoluteFill style={{background: `radial-gradient(circle at ${sX}px 760px, rgba(255,255,230,0.10) 0px, rgba(0,0,0,0.9) 230px)`, opacity: spotO}} />}
      {frame >= serp && big3Out < 1 && (
        <div style={{...centerAt(720), transform: `translateY(-50%) scale(${big3 * (1 - 0.4 * big3Out)}) rotate(${(1 - big3) * -12}deg)`, opacity: 1 - big3Out}}>
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 100, color: C.white, letterSpacing: 4}}>PIÈGE</span>
            <span style={{fontFamily: INTER, fontWeight: 900, fontSize: 300, lineHeight: 0.95, color: '#FFD54A', textShadow: '0 0 90px rgba(255,213,74,0.6)'}}>3/3</span>
          </div>
        </div>
      )}
      <Confetti at={serp} x={540} y={760} seed="gold" />
      {/* file en serpentin bordée de bonbons */}
      {frame >= mapIn && (
        <AbsoluteFill style={{opacity: Math.min(1, draw * 2)}}>
          <div style={{position: 'absolute', left: 100, top: 440, width: 880, height: 740, borderRadius: 30, background: 'rgba(255,255,255,0.03)', border: '2px solid rgba(255,255,255,0.08)'}} />
          <svg style={{position: 'absolute', inset: 0}} width={1080} height={1920}>
            <polyline
              points={PATH.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth={44}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={TOTAL_LEN}
              strokeDashoffset={TOTAL_LEN * (1 - draw)}
            />
            <polyline points={PATH.map((p) => p.join(',')).join(' ')} fill="none" stroke={C.yellow} strokeWidth={4} strokeDasharray="14 14" opacity={draw} />
          </svg>
          {RACKS.slice(0, shown).map((r, i) => {
            const t = frame - (bord + i * 0.6);
            const p = Math.min(1.12, Math.max(0, 1 - Math.exp(-t / 2.2) * Math.cos(t * 0.6)));
            return (
              <div key={i} style={{position: 'absolute', left: r.x - 38, top: r.y - 14, width: 76, height: 28, borderRadius: 6, background: ['#FF3B3B', '#FFE600', '#38BDF8', '#F472B6', '#22C55E', '#FB923C'][i % 6], transform: `scale(${p})`, boxShadow: '0 0 14px rgba(255,255,255,0.2)'}} />
            );
          })}
          <div style={{position: 'absolute', left: PX1 + 20, top: 1050, padding: '6px 12px', borderRadius: 8, background: C.green, fontFamily: MONO, fontWeight: 800, fontSize: 22, color: '#0A0A0A'}}>CAISSE</div>
          {frame >= plus && (
            <>
              <div style={{position: 'absolute', left: dx - 26, top: dy - 26, width: 52, height: 52, borderRadius: 26, background: '#A1A1AA', border: '4px solid #fff'}} />
              <div style={{position: 'absolute', left: dx + 8, top: dy + 2, width: 34, height: 34, borderRadius: 17, background: '#38BDF8', border: '4px solid #fff'}} />
            </>
          )}
          {frame >= plus && (
            <div style={{...centerAt(470)}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '10px 24px', borderRadius: 16, background: '#111', border: `3px solid ${frame >= voit ? C.red : C.yellow}`, boxShadow: frame >= voit ? `0 0 40px ${C.red}` : undefined}}>
                <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 26, letterSpacing: 3, color: 'rgba(255,255,255,0.8)'}}>BONBONS VUS</span>
                <span style={{fontFamily: MONO, fontWeight: 800, fontSize: 60, color: frame >= voit ? C.red : C.yellow, display: 'inline-block', minWidth: 74, textAlign: 'right'}}>{seen}</span>
              </div>
            </div>
          )}
        </AbsoluteFill>
      )}
      <Waiter x={30} y={1080} enter={plus} mood="flat" sweatAt={voit} size={190} outfit="cashier" />
      <Flash at={serp} color="#FFD54A" peak={0.35} len={10} />
      <Flash at={masc} color="#FB923C" peak={0.15} len={6} />
    </AbsoluteFill>
  );
};

/* ================================================================== 5. LA PARADE */
const TIPS = [
  {title: 'Une caisse sans bonbons', sub: 'si le magasin en a une', Icon: RegisterIcon},
  {title: 'Sa mission : tenir la liste', sub: 'il est occupé, pas tenté', Icon: ListIcon},
  {title: 'La règle, avant d’entrer', sub: 'pas de négociation à la caisse', Icon: DoorIcon},
];
export const Parade: React.FC = () => {
  const frame = useCurrentFrame();
  const tips = [ef('parade', 'tip1'), ef('parade', 'tip2'), ef('parade', 'tip3')];
  const checks = [ef('parade', 'check1'), ef('parade', 'check2'), ef('parade', 'check3')];
  const sub1 = ef('parade', 'sub1');
  const cashier = ef('parade', 'cashier');
  const tint = interpolate(frame, [0, 10], [0, 1], clamp);
  const mood = frame >= checks[2] ? 'sad' : frame >= checks[1] ? 'flat' : 'smirk';
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 540px 760px, rgba(34,197,94,0.16), rgba(34,197,94,0) 700px)', opacity: tint}} />
      {TIPS.map((tp, i) => {
        const at = tips[i];
        const ck = checks[i];
        const inP = useSpring(at, {damping: 12, stiffness: 220});
        const cP = useSpring(ck, {damping: 7, stiffness: 300, mass: 0.5});
        const sq = squash(frame - at - 4, 1);
        const done = frame >= ck;
        const subShow = i === 0 ? frame >= sub1 : frame >= at;
        if (frame < at) return null;
        return (
          <div
            key={i}
            style={{
              ...cardStyle,
              left: 110,
              top: 430 + i * 225,
              width: 860,
              height: 190,
              transform: `translateX(${(1 - inP) * 900}px) scale(${sq.sx}, ${sq.sy})`,
              border: `${done ? 3 : 1.5}px solid ${done ? C.green : 'rgba(255,255,255,0.09)'}`,
              boxShadow: `${cardStyle.boxShadow}${done ? ', 0 0 50px rgba(34,197,94,0.3)' : ''}`,
            }}
          >
            <div style={{position: 'absolute', left: 34, top: 40, width: 110, height: 110, borderRadius: 26, background: 'rgba(34,197,94,0.1)', border: '2px solid rgba(34,197,94,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <tp.Icon c={C.green} />
            </div>
            <div style={{position: 'absolute', left: 172, top: 42, right: 170}}>
              <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 38, color: C.white, lineHeight: 1.1}}>{tp.title}</div>
              <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 28, color: 'rgba(255,255,255,0.55)', marginTop: 10, opacity: subShow ? 1 : 0}}>{tp.sub}</div>
            </div>
            <div style={{position: 'absolute', right: 40, top: 45, width: 100, height: 100, borderRadius: 50, border: done ? 'none' : '4px dashed rgba(255,255,255,0.2)', background: done ? C.green : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${done ? cP : 1})`, boxShadow: done ? '0 0 40px rgba(34,197,94,0.6)' : undefined}}>
              {done && (
                <svg width={60} height={60} viewBox="0 0 24 24">
                  <path d="M4.5 12.5 L10 18 L19.5 6.5" fill="none" stroke="#0A0A0A" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
          </div>
        );
      })}
      {checks.map((c, i) => (
        <Particles key={i} at={c} x={880} y={525 + i * 225} seed={`ck${i}`} n={22} colors={[C.green, '#FFFFFF']} speed={0.55} />
      ))}
      <Waiter x={40} y={1090} enter={cashier} mood={mood} sweatAt={checks[2]} size={190} outfit="cashier" />
      <Flash at={1} color={C.green} peak={0.22} len={8} />
      {checks.map((c, i) => (
        <Flash key={i} at={c} color={C.green} peak={0.1} len={5} />
      ))}
    </AbsoluteFill>
  );
};

/* ================================================================== 6. FIN EN BOUCLE (détail caché + CTA) */
export const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const det = ef('cta', 'detail');
  const arr = ef('cta', 'arrow');
  const btn = ef('cta', 'btn');
  const tap = ef('cta', 'tap');
  const cal = ef('cta', 'cal');
  const mo = ef('cta', 'morph');
  const q = useSpring(det, {damping: 8, stiffness: 260});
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
  // le décor du début, assombri : on ne révèle pas le détail (on donne envie de revoir)
  const dim = frame < mo ? 1 : 1 - back;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: frame >= mo ? `scale(${1.12 - 0.12 * back})` : 'scale(1.12)', filter: frame >= mo && back < 1 ? `blur(${(1 - back) * 14}px)` : frame < mo ? 'blur(6px)' : undefined, transformOrigin: '540px 800px'}}>
        <CheckoutScene dim={dim} />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: out}}>
        {frame >= det && (
          <div style={{...centerAt(640), transform: `translateY(-50%) scale(${q}) rotate(${(1 - q) * 20}deg)`}}>
            <div style={{width: 200, height: 200, borderRadius: 100, border: `10px solid ${C.yellow}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: INTER, fontWeight: 900, fontSize: 130, color: C.yellow, background: 'rgba(10,10,10,0.6)', boxShadow: `0 0 60px rgba(255,230,0,0.5)`}}>?</div>
          </div>
        )}
        {frame >= arr && (
          <div style={{...centerAt(880 + bounce), transform: `translateY(-50%) scale(${a})`}}>
            <svg width={150} height={190} viewBox="0 0 24 30">
              <path d="M12 28 V4 M3 12 L12 3 L21 12" fill="none" stroke={C.yellow} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
        {frame >= btn && (
          <div style={{...centerAt(1140), transform: `translateY(-50%) scale(${(0.5 + 0.5 * b) * squish})`, opacity: Math.min(1, b * 1.5)}}>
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
        {/* "chaque jour" : calendrier qui défile (aucun sujet annoncé) */}
        {frame >= cal && (
          <div style={{position: 'absolute', left: 800, top: 980, transform: `scale(${calP}) rotate(8deg)`}}>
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

export {scene, f, random};
