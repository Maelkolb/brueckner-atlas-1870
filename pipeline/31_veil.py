"""Everything outside the principality as one polygon, for the night version of the map."""
from lib import *
from shapely.geometry import box
land = unary_union([shape(f["geometry"]).buffer(0) for f in json.loads((SITE / "data/land.json").read_text("utf8"))["features"] if f["properties"]["k"] == "land"])
out = box(5, 46, 19, 56).difference(land); rnd = lambda g: json.loads(json.dumps(mapping(g)), parse_float=lambda v: round(float(v), 5))
(SITE / "data/veil.json").write_text(json.dumps({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {}, "geometry": rnd(out)}]}, separators=(",", ":")), "utf8"); print(out.geom_type, len(json.dumps(mapping(out))) // 1000, "KB")
