"""Parts of Indian temple building, made from relief.py"""

import numpy as np
from relief import *


def fig(
    s, x, yb, h, z, pose=0, sd=1, col=None, k=1.0, halo=True, skirt=None, cr=None, skin=None
):  # carved figure standing on yb
    u = h / 100.0
    P = lambda a, b: (x + sd * a * u, yb - b * u)
    sk = skin or col
    c2 = skirt or col
    c3 = cr or col

    def lm(a, b, c, d, r0, r1, zz=0, cc=None):
        p, q = P(a, b), P(c, d)
        s.cap(p[0], p[1], q[0], q[1], r0 * u, r1 * u, z + zz * u, k, cc or col)

    if halo:
        s.ring(x + sd * 1 * u, yb - 86 * u, 13 * u, 2.4 * u, z, k, c3)
        s.disc(x + sd * 1 * u, yb - 86 * u, 12.5 * u, z + 0.6 * u, 1, c3)
    s.box(x - 16 * u, yb - 5 * u, x + 16 * u, yb, z + 5 * u, 1.5 * u, col)
    s.petals(x - 15 * u, x + 15 * u, yb - 9 * u, yb - 4 * u, 6, z + 3 * u, 2.5 * u, True, col)
    A = [
        ((-6, 9), (-6, 30), (-3, 48), (7, 9), (9, 30), (4, 48)),
        ((-4, 9), (-9, 29), (-3, 48), (8, 20), (14, 34), (4, 48)),
        ((-9, 9), (-7, 30), (-4, 48), (9, 9), (7, 30), (4, 48)),
    ][pose % 3]
    a, b, c, d, e, f = A
    lm(*a, *b, 3.6, 5, 2, c2)
    lm(*b, *c, 5.2, 7, 2, c2)
    lm(*d, *e, 3.6, 5, 3, c2)
    lm(*e, *f, 5.2, 7, 3, c2)
    lm(-1, 50, 1, 56, 8.5, 6, 3, c2)
    lm(1, 56, 0, 72, 5.6, 8.4, 3, sk)
    lm(-6, 72, 8, 72, 4, 4, 3, sk)
    lm(0, 75, 1, 82, 3, 3, 3, sk)
    p = P(1, 87)
    s.bead(p[0], p[1], 6 * u, z + 4 * u, 1.1 * k, sk, 7 * u)
    lm(1, 93, 1, 102, 6, 1.6, 3, c3)
    R = [((-10, 72), (-17, 62), (-9, 54)), ((-10, 72), (-18, 80), (-13, 94)), ((-10, 72), (-16, 60), (-16, 48))][
        pose % 3
    ]
    Q = [((11, 72), (18, 82), (15, 95)), ((11, 72), (17, 61), (8, 56)), ((11, 72), (18, 62), (22, 73))][
        (pose + (sd > 0)) % 3
    ]
    for T in (R, Q):
        lm(*T[0], *T[1], 3.1, 2.7, 4, sk)
        lm(*T[1], *T[2], 2.7, 2.2, 5, sk)
        p = P(*T[2])
        s.bead(p[0], p[1], 2.9 * u, z + 6 * u, k, sk)
    for q in range(5):
        p = P(-7 + 3.6 * q, 69 - abs(q - 2) * -1.4 - 4 + abs(q - 2) * 1.6)
        s.bead(p[0], p[1], 1.2 * u, z + 10 * u, k, c3)
    lm(-8, 51, 10, 51, 1.6, 1.6, 9, c3)


def elephant(s, x, yb, h, z, d=1, col=None, k=1.0):
    u = h / 96.0
    P = lambda a, b: (x + d * a * u, yb - b * u)

    def lm(a, b, c, e, r0, r1, zz=0):
        p, q = P(a, b), P(c, e)
        s.cap(*p, *q, r0 * u, r1 * u, z + zz * u, k, col)

    for a in (-34, -14, 16, 34):
        lm(a, 6, a, 38, 9, 11, 2 if a in (-34, 34) else 5)
    lm(-26, 58, 24, 60, 27, 26, 4)
    lm(46, 66, 50, 60, 19, 17, 8)
    lm(58, 52, 66, 26, 8, 5, 9)
    lm(66, 26, 60, 12, 5, 3.4, 9)
    lm(60, 12, 68, 8, 3.4, 2.8, 9)
    lm(34, 66, 32, 50, 12, 9, 14)
    lm(58, 44, 72, 40, 3, 1.6, 12)
    lm(-52, 56, -58, 30, 2.4, 1.8, 4)
    p = P(-2, 84)
    s.bead(*p, 14 * u, z + 10 * u, 0.7 * k, col, 6 * u)


