"""Fetch terrarium-encoded lidar terrain (Mapterhorn, z12 512 px, about 12 m per pixel; z13 about 6 m)."""
import concurrent.futures as cf, math, pathlib, sys, time, urllib.request
RAW = pathlib.Path(sys.argv[1]); Z = int(sys.argv[2]); OUT = RAW / f"dem_z{Z}"; OUT.mkdir(exist_ok=True)
W, S, E, N = 11.28, 50.27, 12.36, 51.06
def tx(lon): return int((lon + 180) / 360 * 2**Z)
def ty(lat): return int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**Z)
T = [(x, y) for x in range(tx(W), tx(E) + 1) for y in range(ty(N), ty(S) + 1)]
def get(t):
    f = OUT / f"{t[0]}_{t[1]}.webp"
    for k in range(5):
        if f.exists(): return 0
        try:
            r = urllib.request.Request(f"https://tiles.mapterhorn.com/{Z}/{t[0]}/{t[1]}.webp", headers={"User-Agent": "atlas-build/1.0"})
            f.write_bytes(urllib.request.urlopen(r, timeout=40).read())
        except Exception: time.sleep(1 + k)
    return 0 if f.exists() else 1
with cf.ThreadPoolExecutor(8) as ex: print(len(T), "tiles, missing", sum(ex.map(get, T)))
