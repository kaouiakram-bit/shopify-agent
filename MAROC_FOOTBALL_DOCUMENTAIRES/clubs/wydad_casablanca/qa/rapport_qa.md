# Rapport QA automatique — wydad_documentaire_1080p.mp4

| Contrôle | Statut | Détail |
|---|---|---|
| Résolution 1920x1080 | OK | 1920x1080, h264, 25/1 |
| Piste audio présente | OK | aac 48000 Hz 2 can. |
| Durée 10-12 min | OK | 10.35 min |
| Loudness YouTube (-14 ±1,5 LUFS) | OK | intégré -14.2 LUFS, true peak -1.2 dBFS |
| True peak ≤ -1 dBTP | OK | -1.2 dBFS |
| Pas d'écran noir > 1 s | OK | 0 séquence(s) : [] |
| Pas d'image figée > 8 s | OK | 0 plan(s) figé(s) > 8 s : [] |
| Sous-titres : ordre, durée, ≤2 lignes de 42 car. | OK | 159 sous-titres, 0 anomalie(s) |
| Narration finale ≈ script (ASR) | OK | similarité 96.0 % |
| Prises de voix sous le seuil (score < 85) | ALERTE | 1 : [('S08', 83.3, 'Achraf Bencharki centre.')] |
| Toutes les références du script sont « confirmé » | OK | 33 références ; problèmes : [] |
| Phrases chiffrées sans référence | OK | [] |
| Tics d'écriture / mots bannis | OK | [] |
| Crédits musique dans la description | OK | manquants : [] |
| Registre des droits visuels présent | OK | visuals/rights_register.csv |
| Chapitres dans la description (0:00 en premier) | OK |  |

## Contrôle manuel (images extraites, écoute indirecte par transcription)
| Point | Constat | Action |
|---|---|---|
| Étiquettes Philadelphie / Washington superposées (carte monde) | défaut visible | corrigé (décalage vertical par ville), rendu refait |
| Page S10 (finale 2022) vide pendant ~6 s | défaut de rythme | corrigé (titre « Ligue des champions CAF » dès la 1re phrase) |
| Shorts : sous-titres par-dessus les textes de la vidéo ; titre Radès coupé | défaut visible | corrigé (sous-titres dans la zone basse, titre 60 px) |
| Fichier test 2 min = 735 Mo (grain animé) | débit excessif | corrigé (grain allégé, 10 Mb/s max) → film complet 10:21 ≈ 260 Mo |
| Phrase datée sans référence (« attendre 2017 ») | échec QA | corrigé ({C11}) ; texte lu inchangé |
| « protectorat » entendu « protecteur » par l'ASR ; « Oh ! » parasite avant « Trois titres » (S01) | possible défaut de prononciation | NON corrigé — à écouter au casque |
| Prononciation de « Wydad » (ASR : « weed-out », « wide-end ») | probablement prononcé à l'anglaise | NON corrigé — tester une graphie phonétique (« Widad ») |
| Noms propres Bencharki / El Karti / El Moutaraji (scores 83-88) | à vérifier | NON corrigé — écoute humaine |
| Cartes de score semi-transparentes : noms de villes visibles en filigrane derrière (S12) | mineur | à corriger (opacité 100 %) |
| Musique : licence CC BY 4.0 à revérifier sur incompetech.com (fiches archive.org contradictoires) | risque juridique faible | à faire avant publication |
| URL des sources GhanaWeb / Le Matin (C10), ESPN, Sky Sports, Ahram… non conservées | traçabilité | à rattacher avant publication |

## Verdict
Vidéo exportée, conforme aux contrôles techniques (1080p, −14,2 LUFS, sous-titres synchronisés, aucune image noire ou figée, narration ≈ script à 96 %). Publiable après une écoute humaine complète (prononciations) et la vérification des licences musicales.
