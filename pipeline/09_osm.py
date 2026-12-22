"""Extract stream courses, roads, railways, ponds and names from the OSM extract, to be filtered against the old sheets."""
import osmium, pickle, sys
from lib import *
B = (11.30, 50.29, 12.30, 51.01); inb = lambda lo, la: B[0] < lo < B[2] and B[1] < la < B[3]
KEEP_HW = {"primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "track", "road", "trunk", "service", "path"}
out = {k: [] for k in ("water", "road", "rail", "pond", "name")}
for o in osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter("waterway", "highway", "railway", "natural", "place", "historic", "landuse", "man_made", "water")):
    t = o.tags
    if o.is_node():
        if t.get("name") and inb(o.location.lon, o.location.lat) and (t.get("place") or t.get("natural") or t.get("historic")): out["name"].append((t["name"], t.get("place") or t.get("natural") or "historic", o.location.lon, o.location.lat))
    elif o.is_way():
        try: c = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
        except Exception: continue
        if len(c) < 2 or not (inb(*c[0]) or inb(*c[-1]) or inb(*c[len(c) // 2])): continue
        n = t.get("name")
        if t.get("waterway") in ("river", "stream", "canal", "ditch"): out["water"].append((n, t["waterway"], t.get("tunnel"), c))
        elif t.get("highway") in KEEP_HW: out["road"].append((n, t["highway"], t.get("ref"), t.get("tracktype"), c))
        elif t.get("railway"): out["rail"].append((n, t["railway"], c))
        elif t.get("natural") == "water": out["pond"].append((n, t.get("water"), c))
        if n and (t.get("natural") or t.get("place") or t.get("historic") or t.get("landuse") == "forest") and t.get("natural") != "water": out["name"].append((n, t.get("place") or t.get("natural") or t.get("historic") or "forest", sum(p[0] for p in c) / len(c), sum(p[1] for p in c) / len(c)))
print({k: len(v) for k, v in out.items()}); pickle.dump(out, open(BUILD / "osm.pkl", "wb"))
