"""Miniature 1280x720 générée par code (aucune image tierce)."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import render as R

out = sys.argv[1]
arr = R.water_frame(2.0) * 1.15
im = Image.fromarray(np.clip(arr * R.VIG, 0, 255).astype(np.uint8)).convert("RGBA")
d = ImageDraw.Draw(im)
# bandeau rouge diagonal
band = Image.new("RGBA", (R.W, R.H), (0, 0, 0, 0)); bd = ImageDraw.Draw(band)
bd.polygon([(0, 930), (R.W, 700), (R.W, 1080), (0, 1080)], fill=(200, 16, 46, 255))
im.alpha_composite(band)
def shadowed(txt, xy, f, size, fill):
    fo = R.font(f, size)
    sh = Image.new("RGBA", (R.W, R.H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0] + 8, xy[1] + 10), txt, font=fo, fill=(0, 0, 0, 200))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    ImageDraw.Draw(im).text(xy, txt, font=fo, fill=fill)
shadowed("WYDAD", (90, 40), "InterDisplay-Black", 330, (243, 237, 228))
shadowed("NÉ DANS", (100, 420), "InterDisplay-Black", 150, (243, 237, 228))
shadowed("L'EAU.", (100, 580), "InterDisplay-Black", 150, (243, 237, 228))
shadowed("1937", (1450, 850), "InterDisplay-Black", 170, (16, 7, 8))
im.convert("RGB").resize((1280, 720), Image.LANCZOS).save(out, quality=92)
print("ok", out)
