"""Mosaic the cached sheets onto the work grid: early editions first, later ones fill what is blank."""
import sys, io
from PIL import Image
from lib import *
def sheet(name, z=15):
    s = 2 ** (Z - z); h, w = H // s, W // s; im = np.full((h, w, 3), 255, np.uint8); al = np.zeros((h, w), np.uint8)
    for f in (RAW / "sheets" / name).glob(f"{z}_*.png"):
        if f.stat().st_size == 0: continue
        _, x, y = f.stem.split("_"); cx, cy = int(x) * 256 - X0 * 256 // s, int(y) * 256 - Y0 * 256 // s
        if cx < 0 or cy < 0 or cx >= w or cy >= h: continue
        a = np.array(Image.open(f).convert("RGBA")); im[cy:cy + 256, cx:cx + 256] = a[..., :3]; al[cy:cy + 256, cx:cx + 256] = a[..., 3]
    return im, al
if __name__ == "__main__":
    P = "mtb_df_dk_0010001_"; order = [P + s for s in "5038_1873 5236_1873 5238_1873 5534_1873 5536_1873 5037_1908 5039_1912 5137_1912 5138_1912 5139_1918 5237_1908 5335_1905 5336_1919 5337_1919 5338_1919 5434_1907 5435_1933 5436_1905 5437_1921 5535_1929 5537_1908".split()]
    out = np.full((H, W), 255, np.uint8); src = np.zeros((H, W), np.uint8)
    for i, n in enumerate(order, 1):
        im, al = sheet(n); g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY); m = (al > 200) & (src == 0); out[m] = g[m]; src[m] = i
        print(n, int(m.sum() * 9.2 / 1e6), "km2", "paper", int(np.percentile(g[m], 60)) if m.any() else None)
    cv2.imwrite(str(BUILD / "sheets_gray.png"), out, [cv2.IMWRITE_PNG_COMPRESSION, 1]); np.save(BUILD / "sheets_src.npy", src)
    cv2.imwrite(str(BUILD / "sheets_small.jpg"), cv2.resize(out, None, fx=.06, fy=.06, interpolation=cv2.INTER_AREA))
