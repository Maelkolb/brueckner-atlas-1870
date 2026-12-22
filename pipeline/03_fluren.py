"""Match Brückner's Gemeinden to Gemarkungen and test each area against the Flur area he prints (Prussian Morgen)."""
import json, re, sys, pathlib, difflib
from shapely.geometry import shape, Point, mapping
from pyproj import Transformer
ED = pathlib.Path(sys.argv[1]) / "data"; ROOT = pathlib.Path(__file__).resolve().parent.parent
to_utm = Transformer.from_crs(4326, 25832, always_xy=True).transform
MORGEN = 0.255322
def norm(s):
    s = re.sub(r"\(.*?\)|bei .*|a\. ?d\..*|/.*", "", s.lower()).strip()
    for a, b in (("ß", "ss"), ("ae", "ä"), ("oe", "ö"), ("ue", "ü"), ("th", "t"), ("tz", "z"), ("dt", "t"), ("ck", "k"), ("y", "i"), ("ee", "e"), ("aa", "a"), ("ff", "f"), ("ß", "s"), ("ss", "s"), ("-", "")): s = s.replace(a, b)
    return re.sub(r"\s+", "", s)
gaz = [e for i in range(1, 7) for e in json.load(open(ED / f"gazetteer/G{i}.json", encoding="utf8"))["entries"]] if isinstance(json.load(open(ED / "gazetteer/G1.json", encoding="utf8")), dict) else [e for i in range(1, 7) for e in json.load(open(ED / f"gazetteer/G{i}.json", encoding="utf8"))]
coords = json.load(open(ED / "gazetteer/coords.json", encoding="utf8"))["coords"]
gm = [f for f in json.load(open(ROOT / "raw/gemarkungen_raw.json", encoding="utf8"))["features"] if f["properties"]["art"] == "Gemarkung"]
for f in gm: f["g"] = shape(f["geometry"]).buffer(0)
rows = []
for e in gaz:
    if e.get("wuestung") or e["type"] in ("Landestheil",): continue
    c = coords.get(e["id"]); p = Point(to_utm(c["lon"], c["lat"])) if c else None
    n = norm(e["name"]); best = None
    for f in gm:
        r = difflib.SequenceMatcher(None, n, norm(f["properties"]["name"])).ratio()
        d = f["g"].distance(p) / 1000 if p else 3
        s = r - min(d, 20) * 0.04 + (0.1 if p and f["g"].contains(p) else 0)
        if not best or s > best[0]: best = (s, r, d, f)
    s, r, d, f = best
    ha = f["g"].area / 1e4; pr = e.get("flur_morgen"); q = ha / (pr * MORGEN) if pr else None
    rows.append(dict(id=e["id"], name=e["name"], lt=e.get("landestheil"), type=e["type"], gmk=f["properties"]["name"], key=f["properties"]["schluessel"], r=round(r, 2), d=round(d, 2), ha=round(ha), morgen=pr, q=q and round(q, 2)))
json.dump(rows, open(ROOT / "build/match.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
good = [x for x in rows if x["r"] > .8 and x["d"] < .5]
print(len(rows), "good", len(good))
for x in rows:
    if x not in good or (x["q"] and not .85 < x["q"] < 1.15): print(x["id"], "|", x["gmk"], x["r"], x["d"], "ha", x["ha"], "morgen", x["morgen"], "q", x["q"])
q = sorted(x["q"] for x in good if x["q"]); print("median ratio", q[len(q) // 2], "within 5%", sum(.95 <= v <= 1.05 for v in q), "10%", sum(.9 <= v <= 1.1 for v in q), "of", len(q))
