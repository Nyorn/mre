# Unpack all zips + loose files from a folder, dedupe by content hash, convert HEIC; contact sheet.
# py tools/sort_sources.py <src_dir> <out_dir> <sheet.jpg>
import sys, os, zipfile, hashlib, io
from PIL import Image, ImageOps, ImageDraw
try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass
src, out, sheet = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
seen, files, dups = {}, [], 0
def take(name, data):
    global dups
    h = hashlib.md5(data).hexdigest()
    if h in seen:
        dups += 1
        return
    base = os.path.basename(name)
    stem, ext = os.path.splitext(base)
    if ext.lower() not in ('.jpg', '.jpeg', '.png', '.heic', '.webp', '.mp4', '.mov'):
        print('skip', name); return
    p = os.path.join(out, base)
    k = 1
    while os.path.exists(p):
        p = os.path.join(out, f'{stem}_{k}{ext}'); k += 1
    open(p, 'wb').write(data)
    seen[h] = p
    files.append(p)
for f in sorted(os.listdir(src)):
    fp = os.path.join(src, f)
    if f.lower().endswith('.zip'):
        with zipfile.ZipFile(fp) as z:
            for n in z.namelist():
                if not n.endswith('/'):
                    take(n, z.read(n))
    elif os.path.isfile(fp):
        take(f, open(fp, 'rb').read())
print('unique', len(files), 'duplicates skipped', dups)
imgs = []
for p in sorted(files):
    if p.lower().endswith(('.mp4', '.mov')):
        print('video', p); continue
    im = ImageOps.exif_transpose(Image.open(p)).convert('RGB')
    if p.lower().endswith('.heic'):
        jp = p[:-5] + '.jpg'
        im.save(jp, quality=92); os.remove(p); p = jp
    print(os.path.basename(p), im.size)
    imgs.append((os.path.basename(p), im))
tw, th, cols = 300, 300, 6
rows = (len(imgs) + cols - 1) // cols
S = Image.new('RGB', (cols * tw, rows * th), 'white')
for i, (n, im) in enumerate(imgs):
    t = im.copy(); t.thumbnail((tw - 6, th - 22))
    x, y = (i % cols) * tw, (i // cols) * th
    S.paste(t, (x + 3, y + 3))
    ImageDraw.Draw(S).text((x + 4, y + th - 18), n, fill=(200, 0, 0))
S.save(sheet, quality=80)
print('sheet', S.size)
