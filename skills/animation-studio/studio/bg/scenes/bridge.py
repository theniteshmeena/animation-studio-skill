"""A great steel bridge over a river, twice from one drawing: a grey foggy night and a coloured morning."""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *

W, H = 1400, 2300


def make(day):
    if day:
        b = grad(W, H, [(0, "#3f7ae0"), (0.30, "#ff9ac0"), (0.48, "#ffc87a"), (0.60, "#ffe8b0"), (1, "#ffe8b0")])
        sun(b, 980, 1130, 70, "#fffdf0", "#ffb84a", 1200, 1.0)
        clouds(b, 80, 900, 81, "#fff4e0", "#ffb0b8", "#8a7ad0", 0.55, 300, (0.4, 0.8), 0.95)
        rays(b, 980, 1130, 1700, 30, "#fff0b0", 0.45, 7)
    else:
        b = grad(W, H, [(0, "#1c2030"), (0.35, "#3a4256"), (0.60, "#6a7488"), (1, "#7a8498")])
        clouds(b, 100, 1100, 81, "#8a94a8", "#5a6478", "#2c3344", 0.6, 340, (0.4, -0.8), 0.6)
    r = np.random.default_rng(3)
    x = -20
    yw = 1430
    while x < W:  # city on the far bank
        w = 30 + r.random() * 56
        h = 50 + r.random() ** 2 * 190
        c = mixh("#e08a7a", "#f8d8a0", r.random()) if day else mixh("#3c4456", "#5a647a", r.random())
        cv2.rectangle(b, (int(x), int(yw - h)), (int(x + w), yw), tuple(float(v) for v in hx(c)), -1)
        if r.random() < 0.25:
            cv2.fillPoly(
                b,
                [np.array([[x + w * 0.2, yw - h], [x + w * 0.5, yw - h - w * 0.9], [x + w * 0.8, yw - h]], np.int32)],
                tuple(float(v) for v in hx(c)),
                cv2.LINE_AA,
            )
        for yy in np.arange(yw - h + 7, yw - 6, 10):
            for xx in np.arange(x + 5, x + w - 6, 8):
                q = r.random()
                if q < 0.6:
                    cv2.rectangle(
                        b,
                        (int(xx), int(yy)),
                        (int(xx + 3), int(yy + 5)),
                        tuple(
                            float(v)
                            for v in hx(
                                ("#8a4a4a" if q < 0.4 else "#fff0c0")
                                if day
                                else ("#2c3242" if q < 0.54 else "#c8c0a0")
                            )
                        ),
                        -1,
                    )
        x += w + r.random() * 6
    st = np.zeros((H, W, 4), F)
    c0, c1, c2 = ("#a83c3c", "#e87a5a", "#ffd0a0") if day else ("#20242e", "#4a5264", "#9aa4b8")

    def bar(p, q, w):
        p, q = np.array(p, float), np.array(q, float)
        d = (q - p) / max(1e-6, np.hypot(*(q - p)))
        n = np.array([-d[1], d[0]])
        n = n if n[1] < 0 or (n[1] == 0 and n[0] < 0) else -n
        for a, b_, c in ((-1, 1, c0), (-0.35, 0.95, c1), (0.55, 0.95, c2)):
            P = np.array([p + n * w / 2 * a, q + n * w / 2 * a, q + n * w / 2 * b_, p + n * w / 2 * b_])
            cv2.fillPoly(st, [(P * 16).astype(np.int32)], tuple(float(v) for v in hx(c)) + (1.0,), cv2.LINE_AA, 4)
        L = np.hypot(*(q - p))
        k = int(L / 16)
        if w > 9:
            for i in range(k):
                t = p + (q - p) * (i + 0.5) / k
                cv2.circle(
                    st,
                    (int(t[0] * 8), int(t[1] * 8)),
                    11,
                    tuple(float(v) for v in hx(c2)) + (1.0,),
                    -1,
                    cv2.LINE_AA,
                    3,
                )

    dk = 1290
    top = lambda x: np.interp(x, [-220, 180, 430, 700, 970, 1220, 1620], [1180, 640, 870, 960, 870, 640, 1180])

    def truss(ox, oy, k):
        N = [-220 + i * 62.5 * 1 for i in range(30)]
        T = lambda x: (ox + x * k, oy + (top(x)) * k)
        D = lambda x: (ox + x * k, oy + (dk - 70) * k)
        for i in range(len(N) - 1):
            a, b_ = N[i], N[i + 1]
            bar(D(a), T(a), 9 * k)
            bar((D(a) if i % 2 else T(a)), (T(b_) if i % 2 else D(b_)), 7 * k)
            m = (a + b_) / 2
            ym = (top(m) + dk - 70) / 2
            bar(
                (ox + a * k, oy + ((top(a) + dk - 70) / 2) * k),
                (ox + b_ * k, oy + ((top(b_) + dk - 70) / 2) * k),
                4.5 * k,
            )
        for i in range(len(N) - 1):
            bar(T(N[i]), T(N[i + 1]), 18 * k)
            bar(D(N[i]), D(N[i + 1]), 16 * k)
        for x in (180, 1220):
            for q in (-26, 26):
                bar((ox + (x + q) * k, oy + (top(x) - 20) * k), (ox + (x + q * 1.6) * k, oy + (dk + 150) * k), 20 * k)
            for j in range(9):
                y = top(x) + j * 86
                bar(
                    (ox + (x - 26 - j * 1.2) * k, oy + y * k), (ox + (x + 26 + j * 1.2) * k, oy + (y + 86) * k), 6 * k
                )
                bar(
                    (ox + (x + 26 + j * 1.2) * k, oy + y * k), (ox + (x - 26 - j * 1.2) * k, oy + (y + 86) * k), 6 * k
                )
                bar((ox + (x - 28) * k, oy + y * k), (ox + (x + 28) * k, oy + y * k), 8 * k)
            bar((ox + (x - 40) * k, oy + (top(x) - 22) * k), (ox + (x + 40) * k, oy + (top(x) - 22) * k), 16 * k)

    s2 = st.copy()
    truss(44, -26, 1.0)
    far = st.copy()
    far[..., :3] *= 0.72
    over(b, far, 0, 0, 0.9, "#ffd8b0" if day else "#5a6478", 0.25 if day else 0.45)
    st[:] = 0
    truss(0, 0, 1.0)
    bar((-20, dk), (W + 20, dk), 34)
    bar((-20, dk + 26), (W + 20, dk + 26), 14)
    bar((-20, dk - 34), (W + 20, dk - 34), 6)
    for i in range(80):
        bar((i * 18 - 10, dk - 34), (i * 18 - 10, dk - 12), 3)
    over(b, st)
    if not day:
        fog(b, 700, 1430, "#8a94a8", 0.62, 5)
    else:
        fog(b, 1000, 1430, "#ffe0a8", 0.30, 5)
    water(
        b,
        1430,
        1700,
        "#3a9ac0" if day else "#3a4252",
        0.30 if day else 0.55,
        0.8,
        8,
        "#fff6d0" if day else "#c8d0dc",
        0.9 if day else 0.5,
        0.02 if day else 0.2,
        1.0,
        "#2a7aa8" if day else "#262c3a",
    )
    s = Rel(W, 700, 2, 2)
    c = "#d8a878" if day else "#6a7080"
    s.box(-10, 60, W + 10, 190, 30, 5, c)
    s.jaali(20, 84, W - 20, 168, 54, 30, 18)
    s.box(-10, 40, W + 10, 72, 44, 5, c)
    s.box(-10, 180, W + 10, 214, 44, 5, c)
    s.scroll(0, W, 56, 11, 64, 44, 2.6, 4, c)
    for i in range(6):
        s.box(30 + i * 268, 20, 92 + i * 268, 216, 50, 5, c)
        s.petals(34 + i * 268, 88 + i * 268, 2, 24, 3, 50, 8, True, c, tip=1)
        fig(s, 61 + i * 268, 190, 130, 50, i, 1 if i % 2 else -1, c, halo=False)
    s.box(-10, 214, W + 10, 250, 60, 3, c)
    s.weather(
        0.16,
        0.6,
        0.4,
        5,
    )
    lm = [] if day else [(1090, 60, 240, 760, "#ffb45a", 2.6), (1090, 420, 150, 560, "#ffb45a", 1.5)]
    s.shade(
        sun=(0.45, -0.6, 0.6),
        sunc="#ffe0a0" if day else "#a8b8d8",
        si=2.3 if day else 0.55,
        sky="#c8a8ff" if day else "#8a9cc0",
        ski=0.6 if day else 0.42,
        bnc="#ffb080" if day else "#5a6478",
        bi=0.5,
        shl=50,
        lamps=lm,
        spec=0.18 if day else 0.35,
    )
    over(b, s.img(1.02, 1.03, 1.06 if day else 1.0), 0, 1640)
    t = tiles(9, *(("#e8b888", "#c88868", "#a05848") if day else ("#7c8498", "#5e667a", "#4a5064")), 1500, 4, False)
    fl = np.zeros((H, W, 3), F)
    floor(t, W, 1880, H, fl, 700, 1.0, 1.1)
    m = fl.sum(2, keepdims=True) > 0
    if not day:
        n = np.clip(fnoise(H, W, 150, 5, 4, ax=2.4) * 3 - 1.35, 0, 1)[..., None]
        mir = np.zeros_like(b)
        mir[1880:] = b[1880 - 1 : 1880 - 1 - (H - 1880) : -1]
        fl = (
            fl * (1 - n * 0.75) * 0.55
            + mir * n * 0.75
            + hx("#ffb45a") * (rad(W, H, 1090, 1960, 520, 1.6)[..., None] * 0.42) * fl * 1.8
        )
    b[:] = np.where(m, fl, b)
    # lamp post
    s = Rel(260, 1000, 2, 3)
    c = "#3a3f4e" if not day else "#8a3a3a"
    s.lathe(
        130,
        [
            (150, 9),
            (180, 12),
            (200, 8),
            (240, 9),
            (250, 16),
            (262, 10),
            (520, 11),
            (530, 18),
            (545, 12),
            (860, 13),
            (880, 26),
            (900, 18),
            (950, 30),
            (1000, 34),
        ],
        0,
        1,
        c,
        rib=8,
        rd=0.10,
    )
    s.cap(130, 170, 60, 140, 5, 4, 0, 1, c)
    s.cap(130, 170, 200, 140, 5, 4, 0, 1, c)
    for x in (60, 200, 130):
        yy = 60 if x == 130 else 74
        s.lathe(x, [(yy - 8, 3), (yy, 16), (yy + 10, 22)], 2, 1, c)
        s.lathe(x, [(yy + 10, 20), (yy + 40, 25), (yy + 66, 13)], 2, 1, "#ffe8a8", gl=1)
        s.lathe(x, [(yy + 66, 15), (yy + 76, 8)], 2, 1, c)
    s.shade(
        sun=(-0.5, -0.5, 0.7),
        si=1.2 if day else 0.6,
        sky="#8a9cc0",
        ski=0.5,
        shl=20,
        lamps=[] if day else [(x, 100, 40, 140, "#ffd890", 3) for x in (60, 130, 200)],
    )
    over(b, s.img(), 960, 760)
    if not day:
        for x in (1020, 1090, 1160):
            screen(b, "#ffc46a", rad(W, H, x, 870 if x != 1090 else 856, 210, 2.0) * 0.75)
        screen(b, "#ffb45a", rad(W, H, 1090, 1000, 760, 1.8) * 0.36)
        fog(b, 1000, 2300, "#7a849a", 0.20, 9, 0.6)
    return finish(b, 0.3, 1.06 if day else 0.62)


n = make(0)
save(n, "bridge_night")
d = make(1)
save(d, "bridge_day")
