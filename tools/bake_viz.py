# Usage: py tools/bake_viz.py <src image> <name> [crop_top_frac]
# Atmosphere visualisations (image-model output) -> static/viz/<name>-1920.webp + <name>-960.webp
import os, sys
from PIL import Image

src, name = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "viz")
os.makedirs(OUT, exist_ok=True)
im = Image.open(src).convert("RGB")  # drops metadata
for w, q in ((1920, 78), (960, 74)):
    r = im.copy()
    if r.width > w:
        r = r.resize((w, round(r.height * w / r.width)), Image.Resampling.LANCZOS)
    r.save(os.path.join(OUT, f"{name}-{w}.webp"), quality=q, method=6)
    print(name, w, r.size, os.path.getsize(os.path.join(OUT, f"{name}-{w}.webp")))
