"""Vectorise the geognostic map of 1846 by its wash colours; seeds were read by hand from the printed letters."""
import pickle
from lib import *
from sklearn.ensemble import RandomForestClassifier
from shapely.geometry import Polygon, MultiPolygon
im = cv2.imread(str(BUILD / "geo1846_z13.png")); m = im.min(2) < 250; k = 3.325
s = cv2.medianBlur(cv2.dilate(im, np.ones((3, 3))), 13); s = cv2.GaussianBlur(s, (0, 0), 2.5).astype(np.float32) + 1; b, g, r = cv2.split(s); L = (r + g + b) / 3; F = np.stack([np.log(g / r) * 4, np.log(b / r) * 4, np.log(L / 128) * .8, np.log(b / g) * 4], 2)
A, B_ = (2992, 3491), (int(1420 * k), int(120 * k)); at = lambda o, p: [(o[0] + x, o[1] + y) for x, y in p]; D = lambda p: [(int(x * k), int(y * k)) for x, y in p]
SEED = {"grauwacke": at(A, [(60, 200), (620, 300), (250, 890), (1250, 480), (380, 880), (1000, 160), (600, 440)]) + at(B_, [(600, 850), (520, 1130), (450, 960), (690, 850)]) + D([(560, 1650), (880, 900), (500, 1650), (1400, 1140), (700, 1330), (500, 1330), (1000, 1420), (480, 1250), (820, 1240), (1290, 810), (1330, 1150), (900, 1480)]),
    "schiefer": at(A, [(1050, 300), (1200, 120), (900, 470), (1130, 330), (1300, 250)]) + D([(700, 1590), (1350, 1080), (1500, 850), (880, 1600), (1450, 870), (1420, 950), (770, 1650), (1000, 1600), (650, 1570), (1540, 960)]) + at((2892, 4954), [(400, 380), (600, 580), (700, 420), (60, 330), (250, 180), (780, 100), (560, 240), (300, 380), (720, 560), (480, 180), (200, 560)]),
    "gruenstein": at(A, [(430, 300), (560, 120), (200, 370), (700, 290), (230, 640), (350, 520), (440, 200), (820, 150), (600, 420), (100, 740), (960, 640)]) + D([(790, 1480), (820, 1500), (770, 1530), (1170, 1600), (800, 1730), (580, 1790), (890, 1330)]),
    "kieselschiefer": at(A, [(680, 500), (1170, 490), (1130, 700), (310, 735), (790, 860), (960, 110), (140, 890), (400, 580), (875, 265)]) + at(B_, [(550, 910), (400, 708), (680, 690)]),
    "kalk": at(A, [(470, 250), (585, 57), (200, 437), (390, 228), (450, 92)]), "alluvium": at(A, [(185, 535), (520, 480)]) + at(B_, [(110, 960), (50, 700), (100, 1050), (200, 1080), (480, 760), (640, 820), (520, 600), (430, 720), (270, 860)]) + D([(1350, 250), (1310, 120), (1445, 430)]),
    "buntsandstein": at(B_, [(90, 430), (230, 440), (300, 390), (20, 900), (690, 440), (100, 240), (300, 280), (600, 200), (450, 330), (420, 40), (280, 80), (30, 100), (660, 290)]) + D([(1250, 420), (1050, 350), (1200, 480), (1300, 460), (1150, 300), (1130, 260), (1600, 580), (1200, 150), (1260, 540), (1100, 420)]),
    "zechstein": at(B_, [(220, 780), (80, 560), (420, 500), (560, 460), (610, 560), (270, 960), (180, 680), (150, 600)]) + D([(1310, 215), (1360, 310), (1425, 560)]), "rotliegend": at(B_, [(300, 560), (340, 760), (340, 890), (300, 1050), (210, 1010), (230, 555)]),
    "braunkohle": at(B_, [(150, 140), (230, 190), (180, 210), (205, 168)]),
    "gneis": at((2892, 4954), [(660, 160), (875, 165), (690, 350), (476, 545), (462, 590), (1185, 62), (1240, 70), (335, 680), (410, 690), (335, 740)]) + D([(452, 1435)])}
