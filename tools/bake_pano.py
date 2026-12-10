# Usage: py tools/bake_pano.py <src> <slug> [max_w=2560]
# Terrace photo the 3D view dissolves into -> static/objects/<slug>/pano.jpg (metadata dropped)
import os, sys
from PIL import Image

src, slug = sys.argv[1], sys.argv[2]
mw = int(sys.argv[3]) if len(sys.argv) > 3 else 2560
HERE = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(HERE, "..", "static", "objects", slug, "pano.jpg")
im = Image.open(src).convert("RGB")
if im.width > mw:
    im = im.resize((mw, round(im.height * mw / im.width)), Image.Resampling.LANCZOS)
im.save(out, quality=82, optimize=True, progressive=True)
print(out, im.size, os.path.getsize(out))