def lion(s, x, yb, h, z, d=1, col=None, k=1.0):
    u = h / 100.0
    P = lambda a, b: (x + d * a * u, yb - b * u)

    def lm(a, b, c, e, r0, r1, zz=0):
        p, q = P(a, b), P(c, e)
        s.cap(*p, *q, r0 * u, r1 * u, z + zz * u, k, col)

    lm(-20, 8, -26, 30, 8, 14, 4)
    lm(-34, 5, -10, 5, 6, 6, 6)
    lm(-14, 26, 8, 56, 18, 16, 4)
    lm(10, 8, 12, 46, 7, 9, 8)
    lm(24, 6, 20, 46, 6, 8, 6)
    lm(8, 5, 20, 5, 6, 5, 9)
    p = P(14, 72)
    for i in range(12):
        a = i / 12 * 2 * np.pi
        q = (p[0] + np.cos(a) * 17 * u, p[1] + np.sin(a) * 17 * u)
        s.bead(*q, 8 * u, z + 7 * u, k, col)
    s.bead(*p, 17 * u, z + 12 * u, k, col)
    lm(16, 66, 24, 64, 8, 6, 22)
    q = P(9, 78)
    s.bead(*q, 2.4 * u, z + 29 * u, k, col)
    q = P(20, 78)
    s.bead(*q, 2.4 * u, z + 28 * u, k, col)
    lm(-34, 30, -44, 56, 2.6, 2, 2)
    lm(-44, 56, -34, 66, 2, 4, 2)


def kalash(s, x, yb, h, z, col="#e8b03a", k=1.0, gl=0.9):
    P = [
        (0, 0.02),
        (0.04, 0.02),
        (0.10, 0.05),
        (0.16, 0.03),
        (0.20, 0.05),
        (0.24, 0.13),
        (0.30, 0.10),
        (0.34, 0.15),
        (0.42, 0.27),
        (0.54, 0.32),
        (0.66, 0.26),
        (0.74, 0.13),
        (0.78, 0.17),
        (0.82, 0.17),
        (0.84, 0.22),
        (0.90, 0.24),
        (0.94, 0.20),
        (0.96, 0.26),
        (1, 0.27),
    ]
    s.lathe(x, [(yb - h + a * h, b * h) for a, b in P], z, k, col, gl=gl)


def amalaka(s, x, yc, r, z, col, n=26):
    s.lathe(
        x,
        [
            (yc - r * 0.34, r * 0.70),
            (yc - r * 0.28, r * 0.86),
            (yc - r * 0.14, r * 0.97),
            (yc, r),
            (yc + r * 0.14, r * 0.97),
            (yc + r * 0.28, r * 0.86),
            (yc + r * 0.34, r * 0.70),
        ],
        z,
        1.0,
        col,
        rib=n,
        rd=0.16,
    )


