"""Contenu à l'écran — Wydad AC. Chaque élément : type, position, arguments, at = n° de phrase dans la scène.
Tout texte affiché provient de research/claims.csv (statut confirmé)."""


def K(txt, at=0, y=110):
    return dict(type="kicker", pos=(130, y), args=[txt], at=at)


def T(txt, at=0, y=300, size=64, f="InterDisplay-Bold", x=130, color=None, maxw=1500, delay=0):
    kw = dict(size=size, f=f, maxw=maxw)
    if color:
        kw["color"] = color
    return dict(type="text", pos=(x, y), args=[txt], kw=kw, at=at, delay=delay)


def S(l, a, b, r, label, at, y, win=None):
    return dict(type="score", pos=("c", y), args=[l, a, b, r, label, win], at=at)


def C(title, sub, at, y=700, x=130):
    return dict(type="card", pos=(x, y), args=[title, sub], at=at)


RED = (200, 16, 46)
GREY = (160, 148, 142)
AFR = ["Casablanca"]

SCENES = {
    "S01": [
        dict(at=0, bg=("water",), els=[
            K("Casablanca", 0),
            T("Le record de titres de champion du Maroc.", 0, 330, 70),
            T("Un club né autour d'une piscine.", 1, 470, 70, color=RED),
            T("1937", 3, 640, 200, "InterDisplay-Black")]),
        dict(at=4, bg=("grad",), els=[
            K("Ce film", 4),
            dict(type="timeline", pos=("c", 300), args=[[1937, 1956, 1992, 2002, 2017, 2019, 2022, 2025, 2026]], at=4),
            dict(type="chips", pos=(160, 600), args=[["3 titres africains", "Une finale tranchée par le TAS", "2026 : 5e"]], at=5),
            T("Chaque fait est recoupé. Sources dans la description.", 6, 820, 40, "Inter-Medium", color=GREY)]),
    ],
    "S02": [
        dict(at=0, bg=("map", "maroc", ["Casablanca"], "Casablanca"), els=[
            K("1937 · Casablanca", 0),
            T("Protectorat français", 0, 200, 60),
            T("Accès des Marocains aux piscines : restreint", 1, 290, 40, "Inter-Medium"),
            C("Mohamed Benjelloun Touimi", "à l'origine de la fondation", 2, 760)]),
        dict(at=3, bg=("water",), els=[
            T("WATER-POLO", 3, 360, 190, "InterDisplay-Black"),
            T("Une section sportive pour entrer dans l'eau", 4, 600, 46, "Inter-Medium")]),
        dict(at=5, bg=("grad",), els=[
            K("Fondation", 5),
            T("8 mai 1937", 5, 300, 150, "InterDisplay-Black"),
            T("Wydad Athletic Club", 5, 500, 70, color=RED, delay=0.6),
            T("Origine du nom : plusieurs récits, aucun assez solide pour être retenu.", 6, 760, 38, "Inter-Medium", color=GREY)]),
    ],
    "S03": [
        dict(at=0, bg=("grad",), els=[
            K("La section football", 0),
            T("1939", 0, 260, 260, "InterDisplay-Black"),
            T("Jour exact : sources contradictoires. L'année : certaine.", 1, 620, 42, "Inter-Medium", color=GREY)]),
    ],
    "S04": [
        dict(at=0, bg=("map", "maroc", ["Casablanca"], "Casablanca"), els=[
            K("1956-1957", 0),
            T("Indépendance du Maroc", 1, 200, 64),
            T("Premier championnat de la nouvelle ère", 1, 290, 42, "Inter-Medium"),
            C("Champion : Wydad AC", "saison 1956-1957", 2, 760)]),
        dict(at=5, bg=("grad",), els=[
            K("Titres d'avant l'indépendance", 5),
            dict(type="timeline", pos=("c", 330), args=[[1948, 1949, 1950, 1951, 1955], [1948]], at=6),
            T("Source : palmarès officiel du club. Ces titres comptent dans le total.", 7, 640, 36, "Inter-Medium", color=GREY)]),
    ],
    "S04b": [
        dict(at=0, bg=("grad",), els=[
            K("Le premier derby · 1956-1957", 0),
            C("Wydad AC", "fondé en 1937", 0, 300),
            C("Raja CA", "fondé en 1949", 1, 520),
            S("Raja", 1, 0, "Wydad", "Premier derby", 2, 760, "L")]),
    ],
    "S05": [
        dict(at=0, bg=("grad",), els=[
            K("Le gardien", 0),
            T("BADOU ZAKI", 0, 230, 160, "InterDisplay-Black"),
            T("Gardien du Wydad · 1978–1986", 1, 430, 52),
            T("1986 · Coupe du monde avec le Maroc", 2, 540, 44, "Inter-Medium", color=GREY),
            C("Ballon d'or africain 1986", "meilleur joueur africain de l'année", 3, 700)]),
    ],
    "S06": [
        dict(at=0, bg=("map", "afrique", ["Casablanca", "Omdurman"], "Casablanca", [("Casablanca", "Omdurman")]), els=[
            K("1992 · Premier titre continental", 0),
            T("Coupe d'Afrique des clubs champions · Finale", 1, 190, 48),
            S("Wydad", 2, 0, "Al-Hilal", "Aller · Casablanca", 2, 560),
            S("Al-Hilal", 0, 0, "Wydad", "Retour · Omdurman", 3, 780)]),
        dict(at=5, bg=("grad",), els=[
            T("WYDAD", 5, 300, 180, "InterDisplay-Black"),
            T("Champion d'Afrique · 1992", 5, 520, 70, color=RED)]),
    ],
    "S07": [
        dict(at=0, bg=("map", "afrique", ["Casablanca", "Kumasi"], "Casablanca", [("Casablanca", "Kumasi")]), els=[
            K("2002 · Coupe des vainqueurs de coupe", 0),
            T("Finale contre Asante Kotoko (Ghana)", 1, 190, 48),
            S("Wydad", 1, 0, "Kotoko", "Aller · Casablanca", 2, 560),
            S("Kotoko", 2, 1, "Wydad", "Retour · Kumasi", 3, 780)]),
        dict(at=4, bg=("grad",), els=[
            K("Le calcul", 4),
            T("Cumul : 2 – 2", 4, 260, 110, "InterDisplay-Black"),
            T("Buts à l'extérieur : Wydad 1, Kotoko 0", 6, 470, 56),
            C("Vainqueur : Wydad", "Coupe des vainqueurs de coupe 2002", 7, 680)]),
    ],
    "S08": [
        dict(at=0, bg=("map", "afrique", ["Casablanca", "Alexandrie"], "Casablanca", [("Casablanca", "Alexandrie")]), els=[
            K("2017 · Ligue des champions CAF", 0),
            T("Finale contre Al Ahly (Égypte)", 2, 190, 48),
            S("Al Ahly", 1, 1, "Wydad", "Aller · Borg El Arab, près d'Alexandrie", 3, 560),
            S("Wydad", 1, 0, "Al Ahly", "Retour · Casablanca", 8, 780, "L")]),
        dict(at=5, bg=("grad",), els=[
            T("69'", 5, 200, 260, "InterDisplay-Black", color=RED),
            T("Centre d'Achraf Bencharki", 6, 540, 56),
            T("But de Walid El Karti", 7, 640, 72),
            T("1992 → 2017 : 25 ans d'attente", 10, 840, 44, "Inter-Medium", color=GREY)]),
        dict(at=11, bg=("map", "monde", ["Casablanca", "Abu Dhabi"], "Abu Dhabi", [("Casablanca", "Abu Dhabi")]), els=[
            K("Mondial des clubs 2017 · Émirats arabes unis", 11),
            S("Wydad", 0, 1, "Pachuca", "Après prolongation", 12, 520, "R"),
            S("Urawa", 3, 2, "Wydad", "Match pour la 5e place", 14, 760, "L")]),
    ],
    "S09": [
        dict(at=0, bg=("map", "afrique", ["Radès"], "Radès"), els=[
            K("2019 · Finale de la Ligue des champions", 0),
            T("Contre l'Espérance de Tunis", 0, 190, 52),
            T("Retour · Radès", 2, 300, 44, "Inter-Medium"),
            C("But du Wydad refusé", "l'assistance vidéo ne fonctionne pas", 4, 620),
            C("Le Wydad ne reprend pas le jeu", "", 6, 840)]),
        dict(at=7, bg=("grad",), els=[
            K("La suite se joue loin du terrain", 7),
            C("CAF", "ordonne de rejouer le match", 8, 220),
            C("31 juillet 2019 · TAS", "annule la décision de la CAF", 9, 420),
            C("18 septembre 2020 · TAS", "rejette l'appel du Wydad", 11, 620),
            T("Titre : Espérance de Tunis", 12, 860, 52, color=GREY)]),
    ],
    "S10": [
        dict(at=0, bg=("grad",), els=[
            K("30 mai 2022 · Finale", 0),
            T("Ligue des champions CAF", 0, 175, 64),
            T("Stade Mohammed-V, Casablanca · match unique", 2, 260, 40, "Inter-Medium"),
            S("Wydad", "", "", "Al Ahly", "Finale", 4, 360),
            T("15'  Zouhair El Moutaraji", 5, 600, 56),
            T("48'  Zouhair El Moutaraji", 6, 690, 56),
            S("Wydad", 2, 0, "Al Ahly", "Score final", 7, 800, "L")]),
        dict(at=8, bg=("grad",), els=[
            K("Champion d'Afrique", 8),
            dict(type="timeline", pos=("c", 250), args=[[1992, 2017, 2022]], at=8),
            C("Walid Regragui", "entraîneur du Wydad", 9, 600)]),
        dict(at=10, bg=("grad",), els=[
            dict(type="counter", pos=(130, 160), value=22, label="titres de champion du Maroc · record national", at=11),
            dict(type="timeline", pos=("c", 620), args=[[2015, 2017, 2019, 2021, 2022]], at=13),
            T("Cinq championnats en huit saisons", 14, 860, 44, "Inter-Medium", color=GREY)]),
        dict(at=15, bg=("map", "monde", ["Casablanca", "Doha"], "Doha"), els=[
            K("Walid Regragui", 15),
            T("Juillet 2022 : quitte le Wydad", 15, 190, 48),
            T("Fin août 2022 : sélectionneur du Maroc", 16, 270, 48),
            C("Coupe du monde 2022 · Qatar", "1re sélection africaine en demi-finale", 17, 700),
            T("Demi-finale : France 2 – 0 Maroc", 18, 920, 40, "Inter-Medium", color=GREY)]),
    ],
    "S11": [
        dict(at=0, bg=("map", "afrique", ["Casablanca", "Le Caire"], "Le Caire", [("Casablanca", "Le Caire")]), els=[
            K("Finale 2023", 2),
            T("Troisième finale Wydad – Al Ahly depuis 2017", 3, 190, 46),
            S("Al Ahly", 2, 1, "Wydad", "Aller · Le Caire", 4, 520, "L"),
            S("Wydad", 1, 1, "Al Ahly", "Retour · Casablanca · 11 juin 2023", 5, 740),
            T("Cumul : Al Ahly 3 – 2 Wydad", 6, 960, 40, "Inter-SemiBold", color=GREY)]),
        dict(at=8, bg=("grad",), els=[
            K("Wydad – Al Ahly en finale", 8),
            dict(type="rows", pos=("c", 300), args=[[("2017", "Wydad", True), ("2022", "Wydad", True), ("2023", "Al Ahly", False)]], at=8)]),
    ],
    "S12": [
        dict(at=0, bg=("map", "monde", ["Casablanca", "Philadelphie", "Washington"], "Philadelphie", [("Casablanca", "Philadelphie")]), els=[
            K("Coupe du monde des clubs FIFA 2025 · États-Unis", 0),
            T("Groupe G", 1, 190, 60),
            S("Man. City", 2, 0, "Wydad", "18 juin · Philadelphie", 2, 330, "L"),
            S("Juventus", 4, 1, "Wydad", "22 juin", 3, 560, "L"),
            S("Al Ain", 2, 1, "Wydad", "26 juin · Washington · but : Cassius Mailula", 4, 790, "L")]),
        dict(at=6, bg=("grad",), els=[
            dict(type="counter", pos=(130, 170), value=0, label="point", at=6, size=200),
            dict(type="counter", pos=(760, 170), value=2, label="buts marqués", at=7, size=200),
            dict(type="counter", pos=(1290, 170), value=8, label="buts encaissés", at=7, size=200),
            T("2017 : 2 matchs, 2 défaites.   2025 : 3 matchs, 3 défaites.", 8, 720, 44, "Inter-Medium", color=GREY)]),
    ],
    "S13": [
        dict(at=0, bg=("map", "maroc", ["Casablanca", "Fès"], "Fès"), els=[
            K("Botola 2025-2026", 0),
            dict(type="rows", pos=("c", 300), args=[[("1. Maghreb de Fès", "champion · 5 juillet 2026", True),
                                                     ("…", "", False), ("5. Wydad AC", "", False)]], at=1),
            T("Record de titres nationaux : 22", 3, 700, 52, color=GREY)]),
    ],
    "S14": [
        dict(at=0, bg=("water",), els=[
            T("1937 – 2026", 0, 260, 140, "InterDisplay-Black"),
            T("25 ans entre deux titres de champion d'Afrique", 2, 470, 50),
            T("Entrer dans l'eau quand on vous ferme la porte.", 4, 640, 58, color=RED)]),
    ],
}

