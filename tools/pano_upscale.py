"""Upscale a concept 360 panorama 4x with an ESRGAN model in local ComfyUI, then paste the real terrace photo
(also ESRGAN-upscaled) back into the centre at full resolution, colour-matched with a feathered edge.

usage: py tools/pano_upscale.py <pano_erp.jpg> <photo> <hfov> <horizon> <out_prefix> [model]
writes <out_prefix>.jpg (8192x4096, desktop) and <out_prefix>-m.jpg (4096x2048, phones)
"""
import json, math, os, sys, time, urllib.parse, urllib.request, uuid
import numpy as np, cv2
from PIL import Image

erp, photo, hfov, hor, outp = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
MODEL = sys.argv[6] if len(sys.argv) > 6 else "4x-UltraSharp.pth"
H_ = "http://127.0.0.1:" + os.environ.get("COMFY_PORT", "8188")
tmpd = os.path.join(os.path.dirname(os.path.abspath(outp)), "_up")
os.makedirs(tmpd, exist_ok=True)


def comfy_upscale(img: Image.Image) -> Image.Image:
    p = os.path.join(tmpd, "in.png")
    img.save(p)
    b = uuid.uuid4().hex
    body = (f"--{b}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n"
            f"--{b}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"up_in.png\"\r\nContent-Type: image/png\r\n\r\n").encode() + open(p, "rb").read() + f"\r\n--{b}--\r\n".encode()
    up = json.loads(urllib.request.urlopen(urllib.request.Request(H_ + "/upload/image", data=body, headers={"Content-Type": f"multipart/form-data; boundary={b}"})).read())
    wf = {
        "1": {"class_type": "LoadImage", "inputs": {"image": up["name"]}},
        "2": {"class_type": "UpscaleModelLoader", "inputs": {"model_name": MODEL}},
        "3": {"class_type": "ImageUpscaleWithModel", "inputs": {"upscale_model": ["2", 0], "image": ["1", 0]}},
        "4": {"class_type": "SaveImage", "inputs": {"images": ["3", 0], "filename_prefix": "pano_up"}},
    }
    pid = json.loads(urllib.request.urlopen(urllib.request.Request(H_ + "/prompt", data=json.dumps({"prompt": wf}).encode(), headers={"Content-Type": "application/json"})).read())["prompt_id"]
    for _ in range(600):
        time.sleep(2)
        h = json.loads(urllib.request.urlopen(H_ + "/history/" + pid).read()).get(pid)
        if h and h.get("status", {}).get("completed"):
            break
        if h and h.get("status", {}).get("status_str") == "error":
            sys.exit("upscale failed: " + json.dumps(h["status"])[:2000])
    o = h["outputs"]["4"]["images"][0]
    q = urllib.parse.urlencode({"filename": o["filename"], "subfolder": o["subfolder"], "type": o["type"]})
    r = os.path.join(tmpd, "out.png")
    urllib.request.urlretrieve(H_ + "/view?" + q, r)
    return Image.open(r).convert("RGB")


def project(im, W, H):
    """pinhole photo -> ERP (same maths as rh_pano.control), returns rgb + coverage mask"""
    ph, pw = im.shape[:2]
    th = math.tan(math.radians(hfov / 2))
    tv = th * ph / pw
    lon = (np.arange(W) + 0.5) / W * 2 * math.pi - math.pi
    lat = math.pi / 2 - (np.arange(H) + 0.5) / H * math.pi
    LON, LAT = np.meshgrid(lon, lat)
    dx, dy, dz = np.cos(LAT) * np.sin(LON), np.sin(LAT), np.cos(LAT) * np.cos(LON)
    ok = dz > 0.05
    x = np.where(ok, dx / np.maximum(dz, 1e-6) / th, 9)
    y = np.where(ok, dy / np.maximum(dz, 1e-6) / tv, 9)
    u = ((x * 0.5 + 0.5) * (pw - 1)).astype(np.float32)
    v = ((hor * (ph - 1)) - y * 0.5 * (ph - 1)).astype(np.float32)
    rgb = cv2.remap(im, u, v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    m = (ok & (u >= 0) & (u <= pw - 1) & (v >= 0) & (v <= ph - 1)).astype(np.uint8)
    return rgb.astype(np.float32), m


# 1) generated panorama, wrapped by 64 px on both sides so the left/right seam upscales consistently
g = Image.open(erp).convert("RGB")
gw, gh = g.size
pad = 64
ga = np.asarray(g)
wrapped = np.concatenate([ga[:, -pad:], ga, ga[:, :pad]], axis=1)
print("upscaling panorama", wrapped.shape)
U = np.asarray(comfy_upscale(Image.fromarray(wrapped))).astype(np.float32)
s = U.shape[0] / gh
U = U[:, int(pad * s): int(pad * s) + int(gw * s)]
W, H = 8192, 4096
U = cv2.resize(U, (W, H), interpolation=cv2.INTER_AREA if U.shape[1] > W else cv2.INTER_CUBIC)

# 2) real photo, upscaled the same way, projected at full resolution and pasted back
print("upscaling photo")
P = np.asarray(comfy_upscale(Image.open(photo).convert("RGB")))
rgb, m = project(P, W, H)
m = cv2.erode(m, np.ones((9, 9), np.uint8))
d = cv2.distanceTransform(m, cv2.DIST_L2, 5)
a = np.clip(d / 140, 0, 1)
a = (a * a * (3 - 2 * a))[..., None]  # smoothstep feather ~140 px
band = (a[..., 0] > 0.05) & (a[..., 0] < 0.95)
for k in range(3):  # colour-match the photo to the generated surroundings in the feather band
    mc, sc = rgb[..., k][band].mean(), rgb[..., k][band].std() + 1e-3
    mg, sg = U[..., k][band].mean(), U[..., k][band].std() + 1e-3
    rgb[..., k] = (rgb[..., k] - mc) * (0.5 + 0.5 * sg / sc) + (0.5 * mc + 0.5 * mg)
R = np.clip(rgb * a + U * (1 - a), 0, 255).astype(np.uint8)
Image.fromarray(R).save(outp + ".jpg", quality=84, optimize=True, progressive=True)
Image.fromarray(cv2.resize(R, (4096, 2048), interpolation=cv2.INTER_AREA)).save(outp + "-m.jpg", quality=84, optimize=True, progressive=True)
print("saved", outp + ".jpg", os.path.getsize(outp + ".jpg") // 1024, "KB;", outp + "-m.jpg", os.path.getsize(outp + "-m.jpg") // 1024, "KB")
try:
    urllib.request.urlopen(urllib.request.Request(H_ + "/free", data=b'{"unload_models":true,"free_memory":true}', headers={"Content-Type": "application/json"}))
except Exception:
    pass
