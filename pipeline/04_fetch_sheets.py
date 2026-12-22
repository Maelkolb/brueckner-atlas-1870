"""Cache the survey sheets (SLUB Kartenforum) that cover the principality, as z15 tiles; argv: sheet ids 'mtb/5038_1873' ..."""
import sys, io, time, urllib.request, concurrent.futures as cf
from lib import *
from shapely.geometry import box
from shapely.prepared import prep
HITS = {}
for h in load(sys.argv[1]):
    s = h["_source"]
    if s.get("geometry") and s.get("tms_urls"): HITS[s["tms_urls"][0].split(".de/")[1]] = (s["tms_urls"], s["geometry"]["coordinates"][0])
for sid, la in (("mtb/df_dk_0010001_5435_1933", 50.5), ("mtb/df_dk_0010001_5535_1929", 50.4)):
    HITS[sid] = ([f"https://tms-{i}.kartenforum.slub-dresden.de/{sid}" for i in (1, 2)], [[11.499, la], [11.666, la + .1]])
z = int(sys.argv[2]); land = transform(utm_merc, unary_union([g for _, g, _ in [v for k, v in gemarkungen().items() if k in set(load(BUILD / "keys0.json"))]])).buffer(4000).simplify(50); P = prep(land)
def get(j):
    urls, i, x, y, out = j
    for a in range(4):
        try:
            b = urllib.request.urlopen(f"{urls[i % len(urls)]}/{z}/{x}/{2**z-1-y}.png", timeout=30).read(); out.write_bytes(b); return 1
        except urllib.error.HTTPError as e:
            if e.code == 404: out.write_bytes(b""); return 0
            time.sleep(1 + a)
        except Exception: time.sleep(1 + a)
    return -1
jobs = []
for sid in sys.argv[3:]:
    urls, ring = HITS[sid]; lo, la = [p[0] for p in ring], [p[1] for p in ring]
    x0, y0 = map(int, tile_xy(min(lo), max(la), z)); x1, y1 = map(int, tile_xy(max(lo), min(la), z))
    d = RAW / "sheets" / sid.replace("/", "_"); d.mkdir(parents=True, exist_ok=True)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            t = 2 * R / 2 ** z
            if P.intersects(box(x * t - R, R - (y + 1) * t, (x + 1) * t - R, R - y * t)) and not (d / f"{z}_{x}_{y}.png").exists(): jobs.append((urls, len(jobs), x, y, d / f"{z}_{x}_{y}.png"))
print("jobs", len(jobs)); t0 = time.time()
with cf.ThreadPoolExecutor(10) as ex: r = list(ex.map(get, jobs))
print("ok", r.count(1), "empty", r.count(0), "failed", r.count(-1), round(time.time() - t0), "s")
