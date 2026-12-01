# Prompt — Reel TikTok premium (série « Pièges de prix »)

Copier-coller ce bloc, remplacer uniquement la section SUJET / SCRIPT.

---

Tu vas produire seul, sans me poser de questions, un reel TikTok de qualité premium, prêt à publier au premier rendu. Prends toutes les décisions toi-même. Ne me montre le résultat que quand il est parfait.

SUJET : [le piège, ex. « l'ancrage : le prix barré qui rend tout raisonnable »]
NUMÉRO DE SÉRIE : PIÈGE N°[02]
FORMAT : 1080x1920, 30 fps, 40-55 s (la durée suit la voix off).

SCRIPT (6 scènes, même structure que le N°01) :
1. HOOK (≤ 4 s) — voix : "[phrase choc]" — visuel : [chiffre/objet qui se transforme avec glitch + éclatement]
2. LE PIÈGE — mise en situation concrète au magasin/en ligne, marque inventée, curseur qui hésite puis clique, tampon rouge "PIÉGÉ"
3. POURQUOI — le mécanisme psychologique expliqué visuellement en 3 temps
4. PARTOUT — 4 cartes d'exemples réels synchronisées sur chaque mot (zoom punch + tick)
5. LA PARADE — la solution, en vert, avec une animation de « correction » (odomètre, check, ding)
6. CTA EN BOUCLE — "Abonne-toi. Chaque jour, je te montre un piège que les marques utilisent sur toi." — le visuel finit exactement sur la première image du hook
(Si je ne donne que le sujet, écris toi-même le script : phrases courtes, tutoiement québécois, 1 idée par phrase.)

=== RÉUTILISE LE PIPELINE EXISTANT ===
- Duplique ./reel-999 vers ./reel-[slug] (sans node_modules ni out) puis npm install. Garde : scripts/gen_voice.py, scripts/build_audio.py, scripts/fetch_fonts.mjs, scripts/stills.mjs, src/fx.tsx (fond, grain, vignette, shake, glitch RGB, éclatement, particules, odomètre, sous-titres, curseur, cartes), src/fonts.ts, remotion.config.ts.
- Réécris script.json (champs "voix" en toutes lettres et "ecran" avec chiffres, découpés en chunks de 2 à 5 mots), les événements dans build_audio.py (dict `ev` + cues sonores, calés sur les mots via w(scene, chunk, mot)) et src/scenes.tsx.
- Si ./reel-999 n'existe pas : recrée-le selon les règles ci-dessous.

=== VOIX ===
- edge-tts, voix fr-CA-ThierryNeural, --rate=+8 %, pitch normal. Utilise l'API Python avec boundary="WordBoundary" (le CLI ne donne que des phrases) pour le timing exact de chaque mot.
- Une scène = un fichier public/voix/<id>.mp3 ; durée de scène = durée audio + 0,25 s.
- Si public/voix.mp3 existe, il remplace la voix générée ; si public/music.mp3 existe, il remplace la musique.

=== SON ===
- SFX générés en numpy (whoosh, tick, impact, pop, glitch, ding), musique sombre 90 BPM générée si pas de music.mp3.
- Voix : passe-haut 80 Hz + compresseur 3:1. Musique -18 dB sous la voix, ducking à -24 dB pendant la parole. SFX à -12 dBFS crête.
- Normalisation itérative à -14 LUFS + limiteur true-peak -1 dBTP. Vérifie avec ffmpeg ebur128.
- Une seule source de vérité : src/cues.json sert au son ET aux animations.

=== DIRECTION ARTISTIQUE (identique à la série) ===
- Fond #0A0A0A + dégradé radial, grille discrète, grain animé 4 %, vignette. En-tête « PIÈGE N°xx | titre ».
- Jaune #FFE600 = prix, rouge #FF3B3B = pièges, vert #22C55E = solutions.
- Polices : Inter 600/900 (texte), JetBrains Mono 800 (chiffres). Cartes : coins 40 px, dégradé sombre, bordure 1,5 px blanche 9 %, ombre portée.
- Sous-titres : Inter 900 74 px, y≈1335, largeur 860, mots colorés (chiffres jaunes, pièges rouges, solutions verts), espaces insécables avant ? ! : $ ¢ et dans les milliers.
- Zones sûres TikTok : rien d'important au-dessus de y=200, sous y=1560, ni à droite de x=960 entre y=850 et 1500.
- Chaque scène entre avec zoom + flou (7 frames) et un whoosh. Shake caméra sur chaque impact.
- La dernière frame doit être identique à la première (boucle).

=== PIÈGES TECHNIQUES CONNUS (environnement cloud) ===
- Si edge-tts renvoie 403 : l'hôte speech.platform.bing.com doit être autorisé dans l'environnement.
- Remotion lance Chromium avec --no-proxy-server : ne charge jamais de polices depuis Google au rendu. Polices locales dans public/fonts (scripts/fetch_fonts.mjs). Ne désactive jamais la vérification TLS.
- Navigateur : REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell (ne jamais télécharger Chrome).

=== CONTRÔLE QUALITÉ AVANT DE ME MONTRER QUOI QUE CE SOIT ===
1. npx tsc sans erreur.
2. Rends ~20 frames clés avec scripts/stills.mjs (1 par événement important + frame 0 + dernière frame), assemble-les en planches et inspecte-les : texte coupé, mot orphelin, chevauchement, zone vide, lisibilité, raccord de boucle. Corrige et recommence jusqu'à zéro défaut.
3. Rendu complet (CRF 16), puis export final : libx264 -preset slow -crf 22 -tune grain, faststart, < 50 Mo.
4. Vérifie : 1080x1920, 30 fps, durée, -14 LUFS ±0,5, première frame = dernière frame.
5. Commit + push sur la branche de travail, puis envoie-moi le MP4.
