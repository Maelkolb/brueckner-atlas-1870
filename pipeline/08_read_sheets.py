"""Read land cover from the survey sheets. A small U-Net learns the map symbols from noisy present-day labels;
two spatial folds, so that no block is ever predicted by a network that saw its labels."""
import sys, time, torch, torch.nn as nn, torch.nn.functional as F
from lib import *
fold = int(sys.argv[1]); torch.manual_seed(fold); rng = np.random.default_rng(fold); dev = "cuda"
img = cv2.imread(str(BUILD / "sheets_gray.png"), 0); src = np.load(BUILD / "sheets_src.npy") > 0
bg = cv2.resize(cv2.dilate(cv2.resize(img, None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA), np.ones((5, 5))), (0, 0), fx=1, fy=1); bg = cv2.resize(cv2.GaussianBlur(bg, (0, 0), 6), (W, H))
img = np.clip(img.astype(np.float32) / np.maximum(bg, 60), 0, 1); img = (img * 255).astype(np.uint8); del bg
wc = np.load(BUILD / "worldcover.npy"); lab = np.full(wc.shape, 255, np.uint8)
for c, v in {10: 0, 20: 0, 30: 1, 40: 2, 50: 3, 80: 4}.items(): lab[wc == c] = v
n, cc, st, _ = cv2.connectedComponentsWithStats((lab == 4).astype(np.uint8)); big = np.isin(cc, [i for i in range(1, n) if st[i, 4] > 4000]); lab[big] = 255; del cc
B = 256; by, bx = np.indices(lab.shape, sparse=True); block = ((by // B + bx // B) % 2).astype(np.uint8); lab[block == fold] = 255; lab[~src[::2, ::2]] = 255
def cb(i, o): return nn.Sequential(nn.Conv2d(i, o, 3, padding=1), nn.BatchNorm2d(o), nn.ReLU(True), nn.Conv2d(o, o, 3, padding=1), nn.BatchNorm2d(o), nn.ReLU(True))
class Net(nn.Module):
    def __init__(s, c=(12, 32, 64, 96)):
        super().__init__(); s.e = nn.ModuleList([cb(1, c[0]), cb(c[0], c[1]), cb(c[1], c[2]), cb(c[2], c[3]), cb(c[3], c[3])])
        s.d = nn.ModuleList([cb(c[3] * 2, c[2]), cb(c[2] * 2, c[1]), cb(c[1] * 2, 32)]); s.o = nn.Conv2d(32, 5, 1)
    def forward(s, x):
        h = []
        for i, e in enumerate(s.e): x = e(x if i == 0 else F.max_pool2d(x, 2)); h.append(x)
        for d, k in zip(s.d, (3, 2, 1)): x = d(torch.cat([F.interpolate(x, scale_factor=2), h[k]], 1))
        return s.o(x)
net = Net().to(dev).to(memory_format=torch.channels_last); opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-3); N, S, BS = 1000, 512, 8
sch = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, N); sc = torch.amp.GradScaler(); w = torch.tensor([1., 1.3, 1., 1.5, 3.], device=dev)
ok = np.argwhere(cv2.resize((lab != 255).astype(np.uint8), None, fx=1 / 64, fy=1 / 64, interpolation=cv2.INTER_AREA) > 0) * 128; t0 = time.time()
for it in range(N):
    X, Y = [], []
    for r, c in ok[rng.integers(len(ok), size=BS)]:
        r = int(np.clip(r - rng.integers(384), 0, H - S)) // 2 * 2; c = int(np.clip(c - rng.integers(384), 0, W - S)) // 2 * 2
        x, y = img[r:r + S, c:c + S], lab[r // 2:(r + S) // 2, c // 2:(c + S) // 2]; k, f = rng.integers(4), rng.integers(2)
        if f: x, y = x[:, ::-1], y[:, ::-1]
        X.append(np.rot90(x, k).copy()); Y.append(np.rot90(y, k).copy())
    x = torch.from_numpy(np.stack(X)).to(dev).float()[:, None] / 255; y = torch.from_numpy(np.stack(Y)).to(dev).long()
    x = (1 - (1 - x) * torch.empty(BS, 1, 1, 1, device=dev).uniform_(.6, 1.4)).clamp(0, 1) * 2 - 1
    with torch.autocast("cuda"):
        p = net(x).float().softmax(1); m = y != 255; yy = y.clamp(max=4); q = p.gather(1, yy[:, None])[:, 0].clamp(1e-6)
        loss = (((1 - q ** .6) / .6) * w[yy] * m).sum() / m.sum().clamp(min=1)
    opt.zero_grad(); sc.scale(loss).backward(); sc.step(opt); sc.update(); sch.step()
    if it % 200 == 0: print(it, round(loss.item(), 3), round(time.time() - t0), "s", flush=True)
torch.save(net.state_dict(), BUILD / f"net{fold}.pt"); net.eval(); out = np.zeros((5, H // 4, W // 4), np.uint8); P, T = 128, 1024
with torch.no_grad(), torch.autocast("cuda"):
    for r in range(0, H, T):
        for c in range(0, W, T):
            if not src[r:r + T, c:c + T].any(): continue
            z = np.full((T + 2 * P, T + 2 * P), 255, np.uint8); a, b, d, e = max(r - P, 0), min(r + T + P, H), max(c - P, 0), min(c + T + P, W); z[a - r + P:b - r + P, d - c + P:e - c + P] = img[a:b, d:e]
            p = F.avg_pool2d(net(torch.from_numpy(z).to(dev).float()[None, None] / 127.5 - 1).float().softmax(1), 2)[0, :, P // 4:-P // 4, P // 4:-P // 4]
            out[:, r // 4:(r + T) // 4, c // 4:(c + T) // 4] = (p * 255).byte().cpu().numpy()[:, :H // 4 - r // 4, :W // 4 - c // 4]
np.save(BUILD / f"cover{fold}.npy", out); print("done", round(time.time() - t0), "s")
