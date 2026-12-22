"""The 1846 geognostic sheet as light polygons, and the names around the principality."""
import pickle
from lib import *
OUT = SITE / "data"; G = load(BUILD / "geology.json"); F = []; rd = lambda x, y: tuple(np.round(v, 5) for v in merc_ll(x, y))
from collections import defaultdict
by = defaultdict(list)
for f in G["features"]: by[f["properties"]["k"]].append(transform(ll_merc, shape(f["geometry"])).buffer(0))
for k, L in by.items():
    g = unary_union(L).buffer(6).simplify(9).buffer(0); g = unary_union([p for p in getattr(g, "geoms", [g]) if p.area > 6000]); F.append({"type": "Feature", "properties": {"k": k, "km2": round(g.area * .405 / 1e6, 1)}, "geometry": mapping(transform(rd, g))})
F.sort(key=lambda f: -f["properties"]["km2"]); dump({"type": "FeatureCollection", "features": F}, OUT / "geology.json"); print([(f["properties"]["k"], f["properties"]["km2"]) for f in F], round((OUT / "geology.json").stat().st_size / 1e3), "KB")
names = pickle.load(open(BUILD / "osm.pkl", "rb"))["name"]; want = ["Zeulenroda", "Greiz", "Weida", "Ronneburg", "Eisenberg", "Neustadt an der Orla", "Triptis", "Auma", "Ziegenrück", "Gefell", "Plauen", "Hof", "Lehesten", "Nordhalben", "Leutenberg", "Zeitz", "Berga", "Pausa", "Mühltroff", "Hermsdorf", "Münchenbernsdorf", "Roda", "Stadtroda", "Schmölln", "Meuselwitz", "Lichtenberg", "Naila", "Burgk", "Remptendorf", "Elsterberg", "Liebschwitz", "Niebra", "Wolfersdorf", "Altpöllwitz", "Zoppothen", "Bad Steben"]
for w in want: print(w, [(k, round(lo, 4), round(la, 4)) for n, k, lo, la in names if n and (n == w or n.startswith(w + "/") or n.startswith(w + "-"))][:4])
