// Télécharge les woff2 référencés par @remotion/google-fonts -> public/fonts + src/fonts.json
// Inter 600/900, JetBrains Mono 800, Playfair Display 700 (normal + italique)
import {getInfo as inter} from '@remotion/google-fonts/Inter';
import {getInfo as mono} from '@remotion/google-fonts/JetBrainsMono';
import {getInfo as playfair} from '@remotion/google-fonts/PlayfairDisplay';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const want = [
  [inter(), 'normal', ['600', '900'], 'Inter'],
  [mono(), 'normal', ['800'], 'JetBrainsMono'],
  [playfair(), 'normal', ['700'], 'PlayfairDisplay'],
  [playfair(), 'italic', ['500'], 'PlayfairDisplay'],
];
const out = [];
fs.mkdirSync('public/fonts', {recursive: true});
for (const [info, style, weights, name] of want)
  for (const w of weights)
    for (const sub of ['latin', 'latin-ext']) {
      const url = info.fonts[style][w][sub];
      const file = `${name}-${style}-${w}-${sub}.woff2`;
      execFileSync('curl', ['-sSfL', '-o', `public/fonts/${file}`, url]);
      out.push({family: name, style, weight: w, subset: sub, file, unicodeRange: info.unicodeRanges[sub]});
    }
fs.writeFileSync('src/fonts.json', JSON.stringify(out, null, 1));
console.log(out.map((o) => o.file).join('\n'));
