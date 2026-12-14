"""Print object cards to PDF: static/objects/<slug>/sea-estate-<slug>.pdf

Prints /objects/<slug>/kartochka from the running DEV server with headless Edge/Chrome.
Photos go in as JPEG copies (static/objects/<slug>/print/*.jpg, made here): Chrome passes JPEG through
into the PDF, while WebP gets re-encoded losslessly (13 MB instead of ~2 MB).
  py tools/make_pdf.py [base=http://127.0.0.1:5180] [slug ...]
Then rebuild/commit: the PDFs are static files linked from the object pages.
"""
import json, os, re, subprocess, sys, tempfile, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
BROWSERS = [
    os.environ.get('CHROME_PATH', ''),
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium',
]


def slugs():
    src = (ROOT / 'src/lib/data/properties.js').read_text(encoding='utf-8')
    return re.findall(r"slug: '([^']+)'", src)


def main():
    args = sys.argv[1:]
    base = args.pop(0) if args and args[0].startswith('http') else 'http://127.0.0.1:5180'
    todo = args or slugs()
    exe = next((b for b in BROWSERS if b and os.path.exists(b)), None)
    if not exe:
        sys.exit('no Chrome/Edge found; set CHROME_PATH')
    from PIL import Image
    for slug in todo:
        d = ROOT / 'static/objects' / slug
        media = json.loads((d / 'media.json').read_text(encoding='utf-8'))
        (d / 'print').mkdir(exist_ok=True)
        for ph in media['photos']:
            name = pathlib.Path(ph['src']).stem
            im = Image.open(d / f'{name}.webp').convert('RGB')
            im.thumbnail((900, 900))
            im.save(d / 'print' / f'{name}.jpg', quality=78, optimize=True, progressive=True)
        raw = ROOT / 'tools/og_raw' / f'{slug}.png'  # clean 3D frame (UI hidden), same as the link previews
        if raw.exists():
            Image.open(raw).convert('RGB').save(d / 'print' / 'map.jpg', quality=82, optimize=True, progressive=True)
        out = ROOT / 'static/objects' / slug / f'sea-estate-{slug}.pdf'
        with tempfile.TemporaryDirectory() as prof:
            subprocess.run([
                exe, '--headless=new', '--disable-gpu', f'--user-data-dir={prof}', '--no-first-run',
                '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw', '--virtual-time-budget=15000',
                f'--print-to-pdf={out}', f'{base}/objects/{slug}/kartochka',
            ], check=True, capture_output=True, timeout=120)
        print(slug, out.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
