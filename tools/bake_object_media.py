# Usage: py tools/bake_object_media.py <source folder> <slug> "<photo order>" [view_start view_end]
#   photo order: comma-separated indexes into the source photos sorted by name (first = cover)
# Writes static/objects/<slug>/: NN.webp (1200px tall) + NN-s.webp (thumb 480px), tour.mp4 (silent, 720p),
# view.mp4 (short silent loop from the tour), view.jpg (poster), and media.json for the page.
import glob, json, os, subprocess, sys
from PIL import Image, ImageOps

src, slug, order = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")]
v0, v1 = (float(sys.argv[4]), float(sys.argv[5])) if len(sys.argv) > 5 else (None, None)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "objects", slug)
os.makedirs(OUT, exist_ok=True)

photos = sorted(glob.glob(os.path.join(src, "*.jp*g")))
MAXPX = int(os.environ.get("MAXPX", "1600"))  # owner originals: 2000 for a sharper lightbox
old = json.load(open(os.path.join(OUT, "media.json"))) if os.path.exists(os.path.join(OUT, "media.json")) else {}
for f in glob.glob(os.path.join(OUT, "[0-9][0-9]*.webp")):  # drop the previous gallery (counts may shrink)
    os.remove(f)
items = []
for n, i in enumerate(order):
    im = ImageOps.exif_transpose(Image.open(photos[i])).convert("RGB")  # also drops EXIF
    big = im.copy(); big.thumbnail((MAXPX, MAXPX), Image.Resampling.LANCZOS); big.save(os.path.join(OUT, f"{n:02d}.webp"), quality=80, method=6)
    sm = im.copy(); sm.thumbnail((480, 480)); sm.save(os.path.join(OUT, f"{n:02d}-s.webp"), quality=72, method=6)
    items.append({"src": f"/objects/{slug}/{n:02d}.webp", "thumb": f"/objects/{slug}/{n:02d}-s.webp", "w": big.width, "h": big.height})

media = {"photos": items}
# photo-only rebake (no video in the source folder): keep the tour/view made earlier
for k in ("tour", "view"):
    if k in old:
        media[k] = old[k]
videos = sorted(glob.glob(os.path.join(src, "*.mp4")))
if videos:
    v = videos[0]
    FF = os.environ.get("FFMPEG", "ffmpeg")
    ff = lambda *a: subprocess.run([FF, "-v", "error", "-y", *a], check=True)
    # silent: the phone recording's audio is room noise / voices
    ff("-i", v, "-an", "-vf", "scale=-2:'min(1280,ih)'", "-c:v", "libx264", "-crf", "31", "-preset", "slow",
       "-movflags", "+faststart", "-pix_fmt", "yuv420p", os.path.join(OUT, "tour.mp4"))
    ff("-ss", "12", "-i", v, "-frames:v", "1", "-q:v", "3", os.path.join(OUT, "tour.jpg"))
    dur = subprocess.run([FF.replace("ffmpeg", "ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v], capture_output=True, text=True).stdout.strip()
    media["tour"] = {"src": f"/objects/{slug}/tour.mp4", "poster": f"/objects/{slug}/tour.jpg", "dur": round(float(dur)) if dur else None}
    if v0 is not None:
        ff("-ss", str(v0), "-t", str(v1 - v0), "-i", v, "-an", "-vf", "scale=-2:'min(960,ih)'", "-c:v", "libx264",
           "-crf", "26", "-preset", "slow", "-movflags", "+faststart", "-pix_fmt", "yuv420p", os.path.join(OUT, "view.mp4"))
        ff("-ss", str((v0 + v1) / 2), "-i", v, "-frames:v", "1", "-q:v", "3", os.path.join(OUT, "view.jpg"))
        media["view"] = {"src": f"/objects/{slug}/view.mp4", "poster": f"/objects/{slug}/view.jpg"}

json.dump(media, open(os.path.join(OUT, "media.json"), "w"), indent=1)
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(slug, "photos:", len(items), "files:", len(os.listdir(OUT)), "MB:", round(total / 1e6, 1))
