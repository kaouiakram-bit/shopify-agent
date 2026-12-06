"""Wydad episode: build every still of the video into ../visuals/generated/.

Run with the TTS venv python from this folder:  python make_visuals.py
Photos come from ../visuals/commons (see ../visuals/rights_register.csv for credits).
"""
import csv, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "pipeline"))
import visuals_lib as V

OUT = os.path.join(HERE, "..", "visuals", "generated")
COM = os.path.join(HERE, "..", "visuals", "commons")
os.makedirs(OUT, exist_ok=True)
RED = (176, 21, 30)

credits = {}
rp = os.path.join(HERE, "..", "visuals", "rights_register.csv")
if os.path.exists(rp):
    for r in csv.DictReader(open(rp, encoding="utf-8")):
        author = r["auteur"][:60]
        credits[r["fichier_local"]] = f"Photo : {author} — {r['licence']} — Wikimedia Commons"

PLACES = {
    "Casablanca": (33.57, -7.59), "Radès (Tunis)": (36.77, 10.27), "Soudan": (15.60, 32.50),
    "Kumasi (Ghana)": (6.69, -1.62), "Alexandrie": (31.20, 29.92), "Le Caire": (30.04, 31.24),
    "Philadelphie": (39.95, -75.17), "Washington": (38.91, -77.04), "Tunis": (36.81, 10.18),
}


def pt(n, kind="minor"):
    la, lo = PLACES[n]
    return (n, la, lo, kind)


def save(img, name, big=False):
    if big:  # 10 % larger canvas for slow camera moves
        img = img.resize((2112, 1188), V.Image.LANCZOS)
    img.save(os.path.join(OUT, name + ".png"))
    print("ok", name)


def photo(name, src, caption=None, small=False, focus=(0.5, 0.45)):
    p = os.path.join(COM, src)
    if not os.path.exists(p) or os.path.getsize(p) == 0:
        print("MISSING", src); return
    cr = credits.get(src, "Wikimedia Commons")
    if small:
        save(V.letterbox_photo(p, caption, cr), name, big=True)
    else:
        save(V.photo(p, 2112, 1188, caption, cr, focus=focus), name)


AF = (-30, -37, 62, 47)   # Africa bbox (lon0, lat0, lon1, lat1)
NAF = (-22, -3, 44, 47)     # north / west Africa

# 00 — Ouverture
save(V.title_card("Finale retour · Ligue des champions de la CAF", "Radès, 31 mai 2019", "Espérance de Tunis – Wydad Casablanca"), "c00_rades_titre")
photo("p00_rades", "rades_stade.jpg", "Stade olympique de Radès (Tunisie)")
save(V.info_card(["Égalisation refusée.", "Vidéo (VAR) hors service.", "Le Wydad ne reprend pas le jeu."]), "c00_var", big=True)
save(V.timeline([("31 mai 2019", "Match arrêté"), ("Ensuite", "La CAF ordonne de rejouer"), ("31 juil. 2019", "Le TAS annule"),
                 ("Août 2019", "Espérance déclarée championne"), ("Sept. 2020", "Appel du Wydad rejeté par le TAS")],
                title="Plus d'un an de procédure"), "c00_procedure", big=True)
save(V.pool_illustration("1937"), "c00_piscine", big=True)

# 01 — Une piscine à Casablanca
save(V.title_card("Chapitre 1", "Une piscine à Casablanca", "1937 – 1939"), "c01_titre")
save(V.map_card(AF, [pt("Casablanca", "main")], title="Maroc, années 1930 : protectorat français"), "m01_casa", big=True)
photo("p01_casa_aerienne", "casa_aerienne_1930.jpg", "Casablanca vue d'avion, 1930-1931")
photo("p01_casa_port", "casa_port_1930.jpg", "Le port de Casablanca, 1930-1931")
photo("p01_casa_1930s", "casa_1930s.jpg", "Casablanca, années 1930", small=True)
save(V.pool_illustration("Le water-polo"), "c01_waterpolo", big=True)
save(V.info_card(["8 mai 1937", "Fondation du Wydad Athletic Club", "à Casablanca"], big="1937"), "c01_fondation", big=True)
save(V.info_card(["Mohamed Benjelloun Touimi", "mène le groupe fondateur"]), "c01_benjelloun", big=True)
save(V.info_card(["« Wydad » : le nom d'un film égyptien ?", "Récit répandu, non prouvé."], note="Présenté au conditionnel faute de source primaire"), "c01_nom", big=True)
save(V.info_card(["Ouverture de la section football"], big="1939"), "c01_1939", big=True)

