"""Fetch the Gemarkung (parish land) polygons from the open Thuringian ALKIS service (CC BY 4.0, GDI-Th)."""
import concurrent.futures as cf, json, pathlib, re, sys, time, urllib.request
import xml.etree.ElementTree as ET
RAW = pathlib.Path(sys.argv[1]); CACHE = RAW / "gmk_cache"; CACHE.mkdir(exist_ok=True)
BASE = ("https://www.geoproxy.geoportal-th.de/geoproxy/services/adv_alkis_wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature"
        "&TYPENAMES=ave:KatasterBezirk&SRSNAME=urn:ogc:def:crs:EPSG::25832&COUNT=4000&BBOX={},{},{},{},urn:ogc:def:crs:EPSG::25832")
G = "{http://www.opengis.net/gml/3.2}"
def fetch(b):
    f = CACHE / f"{b[0]}_{b[1]}.gml"
    for k in range(5):
        if f.exists(): break
        try:
            data = urllib.request.urlopen(BASE.format(*b), timeout=60).read()
            ET.fromstring(data); f.write_bytes(data)
        except Exception as e: time.sleep(1 + 2 * k)
    return ET.fromstring(f.read_bytes())
def ring(el):
    v = list(map(float, el.find(f".//{G}posList").text.split()))
    return [[round(v[i], 1), round(v[i + 1], 1)] for i in range(0, len(v), 2)]
S = 7500
boxes = [(x, y, x + S, y + S) for x in range(665000, 740000, S) for y in range(5572000, 5662000, S)]
out = {}
with cf.ThreadPoolExecutor(6) as ex:
    for root in ex.map(fetch, boxes):
        for f in root.iter():
            if not f.tag.endswith("}KatasterBezirk"): continue
            props = {re.sub(r"{.*}", "", c.tag): (c.text or "").strip() for c in f if len(c) == 0}
            polys = [[ring(p.find(f"{G}exterior"))] + [ring(i) for i in p.findall(f"{G}interior")] for p in f.iter(f"{G}Polygon")]
            out[props["oid"]] = {"type": "Feature", "properties": props, "geometry": {"type": "MultiPolygon", "coordinates": polys}}
print(len(out))
json.dump({"type": "FeatureCollection", "features": list(out.values())}, open(RAW / "gemarkungen_raw.json", "w", encoding="utf8"), ensure_ascii=False)
