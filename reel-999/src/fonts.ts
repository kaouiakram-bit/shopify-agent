// Polices Google (Inter 600/900, JetBrains Mono 800) servies localement depuis public/fonts.
// Fichiers téléchargés depuis les URLs de @remotion/google-fonts (scripts/fetch_fonts.mjs) :
// le rendu ne dépend plus du réseau.
import {continueRender, delayRender, staticFile} from 'remotion';
import fonts from './fonts.json';

export const INTER = 'Inter';
export const MONO = 'JetBrains Mono';

const handle = delayRender('Chargement des polices');
const faces = fonts.map((ft) => {
  const family = ft.family === 'Inter' ? INTER : MONO;
  // Inter est une police variable (même fichier pour 600 et 900) -> plage de graisses
  const weight = ft.family === 'Inter' ? '100 900' : ft.weight;
  return new FontFace(family, `url(${staticFile(`fonts/${ft.file}`)}) format('woff2')`, {weight, unicodeRange: ft.unicodeRange});
});
Promise.all(faces.map((fc) => fc.load().then((l) => (document.fonts as unknown as Set<FontFace>).add(l))))
  .then(() => continueRender(handle))
  .catch((e) => {
    console.error(e);
    continueRender(handle);
  });
