# Rapport QA — export/wydad_v1.mp4 (version « photos Commons + musique générée »)

Contrôles automatiques : `edit/qa_check.py` → `qa/qa_auto.json`. Contrôles visuels : images extraites de la vidéo finale et des Shorts, regardées une à une.

| Contrôle | Statut | Détail |
|---|---|---|
| Format | OK | 1920x1080, H.264, 25 i/s ; AAC 48 kHz stéréo |
| Durée | ALERTE | 7 min 07 s (cible 10–12 min). Le scénario v4 (1 171 mots) est lu plus vite que prévu. |
| Loudness | OK | −14,0 LUFS intégré, true peak −1,2 dBFS |
| Trous de voix | OK | aucun silence de voix > 3,5 s hors fin |
| Voix : bons mots prononcés | OK avec réserve | 110 phrases ; 1er passage : 43 phrases douteuses → meilleure prise choisie par reconnaissance vocale. 2e avis Whisper « medium » : 7 phrases vraiment fautives refaites (« encore lui », « un but de », « Al Hilal » corrigés). Restent approximatifs à l'oreille de la machine : Benjelloun Touimi, Bencharki, Regragui, Attiyat Allah, Mailula (noms propres). **Écoute humaine nécessaire.** |
| Faits | OK | chaque phrase factuelle renvoie à une ligne de research/claims.csv ; 20 phrases de transition sans fait. Faits au statut non « VALIDE » utilisés avec formulation prudente : C05 (au conditionnel), C08 (« l'un des plus titrés », sans chiffre), C32, C42. |
| Dates à l'écran non vérifiées | corrigé | retirées : date du comité exécutif CAF (→ « Ensuite »), dates/lieux des matchs Juventus et Al Ain, minute du but refusé à Radès, « alors à Majorque » sur le carton Ballon d'or. |
| Sous-titres | OK avec réserve | 124 sous-titres, aucun chevauchement. 13 sous-titres à 21–25 caractères/s (phrases coupées en deux, découpe estimée au prorata des caractères) ; 3 lignes de 43–47 caractères. |
| Droits images | OK | 11 photos Commons utilisées, toutes au registre (licence lue via l'API avant téléchargement : PD, CC0, CC BY 2.0/4.0, CC BY-SA 4.0). Crédit à l'écran sur chaque photo + liste complète dans la description. Légendes des 2 photos d'archive (1950, 1957) reprises du titre Commons, non vérifiées indépendamment. |
| Cartes | OK | Natural Earth (domaine public), silhouettes sans frontières internes |
| Musique | OK | générée par code, aucun échantillon tiers → pas de licence ni de Content ID |
| Voix | OK | Chatterbox (licence MIT), voix par défaut du modèle, aucune personne réelle clonée ; « voix de synthèse » indiqué dans la description |
| Image | OK après correction | légendes photo coupées par les mouvements de caméra → marges agrandies ; légende sur le visage de Zaki → photo en cadre ; cartes trop serrées en haut → cadrage élargi |
| Shorts | OK après correction | sous-titres affichés sur le titre (échelle libass 288 px) → corrigé ; 3 Shorts 1080x1920 de 46 s, 41 s, 30 s |
| Miniature | OK | 1280x720, photo Casablanca 1930 (domaine public), pas de logo du club |

## Ce qui n'a pas pu être vérifié
- Écoute humaine complète (prononciation, intonation) : impossible ici, seulement par transcription automatique.
- Le cahier des charges `Prompt_Usine_Documentaires_Foot_Maroc.md` (sections 6.1, 9, 15) n'a jamais été fourni : ce QA suit les consignes du message.
