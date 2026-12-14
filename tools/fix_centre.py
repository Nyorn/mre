# Recompute only the town centre in an existing context.json (no Overpass): py tools/fix_centre.py <slug>
import json, os, sys, math, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
slug = sys.argv[1]
P = os.path.join(HERE, "..", "static", "objects", slug, "context.json")
ctx = json.load(open(P, encoding="utf-8"))
LAT, LON = ctx["at"]
src = open(os.path.join(HERE, "bake_object_context.py"), encoding="utf-8").read()
ns = {"UA": {"User-Agent": "sea-estate-bake/1.0 (sea-estate.com)"}, "time": __import__("time"), "math": math, "json": json, "urllib": urllib, "LAT": LAT, "LON": LON}
# reuse CENTRES, hav and walk from the bake script without running it
src = src.replace("\r\n", "\n")
start = src.index("CENTRES = [")
exec(src[src.index("def walk("):src.index("def inside(")], ns)
exec(src[start:src.index("\n]", start) + 2], ns)
hav, walk = ns["hav"], ns["walk"]
cname, cla, clo = min(ns["CENTRES"], key=lambda c: hav([LAT, LON], [c[1], c[2]]))
d, s, _ = walk(cla, clo)
ctx["centre"] = {"name": cname, "at": [cla, clo], "walk": round(d), "min": round(s / 60)}
json.dump(ctx, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(slug, ctx["centre"])
