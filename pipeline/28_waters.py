"""Names of rivers and brooks as Brückner writes them; today's other names are dropped."""
from lib import *
from ds import ds
p = SITE / "data/waters.json"; W = load(p); AS = {"Wisenta": "Wiesenthal", "Weiße Elster": "Elster", "Brahme": "Brambach", "Brahmsche": "Brambach", "Leumnitzer Bach": "Leumnitzbach", "Krallersbach": "Krallsbach", "Thüringische Muschwitz": "Moschwitz", "Fränkische Muschwitz": "Moschwitz", "Seifartsdorfer Bach": "Seifarthsdorfer Bach", "Langengrobsdorfer Bach": None, "Große Schnauder": "Große Schnauder", "Langenwolschendorfer Bach": None, "Triebigsbach": "Triebich", "Tannbach": "Tannenbach"}
own = {r["name"].split(" (")[0] for r in ds("gewaesser", "tributaries")} | {r["stream"].split(" (")[0] for r in ds("gewaesser", "points")} | {"Saale", "Elster", "Weida", "Wiesenthal", "Langwasser", "Saarbach", "Loquitz", "Selbitz", "Wipse", "Auma"}; n = 0; kept = set()
for f in W["features"]:
    q = f["properties"]; a = q.get("today", q.get("name")); 
    if not a: continue
    q["today"] = a; b = AS.get(a, a); b = b if b and b[0].upper() + b[1:] in {x[0].upper() + x[1:] for x in own} | {"Große Schnauder", "Seifarthsdorfer Bach"} else None
    if b: q["name"] = b; kept.add(b)
    else: q.pop("name", None); n += 1
for f in W["features"]:
    t = f["properties"].pop("today", None)
dump(W, p); print(len(kept), sorted(kept), "unnamed now", n)
