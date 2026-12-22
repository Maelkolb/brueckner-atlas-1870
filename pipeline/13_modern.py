"""Modern earthworks that must not show in the relief of 1870: motorways, trunk roads, quarries, tips, tailings, dams."""
import osmium, pickle, sys
from lib import *
B = (11.25, 50.29, 12.31, 51.01); inb = lambda c: any(B[0] < x < B[2] and B[1] < y < B[3] for x, y in (c[0], c[-1], c[len(c) // 2])); out = {"road": [], "pit": [], "dam": []}
for o in osmium.FileProcessor(sys.argv[1], osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.TagFilter(("highway", "motorway"), ("highway", "motorway_link"), ("highway", "trunk"), ("landuse", "quarry"), ("landuse", "landfill"), ("man_made", "spoil_heap"), ("man_made", "tailings_pond"), ("waterway", "dam"))):
    if not o.is_way(): continue
    c = [(n.lon, n.lat) for n in o.nodes if n.location.valid()]
    if len(c) < 2 or not inb(c) or o.tags.get("tunnel"): continue
    h = o.tags.get("highway"); out["road" if h else "dam" if o.tags.get("waterway") else "pit"].append((h or o.tags.get("landuse") or o.tags.get("man_made") or "dam", o.tags.get("name"), c))
print({k: len(v) for k, v in out.items()}); pickle.dump(out, open(BUILD / "modern.pkl", "wb"))