def spire(s, xc, yb, w, h, z, col, lev=1, gold=None, fac=3, seed=0, dep=None, mini=True, top=True, crs=None):
    """curved Nagara tower; yb = its foot; clustered little towers climb its sides"""
    dep = dep or w * 0.42
    hb = h * 0.80
    x0, x1 = xc - w / 2, xc + w / 2
    q = s.g(x0 - 2, yb - hb, x1 + 2, yb)
    if q:
        sl, X, Y = q
        v = np.clip((yb - Y) / hb, 0, 1)
        hw = w / 2 * (1 - 0.725 * v**2.75 - 0.02 * v)
        u = (X - xc) / hw
        au = np.abs(u)
        ed = [0, 0.27, 0.52, 0.77, 1.001] if fac == 3 else [0, 0.36, 0.72, 1.001]
        hh = np.full(np.broadcast_shapes(X.shape, Y.shape), -1e4, F)
        nc = crs or max(9, int(h / 15))
        vv = 1 - (1 - v) ** 1.0
        cy = vv * nc
        ci = np.floor(cy)
        cf = cy - ci
        chh = hb / nc
        for i in range(len(ed) - 1):
            m = (au >= ed[i]) & (au < ed[i + 1])
            a, b = (ed[i], ed[i + 1]) if i else (-ed[1], ed[1])
            uu = ((au - a) / (b - a) * 2 - 1) if i else u / ed[1]
            fw = (b - a) * hw / (2)
            zz = z + dep * (1 - i / (len(ed) - 1)) * (0.55 + 0.45 * (1 - v)) * 0.62
            # horseshoe net on every course, ledges between
            led = np.clip(1 - np.abs(cf - 0.10) / 0.10, 0, 1) * chh * 0.18
            d = np.hypot(uu * fw, (cf - 0.52) * chh * 1.0)
            R = np.minimum(fw * 0.78, chh * 0.44)
            t = np.clip(1 - ((d - R * 0.72) / (R * 0.30)) ** 2, 0, 1)
            bd = np.clip(1 - (d / (R * 0.34)) ** 2, 0, 1)
            ho = np.sqrt(t) * chh * 0.17 + np.sqrt(bd) * chh * 0.15
            if i == 3 or (fac != 3 and i == 2):
                ho = np.where(
                    (ci % 4) == 0,
                    np.sqrt(np.clip(1 - ((cf - 0.5) / 0.46) ** 2, 0, 1)) * chh * 0.34 * (0.8 + 0.2 * np.cos(uu * 14)),
                    ho * 0.7,
                )
            edg = np.clip(1 - np.abs(np.abs(uu) - 1) * fw / 1.6, 0, 1) * -2.2
            hh = np.where(m, zz + led + ho + edg, hh)
        s.put(sl, hh, au < 1, col)
    if mini and lev > 0:
        for ox, sc, zz, yy in (
            (-0.33, 0.50, 0.52, 0),
            (0.33, 0.50, 0.52, 0),
            (0, 0.56, 0.80, 0),
            (-0.43, 0.33, 0.30, 0.0),
            (0.43, 0.33, 0.30, 0.0),
            (-0.20, 0.36, 0.92, 0),
            (0.20, 0.36, 0.92, 0),
            (0, 0.40, 1.12, 0),
        ):
            spire(
                s,
                xc + ox * w,
                yb - yy * h,
                w * sc * 0.80,
                h * sc * 1.06,
                z + dep * zz,
                col,
                lev - 1,
                None,
                3,
                mini=lev > 1,
                top=True,
            )
    if top:
        tw = w * 0.5 * 0.26
        yt = yb - hb
        s.lathe(xc, [(yt - h * 0.035, tw * 0.78), (yt + h * 0.01, tw * 0.80)], z + dep * 0.2, 1, col)
        amalaka(s, xc, yt - h * 0.035 - tw * 0.40, tw * 1.42, z + dep * 0.2, col, 22)
        s.lathe(
            xc,
            [(yt - h * 0.035 - tw * 1.10, tw * 0.5), (yt - h * 0.035 - tw * 0.80, tw * 0.92)],
            z + dep * 0.2,
            1,
            col,
        )
        kalash(s, xc, yt - h * 0.035 - tw * 1.0, h * 0.115, z + dep * 0.2, gold or col, gl=0.9 if gold else 0.1)


