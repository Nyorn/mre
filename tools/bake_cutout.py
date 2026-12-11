# Usage: py tools/bake_cutout.py <src> <name> <max_w> [crop]
# Chroma-green (#00FF00) visualisation -> static/viz/<name>.webp with alpha (keyed, de-spilled, optional crop to the object).
import os, sys
import numpy as np
from PIL import Image, ImageFilter

src, name, mw = sys.argv[1], sys.argv[2], int(sys.argv[3])
crop = len(sys.argv) > 4 and sys.argv[4] == "crop"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "viz")

a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
gx = G - np.maximum(R, B)  # "greenness"
border = np.concatenate([gx[:6].ravel(), gx[-6:].ravel(), gx[:, :6].ravel(), gx[:, -6:].ravel()])
gk = float(np.median(border[border > 40])) if (border > 40).any() else 200.0
lo, hi = 0.33 * gk, 0.66 * gk
alpha = 1 - np.clip((gx - lo) / (hi - lo), 0, 1)
# soften the matte edge a touch and pull it in by ~1 px (kills the green fringe)
am = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
alpha = np.asarray(am).astype(np.float32) / 255
# de-spill: where the key leaked into the object, clamp green to the other channels
spill = (gx > 8) & (alpha < 0.999) | (gx > 0.25 * gk)
G2 = np.where(spill, np.minimum(G, np.maximum(R, B) * 1.02 + 4), G)
rgba = np.dstack([R, G2, B, alpha * 255]).clip(0, 255).astype(np.uint8)
im = Image.fromarray(rgba, "RGBA")
if crop:
    ys, xs = np.where(alpha > 0.05)
    pad = 12
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad), min(im.height, ys.max() + pad)))
if im.width > mw:
    im = im.resize((mw, round(im.height * mw / im.width)), Image.Resampling.LANCZOS)
out = os.path.join(OUT, f"{name}.webp")
im.save(out, quality=82, method=6, alpha_quality=90)
print(name, im.size, os.path.getsize(out), "key", round(gk), "opaque%", round(float((alpha > 0.5).mean()) * 100, 1))
