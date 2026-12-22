import sys, json
from lib import *
def ds(f, n): d = load(ED / f"analyses/{f}.json")["datasets"]; x = d[n] if isinstance(d, dict) else next(q for q in d if q["name"] == n); return [dict(zip([c["name"] for c in x["columns"]], r)) for r in x["rows"]]
if __name__ == "__main__":
    for a in sys.argv[1:]:
        f, n, *c = a.split(":"); print("==", a)
        for r in ds(f, n)[:int(c[1]) if len(c) > 1 else 400]: print(json.dumps([r[k] for k in c[0].split(",")] if c and c[0] else list(r.values()), ensure_ascii=False)[:520])
