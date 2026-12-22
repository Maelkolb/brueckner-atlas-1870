import json, sys, glob
from pathlib import Path
PAGES = Path(__file__).resolve().parents[2] / "reuss-edition/data/pages"
INDEX = {}
for f in sorted(PAGES.glob("*.json")):
    d = json.loads(f.read_text("utf8")); INDEX.setdefault(str(d["label"]), d)
def blocks(label):
    for b in INDEX[str(label)]["blocks"]:
        t = b.get("text") or b.get("html") or " ".join(l.get("text", "") if isinstance(l, dict) else str(l) for l in b.get("lines", []))
        yield b.get("id"), t
if __name__ == "__main__":
    cut = int(sys.argv[1])
    for a in sys.argv[2:]:
        lo, _, hi = a.partition("-")
        for p in range(int(lo), int(hi or lo) + 1):
            for i, t in blocks(p): print(f"[{p}#{i}]", t[:cut])
