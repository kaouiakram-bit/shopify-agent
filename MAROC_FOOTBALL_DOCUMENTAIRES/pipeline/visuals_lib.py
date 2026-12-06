"""Reusable graphics for the documentaries (PIL only, 1920x1080 or larger for camera moves).

Channel look: charcoal background, off-white text, club colour accent, Inter fonts (SIL OFL).
Every function returns a PIL.Image. Maps draw continent silhouettes WITHOUT internal
borders (see documentation/decisions.md: avoids disputed borders).
"""
import json, math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "..", "assets", "fonts")
W, H = 1920, 1080
BG = (18, 18, 20)
INK = (242, 237, 228)
MUTED = (160, 154, 146)
GOLD = (214, 178, 94)

AFRICA_ISO = {12, 24, 72, 108, 120, 132, 140, 148, 174, 178, 180, 204, 226, 231, 232, 262, 266, 270, 288, 324,
              384, 404, 426, 430, 434, 450, 454, 466, 478, 480, 504, 508, 516, 562, 566, 624, 646, 686, 694,
              706, 710, 716, 728, 729, 732, 748, 768, 788, 800, 818, 834, 854, 894}


def font(weight="Bold", size=60):
    name = {"Black": "InterDisplay-Black", "DBold": "InterDisplay-Bold"}.get(weight, f"Inter-{weight}")
    return ImageFont.truetype(os.path.join(FONTS, name + ".otf"), size)


def background(w=W, h=H, accent=None):
    img = Image.new("RGB", (w, h), BG)
    # soft radial light + vignette
    glow = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(glow)
    d.ellipse([w * 0.15, -h * 0.4, w * 1.1, h * 0.9], fill=60)
    glow = glow.filter(ImageFilter.GaussianBlur(220))
    tint = Image.new("RGB", (w, h), accent or (60, 60, 66))
    img = Image.composite(tint, img, glow)
    noise = Image.effect_noise((w, h), 18).convert("RGB")
    img = Image.blend(img, noise, 0.035)
    return img


def text_center(d, xy, s, f, fill=INK, anchor="mm"):
    d.text(xy, s, font=f, fill=fill, anchor=anchor)


def wrap(s, f, maxw, d):
    words, lines, cur = s.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if d.textlength(t, font=f) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = w_
    if cur:
        lines.append(cur)
    return lines


def title_card(kicker, title, sub=None, accent=(176, 21, 30)):
    img = background(accent=accent)
    d = ImageDraw.Draw(img)
    fk, ft, fs = font("SemiBold", 34), font("Black", 118), font("Medium", 44)
    d.rectangle([W / 2 - 60, 330, W / 2 + 60, 338], fill=accent)
    text_center(d, (W / 2, 390), kicker.upper(), fk, fill=GOLD)
    lines = wrap(title, ft, 1600, d)
    y = 500 if len(lines) == 1 else 450
    for ln in lines:
        text_center(d, (W / 2, y), ln, ft); y += 130
    if sub:
        for ln in wrap(sub, fs, 1500, d):
            text_center(d, (W / 2, y + 20), ln, fs, fill=MUTED); y += 58
    return img


def info_card(lines, accent=(176, 21, 30), big=None, note=None):
    """Centered statement card. lines: list of str. big: optional large figure on top."""
    img = background(accent=accent)
    d = ImageDraw.Draw(img)
    y = 300
    if big:
        fb = font("Black", 210)
        text_center(d, (W / 2, 380), big, fb, fill=INK); y = 560
    fl = font("Bold", 62)
    for ln in lines:
        for l2 in wrap(ln, fl, 1600, d):
            text_center(d, (W / 2, y), l2, fl); y += 82
    if note:
        text_center(d, (W / 2, H - 90), note, font("Medium", 30), fill=MUTED)
    return img


