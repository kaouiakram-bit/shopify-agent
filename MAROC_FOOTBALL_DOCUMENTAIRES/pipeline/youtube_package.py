"""Génère youtube/description.md (chapitres horodatés depuis timings.json, sources, crédits).
Usage : python youtube_package.py club_dir
"""
import csv, importlib.util, json, os, sys

club = sys.argv[1]
T = json.load(open(os.path.join(club, "edit/timings.json")))
sp = importlib.util.spec_from_file_location("spec", os.path.join(club, "visuals/visual_spec.py"))
spec = importlib.util.module_from_spec(sp); sp.loader.exec_module(spec)


def mmss(x):
    x = int(x); return f"{x // 60}:{x % 60:02d}"


chap = ["0:00 Ouverture"]
for s in T["scenes"]:
    if s["kind"] == "chapter":
        n, title, year = spec.CHAPTERS[s["next"]]
        chap.append(f"{mmss(s['start'])} {title}" + (f" ({year})" if year else ""))
    if s["kind"] == "title":
        n, title, year = spec.CHAPTERS["S02"]
        chap.append(f"{mmss(s['start'])} {title} ({year})")
# la carte-titre précède S02 : on retire le doublon éventuel
seen, chapters = set(), []
for c in chap:
    k = c.split(" ", 1)[1]
    if k not in seen:
        seen.add(k); chapters.append(c)

claims = list(csv.DictReader(open(os.path.join(club, "research/claims.csv"), encoding="utf-8")))
src = []
for c in claims:
    if c["statut"].lower().startswith("confirm"):
        for s in (c["source1"], c["source2"]):
            for part in s.split(" ; "):
                part = part.strip()
                if part and part not in src and "Wikipédia" not in part and "ci-dessus" not in part and "(lien C" not in part and "raw/" not in part and "non conservée" not in part:
                    src.append(part)
music = list(csv.DictReader(open(os.path.join(club, "music/credits.csv"), encoding="utf-8")))

# version compacte : une ligne par publication, URL quand on l'a
names = []
for part in src:
    n = part.split(" - ")[0].split(" (")[0].strip()
    url = part.split(" - ", 1)[1].strip() if " - http" in part else ""
    if not any(n == x[0] for x in names):
        names.append((n, url))
src = [f"{n} {u}".strip() for n, u in names]
desc = f"""En 1937, à Casablanca, des Marocains fondent un club pour pouvoir entrer dans une piscine. Quatre-vingt-neuf ans plus tard, le Wydad détient le record de titres de champion du Maroc, trois titres de champion d'Afrique… et une finale qui s'est terminée devant le Tribunal arbitral du sport.

L'histoire du Wydad Athletic Club, de 1937 à la saison 2025-2026, racontée faits vérifiés à l'appui.

CHAPITRES
{chr(10).join(chapters)}

MÉTHODE
Chaque fait du film a été recoupé dans au moins deux sources indépendantes (Wikipédia comptée au plus une fois). Les points non confirmés (origine du nom, nombre de Supercoupes, jour exact de création de la section football) ont été laissés de côté. Une erreur ? Signalez-la en commentaire avec une source : on corrige.

SOURCES PRINCIPALES
""" + "\n".join(f"- {s}" for s in src) + """

CRÉDITS
Musique :
""" + "\n".join(f"- {m['mention_obligatoire']}" for m in music) + """
https://creativecommons.org/licenses/by/4.0/

Narration : voix de synthèse (Chatterbox Multilingual, Resemble AI, licence MIT) — voix fictive propre à la chaîne, aucune personne réelle imitée.
Cartes : données Natural Earth (domaine public). Police : Inter (SIL Open Font License).
Visuels : graphiques, cartes et animations générés pour ce film. Aucune image de match ni extrait télévisé.

#Wydad #WAC #Casablanca #FootballMarocain #Botola
"""
open(os.path.join(club, "youtube/description.md"), "w", encoding="utf-8").write(desc)
print(len(desc), "caractères ;", len(chapters), "chapitres")
assert len(desc) <= 5000, "description trop longue pour YouTube"
