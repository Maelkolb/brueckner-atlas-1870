"""Land cover of 1870 from the two readings of the sheets, with class thresholds set so that each Landestheil carries Brückner's Morgen."""
import pickle
from lib import *
from scipy.ndimage import distance_transform_edt, gaussian_filter
from shapely.geometry import Polygon, Point
FL = load(BUILD / "fluren_utm.json")["features"]; h, w = H // 4, W // 4
P = (np.load(BUILD / "cover0.npy").astype(np.float32) + np.load(BUILD / "cover1.npy")) / 510; src = np.load(BUILD / "sheets_src.npy")[::4, ::4]; wc = np.load(BUILD / "worldcover.npy")[::2, ::2]
# narrow seams take the neighbouring reading; the corner south of 50.4° N is on none of the sheets and falls back on satellite land cover
gap = cv2.dilate((src == 0).astype(np.uint8), np.ones((9, 9))) > 0; d, (iy, ix) = distance_transform_edt(gap, return_indices=True); near = gap & (d < 18); P[:, near] = P[:, iy[near], ix[near]]
far = gap & ~near
for k, c in enumerate(([10, 20], [30], [40], [50], [80])): P[k][far] = np.isin(wc, c)[far] * .8 + .05
P[4] = 0; P[1] += .02; P[2] += .02
g67 = lambda q: Polygon([ll_merc(12.04 + x / 1630 * .07, 50.90 - y / 1660 * .045) for x, y in q])
GERA = [g67(q) for q in ([(760,915),(840,935),(830,890),(795,840),(790,800),(835,780),(860,745),(890,735),(1000,705),(1015,700),(1035,710),(1030,755),(1140,735),(1150,765),(1085,800),(1075,830),(1090,900),(1085,940),(1070,1010),(1125,1060),(1120,1100),(1095,1110),(1095,1180),(1080,1245),(1020,1240),(1015,1190),(1045,1175),(1030,1100),(1010,1060),(985,1100),(945,1085),(920,1050),(870,1035),(805,1055),(780,1000)],
    [(855,590),(885,590),(885,635),(855,635)], [(525,535),(570,535),(575,640),(545,700),(505,700),(465,675),(465,650),(525,640)], [(615,420),(645,420),(650,470),(690,475),(695,540),(660,590),(605,590),(620,540),(620,480)], [(570,625),(620,625),(690,650),(700,610),(775,600),(790,640),(745,650),(775,705),(750,715),(720,670),(690,690),(605,685),(590,650)],
    [(585,1010),(635,1030),(640,1070),(675,1100),(655,1155),(605,1160),(585,1100)], [(780,1275),(865,1270),(870,1350),(850,1355),(780,1345)], [(1085,1560),(1170,1560),(1175,1605),(1090,1610)], [(1190,1530),(1240,1495),(1380,1550),(1340,1555),(1240,1520),(1200,1550)], [(1050,235),(1090,180),(1120,200),(1165,260),(1150,300),(1050,285)])]
V = pickle.load(open(BUILD / "waters.pkl", "rb")); riv = rasterize([l.buffer(400) for l in V["rivers"].values()], .25) > 0; tight = rasterize([l.buffer(75) for l in V["rivers"].values()], .25) > 0
box = rasterize([g67([(0, 0), (1500, 0), (1500, 1660), (0, 1660)])], .25) > 0; town = rasterize(GERA, .25) > 0
P[3][box] = 0; low = box & (P[:3].sum(0) < .25); P[1][low & riv] += .5; P[2][low & ~riv] += .5; P[3][town] = 3
# only settlements count as built: cliffs and river hatching elsewhere were misread
pl = load(BUILD / "place_ll.json"); osm = pickle.load(open(BUILD / "osm.pkl", "rb")); pts = [ll_merc(v[0], v[1]) for v in pl.values()] + [ll_merc(lo, la) for n, k, lo, la in osm["name"] if k in ("village", "hamlet", "town", "city", "suburb", "isolated_dwelling", "farm", "quarter", "neighbourhood")]
nearp = rasterize([Point(p).buffer(750) for p in pts], .25) > 0; bad = (~nearp | (tight & ~town)); P[3][bad] = 0; P[0][bad & (P[:3].sum(0) < .3) & ~tight] += .3; P[1][tight & ~town] += .6
P = np.stack([gaussian_filter(p, 1.1) for p in P]); P /= P.sum(0) + 1e-6; LP = np.log(P[:4] + 1e-4)
want = {"Gera": (21298, 7816 + 2437 + 2356, 50078), "Schleiz": (54181, 25226 + 4169 + 1138, 40841), "Lobenstein-Ebersdorf": (58156, 20770 + 3815 + 668, 29227)}  # forest; meadow, pasture and gardens; field (Morgen)
bias = np.zeros((3, 3)); masks = [rasterize([transform(utm_merc, shape(f["geometry"])) for f in FL if f["properties"]["lt"] == t], .25) > 0 for t in want]; before = []
for i, (t, m) in enumerate(zip(want, masks)):
    q = LP[:, m][:, ::3]; tot = np.array(want[t], float); before.append(np.bincount(q.argmax(0), minlength=4) / q.shape[1])
    for it in range(400):
        k = (q[:3] + bias[i][:, None]); k = np.vstack([k, q[3]]).argmax(0); n = np.bincount(k, minlength=4)[:3].astype(float); share = n / n.sum(); err = tot / tot.sum() - share; bias[i] += np.clip(err * 3, -.05, .05)
    print(t, "read", before[-1].round(3), "bias", bias[i].round(2), "now", share.round(3), "Brückner", (tot / tot.sum()).round(3))
lab = np.zeros((3, h, w), np.float32)
for i, m in enumerate(masks): lab[i] = gaussian_filter(m.astype(np.float32), 60)
lab /= lab.sum(0) + 1e-9; lab[:, lab.sum(0) < .5] = 1 / 3
for c in range(3): LP[c] += np.tensordot(bias[:, c], lab, 1)
E = np.exp(LP); E /= E.sum(0); np.save(BUILD / "cover_p.npy", (E * 255).astype(np.uint8)); np.save(BUILD / "terr_lt.npy", sum(m.astype(np.uint8) * (i + 1) for i, m in enumerate(masks)).clip(0, 3).astype(np.uint8)); print("ok")
