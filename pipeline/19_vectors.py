"""Vector layers of 1870: land, districts, parishes, waters, roads, railways, buildings, woods."""
import pickle
from lib import *
from shapely.geometry import LineString, Polygon, MultiPolygon, MultiLineString, Point, box
from shapely.ops import linemerge as lm_, substring
from shapely.geometry.polygon import orient
from shapely.prepared import prep
def linemerge(g): return g if g.geom_type == "LineString" else lm_(g)
OUT = SITE / "data"; FL = load(BUILD / "fluren_utm.json")["features"]
def ll(g, n=5): return transform(lambda x, y: tuple(np.round(v, n) for v in merc_ll(x, y)), g)
def turn(g): return orient(g) if g.geom_type == "Polygon" else MultiPolygon([orient(p) for p in g.geoms]) if g.geom_type == "MultiPolygon" else g
def feat(g, **p): return {"type": "Feature", "properties": p, "geometry": mapping(turn(ll(g)))}
def save(name, F): dump({"type": "FeatureCollection", "features": F}, OUT / f"{name}.json"); print(name, len(F), round((OUT / f"{name}.json").stat().st_size / 1e3), "KB")
polys = [(f["properties"], transform(utm_merc, shape(f["geometry"]))) for f in FL]
def clean(g, r=22): g = g.buffer(r, join_style=2).buffer(-r, join_style=2); return MultiPolygon([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 60000]) for p in getattr(g, "geoms", [g]) if p.area > 60000])
lt = {t: clean(unary_union([g for p, g in polys if p["lt"] == t])) for t in ("Gera", "Schleiz", "Lobenstein-Ebersdorf")}; land = clean(unary_union(list(lt.values())))
if __name__ == "__main__":
    save("land", [feat(land.simplify(6), k="land")] + [feat(g.simplify(6), k="lt", name=t) for t, g in lt.items()] + [feat(unary_union([lt[a].buffer(25).intersection(lt[b].boundary) for a, b in (("Schleiz", "Lobenstein-Ebersdorf"),)]).simplify(6), k="inner")])
    save("parishes", [feat(g.simplify(7), id=(p["ids"] or [""])[0], ids=p["ids"], name=p["name"], lt=p["lt"], ha=p["ha"], morgen=p["morgen"]) for p, g in polys])
    V = pickle.load(open(BUILD / "waters.pkl", "rb")); near = land.buffer(9000); pn = prep(near); F = []
    for n, l in V["rivers"].items():
        l = l.intersection(near.buffer(9000)); F.append(feat(l.simplify(4), name={"Elster": "Weiße Elster"}.get(n, n), w=3 if n in ("Saale", "Elster") else 2))
    by = {}
    for n, k, l, s in V["streams"]:
        if n == "Wisenta" or not pn.intersects(l): continue
        by.setdefault(n, []).append(l)
    for n, L in by.items():
        if n: g = linemerge(unary_union(L)); F.append(feat(g.simplify(6), name=n, w=2 if g.length * .637 > 14000 else 1))
        else: F += [feat(g.simplify(7), w=0) for g in (lambda g: getattr(g, "geoms", [g]))(linemerge(unary_union(L)))]
    save("waters", F); save("ponds", [feat(g.simplify(3), name=n or "", ha=round(A / 1e4, 2)) for A, n, g in V["ponds"] if pn.intersects(g)])
    osm = pickle.load(open(BUILD / "osm.pkl", "rb")); L = (np.load(BUILD / "lines0.npy").astype(np.uint16) + np.load(BUILD / "lines1.npy")) // 2; src = np.load(BUILD / "sheets_src.npy")[::4, ::4] > 0; main = cv2.dilate(L[0].astype(np.uint8), np.ones((3, 3))); anyr = cv2.dilate(np.maximum(L[0], L[1]).astype(np.uint8), np.ones((3, 3))); rl = cv2.dilate(L[2].astype(np.uint8), np.ones((5, 5)))
    def score(l, A):
        q = [l.interpolate(v) for v in np.arange(0, l.length + 1, 18)]; x, y = merc_px(np.array([p.x for p in q]), np.array([p.y for p in q]), .25); x, y = x.astype(int), y.astype(int); ok = (x >= 0) & (y >= 0) & (x < W // 4) & (y < H // 4); ok[ok] &= src[y[ok], x[ok]]; v = np.full(len(x), np.nan); v[ok] = A[y[ok], x[ok]]; return v, q
    def drawn(ways, A, th, gap=9):
        """parts of today's roads that the old sheet draws; breaks shorter than gap samples are bridged"""
        from scipy.ndimage import binary_closing, binary_opening, uniform_filter1d
        out = []
        for g in ways:
            v, q = score(g, A); f = np.nan_to_num(v, nan=0); f = uniform_filter1d(f, 7) > th
            if len(f) > 8: f = binary_opening(np.pad(binary_closing(np.pad(f, gap, mode="edge"), iterations=gap // 2)[gap:-gap], 4, mode="edge"), iterations=3)[4:-4]
            i = 0
            while i < len(f):
                if f[i]:
                    j = i
                    while j + 1 < len(f) and f[j + 1]: j += 1
                    if j > i: out.append(substring(g, i * 18, min(j * 18, g.length) if j < len(f) - 1 else g.length))
                    i = j
                i += 1
        return [l for l in out if l.length > 40]
    def ways(kinds, extra=lambda k, t: False): W_ = [LineString(np.stack(ll_merc(*np.array(c).T), 1)) for n, k, ref, tt, c in osm["road"] if (k in kinds or extra(k, tt)) and len(c) > 1 and not (k in ("residential", "living_street", "unclassified") and 12.045 < c[len(c) // 2][0] < 12.112 and 50.852 < c[len(c) // 2][1] < 50.902)]; W_ = [w for w in W_ if pn.intersects(w)]; g = linemerge(unary_union(W_)); return list(getattr(g, "geoms", [g]))
    ch = drawn(ways(("trunk", "primary", "secondary", "tertiary")), main, 45, 25); cu = unary_union(ch).buffer(14)
    inl = land.buffer(900); pi = prep(inl); mi = [w for w in ways(("unclassified", "residential", "living_street", "tertiary", "secondary", "primary"), lambda k, t: k == "track" and t in ("grade1", "grade2", "grade3")) if pi.intersects(w)]; mi = [l.difference(cu) for l in drawn(mi, anyr, 45, 15)]; mi = [x for l in mi for x in getattr(l, "geoms", [l]) if x.length > 160 and x.geom_type == "LineString"]
    ch = [l for l in getattr(linemerge(unary_union(ch)), "geoms", ch) if l.length > 500]; print("chaussee km", round(sum(l.length for l in ch) * .637 / 1000), "by-roads km", round(sum(l.length for l in mi) * .637 / 1000))
    save("roads", [feat(MultiLineString([l.simplify(5) for l in ch]), k="main"), feat(MultiLineString([l.simplify(7) for l in mi]), k="minor")])
    C = np.load(BUILD / "cover_p.npy"); T = cv2.resize(np.load(BUILD / "terr_half.npy"), (W // 4, H // 4), interpolation=cv2.INTER_AREA) > 127
    def vec(i, mn, eps):
        m = ((C.argmax(0) == i) & (cv2.dilate(T.astype(np.uint8), np.ones((3, 3))) > 0)).astype(np.uint8); cs, hi = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); ps = []
        sm = lambda c: (lambda a: np.stack([np.convolve(np.r_[a[-4:, d], a[:, d], a[:4, d]], np.ones(5) / 5, "same")[4:-4] for d in (0, 1)], 1))(c[:, 0].astype(float)); tm = lambda a: np.stack(px_merc(a[:, 0] + .5, a[:, 1] + .5, .25), 1)
        for j, c in enumerate(cs):
            if hi[0][j][3] >= 0 or len(c) < 8: continue
            hs = []; h_ = hi[0][j][2]
            while h_ >= 0:
                if len(cs[h_]) > 12: hs.append(tm(sm(cs[h_])))
                h_ = hi[0][h_][0]
            p = Polygon(tm(sm(c)), hs).buffer(0)
            if p.area * .405 > mn: ps.append(p)
        return unary_union([p.simplify(eps) for p in ps]).buffer(0).intersection(land)
    wood = vec(0, 8000, 9); mead = vec(1, 9000, 10); save("woods", [feat(p) for p in getattr(wood, "geoms", [wood]) if p.geom_type == "Polygon"]); save("meadows", [feat(p) for p in getattr(mead, "geoms", [mead]) if p.geom_type == "Polygon"])
    R_ = [(n, k, LineString(np.stack(ll_merc(*np.array(c).T), 1))) for n, k, c in osm["rail"] if k in ("rail", "disused", "abandoned") and len(c) > 1]; pickle.dump([(n, k, l, float(np.nanmean(score(l, rl)[0])) if np.isfinite(score(l, rl)[0]).any() else -1) for n, k, l in R_], open(BUILD / "rail.pkl", "wb"))
