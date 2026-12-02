import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {SCENES, ef, f, scene, SceneId} from './data';
import {Background, Captions, Grain, Header, Shake, ShakeEv, Vignette, buildCaptions, clamp} from './fx';
import {TrapCounter} from './kit';
import {Autres, Cta, Hook, Parade, Piege, Pourquoi} from './scenes';

const COMP: Record<SceneId, React.FC> = {hook: Hook, piege: Piege, pourquoi: Pourquoi, autres: Autres, parade: Parade, cta: Cta};
const abs = (id: SceneId, ev: string) => scene(id).from + ef(id, ev);

/* ---------------- transitions avec caractère */
type Tr = 'none' | 'whipL' | 'whipR' | 'zoomThrough' | 'page';
const TRANS: Record<SceneId, Tr> = {hook: 'none', piege: 'whipR', pourquoi: 'zoomThrough', autres: 'page', parade: 'whipL', cta: 'zoomThrough'};
const Enter: React.FC<{tr: Tr; children: React.ReactNode}> = ({tr, children}) => {
  const frame = useCurrentFrame();
  if (tr === 'none') return <AbsoluteFill>{children}</AbsoluteFill>;
  const p = interpolate(frame, [0, 7], [0, 1], {...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1)});
  if (p >= 1) return <AbsoluteFill>{children}</AbsoluteFill>;
  let style: React.CSSProperties = {};
  if (tr === 'whipL' || tr === 'whipR') {
    const dir = tr === 'whipL' ? -1 : 1;
    style = {transform: `translateX(${dir * 1080 * (1 - p)}px) skewX(${dir * -10 * (1 - p)}deg)`, filter: `blur(${(1 - p) * 30}px)`};
  } else if (tr === 'zoomThrough') {
    style = {transform: `scale(${2.4 - 1.4 * p})`, filter: `blur(${(1 - p) * 24}px)`, opacity: 0.2 + 0.8 * p};
  } else if (tr === 'page') {
    style = {transform: `perspective(1800px) rotateY(${(1 - p) * 75}deg)`, transformOrigin: '100% 50%', opacity: 0.3 + 0.7 * p};
  }
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/* ---------------- caméra vivante : punch-in à chaque phrase */
const ZOOMS = [1.0, 1.07, 1.12, 1.04, 1.1, 1.05];
const MORPH = abs('cta', 'morph');
const PUNCHES = SCENES.flatMap((s) => s.chunks.map((c) => s.from + f(c.t)));
const zoomAt = (frame: number) => {
  if (frame >= MORPH) return 1;
  let i = -1;
  for (let k = 0; k < PUNCHES.length; k++) if (frame >= PUNCHES[k]) i = k;
  if (i < 0) return 1;
  const cur = ZOOMS[i % ZOOMS.length];
  const prev = i === 0 ? 1 : ZOOMS[(i - 1) % ZOOMS.length];
  return interpolate(frame, [PUNCHES[i], PUNCHES[i] + 5], [prev, cur], {...clamp, easing: Easing.bezier(0.2, 0.9, 0.3, 1)});
};
const Camera: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const z = frame >= MORPH - 6 ? interpolate(frame, [MORPH - 6, MORPH], [zoomAt(MORPH - 7), 1], clamp) : zoomAt(frame);
  return <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: '540px 800px'}}>{children}</AbsoluteFill>;
};

const SHAKES: ShakeEv[] = [
  {at: abs('hook', 'kid'), amp: 26, decay: 6},
  {at: abs('hook', 'prevu'), amp: 14, decay: 5},
  {at: abs('piege', 'kidEye'), amp: 6, decay: 4},
  {at: abs('piege', 'stamp'), amp: 34, decay: 6},
  {at: abs('piege', 'pire'), amp: 22, decay: 6},
  {at: abs('pourquoi', 'demande'), amp: 8, decay: 4},
  {at: abs('pourquoi', 'wtf'), amp: 20, decay: 5},
  {at: abs('pourquoi', 'interdit'), amp: 30, decay: 6},
  {at: scene('autres').from + 5, amp: 16, decay: 5},
  {at: abs('autres', 'mascot'), amp: 8, decay: 4},
  {at: abs('autres', 'serp'), amp: 20, decay: 6},
  {at: abs('autres', 'voit'), amp: 6, decay: 4},
  ...['check1', 'check2', 'check3'].map((k) => ({at: abs('parade', k), amp: 7, decay: 4})),
  {at: abs('cta', 'tap'), amp: 5, decay: 4},
];
const CAPS = buildCaptions(MORPH - 4);
const FILLS = [abs('piege', 'count1'), abs('autres', 'count2'), abs('autres', 'serp')];

export const Reel: React.FC = () => (
  <AbsoluteFill style={{background: '#0A0A0A'}}>
    <Background />
    <Shake events={SHAKES}>
      <Camera>
        {SCENES.map((s) => {
          const Comp = COMP[s.id];
          return (
            <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
              <Enter tr={TRANS[s.id]}>
                <Comp />
              </Enter>
            </Sequence>
          );
        })}
      </Camera>
    </Shake>
    <Vignette />
    <Header />
    <TrapCounter fills={FILLS} reset={MORPH} greenFrom={scene('parade').from} />
    <Captions caps={CAPS} />
    <Grain />
    <Audio src={staticFile('mix.wav')} />
  </AbsoluteFill>
);