CHAPTERS = {
    "S02": ("1", "Né dans l'eau", "1937"), "S03": ("2", "Le ballon", "1939"), "S04": ("3", "Un pays libre", "1956"),
    "S04b": ("4", "Le voisin", "1949"), "S05": ("5", "Le gardien", "1978–1986"), "S06": ("6", "Première étoile", "1992"),
    "S07": ("7", "Le but à l'extérieur", "2002"), "S08": ("8", "Vingt-cinq ans après", "2017"),
    "S09": ("9", "Radès", "2019"), "S10": ("10", "La nuit El Moutaraji", "2022"), "S11": ("11", "La revanche", "2023"),
    "S12": ("12", "Face au monde", "2025"), "S13": ("13", "Le présent", "2026"), "S14": ("14", "Le détour", ""),
}

CARDS = {k: dict(at=0, bg=("grad",), els=[
    T(f"Chapitre {n}", 0, 360, 34, "Inter-SemiBold", color=RED, delay=0.1),
    T(title, 0, 420, 110, "InterDisplay-Black", delay=0.25),
    T(year, 0, 570, 54, "Inter-Medium", color=GREY, delay=0.5)]) for k, (n, title, year) in CHAPTERS.items()}
CARDS["title"] = dict(at=0, bg=("water",), els=[
    T("WYDAD", 0, 300, 240, "InterDisplay-Black", x=130, delay=0.2),
    T("Le club né dans l'eau", 0, 580, 72, color=RED, delay=0.8),
    T("Casablanca · 1937 – 2026", 0, 690, 44, "Inter-Medium", color=GREY, delay=1.3)])
CARDS["outro"] = dict(at=0, bg=("grad",), els=[
    T("Sources : voir la description", 0, 300, 52, delay=0.2),
    T("Musique : Kevin MacLeod (incompetech.com) — Licence CC BY 4.0", 0, 420, 36, "Inter-Medium", color=GREY, delay=0.5),
    T("Voix de synthèse (Chatterbox, voix fictive de la chaîne) · Cartes : Natural Earth", 0, 480, 36, "Inter-Medium", color=GREY, delay=0.7),
    T("Aucune image de match diffusée : visuels générés pour ce film.", 0, 540, 36, "Inter-Medium", color=GREY, delay=0.9)])
