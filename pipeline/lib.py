import json, math, pathlib, numpy as np, cv2
from shapely.geometry import shape, mapping
from shapely.ops import transform, unary_union
from pyproj import Transformer
ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, BUILD, SITE = ROOT / "raw", ROOT / "build", ROOT / "site"
ED = ROOT.parent / "reuss-edition" / "data"
R = 6378137 * math.pi
to_utm = Transformer.from_crs(4326, 25832, always_xy=True).transform
utm_ll = Transformer.from_crs(25832, 4326, always_xy=True).transform
utm_merc = Transformer.from_crs(25832, 3857, always_xy=True).transform
ll_merc = Transformer.from_crs(4326, 3857, always_xy=True).transform
merc_ll = Transformer.from_crs(3857, 4326, always_xy=True).transform
# work grid: z15 tiles of 256 px, columns X0..X1, rows Y0..Y1 (Oberland and Unterland with a wide margin)
Z, X0, Y0, X1, Y1 = 15, 17408, 10968, 17504, 11072
W, H = (X1 - X0) * 256, (Y1 - Y0) * 256
RES = 2 * R / 2 ** Z / 256
def tile_xy(lon, lat, z=Z):
    n = 2 ** z; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def merc_px(x, y, scale=1):
    return (np.asarray(x) + R) / RES * scale - X0 * 256 * scale, (R - np.asarray(y)) / RES * scale - Y0 * 256 * scale
def px_merc(c, r, scale=1):
    return (np.asarray(c) / scale + X0 * 256) * RES - R, R - (np.asarray(r) / scale + Y0 * 256) * RES
def rasterize(geoms, scale=1, value=1, out=None):
    out = np.zeros((int(H * scale), int(W * scale)), np.uint8) if out is None else out
    for g in geoms:
        for p in getattr(g, "geoms", [g]):
            if p.is_empty or p.geom_type != "Polygon": continue
            m = np.zeros_like(out) if p.interiors else out
            rings = [np.stack(merc_px(*np.array(r.coords)[:, :2].T, scale), 1) for r in (p.exterior, *p.interiors)]
            if p.interiors:
                x0, y0 = np.floor(rings[0].min(0)).astype(int) - 1; x1, y1 = np.ceil(rings[0].max(0)).astype(int) + 1
                x0, y0 = max(x0, 0), max(y0, 0); sub = np.zeros((max(y1 - y0, 1), max(x1 - x0, 1)), np.uint8)
                cv2.fillPoly(sub, [np.round((q - (x0, y0)) * 16).astype(np.int32) for q in rings], 1, shift=4)
                t = out[y0:y1, x0:x1]; t[sub[:t.shape[0], :t.shape[1]] > 0] = value
            else: cv2.fillPoly(out, [np.round(rings[0] * 16).astype(np.int32)], value, shift=4)
    return out
def gemarkungen():
    return {f["properties"]["schluessel"]: (f["properties"]["name"], shape(f["geometry"]).buffer(0), f["properties"]["gemeinde"]) for f in json.load(open(RAW / "gemarkungen_raw.json", encoding="utf8"))["features"] if f["properties"]["art"] == "Gemarkung"}
def fluren():
    return [(f["properties"], shape(f["geometry"]).buffer(0)) for f in json.load(open(RAW / "gemarkungen_raw.json", encoding="utf8"))["features"] if f["properties"]["art"] != "Gemarkung"]
def gazetteer():
    return [e for i in range(1, 7) for e in json.load(open(ED / f"gazetteer/G{i}.json", encoding="utf8"))["entries"]]
def load(p): return json.load(open(p, encoding="utf8"))
def dump(o, p, **k):
    p = pathlib.Path(p); p.parent.mkdir(parents=True, exist_ok=True); json.dump(o, open(p, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), **k)