EDGE = (5189.2, -0.00508); ROW_50_52 = 4547
if __name__ == "__main__":
    X, Y = [], []; names = list(SEED); rng = np.random.default_rng(0)
    for i, n in enumerate(names):
        for x, y in SEED[n]:
            a = 7 if n in ("kalk", "kieselschiefer", "braunkohle", "gneis") else 13; q = F[y - a:y + a + 1, x - a:x + a + 1].reshape(-1, 4); q = q[rng.permutation(len(q))[:120]]; X.append(q); Y += [i] * len(q)
    X = np.concatenate(X); Y = np.array(Y); rf = RandomForestClassifier(120, max_depth=11, min_samples_leaf=6, class_weight="balanced", n_jobs=8, oob_score=True, random_state=0).fit(X, Y); print("oob", round(rf.oob_score_, 3))
    t = rasterize([transform(utm_merc, shape(f["geometry"])) for f in load(BUILD / "fluren_utm.json")["features"]], .25) > 0; near = cv2.dilate(t.astype(np.uint8), np.ones((61, 61))) > 0; q = m & near
    P = np.zeros((*m.shape, len(names)), np.float32); P[q] = rf.predict_proba(F[q]); W_ = {"kalk": 2.5, "kieselschiefer": 3.5, "braunkohle": 4, "gneis": 3}; P = np.stack([cv2.GaussianBlur(P[..., i], (0, 0), W_.get(n, 9)) for i, n in enumerate(names)], 2); V = pickle.load(open(BUILD / "waters.pkl", "rb")); el = rasterize([V["rivers"]["Elster"].buffer(1000)], .25) > 0; bed = rasterize([V["rivers"]["Elster"].buffer(450)], .25) > 0; lat = px_merc(np.zeros(m.shape[0]), np.arange(m.shape[0]), .25)[1]; north = np.zeros(m.shape, bool); north[lat > ll_merc(12, 50.9295)[1]] = True
    ij = {n: i for i, n in enumerate(names)}; low = np.zeros(m.shape, bool); low[lat < ll_merc(12, 50.765)[1]] = True; west = np.zeros(m.shape, bool); west[:, :int(merc_px(*ll_merc(11.60, 50.5), .25)[0])] = True; south = np.zeros(m.shape, bool); south[lat < ll_merc(12, 50.52)[1]] = True; P[..., ij["alluvium"]][north & ~el] = 0; P[..., ij["alluvium"]][north & bed] += .5
    for n in ("rotliegend", "zechstein", "buntsandstein", "braunkohle"): P[..., ij[n]][low] = 0
    P[..., ij["alluvium"]][south] *= .3; P[..., ij["kalk"]][south] *= .55; P[..., ij["kieselschiefer"]][west] *= .8; P[..., ij["gneis"]][~south] = 0; lab = P.argmax(2).astype(np.uint8); lab[~q] = 255
    ink = im.astype(np.float32) + 1; w = (m & (im.sum(2) > 200)).astype(np.float32); blue = cv2.GaussianBlur(np.log(ink[..., 0] / ink[..., 2]) * w, (0, 0), 12) / np.maximum(cv2.GaussianBlur(w, (0, 0), 12), 1e-3)
    row, col = np.mgrid[:m.shape[0], :m.shape[1]]; edge = EDGE[0] + col * EDGE[1]; cut = np.where(row > edge, -.02, -.11); two = (lab == ij["grauwacke"]) | (lab == ij["schiefer"])
    slate = np.zeros_like(lab)
    for side in (row > edge, row <= edge): slate[side] = cv2.medianBlur(np.where(side, blue > cut, 0).astype(np.uint8), 15)[side]
    two &= row > ROW_50_52; lab[two] = np.where(slate[two] > 0, ij["schiefer"], ij["grauwacke"])
    terr = unary_union([transform(utm_merc, shape(f["geometry"])) for f in load(BUILD / "fluren_utm.json")["features"]]).buffer(1); feats = []; tot = {}
    for i, n in enumerate(names):
        cs, hi = cv2.findContours((lab == i).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); polys = []
        for j, c in enumerate(cs):
            if hi[0][j][3] >= 0 or len(c) < 12: continue
            sm = lambda c: (lambda a: np.stack([np.convolve(np.r_[a[-6:, d], a[:, d], a[:6, d]], np.ones(9) / 9, "same")[6:-6] for d in (0, 1)], 1))(c[:, 0].astype(float)); holes = []; h_ = hi[0][j][2]
            while h_ >= 0:
                if len(cs[h_]) > 14: holes.append(sm(cs[h_]))
                h_ = hi[0][h_][0]
            tm = lambda a: np.stack(px_merc(a[:, 0] + .5, a[:, 1] + .5, .25), 1); p = Polygon(tm(sm(c)), [tm(a) for a in holes]).buffer(0)
            if p.area * .405 > 15000: polys.append(p)
        u = unary_union(polys).buffer(9).simplify(9).intersection(terr); u = MultiPolygon([p for p in getattr(u, "geoms", [u]) if p.geom_type == "Polygon" and p.area * .405 > 12000]); tot[n] = round(u.area * .405 / 1e6, 1); feats.append({"type": "Feature", "properties": {"k": n, "km2": tot[n]}, "geometry": mapping(transform(lambda x, y: tuple(np.round(v, 5) for v in merc_ll(x, y)), u))})
    print(tot, "of", round(terr.area * .405 / 1e6)); dump({"type": "FeatureCollection", "features": feats}, BUILD / "geology.json"); print(round((BUILD / "geology.json").stat().st_size / 1e3), "KB")
    C = {"grauwacke": (128, 154, 138), "schiefer": (160, 150, 110), "gruenstein": (70, 130, 110), "kieselschiefer": (60, 50, 50), "kalk": (150, 80, 80), "alluvium": (220, 230, 235), "buntsandstein": (130, 180, 210), "zechstein": (110, 70, 40), "rotliegend": (70, 110, 200), "braunkohle": (60, 100, 140), "gneis": (150, 130, 220)}
    o = np.full_like(im, 255)
    for i, n in enumerate(names): o[lab == i] = C[n]
    o = (o * .7 + im * .3).astype(np.uint8); cv2.imwrite(str(BUILD / "geology_check.png"), cv2.resize(o[:, 1450:6100], None, fx=.3, fy=.3, interpolation=cv2.INTER_AREA))
