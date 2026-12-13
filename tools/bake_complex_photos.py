# Append complex (common areas) photos to an object's media.json without touching the apartment gallery.
# py tools/bake_complex_photos.py <src_dir> <slug> "<file1,file2,...>"   (files in display order)
# Photos get "group": "complex"; the page shows them in the «Комплекс» block, the lightbox shares one index space.
import sys, os, json
from PIL import Image, ImageOps
src, slug, names = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "objects", slug)
mp = os.path.join(OUT, "media.json")
media = json.load(open(mp, encoding="utf-8"))
photos = [p for p in media["photos"] if p.get("group") != "complex"]
for f in os.listdir(OUT):
    if f.startswith("c") and f[1:3].isdigit() and f.endswith(".webp"):
        os.remove(os.path.join(OUT, f))
for n, name in enumerate(names):
    im = ImageOps.exif_transpose(Image.open(os.path.join(src, name))).convert("RGB")  # drops EXIF
    big = im.copy(); big.thumbnail((2000, 2000), Image.Resampling.LANCZOS)
    big.save(os.path.join(OUT, f"c{n:02d}.webp"), quality=82, method=6)
    th = im.copy(); th.thumbnail((640, 640), Image.Resampling.LANCZOS)
    th.save(os.path.join(OUT, f"c{n:02d}-s.webp"), quality=78, method=6)
    photos.append({"src": f"/objects/{slug}/c{n:02d}.webp", "thumb": f"/objects/{slug}/c{n:02d}-s.webp", "w": big.width, "h": big.height, "group": "complex"})
media["photos"] = photos
json.dump(media, open(mp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(slug, "apartment", sum(1 for p in photos if p.get("group") != "complex"), "complex", len(names))
