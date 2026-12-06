"""YouTube package for the Wydad episode: thumbnail + description (chapters from the real timeline).

Run after render.py:  python make_youtube.py
Writes ../youtube/thumbnail.png (1280x720), ../youtube/description.txt
(titles, tags and the pinned comment are hand-written in ../youtube/*.md / *.txt)
"""
import csv, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "pipeline"))
import visuals_lib as V
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

EP = os.path.join(HERE, "..")
YT = os.path.join(EP, "youtube")
os.makedirs(YT, exist_ok=True)

CHAPTER_TITLES = {
    "00": "Radès, une finale sans fin", "01": "Une piscine à Casablanca (1937)", "02": "Un club qui dure",
    "03": "Badou Zaki, le gardien", "04": "1992, la première Coupe d'Afrique", "05": "2002, Kumasi",
    "06": "2017, vingt-cinq ans après", "07": "Radès, la nuit sans vidéo", "08": "2022, à la maison",
    "09": "Le retour sur terre (2023-2026)", "10": "La suite",
}


def thumbnail():
    bg = Image.open(os.path.join(EP, "visuals", "commons", "casa_aerienne_1930.jpg")).convert("L").convert("RGB")
    w, h = 1280, 720
    s = max(w / bg.width, h / bg.height)
    bg = bg.resize((int(bg.width * s), int(bg.height * s)), Image.LANCZOS)
    bg = bg.crop(((bg.width - w) // 2, (bg.height - h) // 2, (bg.width - w) // 2 + w, (bg.height - h) // 2 + h))
    bg = ImageEnhance.Brightness(bg).enhance(0.55)
    red = Image.new("RGB", (w, h), (120, 10, 18))
    bg = Image.blend(bg, red, 0.35)
    # left dark gradient for text
    g = Image.linear_gradient("L").rotate(90).resize((w, h))
    bg = Image.composite(bg, Image.new("RGB", (w, h), (10, 10, 12)), g.point(lambda v: min(255, v * 1.6)))
    d = ImageDraw.Draw(bg)
    d.rectangle((70, 150, 190, 162), fill=(214, 178, 94))
    d.text((70, 260), "NÉ DANS", font=V.font("Black", 118), fill=(242, 237, 228), anchor="ls")
    d.text((70, 385), "UNE PISCINE", font=V.font("Black", 118), fill=(242, 237, 228), anchor="ls")
    d.rectangle((70, 425, 640, 505), fill=(176, 21, 30))
    d.text((90, 485), "WYDAD CASABLANCA", font=V.font("ExtraBold", 50), fill=(255, 255, 255), anchor="ls")
    d.text((70, 580), "1937 → 2026", font=V.font("Bold", 44), fill=(214, 178, 94), anchor="ls")
    bg.save(os.path.join(YT, "thumbnail.png"))
    print("thumbnail ok")


def ts(t):
    t = int(t)
    return f"{t // 60}:{t % 60:02d}" if t < 3600 else f"{t // 3600}:{t // 60 % 60:02d}:{t % 60:02d}"


def description():
    tl = json.load(open(os.path.join(HERE, "out", "timeline.json")))
    chapters, seen = [], set()
    for s in tl["sentences"]:
        if s["chapter"] not in seen:
            seen.add(s["chapter"])
            start = 0 if not chapters else s["start"] - 2.2  # chapter starts on its title card
            chapters.append(f"{ts(start)} {CHAPTER_TITLES[s['chapter']]}")
    credits = []
    for r in csv.DictReader(open(os.path.join(EP, "visuals", "rights_register.csv"), encoding="utf-8")):
        if r["source"] == "Wikimedia Commons":
            credits.append(f"- {r['page_source'].split('File:')[-1].replace('_', ' ')} : {r['auteur']}, {r['licence']} "
                           f"({r['url_licence'] or 'domaine public'}) — {r['page_source']}")
    txt = f"""Le Wydad Casablanca est né en 1937… dans une piscine. Water-polo, protectorat, Badou Zaki, trois Ligues des champions, la nuit de Radès sans vidéo, puis le retour sur terre : l'histoire du club, racontée simplement et sourcée.

CHAPITRES
{chr(10).join(chapters)}

SOURCES PRINCIPALES
RSSSF (archives des compétitions africaines), FIFA, CAF, Africanews/AFP, Tribunal arbitral du sport (communiqué 2020), TimesLive, The National, Ahram Online, Hespress, afrik-foot, A Bola, Aujourd'hui le Maroc. Liste complète des sources et registre des faits vérifiés disponibles sur demande.
Une anecdote (l'origine du nom « Wydad ») est présentée au conditionnel : aucune source primaire trouvée.

CRÉDITS IMAGES (Wikimedia Commons)
{chr(10).join(credits) if credits else "- (aucune photo externe dans cette version)"}
Cartes : fond Natural Earth (domaine public). Graphiques, schémas et illustrations : réalisés pour la chaîne.
Police : Inter (SIL Open Font License).
Musique : composée et synthétisée par code pour la chaîne, sans échantillon tiers.
Voix : voix de synthèse (Chatterbox, Resemble AI, licence MIT), voix fictive de la chaîne.

Cette vidéo est un documentaire indépendant, sans lien avec le Wydad Athletic Club, la CAF ou la FIFA.

#Wydad #WAC #FootballMarocain #Botola #LigueDesChampionsCAF
"""
    open(os.path.join(YT, "description.txt"), "w", encoding="utf-8").write(txt)
    print("description ok,", len(chapters), "chapters")


if __name__ == "__main__":
    thumbnail()
    description()
