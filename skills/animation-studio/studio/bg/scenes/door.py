"""A front door, close: carved wood, white wall paintings, marigolds, a flower carpet."""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *

W, H = 1400, 2300
s = Rel(W, H, 2, 9)
wl = "#f4c07a"
wd = "#8a4626"
wd2 = "#a85c34"
au = "#f0b444"
s.box(0, 0, W, H, 0, 0, wl)


def warli(x, y, k, sd=1):  # little white dancers
    c = "#fff6e4"
    s.poly([(x - 13 * k, y - 52 * k), (x + 13 * k, y - 52 * k), (x, y - 30 * k)], 1.5, 0.5, c)
    s.poly([(x - 10 * k, y - 10 * k), (x + 10 * k, y - 10 * k), (x, y - 31 * k)], 1.5, 0.5, c)
    s.bead(x, y - 60 * k, 6 * k, 1, 0.3, c)
    for a, b_, q, e in ((-13, -52, -28, -66 * 1.0), (13, -52, 28, -40), (-6, -10, -14, 10), (6, -10, 16, 8)):
        s.cap(x + a * k * sd, y + b_ * k, x + q * k * sd, y + e * k, 1.8 * k, 1.8 * k, 1, 0.3, c)


for i in range(4):
    warli(80 + i * 62, 900, 0.9, 1 if i % 2 else -1)
    warli(1140 + i * 62, 900, 0.9, 1 if i % 2 else -1)
    warli(80 + i * 62, 1160, 0.9, -1 if i % 2 else 1)
    warli(1140 + i * 62, 1160, 0.9, -1 if i % 2 else 1)
for x in (150, 1240):
    for k in range(20):
        a = k / 20 * 2 * np.pi
        s.cap(
            x + np.cos(a) * 36,
            660 + np.sin(a) * 36,
            x + np.cos(a) * (74 if k % 2 else 58),
            660 + np.sin(a) * (74 if k % 2 else 58),
            3.6,
            1,
            1,
            0.4,
            "#fff6e4",
        )
    s.ring(x, 660, 30, 3, 1, 0.6, "#fff6e4")
    s.ring(x, 660, 16, 3, 1, 0.6, "#e0483a")
s.box(0, 1240, W, 1262, 5, 2, "#e0583a")
s.petals(0, W, 1262, 1296, 46, 4, 4, False, "#fff0dc")
s.box(0, 1296, W, 1760, 5, 2, "#c8543a")
X0, X1, Y0 = 390, 1010, 640
for o, z, cc in ((0, 40, wd2), (40, 54, wd), (84, 40, au), (104, 46, wd2)):
    s.box(X0 - o - 40, Y0 - o - 40, X1 + o + 40, Y0 - o, z, 4, cc)
    s.box(X0 - o - 40, Y0 - o - 40, X0 - o, 1760, z, 4, cc)
    s.box(X1 + o, Y0 - o - 40, X1 + o + 40, 1760, z, 4, cc)
for sg, x in ((-1, X0 - 60), (1, X1 + 60)):
    for i in range(13):
        s.ring(x, Y0 + 20 + i * 86, 13, 4, 52, 1, au)
        s.bead(x, Y0 + 20 + i * 86, 8, 52, 1, "#c83a4a")
y = eave(s, X0 - 150, X1 + 150, Y0 - 140, 90, 50, wd, 24, None, au)
s.box(620, y - 120, 780, y + 4, 60, 4, wd2)
arch(s, 700, y - 50, 100, 40, y - 8, 60, wd2, 0, -26, 8, 6, au, 0.1, "#7a1c34")
for sg in (-1, 1):
    elephant(s, 700 + sg * 190, y + 2, 110, 50, -sg, wd2)
for d, x0 in ((-1, X0), (1, 700)):  # the two leaves stand closed
    w = 310
    s.box(x0 + 2, Y0, x0 + w - 2, 1760, 6, 3, wd2, mode="set")
    for k in range(4):
        ya = Y0 + 30 + k * 276
        s.box(x0 + 26, ya, x0 + w - 26, ya + 248, 16, 4, wd)
        s.box(x0 + 42, ya + 16, x0 + w - 42, ya + 232, 2, 3, wd2, mode="set")
        cx, cy = x0 + w / 2, ya + 124
        for j in range(12):
            a = j / 12 * 2 * np.pi
            s.cap(
                cx + np.cos(a) * 24,
                cy + np.sin(a) * 24,
                cx + np.cos(a) * 72,
                cy + np.sin(a) * 72,
                11,
                4,
                6,
                1,
                "#c8783a",
            )
        s.bead(cx, cy, 22, 8, 1, au, gl=0.6)
        s.ring(cx, cy, 28, 4, 8, 1, au)
    for k in range(18):
        s.bead(
            x0 + w - 13 if d < 0 else x0 + 13,
            Y0 + 30 + k * 62,
            6,
            8,
            1,
            au,
            gl=0.6,
        )
