"""Fonds de carte générés par code à partir de Natural Earth (domaine public, via geopandas 0.14).

Choix éditorial : terres fusionnées SANS frontières nationales (aucun tracé de frontière
contestable à l'écran). Sortie : PNG 1920x1080 + JSON des positions des villes en pixels.
Usage : python make_maps.py outdir
"""
import json, os, sys
import geopandas as gpd
from shapely.ops import unary_union
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]; os.makedirs(out, exist_ok=True)
W, H = 1920, 1080
world = gpd.read_file(gpd.datasets.get_path("naturalearth_lowres"))
land = unary_union(list(world.geometry.buffer(0)))

CITIES = {
    "Casablanca": (33.57, -7.59), "Omdurman": (15.64, 32.48), "Kumasi": (6.69, -1.62),
    "Alexandrie": (31.20, 29.92), "Le Caire": (30.04, 31.24), "Radès": (36.77, 10.27),
    "Fès": (34.03, -5.00), "Philadelphie": (39.95, -75.17), "Washington": (38.90, -77.04),
    "Abu Dhabi": (24.45, 54.38), "Al Ain": (24.21, 55.74), "Doha": (25.29, 51.53),
}
# étendue (lon_min, lon_max, lat_min, lat_max), ratio 16:9 respecté au calcul
VIEWS = {
    "maroc": (-32.0, 18.0, 18.0, 46.0, ["Casablanca"]),
    "afrique": (-25.0, 55.0, -12.0, 38.0, ["Casablanca", "Omdurman", "Kumasi", "Alexandrie", "Le Caire", "Radès"]),
    "monde": (-110.0, 70.0, -5.0, 60.0, ["Casablanca", "Philadelphie", "Washington", "Abu Dhabi"]),
}


def fit(lo0, lo1, la0, la1):
    # étend l'étendue pour respecter 16:9 (projection équirectangulaire simple)
    cx, cy = (lo0 + lo1) / 2, (la0 + la1) / 2
    w, h = lo1 - lo0, la1 - la0
    if w / h < W / H:
        w = h * W / H
    else:
        h = w * H / W
    return cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2


meta = {}
for name, (lo0, lo1, la0, la1, cities) in VIEWS.items():
    lo0, lo1, la0, la1 = fit(lo0, lo1, la0, la1)
    px = lambda lon, lat: ((lon - lo0) / (lo1 - lo0) * W, (la1 - lat) / (la1 - la0) * H)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    geoms = land.geoms if hasattr(land, "geoms") else [land]
    for g in geoms:
        for ring in [g.exterior]:
            pts = [px(x, y) for x, y in ring.coords]
            d.polygon(pts, fill=(58, 30, 30, 255), outline=(140, 70, 66, 255))
    glow = img.filter(ImageFilter.GaussianBlur(14))
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base.alpha_composite(glow); base.alpha_composite(img)
    base.save(os.path.join(out, f"map_{name}.png"))
    meta[name] = {c: px(CITIES[c][1], CITIES[c][0]) for c in CITIES}
json.dump(meta, open(os.path.join(out, "maps.json"), "w"), ensure_ascii=False, indent=1)
print("ok", list(meta))
