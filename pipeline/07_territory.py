"""Build the parish lands (Fluren) of the principality in 1870: Gemarkungen matched to Brückner's articles,
with the exceptions read off the Saxon 1:100,000 sheet of 1867 (interlocked Altenburg strips, clipped parishes, Pöllwitzer Wald)."""
from shapely.geometry import Polygon
from lib import *
G = gemarkungen(); FL = fluren(); gaz = {e["id"]: e for e in gazetteer()}; m = {x["id"]: x for x in load(BUILD / "match.json")}
name = {}
for k, (n, g, ge) in G.items(): name.setdefault(n, []).append((k, ge))
def key(n, ge=""): return next(k for k, x in name[n] if ge in x)
def flur(gm, nr): return unary_union([g for p, g in FL if p["ueboname"] == gm and p["name"] == f"Flur {nr}"])
merc_utm = Transformer.from_crs(3857, 25832, always_xy=True).transform
def dig(x0, y0, k, pts):
    return Polygon([merc_utm(*map(float, px_merc(x0 + x / k, y0 + y / k, .5))) for x, y in pts]).buffer(0)
K1, K3, K4 = (7491, 1863, 2.0), (7922, 1087, 2.0), (9320, 1642, 2.4); K2 = (8213, 3248, 2.4)
points_only = {"osterstein", "cuba", "roschitz", "duerrenberg", "eleonorenthal", "koestritzer-bahnhof", "heinrichshall", "chemische-fabrik", "goldener-kranich", "lauenhain", "pflege-langenberg", "pflege-reichenfels", "schloss-reichenfels", "pflege-saalburg", "duerrenbach", "karolinenfield", "naundorf", "poeppeln"}
into = {"wuestfalke": "kleinfalke", "neuaergerniss": "goettendorf", "hirschbach": "goettendorf", "stuebnitz": "ruedersdorf"}
fixed = {"reichenbach": key("Reichenbach", "Gera")}
geo, members = {}, {}
for i, x in m.items():
    if i in points_only: continue
    t = into.get(i)
    if t: members.setdefault(t, []).append(i); continue
    k = fixed.get(i, x["key"]); geo.setdefault(k, G[k][1]); members.setdefault(k, []).append(i)
for t in list(members):
    if t in m: members[fixed.get(t, m[t]["key"])] += members.pop(t)
k = key("Nauendorf", "Großenstein"); geo[k] = G[k][1]; members[k] = ["naundorf"]
geo["karolinenfield"] = flur("Remptendorf", 27); G["karolinenfield"] = ("Karolinenfield", None, ""); members["karolinenfield"] = ["karolinenfield"]
for n, ge in (("Gera", "Gera"), ("Untermhaus", "Gera"), ("Rodacherbrunn", "Wurzbach")):
    k = key(n, ge); geo.setdefault(k, G[k][1]); members.setdefault(k, [])
members[key("Untermhaus", "Gera")] += ["cuba", "poeppeln"]; members[key("Ernsee", "Gera")] += ["osterstein"]
kp = key("Pöllwitz"); geo[kp] = unary_union([flur("Pöllwitz", n) for n in (19, 20, 21, 22)]).buffer(1)
kr = key("Rüdersdorf"); west = dig(*K1, [(-900, -900), (1700, -900), (1690, 45), (1540, 100), (1300, 132), (1015, 240), (1025, 400), (1005, 540), (985, 610), (1030, 625), (1045, 660), (1050, 912), (-900, 912)])
strips_r = [dig(*K1, p) for p in ([(1003, 545), (1115, 492), (1250, 492), (1350, 520), (1475, 522), (1465, 552), (1400, 588), (1250, 570), (1100, 562), (1060, 547), (1008, 560)], [(1043, 662), (1310, 667), (1310, 692), (1045, 705)], [(1048, 737), (1300, 706), (1300, 712), (1050, 785)], [(1338, 690), (1400, 690), (1467, 860), (1395, 872)])]
geo[kr] = geo[kr].difference(unary_union([west, *strips_r]))
kk = key("Kraftsdorf"); strips_k = [dig(*K1, p) for p in ([(530, 790), (565, 790), (565, 860), (460, 1330), (435, 1330), (530, 860)], [(750, 830), (832, 860), (832, 900), (700, 1340), (618, 1340), (750, 900)], [(870, 860), (897, 860), (897, 900), (767, 1335), (745, 1335), (870, 900)], [(990, 860), (1040, 880), (1025, 945), (893, 1345), (870, 1345), (1000, 940)],
    [(408, 1415), (430, 1430), (366, 1880), (344, 1880)], [(468, 1430), (540, 1400), (445, 1880), (390, 1880)], [(678, 1410), (860, 1400), (735, 1960), (590, 1960), (578, 1800), (622, 1640)])]
geo[kk] = geo[kk].difference(unary_union(strips_k))
kh = key("Hundhaupten"); strips_h = [dig(*K2, p) for p in ([(300, 235), (420, 180), (885, 328), (820, 430), (470, 292)], [(670, 385), (715, 405), (622, 490), (585, 470)], [(800, 445), (815, 455), (697, 583), (680, 556)], [(850, 540), (900, 625), (825, 690), (770, 630), (850, 545), (840, 480), (1070, 742), (1010, 735), (950, 690)], [(910, 455), (1000, 575), (1160, 725), (1085, 742), (845, 470)], [(1105, 755), (1185, 750), (1290, 960), (1195, 950)])]
geo[kh] = geo[kh].difference(unary_union([s.buffer(0) for s in strips_h]))
ks = key("Seifartsdorf"); geo[ks] = geo[ks].intersection(dig(*K3, [(575, -400), (575, -60), (600, 100), (655, 300), (665, 350), (690, 400), (700, 590), (780, 665), (2400, 665), (2400, -400)]))
kb = key("Bieblach"); geo[kb] = geo[kb].difference(dig(*K4, [(820, 840), (1030, 700), (2400, 700), (2400, 1090), (1700, 1060), (1399, 1062), (1260, 1067), (1180, 1042), (1110, 997), (945, 1037)]))
rows = []
for k, g in geo.items():
    ids = members[k]; mg = sum(gaz[i].get("flur_morgen") or 0 for i in ids if i in gaz); ha = g.area / 1e4; main = ids[0] if ids else None
    lt = gaz[main]["landestheil"] if main else ("Gera" if G[k][2] == "Gera" else "Lobenstein-Ebersdorf")
    if G[k][0] == "Untermhaus": lt = "Gera"
    rows.append(dict(key=k, name=G[k][0], ids=ids, lt=lt, ha=round(ha, 1), morgen=round(mg, 2), q=round(ha / mg / .255322, 2) if mg else None))
print("Fluren", len(rows), "km2", round(sum(r["ha"] for r in rows) / 100, 1))
for lt in ("Gera", "Schleiz", "Lobenstein-Ebersdorf"): print(lt, round(sum(r["ha"] for r in rows if r["lt"] == lt) / 100, 1), "km2; Brückner's Fluren", round(sum(r["morgen"] for r in rows if r["lt"] == lt) * .255322 / 100, 1))
used = {i for r in rows for i in r["ids"]}; print("no polygon:", sorted(set(gaz) - used)[:80])
q = [r["q"] for r in rows if r["q"]]; print("within 5%", sum(.95 <= v <= 1.05 for v in q), "of", len(q))
print([(r["name"], r["q"]) for r in rows if r["q"] and not .9 < r["q"] < 1.1])
dump(dict(type="FeatureCollection", features=[dict(type="Feature", properties=r, geometry=mapping(geo[r["key"]])) for r in rows]), BUILD / "fluren_utm.json")
