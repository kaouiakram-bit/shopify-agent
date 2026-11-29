# Ongléa 💅 — la pose d'ongles à domicile

Application mobile (iOS / Android / Web) qui met en relation des clientes avec des prothésistes ongulaires qui se déplacent à domicile contre rémunération.

## Fonctionnalités
**Côté cliente**
- Onboarding (3 écrans) + choix cliente / prothésiste
- **Explorer** : recherche, catégories (gel, semi-permanent, capsules, nail art, pédicure, dépose), filtres *Dispo aujourd'hui*, tri distance / note / prix, favoris
- **Profil prothésiste** : portfolio (zoom), tarifs, avis vérifiés avec réponses, badges, charte hygiène, vérification, partage du profil
- **Inspiration** : flux type Pinterest, enregistrer ❤️, bouton **« Je veux ça »** qui pré-remplit la réservation et envoie le modèle à la pro
- **Réservation** : prestation, date/créneau, adresse, notes, utilisation des points, paiement sécurisé (bloqué jusqu'à la fin)
- **Messages** : chat, réponses rapides, envoi d'une inspiration en photo, statut en ligne / temps de réponse, badge non-lus
- **Rendez-vous** : à venir / historique, annulation, *réserver à nouveau*, avis (étoiles + tags + texte)
- **Club fidélité** (points, niveaux Rose/Gold/Diamant) et **parrainage** 10 € / 10 € (partage, WhatsApp)

**Côté prothésiste**
- Espace Pro : revenus, RDV, vues, note, score de complétion du profil, interrupteur *Dispo aujourd'hui*, conseils de visibilité
- Édition du profil : bio, zone, frais de déplacement, charte hygiène, prestations & prix, portfolio (import de photos)

> Version actuelle : prototype complet **hors-ligne** (données de démo + stockage local). Prochaine étape : backend Supabase + Stripe Connect — voir `.claude/agents/app-developer.md`.

## Lancer l'app
```bash
cd nail-app
npm install
npx expo start        # puis scanner le QR code avec Expo Go, ou appuyer sur w pour le web
```

## Agents
- `.claude/agents/app-developer.md` — agent développeur (code, build, roadmap technique)
- `.claude/agents/growth-marketer.md` — agent marketing & croissance
- `marketing/PLAN.md` — plan de lancement 90 jours
