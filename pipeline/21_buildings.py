"""House footprints read from the sheets inside the settlements of 1870 (Gera only inside its outline of 1867)."""
from importlib import import_module
from lib import *
from shapely.geometry import Polygon
v = import_module("19_vectors"); img = cv2.imread(str(BUILD / "sheets_gray.png"), 0); C = np.load(BUILD / "cover_p.npy")[3]; T = cv2.resize(np.load(BUILD / "terr_half.npy"), (W // 4, H // 4), interpolation=cv2.INTER_AREA) > 100
town = np.zeros((H // 4, W // 4), bool); x0, y0 = map(int, merc_px(*ll_merc(12.045, 50.902), .25)); x1, y1 = map(int, merc_px(*ll_merc(12.112, 50.852), .25)); town[y0:y1, x0:x1] = True
z = ((C > 90) & T).astype(np.uint8); z = np.where(town, z, cv2.dilate(z, np.ones((9, 9))) & T).astype(np.uint8); n, cc, st, _ = cv2.connectedComponentsWithStats(z); P = []; BL = []; K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6, 6))
for i in range(1, n):
    x, y, w, h, a = st[i]
    if a < 20: continue
    s = img[y * 4:(y + h) * 4, x * 4:(x + w) * 4]; m = cv2.resize((cc[y:y + h, x:x + w] == i).astype(np.uint8), (w * 8, h * 8), interpolation=cv2.INTER_NEAREST); g = cv2.resize(s, (w * 8, h * 8), interpolation=cv2.INTER_CUBIC); b = cv2.morphologyEx(((g < 118) & (m > 0)).astype(np.uint8), cv2.MORPH_OPEN, K)
    d = cv2.morphologyEx(((cv2.GaussianBlur(g, (0, 0), 3.2) < 152) & (m > 0) & (cv2.dilate(b, np.ones((5, 5))) == 0)).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    for c in cv2.findContours(d, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        if cv2.contourArea(c) < 420: continue
        q = cv2.approxPolyDP(c, 2.4, True)[:, 0].astype(float)
        if len(q) > 3: BL.append(Polygon(np.stack(px_merc(q[:, 0] / 2 + x * 4 + .25, q[:, 1] / 2 + y * 4 + .25), 1)).buffer(3, join_style=2))
    for c in cv2.findContours(b, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        A = cv2.contourArea(c); hull = cv2.contourArea(cv2.convexHull(c))
        if len(c) < 3 or not 26 < A < 9000 or A / hull < .5: continue
        q = cv2.approxPolyDP(c, 2.0, True)[:, 0].astype(float) if A > 170 else cv2.boxPoints(cv2.minAreaRect(c)).astype(float)
        if len(q) < 4: q = cv2.boxPoints(cv2.minAreaRect(c)).astype(float)
        p = Polygon(np.stack(px_merc(q[:, 0] / 2 + x * 4 + .25, q[:, 1] / 2 + y * 4 + .25), 1)).buffer(1.2, join_style=2)
        if p.is_valid and p.area: P.append(p)
print("houses", len(P), "blocks", len(BL)); J = lambda P: [[[[round(a, 5), round(b, 5)] for a, b in zip(*merc_ll(*np.array(p.exterior.coords).T))]] for p in P if p.geom_type == "Polygon"]
dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"k": k}, "geometry": {"type": "MultiPolygon", "coordinates": J(q)}} for k, q in (("block", BL), ("house", P))]}, SITE / "data/houses.json"); print(round((SITE / "data/houses.json").stat().st_size / 1e3), "KB")
P_ = str(BUILD) + "/check_"; ims = []
for nm, lo, la in (("b1", 11.812, 50.578), ("b2", 11.735, 50.500), ("b3", 12.079, 50.878), ("b4", 12.035, 50.93)):
    cx, cy = map(int, merc_px(*ll_merc(lo, la))); im = cv2.resize(cv2.cvtColor(img[cy - 170:cy + 170, cx - 220:cx + 220], cv2.COLOR_GRAY2BGR), None, fx=2, fy=2)
    for p in P + BL:
        x, y = merc_px(*np.array(p.exterior.coords).T); q = np.stack([x - cx + 220, y - cy + 170], 1) * 2
        if q.min() > 0 and q[:, 0].max() < 880 and q[:, 1].max() < 680: cv2.polylines(im, [q.round().astype(int)], True, (0, 0, 255), 1)
    ims.append(im)
cv2.imwrite(P_ + "b.png", np.vstack([np.hstack(ims[:2]), np.hstack(ims[2:])]))
