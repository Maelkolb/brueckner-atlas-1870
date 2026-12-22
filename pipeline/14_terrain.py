"""Relief of 1870: drain the reservoirs along the traced rivers, take out motorways, trunk roads, pits and tips."""
import pickle, time
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import label, find_objects, binary_dilation, binary_closing
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import cg, spsolve
from lib import *
from shapely.geometry import LineString, Polygon, Point
HEAPS = [(12.1655, 50.8478, 1150), (12.2243, 50.8866, 480)]  # uranium mining tips near Ronneburg
t0 = time.time(); K = .5; h, w = H // 2, W // 2; D = np.zeros((h, w), np.float32); x0, y0, x1, y1 = X0 // 4, Y0 // 4, X1 // 4, Y1 // 4
def rd(t):
    f = RAW / f"dem_z13/{t[0]}_{t[1]}.webp"; a = cv2.imread(str(f)).astype(np.float32); D[(t[1] - y0) * 512:(t[1] - y0 + 1) * 512, (t[0] - x0) * 512:(t[0] - x0 + 1) * 512] = a[..., 2] * 256 + a[..., 1] + a[..., 0] / 256 - 32768
with ThreadPoolExecutor(12) as ex: list(ex.map(rd, [(x, y) for x in range(x0, x1) for y in range(y0, y1)]))
print("read", D.min(), D.max(), round(time.time() - t0)); V = pickle.load(open(BUILD / "waters.pkl", "rb")); M = pickle.load(open(BUILD / "modern.pkl", "rb")); fix = np.zeros((h, w), np.uint8); river = np.zeros((h, w), bool); rh = np.zeros((h, w), np.float32)
G = lambda c: np.stack(ll_merc(*np.array(c).T), 1)
rasterize([LineString(G(c)).buffer(75 if k == "motorway" else 45, cap_style=2) for k, n, c in M["road"]], K, 1, fix)
rasterize([Polygon(G(c)).buffer(35) for k, n, c in M["pit"] if len(c) > 3], K, 1, fix)
rasterize([Point(ll_merc(lo, la)).buffer(m * 1.57) for lo, la, m in HEAPS], K, 1, fix)
lakes = [g for g in getattr(V["modern"], "geoms", [V["modern"]])]; rasterize([g.buffer(28) for g in lakes], K, 1, fix)
def at(x, y):
    c, r = merc_px(x, y, K); r, c = np.asarray(r).astype(int), np.asarray(c).astype(int); ok = (r > 3) & (c > 3) & (r < h - 3) & (c < w - 3); v = np.full(len(r), np.nan)
    for i in np.flatnonzero(ok): v[i] = np.percentile(D[r[i] - 3:r[i] + 4, c[i] - 3:c[i] + 4], 10)
    return r, c, v
lines = [(n, l) for n, l in V["rivers"].items()] + [(n, l) for n, k, l, s in V["streams"]]; prep_ = V["modern"].buffer(40); done = []
for n, L in lines:
    if not L.intersects(prep_): continue
    d = np.arange(0, L.length, 6); xy = np.array([L.interpolate(v).coords[0] for v in d]); r, c, v = at(*xy.T); ok = ~np.isnan(v)
    if ok.sum() < 5: continue
    inside = np.array([prep_.contains(Point(p)) for p in xy]); inside = binary_dilation(inside, iterations=32 if n in V["rivers"] else 14) & ok; inside = (binary_closing(np.pad(inside, 200), iterations=170)[200:-200] | inside) & ok if n in V["rivers"] else inside; lb, k = label(inside)
    for i in range(1, k + 1):
        q = np.flatnonzero(lb == i); a, b = max(q[0] - 3, 0), min(q[-1] + 3, len(v) - 1); z = np.linspace(v[a] if ok[a] else v[q[0]], min(v[b] if ok[b] else v[q[-1]], v[a] if ok[a] else 1e9), len(q)); 
        if q[-1] >= len(v) - 4 and n not in V["rivers"]: continue
        for rr, cc, zz in zip(r[q], c[q], z): river[rr - 1:rr + 2, cc - 1:cc + 2] = True; rh[rr - 1:rr + 2, cc - 1:cc + 2] = zz; fix[rr - 6:rr + 7, cc - 6:cc + 7] = 1
        if n in V["rivers"]: done.append((n, round(float(z[0])), round(float(z[-1])), len(q) * 4))
print("drained", done); lb, n = label(fix, np.ones((3, 3))); print("patches", n, round(fix.sum() * 14.9 / 1e6, 1), "km2", round(time.time() - t0))
def solve(i, s):
    s = tuple(slice(max(a.start - 1, 0), a.stop + 1) for a in s); m = lb[s] == i; e = D[s].copy(); rv = river[s] & m; e[rv] = rh[s][rv]; u = m & ~rv; k = int(u.sum())
    if k == 0: return s, m, e
    id_ = np.full(m.shape, -1); id_[u] = np.arange(k); r, c = np.nonzero(u); R, C, B, dg = [], [], np.zeros(k), np.zeros(k)
    for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        a, b = r + dr, c + dc; ok = (a >= 0) & (b >= 0) & (a < m.shape[0]) & (b < m.shape[1]); dg += ok; j = np.where(ok, id_[np.clip(a, 0, m.shape[0] - 1), np.clip(b, 0, m.shape[1] - 1)], -1); f = ok & (j >= 0); R.append(np.arange(k)[f]); C.append(j[f]); g = ok & (j < 0); B[g] += e[np.clip(a, 0, m.shape[0] - 1), np.clip(b, 0, m.shape[1] - 1)][g]
    R, C = np.concatenate(R), np.concatenate(C); A = coo_matrix((np.r_[-np.ones(len(R)), dg], (np.r_[R, np.arange(k)], np.r_[C, np.arange(k)])), (k, k)).tocsr(); e[u] = spsolve(A, B) if k < 60000 else cg(A, B, x0=np.full(k, float(np.mean(e[m]))), rtol=1e-5, maxiter=4000)[0]; return s, m, e
for i, s in enumerate(find_objects(lb), 1): s, m, e = solve(i, s); D[s][m] = e[m]
print("filled", round(time.time() - t0)); np.save(BUILD / "dem.npy", D.astype(np.float32)); print(round(time.time() - t0), "s")
