"""Web fonts (subset woff2) and signed-distance glyph sheets for the map labels."""
import freetype, shutil
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
from scipy.ndimage import distance_transform_edt as edt
from lib import *
F = RAW / "fonts"; OUT = SITE / "fonts"; UNI = [*range(0x20, 0x250), *range(0x2B0, 0x370), *range(0x1E00, 0x1F00), *range(0x2010, 0x2040), 0x2044, 0x20AC, *range(0x2070, 0x208F), *range(0x2150, 0x2160), 0x2190, 0x2192, 0x2212, 0x2020, 0x2022, 0x2026, 0x2032, 0x2033, 0x2640, 0x2642]
def web(src, dst):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]; o.drop_tables += ["DSIG"]; f = subset.load_font(str(src), o); s = subset.Subsetter(o); s.populate(unicodes=UNI); s.subset(f); subset.save_font(f, str(OUT / dst), o); print(dst, round((OUT / dst).stat().st_size / 1e3), "KB")
for a, b in (("OldStandard-Regular.ttf", "old-standard.woff2"), ("OldStandard-Italic.ttf", "old-standard-italic.woff2"), ("OldStandard-Bold.ttf", "old-standard-bold.woff2"), ("worksans_WorkSans_wght.ttf", "work-sans.woff2")): web(F / a, b)
shutil.copy(F / "oldstandardtt_OFL.txt", OUT / "OldStandard-OFL.txt"); shutil.copy(F / "worksans_OFL.txt", OUT / "WorkSans-OFL.txt")
v = instantiateVariableFont(TTFont(F / "worksans_WorkSans_wght.ttf"), {"wght": 500}); v.save(F / "WorkSans-500.ttf")
def vint(n):
    b = b""
    while True:
        b += bytes([n & 127 | (128 if n > 127 else 0)]); n >>= 7
        if not n: return b
zz = lambda n: vint((n << 1) ^ (n >> 31)); fld = lambda i, t: vint(i << 3 | t); blob = lambda i, b: fld(i, 2) + vint(len(b)) + b
def glyph(face, cp, K=8, B=3, S=24):
    face.load_char(chr(cp), freetype.FT_LOAD_RENDER | freetype.FT_LOAD_NO_HINTING); g = face.glyph; bm = g.bitmap; adv = round(g.advance.x / 64 / K); m = fld(1, 0) + vint(cp)
    if bm.width and bm.rows:
        a = np.array(bm.buffer, np.uint8).reshape(bm.rows, bm.pitch)[:, :bm.width] > 127; x0, y1 = g.bitmap_left, g.bitmap_top; l, t = int(np.floor(x0 / K)), int(np.ceil(y1 / K)); w = int(np.ceil((x0 + bm.width) / K)) - l; h = t - int(np.floor((y1 - bm.rows) / K)); big = np.zeros(((h + 2 * B) * K, (w + 2 * B) * K), bool); r, c = (t + B) * K - y1, x0 - (l - B) * K; big[r:r + a.shape[0], c:c + a.shape[1]] = a
        d = np.where(big, -edt(big), edt(~big)) / K; d = (d[K // 2 - 1::K, K // 2 - 1::K] + d[K // 2::K, K // 2::K]) / 2; s = np.clip(255 - 255 * (d / 8 + .25), 0, 255).astype(np.uint8)
        m += blob(2, s.tobytes()) + fld(3, 0) + vint(w) + fld(4, 0) + vint(h) + fld(5, 0) + zz(l) + fld(6, 0) + zz(t - 25)
    else: m += fld(3, 0) + vint(0) + fld(4, 0) + vint(0) + fld(5, 0) + zz(0) + fld(6, 0) + zz(0)
    return m + fld(7, 0) + vint(adv)
for src, name in (("OldStandard-Regular.ttf", "Serif"), ("OldStandard-Italic.ttf", "Serif Italic"), ("OldStandard-Bold.ttf", "Serif Bold"), ("WorkSans-500.ttf", "Sans")):
    face = freetype.Face(str(F / src)); face.set_pixel_sizes(0, 24 * 8); cm = TTFont(F / src).getBestCmap(); d = SITE / "glyphs" / name; d.mkdir(parents=True, exist_ok=True); n = 0
    for lo in (0, 256, 8192):
        rng = f"{lo}-{lo + 255}"; G = b"".join(blob(3, glyph(face, c)) for c in range(lo, lo + 256) if c in cm and c >= 32); (d / f"{rng}.pbf").write_bytes(blob(1, blob(1, name.encode()) + blob(2, rng.encode()) + G)); n += len(G)
    print(name, round(n / 1e3), "KB")
