import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {SCENES, ef, scene, SceneId} from './data';
import {Background, Captions, Grain, Header, SceneIn, Shake, ShakeEv, Vignette, buildCaptions} from './fx';
import {Cta, Hook, Parade, Partout, Piege, Pourquoi} from './scenes';

const COMP: Record<SceneId, React.FC> = {hook: Hook, piege: Piege, pourquoi: Pourquoi, partout: Partout, parade: Parade, cta: Cta};

const abs = (id: SceneId, ev: string) => scene(id).from + ef(id, ev);
const SHAKES: ShakeEv[] = [
  {at: abs('hook', 'shatter'), amp: 30, decay: 6},
  {at: abs('piege', 'stamp'), amp: 38, decay: 6},
  {at: abs('pourquoi', 'land'), amp: 7, decay: 4},
  {at: abs('pourquoi', 'cross'), amp: 18, decay: 5},
  ...['c1', 'c2', 'c3', 'c4'].map((k) => ({at: abs('partout', k), amp: 11, decay: 4})),
  {at: abs('parade', 'r1'), amp: 7, decay: 4},
  {at: abs('parade', 'r2'), amp: 7, decay: 4},
  {at: abs('cta', 'tap'), amp: 5, decay: 4},
  {at: abs('cta', 'morph'), amp: 9, decay: 4},
];
const CAPS = buildCaptions(abs('cta', 'glitch') + 8);

export const Reel: React.FC = () => (
  <AbsoluteFill style={{background: '#0A0A0A'}}>
    <Background />
    <Shake events={SHAKES}>
      {SCENES.map((s) => {
        const Comp = COMP[s.id];
        return (
          <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
            <SceneIn skip={s.id === 'hook'}>
              <Comp />
            </SceneIn>
          </Sequence>
        );
      })}
    </Shake>
    <Vignette />
    <Header />
    <Captions caps={CAPS} />
    <Grain />
    <Audio src={staticFile('mix.wav')} />
  </AbsoluteFill>
);
