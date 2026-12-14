"""Concept 360° panorama from a real terrace photo: FLUX.2 Klein + 360 ERP outpaint LoRA,
locally (ComfyUI from Stability Matrix, LOCAL=1, models in D:/AIModels/flux2 junctioned into SM) or via RunningHub.
The real photo is projected onto a 2:1 equirect canvas (green = to fill), the model paints the rest of the sphere.
Output is a VISUALISATION for showing the owner what a real 360 shot would give — label it as such.

usage: py tools/rh_pano.py <photo> <hfov_deg> <horizon_0..1> <out.jpg> ["extra prompt"] [seed]
needs RUNNINGHUB_API_KEY in %LOCALAPPDATA%/hermes/.env (read here, never printed)
"""
import json, math, os, sys, time, urllib.parse, urllib.request, urllib.error, uuid
import numpy as np
from PIL import Image

photo, hfov, hor, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
extra = sys.argv[5] if len(sys.argv) > 5 else ""
seed = int(sys.argv[6]) if len(sys.argv) > 6 else 12345
W, H = 2048, 1024

LOCAL = bool(os.environ.get("LOCAL"))
if LOCAL:
    KEY = None
    os.environ.setdefault("RH_UNET", "flux2\\flux-2-klein-base-4b-fp8.safetensors")
    os.environ.setdefault("RH_LORA", "flux2\\flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors")
    os.environ.setdefault("RH_CLIP", "flux2\\qwen_3_4b_fp4_flux2.safetensors")
    os.environ.setdefault("RH_VAE", "flux2\\flux2-vae.safetensors")
else:
    env = open(os.path.join(os.environ["LOCALAPPDATA"], "hermes", ".env"), encoding="utf-8").read()
    KEY = next(l.split("=", 1)[1].strip().strip('"') for l in env.splitlines() if l.startswith("RUNNINGHUB_API_KEY="))
BASE = "https://www.runninghub.ai"


def control():
    """pinhole photo -> ERP canvas, forward = image centre, green elsewhere"""
    im = np.asarray(Image.open(photo).convert("RGB")).astype(np.float32)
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
    u = (x * 0.5 + 0.5) * (pw - 1)
    v = (hor * (ph - 1)) - y * 0.5 * (ph - 1)
    inside = ok & (u >= 0) & (u <= pw - 1) & (v >= 0) & (v <= ph - 1)
    can = np.zeros((H, W, 3), np.float32)
    can[:] = (0, 255, 0)
    ui, vi = np.clip(u, 0, pw - 1).astype(int), np.clip(v, 0, ph - 1).astype(int)
    can[inside] = im[vi[inside], ui[inside]]
    return Image.fromarray(can.astype(np.uint8))


def post(path, body):
    r = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Host": "www.runninghub.ai"})
    return json.loads(urllib.request.urlopen(r, timeout=120).read())


def upload(img_path):
    b = uuid.uuid4().hex
    data = open(img_path, "rb").read()
    body = (f"--{b}\r\nContent-Disposition: form-data; name=\"apiKey\"\r\n\r\n{KEY}\r\n"
            f"--{b}\r\nContent-Disposition: form-data; name=\"fileType\"\r\n\r\nimage\r\n"
            f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"control.png\"\r\nContent-Type: image/png\r\n\r\n").encode() + data + f"\r\n--{b}--\r\n".encode()
    r = urllib.request.Request(BASE + "/task/openapi/upload", data=body, headers={"Content-Type": f"multipart/form-data; boundary={b}", "Host": "www.runninghub.ai"})
    j = json.loads(urllib.request.urlopen(r, timeout=120).read())
    assert j.get("code") == 0, j
    return j["data"]["fileName"]


TRIGGER = "Fill the green spaces according to the image. Outpaint as a seamless 360 equirectangular panorama (2:1). Keep the horizon level. Match left and right edges."
UNET = os.environ.get("RH_UNET", "flux-2-klein-base-9b-fp8.safetensors")
LORA = os.environ.get("RH_LORA", "flux-2-klein-9B-360-erp-outpaint-lora_V1.safetensors")


def workflow(img):
    return {
        "10": {"class_type": "LoadImage", "inputs": {"image": img}},
        "43": {"class_type": "VAELoader", "inputs": {"vae_name": os.environ.get("RH_VAE", "flux2-vae.safetensors")}},
        "44": {"class_type": "CLIPLoader", "inputs": {"clip_name": os.environ.get("RH_CLIP", "qwen_3_8b.safetensors"), "type": "flux2", "device": "default"}},
        "48": {"class_type": "UNETLoader", "inputs": {"unet_name": UNET, "weight_dtype": "default"}},
        "63": {"class_type": "LoraLoaderModelOnly", "inputs": {"model": ["48", 0], "lora_name": LORA, "strength_model": 0.9}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["44", 0], "text": (TRIGGER + " " + extra).strip()}},
        "33": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["44", 0], "text": "text, watermark, worst quality, blurry, ugly, people"}},
        "52": {"class_type": "VAEEncode", "inputs": {"pixels": ["10", 0], "vae": ["43", 0]}},
        "49": {"class_type": "ReferenceLatent", "inputs": {"conditioning": ["6", 0], "latent": ["52", 0]}},
        "55": {"class_type": "ReferenceLatent", "inputs": {"conditioning": ["33", 0], "latent": ["52", 0]}},
        "31": {"class_type": "KSampler", "inputs": {"model": ["63", 0], "positive": ["49", 0], "negative": ["55", 0], "latent_image": ["52", 0],
                                                    "seed": seed, "steps": 20, "cfg": 5, "sampler_name": "euler", "scheduler": "simple", "denoise": 1}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["31", 0], "vae": ["43", 0]}},
        "66": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": "pano"}},
    }


