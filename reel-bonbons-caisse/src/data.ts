import timings from './timings.json';
import cues from './cues.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const C = {
  bg: '#0A0A0A',
  yellow: '#FFE600',
  red: '#FF3B3B',
  green: '#22C55E',
  white: '#F5F5F5',
  cream: '#F3EADB',
  ink: '#2A211B',
  muted: '#8C7B6B',
  gold: '#C9A24B',
  gray: '#8A8A8A',
};
// en-tête sans numéro de série : les vidéos se publient dans n'importe quel ordre
export const SERIES = {label: 'PIÈGES DES MARQUES', title: 'Les bonbons à la caisse'};
export const PRICE_Y = 720; // centre vertical du prix "héros" (hook + CTA => boucle parfaite)

export type SceneId = 'hook' | 'piege' | 'pourquoi' | 'autres' | 'parade' | 'cta';
export const f = (s: number) => Math.round(s * FPS);
export const TOTAL_FRAMES = Math.ceil(timings.total * FPS);

export const SCENES = timings.scenes.map((s, i, arr) => {
  const from = f(s.start);
  const to = i < arr.length - 1 ? f(arr[i + 1].start) : TOTAL_FRAMES;
  return {...s, id: s.id as SceneId, from, dur: to - from};
});
export const scene = (id: SceneId) => SCENES.find((s) => s.id === id)!;

type Ev = Record<SceneId, Record<string, number>>;
export const EV = cues.ev as unknown as Ev;
export const CASCADE_STEP = cues.cascadeStep as number;
export const FALL = cues.fall as number;
/** frame (relative à la scène) d'un événement */
export const ef = (id: SceneId, name: string) => f(EV[id][name]);
export const VOICE_OVERRIDE = timings.voiceOverride;
