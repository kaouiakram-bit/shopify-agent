"""Rendu vidéo 1920x1080 des visuels générés par code, synchronisés sur timings.json.

Chaque scène = pages ; chaque élément apparaît au début de la phrase k de la scène.
Le spec (contenu à l'écran) est dans un module séparé, propre à chaque club.
Usage : python render.py spec_module timings.json maps_dir out.mp4 [--only S01,S02] [--fps 25]
"""
import argparse, importlib.util, json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1920, 1080
BG = (16, 7, 8); RED = (200, 16, 46); CREAM = (243, 237, 228); GREY = (160, 148, 142); DIM = (95, 82, 80)
FD = "/usr/share/fonts/opentype/inter/"
_fc = {}


def font(name, size):
    k = (name, size)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(FD + name + ".otf", size)
    return _fc[k]


def ease(p):
    p = max(0.0, min(1.0, p)); return 1 - (1 - p) ** 3


# ---------- éléments (images RGBA pré-rendues) ----------
def text_img(txt, size=48, color=CREAM, f="Inter-Medium", maxw=1600, spacing=1.18, track=0):
    fo = font(f, size)
    words, lines, cur = txt.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if fo.getlength(t) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    lines.append(cur)
    lh = int(size * spacing)
    wd = int(max(fo.getlength(l) for l in lines)) + 8
    im = Image.new("RGBA", (wd, lh * len(lines) + int(size * 0.3)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, l in enumerate(lines):
        d.text((0, i * lh), l, font=fo, fill=color)
    return im


def kicker_img(txt):
    t = text_img(txt.upper(), 30, RED, "Inter-SemiBold")
    im = Image.new("RGBA", (t.width + 70, t.height + 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(im); d.rectangle([0, 14, 44, 18], fill=RED)
    im.alpha_composite(t, (70, 0)); return im


def score_img(left, sl, sr, right, label="", win=None):
    """win : 'L' / 'R' / None pour mettre le vainqueur en avant."""
    w, h = 1400, 150
    im = Image.new("RGBA", (w, h + 50), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if label:
        d.text((0, 0), label.upper(), font=font("Inter-SemiBold", 26), fill=GREY)
    y = 44
    d.rounded_rectangle([0, y, w, y + h], 18, fill=(34, 16, 17, 235), outline=(70, 36, 36, 255), width=2)
    fo = font("InterDisplay-Bold", 56)
    cl = CREAM if win != "R" else GREY; cr = CREAM if win != "L" else GREY
    d.text((50, y + h / 2), left, font=fo, fill=cl, anchor="lm")
    d.text((w - 50, y + h / 2), right, font=fo, fill=cr, anchor="rm")
    box = [w / 2 - 130, y + 18, w / 2 + 130, y + h - 18]
    d.rounded_rectangle(box, 14, fill=RED)
    d.text((w / 2, y + h / 2), f"{sl} – {sr}", font=font("InterDisplay-Black", 70), fill=CREAM, anchor="mm")
    return im


def card_img(title, sub, w=1100):
    t = text_img(title, 64, CREAM, "InterDisplay-Bold", w - 80)
    s = text_img(sub, 34, GREY, "Inter-Medium", w - 80) if sub else None
    h = t.height + (s.height + 10 if s else 0) + 70
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 10, h], fill=RED)
    im.alpha_composite(t, (40, 28))
    if s:
        im.alpha_composite(s, (42, 28 + t.height + 6))
    return im


def chips_img(items):
    fo = font("Inter-SemiBold", 34); pad = 28; gap = 24
    ws = [int(fo.getlength(t)) + 2 * pad for t in items]
    im = Image.new("RGBA", (sum(ws) + gap * (len(items) - 1), 84), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    x = 0
    for t, w in zip(items, ws):
        d.rounded_rectangle([x, 0, x + w, 80], 40, outline=RED, width=3, fill=(30, 12, 13, 220))
        d.text((x + w / 2, 40), t, font=fo, fill=CREAM, anchor="mm"); x += w + gap
    return im


def timeline_img(years, hi=None, label_below=None, w=1600):
    im = Image.new("RGBA", (w, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.line([20, 80, w - 20, 80], fill=DIM, width=4)
    n = len(years)
    for i, y in enumerate(years):
        x = 60 + i * (w - 120) / max(1, n - 1)
        on = hi is None or y in hi
        d.ellipse([x - 14, 66, x + 14, 94], fill=RED if on else DIM)
        d.text((x, 30), str(y), font=font("InterDisplay-Bold", 40), fill=CREAM if on else GREY, anchor="mm")
        if label_below and i < len(label_below) and label_below[i]:
            d.text((x, 130), label_below[i], font=font("Inter-Medium", 26), fill=GREY, anchor="mm")
    return im


def rows_img(rows, w=1300):
    """rows : liste de (gauche, droite, en_avant)."""
    fo = font("Inter-SemiBold", 44); h = 92
    im = Image.new("RGBA", (w, h * len(rows)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i, (l, r, hl) in enumerate(rows):
        y = i * h
        d.rounded_rectangle([0, y + 6, w, y + h - 6], 12, fill=(120, 14, 34, 230) if hl else (34, 16, 17, 220))
        d.text((32, y + h / 2), l, font=fo, fill=CREAM, anchor="lm")
        d.text((w - 32, y + h / 2), r, font=fo, fill=CREAM if hl else GREY, anchor="rm")
    return im


BUILDERS = dict(text=text_img, kicker=kicker_img, score=score_img, card=card_img, chips=chips_img,
                timeline=timeline_img, rows=rows_img)


# ---------- fonds ----------
def vignette():
    y, x = np.mgrid[0:H, 0:W]
    r = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    return np.clip(1.05 - 0.28 * r ** 2, 0.55, 1)[..., None].astype(np.float32)


VIG = vignette()
RNG = np.random.default_rng(3)
GRAIN = [RNG.normal(0, 2.2, (H // 4, W // 4, 1)).astype(np.float32).repeat(4, 0).repeat(4, 1) for _ in range(2)]


def grad_bg():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    g = np.exp(-(((x - W * 0.72) / 900) ** 2 + ((y - H * 0.3) / 700) ** 2))
    base = np.array(BG, np.float32)[None, None] + g[..., None] * np.array([46, 8, 12], np.float32)
    return base


GRAD = grad_bg()


def water_frame(t):
    h, w = 270, 480
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (np.sin(x / 23 + t * 0.9) + np.sin((x + y) / 31 - t * 0.7) + np.sin(y / 17 + t * 1.1)
         + np.sin(np.sqrt((x - 240) ** 2 + (y - 135) ** 2) / 11 - t * 1.4))
    c = np.clip((v + 4) / 8, 0, 1) ** 3
    img = np.stack([10 + 30 * c, 28 + 90 * c, 38 + 110 * c], -1).astype(np.uint8)
    return np.asarray(Image.fromarray(img).resize((W, H), Image.BILINEAR), np.float32)


class Bg:
    def __init__(self, spec, maps_dir, maps_meta, dur):
        self.kind = spec[0]; self.dur = dur; self.spec = spec
        if self.kind == "map":
            m = Image.open(os.path.join(maps_dir, f"map_{spec[1]}.png"))
            base = Image.fromarray(GRAD.astype(np.uint8)).convert("RGBA"); base.alpha_composite(m)
            self.img = base.convert("RGB"); self.pts = maps_meta[spec[1]]
            self.cities = spec[2]; self.focus = self.pts[spec[3]] if len(spec) > 3 else (W / 2, H / 2)
            self.links = spec[4] if len(spec) > 4 else []

    def frame(self, t):
        if self.kind == "water":
            return water_frame(t) * 0.85 + GRAD * 0.15
        if self.kind == "map":
            z = 1.0 + 0.10 * (t / max(self.dur, 1))
            fx, fy = self.focus
            cw, ch = W / z, H / z
            x0 = min(max(fx - cw / 2, 0), W - cw); y0 = min(max(fy - ch / 2, 0), H - ch)
            im = self.img.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.BILINEAR)
            d = ImageDraw.Draw(im)
            tr = lambda p: ((p[0] - x0) * z, (p[1] - y0) * z)
            for a_, b_ in self.links:
                pa, pb = tr(self.pts[a_]), tr(self.pts[b_])
                d.line([pa, pb], fill=(200, 16, 46), width=3)
            for c in self.cities:
                x, y = tr(self.pts[c]); r = 9 + 5 * (0.5 + 0.5 * math.sin(t * 3))
                d.ellipse([x - r - 8, y - r - 8, x + r + 8, y + r + 8], outline=(200, 16, 46), width=2)
                d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(243, 237, 228))
                dy = {"Washington": 30, "Philadelphie": -26, "Al Ain": 30}.get(c, -2)
                d.text((x + 22, y + dy), c, font=font("Inter-SemiBold", 34), fill=(243, 237, 228), anchor="lm")
            d.text((W - 40, H - 30), "Carte stylisée — Natural Earth (domaine public)", font=font("Inter-Regular", 20),
                   fill=(130, 118, 112), anchor="rs")
            return np.asarray(im, np.float32)
        return GRAD


# ---------- moteur ----------
class Elem:
    def __init__(self, e, t_on):
        kind, pos, args = e["type"], e["pos"], e.get("args", [])
        self.img = BUILDERS[kind](*args, **e.get("kw", {}))
        x, y = pos
        if x == "c":
            x = (W - self.img.width) // 2
        self.x, self.y = int(x), int(y); self.t_on = t_on; self.cache = {}

    def draw(self, canvas, t, fade_out=1.0):
        p = ease((t - self.t_on) / 0.55)
        if p <= 0:
            return
        a = round(p * fade_out, 2)
        if a not in self.cache:
            im = self.img.copy()
            if a < 1:
                al = im.getchannel("A").point(lambda v: int(v * a)); im.putalpha(al)
            self.cache[a] = im
        canvas.alpha_composite(self.cache[a], (self.x, self.y + int((1 - p) * 28)))


def special_counter(e, t, t_on, canvas):
    p = ease((t - t_on) / 1.6)
    if t < t_on:
        return
    v = e["value"]; cur = int(round(v * p))
    d = ImageDraw.Draw(canvas)
    d.text(e["pos"], str(cur), font=font("InterDisplay-Black", e.get("size", 220)), fill=CREAM)
    if e.get("label"):
        d.text((e["pos"][0] + 6, e["pos"][1] + e.get("size", 220) * 1.12), e["label"], font=font("Inter-Medium", 38), fill=GREY)


def render(spec, timings, maps_dir, out, only=None, fps=25):
    meta = json.load(open(os.path.join(maps_dir, "maps.json")))
    sents = timings["sentences"]
    segs = [s for s in timings["scenes"] if not only or s["id"] in only or s.get("next") in only]
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "10M", "-bufsize", "20M",
                           "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    fi = 0
    for sc in segs:
        t0, t1 = sc["start"], sc["end"]
        if sc["kind"] in ("chapter", "title", "outro"):
            key = sc["kind"] if sc["kind"] != "chapter" else sc["next"]
            pages = [spec.CARDS[key]] if key in spec.CARDS else [dict(at=0, bg=("grad",), els=[])]
            starts = [t0]
        else:
            ss = [s for s in sents if s["scene"] == sc["id"]]
            pages = spec.SCENES.get(sc["id"], [dict(at=0, bg=("grad",), els=[])])
            starts = [ss[min(p["at"], len(ss) - 1)]["start"] if p["at"] > 0 else t0 for p in pages]
        built = []
        for pi, p in enumerate(pages):
            pend = starts[pi + 1] if pi + 1 < len(pages) else t1
            bg = Bg(p["bg"], maps_dir, meta, pend - starts[pi])
            els = []
            for e in p["els"]:
                k = e.get("at", 0)
                if sc["kind"] == "scene":
                    ss = [s for s in sents if s["scene"] == sc["id"]]
                    ton = ss[min(k, len(ss) - 1)]["start"] + e.get("delay", 0)
                else:
                    ton = t0 + e.get("delay", 0.3)
                els.append((e, ton))
            built.append((starts[pi], pend, bg, [(Elem(e, ton) if e["type"] != "counter" else (e, ton)) for e, ton in els]))
        f0, f1 = int(round(t0 * fps)), int(round(t1 * fps))
        for i in range(f0, f1):
            t = i / fps
            for ps, pe, bg, els in built:
                if ps <= t < pe or (pe == t1 and t >= ps):
                    break
            arr = bg.frame(t - ps)
            canvas = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert("RGBA")
            fo = ease((pe - t) / 0.4) if pe - t < 0.4 else 1.0
            for el in els:
                if isinstance(el, Elem):
                    el.draw(canvas, t, fo)
                else:
                    special_counter(el[0], t, el[1], canvas)
            fin = ease((t - ps) / 0.4)  # fondu d'entrée de page
            arr = np.asarray(canvas.convert("RGB"), np.float32) * VIG * (0.25 + 0.75 * fin) + GRAIN[(fi // 6) % 2]
            ff.stdin.write(np.clip(arr, 0, 255).astype(np.uint8).tobytes()); fi += 1
        print(sc["id"], f"{t1-t0:.1f}s", flush=True)
    ff.stdin.close(); ff.wait()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("spec"); ap.add_argument("timings"); ap.add_argument("maps"); ap.add_argument("out")
    ap.add_argument("--only", default=""); ap.add_argument("--fps", type=int, default=25)
    a = ap.parse_args()
    sp = importlib.util.spec_from_file_location("spec", a.spec); spec = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(spec)
    render(spec, json.load(open(a.timings)), a.maps, a.out, set(a.only.split(",")) if a.only else None, a.fps)
