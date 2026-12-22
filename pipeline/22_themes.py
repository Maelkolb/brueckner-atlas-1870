"""Places, place sheets and the data behind the plates, taken from the edition's checked datasets and the source tables."""
import csv, re, statistics
from collections import Counter, defaultdict
from lib import *
from ds import ds
OUT = SITE / "data"; G = gazetteer(); PL = load(BUILD / "place_ll.json")
def tsv(name):
    with open(ROOT / f"sources/{name}.tsv", encoding="utf8") as f: return [r for r in csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE) if r and not r[0].startswith("#")]
def fold(s): return s.replace("ß", "ss").lower()
def base(s): return re.sub(r"(, .*|\s*\((Mitte|Fuß.*)\)| (Kirche|unterste Häuser|oberstes Haus.*))$", "", s).strip()
def num(v): return None if v is None else (int(v) if float(v).is_integer() else round(float(v), 2))
def slim(d): return {k: v for k, v in d.items() if v not in (None, "", [], {})}
def ref(p, b): return f"{p}#{b}"
extra = {r[0]: (float(r[3]), float(r[2]), int(r[4])) for r in tsv("places_extra")}
pos = {k: (v[0], v[1], 1) for k, v in PL.items()} | extra
KIND = {"Stadt": "town", "Marktflecken": "market", "Dorf": "village", "Weiler": "hamlet", "Wüstung": "lost"}
kind = lambda e: "lost" if e["wuestung"] or e["type"] == "Wüstung" else KIND.get(e["type"], "site")
G = [e for e in G if e["type"] not in ("Landestheil",) and not e["name"].startswith(("Pflege ", "Die Pflege "))]
by_start = {(e["start"]["page"], e["start"]["block"]): e for e in G}
by_name = defaultdict(list)
for e in G: by_name[fold(e["name"])].append(e)
ALIAS = {"reichenfels": "schloss reichenfels", "lauenhayn": "lauenhain", "seifarthsdorf": "seyfarthsdorf", "dettersdorf": "dittersdorf", "culm": "culm"}
def find(name, lt=None, inh=None):
    n = fold(base(name)); L = by_name.get(n) or by_name.get(ALIAS.get(n, ""), [])
    if len(L) > 1 and lt: L = [e for e in L if e["landestheil"] == lt] or L
    if len(L) > 1 and inh: L = [e for e in L if e.get("inhabitants") == inh] or L
    if len(L) > 1: L = [e for e in L if kind(e) != "lost"] or L
    return L[0]["id"] if L else None
P = {e["id"]: {"id": e["id"], "n": e["name"], "k": kind(e), "lt": e["landestheil"], "pg": ref(e["start"]["page"], e["start"]["block"])} for e in G}
S = defaultdict(dict)
def join(rows, put, key="name"):
    miss = []
    for r in rows:
        e = by_start.get((r.get("page"), r.get("block"))); i = e["id"] if e and fold(e["name"]) == fold(r[key]) else find(r[key], r.get("landestheil"), r.get("inhabitants"))
        if i: put(P[i], r)
        else: miss.append(r[key])
    if miss: print("not joined:", miss)
join(ds("siedlung-wohnen", "places"), lambda p, r: p.update(inh=r["inhabitants"], hs=r["houses"]))
join(ds("dorfleben", "weaver_places"), lambda p, r: p.update(wv=r["weavers"], wp=r["weavers_per_100"]))
join(ds("viehzucht", "vieh_orte"), lambda p, r: p.update(ho=r["horses"], ca=r["cattle"], sh=r["sheep"], go=r["goats"]))
join(ds("dorfleben", "flur_places"), lambda p, r: p.update(fm=num(r["flur_morgen"]), rl=num(r["rent_lo"]), rh=num(r["rent_hi"]), rm=num(r["rent_mid"])))
join(ds("dorfleben", "social_places"), lambda p, r: p.update(fa=r["bauern"], co=r["haeusler"], dl=r["tagloehner"], sv=r["dienstboten"]))
join(ds("ortsnamen", "mentions"), lambda p, r: p.update(y=r["first_year"]))
ways = {}
def school(p, r):
    p["sc"] = {"Schule im Nachbarort": "away"}.get(r["school"], "own" if r["school"].startswith(("eigene", "Eigene", "Schule am", "Schule im Ort")) else r["school"]); p["pu"] = r["pupils"]; ways[p["id"]] = r["school_place"]
