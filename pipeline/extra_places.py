"""Positions for gazetteer places that today's name registers lack: read on the sheets, or built from Brückner's own bearings."""
import math
from lib import *
P = load(BUILD / "place_ll.json") | {"roepsen": [12.106, 50.919]}; STUNDE = 4.22
at = lambda k: P[k][:2]
def off(k, bearing, hours):
    lon, lat = at(k) if isinstance(k, str) else k; d = hours * STUNDE; a = math.radians(bearing)
    return lon + d * math.sin(a) / (111.32 * math.cos(math.radians(lat))), lat + d * math.cos(a) / 111.2
def mid(*ks): L = [at(k) for k in ks]; return sum(x for x, _ in L) / len(L), sum(y for _, y in L) / len(L)
def toward(a, b, f): (x, y), (u, v) = at(a), at(b); return x + (u - x) * f, y + (v - y) * f
fixed = {"koestritzer-bahnhof": (12.0274, 50.9325, 1), "heinrichshall": (12.0362, 50.9286, 1), "chemische-fabrik": (12.0394, 50.93, 1), "duerrenberg": (12.011, 50.9181, 1), "cuba": (12.0677, 50.8859, 1), "culm": (12.1554, 50.9227, 1), "roschitz": (12.082, 50.9092, 1), "wuestfalke": (12.1268, 50.8181, 1), "vollersdorf": (12.0437, 50.8663, 2), "texdorf": (12.0395, 50.8965, 3), "lichtenau": (12.04, 50.957, 3), "schloss-reichenfels": (12.04, 50.7075, 1), "zoche": (12.125, 50.885, 3), "kaemmera": (11.8455, 50.4745, 3), "weidendorf": (11.855, 50.47, 3), "platte": (11.675, 50.434, 3), "cosse": (12.0275, 50.916, 1),
    "poeppeln": (12.0675, 50.8695, 1), "eleonorenthal": (11.9825, 50.9213, 1), "osterstein": (12.0631, 50.8807, 1), "schlegel": (11.62, 50.405, 1), "poellwitz": (12.047, 50.6223, 1), "etzdorf": (12.0, 50.9335, 3), "hohendorf": (11.709, 50.5035, 3)}
rule = {"pottendorf": off("ernsee", 0, .375), "schliffstein": off("ruedersdorf", 292, .3), "oelsdorf": off("hartmannsdorf", 60, .25), "rosenhof": off("steinbruecken", 22, .3), "roedel": off("kleinaga", 90, .25), "goldener-kranich": off("reichenbach", 157, .25), "betzdorf": off("soellmnitz", 135, .3), "igelsdorf": toward("pahren", "langenwolschendorf", .24), "hermannsdorf-schleiz": toward("zollgruen", "wernsdorf-schleiz", .4), "mangelsdorf": toward("schilbach", "wernsdorf-schleiz", .4), "alte-klause": off("mielesdorf", 22, .4)}
between = {"desse": ("kraftsdorf", "waltersdorf"), "speutewitz": ("trebnitz", "roepsen", "dorna"), "triemsdorf": ("oettersdorf", "poermitz", "loehma", "roedersdorf", "dittersdorf"), "traundorf": ("unterkoskau", "tanna"), "dittersdorf-tanna": ("tanna", "willersdorf", "kaemmera")}
if __name__ == "__main__":
    P["kaemmera"] = list(fixed["kaemmera"][:2]); names = {e["id"]: e["name"] for e in gazetteer()}
    lack = [k for v in between.values() for k in v if k not in P]; print("lacking base places", lack)
    rows = [(k, *v) for k, v in fixed.items()] + [(k, *v, 3) for k, v in rule.items()] + [(k, *mid(*[b for b in v if b in P]), 3) for k, v in between.items()]
    rows.append(("wolstieg", *toward("kretzschwitz", "seligenstaedt" if "seligenstaedt" in P else "soellmnitz", .4), 3)); rows.append(("wuestenhain", *off("dorna", 45, .25), 3)); rows.append(("werteln", *off("schwaara", 110, .3), 3))
    with open(ROOT / "sources/places_extra.tsv", "w", encoding="utf8", newline="\n") as f:
        f.write("# id\tname\tlat\tlon\tprecision (1 read on a sheet, 2 near a feature on a sheet, 3 from Brückner's bearing and distance)\n")
        for k, x, y, p in rows: f.write(f"{k}\t{names[k]}\t{y:.4f}\t{x:.4f}\t{p}\n")
    print(len(rows)); print([k for k in P if "elig" in k or "kretz" in k or "koskau" in k or 'schwaara' in k])