def plinth(s, x0, x1, yb, h, z, col, out=14, c2=None, ele=True, seed=1):  # moulded base; returns the y of its top
    y = yb
    c2 = c2 or col
    U = h / 100.0

    def up(a):
        nonlocal y
        y -= a * U
        return y

    w = x1 - x0
    o = out
    s.box(x0 - o * 0.3, yb - 108 * U, x1 + o * 0.3, yb, z - 1.5, 0, col)
    s.box(x0 - o, up(13), x1 + o, yb, z + o, 2, col)
    y1 = y
    s.dentils(x0 - o, x1 + o, y1 + 2 * U, y1 + 10 * U, int(w / (11 * U)) + 2, z + o, 1.6 * U, 0.3, col)
    a = y
    s.petals(x0 - o * 0.9, x1 + o * 0.9, up(9), a, int(w / (9 * U)), z + o * 0.72, 3 * U, True, col)
    a = y
    s.tor(x0 - o * 0.85, x1 + o * 0.85, a - 5 * U, 5 * U, z + o * 0.62, 1, col)
    up(10)
    a = y
    s.box(x0 - o * 0.4, up(5), x1 + o * 0.4, a, z + o * 0.35, 1, col)
    a = y
    if ele:
        s.box(x0 - o * 0.3, up(25), x1 + o * 0.3, a, z, 1, c2)
        n = max(3, int(w / (33 * U)))
        c = (w + o * 0.6) / n
        for i in range(n):
            elephant(s, x0 - o * 0.3 + (i + 0.5) * c, a - 0.5 * U, 20 * U, z, 1 if i % 2 else -1, col, 0.8)
    else:
        s.box(x0 - o * 0.3, up(20), x1 + o * 0.3, a, z, 1, c2)
        s.scroll(x0, x1, (a + y) / 2, 9 * U, 34 * U, z, 1.8 * U, 3 * U, col)
    a = y
    s.box(x0 - o * 0.5, up(4), x1 + o * 0.5, a, z + o * 0.4, 1, col)
    a = y
    s.beads(x0 - o * 0.5, x1 + o * 0.5, a - 3 * U, 2.7 * U, int(w / (6.2 * U)), z + o * 0.3, 1, col)
    up(6)
    a = y
    s.gavs(x0 - o * 0.5, x1 + o * 0.5, a, 15 * U, max(3, int(w / (19 * U))), z + o * 0.18, 3.6 * U, col)
    s.box(x0 - o * 0.2, up(15), x1 + o * 0.2, a, z + o * 0.12, 1, c2)
    a = y
    s.cove(x0 - o * 0.8, x1 + o * 0.8, up(9), a, z + o * 0.1, z + o * 0.75, 2, col)
    a = y
    s.box(x0 - o * 0.6, up(4), x1 + o * 0.6, a, z + o * 0.6, 1, col)
    return y


def eave(s, x0, x1, yb, h, z, col, out=12, n=None, c2=None):  # curved cornice with horseshoe windows; returns top y
    w = x1 - x0
    s.box(x0 - out * 0.3, yb - h, x1 + out * 0.3, yb, z - 1, 0, col)
    s.petals(
        x0 - out * 0.6, x1 + out * 0.6, yb - h * 0.30, yb, int(w / (h * 0.24)), z + out * 0.35, h * 0.10, False, col
    )
    y = yb - h * 0.30
    s.cove(x0 - out, x1 + out, y - h * 0.42, y, z + out * 0.30, z + out, 1.7, col)
    s.gavs(
        x0 - out * 0.7,
        x1 + out * 0.7,
        y - h * 0.02,
        h * 0.42,
        n or max(2, int(w / (h * 0.62))),
        z + out * 0.62,
        h * 0.10,
        c2 or col,
    )
    y -= h * 0.42
    s.beads(x0 - out * 0.5, x1 + out * 0.5, y - h * 0.06, h * 0.055, int(w / (h * 0.13)), z + out * 0.3, 1, col)
    y -= h * 0.12
    s.box(x0 - out * 0.6, y - h * 0.12, x1 + out * 0.6, y, z + out * 0.45, 1, col)
    return y - h * 0.12


