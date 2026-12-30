"""A road of stars that comes toward the viewer, with planets."""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *

W, H = 1400, 2300
b = grad(W, H, [(0, "#070826"), (0.5, "#1a1460"), (1, "#2a1a78")])
y, x = np.mgrid[0:H, 0:W].astype(F)
for sd, c, k in ((3, "#5a4af0", 0.8), (7, "#e858b0", 0.55), (12, "#2ac8e8", 0.45), (19, "#ff9a5a", 0.30)):
    n = fnoise(H, W, 520, sd, 6)
    screen(b, c, np.clip((n - 0.50) * 3.4, 0, 1) ** 1.4 * k)
stars(b, 1500, 1.4, 4)
# the road of stars: an S that comes toward us
t = np.linspace(0, 1, 260)
cx = 700 + np.sin(t * 4.4 - 0.5) * 420 * (1 - t * 0.55) + 90 * (1 - t)
cy = 560 + (H - 420) * t**1.45
wd = 26 + 430 * t**1.6
L = np.stack([cx - wd, cy], 1)
R = np.stack([cx + wd, cy], 1)
poly = np.concatenate([L, R[::-1]])
m = np.zeros((H, W), F)
cv2.fillPoly(m, [(poly * 8).astype(np.int32)], 1.0, cv2.LINE_AA, 3)
gl = cv2.GaussianBlur(m, (0, 0), 46)
screen(b, "#9a7aff", gl * 0.65)
n = fnoise(H, W, 60, 5, 5, ax=1.8)
road = hx("#3a2a9a") * (1 - n[..., None]) + hx("#c8a8ff") * n[..., None]
b[:] = b * (1 - m[..., None] * 0.82) + road * m[..., None] * 0.82
sp = np.random.default_rng(3)
q = np.zeros((H, W), F)
for i in range(4200):
    k = sp.random()
    j = int(k**0.8 * 259)
    u = (sp.random() * 2 - 1) * 0.95
    X = cx[j] + u * wd[j]
    Y = cy[j] + (sp.random() - 0.5) * 20
    cv2.circle(
        q,
        (int(X * 8), int(Y * 8)),
        int((0.8 + 3.2 * t[j] * sp.random()) * 8),
        float(0.4 + 0.6 * sp.random()),
        -1,
        cv2.LINE_AA,
        3,
    )
screen(b, "#fff4d8", np.clip(q + cv2.GaussianBlur(q, (0, 0), 4) * 1.6, 0, 1))
for S_ in (L, R):
    cv2.polylines(q * 0, [S_.astype(np.int32)], False, 1.0, 3)
    e = np.zeros((H, W), F)
    cv2.polylines(e, [(S_ * 8).astype(np.int32)], False, 1.0, 6, cv2.LINE_AA, 3)
    screen(b, "#ffd87a", np.clip(e + cv2.GaussianBlur(e, (0, 0), 10) * 3, 0, 1))


def planet(px, py, R, c0, c1, c2, ring=None):
    d = np.hypot(x - px, y - py)
    m = np.clip(R - d + 0.5, 0, 1)
    nx, ny = (x - px) / R, (y - py) / R
    nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
    li = np.clip(-0.5 * nx - 0.55 * ny + 0.67 * nz, 0, 1)
    bd = np.sin(ny * 9 + fnoise(H, W, 90, int(R), 4) * 5) * 0.5 + 0.5
    c = (hx(c1) * (1 - bd[..., None]) + hx(c2) * bd[..., None]) * (li[..., None] * 1.15) + hx(c0) * (
        1 - li[..., None]
    ) * 0.6
    screen(b, c1, np.clip(1 - (d - R) / (R * 0.7), 0, 1) ** 2 * 0.5 * (d > R))
    b[:] = b * (1 - m[..., None]) + c * m[..., None]
    if ring:
        ca, sa = np.cos(-0.35), np.sin(-0.35)
        u = (x - px) * ca + (y - py) * sa
        v = -(x - px) * sa + (y - py) * ca
        rr = np.hypot(u, v / 0.26) / R
        k = np.clip(1 - np.abs(rr - 1.72) / 0.34, 0, 1) ** 0.5 * (0.55 + 0.45 * np.sin(rr * 34))
        k *= (v > 0) | (d > R)
        b[:] = b * (1 - k[..., None] * 0.85) + hx(ring) * k[..., None] * 0.85


planet(230, 520, 120, "#3a1450", "#e8703a", "#ffd08a", "#ffe0b0")
planet(1190, 300, 74, "#14305a", "#3fa8e8", "#c0f0ff")
planet(1240, 1010, 46, "#4a1040", "#e84a8a", "#ffb0d0")
b = finish(b, 0.1)
save(b, "starroad")
