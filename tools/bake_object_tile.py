# Usage: py tools/bake_object_tile.py <slug> <lat> <lon> [half_km=1.5]
# Detailed ground around an object -> static/objects/<slug>/tile/:
#   height.png  16-bit-in-RG terrain heights (metres*10, Terrarium z14 DEM ~7 m), B = land mask
#   ground.webp 2048² land-cover texture painted from OSM (sand, grass, woods, roads, paths, pools, parking), alpha = land
#   tile.json   bbox + building footprints with heights + tree points
import io, json, math, os, sys, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFilter

slug, LAT, LON = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
HALF = float(sys.argv[4]) if len(sys.argv) > 4 else 1.5
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "objects", slug, "tile")
os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "sea-estate-bake/1.0 (sea-estate.com)"}
dlat = HALF / 111.32
dlon = HALF / (111.32 * math.cos(math.radians(LAT)))
S, N, W, E = LAT - dlat, LAT + dlat, LON - dlon, LON + dlon
TEX = 4096 if HALF > 2 else 2048

# ---------- DEM: Terrarium z14 mosaic, resampled to 512² over the bbox ----------
Z = 14
def tx(lon): return (lon + 180) / 360 * 2 ** Z
def ty(lat):
    r = math.radians(lat)
    return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** Z
x0, x1, y0, y1 = int(tx(W)), int(tx(E)), int(ty(N)), int(ty(S))
mos = Image.new("RGB", ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
for X in range(x0, x1 + 1):
    for Y in range(y0, y1 + 1):
        u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{X}/{Y}.png"
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read())).convert("RGB")
        mos.paste(im, ((X - x0) * 256, (Y - y0) * 256))
px0, py0 = (tx(W) - x0) * 256, (ty(N) - y0) * 256
px1, py1 = (tx(E) - x0) * 256, (ty(S) - y0) * 256
mp = mos.load()
HN = 512
heights = []
for j in range(HN):
    row = []
    for i in range(HN):
        fx = px0 + (px1 - px0) * i / (HN - 1); fy = py0 + (py1 - py0) * j / (HN - 1)
        ix, iy = int(fx), int(fy); ax, ay = fx - ix, fy - iy
        def h(a, b):
            r, g, bb = mp[min(a, mos.width - 1), min(b, mos.height - 1)]
            return r * 256 + g + bb / 256 - 32768
        v = (h(ix, iy) * (1 - ax) + h(ix + 1, iy) * ax) * (1 - ay) + (h(ix, iy + 1) * (1 - ax) + h(ix + 1, iy + 1) * ax) * ay
        row.append(v)
    heights.append(row)

# ---------- OSM ----------
MIRRORS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
           "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
q = f"""[out:json][timeout:180];
(nwr({S},{W},{N},{E})[landuse];nwr({S},{W},{N},{E})[natural];nwr({S},{W},{N},{E})[leisure];
 way({S},{W},{N},{E})[highway];nwr({S},{W},{N},{E})[building];nwr({S},{W},{N},{E})[amenity=parking];
 nwr({S},{W},{N},{E})[waterway];nwr({S},{W},{N},{E})[water];way({S - dlat},{W - dlon},{N + dlat},{E + dlon})[natural=coastline];);
out geom;"""
els = None
for u in MIRRORS:
    try:
        req = urllib.request.Request(u, data=urllib.parse.urlencode({"data": q}).encode(), headers=UA)
        els = json.loads(urllib.request.urlopen(req, timeout=200).read())["elements"]; break
    except Exception as e:
        print("overpass fail", u, str(e)[:70])
if els is None: raise SystemExit("overpass failed")
print("osm elements:", len(els))

def P(lat, lon): return ((lon - W) / (E - W) * TEX, (N - lat) / (N - S) * TEX)
def rings(e):
    if e["type"] == "way" and e.get("geometry"):
        yield "outer", [(g["lat"], g["lon"]) for g in e["geometry"]]
    for m in e.get("members", []) or []:
        if m.get("geometry"):
            yield m.get("role") or "outer", [(g["lat"], g["lon"]) for g in m["geometry"]]
mpm = TEX / (HALF * 2000)  # texture pixels per metre

