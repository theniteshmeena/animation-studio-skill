"""A living room with carved pillars, a painted wall, a window seat with a view, a carpet."""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *

W, H = 1400, 2300
s = Rel(W, H, 2, 9)
wl = "#f2b27a"
wd = "#8a4a2a"
wd2 = "#a8623a"
au = "#f0b444"
tq = "#2f9a94"
s.box(0, 0, W, H, 0, 0, wl)
s.box(0, 1330, W, 1700, 2, 1, "#c85a4a")
s.box(0, 1318, W, 1336, 12, 3, wd2)
s.diamonds(0, W, 1400, 1640, 9, 3, 4, "#e87a5a")
# great window: three carved arches with a view (cut through)
for i, x in enumerate((420, 700, 980)):
    P = archpath(x, 760, 220 if i != 1 else 250, 120, 7, 0.14)
    w = 110 if i != 1 else 125
    pts = P + [(x + w, 1290), (x - w, 1290)]
    s.poly(pts, -1e4 + 1, 0, mode="cut")
    rimc_(s, pts + [pts[0]], 14, 12, wd2)
    rimc_(s, archpath(x, 760, (220 if i != 1 else 250) + 44, 146, 0, 0.14), 9, 7, au)
s.H[s.H < -5000] = -1e4
for x in (284, 563, 837, 1116):
    pillar(s, x, 560, 1322, 34, 16, wd, 0, wd2)
y = eave(s, 250, 1150, 566, 70, 18, wd2, 24, None, au)
s.box(230, 1290, 1170, 1326, 40, 4, wd2)
s.petals(230, 1170, 1326, 1360, 34, 30, 7, False, wd, tip=1)
for i in range(9):
    s.gavs(250 + i * 100, 350 + i * 100, y + 2, 70, 1, 16, 7, wd, au)


# painted medallions on the wall
def mandala(x, y, R):
    for rr_, n, c in ((1.0, 18, tq), (0.74, 14, "#d84a6a"), (0.48, 10, au)):
        for k in range(n):
            a = k / n * 2 * np.pi
            s.cap(
                x + np.cos(a) * R * rr_ * 0.62,
                y + np.sin(a) * R * rr_ * 0.62,
                x + np.cos(a) * R * rr_ * 0.94,
                y + np.sin(a) * R * rr_ * 0.94,
                R * rr_ * 0.10,
                R * rr_ * 0.03,
                1,
                0.6,
                c,
            )
        s.ring(x, y, R * rr_ * 0.60, 2.4, 1, 1, "#fff0d8")
    s.bead(x, y, R * 0.16, 2, 0.8, "#d84a6a")


for x, y, R in ((120, 600, 86), (1280, 600, 86), (120, 860, 64), (1280, 860, 64), (120, 1090, 80), (1280, 1090, 80)):
    s.disc(x, y, R * 1.16, 8, 3, wd2)
    s.disc(x, y, R * 1.06, 4, 2, "#fbe6c8", mode="set")
    mandala(x, y, R)
# ceiling with beams and carved brackets
s.box(0, 0, W, 300, 50, 4, wd)
s.box(0, 300, W, 350, 80, 6, wd2)
s.gavs(0, W, 350, 46, 20, 82, 6, au)
s.petals(0, W, 350, 400, 30, 70, 12, False, "#d84a6a", tip=1)
for i in range(8):
    s.box(30 + i * 180, 0, 110 + i * 180, 306, 78, 6, wd2)
    s.scroll(36 + i * 180, 104 + i * 180, 150, 20, 50, 80, 4, 5, au)
