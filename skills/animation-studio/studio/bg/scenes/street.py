"""An old shopping street: bay windows, jars on the shelves, striped awnings, stone floor."""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *

W, H = 1400, 2300
b = grad(W, H, [(0, "#3f8fe8"), (0.30, "#a8d8ff"), (0.5, "#fff0d8"), (1, "#fff0d8")])
clouds(b, 60, 560, 8, "#ffffff", "#fff4ec", "#a8c0ec", 0.52, 260, (-0.5, -0.8), 1.0)
s = Rel(W, 2000, 2, 9)
r = np.random.default_rng(3)
yb = 1560
B = [
    (-20, 372, "#f0b070", "#c8583a", 260),
    (372, 1028, "#f8e0b8", "#e07a4a", 170),
    (1028, 1420, "#e8a0a0", "#a8486a", 300),
]
for bi, (x0, x1, c, c2, yt) in enumerate(B):
    s.box(x0, yt + 330, x1, yb, 20, 2, c)
    w = x1 - x0
    y = yt + 700
    # first floor with bay windows
    n = 2 if bi != 1 else 3
    for i in range(n):
        x = x0 + (i + 0.5) * w / n
        ww = w / n * 0.66
        s.box(x - ww / 2, y - 250, x + ww / 2, y - 20, 40, 4, c2)
        arch(
            s,
            x,
            y - 150,
            ww * 0.60,
            46,
            y - 70,
            40,
            c2,
            7,
            -40,
            8,
            6,
            "#fff0d8",
            0.14,
            "#ffe0a0" if (i + bi) % 2 else "#5a7a9a",
        )
        s.jaali(x - ww * 0.42, y - 64, x + ww * 0.42, y - 26, 16, 44, 8)
        y3 = eave(s, x - ww / 2, x + ww / 2, y - 244, 34, 44, c, 12)
        phams(s, x, y3 + 3, ww * 1.02, ww * 0.62, 38, c2, 4, "#f0b444")
        for q in (-1, 1):
            s.poly([(x + q * ww * 0.36, y - 20), (x + q * ww * 0.22, y - 20), (x + q * ww * 0.22, y + 22)], 36, 3, c2)
    yy = eave(s, x0 + 4, x1 - 4, yt + 340, 54, 30, c2, 14)
    s.box(x0 + 10, yy - 36, x1 - 10, yy + 2, 24, 2, c)
    s.jaali(x0 + 20, yy - 32, x1 - 20, yy - 4, 22, 24, 8)
    s.box(x0 + 6, y + 36, x1 - 6, y + 60, 34, 3, c2)
    s.scroll(x0 + 10, x1 - 10, y + 48, 10, 44, 34, 2.4, 4, "#f0b444")
    # the shop opening
    s.box(x0 + 22, y + 170, x1 - 22, yb - 6, -60, 0, "#6a3a2a", mode="set")
    J = ["#e8503a", "#ffc23a", "#5fbf5a", "#f0f0e0", "#e88a2a", "#c83a6a", "#8fd0e8"]
    for k in range(4):
        ys = y + 262 + k * 92
        s.box(x0 + 22, ys, x1 - 22, ys + 10, -20, 2, "#a8683a")
        q = x0 + 40
        while q < x1 - 60:
            j = J[r.integers(7)]
            h = 50 + r.random() * 18
            R = 15 + r.random() * 6
            if r.random() < 0.75:
                s.lathe(
                    q + R,
                    [
                        (ys - h, R * 0.7),
                        (ys - h + 9, R * 0.72),
                        (ys - h + 10, R * 0.5),
                        (ys - h + 15, R),
                        (ys - 6, R),
                        (ys, R * 0.9),
                    ],
                    -52,
                    1,
                    j,
                    gl=0.7,
                )
                s.lathe(q + R, [(ys - h - 2, R * 0.74), (ys - h + 9, R * 0.74)], -50, 1, "#c8a050")
                q += 2 * R + 5
            else:
                s.box(q, ys - h * 0.8, q + 34, ys, -34, 2, j)
                s.box(q + 4, ys - h * 0.56, q + 30, ys - h * 0.3, -32, 1, "#fff6e0")
                q += 40
    # counter and open sacks
    s.box(x0 + 30, yb - 150, x1 - 30, yb, 24, 4, "#a8683a")
    s.diamonds(x0 + 40, x1 - 40, yb - 128, yb - 22, 5 if bi == 1 else 3, 24, 5, "#c88a4a")
    s.box(x0 + 22, yb - 164, x1 - 22, yb - 146, 40, 3, "#d8a060")
s.box(-20, yb - 8, W + 20, yb + 44, 60, 4, "#c8a888")
s.weather(0.09, 0.35, 0.26, 3)
s.shade(
    sun=(-0.58, -0.58, 0.58),
    sunc="#fff0d0",
    si=2.1,
    sky="#a0c8ff",
    ski=0.68,
    bnc="#ffc890",
    bi=0.5,
    shl=90,
    lamps=[
        (180, 1240, 60, 420, "#ffcf7a", 1.5),
        (700, 1240, 60, 560, "#ffcf7a", 1.8),
        (1220, 1240, 60, 420, "#ffcf7a", 1.5),
    ],
)
over(b, s.img(1.03, 1.03, 1.08), 0, 90)
# striped awnings
g = np.zeros((H, W, 4), F)
for x0, x1, y, c in ((0, 360, 1010, "#3f9a8a"), (384, 1016, 920, "#e0483a"), (1040, 1400, 1050, "#e8a02a")):
    n = int((x1 - x0) / 42)
    w = (x1 - x0) / n
    for i in range(n):
        a, e = x0 + i * w, x0 + (i + 1) * w
        m = (x0 + x1) / 2
        f = lambda q: m + (q - m) * 1.07
        cc = hx(c) if i % 2 else hx("#fff4e0")
        cv2.fillPoly(
            g,
            [np.array([[a, y], [e, y], [f(e), y + 120], [f(a), y + 120]], np.int32)],
            tuple(float(v) for v in cc * (1.0 if i % 2 else 0.97)) + (1.0,),
            cv2.LINE_AA,
        )
        cv2.ellipse(
            g,
            (int((f(a) + f(e)) / 2), y + 120),
            (int(w * 0.535), 24),
            0,
            0,
            180,
            tuple(float(v) for v in cc * 0.90) + (1.0,),
            -1,
            cv2.LINE_AA,
        )
sh = np.dstack([np.zeros((H, W, 3), F), g[..., 3] * 0.45])
over(b, cv2.GaussianBlur(sh, (0, 0), 16), 14, 46)
gg = g.copy()
yy = np.arange(H)[:, None, None]
over(b, gg)
t = tiles(10, "#d8c0a0", "#b89878", "#8a6a58", 1500, 4, False)
floor(t, W, 1690, H, b, 700, 1.0, 1.0)
b[1690:1730] *= np.linspace(0.66, 1, 40)[:, None, None]
b = finish(b)
save(b, "street")
