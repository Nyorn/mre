"""Monthly climate for an object (real reanalysis data via Open-Meteo, no API key):
air max/min and sunshine from ERA5 (2016-2025), sea surface temperature from the marine model (2023-2025)
at the nearest offshore cell. Writes "climate" into static/objects/<slug>/context.json.

usage: py tools/bake_climate.py <slug> <lat> <lon>
"""
import json, os, sys, urllib.request
from collections import defaultdict
from statistics import mean

slug, lat, lon = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
ROOT = os.path.join(os.path.dirname(__file__), "..")
CTX = os.path.join(ROOT, "static", "objects", slug, "context.json")
M = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"]


def get(url):
    return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "sea-estate"}), timeout=120).read())


air = get(
    f"https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date=2016-01-01&end_date=2025-12-31"
    "&daily=temperature_2m_max,temperature_2m_min,sunshine_duration,precipitation_sum&timezone=Europe%2FSofia"
)["daily"]
by = defaultdict(lambda: defaultdict(list))
years = set()
for i, t in enumerate(air["time"]):
    y, m = int(t[:4]), int(t[5:7]) - 1
    years.add(y)
    d = by[m]
    if air["temperature_2m_max"][i] is not None:
        d["tmax"].append(air["temperature_2m_max"][i])
        d["tmin"].append(air["temperature_2m_min"][i])
    if air["sunshine_duration"][i] is not None:
        d["sun"].append(air["sunshine_duration"][i] / 3600)
    if air["precipitation_sum"][i] is not None:
        d["rain"].append(1 if air["precipitation_sum"][i] >= 1 else 0)

# sea: offshore cell east of the object (the marine grid snaps to the nearest water point)
sea = get(
    f"https://marine-api.open-meteo.com/v1/marine?latitude={lat}&longitude={lon + 0.05}&hourly=sea_surface_temperature"
    "&start_date=2023-01-01&end_date=2025-12-31&timezone=Europe%2FSofia"
)
sh = sea["hourly"]
sst = defaultdict(list)
for t, v in zip(sh["time"], sh["sea_surface_temperature"]):
    if v is not None:
        sst[int(t[5:7]) - 1].append(v)

nY = len(years)
climate = []
for m in range(12):
    d = by[m]
    climate.append({
        "m": M[m],
        "air": round(mean(d["tmax"]), 1),
        "night": round(mean(d["tmin"]), 1),
        "sea": round(mean(sst[m]), 1) if sst[m] else None,
        "sun": round(mean(d["sun"]), 1),           # sunshine hours per day
        "rain": round(sum(d["rain"]) / nY),         # days with >= 1 mm
    })
ctx = json.load(open(CTX, encoding="utf-8"))
ctx["climate"] = climate
ctx["climateSrc"] = {
    "air": "ERA5 через Open-Meteo, 2016–2025",
    "sea": f"морская модель Open-Meteo, 2023–2025, точка {sea['latitude']:.2f}° с. ш., {sea['longitude']:.2f}° в. д.",
}
json.dump(ctx, open(CTX, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for c in climate:
    print(c)