def pillar(s, xc, y0, y1, w, z, col, style=0, c2=None, brk=True):  # y0 top, y1 foot
    h = y1 - y0
    r = w / 2
    c2 = c2 or col
    s.box(xc - r * 1.5, y1 - h * 0.035, xc + r * 1.5, y1, z + r * 1.3, 2, col)
    s.box(xc - r * 1.32, y1 - h * 0.13, xc + r * 1.32, y1 - h * 0.035, z + r * 1.1, 2, col)
    fig(s, xc, y1 - h * 0.042, h * 0.080, z + r * 1.1, 0, 1, c2, halo=False)
    s.petals(xc - r * 1.3, xc + r * 1.3, y1 - h * 0.155, y1 - h * 0.13, 7, z + r * 0.9, 2.4, True, col)
    a = y1 - h * 0.155
    b = y0 + h * 0.20
    L = a - b
    R = r * 0.86
    P = [(b, R * 0.92)]
    for f, q in (
        (0.03, 1.08),
        (0.05, 1.08),
        (0.07, 0.92),
        (0.20, 0.95),
        (0.22, 1.12),
        (0.25, 1.12),
        (0.27, 0.95),
        (0.46, 0.98),
        (0.48, 1.10),
        (0.50, 1.16),
        (0.53, 1.16),
        (0.55, 1.02),
        (0.76, 1.04),
        (0.78, 1.16),
        (0.82, 1.18),
        (0.84, 1.05),
        (0.93, 1.10),
        (0.95, 1.24),
        (1, 1.26),
    ):
        P.append((b + L * f, R * q))
    s.lathe(xc, P, z, 1, col, rib=20 if style == 0 else 12, rd=0.05)
    for f, n in ((0.12, 5), (0.36, 5), (0.66, 5)):
        s.diamonds(xc - R * 0.86, xc + R * 0.86, b + L * (f - 0.045), b + L * (f + 0.045), n, z + R * 0.62, 3.2, c2)
    for f in (0.235, 0.515, 0.80):
        s.beads(xc - R * 1.0, xc + R * 1.0, b + L * f, R * 0.12, 9, z + R * 0.70, 1, c2)
    s.lathe(
        xc,
        [
            (b - h * 0.075, R * 1.5),
            (b - h * 0.060, R * 1.62),
            (b - h * 0.045, R * 1.45),
            (b - h * 0.030, R * 1.02),
            (b - h * 0.015, R * 1.22),
            (b, R * 0.98),
        ],
        z,
        1,
        col,
        rib=16,
        rd=0.12,
    )
    s.box(xc - R * 1.7, b - h * 0.098, xc + R * 1.7, b - h * 0.073, z + R * 1.3, 2, col)
    y = b - h * 0.098
    if brk:
        for sg in (-1, 1):
            s.poly(
                [(xc, y), (xc + sg * R * 1.2, y), (xc + sg * R * 2.9, y0 + h * 0.018), (xc, y0 + h * 0.018)],
                z + R * 1.0,
                2.5,
                col,
            )
            s.ring(xc + sg * R * 1.55, y - h * 0.030, R * 0.42, R * 0.16, z + R * 1.0, 1, c2)
            s.bead(xc + sg * R * 2.55, y0 + h * 0.030, R * 0.30, z + R * 1.0, 1, c2)
        s.beads(xc - R * 2.8, xc + R * 2.8, y0 + h * 0.026, R * 0.13, 18, z + R * 1.05, 1, c2)
    s.box(xc - R * 3.0, y0, xc + R * 3.0, y0 + h * 0.020, z + R * 1.4, 2, col)


def niche(s, xc, yb, w, h, z, col, pose=0, sd=1, c2=None, fc=None, **k):  # little shrine with a figure
    r = w * 0.085
    s.box(xc - w * 0.5, yb - h, xc + w * 0.5, yb, z + 1.5, 1, col)
    s.box(xc - w * 0.33, yb - h * 0.74, xc + w * 0.33, yb - h * 0.05, z - w * 0.16, 0, c2 or col, mode="set")
    for sg in (-1, 1):
        s.lathe(
            xc + sg * w * 0.40,
            [
                (yb - h * 0.74, r * 1.5),
                (yb - h * 0.70, r * 1.1),
                (yb - h * 0.64, r * 1.25),
                (yb - h * 0.60, r * 0.9),
                (yb - h * 0.35, r),
                (yb - h * 0.32, r * 1.3),
                (yb - h * 0.28, r),
                (yb - h * 0.12, r * 1.1),
                (yb - h * 0.08, r * 1.5),
                (yb - h * 0.02, r * 1.6),
            ],
            z + 2,
            1,
            col,
        )
    fig(s, xc, yb - h * 0.05, h * 0.60, z - w * 0.12, pose, sd, fc or col, **k)
    s.cove(xc - w * 0.56, xc + w * 0.56, yb - h * 0.82, yb - h * 0.74, z + 2, z + w * 0.13, 1.6, col)
    s.gavs(xc - w * 0.42, xc + w * 0.42, yb - h * 0.82, h * 0.18, 1, z + 3, 3.4, col)
    s.gavs(xc - w * 0.50, xc + w * 0.50, yb - h * 0.82, h * 0.10, 3, z + 2, 2.6, col)
    s.box(xc - w * 0.54, yb - h * 0.05, xc + w * 0.54, yb, z + 4, 1.5, col)