def photo(path, w=W, h=H, caption=None, credit=None, grade=True, focus=(0.5, 0.45)):
    """Cover-crop a photo to w x h, light grading, caption + credit bands."""
    src = Image.open(path)
    src = ImageOps.exif_transpose(src).convert("RGB")
    img = ImageOps.fit(src, (w, h), Image.LANCZOS, centering=focus)
    if grade:
        img = Image.blend(img, ImageOps.autocontrast(img, cutoff=1), 0.5)
        shade = Image.new("L", (w, h), 0)
        sd = ImageDraw.Draw(shade)
        for i in range(520):
            sd.line([(0, h - i), (w, h - i)], fill=int(225 * (1 - i / 520) ** 1.3))
        img = Image.composite(Image.new("RGB", (w, h), (0, 0, 0)), img, shade)
    d = ImageDraw.Draw(img)
    sx = w / W
    # oversized canvases get camera moves: keep the text inside the part that always stays on screen
    mx, my = max(0, w - W), max(0, h - H)
    if caption:
        for dx, dy in ((2, 2), (3, 3)):  # soft drop shadow for bright photos
            d.text((int(90 * sx) + mx + dx, h - int(120 * sx) - my + dy), caption, font=font("Bold", int(48 * sx)), fill=(0, 0, 0), anchor="ls")
        d.text((int(90 * sx) + mx, h - int(120 * sx) - my), caption, font=font("Bold", int(48 * sx)), fill=INK, anchor="ls")
    if credit:
        d.text((int(90 * sx) + mx, h - int(68 * sx) - my), credit, font=font("Regular", int(24 * sx)), fill=MUTED, anchor="ls")
    return img


def letterbox_photo(path, caption=None, credit=None, accent=(176, 21, 30)):
    """For small/archive images: shown whole on the branded background, never upscaled blurry."""
    img = background(accent=accent)
    src = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    maxw, maxh = 1500, 760
    r = min(maxw / src.width, maxh / src.height)
    src = src.resize((int(src.width * r), int(src.height * r)), Image.LANCZOS)
    x, y = (W - src.width) // 2, 110
    shadow = Image.new("L", (src.width + 60, src.height + 60), 0)
    ImageDraw.Draw(shadow).rectangle([30, 30, src.width + 30, src.height + 30], fill=150)
    img.paste((0, 0, 0), (x - 30, y - 10), shadow.filter(ImageFilter.GaussianBlur(18)))
    img.paste(src, (x, y))
    d = ImageDraw.Draw(img)
    if caption:
        text_center(d, (W / 2, y + src.height + 70), caption, font("Bold", 44))
    if credit:
        text_center(d, (W / 2, y + src.height + 118), credit, font("Regular", 24), fill=MUTED)
    return img


# ---------- maps ----------
def _decode_topo(path):
    topo = json.load(open(path))
    sc, tr = topo["transform"]["scale"], topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0; pts = []
        for dx, dy in arc:
            x += dx; y += dy
            pts.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
        arcs.append(pts)

    def ring(idx):
        pts = []
        for i in idx:
            a = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts.extend(a if not pts else a[1:])
        return pts
    out = []
    for g in topo["objects"]["countries"]["geometries"]:
        polys = []
        if g["type"] == "Polygon":
            polys = [g["arcs"]]
        elif g["type"] == "MultiPolygon":
            polys = g["arcs"]
        out.append((int(g.get("id", -1)) if str(g.get("id", "-1")).lstrip("-").isdigit() else -1,
                    [[ring(r) for r in p] for p in polys]))
    return out


_GEO = None


def geo():
    global _GEO
    if _GEO is None:
        _GEO = _decode_topo(os.path.join(HERE, "..", "assets", "geo", "world-110m.topojson"))
    return _GEO