# 02 — Un club qui dure
save(V.title_card("Chapitre 2", "Un club qui dure"), "c02_titre")
save(V.timeline([("1937", "Fondation"), ("1939", "Section football"), ("1992", "1re Coupe d'Afrique des clubs"),
                 ("2002", "Coupe des coupes"), ("2017", "2e Ligue des champions"), ("2022", "3e Ligue des champions"),
                 ("2026", "5e du championnat")], title="Le Wydad en quelques dates"), "c02_frise", big=True)
photo("p02_wydad1950", "wydad_1950.jpg", "L'équipe du Wydad en 1950", small=True)
photo("p02_derby1957", "wac_rca_1957.png", "Raja – Wydad, 10 février 1957", small=True)
photo("p02_stade", "stade_mv_panorama.jpg", "Stade Mohammed-V, Casablanca")

# 03 — Le gardien
save(V.title_card("Chapitre 3", "Le gardien", "Badou Zaki"), "c03_titre")
photo("p03_zaki", "zaki_2021.jpg", "Badou Zaki, en 2021", small=True)
save(V.info_card(["Badou Zaki, gardien du Wydad"], big="1978 → 1986"), "c03_wydad", big=True)
save(V.info_card(["Coupe du monde au Mexique :", "le Maroc termine 1er de son groupe,", "une première pour une équipe africaine"], big="1986"), "c03_mondial86", big=True)
save(V.info_card(["Ballon d'or africain", "(France Football)", "Badou Zaki"], big="1986"), "c03_ballon", big=True)

# 04 — 1992
save(V.title_card("Chapitre 4", "1992, la première fois", "Coupe d'Afrique des clubs champions"), "c04_titre")
save(V.map_card(AF, [pt("Casablanca", "main"), pt("Soudan")], routes=[("Casablanca", "Soudan")],
                title="Finale 1992 : Wydad – Al-Hilal"), "m04_soudan", big=True)
save(V.scoreboard("Finale 1992", [
    {"label": "Aller · Casablanca", "home": "WYDAD", "hs": 2, "as_": 0, "away": "AL-HILAL", "scorers": "Daoudi 87' (pén.) · Fertout 90'"},
    {"label": "Retour · Soudan", "home": "AL-HILAL", "hs": 0, "as_": 0, "away": "WYDAD", "scorers": ""}],
    footer="Wydad champion d'Afrique"), "s04_score", big=True)

# 05 — 2002
save(V.title_card("Chapitre 5", "2002, Kumasi", "Coupe d'Afrique des vainqueurs de coupe"), "c05_titre")
save(V.map_card(NAF, [pt("Casablanca", "main"), pt("Kumasi (Ghana)")], routes=[("Casablanca", "Kumasi (Ghana)")],
                title="Finale 2002 : Wydad – Asante Kotoko"), "m05_kumasi", big=True)
save(V.scoreboard("Finale 2002", [
    {"label": "Aller · Casablanca", "home": "WYDAD", "hs": 1, "as_": 0, "away": "ASANTE KOTOKO", "scorers": "Madihi 50'"},
    {"label": "Retour · Kumasi", "home": "ASANTE KOTOKO", "hs": 2, "as_": 1, "away": "WYDAD", "scorers": ""}],
    footer="2-2 · titre aux buts à l'extérieur"), "s05_score", big=True)

# 06 — 2017
save(V.title_card("Chapitre 6", "2017, vingt-cinq ans après", "Ligue des champions de la CAF"), "c06_titre")
save(V.scoreboard("Finale 2011", [
    {"label": "Aller · Casablanca", "home": "WYDAD", "hs": 0, "as_": 0, "away": "ESPÉRANCE", "scorers": ""},
    {"label": "Retour · Tunis", "home": "ESPÉRANCE", "hs": 1, "as_": 0, "away": "WYDAD", "scorers": ""}],
    footer="Espérance de Tunis championne"), "s06_2011", big=True)
save(V.map_card(NAF, [pt("Casablanca", "main"), pt("Alexandrie")], routes=[("Casablanca", "Alexandrie")],
                title="Finale 2017 : Wydad – Al Ahly"), "m06_alex", big=True)
