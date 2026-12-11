# Usage: py tools/bake_object_context.py <slug> <lat> <lon>
# Real surroundings of an object -> static/objects/<slug>/context.json:
#   complex   - outline of the resort/complex polygon the object sits in (OSM), + its name
#   beach     - nearest beach point and a real walking route to it (OSRM foot, routing.openstreetmap.de)
#   pois      - nearby everyday places with walking distance/time (OSM amenities/shops)
#   sun       - sunrise azimuth/time by month for this latitude (NOAA solar formulas)
import json, math, os, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

slug, LAT, LON = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "static", "objects", slug)
os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "sea-estate-bake/1.0 (sea-estate.com)"}
MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter",
           "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter"]


def overpass(q):
    for u in MIRRORS:
        try:
            req = urllib.request.Request(u, data=urllib.parse.urlencode({"data": q}).encode(), headers=UA)
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.loads(r.read())
                if "elements" in d:
                    return d["elements"]
        except Exception as e:
            print("overpass fail", u, str(e)[:80])
    raise SystemExit("all overpass mirrors failed")


def walk(lat2, lon2):
    u = f"https://routing.openstreetmap.de/routed-foot/route/v1/foot/{LON},{LAT};{lon2},{lat2}?overview=full&geometries=geojson"
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40) as r:
        d = json.loads(r.read())
    rt = d["routes"][0]
    time.sleep(1.1)  # be polite to the public router
    return rt["distance"], rt["duration"], [[round(la, 6), round(lo, 6)] for lo, la in rt["geometry"]["coordinates"]]


def hav(a, b):
    R = 6371000; p1, p2 = math.radians(a[0]), math.radians(b[0]); dp = p2 - p1; dl = math.radians(b[1] - a[1])
    return 2 * R * math.asin(math.sqrt(math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2))


