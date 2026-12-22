"""Elevation tiles of the 1870 terrain: `dem` for the 3D view, `alt` (inside the principality only) for height tints."""
from concurrent.futures import ThreadPoolExecutor
from lib import *
D = np.load(BUILD / "dem.npy", mmap_mode="r"); T = np.load(BUILD / "terr_half.npy", mmap_mode="r"); h, w = D.shape
def enc(a, step):
    v = np.round((a + 32768) / step) * step; r = np.floor(v / 256); g = np.floor(v - r * 256); b = np.floor((v - np.floor(v)) * 256); return np.dstack([b, g, r]).astype(np.uint8)
def write(dst, z, x, y, a, step):
    p = SITE / f"tiles/{dst}/{z}/{x}"; p.mkdir(parents=True, exist_ok=True); cv2.imwrite(str(p / f"{y}.webp"), enc(a, step), [cv2.IMWRITE_WEBP_QUALITY, 101]); return (p / f"{y}.webp").stat().st_size
total = {"dem": [0, 0], "alt": [0, 0]}
for z in range(12, 7, -1):
    f = 2 ** (13 - z); A = cv2.resize(np.asarray(D), (w // f, h // f), interpolation=cv2.INTER_AREA); M = cv2.resize(np.asarray(T), (w // f, h // f), interpolation=cv2.INTER_AREA); m = cv2.dilate((M > 100).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    ox, oy = X0 / 2 ** (15 - z), Y0 / 2 ** (15 - z); fx, fy = int(np.floor(ox)), int(np.floor(oy)); px, py = int(round((ox - fx) * 512)), int(round((oy - fy) * 512)); jobs = []
    nx, ny = -(-(A.shape[1] + px) // 512), -(-(A.shape[0] + py) // 512); full = np.full((ny * 512, nx * 512), np.nan, np.float32); full[py:py + A.shape[0], px:px + A.shape[1]] = A; mk = np.zeros(full.shape, bool); mk[py:py + A.shape[0], px:px + A.shape[1]] = m; full[np.isnan(full)] = 400
    for j in range(ny):
        for i in range(nx):
            s = np.s_[j * 512:(j + 1) * 512, i * 512:(i + 1) * 512]
            if z <= 11: jobs.append(("dem", z, fx + i, fy + j, full[s], .5))
            if mk[s].any(): jobs.append(("alt", z, fx + i, fy + j, np.where(mk[s], cv2.GaussianBlur(full[s], (0, 0), .8), -1000), 1))
    with ThreadPoolExecutor(6) as ex:
        for q, b in zip(jobs, ex.map(lambda q: write(*q), jobs)): total[q[0]][0] += 1; total[q[0]][1] += b
print({k: (n, round(b / 1e6, 1), "MB") for k, (n, b) in total.items()})