def phams(s, xc, yb, w, h, z, col, n=7, gold=None, dep=None):  # stepped pyramid roof of a hall
    dep = dep or w * 0.20
    y = yb
    ht = h * 0.74 / n
    for i in range(n):
        ww = w * (1 - 0.80 * (i / n) ** 1.05)
        a, b = xc - ww / 2, xc + ww / 2
        zz = z + dep * (1 - i / n)
        s.box(a + ww * 0.03, y - ht, b - ww * 0.03, y, zz - 4, 1, col)
        s.cove(a, b, y - ht * 0.66, y - ht * 0.10, zz, zz + ht * 0.42, 1.8, col)
        s.beads(a, b, y - ht * 0.80, ht * 0.11, int(ww / (ht * 0.30)) + 2, zz, 1, col)
        s.gavs(a, b, y - ht * 0.16, ht * 0.60, max(1, int(ww / (ht * 1.5))), zz + ht * 0.12, ht * 0.15, col)
        y -= ht
    r = w * 0.115
    s.lathe(
        xc,
        [
            (y - h * 0.17, r * 0.42),
            (y - h * 0.155, r * 0.5),
            (y - h * 0.13, r * 0.95),
            (y - h * 0.07, r * 1.55),
            (y - h * 0.02, r * 1.85),
            (y, r * 1.9),
        ],
        z + dep * 0.1,
        1,
        col,
        rib=26,
        rd=0.08,
    )
    amalaka(s, xc, y - h * 0.185, r * 0.86, z + dep * 0.1, col, 18)
    kalash(s, xc, y - h * 0.20, h * 0.13, z + dep * 0.1, gold or col, gl=0.9 if gold else 0.1)


def dome(s, xc, yb, r, z, col, n=0, gold="#e8b03a", on=1.18, fl=True):  # bulb dome with a lotus under its finial
    P = []
    for i in range(33):
        a = i / 32
        y = yb - r * on * (1 - a)
        v = 1 - a
        q = np.sqrt(max(0, 1 - v**2.3)) * (1 + 0.10 * np.sin(np.pi * a**1.6))
        P.append((y, r * max(q, 0.02)))
    s.lathe(xc, P, z, 1, col, rib=n, rd=0.035)
    if fl:
        s.petals(
            xc - r * 0.44, xc + r * 0.44, yb - r * on * 1.0, yb - r * on * 0.82, 7, z + r * 0.42, r * 0.05, False, col
        )
    kalash(s, xc, yb - r * on * 0.985, r * 0.52, z, gold)
    s.petals(xc - r * 1.02, xc + r * 1.02, yb - r * 0.10, yb + r * 0.05, 17, z + r * 0.72, r * 0.05, True, col)
    s.tor(xc - r * 1.04, xc + r * 1.04, yb + r * 0.09, r * 0.05, z + r * 0.8, 1, col)


def chhatri(s, xc, yb, w, h, z, col, c2=None, gold="#e8b03a"):  # little pavilion
    r = w * 0.40
    for a in (-0.80, -0.28, 0.28, 0.80):
        s.lathe(
            xc + a * r,
            [
                (yb - h * 0.52, w * 0.052),
                (yb - h * 0.49, w * 0.038),
                (yb - h * 0.30, w * 0.034),
                (yb - h * 0.12, w * 0.042),
                (yb - h * 0.05, w * 0.06),
                (yb, w * 0.062),
            ],
            z + (8 if abs(a) < 0.5 else 2),
            1,
            col,
        )
    for a in (-0.54, 0, 0.54):
        arch(s, xc + a * r, yb - h * 0.46, r * 0.42, h * 0.08, 0, z + 4, col, cusp=5, cutz=None, rim=2.5, rh=2)
    s.cove(xc - w * 0.56, xc + w * 0.56, yb - h * 0.60, yb - h * 0.52, z + 4, z + 16, 1.6, col)
    s.dentils(xc - w * 0.46, xc + w * 0.46, yb - h * 0.52, yb - h * 0.495, 15, z + 8, 2, 0.3, c2 or col)
    s.box(xc - w * 0.42, yb - h * 0.625, xc + w * 0.42, yb - h * 0.60, z + 8, 1.5, col)
    dome(s, xc, yb - h * 0.64, w * 0.36, z, c2 or col, 22, gold, 1.0)
    s.box(xc - w * 0.5, yb, xc + w * 0.5, yb + h * 0.05, z + 12, 1.5, col)


