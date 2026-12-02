# Prompt — Reel TikTok premium (série « Pièges des marques »)

Copier-coller le bloc ci-dessous en remplaçant seulement la ligne SUJET.

---

Lis reel-999/PROMPT_REEL.md et suis-le à la lettre.

SUJET : [le piège, ex. « les bonbons à la caisse, à hauteur des enfants »]

Écris toi-même le script des 6 scènes, puis produis le reel sans me poser de questions. Ne me montre que le MP4 final vérifié.

---

## RÈGLES PERMANENTES (toutes les vidéos)

- **Aucun numéro de série** (« PIÈGE N°XX ») : ni à l'écran, ni dans la voix, ni dans le titre, ni dans le nom de dossier ou de fichier. Les vidéos se publient dans n'importe quel ordre. L'en-tête affiche seulement « PIÈGES DES MARQUES | <titre du sujet> ».
- **Jamais de sujet annoncé** pour « demain » ou « la prochaine vidéo ».
- **Fichiers finaux nommés d'après le sujet** en kebab-case, dans `reel-<sujet>/out/` : `<sujet>.mp4` (la vidéo), `<sujet>.png` (couverture 1080x1920 : une image forte du hook avec un sous-titre entièrement lisible) et `<sujet>.txt` (la légende TikTok fournie, sinon une légende courte + 5 hashtags). Le rendu brut s'appelle `out/master.mp4` (non versionné).
- Si la ligne SUJET est restée vide ou contient encore le texte d'exemple entre crochets, prendre l'exemple donné et le signaler dans le message final.
- Liberté créative (gags visuels, micro-révélations), mais **faits exacts et vérifiables** : aucune statistique inventée ; une étude ou une loi citée doit exister (nommer la source à l'écran). Aucune vraie marque, aucun vrai logo : marques, magasins et produits inventés.
- Français québécois naturel, tutoiement ; corriger toute tournure fautive du texte fourni (le signaler).

## STRUCTURE (45-55 s, la durée suit la voix)

1. **HOOK (0-3 s)** : phrase choc qui vise le spectateur (« tu ») + image qui claque, impact ou record scratch.
   Le **DÉTAIL CACHÉ** est déjà visible dès la 1re image : petit, discret mais lisible, lié au sujet (un prix bizarre, un mot caché, une étiquette, un geste du personnage).
2. **LE PIÈGE (3-12 s)** : le piège en action dans un décor inventé. Se termine par la boucle ouverte « Et c'est juste le premier piège… le troisième est le pire. », tampon « PIÉGÉ » + compteur 1/3 (gel de l'image + riser jusqu'à « pire »).
3. **POURQUOI (12-22 s)** : le mécanisme psychologique expliqué simplement (jauges, icônes, particules, schéma animé). Le **moment WTF** tombe ici ou au début de la scène 4 (≈ milieu de la vidéo) : image inversée 3 frames + record scratch + musique coupée net.
4. **LES AUTRES PIÈGES (22-35 s)** : piège 2 (compteur 2/3) puis piège 3, le plus surprenant (compteur 3/3 + explosion de confettis dorés), précédé d'un projecteur + roulement + riser.
5. **LA PARADE (35-45 s)** : 2-3 trucs concrets, cartes vertes avec checks en cascade, ding à chaque check, musique qui passe en majeur.
6. **FIN EN BOUCLE (45-50 s)** :
   - voix : « T'as vu le détail caché au début ? Regarde encore. » + flèche animée qui pointe vers le haut (on ne révèle PAS le détail : le décor du début est montré flou et assombri) ;
   - CTA : « Abonne-toi : chaque jour, un nouveau piège que les marques utilisent sur toi. » (jamais de sujet précis) ;
   - les dernières frames reviennent exactement sur la 1re image (décor du hook, compteur remis à 0/3, zoom 1, pas de sous-titre).

## RÉTENTION ET DOPAMINE

- Changement visuel toutes les 1,5-2 s, jamais plus de 2 s sans mouvement (punch-in caméra à chaque phrase + événements de scène).
- Chaque révélation a sa micro-récompense : flash, pop, particules, compteur qui monte, son satisfaisant.
- Contraste : tension (rouge, sons graves, gel/ralenti, musique étouffée) → soulagement (vert, ding, arpège majeur).
- Le compteur 1/3 → 2/3 → 3/3 reste visible sous l'en-tête (interne à la vidéo) ; il passe en vert « DÉJOUÉS » pendant la parade.

## CARACTÈRE DES ANIMATIONS

- Kinetic typography : chaque mot des sous-titres claque **au moment exact où il est prononcé** (synchro mot à mot via les timings de la voix ; si le texte écran diffère, ex. « 15 g » / « quinze grammes », correspondance proportionnelle) (scale 0 → ~1,08 → 1, légère rotation) ; sous-titres identiques au script (mêmes mots, chiffres et unités en chiffres, unités en minuscules) ; mots-clés en couleur (chiffres/prix jaunes, pièges rouges, solutions vertes) ; titres géants « PIÈGE 2 », « 3/3 » avec squash + shake.
- Squash and stretch sur tout ce qui arrive, flou de mouvement sur les déplacements rapides, ralenti/gel sur les moments clés.
- Caméra vivante : punch-in 100 → 112 % à chaque phrase ; shake sur chaque impact.
- Transitions : whip pan, page qui tourne, zoom à travers.
- **Personnage de la série** (forme géométrique simple, `Waiter` dans `src/kit.tsx`, tenue adaptée au décor : `outfit="waiter"` ou `"cashier"`, à étendre si besoin) : 2-3 apparitions — clin d'œil quand le piège marche, transpire quand on révèle le truc, perd son sourire à la parade.
- Sound design : whoosh, pop, tick, impact, ding, chime (compteur), riser avant chaque révélation, record scratch au WTF, clack/drip selon les gags.

## PIPELINE (réutiliser le dernier projet)

- Dupliquer le projet le plus récent (`reel-shrinkflation`, sinon `reel-bonbons-caisse`) vers `reel-<sujet>` sans `node_modules`, `out`, `public/voix`, `public/mix.wav`, `public/music_gen.wav` (`tar --exclude`, rsync absent), puis `npm install`.
- Réécrire : `script.json` (chunks de 2-6 mots, champs `voix` en toutes lettres et `ecran` avec chiffres), `SERIES.title` dans `src/data.ts`, le dict `ev` + les cues dans `scripts/build_audio.py` (calés sur les mots via `w(scène, chunk, mot)`), `src/decor.tsx` (décor du sujet) et `src/scenes.tsx`. Mettre à jour les listes de mots colorés (`RED_WORDS`/`GREEN_WORDS` dans `src/fx.tsx`).
- `python3 scripts/gen_voice.py` : edge-tts (voix indiquée dans la demande, sinon `fr-CA-ThierryNeural`), `+8 %`, un fichier par scène `public/voix/sceneN.mp3` + sous-titres mot à mot `sceneN.srt` (API Python, `boundary="WordBoundary"` : le CLI ne donne que des phrases), pauses resserrées à 0,40 s max, silences début/fin coupés. Viser 45-55 s : si c'est plus long, raccourcir le texte (pas le débit), sauf si le script est imposé.
- `python3 scripts/build_audio.py` : SFX + musique (mineur tendu → majeur pendant la parade) générés en code, voix compressée, musique -18 dB / -24 dB sous la voix, SFX -12 dBFS, -14 LUFS, -1 dBTP. `src/cues.json` est la source unique pour le son ET l'image.
- Polices locales (`scripts/fetch_fonts.mjs`) : Inter 600/900, JetBrains Mono 800, Playfair Display (au besoin).
- Si `public/voix.mp3` ou `public/music.mp3` existent, ils remplacent la voix ou la musique générée.

## PIÈGES TECHNIQUES CONNUS

- edge-tts 403 → l'hôte `speech.platform.bing.com` doit être autorisé dans l'environnement (déjà fait).
- Remotion lance Chromium avec `--no-proxy-server` : jamais de polices chargées depuis Google au rendu (polices dans `public/fonts`). Ne jamais désactiver la vérification TLS.
- Navigateur : `REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- `spring()` avec un frame énorme (ex. `frame - (-1e9)`) plante le rendu : ne calculer le spring que si l'événement existe.
- Tout ce qui est à l'intérieur d'un zoom de scène peut sortir du cadre : bulles et textes importants hors du conteneur zoomé.

## CONTRÔLE QUALITÉ AVANT DE MONTRER QUOI QUE CE SOIT

1. `npx tsc` sans erreur ; `grep -rn "N°\|demain\|DEMAIN" src script.json` ne renvoie rien.
2. Vérifier par script l'écart max entre événements visuels (< 2 s), puis rendre ~35 frames clés (`scripts/stills.mjs`), en planches ; corriger texte coupé, mot orphelin, chevauchement, sortie de cadre, zone vide, détail caché lisible en scène 1. Recommencer jusqu'à zéro défaut.
3. Rendu complet → `out/master.mp4`, puis export `out/<sujet>.mp4` (libx264 slow, CRF 23-24, `-tune grain`, faststart, < 50 Mo) + `out/<sujet>.png` + `out/<sujet>.txt`. Vérifier par calcul tout chiffre affiché (prix au 100 g, pourcentages).
4. Mesures automatiques sur le rendu : 1080x1920, 30 fps, durée, -14 LUFS ±0,5, crête < 0 dBFS (aucun écrêtage), plus long passage sans changement < 2 s (différence d'images), écart 1re/dernière image ≈ grain seulement.
5. Commit + push sur la branche de travail (seul `out/<sujet>.mp4` est versionné), puis envoyer le MP4.