# ---------- land mask: OSM coastline as a barrier, flood the sea from the open-water side ----------
def coast_mask():
    cm = Image.new("L", (TEX, TEX), 0)
    cd = ImageDraw.Draw(cm)
    n = 0
    for e in els:
        if e.get("tags", {}).get("natural") == "coastline" and e.get("geometry"):
            cd.line([P(g["lat"], g["lon"]) for g in e["geometry"]], fill=128, width=3); n += 1
    if not n: return None
    # seeds: tile-edge pixels that the DEM says are at sea level (an edge can be half land, half sea)
    E = [(x, y) for t in range(8, TEX - 8, 32) for (x, y) in ((TEX - 2, t), (1, t), (t, 1), (t, TEX - 2))]
    seeds = [(x, y) for (x, y) in E if heights[min(HN - 1, y * HN // TEX)][min(HN - 1, x * HN // TEX)] <= 0.2]
    for sx, sy in seeds:
        if cm.getpixel((sx, sy)) == 0: ImageDraw.floodfill(cm, (sx, sy), 255)
    # the object stands on land: if the flood reached it, the coastline leaked — don't trust it
    ox, oy = (int(round(v)) for v in P(LAT, LON))
    if cm.getpixel((min(TEX - 1, max(0, ox)), min(TEX - 1, max(0, oy)))) == 255:
        print("coastline mask leaked to the object, falling back to DEM")
        return None
    return cm.point(lambda v: 0 if v == 255 else 255)
CM = None
land = Image.new("L", (TEX, TEX), 0)
small = Image.new("L", (HN, HN))
# sea = low ground connected to the sea side of the tile (flood fill); inland hollows near sea level stay land
low = [[heights[j][i] <= 0.4 for i in range(HN)] for j in range(HN)]
sea = [[False] * HN for _ in range(HN)]
stack = [(i, j) for j in range(HN) for i in (HN - 1,) if low[j][i]] + [(i, j) for i in range(HN // 2, HN) for j in (0, HN - 1) if low[j][i]]
while stack:
    i, j = stack.pop()
    if not (0 <= i < HN and 0 <= j < HN) or sea[j][i] or not low[j][i]: continue
    sea[j][i] = True
    stack += [(i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)]
small.putdata([0 if sea[j][i] else 255 for j in range(HN) for i in range(HN)])
land = small.resize((TEX, TEX), Image.BILINEAR).point(lambda v: 255 if v > 127 else 0)
CM = coast_mask()
if CM is not None:
    land = CM
    print("land mask from OSM coastline")
ld = ImageDraw.Draw(land)

# ---------- paint ground ----------
C = {
    "base": (196, 186, 160), "grass": (150, 168, 112), "park": (138, 162, 104), "wood": (92, 118, 72), "scrub": (128, 140, 92),
    "farm": (190, 180, 128), "vine": (160, 160, 100), "sand": (232, 214, 172), "resid": (204, 196, 178), "parking": (178, 176, 170),
    "road": (226, 222, 212), "minor": (214, 208, 196), "path": (236, 226, 204), "pool": (70, 200, 230), "water": (70, 140, 170),
    "pitch": (120, 160, 100), "constr": (190, 172, 140),
}
# model palette: tuned darker/richer so the tile sits in the same light as the coarse terrain around it
C = {k: tuple(int(c * (0.86 if k in ("pool", "road", "minor", "path", "sand") else 0.7)) for c in v) for k, v in C.items()}
img = Image.new("RGB", (TEX, TEX), C["base"])
dr = ImageDraw.Draw(img)
def poly(e, col, also_land=False):
    for role, r in rings(e):
        if len(r) > 2:
            pts = [P(*p) for p in r]
            dr.polygon(pts, fill=col if role != "inner" else C["base"])
            if also_land and role != "inner": ld.polygon(pts, fill=255)
order = []
for e in els:
    t = e.get("tags", {})
    lu, na, le = t.get("landuse"), t.get("natural"), t.get("leisure")
    col, z, al = None, 0, False
    if lu in ("residential", "commercial", "retail"): col, z = C["resid"], 1
    elif lu in ("farmland", "meadow", "orchard"): col, z = C["farm"], 1
    elif lu == "vineyard": col, z = C["vine"], 1
    elif lu in ("grass", "village_green", "recreation_ground"): col, z = C["grass"], 2
    elif lu == "forest" or na == "wood": col, z = C["wood"], 2
    elif lu == "construction": col, z = C["constr"], 1
    elif na in ("scrub", "heath", "grassland"): col, z = C["scrub"], 2
    elif na in ("beach", "sand"): col, z, al = C["sand"], 3, True
    elif le in ("park", "garden"): col, z = C["park"], 3
    elif le in ("pitch",): col, z = C["pitch"], 4
    elif t.get("amenity") == "parking": col, z = C["parking"], 4
    elif na == "water" or t.get("water"): col, z = C["water"], 5
    elif le == "swimming_pool": col, z = C["pool"], 7
    if col: order.append((z, e, col, al))
for z, e, col, al in sorted(order, key=lambda x: x[0]):
    if z < 7: poly(e, col, al)
# soften area edges a touch so it reads as ground, not vector art
img = img.filter(ImageFilter.GaussianBlur(1.2))
dr = ImageDraw.Draw(img)
W_M = {"motorway": 14, "trunk": 12, "primary": 10, "secondary": 8, "tertiary": 7, "unclassified": 5.5, "residential": 5.5,
       "service": 4, "living_street": 4.5, "pedestrian": 4, "footway": 2, "path": 1.6, "cycleway": 2, "steps": 2, "track": 3}
for e in els:
    hw = e.get("tags", {}).get("highway")
    if hw in W_M and e.get("geometry") and e["type"] == "way":
        w = max(1, int(W_M[hw] * mpm))
        col = C["road"] if W_M[hw] >= 7 else C["minor"] if W_M[hw] >= 4 else C["path"]
        dr.line([P(g["lat"], g["lon"]) for g in e["geometry"]], fill=col, width=w, joint="curve")
for z, e, col, al in order:
    if z == 7: poly(e, col)  # pools on top of everything
# ground in the footprint of buildings slightly darker (contact shadow)
bld = []
for e in els:
    t = e.get("tags", {})
    if not t.get("building"): continue
    for role, r in rings(e):
        if role == "inner" or len(r) < 4: continue
        lv = t.get("building:levels")
        try: h = float(t.get("height") or (float(lv) * 3 + 1 if lv else 0))
        except ValueError: h = 0
        if not h:
            b = t["building"]
            h = 4 if b in ("house", "detached", "garage", "shed", "roof") else 14 if b in ("hotel", "apartments") else 7
        bld.append({"h": round(min(h, 80), 1), "p": [[round(la, 6), round(lo, 6)] for la, lo in r[:-1]], "k": t["building"]})
        dr.polygon([P(*p) for p in r], fill=(105, 102, 95))
trees = []
for e in els:
    t = e.get("tags", {})
    if t.get("natural") == "tree" and e["type"] == "node": trees.append([round(e["lat"], 6), round(e["lon"], 6)])
    if t.get("natural") == "tree_row" and e.get("geometry"):
        g = e["geometry"]
        for i in range(len(g) - 1):
            n = max(1, int(math.dist((g[i]["lat"], g[i]["lon"]), (g[i + 1]["lat"], g[i + 1]["lon"])) * 111000 / 9))
            for k in range(n):
                trees.append([round(g[i]["lat"] + (g[i + 1]["lat"] - g[i]["lat"]) * k / n, 6), round(g[i]["lon"] + (g[i + 1]["lon"] - g[i]["lon"]) * k / n, 6)])

img.putalpha(land.filter(ImageFilter.GaussianBlur(1.5)))
img.save(os.path.join(OUT, "ground.webp"), quality=88, alpha_quality=100, method=6)  # alpha (land mask) stays lossless


# heights: decimetres + 1000 m offset into R*256+G; B = land
hp = Image.new("RGB", (HN, HN))
hp.putdata([(int((heights[j][i] + 1000) * 10) >> 8 & 255, int((heights[j][i] + 1000) * 10) & 255, 0 if sea[j][i] else 255)
            for j in range(HN) for i in range(HN)])
hp.save(os.path.join(OUT, "height.png"))
# movement network for the scene's life layer: streets (cars), footways (people), shoreline and beaches (bathers)
def simp(pts, eps=0.00004):
    out = [pts[0]]
    for q in pts[1:-1]:
        if abs(q[0] - out[-1][0]) + abs(q[1] - out[-1][1]) > eps: out.append(q)
    out.append(pts[-1]); return [[round(a, 6), round(b, 6)] for a, b in out]
CAR = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street"}
FOOT = {"footway", "path", "pedestrian", "living_street", "residential", "service", "steps", "cycleway"}
roads, paths, coast, beaches = [], [], [], []
for e in els:
    t = e.get("tags", {}); g = e.get("geometry")
    if e["type"] != "way" or not g: continue
    pts = [(x["lat"], x["lon"]) for x in g]
    hw = t.get("highway")
    if hw in CAR: roads.append([3 if hw in ("motorway", "trunk", "primary", "secondary") else 1, simp(pts)])
    if hw in FOOT: paths.append(simp(pts))
    if t.get("natural") == "coastline": coast.append(simp(pts, 0.00002))
    if t.get("natural") == "beach" and pts[0] == pts[-1]: beaches.append(simp(pts))
json.dump({"bbox": [S, N, W, E], "buildings": bld, "trees": trees, "roads": roads, "paths": paths, "coast": coast, "beaches": beaches, "src": "OpenStreetMap contributors (ODbL); DEM: Mapzen Terrarium"},
          open(os.path.join(OUT, "tile.json"), "w"), separators=(",", ":"))
print("tile:", round(HALF * 2, 1), "km, buildings", len(bld), "trees", len(trees),
      "KB:", {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)})
