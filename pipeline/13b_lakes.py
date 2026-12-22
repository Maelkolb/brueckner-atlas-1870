"""Large water bodies stored as relations (the Bleiloch reservoir)."""
import osmium, pickle, sys
from lib import *
out = []
for o in osmium.FileProcessor(sys.argv[1]).with_areas(osmium.filter.TagFilter(("natural", "water"))).with_filter(osmium.filter.TagFilter(("natural", "water"))):
    if not o.is_area() or o.from_way(): continue
    for r in o.outer_rings():
        c = [(n.lon, n.lat) for n in r]
        if 11.25 < c[0][0] < 12.31 and 50.29 < c[0][1] < 51.01: out.append((o.tags.get("name"), o.tags.get("water"), c))
print([(n, k, len(c), round(c[0][0], 2), round(c[0][1], 2)) for n, k, c in out if len(c) > 60]); pickle.dump(out, open(BUILD / "lakes.pkl", "wb"))