join(ds("kirche-schule", "schulorte"), school)
alt = {}
for r in ds("relief-hoehen", "places"):
    i = find(r["name"], "Schleiz" if r["landesteil"] == "Oberland" else "Gera")
    if i and (i not in alt or r["name"] == P[i]["n"]): alt[i] = r
for i, r in alt.items(): P[i].update(ft=num(r["hoehe_mitte_fuss"]), fl=num(r["hoehe_min_fuss"]), fh=num(r["hoehe_max_fuss"]))
LEG = {"Wild Hunt": "hunt", "Riders and huntsmen": "rider", "Witch animals": "witch", "White lady": "lady", "Treasures": "gold", "Monasteries": "abbey", "Sorcerers": "sorcerer", "Will-o’-the-wisps": "wisp"}
loose = []
for r in ds("sagen-brauch", "legend_places"):
    i = find(r["place"], r["district"]); v = [LEG[t.strip()] for t in r["types_en"].split(";")]
    if i: P[i]["lg"] = v
    else: loose.append(dict(n=r["place"], lg=v, lon=r["lon"], lat=r["lat"]))
print("legend places outside the gazetteer", loose)
MK = defaultdict(list)
for r in ds("handel-verkehr", "maerkte"): MK[find(r["place"], r["district"])].append(r)
for i, L in MK.items(): P[i]["mk"] = sum(r["count"] for r in L)
for e in G:
    p = P[e["id"]]; q = pos.get(e["id"])
    if q: p["lon"], p["lat"], p["pr"] = round(q[0], 5), round(q[1], 5), q[2]
    par = e.get("parish") or {}; p["ch"] = 1 if any(re.search(r"(^|[^a-z])kirche|Kirche", f) and not re.search("ruine|Kirchhof", f) for f in e.get("facilities") or []) else None
    p["po"] = 1 if any("Postexpedition" in f or "Postamt" in f or "Poststation" in f for f in e.get("facilities") or []) else None
def way(i):
    t = ways.get(i)
    if not t or P[i].get("sc") == "own": return None
    j = find(t, P[i]["lt"])
    return j if j and "lon" in P[j] and "lon" in P[i] else None
for i in P: P[i]["sp"] = way(i)
order = sorted((p for p in P.values() if "lon" in p), key=lambda p: ({"town": 0, "market": 1, "village": 2, "hamlet": 3, "site": 4, "lost": 5}[p["k"]], -(p.get("inh") or 0)))
feats = []
for n, p in enumerate(order):
    q = slim({k: v for k, v in p.items() if k not in ("lon", "lat")}); q["r"] = n
    feats.append({"type": "Feature", "id": n, "properties": q, "geometry": {"type": "Point", "coordinates": [p["lon"], p["lat"]]}})
dump({"type": "FeatureCollection", "features": feats}, OUT / "places.json")
off = [p["n"] for p in P.values() if "lon" not in p]; print(len(feats), "places on the map; without position:", off)

GL = {r["trade"]: r["trade_en"] for r in ds("berufe-gewerbe", "gewerbe")} | dict(csv.reader(open(ROOT / "sources/trades.tsv", encoding="utf8"), delimiter="\t"))
noen = Counter()
def craft(k):
    if k not in GL: noen[k] += 1
    return GL.get(k, k)
mt = defaultdict(list)
for r in ds("ortsnamen", "mentions"): mt[find(r["name"], r["landestheil"], r["inhabitants"])].append(r["forms"])
for e in G:
    i = e["id"]; loc = e.get("location") or {}; soil = e.get("soil"); soil = soil if isinstance(soil, str) else (soil or {}).get("verbatim") if isinstance(soil, dict) else None
    S[i] = slim(dict(n=e["name"], k=kind(e), lt=e["landestheil"], tv=e["type_verbatim"], loc=loc.get("verbatim"), de=e["summary_de"], en=e["summary_en"], soil=soil, dia=e.get("dialect_form"), hf=[[h.get("form"), h.get("year")] for h in e.get("historic_forms") or []][:10],
        ev=[[v.get("year"), v.get("event_de"), v.get("event_en")] for v in e.get("events") or []], cr=[[k, craft(k), v] for k, v in sorted((e.get("crafts") or {}).items(), key=lambda x: -(x[1] if isinstance(x[1], (int, float)) else 0)) if isinstance(v, (int, float))][:14], fac=(e.get("facilities") or [])[:14],
        pig=(e.get("livestock") or {}).get("Schweine"), bee=(e.get("livestock") or {}).get("Bienenstöcke"), fv=e.get("flur_verbatim"), par=(e.get("parish") or {}).get("church_of") if (e.get("parish") or {}).get("status") != "Pfarrort" else None, mk=[r["printed"] for r in MK.get(i, [])], pg=P[i]["pg"], fin=(e.get("municipal_finances") or {}).get("verbatim")))
