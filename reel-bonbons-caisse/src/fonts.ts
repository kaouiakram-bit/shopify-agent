// Polices Google servies localement depuis public/fonts (téléchargées depuis les URLs de
// @remotion/google-fonts par scripts/fetch_fonts.mjs) : le rendu ne dépend pas du réseau.
import {continueRender, delayRender, staticFile} from 'remotion';
import fonts from './fonts.json';

export const INTER = 'Inter';
export const MONO = 'JetBrains Mono';
export const SERIF = 'Playfair Display';
const FAMILY: Record<string, string> = {Inter: INTER, JetBrainsMono: MONO, PlayfairDisplay: SERIF};

const handle = delayRender('Chargement des polices');
const faces = fonts.map((ft) => {
  // polices variables : plage de graisses complète
  const weight = ft.family === 'JetBrainsMono' ? ft.weight : '100 900';
  return new FontFace(FAMILY[ft.family], `url(${staticFile(`fonts/${ft.file}`)}) format('woff2')`, {
    weight,
    style: ft.style,
    unicodeRange: ft.unicodeRange,
  });
});
Promise.all(faces.map((fc) => fc.load().then((l) => (document.fonts as unknown as Set<FontFace>).add(l))))
  .then(() => continueRender(handle))
  .catch((e) => {
    console.error(e);
    continueRender(handle);
  });
