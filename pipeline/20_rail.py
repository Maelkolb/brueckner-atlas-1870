"""The two railways open in 1870 (Brückner p. 262), Weißenfels–Gera 1859 and Gößnitz–Gera 1865, and the line to Eichicht then being built."""
import pickle
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
from lib import *
from shapely.geometry import LineString
from importlib import import_module
v = import_module("19_vectors"); osm = pickle.load(open(BUILD / "osm.pkl", "rb")); E = {}; ID = {}
for n, k, c in osm["rail"]:
    if k not in ("rail", "disused", "abandoned"): continue
    for a, b in zip(c, c[1:]):
        a, b = tuple(np.round(a, 6)), tuple(np.round(b, 6)); E[ID.setdefault(a, len(ID)), ID.setdefault(b, len(ID))] = math.hypot((a[0] - b[0]) * 70.6, (a[1] - b[1]) * 111.2) * (1 if k == "rail" else 1.3) + 1e-9
N = np.array(list(ID)); r, c = np.array(list(E)).T; G = coo_matrix((list(E.values()), (r, c)), (len(N), len(N))).tocsr(); _, cc = connected_components(G, directed=False); big = np.flatnonzero(cc == np.bincount(cc).argmax())
def route(pts):
    q = [big[np.argmin((((N[big] - p) * (.63, 1)) ** 2).sum(1))] for p in pts]; out = []
    for a, b in zip(q, q[1:]):
        _, pre = dijkstra(G, directed=False, indices=a, return_predecessors=True); p = [b]
        while p[-1] != a: p.append(pre[p[-1]])
        out += p[::-1][1 if out else 0:]
    return LineString(np.stack(ll_merc(*N[out].T), 1))
R_ = {"wg": [(11.985, 51.0), (12.018, 50.938), (12.046, 50.915), (12.0765, 50.883)], "gg": [(12.0765, 50.883), (12.0815, 50.866), (12.185, 50.859), (12.295, 50.885)], "ge": [(12.0815, 50.866), (12.068, 50.815), (12.055, 50.775), (11.87, 50.735), (11.72, 50.725), (11.60, 50.70)]}
F = []
for k, p in R_.items(): l = route(p); print(k, round(l.length * .632 / 1000, 1), "km"); F.append(v.feat(l.simplify(6), k=k, open=k != "ge", year={"wg": 1859, "gg": 1865, "ge": 1871}[k]))
v.save("rails", F)
