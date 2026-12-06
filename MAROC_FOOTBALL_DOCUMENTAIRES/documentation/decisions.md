# Décisions

- 2026-12-06 — Le cahier des charges `Prompt_Usine_Documentaires_Foot_Maroc.md` n'est pas présent dans le conteneur (dossiers d'upload vides, absent du dépôt). Travail mené à partir des consignes du message ; à réaligner dès que le fichier est fourni.
- 2026-12-06 — Sites de presse (lematin, le360, rsssf, cafonline…) refusés par le proxy réseau en accès direct. Contournement : recherche web + lecture via l'outil de recherche ; Wikipédia via l'API.
- 2026-12-06 — Wikipédia compte comme UNE source au plus (fr/en/ar non indépendantes entre elles). Plusieurs chiffres du palmarès y sont contradictoires (Supercoupes 7 vs 15) : exclus du scénario.
- 2026-12-06 — Le fichier sources.tsv de la Mac liste les pages de presse téléchargées depuis le Mac (réseau du Mac non bloqué) ; registre des faits recopié dans le conteneur (research/claims.csv) pour être versionné.
- 2026-12-06 — Voix : Chatterbox Multilingual sur le Mac (M1, 8 Go, MPS) = 80 à 160 s par phrase et saturation mémoire. Génération déplacée dans le conteneur (CPU, ~25 s par phrase). `setuptools<81` obligatoire (sinon le filigrane `perth` vaut None et la génération plante).
- 2026-12-06 — Voix : voix par défaut du modèle (aucune voix réelle clonée) = voix fictive de la chaîne. Profil figé dans assets/voice/voice_profile.json (seed 1937).
- 2026-12-06 — Chatterbox ajoute parfois des syllabes parasites en fin de phrase ou répète des mots (43/114 phrases signalées au 1er passage). Contournement : sélection de la meilleure prise par reconnaissance vocale (faster-whisper, WER), coupe automatique après le dernier mot reconnu, phrases très courtes fusionnées (script v4). 2e avis avec Whisper « medium » sur les phrases douteuses, puis nouvelles prises (autres seeds) pour les 7 vraiment fautives.
- 2026-12-06 — « 125 points » (vote Ballon d'or africain 1986) : une seule source (RSSSF) → phrase retirée.
- 2026-12-06 — Musique : aucune bibliothèque libre accessible depuis le conteneur (incompetech bloqué) et risque Content ID même sur du CC-BY. Choix : musique générée par code (pipeline/music_gen.py), propriété de la chaîne.
- 2026-12-06 — Cartes : silhouettes Natural Earth (domaine public) SANS frontières internes, pour ne pas trancher la question Maroc / Sahara occidental à l'écran.
- 2026-12-06 — Wikimedia : upload.wikimedia.org renvoie HTTP 429 (Retry-After 600 s) au conteneur. Contournement : téléchargement via commons.wikimedia.org/w/thumb.php (même fichier, 2400 px max), licence lue via l'API et vérifiée avant chaque téléchargement.
- 2026-12-06 — À l'écran, les dates non vérifiées sont retirées (décision du comité exécutif CAF → « Ensuite » ; dates et lieux des matchs Juventus et Al Ain non affichés ; minute du but refusé à Radès non affichée).
- 2026-12-06 — Le Mac n'est pas un dépôt git : livraison finale par la branche `claude/vigilant-faraday-l38z1v` (récupérable sur le Mac par git clone/fetch), rien n'est écrit sur le Mac sans accord.
