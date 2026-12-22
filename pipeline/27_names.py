"""Summits that Brückner measured, found again by name and height, and the names around the principality."""
import pickle, re
from lib import *
from ds import ds
OUT = SITE / "data"; D = np.load(BUILD / "dem.npy", mmap_mode="r"); names = pickle.load(open(BUILD / "osm.pkl", "rb"))["name"]
def ele(lon, lat): c, r = merc_px(*ll_merc(lon, lat), .5); return float(D[int(r) - 12:int(r) + 13, int(c) - 12:int(c) + 13].max()) if 13 < r < D.shape[0] - 13 and 13 < c < D.shape[1] - 13 else None
key = lambda s: re.sub(r"[^a-zäöüß]", "", re.split(r",| bei | b\. | im | \(", s)[0].lower().replace("culm", "kulm"))
peaks = {}
for n, k, lo, la in names:
    if n and k in ("peak", "locality", "wood", "ridge", "hill"): peaks.setdefault(key(n), []).append((n, k, lo, la))
land = shape(next(f for f in load(OUT / "land.json")["features"] if f["properties"]["k"] == "land")["geometry"]).buffer(.012); hits = []
from shapely.geometry import Point
for r in ds("relief-hoehen", "heights"):
    q = [(abs(e - r["hoehe_m"]), n, k, lo, la, e) for n, k, lo, la in peaks.get(key(r["name"]), []) if land.contains(Point(lo, la)) and (la > 50.77) == (r["landesteil"] == "Unterland") and (e := ele(lo, la)) is not None]
    if q: hits.append((r["kurzname"], r["hoehe_fuss"], *min(q)))
for h in sorted(hits, key=lambda h: h[2]): print(h[0], h[1], "| off", round(h[2], 1), h[3], h[4], round(h[5], 4), round(h[6], 4), round(h[7]))
good = {}
OTHER = {"Weinberg bei Untermhaus", "Weinberg, höchster Punkt im Westen", "Eichberg bei Dorna", "Galgenberg bei Pörsdorf", "Kulm"}  # same name, different hill
for h in hits:
    if h[0] not in OTHER and h[2] <= 27 and h[4] in ("peak", "hill", "ridge", "locality") and len(key(h[0])) > 3: good[(round(h[5], 4), round(h[6], 4))] = h
F = [{"type": "Feature", "properties": {"k": "peak", "n": re.split(r",| \(", h[0])[0], "f": h[1]}, "geometry": {"type": "Point", "coordinates": [round(h[5], 5), round(h[6], 5)]}} for h in good.values()]
hand = [("Scheidberg", 989, 11.9921, 50.8223), ("Kulm", 1913, 11.6007, 50.4084)]
F += [{"type": "Feature", "properties": {"k": "peak", "n": n, "f": f}, "geometry": {"type": "Point", "coordinates": [x, y]}} for n, f, x, y in hand if n not in {q["properties"]["n"] for q in F}]
STATES = [("Königreich Preußen", "Kingdom of Prussia", 11.625, 50.605, 1), ("Königreich Preußen", "Kingdom of Prussia", 12.09, 51.005, 1), ("Königreich Bayern", "Kingdom of Bavaria", 11.64, 50.362, 1), ("Königreich Sachsen", "Kingdom of Saxony", 12.035, 50.455, 1), ("Reuß ältere Linie", "Reuss Elder Line", 12.165, 50.622, 1), ("Sachsen-Weimar", "Saxe-Weimar", 11.885, 50.755, 1), ("Sachsen-Altenburg", "Saxe-Altenburg", 12.285, 50.905, 1), ("Sachsen-Altenburg", "Saxe-Altenburg", 11.835, 50.93, 1), ("Schwarzburg-Rudolstadt", "Schwarzburg-Rudolstadt", 11.47, 50.592, 1), ("Sachsen-Meiningen", "Saxe-Meiningen", 11.405, 50.498, 1)]
TOWNS = [("Zeulenroda", 11.9795, 50.6487), ("Greiz", 12.2009, 50.6563), ("Weida", 12.0607, 50.7737), ("Ronneburg", 12.1809, 50.8631), ("Eisenberg", 11.8961, 50.9691), ("Neustadt", 11.7459, 50.7364), ("Triptis", 11.8632, 50.7354), ("Auma", 11.8993, 50.6987), ("Ziegenrück", 11.6507, 50.6143), ("Gefell", 11.8597, 50.438), ("Plauen", 12.1335, 50.4973), ("Hof", 11.916, 50.3135), ("Lehesten", 11.4492, 50.4754), ("Nordhalben", 11.51, 50.373), ("Leutenberg", 11.4564, 50.5637), ("Berga", 12.1636, 50.7517), ("Pausa", 11.997, 50.581), ("Mühltroff", 11.929, 50.539), ("Münchenbernsdorf", 11.933, 50.8206), ("Burgk", 11.7184, 50.5559), ("Lichtenberg", 11.677, 50.384), ("Hermsdorf", 11.8551, 50.8985)]
F += [{"type": "Feature", "properties": {"k": "state", "n": d, "e": e}, "geometry": {"type": "Point", "coordinates": [x, y]}} for d, e, x, y, _ in STATES] + [{"type": "Feature", "properties": {"k": "town", "n": n}, "geometry": {"type": "Point", "coordinates": [x, y]}} for n, x, y in TOWNS]
dump({"type": "FeatureCollection", "features": F}, OUT / "names.json"); print(len(F), sum(f["properties"]["k"] == "peak" for f in F), "summits")