def comfy_host():
    for port in (os.environ.get("COMFY_PORT"), "2323", "8188", "8189", "8190"):
        if not port:
            continue
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{port}/system_stats", timeout=2)
            return f"http://127.0.0.1:{port}"
        except Exception:
            pass
    sys.exit("ComfyUI is not running: start it in Stability Matrix")


def run_local(ctl):
    h = comfy_host()
    b = uuid.uuid4().hex
    body = (f"--{b}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n"
            f"--{b}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"pano_control.png\"\r\nContent-Type: image/png\r\n\r\n").encode() + open(ctl, "rb").read() + f"\r\n--{b}--\r\n".encode()
    up = json.loads(urllib.request.urlopen(urllib.request.Request(h + "/upload/image", data=body, headers={"Content-Type": f"multipart/form-data; boundary={b}"})).read())
    wf = workflow(up["name"])
    try:
        r = json.loads(urllib.request.urlopen(urllib.request.Request(h + "/prompt", data=json.dumps({"prompt": wf}).encode(), headers={"Content-Type": "application/json"})).read())
    except urllib.error.HTTPError as e:
        sys.exit("prompt rejected: " + e.read().decode()[:3000])
    pid = r["prompt_id"]
    print("prompt", pid)
    for _ in range(360):
        time.sleep(5)
        hist = json.loads(urllib.request.urlopen(h + "/history/" + pid).read()).get(pid)
        if hist and hist.get("status", {}).get("completed") is not None and (hist["status"]["completed"] or hist["status"].get("status_str") == "error"):
            break
    if not hist or not hist["status"].get("completed"):
        sys.exit("failed: " + json.dumps(hist and hist.get("status"), ensure_ascii=False)[:3000])
    img = hist["outputs"]["66"]["images"][0]
    q = urllib.parse.urlencode({"filename": img["filename"], "subfolder": img["subfolder"], "type": img["type"]})
    tmp = out + ".png"
    urllib.request.urlretrieve(h + "/view?" + q, tmp)
    Image.open(tmp).convert("RGB").save(out, quality=90)
    os.remove(tmp)
    print("saved", out)


def free_vram():
    try:
        urllib.request.urlopen(urllib.request.Request(comfy_host() + "/free", data=json.dumps({"unload_models": True, "free_memory": True}).encode(), headers={"Content-Type": "application/json"}))
    except Exception:
        pass


if __name__ == "__main__":
    ctl = os.path.splitext(out)[0] + "_control.png"
    control().save(ctl)
    print("control", ctl)
    if os.environ.get("CONTROL_ONLY"):
        sys.exit()
    if LOCAL:
        try:
            base = out
            for s_ in (os.environ.get("SEEDS") or str(seed)).split(","):
                seed, out = int(s_), base.replace(".jpg", f"_{s_}.jpg") if os.environ.get("SEEDS") else base
                run_local(ctl)
        finally:
            if not os.environ.get("KEEP_LOADED"):
                free_vram()
        sys.exit()
    name = upload(ctl)
    r = post("/task/openapi/create", {"apiKey": KEY, "workflowId": os.environ.get("RH_WF", "1904136902449209346"), "workflow": json.dumps(workflow(name)), "addMetadata": False})
    if r.get("code") != 0:
        print("create failed:", json.dumps(r, ensure_ascii=False)[:3000])
        sys.exit(1)
    tid = r["data"]["taskId"]
    print("task", tid, r["data"].get("taskStatus"))
    for _ in range(120):
        time.sleep(10)
        st = post("/task/openapi/status", {"apiKey": KEY, "taskId": tid}).get("data")
        if st in ("SUCCESS", "FAILED"):
            break
    o = post("/task/openapi/outputs", {"apiKey": KEY, "taskId": tid})
    if st != "SUCCESS":
        print("failed:", json.dumps(o, ensure_ascii=False)[:3000])
        sys.exit(1)
    url = o["data"][0]["fileUrl"]
    tmp = out + ".png"
    urllib.request.urlretrieve(url, tmp)
    Image.open(tmp).convert("RGB").save(out, quality=90)
    os.remove(tmp)
    print("saved", out)
