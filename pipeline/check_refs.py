"""Every page reference used by the atlas must exist, with its block, in the digital edition."""
import json, re, sys
from pathlib import Path
root = Path(__file__).resolve().parents[1]; ED = root.parent / "reuss-edition/site/seite"; refs = {}
def walk(o, where):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ("pg", "pr") and isinstance(v, str): refs.setdefault(v, where)
            elif k == "px":
                for r in v: refs.setdefault(r, where)
            else: walk(v, where)
    elif isinstance(o, list):
        for v in o: walk(v, where)
    elif isinstance(o, str):
        for r in re.findall(r"\[\[(\d[^\]]*)\]\]", o): refs.setdefault(r, where)
for f in ("themes", "sheets", "places"): walk(json.loads((root / f"site/data/{f}.json").read_text("utf8")), f)
for f in (root / "site/js").glob("*.js"):
    t = f.read_text("utf8")
    for r in re.findall(r"\[\[(\d[^\]$ ]*)\]\]", t) + re.findall(r"\bref\('([^']+)'\)", t): refs.setdefault(r, f.name)
pages, bad = {}, []
for r, w in refs.items():
    p, _, b = r.partition("#")
    if p not in pages: q = ED / f"{p}.html"; pages[p] = q.read_text("utf8") if q.exists() else None
    if pages[p] is None or (b and f'id="{b}"' not in pages[p]): bad.append((r, w))
print(len(refs), "references,", len(pages), "pages, missing:", bad); sys.exit(bool(bad))
