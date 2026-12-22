"""One dot for ten head of cattle, sheep, goats or horses, scattered over the fields and meadows of each parish."""
from lib import *
from shapely.geometry import Point, box
rng = np.random.default_rng(1870); OUT = SITE / "data"; C = np.load(BUILD / "cover_p.npy", mmap_mode="r"); PLC = load(OUT / "places.json")["features"]
parish = {}
for f in load(OUT / "parishes.json")["features"]:
    for i in f["properties"]["ids"]: parish.setdefault(i, []).append(f["geometry"])
land = shape(next(f for f in load(OUT / "land.json")["features"] if f["properties"]["k"] == "land")["geometry"]); land = transform(ll_merc, land)
share = {}
for f in PLC:
    for g in parish.get(f["properties"]["id"], []): share[id(g)] = share.get(id(g), 0) + 1
WEIGHT = {"ca": (0, 3, 1, 0), "sh": (0, 1, 3, 0), "go": (.3, 2, 1, 2), "ho": (0, 1, 2, 0)}; feats = []
for f in PLC:
    p = f["properties"]; n = {k: (p.get(k) or 0) / 10 for k in WEIGHT}
    if not sum(n.values()): continue
    x0, y0 = ll_merc(*f["geometry"]["coordinates"]); gs = [transform(ll_merc, shape(g)) for g in parish.get(p["id"], [])]
    g = unary_union(gs).buffer(-25) if gs else Point(x0, y0).buffer(1100).intersection(land); near = Point(x0, y0).buffer(3200); g = g.intersection(near) if g.intersects(near) and g.intersection(near).area > 2e5 else g
    b = g.bounds; (c0, c1), (r1, r0) = merc_px(np.array(b[::2]), np.array(b[1::2]), .25); r0, r1, c0, c1 = int(min(r0, r1)), int(max(r0, r1)) + 1, int(c0), int(c1) + 1
    m = rasterize([g], .25)[r0:r1, c0:c1] > 0; w = np.stack([np.asarray(C[i, r0:r1, c0:c1], np.float32) for i in range(4)]); w = (w == w.max(0)) * m; rr, cc = np.mgrid[r0:r1, c0:c1]; X, Y = px_merc(cc + .5, rr + .5, .25); d = np.hypot(X - x0, Y - y0); fall = np.exp(-d / 1500); taken = []
    for k, v in n.items():
        q = sum(a * w[i] for i, a in enumerate(WEIGHT[k])) * (np.exp(-d / 420) if k == "go" else fall); s = q.sum(); N = int(v) + (rng.random() < v % 1)
        if s <= 0 or not N: continue
        idx = rng.choice(q.size, size=N * 14, p=(q / s).ravel()); gap = 70
        while N and gap > 4:
            for i in idx:
                x, y = X.flat[i], Y.flat[i]
                if all((x - a) ** 2 + (y - e) ** 2 > gap * gap for a, e in taken):
                    taken.append((x, y)); lon, lat = merc_ll(x, y); feats.append({"type": "Feature", "properties": {"k": k}, "geometry": {"type": "Point", "coordinates": [round(lon, 5), round(lat, 5)]}}); N -= 1
                    if not N: break
            gap *= .7
rng.shuffle(feats); dump({"type": "FeatureCollection", "features": list(feats)}, OUT / "dots.json")
from collections import Counter
print(Counter(f["properties"]["k"] for f in feats), round((OUT / "dots.json").stat().st_size / 1e3), "KB")
