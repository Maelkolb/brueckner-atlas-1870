import csv, json, re
from pathlib import Path
from page import blocks
root = Path(__file__).resolve().parents[1]
themes = root / "site/data/themes.json"
T = json.loads(themes.read_text("utf8")); known = {f["properties"]["id"] for f in json.loads((root / "site/data/places.json").read_text("utf8"))["features"]}
flat = lambda t: re.sub(r"\s+", " ", t.replace("„", '"').replace("“", '"').replace("”", '"'))
rows = []
for r in csv.DictReader((root / "sources/legends.tsv").open(encoding="utf8"), delimiter="\t", quoting=csv.QUOTE_NONE):
    page, block = r["pg"].split("#"); text = flat(dict(blocks(page))[block])
    if flat(r["quote"]).rstrip(".") not in text: print("not verbatim:", r["place"], r["pg"])
    if r["place"] not in known: print("no place:", r["place"])
    rows.append(dict(id=r["place"], k=r["k"], de=r["de"], en=r["en"], q=r["quote"], t=r["english"], pg=r["pg"]))
for no, de, en in ((5, "Hasel, Elling", "Hasel (Cyprinus dobula)"), (21, "Zährde", "Vimba bream")):
    for f in T["fish"]:
        if f["no"] == no: f["de"], f["en"] = de, en
for key in ("flora", "fauna", "trees", "fish"):
    for f in T[key]:
        for l in ("de", "en"):
            if f.get(l): f[l] = f[l][0].upper() + f[l][1:]
twins = {}
for f in list(T["flora"]):
    if f["la"] in twins: twins[f["la"]]["at"] += [k for k in f["at"] if k not in twins[f["la"]]["at"]]; T["flora"].remove(f)
    else: twins[f["la"]] = f
for rowset in T.values():
    for r in rowset.values() if isinstance(rowset, dict) else rowset:
        if isinstance(r.get("pg"), str): r["pg"] = re.sub(r"^S\. (\d+) (?=b)", r"\1#", r["pg"])
for f in T["fauna"]:
    for l in ("td", "te"):
        if f.get(l): f[l] = re.sub(r"(?:S|p)\. (\d+) (b\d+)", r"[[\1#\2]]", f[l])
for key in ("mines", "resources", "stations", "birds", "change", "teachers", "heights"): T.pop(key, None)
T["legends"] = rows; themes.write_text(json.dumps(T, ensure_ascii=False, separators=(",", ":")), "utf8"); print(len(rows), "legends")
places = root / "site/data/places.json"; sheets = json.loads((root / "site/data/sheets.json").read_text("utf8")); P = json.loads(places.read_text("utf8")); n = 0
for f in P["features"]:
    said = sheets.get(f["properties"]["id"], {}).get("dia"); f["properties"].pop("di", None)
    if not said: continue
    first = re.split(r",| oder | und | auch |;|\(", said)[0].strip(); f["properties"]["di"] = re.sub(r"^(die|in der|im|der|das) ", "", first).strip(" .“„\"'") if first else None; n += 1
places.write_text(json.dumps(P, ensure_ascii=False, separators=(",", ":")), "utf8"); print(n, "spoken names")
rails = root / "site/data/rails.json"; R = json.loads(rails.read_text("utf8"))
for f in R["features"]:
    if not f["properties"]["open"]: f["properties"].pop("year", None)
rails.write_text(json.dumps(R, ensure_ascii=False, separators=(",", ":")), "utf8")