for sg in (-1, 1):
    s.ring(700 + sg * 34, 1240, 24, 6, 14, 1, au, gl=0.8)
    s.bead(700 + sg * 34, 1214, 12, 14, 1, au, gl=0.8)
s.box(X0 - 150, 1740, X1 + 150, 1790, 90, 5, "#e8dccc")
s.box(X0 - 210, 1790, X1 + 210, 1860, 130, 5, "#d8c8b4")
s.weather(0.07, 0.3, 0.18, 3)
s.shade(
    sun=(-0.45, -0.62, 0.64),
    sunc="#fff0d4",
    si=1.75,
    sky="#b8c8ff",
    ski=0.6,
    bnc="#ffb880",
    bi=0.55,
    shl=80,
    spec=0.16,
    lamps=[(300, 1500, 220, 560, "#ffc060", 0.9), (1100, 1500, 220, 560, "#ffc060", 0.9)],
)
b = rgbf(s.img(1.02, 1.03, 1.07))
t = tiles(8, "#e8c8a0", "#c89a74", "#a85a48", 1500, 4, False)
floor(t, W, 1850, H, b, 700, 1.0, 1.0)
b[1850:1890] *= np.linspace(0.62, 1, 40)[:, None, None]
rn = np.zeros((1000, 1000, 4), F)
for k, (R, n, c) in enumerate(
    (
        (470, 24, "#ff5a8a"),
        (400, 24, "#ffc23a"),
        (330, 16, "#3fa8d8"),
        (255, 16, "#ffffff"),
        (190, 12, "#ff8a2a"),
        (120, 8, "#8f5ad0"),
        (60, 8, "#ffd24a"),
    )
):
    for i in range(n):
        a = i / n * 2 * np.pi + (k % 2) * np.pi / n
        p = [
            (500 + np.cos(a + da) * R * q, 500 + np.sin(a + da) * R * q)
            for da, q in (
                (-np.pi / n * 0.95, 0.76),
                (-np.pi / n * 0.55, 0.94),
                (0, 1.0),
                (np.pi / n * 0.55, 0.94),
                (np.pi / n * 0.95, 0.76),
                (0, 0.66),
            )
        ]
        cv2.fillPoly(
            rn, [(np.array(p) * 8).astype(np.int32)], tuple(float(v) for v in hx(c)) + (0.95,), cv2.LINE_AA, 3
        )
        cv2.polylines(rn, [(np.array(p) * 8).astype(np.int32)], True, (1.0, 1.0, 1.0, 1.0), 4, cv2.LINE_AA, 3)
n = fnoise(1000, 1000, 4, 3, 2)[..., None]
rn[..., :3] *= 0.86 + 0.28 * n
M = cv2.getPerspectiveTransform(
    np.float32([[0, 0], [1000, 0], [1000, 1000], [0, 1000]]),
    np.float32([[430, 1880], [970, 1880], [1130, 2220], [270, 2220]]),
)
q = cv2.warpPerspective(rn, M, (W, H), flags=cv2.INTER_AREA)
b = b * (1 - q[..., 3:]) + q[..., :3]
g = np.zeros((H, W, 4), F)
garland(
    g,
    [(X0 - 60 + (X1 - X0 + 120) * u, Y0 - 30 + abs(np.sin(np.pi * u * 4)) * 54) for u in np.linspace(0, 1, 160)],
    17,
    4,
)
for i in range(5):
    x = X0 - 60 + (X1 - X0 + 120) * i / 4
    garland(g, [(x, Y0 - 30), (x, Y0 + 90 if i in (1, 2, 3) else Y0 + 330)], 15, i)
for i in range(16):  # mango leaves
    x = X0 - 40 + (X1 - X0 + 80) * (i + 0.5) / 16
    cv2.ellipse(
        g,
        (int(x), Y0 + 52),
        (9, 34),
        0,
        0,
        360,
        tuple(float(v) for v in hx("#3f9a3f" if i % 2 else "#5ab84a")) + (1.0,),
        -1,
        cv2.LINE_AA,
    )
    cv2.line(g, (int(x), Y0 + 20), (int(x), Y0 + 84), (0.8, 0.95, 0.6, 1.0), 1, cv2.LINE_AA)
sh = np.dstack([np.zeros((H, W, 3), F), g[..., 3] * 0.42])
over(b, cv2.GaussianBlur(sh, (0, 0), 8), 12, 20)
over(b, g)
b = finish(b)
save(b, "door")