def archpath(xc, ysp, w, rise, cusp=0, ogee=0.0):
    n = 80
    P = []
    for i in range(n + 1):
        a = np.pi * (1 - i / n)
        x = np.cos(a)
        y = np.sin(a)
        r = 1.0
        if cusp:
            r = 1 - 0.085 * abs(np.cos(a * cusp / 1.0 + (np.pi / 2 if cusp % 2 == 0 else 0))) ** 0.8 * (
                1 if 0.02 < i / n < 0.98 else 0
            )
        yy = y * r * (1 + ogee * np.exp(-((x / 0.20) ** 2)))
        P.append((xc + x * r * w / 2, ysp - yy * rise))
    return P


def arch(
    s, xc, ysp, w, rise, yb, z, col, cusp=0, cutz=-40, rim=8, rh=5, rcol=None, ogee=0.10, c2=None
):  # opening: springline ysp, foot yb
    P = archpath(xc, ysp, w, rise, cusp, ogee)
    pts = P + ([(xc + w / 2, yb), (xc - w / 2, yb)] if yb else [])
    if cutz is None:
        rimc_(s, pts, rim, rh, rcol)
        return pts
    s.poly(pts, z + cutz, 0, c2 or col, mode="cut", rim=rim, rh=rh, rcol=rcol)
    return pts


def rimc_(s, pts, rim, rh, rcol):
    p = np.array(pts)
    d = np.hypot(*(p[1:] - p[:-1]).T)
    for a, b in zip(pts[:-1], pts[1:]):
        s.cap(*a, *b, rim / 2, rim / 2, base(s, a, b), rh / (rim / 2), rcol)


def base(s, a, b):
    j = int(np.clip((a[1] + b[1]) / 2 * s.S, 0, s.HH - 1))
    i = int(np.clip((a[0] + b[0]) / 2 * s.S, 0, s.W - 1))
    h = s.H[j, i]
    return float(h) if h > -5e3 else 0.0


def steps(
    s, x0, x1, y0, y1, n, z0, z1, col, c2=None, seed=1, grow=0, jo=True
):  # flight of stairs seen from the front; y0 top z0, y1 foot z1
    t = [1 + 0.9 * (i / n) for i in range(n)]
    T = sum(t)
    y = y0
    r = np.random.default_rng(seed)
    for i in range(n):
        h = (y1 - y0) * t[i] / T
        za = z0 + (z1 - z0) * i / n
        zb = z0 + (z1 - z0) * (i + 1) / n
        e = grow * (i / n)
        s.cove(x0 - e, x1 + e, y, y + h * 0.50, za, zb, 1, c2 or col)
        s.box(x0 - e, y + h * 0.50, x1 + e, y + h, zb, 1.6, col)
        if jo:
            q = x0 - e
            while q < x1 + e:
                w = h * (2.2 + 2.6 * r.random())
                q += w
                g = s.g(q - 0.9, y, q + 0.9, y + h)
                if g:
                    s.H[g[0]] -= 1.6
                    s.C[g[0]] *= 0.72
        y += h


