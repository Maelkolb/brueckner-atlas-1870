"""Take streets, house platforms and sports grounds out of the relief under today's built-up land, keeping the hill shapes."""
import shutil, time
from lib import *
t0 = time.time(); keep = BUILD / "dem0.npy"
if not keep.exists(): shutil.copy(BUILD / "dem.npy", keep)
D = np.load(keep); wc = np.load(BUILD / "worldcover.npy") == 50
m = cv2.resize(wc.astype(np.float32), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); m = (m > .3).astype(np.uint8)
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, disc(1)); m = cv2.morphologyEx(np.pad(m, 20), cv2.MORPH_CLOSE, disc(8))[20:-20, 20:-20]; m = cv2.dilate(m, disc(2))
f = np.clip(cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (D.shape[1], D.shape[0]), interpolation=cv2.INTER_LINEAR), (0, 0), 6), 0, 1)
s = D
for _ in range(2): s = cv2.GaussianBlur(s, (0, 0), 8)
np.save(BUILD / "dem.npy", (D * (1 - f) + s * f).astype(np.float32)); print("smoothed", round(float(m.mean()) * 100, 1), "% of the sheet", round(time.time() - t0), "s")
