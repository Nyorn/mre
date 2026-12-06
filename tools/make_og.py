"""Link-preview images (1200x630 JPG) for messengers/social: a clean 3D frame of the object
(captured from the site with UI hidden, tools/og_raw/<slug>.png) + one real photo + title/price.

usage: py tools/make_og.py            -> static/og/<slug>.jpg for every object with a raw frame, + home.jpg
"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
RAW = os.path.join(ROOT, "tools", "og_raw")
OUT = os.path.join(ROOT, "static", "og")
FONT = os.path.join(ROOT, "tools", "fonts", "Onest.ttf")
W, H = 1200, 630
INK, MUTED, ACC = (238, 234, 226), (190, 196, 196), (255, 199, 122)


def font(size, weight="Regular"):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f


def props():
    """Read the few fields we need straight from src/lib/data/properties.js (plain JS object literals)."""
    src = open(os.path.join(ROOT, "src", "lib", "data", "properties.js"), encoding="utf-8").read().replace("\r\n", "\n")
    out = []
    for block in re.split(r"\n\t\{(?=\n)", src)[1:]:
        g = lambda k: (re.search(rf"\n\t\t{k}: '([^']*)'", block) or [None, None])[1]
        n = lambda k: (re.search(rf"\n\t\t{k}: ([\d.]+)", block) or [None, None])[1]
        out.append({"slug": g("slug"), "title": g("title"), "place": g("place"), "price": n("price"), "area": n("area")})
    return [p for p in out if p["slug"]]


def shade(im):
    """darken the lower-left for text, keep the scene readable"""
    g = Image.new("L", (W, H))
    d = ImageDraw.Draw(g)
    for y in range(H):
        a = max(0, (y - H * 0.38) / (H * 0.62)) ** 1.4 * 235
        d.line([(0, y), (W, y)], fill=int(a))
    black = Image.new("RGB", (W, H), (3, 9, 13))
    return Image.composite(black, im, g)


def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= maxw:
            cur = t
        else:
            lines.append(cur)
            cur = w
    return lines + [cur]


def brand(d):
    # brand seal (static/brand/seal-ink.png, rendered from src/lib/Logo.svelte) + wordmark
    seal = os.path.join(ROOT, "static", "brand", "seal-ink.png")
    x = 48
    if os.path.exists(seal) and hasattr(d, "_image"):
        s = Image.open(seal).convert("RGBA").resize((62, 62), Image.LANCZOS)
        d._image.paste(s, (48, 36), s)
        x = 48 + 62 + 16
    d.text((x, 40), "Sea Estate", font=font(30, "Medium"), fill=INK)
    d.text((x, 78), "НЕДВИЖИМОСТЬ У МОРЯ · БОЛГАРИЯ", font=font(15, "Medium"), fill=MUTED)


def object_card(p, sea_m):
    im = Image.open(os.path.join(RAW, p["slug"] + ".png")).convert("RGB").resize((W, H), Image.LANCZOS)
    im = shade(im)
    # a real photo, framed, on the right
    ph = os.path.join(ROOT, "static", "objects", p["slug"], "00.webp")
    if os.path.exists(ph):
        pi = Image.open(ph).convert("RGB")
        pw, phh = 330, 420
        r = max(pw / pi.width, phh / pi.height)
        pi = pi.resize((int(pi.width * r), int(pi.height * r)), Image.LANCZOS)
        pi = pi.crop(((pi.width - pw) // 2, (pi.height - phh) // 2, (pi.width - pw) // 2 + pw, (pi.height - phh) // 2 + phh))
        sh = Image.new("L", (pw + 60, phh + 60), 0)
        ImageDraw.Draw(sh).rectangle([30, 36, pw + 30, phh + 36], fill=150)
        sh = sh.filter(ImageFilter.GaussianBlur(14))
        x0, y0 = W - pw - 48, 60
        im.paste((0, 0, 0), (x0 - 30, y0 - 30), sh)
        im.paste(pi, (x0, y0))
        ImageDraw.Draw(im).rectangle([x0, y0, x0 + pw - 1, y0 + phh - 1], outline=(255, 255, 255, 90), width=1)
    d = ImageDraw.Draw(im)
    brand(d)
    y = H - 48
    meta = [x for x in [f"{int(float(p['price'])):,} €".replace(",", " ") if p["price"] else None, f"{int(float(p['area']))} м²" if p["area"] else None, f"{sea_m} до моря" if sea_m else None] if x]
    fm = font(26, "Regular")
    y -= 30
    d.text((48, y), "  ·  ".join(meta), font=fm, fill=ACC)
    ft = font(50, "Medium")
    lines = wrap(d, p["title"], ft, 700)
    y -= 12 + 58 * len(lines)
    for i, ln in enumerate(lines):
        d.text((48, y + i * 58), ln, font=ft, fill=INK)
    d.text((48, y - 34), p["place"], font=font(22, "Regular"), fill=ACC)
    return im


def home_card():
    im = Image.open(os.path.join(RAW, "home.png")).convert("RGB").resize((W, H), Image.LANCZOS)
    im = shade(im)
    d = ImageDraw.Draw(im)
    brand(d)
    ft = font(56, "Medium")
    lines = ["Дом у моря.", "В метрах, а не в словах"]
    y = H - 64 - 66 * len(lines) - 40
    for i, ln in enumerate(lines):
        d.text((48, y + i * 66), ln, font=ft, fill=INK)
    d.text((48, H - 84), "Квартиры и дома на побережье Болгарии · сопровождение сделки", font=font(26), fill=ACC)
    return im


def sea_label(slug):
    """same figure the page shows: read it from the prerendered page (run after npm run build)"""
    try:
        h = open(os.path.join(ROOT, "build", "objects", slug + ".html"), encoding="utf-8").read()
        return re.search(r"До моря ([\d,.]+\s*к?м)\.", h)[1]
    except Exception:
        return None


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for p in props():
        if os.path.exists(os.path.join(RAW, p["slug"] + ".png")):
            object_card(p, sea_label(p["slug"])).save(os.path.join(OUT, p["slug"] + ".jpg"), quality=86, optimize=True, progressive=True)
            print("og", p["slug"])
    if os.path.exists(os.path.join(RAW, "home.png")):
        home_card().save(os.path.join(OUT, "home.jpg"), quality=86, optimize=True, progressive=True)
        print("og home")
