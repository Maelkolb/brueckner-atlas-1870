"""Cut the roads at the border and drop loose ends that lead nowhere."""
from lib import *
from shapely.geometry import LineString
from shapely.ops import linemerge
land = unary_union([shape(f["geometry"]).buffer(0) for f in json.loads((SITE / "data/land.json").read_text("utf8"))["features"] if f["properties"]["k"] == "land"])
zone = transform(utm_ll, transform(to_utm, land).buffer(260)); path = SITE / "data/roads.json"; full = BUILD / "roads_full.json"
if not full.exists(): full.write_bytes(path.read_bytes())
G = json.loads(full.read_text("utf8"))
for f in G["features"]:
    g = shape(f["geometry"]).intersection(zone); m = linemerge([q for q in getattr(g, "geoms", [g]) if q.geom_type == "LineString"])
    parts = [q for q in getattr(m, "geoms", [m]) if transform(to_utm, q).length > (700 if f["properties"]["k"] == "main" else 260)]
    print(f["properties"], len(parts), round(sum(transform(to_utm, q).length for q in parts) / 1000), "km"); f["geometry"] = {"type": "MultiLineString", "coordinates": [[[round(x, 5), round(y, 5)] for x, y in q.coords] for q in parts]}
path.write_text(json.dumps(G, separators=(",", ":")), "utf8")