s.weather(0.07, 0.25, 0.14, 3)
lm = [
    (700, 980, 260, 1000, "#ffe0a0", 1.1),
    (120, 1500, 200, 620, "#ffb04a", 1.6),
    (1280, 1500, 200, 620, "#ffb04a", 1.6),
    (330, 520, 200, 500, "#ffb85a", 1.2),
    (1070, 520, 200, 500, "#ffb85a", 1.2),
]
s.shade(
    sun=(-0.35, -0.65, 0.70),
    sunc="#fff0d0",
    si=1.15,
    sky="#b8a0f0",
    ski=0.52,
    bnc="#ff9a6a",
    bi=0.6,
    shl=60,
    lamps=lm,
    spec=0.2,
)
im = s.img(1.08, 1.03, 1.06)
b = grad(W, H, [(0, "#5aa8f0"), (0.34, "#bfe4ff"), (0.46, "#fff0d0"), (0.6, "#ffe0a0"), (1, "#ffe0a0")])
clouds(b, 480, 1000, 3, "#ffffff", "#fff0e0", "#a8c0ec", 0.5, 240, (-0.5, -0.8), 1.0)
sun(b, 860, 980, 0, "#fff", "#ffe0a0", 620, 0.8)
v = Rel(W, 500, 2, 3)
spire(v, 560, 420, 170, 330, 0, "#f0b880", 2, "#f0b040")
spire(v, 960, 420, 120, 230, 0, "#f0c898", 1, "#f0b040")
v.box(300, 400, 1120, 500, 0, 2, "#e8a870")
v.weather()
v.shade(sunc="#fff0d0", si=2.0)
over(b, v.img(), 0, 820, 1, "#ffe8c0", 0.35)
fr = leafy(
    W,
    300,
    [(i * 62, 190, 70, 70) for i in range(24)],
    9000,
    4,
    ["#2f7a4a", "#5aa850", "#c8e888"],
    (4, 8),
    back="#2f7a4a",
)
over(b, fr, 0, 1080, 1, "#fff0c0", 0.2)
over(b, im)
rg_ = rad(W, H, 760, 1000, 1100, 1.6)
screen(b, "#fff0c0", rg_ * 0.16)
# floor: polished red oxide with a rangoli border, and a carpet
t = tiles(8, "#b8483a", "#8a2f34", "#f0b860", 1600, 4, True, 0.5)
floor(t, W, 1700, H, b, 700, 1.0, 1.0)
b[1700:1712] *= 0.6
c = Rel(1200, 900, 1, 3)
c.box(0, 0, 1200, 900, 0, 4, "#8a1c3a")
for k, (m, cc) in enumerate(((26, "#f0b444"), (50, "#1f7a78"), (110, "#f0b444"), (124, "#c8344a"))):
    c.box(m, m, 1200 - m, 900 - m, 0.5 + k * 0.3, 1, cc, mode="set")
c.scroll(60, 1140, 80, 20, 90, 2, 5, 2, "#fff0d0")
c.scroll(60, 1140, 820, 20, 90, 2, 5, 2, "#fff0d0")
for i in range(9):
    for k in range(16):
        a = k / 16 * 2 * np.pi
        R = 250 - i * 26
        x, y = 600 + np.cos(a) * R * 1.5, 450 + np.sin(a) * R
        c.bead(x, y, 13 - i, 3, 0.3, ["#f0b444", "#fff0d0", "#1f7a78"][i % 3])
c.weather(0.06, 0.5, 0, 2)
c.shade(sun=(-0.3, -0.5, 0.8), si=1.8, sh=0, ao=0.5, spec=0.02)
ct = rgbf(c.img(clar=0))
src = np.float32([[0, 0], [1200, 0], [1200, 900], [0, 900]])
dst = np.float32([[330, 1790], [1070, 1790], [1390, 2240], [10, 2240]])
M = cv2.getPerspectiveTransform(src, dst)
q = cv2.warpPerspective(ct, M, (W, H), flags=cv2.INTER_AREA)
m = cv2.warpPerspective(np.ones((900, 1200), F), M, (W, H))[..., None]
b = b * (1 - m) + q * m
g = np.zeros((H, W, 4), F)
for a, b_ in ((-20, 360), (340, 700), (700, 1060), (1040, 1420)):
    garland(g, [(a + (b_ - a) * u, 412 + np.sin(np.pi * u) * 66) for u in np.linspace(0, 1, 40)], 15, int(abs(a) + 3))
for x in (350, 700, 1050):
    garland(g, [(x, 420), (x, 560)], 13, int(x))
sh = g.copy()
sh[..., :3] = 0
sh[..., 3] *= 0.4
over(b, cv2.GaussianBlur(sh, (0, 0), 8), 10, 18)
over(b, g)
b = finish(b)
save(b, "room")
