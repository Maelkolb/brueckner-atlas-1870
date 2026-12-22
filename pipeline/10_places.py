"""Coordinates of all articles: inside the parish land they belong to, taken from the village node where the gazetteer is off."""
import pickle, re, difflib
from shapely.geometry import Point
from lib import *
osm = pickle.load(open(BUILD / "osm.pkl", "rb"))["name"]; FT = load(BUILD / "fluren_utm.json")["features"]; co = load(ED / "gazetteer/coords.json")["coords"]
def norm(s): return re.sub(r"[^a-zäöü]", "", s.lower().replace("ß", "ss").replace("th", "t").replace("tz", "z").replace("ae", "ä"))
inh = {"village", "hamlet", "town", "suburb", "isolated_dwelling", "farm", "neighbourhood", "city", "quarter", "locality"}
nodes = [(n, k, lo, la, Point(to_utm(lo, la))) for n, k, lo, la in osm if k in inh]
out, bad = {}, []; GZ = {e["id"]: e for e in gazetteer()}
for f in FT:
    g = shape(f["geometry"]); ids = f["properties"]["ids"]; gb = g.buffer(150); b = gb.bounds; cand = [x for x in nodes if b[0] < x[4].x < b[2] and b[1] < x[4].y < b[3] and gb.contains(x[4])]
    for i in ids:
        e = GZ[i]; c = co.get(i); p = Point(to_utm(c["lon"], c["lat"])) if c else None
        r = sorted(((difflib.SequenceMatcher(None, norm(e["name"]), norm(x[0])).ratio() + (.05 if x[1] in ("village", "suburb", "town", "city") else 0), x) for x in cand), key=lambda t: -t[0])
        if r and r[0][0] > .74: x = r[0][1]; out[i] = [round(x[2], 5), round(x[3], 5), "node"]
        elif p is not None and gb.contains(p): out[i] = [c["lon"], c["lat"], "gaz"]
        else: bad.append((e["name"], f["properties"]["name"], [x[0] for x in cand][:12], round(p.distance(g)) if p is not None else None))
        if i in out and p is not None:
            d = p.distance(Point(to_utm(*out[i][:2])))
            if d > 700: print("moved", e["name"], round(d), "m", out[i][2])
for i, c in co.items():
    if i not in out: out[i] = [c["lon"], c["lat"], "gaz-only"]
print("bad", bad); print(len(out)); dump(out, BUILD / "place_ll.json")