print("trades without English:", noen); dump(S, OUT / "sheets.json"); print("sheets", round((OUT / "sheets.json").stat().st_size / 1e3), "KB")

loc = {r[0]: (r[1], float(r[3]), float(r[2]), int(r[4])) for r in tsv("localities")}
def at(k):
    if k in loc: return loc[k]
    i = k if k in pos else find(k)
    if i in pos: return (P[i]["n"] if i in P else i, *pos[i])
    raise KeyError(k)
T = {}
used = {}
def L(k):
    k = k.strip(); used.setdefault(k, None)
    if used[k] is None: n, x, y, p = at(k); used[k] = dict(n=n, c=[round(x, 5), round(y, 5)], p=p, id=k if k in P else None)
    return k
T["flora"] = [slim(dict(la=r[0], de=r[1], en=r[2], g=r[3], at=[L(k) for k in r[4].split(",")], pg=ref(r[5], r[6]), nd=r[7] if len(r) > 7 else None, ne=r[8] if len(r) > 8 else None)) for r in tsv("flora")]
T["trees"] = [dict(de=r[0], en=r[1], sp=r[2], at=[L(r[3])], pg=ref(r[4], r[5]), td=r[6], te=r[7]) for r in tsv("trees")]
T["fauna"] = [dict(id=r[0], de=r[1], en=r[2], la=r[3], c=r[4], s=r[5], at=[L(k) for k in r[6].split(",") if k.strip()], pg=ref(r[7], r[8]), td=r[9], te=r[10]) for r in tsv("fauna")]
T["localities"] = used
CLASS = {"hammer": "iron", "iron": "iron", "copper": "metal", "silver": "metal", "gold": "metal", "antimony": "metal", "alum": "stone", "slate": "stone", "coal": "salt", "salt": "salt"}
T["works"] = [slim(dict(n=r[0], g=CLASS[r[1]], k=r[1], c=[float(r[3]), float(r[2])], p=int(r[4]), iv=[[int(r[5]), int(r[6]) if r[6] else None]] if r[5] else None, s=r[7], de=r[8], en=r[9], pg=ref(r[10], r[11]))) for r in tsv("works")]
LANE = {"Steinertsberg": (12.1046, 50.8904), "Zausensgraben": (12.1145, 50.8726), "Wipse": (12.1468, 50.8277)}; METAL = {"Kupfer": "copper", "Eisen": "iron", "Silber": "silver", "Kupfer und Silber": "copper", "ohne Angabe": "ore"}; lanes = defaultdict(list)
for r in ds("bergbau", "unternehmungen"):
    if r["region"] == "Unterland": lanes[r["lane"]].append(r)
for n, R in lanes.items():
    i = find(n); c = LANE.get(n) or (P[i]["lon"], P[i]["lat"]); R.sort(key=lambda r: r["start_year"]); m = [METAL[r["metal"]] for r in R]; k = next((x for x in m if x != "ore"), "ore"); q = [r["source"] for r in R]; q = max(sorted(set(q)), key=q.count)
    T["works"].append(dict(n=f"Gruben bei {n}" if n not in LANE and n not in ("Cuba",) else ("Kupferhammer Cuba" if n == "Cuba" else f"Gruben {'an der' if n == 'Wipse' else 'am' if n == 'Steinertsberg' else 'im'} {n}"), g=CLASS.get(k, "metal"), k=k, c=list(c), p=3, iv=[[r["start_year"], r["end_year"] or r["start_year"]] for r in R], s="gone", de=" ".join(r["note_de"].rstrip(".") + "." for r in R[:3] if r["note_de"]), en=" ".join(r["note_en"].rstrip(".") + "." for r in R[:3] if r["note_en"]), pg="#".join(re.match(r"S\. (\d+) (b\d+)", q).groups()), px=sorted({"#".join(re.match(r"S\. (\d+) (b\d+)", r["source"]).groups()) for r in R} - {"#".join(re.match(r"S\. (\d+) (b\d+)", q).groups())}) or None))