def map_card(bbox, points, routes=(), title=None, africa_only=True, accent=(176, 21, 30), w=W, h=H, note=None):
    """bbox=(lon0,lat0,lon1,lat1). points=[(name,lat,lon,'main'|'minor')]. routes=[(nameA,nameB)]."""
    S = 2  # supersampling
    img = background(w * S, h * S, accent=(40, 40, 46))
    land = Image.new("L", (w * S, h * S), 0)
    d = ImageDraw.Draw(land)
    lon0, lat0, lon1, lat1 = bbox
    # keep aspect: equirectangular scaled with cos(mid lat)
    kx = math.cos(math.radians((lat0 + lat1) / 2))
    sx = (w * S) / ((lon1 - lon0) * kx)
    sy = (h * S) / (lat1 - lat0)
    s = min(sx, sy)
    ox = (w * S - (lon1 - lon0) * kx * s) / 2
    oy = (h * S - (lat1 - lat0) * s) / 2

    def P(lat, lon):
        return (ox + (lon - lon0) * kx * s, oy + (lat1 - lat) * s)
    for iso, polys in geo():
        if africa_only and iso not in AFRICA_ISO:
            continue
        for p in polys:
            for k, r in enumerate(p):
                xy = [P(la, lo) for lo, la in r]
                if len(xy) > 2:
                    d.polygon(xy, fill=0 if k else 255)
    if africa_only:  # other land very faint, for context
        ctx = Image.new("L", (w * S, h * S), 0)
        dc = ImageDraw.Draw(ctx)
        for iso, polys in geo():
            if iso in AFRICA_ISO:
                continue
            for p in polys:
                xy = [P(la, lo) for lo, la in p[0]]
                if len(xy) > 2:
                    dc.polygon(xy, fill=255)
        img.paste((44, 44, 50), (0, 0), ctx)
    img.paste((70, 68, 66), (0, 0), land)
    edge = land.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(3))
    img.paste((120, 116, 110), (0, 0), edge)
    dd = ImageDraw.Draw(img)
    named = {n: P(la, lo) for n, la, lo, _ in points}
    for a, b in routes:
        (x0, y0), (x1, y1) = named[a], named[b]
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2 - 0.18 * math.hypot(x1 - x0, y1 - y0)
        pts = [((1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1)
               for t in [i / 80 for i in range(81)]]
        for i in range(0, 80, 2):
            dd.line([pts[i], pts[i + 1]], fill=GOLD, width=6 * S // 2 * 2)
    for n, la, lo, kind in points:
        x, y = P(la, lo)
        r = (16 if kind == "main" else 11) * S
        col = accent if kind == "main" else INK
        dd.ellipse([x - r - 6 * S, y - r - 6 * S, x + r + 6 * S, y + r + 6 * S], fill=(18, 18, 20))
        dd.ellipse([x - r, y - r, x + r, y + r], fill=col)
        f = font("Bold" if kind == "main" else "SemiBold", (44 if kind == "main" else 36) * S)
        dd.text((x + r + 14 * S, y), n, font=f, fill=INK, anchor="lm",
                stroke_width=4 * S, stroke_fill=(18, 18, 20))
    if title:
        dd.text((90 * S, 110 * S), title, font=font("Black", 64 * S), fill=INK, anchor="ls")
    dd.text((w * S - 40 * S, h * S - 30 * S), note or "Carte schématique — fond Natural Earth (domaine public)",
            font=font("Regular", 20 * S), fill=MUTED, anchor="rs")
    return img.resize((w, h), Image.LANCZOS)


# ---------- football graphics ----------
def scoreboard(title, legs, footer=None, accent=(176, 21, 30)):
    """legs: list of dicts {label, home, hs, as_, away, scorers}. Wydad name gets the accent."""
    img = background(accent=accent)
    d = ImageDraw.Draw(img)
    d.text((W / 2, 150), title, font=font("Black", 70), fill=INK, anchor="mm")
    n = len(legs)
    top = 300 if n > 1 else 400
    gap = 250 if n == 2 else 200
    for i, L in enumerate(legs):
        y = top + i * gap
        d.text((W / 2, y - 62), L["label"].upper(), font=font("SemiBold", 30), fill=GOLD, anchor="mm")
        d.rounded_rectangle([260, y - 35, W - 260, y + 65], 18, fill=(30, 30, 34))
        fn, fsc = font("Bold", 50), font("Black", 72)
        for name, x, anc in ((L["home"], W / 2 - 160, "rm"), (L["away"], W / 2 + 160, "lm")):
            col = accent if "WYDAD" in name.upper() else INK
            if col == accent:
                col = (235, 60, 60)
            d.text((x, y + 15), name, font=fn, fill=col, anchor=anc)
        d.text((W / 2, y + 15), f"{L['hs']} – {L['as_']}", font=fsc, fill=INK, anchor="mm")
        if L.get("scorers"):
            d.text((W / 2, y + 102), L["scorers"], font=font("Medium", 30), fill=MUTED, anchor="mm")
    if footer:
        d.rounded_rectangle([W / 2 - 520, H - 170, W / 2 + 520, H - 90], 40, fill=accent)
        d.text((W / 2, H - 130), footer, font=font("Bold", 40), fill=INK, anchor="mm")
    return img


def timeline(events, active=None, title=None, accent=(176, 21, 30)):
    """events: list of (date_label, text). active: index highlighted (others dimmed after it)."""
    img = background(accent=accent)
    d = ImageDraw.Draw(img)
    if title:
        d.text((W / 2, 130), title, font=font("Black", 64), fill=INK, anchor="mm")
    n = len(events)
    x0, x1, y = 200, W - 200, 470
    d.line([(x0, y), (x1, y)], fill=(90, 88, 84), width=6)
    for i, (dl, tx) in enumerate(events):
        x = x0 + (x1 - x0) * (i / (n - 1) if n > 1 else 0.5)
        on = active is None or i <= active
        col = (235, 60, 60) if (active is not None and i == active) else (INK if on else (80, 78, 76))
        r = 22 if (active is not None and i == active) else 15
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
        d.text((x, y - 60), dl, font=font("Black", 40 if n <= 6 else 32), fill=col, anchor="mm")
        fy = y + 70
        for ln in wrap(tx, font("Medium", 28), 260 if n > 5 else 330, d):
            d.text((x, fy), ln, font=font("Medium", 28), fill=col if on else (80, 78, 76), anchor="mm"); fy += 36
    return img


def table_card(title, rows, footer=None, accent=(176, 21, 30)):
    """rows: list of (left, middle, right) strings."""
    img = background(accent=accent)
    d = ImageDraw.Draw(img)
    d.text((W / 2, 170), title, font=font("Black", 66), fill=INK, anchor="mm")
    y = 330
    for l, m, r in rows:
        d.rounded_rectangle([300, y - 48, W - 300, y + 48], 16, fill=(30, 30, 34))
        d.text((340, y), l, font=font("SemiBold", 36), fill=MUTED, anchor="lm")
        d.text((W / 2 + 40, y), m, font=font("Bold", 44), fill=INK, anchor="mm")
        d.text((W - 340, y), r, font=font("Black", 48), fill=INK, anchor="rm")
        y += 120
    if footer:
        d.text((W / 2, y + 60), footer, font=font("Bold", 50), fill=(235, 60, 60), anchor="mm")
    return img


def pool_illustration(text=None):
    """Stylised swimming pool (clearly an illustration)."""
    S = 2
    img = Image.new("RGB", (W * S, H * S), (12, 70, 110))
    d = ImageDraw.Draw(img)
    for i in range(0, H * S, 6):
        c = int(12 + 30 * i / (H * S))
        d.line([(0, i), (W * S, i)], fill=(c, 90 + c, 140 + c // 2))
    import random
    rnd = random.Random(1937)
    for _ in range(900):
        x, y = rnd.uniform(0, W * S), rnd.uniform(0, H * S)
        l = rnd.uniform(30, 140)
        d.arc([x, y, x + l, y + l / 3], 200, 340, fill=(140, 210, 240), width=3)
    for k in range(1, 6):
        y = k * H * S / 6
        for x in range(0, W * S, 36):
            col = (176, 21, 30) if (x // 36) % 2 else (242, 237, 228)
            d.ellipse([x, y - 10, x + 28, y + 10], fill=col)
    img = img.filter(ImageFilter.GaussianBlur(1.2)).resize((W, H), Image.LANCZOS)
    d = ImageDraw.Draw(img)
    if text:
        d.text((W / 2, H / 2), text, font=font("Black", 110), fill=INK, anchor="mm", stroke_width=6, stroke_fill=(10, 40, 70))
    d.text((W - 40, H - 30), "Illustration", font=font("Regular", 22), fill=(200, 220, 230), anchor="rs")
    return img
