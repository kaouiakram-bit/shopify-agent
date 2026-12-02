# reel-shrinkflation — La réduflation : même prix, moins de produit

Pipeline complet, 100 % reproductible :

```bash
pip install edge-tts pyloudnorm scipy numpy pillow
npm install
python3 scripts/gen_voice.py     # voix off scène par scène (fr-CA-ThierryNeural, +8 %) + timing mot à mot -> src/timings.json
python3 scripts/build_audio.py   # SFX + musique générés en code, cues partagés (src/cues.json), mix -14 LUFS -> public/mix.wav
node scripts/fetch_fonts.mjs     # polices Google (Inter 600/900, JetBrains Mono 800) servies localement
REMOTION_BROWSER=/chemin/vers/chrome-headless-shell npx remotion render Reel out/master.mp4
```

- `script.json` : texte par scène, champ `voix` (en toutes lettres) et `ecran` (chiffres affichés).
- `public/voix.mp3` (si présent) remplace la voix générée ; `public/music.mp3` (si présent) remplace la musique générée.
- Les scènes durent la durée de leur audio + 0,25 s ; tous les événements visuels et sonores viennent de `src/cues.json`.
- La dernière frame (10,00 $ en glitch) = la première : la vidéo boucle.

Fichiers finaux : `out/shrinkflation.mp4`, `out/shrinkflation.png` (couverture), `out/shrinkflation.txt` (légende).
Voix : fr-CA-AntoineNeural, `public/voix/scene1.mp3` … `scene6.mp3` + `.srt` mot à mot.
