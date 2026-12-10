"""Nano Banana 3 (Gemini) image tool for sea-estate — plain REST, no SDK.

usage:
  nbimg.py OUT.jpg "prompt" [--ar 16:9|keep] [--size 2K] [--ref a.jpg --ref b.jpg] [--model gemini-nano-banana-3]
The API key is read from the Hermes .env (GEMINI_API_KEY) and never printed.
"""
import argparse, base64, json, mimetypes, os, sys, time, urllib.request, urllib.error
from pathlib import Path

ENV = Path(os.environ.get('LOCALAPPDATA', r'C:\Users\tyler\AppData\Local')) / 'hermes' / '.env'
API = 'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent'


def key():
    for line in ENV.read_text(encoding='utf-8', errors='ignore').splitlines():
        if line.startswith('GEMINI_API_KEY='):
            return line.split('=', 1)[1].strip().strip('"\'')
    sys.exit('GEMINI_API_KEY missing in hermes .env')


def call(model, parts, ar, size, timeout=280):
    cfg = {k: v for k, v in (('aspectRatio', ar), ('imageSize', size)) if v}
    body = {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': cfg}}
    req = urllib.request.Request(API.format(m=model), data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': key()})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('prompt')
    ap.add_argument('--ar', default='16:9', help="'keep' = no aspect ratio (edits keep the source's)")
    ap.add_argument('--size', default='2K')
    ap.add_argument('--ref', action='append', default=[])
    ap.add_argument('--model', default='gemini-nano-banana-3')
    a = ap.parse_args()
    parts = [{'text': a.prompt}] + [
        {'inlineData': {'mimeType': mimetypes.guess_type(r)[0] or 'image/jpeg', 'data': base64.b64encode(Path(r).read_bytes()).decode()}} for r in a.ref
    ]
    t0 = time.time()
    res = None
    for attempt in range(3):
        try:
            res = call(a.model, parts, None if a.ar == 'keep' else a.ar, a.size)
            break
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='ignore')[:700]
            if attempt == 2 or e.code not in (429, 500, 503):
                print('ERROR', e.code, msg)
                sys.exit(2)
        except Exception as e:  # timeouts
            if attempt == 2:
                print('ERROR', str(e)[:300])
                sys.exit(2)
        time.sleep(10 * (attempt + 1))
    imgs = [p['inlineData'] for c in res.get('candidates', []) for p in c.get('content', {}).get('parts', []) if 'inlineData' in p and not p.get('thought')]
    if not imgs:
        print('NO_IMAGE', json.dumps(res)[:700])
        sys.exit(3)
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(base64.b64decode(imgs[-1]['data']))
    print(json.dumps({'out': str(out), 'sec': round(time.time() - t0, 1), 'mime': imgs[-1].get('mimeType'), 'tokens': res.get('usageMetadata', {}).get('totalTokenCount')}))


if __name__ == '__main__':
    main()
