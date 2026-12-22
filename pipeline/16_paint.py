"""Paint the base map: relief of 1870 lit from the north-west, land cover of 1870 inside the principality, pale relief around it.
usage: 16_paint.py <zoom> [preview w s e n out]"""
import sys, time
from concurrent.futures import ProcessPoolExecutor
from lib import *
from scipy.ndimage import distance_transform_edt
PAPER = np.array([0xF0, 0xF2, 0xEF], np.float32) / 255; hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
WOOD, MEADOW, FIELD, BUILT = hexc("6F917C"), hexc("BFD3A6"), hexc("ECE5C6"), hexc("D9A48F"); SHADOW, LIGHT = hexc("2B3A55"), hexc("FFFDF2")
EX = {8: 7, 9: 5.2, 10: 3.8, 11: 2.9, 12: 2.2, 13: 1.7, 14: 1.35}
def prepare():
    t = np.load(BUILD / "terr_lt.npy") > 0; t = cv2.resize(t.astype(np.uint8), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA) > 0; d = distance_transform_edt(~t) * RES * 16 * .637 / 1000; r, c = np.indices(d.shape); e = np.minimum(np.minimum(r, d.shape[0] - 1 - r), np.minimum(c, d.shape[1] - 1 - c)) * RES * 16 * .637 / 1000
    s = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); np.save(BUILD / "fade.npy", (s(e / 3.2) * (1 - .82 * s((d - 2) / 13))).astype(np.float32))
    rng = np.random.default_rng(4); n = rng.random((1024, 1024)).astype(np.float32); f = lambda s: (lambda a: (a - a.mean()) / a.std())(cv2.GaussianBlur(np.tile(n, (3, 3)), (0, 0), s)[1024:2048, 1024:2048]); np.save(BUILD / "canopy.npy", (.62 * f(1.7) + .62 * f(3.6)).astype(np.float32))
    from pathlib import Path
    tm = np.zeros((H // 2, W // 2), np.uint8); rasterize([transform(utm_merc, shape(f["geometry"])).buffer(2) for f in load(BUILD / "fluren_utm.json")["features"]], .5, 255, tm); np.save(BUILD / "terr_half.npy", tm)
    D = np.load(BUILD / "dem.npy"); 
    C = np.load(BUILD / "cover_p.npy")
    for z in range(8, 13):
        k = 2.0 ** (z - 13); np.save(BUILD / f"terr_{z}.npy", cv2.resize(tm, None, fx=k, fy=k, interpolation=cv2.INTER_AREA))
        if z < 12: np.save(BUILD / f"cover_{z}.npy", np.stack([cv2.resize(c, None, fx=2.0 ** (z - 12), fy=2.0 ** (z - 12), interpolation=cv2.INTER_AREA) for c in C]))
        np.save(BUILD / f"dem_{z}.npy", cv2.resize(D, None, fx=2.0 ** (z - 13), fy=2.0 ** (z - 13), interpolation=cv2.INTER_AREA))
def crop(a, x, y, n, k, inter=cv2.INTER_CUBIC):
    """window of n px at (x, y) in output pixels, from an array k output pixels per cell"""
    p = 3; c0, r0 = int(np.floor(x / k)) - p, int(np.floor(y / k)) - p; m = int(np.ceil(n / k)) + 2 * p + 1; h, w = a.shape[:2]; rr, cc = np.clip(np.arange(r0, r0 + m), 0, h - 1), np.clip(np.arange(c0, c0 + m), 0, w - 1); s = np.asarray(a[rr[0]:rr[-1] + 1, cc[0]:cc[-1] + 1])[rr - rr[0]][:, cc - cc[0]].astype(np.float32)
    M = np.float32([[1 / k, 0, x / k - c0 - .5 + .5 / k], [0, 1 / k, y / k - r0 - .5 + .5 / k]]); return cv2.warpAffine(s, M, (n, n), flags=inter | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
def paint(z, x, y, n):
    S = 2.0 ** (z - 14); pad = 24; X, Y, N = x - pad, y - pad, n + 2 * pad
    dem = crop(np.load(BUILD / (f"dem_{z}.npy" if z < 13 else "dem.npy"), mmap_mode="r"), X, Y, N, 1 if z <= 13 else 2); P = np.load(BUILD / "cover_p.npy", mmap_mode="r"); kc = 4 * S
    if kc < 1: P, kc = np.load(BUILD / f"cover_{z}.npy", mmap_mode="r"), 1
    p = np.stack([crop(P[i], X, Y, N, kc) for i in range(4)])
    p = np.clip(p / 255, 1e-4, 1) ** (7 if z >= 12 else 4 if z >= 10 else 2.5); p /= p.sum(0); T = crop(np.load(BUILD / ("terr_half.npy" if z > 12 else f"terr_{z}.npy"), mmap_mode="r"), X, Y, N, 2 * S if z > 12 else 1, cv2.INTER_LINEAR) / 255
    T = np.clip(T, 0, 1); fade = np.clip(crop(np.load(BUILD / "fade.npy", mmap_mode="r"), X, Y, N, 16 * S, cv2.INTER_LINEAR), 0, 1); res = RES / S * .637; wood = p[0] * T
    if z >= 11: cn = np.load(BUILD / "canopy.npy"); r, c = (np.arange(N) + int(Y)) % 1024, (np.arange(N) + int(X)) % 1024; dem = dem + wood * (13 + {14: 2.1, 13: 3.6, 12: 5, 11: 6}[z] * cn[r][:, c])
    if z < 14: dem = cv2.GaussianBlur(dem, (0, 0), .7)
    ex = EX[z]; gy, gx = np.gradient(dem, res); gx, gy = gx * ex, gy * ex; nn = np.sqrt(1 + gx * gx + gy * gy); s = 0
    for az, w_ in ((315, .62), (270, .2), (0, .18)): a = np.radians(az); s = s + w_ * (np.sin(np.radians(42)) - (gx * np.sin(a) - gy * np.cos(a)) * np.cos(np.radians(42))) / nn
    s = s / np.sin(np.radians(42)) - 1; sg = {14: 18, 13: 14, 12: 11, 11: 9}.get(z, 7); ao = np.clip((dem - cv2.GaussianBlur(dem, (0, 0), sg)) * ex / (res * sg) * 1.6, -.5, .35); s = s + .32 * ao
    dark, light = np.clip(-s, 0, 1)[..., None], np.clip(s, 0, 1)[..., None]
    alb = np.tensordot(p.transpose(1, 2, 0), np.stack([WOOD, MEADOW, FIELD, BUILT]), 1); inn = alb * (1 - .78 * dark) + SHADOW * alb * .55 * dark; inn = inn + (LIGHT - inn) * np.clip(light * 1.25, 0, .72)
    out = PAPER * (1 - .72 * dark * fade[..., None]) + np.array([.55, .62, .72], np.float32) * .72 * dark * fade[..., None]; out = out + (1 - out) * np.clip(light * .9, 0, .8) * fade[..., None]
    im = out * (1 - T[..., None]) + inn * T[..., None]; return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[pad:-pad, pad:-pad, ::-1]
def job(a):
    z, tx, ty, q = a; ox, oy = X0 * 256 * 2 ** (z - 14), Y0 * 256 * 2 ** (z - 14); k = 2 if z > 9 else 1; im = paint(z, tx * 512 - ox, ty * 512 - oy, 512 * k); n = 0
    for i in range(k):
        for j in range(k):
            f = SITE / f"tiles/base/{z}/{tx + i}/{ty + j}.webp"; f.parent.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(f), im[j * 512:(j + 1) * 512, i * 512:(i + 1) * 512], [cv2.IMWRITE_WEBP_QUALITY, q]); n += f.stat().st_size
    return n
if __name__ == "__main__":
    t0 = time.time()
    if sys.argv[1] == "prepare": prepare(); print(round(time.time() - t0), "s"); sys.exit()
    z = int(sys.argv[1]); S = 2.0 ** (z - 14)
    if len(sys.argv) > 3:
        lo, la = float(sys.argv[3]), float(sys.argv[4]); n = int(sys.argv[5]); x, y = merc_px(*ll_merc(lo, la)); cv2.imwrite(sys.argv[6], paint(z, float(x) * S - n / 2, float(y) * S - n / 2, n)); print(round(time.time() - t0, 1), "s"); sys.exit()
    w, s, e, n_ = [float(v) for v in sys.argv[2].split(",")]; a, b = tile_xy(w, n_, z), tile_xy(e, s, z); k = 2 if z > 9 else 1; J = [(z, x, y, 90) for x in range(int(a[0]) // k * k, int(b[0]) + 1, k) for y in range(int(a[1]) // k * k, int(b[1]) + 1, k)]
    with ProcessPoolExecutor(3) as ex: tot = sum(ex.map(job, J, chunksize=2))
    print("z", z, len(J) * k * k, "tiles", round(tot / 1e6, 1), "MB", round(time.time() - t0), "s")