save(V.scoreboard("Finale 2017", [
    {"label": "Aller · Alexandrie", "home": "AL AHLY", "hs": 1, "as_": 1, "away": "WYDAD", "scorers": ""},
    {"label": "Retour · Casablanca", "home": "WYDAD", "hs": 1, "as_": 0, "away": "AL AHLY", "scorers": "El Karti 69' (tête, centre de Bencharki)"}],
    footer="Wydad champion d'Afrique · 2-1"), "s06_2017", big=True)
save(V.info_card(["ans entre deux titres", "en Ligue des champions"], big="25"), "c06_25ans", big=True)
photo("p06_gradins", "stade_mv_gradins.jpg", "Stade Mohammed-V, Casablanca")

# 07 — Radès
save(V.title_card("Chapitre 7", "Radès, la nuit sans vidéo", "31 mai 2019"), "c07_titre")
photo("p07_rades", "rades_stade_b.jpg", "Stade olympique de Radès")
for i in range(5):
    save(V.timeline([("31 mai 2019", "Match arrêté"), ("Ensuite", "Comité exécutif de la CAF : à rejouer"),
                     ("31 juil. 2019", "TAS : comité non compétent"), ("Août 2019", "CAF : Espérance championne"),
                     ("Sept. 2020", "TAS : appel du Wydad rejeté")], active=i, title="Après Radès"), f"t07_{i}", big=True)

# 08 — 2022
save(V.title_card("Chapitre 8", "2022, à la maison", "Stade Mohammed-V, 30 mai 2022"), "c08_titre")
photo("p08_stade", "stade_mv_aerien.jpg", "Stade Mohammed-V, Casablanca")
save(V.info_card(["Finale sur un seul match", "Lieu désigné par la CAF : Casablanca", "(choix contesté par Al Ahly)"]), "c08_lieu", big=True)
save(V.info_card(["Entraîneur du Wydad"], big="Walid Regragui"), "c08_regragui", big=True)
save(V.scoreboard("Finale 2022 · 30 mai", [
    {"label": "Finale unique · Stade Mohammed-V", "home": "WYDAD", "hs": 2, "as_": 0, "away": "AL AHLY", "scorers": "El Moutaraji 15' · 48'"}],
    footer="3e Ligue des champions"), "s08_score", big=True)
save(V.info_card(["Ligues des champions du Wydad"], big="1992 · 2017 · 2022"), "c08_trois", big=True)
save(V.info_card(["Walid Regragui nommé sélectionneur du Maroc", "moins de 3 mois avant la Coupe du monde au Qatar"], big="31 août 2022"), "c08_selection", big=True)

# 09 — Le retour sur terre
save(V.title_card("Chapitre 9", "Le retour sur terre", "2023 – 2026"), "c09_titre")
save(V.scoreboard("Finale 2023", [
    {"label": "Aller · Le Caire", "home": "AL AHLY", "hs": 2, "as_": 1, "away": "WYDAD", "scorers": ""},
    {"label": "Retour · Casablanca", "home": "WYDAD", "hs": 1, "as_": 1, "away": "AL AHLY", "scorers": "Attiyat Allah · Abdelmonem"}],
    footer="Al Ahly gagne 3-2 · son 11e titre"), "s09_2023", big=True)
save(V.map_card((-90, 5, 22, 58), [pt("Casablanca", "main"), pt("Philadelphie")], routes=[("Casablanca", "Philadelphie")], africa_only=False,
                title="Coupe du monde des clubs 2025, aux États-Unis"), "m09_usa", big=True)
save(V.table_card("Coupe du monde des clubs 2025 · groupe G", [
    ("18 juin · Philadelphie", "Manchester City – Wydad", "2-0"),
    ("2e match", "Juventus – Wydad", "4-1"),
    ("3e match", "Al Ain – Wydad", "2-1")], footer="3 matchs · 0 point"), "s09_cdm", big=True)
save(V.info_card(["Botola 2025-2026", "Maghreb de Fès champion (1er titre depuis 41 ans)", "Wydad : 5e"], big="5e"), "c09_botola", big=True)

# 10 — La suite
save(V.title_card("Chapitre 10", "La suite"), "c10_titre")
save(V.pool_illustration(), "c10_piscine", big=True)
save(V.title_card("Prochain épisode", "De l'autre côté de Casablanca", "Abonnez-vous pour ne pas le manquer"), "c10_fin")
