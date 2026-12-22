"""Look a name up in the edition registry, the OSM names and the article coordinates."""
import sys, pickle, re
from lib import *
E = load(ED / "entities/registry.json")["entities"]; osm = pickle.load(open(BUILD / "osm.pkl", "rb")); PL = load(BUILD / "place_ll.json"); W, S_, E_, N = 11.33, 50.31, 12.28, 51.0
def look(q):
    r = re.compile(q, re.I); hit = []
    for e in E:
        if e["class"] in ("place", "nature") and any(r.search(f) for f in [e["label"], *e["forms"]]):
            c = e.get("coords"); hit.append(f"R {e['label']} [{e.get('kind')}] {c} p{','.join(e['pages'][:6])} {(e.get('note_de') or '')[:80]}")
    for n, k, lo, la in osm["name"]:
        if r.search(n) and W < lo < E_ and S_ < la < N: hit.append(f"O {n} [{k}] {la:.4f},{lo:.4f}")
    for n, k, *_, c in osm["water"] + osm["pond"]:
        if n and r.search(n): hit.append(f"W {n} [{k}] {c[len(c)//2][1]:.4f},{c[len(c)//2][0]:.4f}")
    return sorted(set(hit))
for q in sys.argv[1:]:
    h = look(q); print(f"== {q} ({len(h)})"); [print("  ", x) for x in h[:9]]