T["works"] = [slim(w) for w in T["works"]]
W_ = ("Saale", "Elster", "Wiesenthal", "Teiche"); fish = defaultdict(dict)
for r in ds("tierwelt", "fish_cells"):
    f = fish[r["species_no"]]; f.update(la=re.sub(r"^\d+\. |\*", "", r["species_label"]), de=r["name_de"], en=r["name_en"], b=1 if r["preferred"] else 0, pg=ref(r["page"], r["block"])); st = {"not given": 0, "present": 3, "rare": 2, "formerly": 1, "stocked": 4, "uncertain": 5}[r["status_en"]]
    f.setdefault("w", [None] * 4)[W_.index(r["water_de"])] = [st, r["cell_text"] if st else ""]
T["fish"] = [dict(no=k, **v) for k, v in sorted(fish.items())]
bl = defaultdict(lambda: defaultdict(dict))
for r in ds("phaenologie", "bloom"): bl[(r["species"], r["species_de"], r["species_en"])][r["station"]][r["year"]] = r["doy"]
T["bloom"] = [dict(la=k[0], de=k[1], en=k[2], g=sorted(v["Gera"].items()), h=sorted(v["Hohenleuben"].items()), gm=round(statistics.mean(v["Gera"].values()), 1), hm=round(statistics.mean(v["Hohenleuben"].values()), 1), d=round(statistics.mean(v["Hohenleuben"][y] - v["Gera"][y] for y in v["Gera"] if y in v["Hohenleuben"]), 2)) for k, v in bl.items() if v.get("Gera")]
T["birds"] = [dict(de=r["species_de"], en=r["species_en"], a=r["mean_arrival_doy"], d=r["mean_departure_doy"]) for r in ds("phaenologie", "bird_species")]
T["stations"] = [dict(n=r["station"], y=r["period"], m=r["elevation_m"], c=r["annual_c"], r=r["annual_r"], high="zu hoch" in r["judgement"], loose="ohne" in r["judgement"], lon=r["lon"], lat=r["lat"]) for r in ds("klima-stationen", "stations")]
T["heights"] = [dict(n=r["kurzname"], u=r["landesteil"] == "Unterland", f=r["hoehe_fuss"], pg=r["seite"]) for r in ds("relief-hoehen", "heights")]
T["spots"] = [dict(n=r["name"], u=r["landesteil"] == "Unterland", f=r["hoehe_mitte_fuss"], pg=r["seite"], id=find(r["name"], "Schleiz" if r["landesteil"] == "Oberland" else "Gera")) for r in ds("relief-hoehen", "places")]
T["soils"] = [dict(s=r["section"], o=r["region"] == "Oberland", g=r["rock_group"], de=r["formation"], en=r["formation_en"], q=r["quote"], v=r["soil_grade"], r=r["remark"], pg=ref(r["page"], r["block"])) for r in ds("geologie-boden", "soils")]
T["resources"] = [dict(o=r["region"] == "Oberland", fo=r["formation"], fe=r["formation_en"], de=r["resource_de"], en=r["resource_en"], s=r["status"], q=r["evidence"], l=r["localities"], pg=ref(r["page"], r["block"])) for r in ds("geologie-boden", "resources")]
T["borders"] = [dict(u=r["landesteil"] == "Unterland", n=r["nachbar"], h=r["laenge_stunden"]) for r in ds("land-lage-grenzen", "grenzen")]
T["use"] = [dict(de=r["nutzung_de"], en=r["nutzung_en"], lt=r["landestheil_de"], m=r["morgen"], p=r["pct"]) for r in ds("landwirtschaft", "nutzung")]
T["wood"] = [dict(lt=r["landestheil_de"], tot=r["flaeche_morgen"], w=r["wald_morgen"], ch=r["kammer_morgen"], co=r["gemeinde_stiftung_morgen"], pr=r["privat_morgen"], de=r["laub_morgen"], p=r["anteil_pct"]) for r in ds("wald-holz", "waldanteil")]
T["stock"] = [dict(lt=r["landestheil_de"], y=r["jahr"], de=r["tierart_de"], en=r["tierart_en"], n=r["anzahl"]) for r in ds("viehzucht", "bestand")]
T["census"] = [dict(lt=r["district"], y=r["year"], n=r["total"]) for r in ds("bevoelkerung-1647-1867", "census")]
T["mines"] = [dict(l=r["lane"], n=r["name"], o=r["region"] == "Oberland", m=r["metal"], a=r["start_year"], b=r["end_year"], pg=r["source"], de=r["note_de"], en=r["note_en"]) for r in ds("bergbau", "unternehmungen")]
T["change"] = [dict(de=r[list(r)[0]], en=r[list(r)[1]], a=r[list(r)[2]], y=r[list(r)[9]]) for r in ds("tierwelt", "timeline")]
T["social"] = [dict(lt=r["district"], de=r["group_de"], en=r["group_en"], n=r["count"], p=r["share"]) for r in ds("dorfleben", "social_groups")]
T["schools"] = ds("kirche-schule", "schulen_lehrer"); T["teachers"] = ds("kirche-schule", "gehaelter")
T["lostlist"] = [dict(n=r["name"], id=find(r["name"], r["landestheil"]) if len(by_name[fold(r["name"])]) == 1 else None, y=r["first_year"], loc=r["location"], pg=ref(r["page"], r["block"])) for r in ds("ortsnamen", "wuestungen")]
PG = lambda p: (ED / f"text/pages/{p}.txt").read_text(encoding="utf8")
def block(p, b, tag=None):
    m = re.search(rf"^\[{b} [^\]]*\] (.*?)(?=^\[|\Z)", PG(p), re.M | re.S); return " ".join(m.group(1).split())
