"""Weak training labels: ESA WorldCover 2021 warped to the work grid at half scale (used only to teach the network the map symbols)."""
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from lib import *
x0, y0 = px_merc(0, 0); dst = np.zeros((H // 2, W // 2), np.uint8); tr = from_origin(float(x0), float(y0), RES * 2, RES * 2)
for t in ("N48E009", "N48E012"):
    u = f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif"
    with rasterio.open(u) as s:
        b = s.bounds; w = from_bounds(max(b.left, 11.2), max(b.bottom, 50.25), min(b.right, 12.35), min(b.top, 51.05), s.transform).round_offsets().round_lengths()
        a = s.read(1, window=w); tmp = np.zeros_like(dst)
        reproject(a, tmp, src_transform=s.window_transform(w), src_crs=s.crs, dst_transform=tr, dst_crs="EPSG:3857", resampling=Resampling.nearest); dst[tmp > 0] = tmp[tmp > 0]
np.save(BUILD / "worldcover.npy", dst); print({int(k): int(v) for k, v in zip(*np.unique(dst, return_counts=True))})
