// Télécharge les woff2 référencés par @remotion/google-fonts (Inter 600/900, JetBrains Mono 800)
import {getInfo as inter} from '@remotion/google-fonts/Inter';
import {getInfo as mono} from '@remotion/google-fonts/JetBrainsMono';
import {execFileSync} from 'node:child_process';
const want = [[inter(), ['600', '900'], 'Inter'], [mono(), ['800'], 'JetBrainsMono']];
const out = [];
for (const [info, weights, name] of want)
  for (const w of weights)
    for (const sub of ['latin', 'latin-ext']) {
      const url = info.fonts.normal[w][sub];
      const file = `${name}-${w}-${sub}.woff2`;
      execFileSync('curl', ['-sSfL', '-o', `public/fonts/${file}`, url]);
      out.push({family: name, weight: w, subset: sub, file, unicodeRange: info.unicodeRanges[sub]});
    }
import fs from 'node:fs';
fs.writeFileSync('src/fonts.json', JSON.stringify(out, null, 1));
console.log(out.map((o) => o.file).join('\n'));