SOWER = [("gera", 145, "b13", "Umgegend von Gera", "Around Gera"), ("waltersdorf", 145, "b15", None, None), ("kraftsdorf", 146, "b5", None, None), ("leumnitz", 147, "b2", None, None), ("weckersdorf", 148, "b3", "Leitlitz-Weckersdorf", "Leitlitz-Weckersdorf"), ("oettersdorf", 149, "b2", None, None), ("mielesdorf", 149, "b4", None, None), ("ossla", 150, "b10", None, None), ("titschendorf", 151, "b4", None, None)]
def one(i): j = i if i in P else find(i.replace("oss", "oß")) or find(i); assert j and "lon" in P[j], i; return j
T["sower"] = [dict(id=one(i), de=d or P[one(i)]["n"], en=e or P[one(i)]["n"], t=block(p, b).replace("Ed. ", ""), pg=ref(p, b)) for i, p, b, d, e in SOWER]
dump(T, OUT / "themes.json"); print("themes", round((OUT / "themes.json").stat().st_size / 1e3), "KB", {k: len(v) for k, v in T.items()})
BEYOND = {"Sirbis": (12.0486, 50.8102), "Reichardsdorf": (11.9736, 50.9189), "Großenstein": (12.1962, 50.9003), "Thränitz": (12.1313, 50.8653), "Niebra": (12.1117, 50.8215), "Wolfersdorf": (12.173, 50.7827), "Remptendorf": (11.6596, 50.529)}  # school villages across the border
lines = []
for r in ds("kirche-schule", "schulwege"):
    a = find(r["place"]); b = find(r["school_place"]); q = [P[k]["lon"], P[k]["lat"]] if (k := b) and "lon" in P[b] else list(BEYOND.get(r["school_place"], (r["school_lon"], r["school_lat"])))
    if a and "lon" in P[a] and q[0]: lines.append({"type": "Feature", "properties": {"a": a, "b": b, "out": r["outside"] == "ja"}, "geometry": {"type": "LineString", "coordinates": [[P[a]["lon"], P[a]["lat"]], q]}})
    else: print("school way without position", r["place"], "→", r["school_place"])
dump({"type": "FeatureCollection", "features": lines}, OUT / "ways.json"); print(len(lines), "school ways")
from collections import Counter
print(Counter(p.get("sc") for p in P.values()), "school ways", sum(1 for p in P.values() if p.get("sp")), "churches", sum(1 for p in P.values() if p.get("ch")), "heights joined", len(alt), "posts", sum(1 for p in P.values() if p.get("po")))
for k in ("inh", "wv", "ca", "sh", "go", "ho"): print(k, sum(p.get(k) or 0 for p in P.values()), end="; ")