def stonewheel(s, xc, yc, R, z, col, c2=None):  # the great carved wheel: 8 broad and 8 thin spokes
    c2 = c2 or col
    s.disc(xc, yc, R * 1.0, z, 2, c2)
    s.ring(xc, yc, R * 0.955, R * 0.045, z, 1.0, col)
    s.ring(xc, yc, R * 0.74, R * 0.030, z, 1.1, col)
    q = s.g(xc - R, yc - R, xc + R, yc + R)
    sl, X, Y = q
    d = np.hypot(X - xc, Y - yc)
    a = np.arctan2(Y - yc, X - xc)
    # foliage band on the rim
    n = 30
    ph = a * n
    cx = (d / R - 0.845) / 0.075
    hh = z + R * 0.012 + R * 0.040 * np.clip(1 - np.abs(cx - np.sin(ph) * 0.52) / 0.24, 0, 1) ** 0.5
    s.put(sl, hh, np.abs(cx) < 1, col)
    lb = ((a * n / np.pi) % 1) * 2 - 1
    sg = np.where(np.floor(a * n / np.pi).astype(int) % 2 == 0, -1, 1)
    dd = np.hypot(lb * 0.9, (cx + sg * 0.30) * 1.25)
    s.put(sl, z + R * 0.050 * np.sqrt(np.clip(1 - (dd / 0.62) ** 2, 0, 1)), (dd < 0.62) & (np.abs(cx) < 1), col)
    for k in range(96):
        t = k / 96 * 2 * np.pi
        s.bead(xc + np.cos(t) * R * 0.915, yc + np.sin(t) * R * 0.915, R * 0.0165, z + R * 0.01, 1, col)
    for k in range(72):
        t = k / 72 * 2 * np.pi
        s.bead(xc + np.cos(t) * R * 0.775, yc + np.sin(t) * R * 0.775, R * 0.015, z + R * 0.01, 1, col)
    # cut the sectors
    t16 = (a / (2 * np.pi) * 16) % 16
    s.put(sl, np.full(d.shape, z - R * 0.10, F), (d < R * 0.71) & (d > R * 0.19), mk(c2, 0.55), "cut")
    for k in range(16):
        t = k / 16 * 2 * np.pi
        ca, sa = np.cos(t), np.sin(t)
        al = (X - xc) * ca + (Y - yc) * sa
        ac = -(X - xc) * sa + (Y - yc) * ca
        f = np.clip((al / R - 0.17) / (0.72 - 0.17), 0, 1)
        on = (al > R * 0.17) & (al < R * 0.72)
        if k % 2 == 0:
            wd = R * (0.030 + 0.034 * np.sin(np.pi * np.clip(f * 1.02, 0, 1)) ** 0.7)
            hh = z + R * 0.018 + R * 0.028 * np.sqrt(np.clip(1 - (ac / wd) ** 2, 0, 1))
            s.put(sl, hh, on & (np.abs(ac) < wd), col)
            e = np.abs(np.abs(ac) - wd * 0.88)
            s.put(sl, z + R * 0.052 * np.ones_like(e), on & (e < R * 0.0055), col)
            m = xc + ca * R * 0.44, yc + sa * R * 0.44
            s.disc(*m, R * 0.088, z + R * 0.045, 3, col)
            s.ring(*m, R * 0.080, R * 0.011, z + R * 0.045, 1, col)
            for j in range(12):
                b = j / 12 * 2 * np.pi
                s.bead(m[0] + np.cos(b) * R * 0.062, m[1] + np.sin(b) * R * 0.062, R * 0.0125, z + R * 0.045, 1, col)
            fig(s, m[0], m[1] + R * 0.050, R * 0.096, z + R * 0.045, k // 2, 1 if k % 4 else -1, col, halo=False)
            for g in (0.25, 0.32, 0.57, 0.64):
                s.bead(xc + ca * R * g, yc + sa * R * g, R * 0.017, z + R * 0.040, 1, col)
        else:
            q = al / R
            w2 = R * 0.013 * (1 + 0.55 * np.cos(q * 78) ** 8)
            s.put(
                sl, z - R * 0.01 + R * 0.035 * np.sqrt(np.clip(1 - (ac / w2) ** 2, 0, 1)), on & (np.abs(ac) < w2), col
            )
    s.disc(xc, yc, R * 0.205, z + R * 0.050, 4, col)
    s.ring(xc, yc, R * 0.188, R * 0.018, z + R * 0.05, 1, col)
    s.disc(xc, yc, R * 0.135, z + R * 0.10, 4, col)
    for k in range(20):
        t = k / 20 * 2 * np.pi
        s.bead(xc + np.cos(t) * R * 0.160, yc + np.sin(t) * R * 0.160, R * 0.0135, z + R * 0.055, 1, col)
    for k in range(14):
        t = k / 14 * 2 * np.pi
        s.cap(
            xc + np.cos(t) * R * 0.070,
            yc + np.sin(t) * R * 0.070,
            xc + np.cos(t) * R * 0.115,
            yc + np.sin(t) * R * 0.115,
            R * 0.013,
            R * 0.020,
            z + R * 0.10,
            0.8,
            col,
        )
    s.bead(xc, yc, R * 0.070, z + R * 0.10, 1.1, col)


def mk(c, k):
    return tohex(hx(c) * k)
