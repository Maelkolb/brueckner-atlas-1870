"""Crop the survey mosaic with a lon/lat graticule: crop.py w s e n out [scale]"""
import sys
from lib import *
w, s, e, n = map(float, sys.argv[1:5]); k = float(sys.argv[6]) if len(sys.argv) > 6 else 1; im = cv2.imread(str(BUILD / "sheets_gray.png"), 0)
x0, y0 = map(int, merc_px(*ll_merc(w, n))); x1, y1 = map(int, merc_px(*ll_merc(e, s))); c = cv2.cvtColor(cv2.resize(im[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC), cv2.COLOR_GRAY2BGR)
st = .01
for i in range(int(w / st), int(e / st) + 2):
    x = int((merc_px(*ll_merc(i * st, n))[0] - x0) * k); cv2.line(c, (x, 0), (x, c.shape[0]), (200, 80, 0), 1); cv2.putText(c, f"{i*st:.2f}", (x + 3, 14), 0, .5, (0, 0, 220), 1, cv2.LINE_AA)
for i in range(int(s / st), int(n / st) + 2):
    y = int((merc_px(*ll_merc(w, i * st))[1] - y0) * k); cv2.line(c, (0, y), (c.shape[1], y), (200, 80, 0), 1); cv2.putText(c, f"{i*st:.2f}", (3, y - 4), 0, .5, (0, 0, 220), 1, cv2.LINE_AA)
cv2.imwrite(sys.argv[5], c); print(c.shape)