def inside(pt, poly):
    x, y, c = pt[1], pt[0], False
    for i in range(len(poly)):
        (y1, x1), (y2, x2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


ctx = {"at": [LAT, LON], "source": "OpenStreetMap, маршруты OSRM (routing.openstreetmap.de)"}

# ---- complex outline: closed ways / relations with tourism/landuse/leisure around the point that contain it
els = overpass(f"""[out:json][timeout:90];
(way(around:400,{LAT},{LON})[~"^(tourism|landuse|leisure|name)$"~"."];
 relation(around:400,{LAT},{LON})[~"^(tourism|landuse|name)$"~"."];);
out tags geom;""")
best = None
for e in els:
    rings = []
    if e["type"] == "way" and e.get("geometry") and e["geometry"][0] == e["geometry"][-1]:
        rings = [[[g["lat"], g["lon"]] for g in e["geometry"]]]
    elif e["type"] == "relation":
        rings = [[[g["lat"], g["lon"]] for g in m["geometry"]] for m in e.get("members", []) if m.get("role") == "outer" and m.get("geometry")]
    for ring in rings:
        t = e.get("tags", {})
        if len(ring) < 4 or not t.get("name") or not (t.get("tourism") or t.get("landuse") == "residential"):
            continue
        area = abs(sum(ring[i][1] * ring[i - 1][0] - ring[i - 1][1] * ring[i][0] for i in range(len(ring)))) / 2
        # the map pin often sits on the entrance just outside the drawn grounds: accept the closest within 150 m
        gap = 0 if inside([LAT, LON], ring) else min(hav([LAT, LON], q) for q in ring)
        if area < 2e-4 and gap < 150 and (best is None or gap < best[0]):
            best = (gap, area, ring, t)
if best:
    ctx["complex"] = {"name": best[3].get("name") or best[3].get("name:en"), "outline": [[round(a, 6), round(b, 6)] for a, b in best[2]]}
    print("complex:", ctx["complex"]["name"], len(best[2]), "pts", best[3])

# ---- nearest beach (natural=beach polygons/nodes) -> walking route
els = overpass(f"""[out:json][timeout:90];
(way(around:2500,{LAT},{LON})[natural=beach];relation(around:2500,{LAT},{LON})[natural=beach];node(around:2500,{LAT},{LON})[natural=beach];);
out geom;""")
pts = []
for e in els:
    if e["type"] == "node":
        pts.append([e["lat"], e["lon"]])
    for g in e.get("geometry", []) or []:
        pts.append([g["lat"], g["lon"]])
    for m in e.get("members", []) or []:
        pts += [[g["lat"], g["lon"]] for g in m.get("geometry", []) or []]
if pts:
    b = min(pts, key=lambda p: hav([LAT, LON], p))
    d, s, path = walk(*b)
    ctx["beach"] = {"at": b, "straight": round(hav([LAT, LON], b)), "walk": round(d), "min": max(1, round(s / 60)), "path": path}
    print("beach:", ctx["beach"]["straight"], "m straight,", ctx["beach"]["walk"], "m walk,", ctx["beach"]["min"], "min")

# ---- everyday places
KINDS = [
    ("Супермаркет", '["shop"~"^(supermarket|convenience)$"]'),
    ("Аптека", '["amenity"="pharmacy"]'),
    ("Ресторан", '["amenity"~"^(restaurant|cafe)$"]'),
    ("Автобус", '["highway"="bus_stop"]'),
    ("Банкомат", '["amenity"~"^(atm|bank)$"]'),
    ("Врач", '["amenity"~"^(doctors|clinic|hospital)$"]'),
]
q = "[out:json][timeout:90];(" + "".join(f"nwr(around:2500,{LAT},{LON}){f};" for _, f in KINDS) + ");out center tags;"
els = overpass(q)
pois = []
for label, f in KINDS:
    key, rx = f[2:-2].split('"~"') if '"~"' in f else f[2:-2].split('"="')
    key = key.strip('"'); rx = rx.strip('"^$()')
    opts = []
    for e in els:
        v = e.get("tags", {}).get(key)
        if v and v in rx.split("|"):
            la = e.get("lat") or e.get("center", {}).get("lat"); lo = e.get("lon") or e.get("center", {}).get("lon")
            if la: opts.append((hav([LAT, LON], [la, lo]), la, lo, e["tags"].get("name")))
    if not opts:
        continue
    opts.sort()
    dist, la, lo, name = opts[0]
    d, s, _ = walk(la, lo)
    pois.append({"kind": label, "name": name, "at": [round(la, 6), round(lo, 6)], "walk": round(d), "min": max(1, round(s / 60)), "count": sum(1 for o in opts if o[0] < 1000)})
    print("poi:", label, name, round(d), "m")
ctx["pois"] = pois
# town centre: the nearest resort centre (was hard-coded to Obzor — a Sveti Vlas object showed «Центр Обзора, 393 мин»)
CENTRES = [
    ("Центр Обзора", 42.8197, 27.8848), ("Центр Бялы", 42.8745, 27.8895), ("Центр Святого Власа", 42.7136, 27.7585),
    ("Центр Солнечного Берега", 42.6955, 27.7105), ("Старый Несебр", 42.6592, 27.7353), ("Центр Равды", 42.6428, 27.6772),
    ("Центр Поморие", 42.5627, 27.6410), ("Центр Бургаса", 42.4958, 27.4719), ("Старый Созополь", 42.4196, 27.6955),
    ("Центр Варны", 43.2048, 27.9105), ("Центр Елените", 42.6986, 27.8029),
]
cname, cla, clo = min(CENTRES, key=lambda c: hav([LAT, LON], [c[1], c[2]]))
d, s, _ = walk(cla, clo)
ctx["centre"] = {"name": cname, "at": [cla, clo], "walk": round(d), "min": round(s / 60)}
print("centre:", cname, round(d), "m")


# ---- sun: sunrise azimuth/time on the 21st of each month (NOAA), local time Europe/Sofia (EET/EEST)
def sunrise(day):
    n = day.timetuple().tm_yday
    g = 2 * math.pi / 365 * (n - 1)
    eq = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g) - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    dec = 0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g) - 0.006758 * math.cos(2 * g) + 0.000907 * math.sin(2 * g) - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g)
    lat = math.radians(LAT)
    ha = math.acos(math.cos(math.radians(90.833)) / (math.cos(lat) * math.cos(dec)) - math.tan(lat) * math.tan(dec))
    utc_min = 720 - 4 * (LON + math.degrees(ha)) - eq
    dst = 3 if 3 < day.month < 11 or (day.month == 3 and day.day >= 29) or (day.month == 10 and day.day < 25) else 2
    t = (utc_min + dst * 60) % 1440
    az = math.degrees(math.acos(math.sin(dec) / math.cos(lat)))  # from north, clockwise
    return f"{int(t // 60):02d}:{int(t % 60):02d}", round(az, 1)


MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"]
ctx["sun"] = [{"m": MONTHS[i], "time": sunrise(datetime(2027, i + 1, 21))[0], "az": sunrise(datetime(2027, i + 1, 21))[1]} for i in range(12)]
print("sun:", ctx["sun"][5], ctx["sun"][11])

json.dump(ctx, open(os.path.join(OUT, "context.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("wrote", os.path.join(OUT, "context.json"))
