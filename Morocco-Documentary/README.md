# 🎬 Morocco Documentary AI Studio · استوديو الوثائقي المغربي

Studio automatisé de production de **documentaires historiques de 10 minutes** sur les villes du Maroc :
recherche historique → scénario arabe → archives et photos libres de droits → voix off (votre voix clonée) →
musique → montage animé avec **sous-titres arabes RTL** → **extrait de 60 s à valider** → documentaire complet.

## Démarrer (un double-clic)

| Système | Fichier à ouvrir |
|---|---|
| Windows | `Lancer-Studio-Windows.bat` |
| Mac | `Lancer-Studio-Mac.command` |
| Linux | `lancer-studio.sh` |

Le lanceur installe ce qui manque (Node.js, FFmpeg, Python + voix de prévisualisation, dépendances),
puis ouvre **http://localhost:4310**. Choisissez une ville → **🎬 Lancer la production**.
L'interface fonctionne aussi depuis un téléphone sur le même Wi-Fi : `http://<IP-de-l-ordinateur>:4310`.

## Le processus de production

| Étape | Ce qui se passe | Sans clé API |
|---|---|---|
| 1. Recherche | Wikipédia (ar/fr/en), Wikidata, Internet Archive (documents réutilisables) | ✅ |
| 2. Scénario | Scénario vérifié préparé (El Jadida) · sinon rédigé par **Claude** à partir des seules sources · factCheck intégré | Brouillon automatique |
| 3. Archives | Wikimedia Commons : cartes anciennes (Gallica/BnF), gravures, photos ; **uniquement domaine public / CC0 / CC BY / CC BY-SA** ; crédits automatiques | ✅ |
| 4. Voix | **ElevenLabs** avec votre voix clonée · sinon voix neuronale marocaine gratuite (`ar-MA-JamalNeural`) | ✅ (prévisualisation) |
| 5. Musique | Votre musique libre dans `assets/music/`, sinon nappe d'ambiance originale générée par FFmpeg | ✅ |
| 6. Montage | Ken Burns, motif zellige animé, cartes de chapitre, légendes, crédits à l'écran, générique, mixage avec atténuation de la musique sous la voix | ✅ |
| 7. **Extrait 60 s** | Rendu Remotion + mastering FFmpeg (-16 LUFS) + `.srt`/`.vtt` arabes | ✅ |
| 🔒 Validation | **Obligatoire.** Toute modification (texte, images, voix) invalide la validation et impose un nouvel extrait | — |
| 8. Complet | Documentaire ~10 min 1080p H.264 + sous-titres + `CREDITS.txt` | ✅ |

## Votre voix
Onglet **Ma voix** : enregistrez-vous 1 à 3 minutes directement depuis le téléphone ou l'ordinateur
(ou envoyez un fichier), cochez le consentement, puis **Cloner ma voix**. Le studio nettoie l'audio (FFmpeg),
vérifie la qualité et crée la voix via l'API ElevenLabs. Elle est ensuite utilisée automatiquement.

## Commandes (facultatif)
```
npm start                     # studio + interface web
npm run doctor                # diagnostic
npm run produce -- el-jadida  # production jusqu'à l'extrait
npm run approve -- <projet>   # validation de l'extrait
npm run full -- <projet>      # documentaire complet (refusé sans validation)
npm test                      # tests automatiques
npm run studio                # Remotion Studio (édition visuelle)
```

## Organisation
```
config/cities.json            15 villes (noms, articles, requêtes d'archives)
config/scripts/el-jadida.json Scénario vérifié de Mazagan / El Jadida (7 chapitres, sources, factCheck)
server/                       API Express, CLI, pipeline (research, script, assets, voice, voiceClone, music, timeline, subtitles, render, approval)
remotion/                     Compositions vidéo React (titres, chapitres, Ken Burns, sous-titres RTL, générique)
web/                          Interface React (mobile)
data/projects/<id>/           Tout ce qui est produit : research.json, script.json, assets/, audio/, timeline.json, out/preview.mp4, out/full.mp4, CREDITS.txt
```

## Droits et éthique
- Images : licences vérifiées une à une ; les œuvres CC BY-SA imposent de citer les auteurs (générique + `CREDITS.txt` à reprendre dans la description de publication).
- Voix : clonage uniquement de **votre propre voix**, avec consentement enregistré.
- Remotion est gratuit pour les particuliers et les entreprises de 3 personnes maximum (licence Remotion).
- La voix de prévisualisation utilise le service en ligne de Microsoft Edge : réservez-la aux tests, publiez avec votre voix ElevenLabs.
