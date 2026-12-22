"""Waters of 1870: keep present-day streams and ponds only where the old sheets draw them; trace Saale and Elster anew on the sheets,
because reservoirs and river works have moved them."""
import pickle
from lib import *
from shapely import wkb
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import linemerge
from skimage.graph import route_through_array
from scipy.ndimage import gaussian_filter1d
osm = pickle.load(open(BUILD / "osm.pkl", "rb")); img = cv2.imread(str(BUILD / "sheets_gray.png"), 0); src = np.load(BUILD / "sheets_src.npy")[::4, ::4]
S = ((np.load(BUILD / "lines0.npy").astype(np.uint16) + np.load(BUILD / "lines1.npy")) // 2).astype(np.uint8)[3]
SEEN = {3,7,8,12,26,27,30,31,32,38,39,40,44,46,47,48,49,51,52,53,54,55,57,58,62,66,67,69,72,75,76,78,79,80,81,85,87,90,91,93,96,97,98,100,101,103,104,105,106,107,108,109,110,112,113}
GONE = {118,129,132,134,136,140,143,145,151,153,154,155,157,158,159,162,165,170,171,178,180,183,184,186,187,188,189,190,192,193,197,198,199,201,202,206,207,209,213,214,215,219,223,225,227,230,232,236,237,242,243,249,253,254,256,257,258,266,269,275,279,280,283,284,288,289,290,292,293,295,297,298,300,303,305,306,312,313,314,320,324,325,329,330,332,333,334,337,339,341,342,346,347,348,349,350,352,355,356,357}
OLD = {"Fürstenteich", "Neuer Teich", "Mittelteich", "Moosteich", "Alter Teich", "Gocheteich", "Oberländer Teich", "Großer Moxaer Teich", "Weiderteich", "Frießnitzer See", "Kölzenteich", "Roter Hielteich 1"}
P = []
for p in osm["pond"]:
    a = np.array(p[2])
    if len(a) < 4 or p[1] in ("river", "basin", "wastewater"): continue
    g = Polygon(np.stack(ll_merc(a[:, 0], a[:, 1]), 1)).buffer(0); A = g.area * .405
    if A > 900 and not g.is_empty: P.append((A, p[0], g))
cand = pickle.load(open(BUILD / "pondcand.pkl", "rb")); key = {g: i for i, (*_, g) in enumerate(cand)}
def seen(A, n, g):
    i = key.get(g.wkb)
    if i is not None: return i in SEEN if i < 117 else i not in GONE
    return n in OLD and A > 40000
keep = [t for t in P if seen(*t)]
L = [(n, k, Polygon(np.stack(ll_merc(*np.array(c).T), 1)).buffer(0)) for n, k, c in pickle.load(open(BUILD / "lakes.pkl", "rb"))]
keep += [(g.area * .405, n, g) for n, k, g in L if (k in ("pond", "lake") or n == "Hainspitzer See") and g.area * .405 > 5000]
print("ponds judged on the sheets", len(cand), "kept", len(keep), "ha", round(sum(t[0] for t in keep) / 1e4))
def ll(g): return transform(merc_ll, g)
blur = cv2.GaussianBlur(S.astype(np.float32), (0, 0), 2.2) / 255
riv = lambda n: [LineString(np.stack(ll_merc(*np.array(c).T), 1)) for m, k, t, c in osm["water"] if m == n and k == "river"]
big = unary_union([g for A, n, g in P if A > 90000 and not seen(A, n, g)] + [g for n, k, g in L if k == "reservoir"])
covered = lambda p: (lambda x, y: 4 <= x < W // 4 - 4 and 4 <= y < H // 4 - 4 and src[int(y), int(x)] > 0)(*merc_px(p.x, p.y, .25))
def trace(line, width, step, power=1.5):
    """least-cost path along the drawn river between way points of today's line, inside a corridor (geometry in Web Mercator)"""
    d = np.arange(0, line.length, step); pts = [line.interpolate(v) for v in d] + [line.interpolate(line.length)]; pts = [p for i, p in enumerate(pts) if i in (0, len(pts) - 1) or not big.buffer(60).contains(p)]
    m = rasterize([unary_union([line.buffer(width), big.buffer(40).intersection(line.buffer(1500))])], .25) > 0; ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    b = blur[y0:y1, x0:x1]; c = 1 / (.02 + b) ** power; c[~m[y0:y1, x0:x1]] = -1; ix = np.argwhere(c > 0); q = []
    for i, p in enumerate(pts):
        x, y = merc_px(p.x, p.y, .25); r = ((ix - (y - y0, x - x0)) ** 2).sum(1); near = ix[r <= max(r.min(), (6 if 0 < i < len(pts) - 1 else 2) ** 2)]; q.append(tuple(near[np.argmax(b[near[:, 0], near[:, 1]])]))
    r = []
    for u, v in zip(q, q[1:]): r += route_through_array(c, u, v, fully_connected=True, geometric=True)[0][1 if r else 0:]
    r = np.array(r, float); r = np.stack([gaussian_filter1d(r[:, i], 2.5, mode="nearest") for i in (0, 1)], 1); return LineString(np.stack(px_merc(r[:, 1] + x0 + .5, r[:, 0] + y0 + .5, .25), 1)).simplify(4)
def longest(n, k=1): L = linemerge(unary_union(riv(n))); return sorted(getattr(L, "geoms", [L]), key=lambda q: -q.length)[:k]
def on_sheets(L, step=60):
    """longest stretch of a line that lies on the sheets, as (before, on, after)"""
    f = [covered(L.interpolate(v)) for v in np.arange(0, L.length, step)]; i = f.index(True); j = len(f) - 1 - f[::-1].index(True); return i * step, min(j * step, L.length)
# the loops between Milbitz and Pohlitz, read by hand off the sheet of 1873 (pixels of a crop 12.00–12.07 E, 50.90–50.97 N)
KOESTRITZ = [(12 + x / 1305 * .07, 50.97 - y / 2071 * .07) for x, y in [(1062,2010),(1050,1930),(1030,1890),(985,1850),(925,1820),(880,1790),(840,1770),(800,1745),(792,1700),(775,1665),(740,1640),(700,1620),(660,1570),(600,1500),(575,1470),(570,1440),(540,1405),(495,1355),(478,1300),(480,1250),(500,1225),(545,1215),(550,1200),(515,1188),(460,1187),(400,1188),(350,1200),(318,1215),(300,1190),(318,1160),(328,1130),(315,1090),(280,1068),(240,1060),(228,1040),(240,1010),(275,965),(296,915),(280,875),(250,858),(215,870),(180,882),(152,860),(148,830),(168,800),(165,765),(135,770),(115,740),(125,700),(135,660),(115,630),(70,605),(30,605),(2,597)]]
# the Elster at Gera before its regulation, read by hand off the sheet of 1867 (crop 12.04–12.11 E, 50.855–50.90 N)
GERA = [(12.04 + x / 1630 * .07, 50.90 - y / 1660 * .045) for x, y in [(892,1655),(890,1600),(870,1560),(872,1500),(905,1460),(960,1440),(968,1400),(935,1350),(905,1300),(935,1250),(915,1225),(860,1210),(820,1170),(775,1080),(760,1040),(700,950),(680,880),(660,820),(600,790),(560,750),(558,680),(585,640),(592,560),(608,470),(600,400),(582,370),(583,290),(560,200),(520,150),(480,110),(440,60),(425,8)]]
def interp(p):
    from scipy.interpolate import CubicSpline
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; return CubicSpline(d, p)(np.arange(0, d[-1], 25))
if __name__ == "__main__":
    from shapely.ops import substring
    rivers = {}
    up, mid = sorted(longest("Saale", 2), key=lambda q: -q.coords[0][0]); saale = LineString([*up.coords, *mid.coords[1:]]); lemn = Point(ll_merc(11.655, 50.605)); cut = saale.project(lemn)
    rivers["Saale"] = LineString([*trace(substring(saale, 0, cut), 70, 2500).coords, *substring(saale, cut, saale.length).coords])
    el = sorted(longest("Weiße Elster", 2), key=lambda q: -q.coords[0][1] * -1); elster = LineString([*el[0].coords, *el[1].coords[1:]]) if Point(el[0].coords[-1]).distance(Point(el[1].coords[0])) < Point(el[1].coords[-1]).distance(Point(el[0].coords[0])) else LineString([*el[1].coords, *el[0].coords[1:]])
    a, b = on_sheets(elster); rivers["Elster"] = LineString([*substring(elster, 0, a).coords, *trace(substring(elster, a, b), 420, 4200).coords, *substring(elster, b, elster.length).coords])
    for pts in (KOESTRITZ, GERA):
        el = rivers["Elster"]; i, j = sorted((el.project(Point(ll_merc(*pts[0]))), el.project(Point(ll_merc(*pts[-1]))))); f = interp(np.stack(ll_merc(*np.array(pts).T), 1))
        rivers["Elster"] = LineString([*substring(el, 0, i).coords, *f, *substring(el, j, el.length).coords]).simplify(3)
    wi = longest("Wisenta")[0]; rivers["Wisenta"] = trace(wi, 60, 2000); rivers["Weida"] = longest("Weida")[0]
    streams = []
    for n, k, t, c in osm["water"]:
        if k in ("canal", "ditch") or t or n in ("Saale", "Weiße Elster", "Weida"): continue
        L = LineString(np.stack(ll_merc(*np.array(c).T), 1)); q = [L.interpolate(v) for v in np.arange(0, L.length + 1, 15)]; o = [covered(p) for p in q]; v = []
        for p, f in zip(q, o):
            if f: x, y = merc_px(p.x, p.y, .25); x, y = int(x), int(y); v.append(S[y - 2:y + 3, x - 2:x + 3].max())
        s = float(np.mean(v)) if len(v) > len(q) / 2 else -1
        if s < 0 or n or s >= 5 or L.length > 900: streams.append((n, k, L, s))
    main = unary_union(list(rivers.values())); near = big.buffer(70)
    for i, (n, k, L, sc_) in enumerate(streams):
        for e in (0, -1):
            p = Point(L.coords[e]); q = main.interpolate(main.project(p))
            if near.contains(p) and 5 < p.distance(q) < 1100 and L.distance(main) > 5: L = LineString([*L.coords, q.coords[0]] if e else [q.coords[0], *L.coords]); streams[i] = (n, k, L, sc_)
    print({k: round(v.length * .637 / 1000, 1) for k, v in rivers.items()}, "streams", len(streams), round(sum(l.length for *_, l, _ in streams) * .637 / 1000), "km")
    pickle.dump(dict(rivers=rivers, streams=streams, ponds=keep, modern=big), open(BUILD / "waters.pkl", "wb"))
