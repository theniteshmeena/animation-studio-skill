"""Skies, mountains, water, trees, floors; putting a background together"""

import os
from arch import *
import cv2

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "plates", "")


def rgbf(im):
    return np.asarray(im.convert("RGB"), F) / 255


def grad(w, h, st, x0=None):  # vertical gradient, stops [(y0..1,hex)]
    y = np.linspace(0, 1, h)
    p = [a for a, _ in st]
    c = np.array([hx(b) for _, b in st])
    return np.dstack([np.interp(y, p, c[:, i])[:, None] * np.ones((1, w)) for i in range(3)]).astype(F)


def over(b, im, x=0, y=0, a=1.0, tint=None, tk=0.0, mul=None):  # im = RGBA image or array
    q = np.asarray(im, F) / 255 if not isinstance(im, np.ndarray) else im
    h, w = q.shape[:2]
    x, y = int(x), int(y)
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(b.shape[1], x + w), min(b.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return b
    q = q[y0 - y : y1 - y, x0 - x : x1 - x]
    c = q[..., :3]
    al = q[..., 3:4] * a
    if mul is not None:
        c = c * hx(mul)
    if tint:
        c = c * (1 - tk) + hx(tint) * tk
    b[y0:y1, x0:x1] = b[y0:y1, x0:x1] * (1 - al) + c * al
    return b


def screen(b, c, a):
    a = a[..., None] if a.ndim == 2 else a
    b[:] = 1 - (1 - b) * (1 - np.clip(hx(c) if isinstance(c, str) else c, 0, 1) * np.clip(a, 0, 1))
    return b


def rad(w, h, cx, cy, r, p=2.0):
    y, x = np.mgrid[0:h, 0:w].astype(F)
    return np.clip(1 - np.hypot(x - cx, y - cy) / r, 0, 1) ** p


def sun(b, cx, cy, r, core="#fff6d8", glow="#ffb95a", R=900, g=0.9):
    h, w = b.shape[:2]
    screen(b, glow, rad(w, h, cx, cy, R, 2.2) * g)
    screen(b, "#ffe2a0", rad(w, h, cx, cy, R * 0.42, 2.0) * g * 0.9)
    if r > 0:
        y, x = np.mgrid[0:h, 0:w].astype(F)
        d = np.clip((r - np.hypot(x - cx, y - cy)) / 1.6 + 0.5, 0, 1)[..., None]
        b[:] = b * (1 - d) + hx(core) * d
    return b


def rays(b, cx, cy, R, n, c, a, seed=1, a0=0, a1=2 * np.pi, soft=6):
    h, w = b.shape[:2]
    q = np.zeros((h // 2, w // 2), F)
    r = np.random.default_rng(seed)
    for i in range(n):
        t = a0 + (a1 - a0) * (i + r.random() * 0.8) / n
        k = 0.010 + 0.045 * r.random()
        l = R * (0.6 + 0.4 * r.random())
        p = (
            np.array(
                [
                    [cx, cy],
                    [cx + np.cos(t - k) * l, cy + np.sin(t - k) * l],
                    [cx + np.cos(t + k) * l, cy + np.sin(t + k) * l],
                ]
            )
            / 2
        )
        m = np.zeros_like(q)
        cv2.fillPoly(m, [p.astype(np.int32)], float(0.3 + 0.7 * r.random()))
        q = np.maximum(q, m)
    q = cv2.GaussianBlur(q, (0, 0), soft)
    q = cv2.resize(q, (w, h))
    return screen(b, c, q * a * rad(w, h, cx, cy, R, 0.8))


def stars(b, n, ymax, seed=1, k=1.0):
    h, w = b.shape[:2]
    r = np.random.default_rng(seed)
    q = np.zeros((h, w), F)
    for i in range(n):
        x, y = r.random() * w, r.random() ** 1.5 * ymax * h
        s = 0.7 + r.random() ** 4 * 2.4
        cv2.circle(q, (int(x * 8), int(y * 8)), int(s * 8), float(0.35 + 0.65 * r.random()), -1, cv2.LINE_AA, 3)
        if s > 2:
            for dx, dy in ((1, 0), (0, 1)):
                cv2.line(
                    q,
                    (int(x - dx * s * 4), int(y - dy * s * 4)),
                    (int(x + dx * s * 4), int(y + dy * s * 4)),
                    0.4,
                    1,
                    cv2.LINE_AA,
                )
    g = cv2.GaussianBlur(q, (0, 0), 3)
    return screen(b, "#fff2d8", np.clip(q + g * 1.4, 0, 1) * k)


def clouds(
    b, y0, y1, seed, light, mid, shade, cover=0.5, cell=260, sun=(0, -1), a=1.0, soft=0.16, ax=2.2, lum=1.4, band=None
):
    h, w = b.shape[:2]
    H = int(y1 - y0)
    n = fnoise(H, w, cell, seed, 6, 0.52, ax=ax)
    n2 = fnoise(H, w, cell * 2.2, seed + 9, 3, ax=ax * 1.2)
    d = n * 0.72 + n2 * 0.28
    d = (d - d.min()) / (d.max() - d.min())
    e = np.linspace(0, 1, H)[:, None]
    env = np.clip(np.minimum(e / 0.22, (1 - e) / 0.18), 0, 1) if band is None else band(e)
    th = 1 - cover
    m = np.clip((d - th) / soft, 0, 1) * env
    m = m * m * (3 - 2 * m)
    dn = cv2.GaussianBlur(d, (0, 0), 5)
    sx, sy = sun
    o = int(cell * 0.10)
    sh = nd.shift(dn, (-sy * o * -1, -sx * o * -1), order=1, mode="nearest")
    sh = nd.shift(dn, (-sy * o, -sx * o), order=1, mode="nearest")
    li = np.clip(0.5 + (dn - sh) * lum * 4.2, 0, 1)
    thick = np.clip((d - th) / 0.35, 0, 1)
    li = np.clip(li * (1.12 - 0.35 * thick), 0, 1)[..., None]
    c = np.where(
        li < 0.5, hx(shade) * (1 - li * 2) + hx(mid) * li * 2, hx(mid) * (2 - li * 2) + hx(light) * (li * 2 - 1)
    )
    al = (m * a)[..., None]
    y0 = int(y0)
    b[y0 : y0 + H] = b[y0 : y0 + H] * (1 - al) + c * al
    return b


def ridge(
    w, h, seed, rough=0.55, pk=None, base=0.25, n=7
):  # skyline as heights 0..1 across w ; pk=[(x,height,width)]
    x = np.arange(w, dtype=F) / w
    o = np.zeros(w, F) + base
    for a, b, c in pk or []:
        o = np.maximum(o, b * np.clip(1 - np.abs(x - a) / c, 0, 1) ** 1.05)
    r = np.random.default_rng(seed)
    amp = 0.10 * rough
    f = 6
    for k in range(n):
        q = r.random(int(f) + 3) * 2 - 1
        o += amp * np.interp(x * f, np.arange(len(q)), q) * (0.35 + o)
        amp *= 0.56
        f *= 2.05
    return np.clip(o, 0, 1.05)


def mountain(
    w,
    h,
    seed,
    pk,
    rock="#6a6f90",
    snow="#ffffff",
    line=0.45,
    sun_=(-0.6, -0.45, 0.66),
    sunc="#ffe6c8",
    si=1.9,
    sky="#8fb0ff",
    ski=0.55,
    base=0.2,
    S=1,
    zs=1.3,
    trees=None,
    rough=0.6,
    cont=1.0,
):
    sk = ridge(w * S, h, seed, rough, pk, base)
    HH = h * S
    y = np.arange(HH, dtype=F)[:, None]
    top = HH * (1 - sk)[None, :]
    m = y >= top
    dp = np.clip((y - top) / HH, 0, 1)
    n = fnoise(HH, w * S, 170 * S, seed + 1, 7, 0.56, True)
    n2 = fnoise(HH, w * S, 60 * S, seed + 2, 5, 0.55, True, ax=0.6)
    H = (dp * 330 + n * 150 * cont + n2 * 52 * cont) * S * zs
    H = np.where(m, H, 0)
    gx = np.gradient(H, axis=1) / S
    gy = np.gradient(H, axis=0) / S
    iv = 1 / np.sqrt(gx * gx + gy * gy + 1)
    nx, ny, nz = -gx * iv, -gy * iv, iv
    l = np.array(sun_, F)
    l /= np.linalg.norm(l)
    ld = np.clip(nx * l[0] + ny * l[1] + nz * l[2], 0, 1)
    alt = 1 - y / HH
    sn = np.clip((alt - line + 0.22 * (n - 0.5) + 0.30 * (nz - 0.5)) / 0.10, 0, 1)
    v = 0.86 + 0.3 * (fnoise(HH, w * S, 9 * S, seed + 4, 3) - 0.5)
    C = lin(hx(rock))[None, None] * v[..., None] * (1 - sn[..., None]) + lin(hx(snow)) * sn[..., None]
    if trees:
        tk = np.clip((0.36 - alt + 0.2 * (n2 - 0.5)) / 0.08, 0, 1)[..., None]
        C = C * (1 - tk) + lin(hx(trees)) * tk * (0.6 + 0.8 * fnoise(HH, w * S, 7 * S, seed + 5, 2)[..., None])
    a = 1 - np.clip((blur(H, 14 * S) - H) / (26 * S), 0, 1) * 0.75
    o = C * (ld[..., None] * lin(hx(sunc)) * si + lin(hx(sky)) * ski * a[..., None])
    o = o * (1 + o / 6) / (1 + o) * 1.18
    c = srgb(o)
    al = np.clip((y - top) / 1.4 + 0.5, 0, 1)
    q = np.dstack([c, np.broadcast_to(al, m.shape)]).astype(F)
    return cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA) if S > 1 else q


def fog(b, y0, y1, c, a, seed=None, p=1.0):
    h, w = b.shape[:2]
    y = np.arange(h, dtype=F)
    k = np.clip((y - y0) / (y1 - y0), 0, 1) ** p * a
    k = k[:, None] * np.ones((1, w), F)
    if seed is not None:
        k = k * np.clip(0.35 + 1.3 * fnoise(h, w, 240, seed, 4, ax=2.6), 0, 1.2)
    k = np.clip(k, 0, 1)[..., None]
    b[:] = b * (1 - k) + hx(c) * k
    return b


def water(
    b, yh, y1=None, tint="#1c4a6a", tk=0.35, rip=1.0, seed=3, gl="#ffffff", ga=0.5, dark=0.12, sq=1.0, near=None
):  # mirror what stands above yh
    h, w = b.shape[:2]
    y1 = int(y1 or h)
    yh = int(yh)
    n = y1 - yh
    yy = np.arange(n, dtype=F)[:, None]
    xx = np.arange(w, dtype=F)[None, :]
    p = yy / n
    wv = fnoise(n, w, 26, seed, 4, ax=6.0)
    wv2 = fnoise(n, w, 9, seed + 1, 3, ax=8.0)
    st = (wv - 0.5) * (4 + 90 * p) * rip + (wv2 - 0.5) * (2 + 34 * p) * rip
    sy = np.clip(yh - 2 - yy * sq + st * 1.0, 0, yh - 1)
    sx = np.clip(xx + (wv2 - 0.5) * (3 + 26 * p) * rip, 0, w - 1)
    R = cv2.remap(
        b[:yh].copy(), np.broadcast_to(sx, (n, w)).astype(F), np.broadcast_to(sy, (n, w)).astype(F), cv2.INTER_LINEAR
    )
    k = (tk * (0.75 + 0.5 * p))[..., None]
    R = R * (1 - k) + hx(tint) * k * np.ones((n, w, 1), F)
    R *= 1 - dark
    if near:
        R = R * (1 - (p**1.6 * 0.7)[..., None]) + hx(near) * (p**1.6 * 0.7)[..., None]
    g_ = np.gradient(st, axis=0)
    hl = np.clip(g_ * 0.9 - 0.55, 0, 1) * ga
    R = 1 - (1 - R) * (1 - hx(gl) * np.clip(hl, 0, 1)[..., None])
    b[yh:y1] = R
    return b


def floor(
    tex, w, yh, h, b, vx=None, nearw=1.0, farw=0.22, x0=None
):  # lay a flat square texture in perspective: far edge at yh
    th, tw = tex.shape[:2]
    vx = w / 2 if vx is None else vx
    src = np.float32([[0, 0], [tw, 0], [tw, th], [0, th]])
    fw = w * farw * 2.2
    nw = w * nearw * 3.2
    dst = np.float32([[vx - fw / 2, yh], [vx + fw / 2, yh], [vx + nw / 2, h], [vx - nw / 2, h]])
    M = cv2.getPerspectiveTransform(src, dst)
    q = cv2.warpPerspective(tex, M, (w, h), flags=cv2.INTER_AREA)
    m = cv2.warpPerspective(np.ones((th, tw), F), M, (w, h))
    m = m[..., None]
    b[:] = b * (1 - m) + q[..., :3] * m
    return b


def tiles(n=8, c1="#e8d8c0", c2="#b98a68", c3="#8a3a3a", px=1600, seed=2, inlay=True, gl=0.25, joint="#5a4030"):
    s = Rel(px, px, 1, seed)
    s.box(0, 0, px, px, 0, 0, c1)
    c = px / n
    for i in range(n):
        for j in range(n):
            x, y = (i + 0.5) * c, (j + 0.5) * c
            k = 0.93 + 0.14 * s.R.random()
            s.box(
                x - c / 2 + 1.4,
                y - c / 2 + 1.4,
                x + c / 2 - 1.4,
                y + c / 2 - 1.4,
                2,
                2,
                tohex(hx(c1 if (i + j) % 2 else mixh(c1, c2, 0.55)) * k),
            )
            if inlay:
                q = s.g(x - c / 2, y - c / 2, x + c / 2, y + c / 2)
                sl, X, Y = q
                u, v = (X - x) / (c / 2), (Y - y) / (c / 2)
                d = np.hypot(u, v)
                a = np.arctan2(v, u)
                st = np.abs(u) + np.abs(v)
                s.put(sl, 2.3 + 0 * d, (st > 0.86) & (st < 0.92), c3)
                s.put(sl, 2.3 + 0 * d, (d < 0.50 + 0.13 * np.cos(a * 8)) & (d > 0.42 + 0.13 * np.cos(a * 8)), c3)
                s.put(sl, 2.4 + 0 * d, d < 0.26 + 0.10 * np.cos(a * 8), c2)
                s.put(sl, 2.5 + 0 * d, d < 0.09, c3)
    s.weather(0.05, 0.12, 0)
    s.shade(sun=(-0.3, -0.5, 0.8), si=1.9, sh=0.3, shl=8, ao=0.8, spec=gl)
    return rgbf(s.img(clar=0.1))


def mixh(a, b, k):
    return tohex(mixc(a, b, k))


def leafy(
    w, h, cl, n, seed, pal, ls=(6, 13), kind="oval", light=(-0.45, -0.8), S=2, back=None, al=1.0
):  # cl=[(x,y,rx,ry)] clusters ; pal dark..light
    W, H = int(w * S), int(h * S)
    im = np.zeros((H, W, 4), np.uint8)
    r = np.random.default_rng(seed)
    P = [hx(c) * 255 for c in pal]
    L = []
    ar = np.array([c[2] * c[3] for c in cl])
    ar = ar / ar.sum()
    for k, (cx, cy, rx, ry) in enumerate(cl):
        for i in range(int(n * ar[k]) + 1):
            a = r.random() * 2 * np.pi
            q = r.random() ** 0.5
            x, y = np.cos(a) * q, np.sin(a) * q
            z = np.sqrt(max(0, 1 - q * q)) * (r.random() * 0.9 + 0.1)
            li = (
                0.42
                + 0.40 * (x * light[0] + y * light[1])
                + 0.30 * z
                + (r.random() - 0.5) * 0.30
                - 0.18 * (cy / h - 0.3)
            )
            L.append(
                (
                    z * 0.6 + k * 0.02 + r.random() * 0.35,
                    cx + x * rx,
                    cy + y * ry,
                    li,
                    r.random() * 6.28,
                    ls[0] + (ls[1] - ls[0]) * r.random(),
                )
            )
    L.sort(key=lambda t: t[0])
    sh = 4
    if back:
        for cx, cy, rx, ry in cl:
            cv2.ellipse(
                im,
                (int(cx * S), int(cy * S)),
                (int(rx * S * 0.82), int(ry * S * 0.82)),
                0,
                0,
                360,
                tuple(int(v) for v in (hx(back) * 255)) + (255,),
                -1,
                cv2.LINE_AA,
            )
    for z, x, y, li, a, l in L:
        t = np.clip(li, 0, 0.999) * (len(P) - 1)
        i = int(t)
        c = P[i] * (1 - (t - i)) + P[i + 1] * (t - i)
        l *= S
        ca, sa = np.cos(a), np.sin(a)
        if kind == "heart":
            sp = [
                (-0.62, 0),
                (-0.50, -0.42),
                (-0.10, -0.56),
                (0.30, -0.34),
                (0.62, -0.10),
                (1.25, 0),
                (0.62, 0.10),
                (0.30, 0.34),
                (-0.10, 0.56),
                (-0.50, 0.42),
            ]
        else:
            sp = [(-0.8, 0), (-0.35, -0.32), (0.25, -0.34), (0.9, 0), (0.25, 0.34), (-0.35, 0.32)]
        p = np.array([[(x * S + (u * ca - v * sa) * l), (y * S + (u * sa + v * ca) * l)] for u, v in sp])
        cv2.fillPoly(im, [(p * 16).astype(np.int32)], tuple(int(v) for v in c) + (255,), cv2.LINE_AA, 4)
        if l > 9 * S * 0.8:
            cv2.line(
                im,
                (int((x * S - ca * l * 0.6) * 16), int((y * S - sa * l * 0.6) * 16)),
                (int((x * S + ca * l * 0.8) * 16), int((y * S + sa * l * 0.8) * 16)),
                tuple(int(v) for v in np.clip(c * 1.22, 0, 255)) + (255,),
                1,
                cv2.LINE_AA,
                4,
            )
    q = im.astype(F) / 255
    q[..., :3] *= q[..., 3:4]
    q = cv2.resize(q, (int(w), int(h)), interpolation=cv2.INTER_AREA)
    a = q[..., 3:4]
    q[..., :3] = np.where(a > 1e-3, q[..., :3] / np.maximum(a, 1e-3), 0)
    return q


def limb(im, pts, c0, c1, c2, seed=1, S=2):  # bark: pts [(x,y,r)] drawn into an RGBA uint8 at S
    r = np.random.default_rng(seed)
    p = np.array(pts, float)
    t = np.linspace(0, len(p) - 1, len(p) * 14)
    q = np.array([np.interp(t, np.arange(len(p)), p[:, i]) for i in range(3)]).T
    for i in range(len(q) - 1):
        (x0, y0, a), (x1, y1, b) = q[i], q[i + 1]
        d = np.hypot(x1 - x0, y1 - y0) + 1e-6
        nx, ny = -(y1 - y0) / d, (x1 - x0) / d
        m = int(max(5, a * 0.8))
        for j in range(m):
            u0, u1 = -1 + 2 * j / m, -1 + 2 * (j + 1.15) / m
            u = (u0 + u1) / 2
            li = (
                0.52
                - 0.46 * u * np.sign(-nx if abs(nx) > 0.2 else 1)
                - 0.25 * u * u
                + (np.sin(j * 7.3 + seed) * 0.5) * 0.34
                + (r.random() - 0.5) * 0.12
            )
            li = np.clip(li, 0, 1)
            c = (
                (hx(c0) * (1 - li * 2) + hx(c1) * li * 2)
                if li < 0.5
                else (hx(c1) * (2 - li * 2) + hx(c2) * (li * 2 - 1))
            )
            P = (
                np.array(
                    [
                        [x0 + nx * u0 * a, y0 + ny * u0 * a],
                        [x0 + nx * u1 * a, y0 + ny * u1 * a],
                        [x1 + nx * u1 * b, y1 + ny * u1 * b],
                        [x1 + nx * u0 * b, y1 + ny * u0 * b],
                    ]
                )
                * S
            )
            cv2.fillPoly(im, [(P * 16).astype(np.int32)], tuple(int(v * 255) for v in c) + (255,), cv2.LINE_AA, 4)


def finish(b, paint=0.35, sat=1.06, con=1.03):
    q = (np.clip(b, 0, 1) * 255).astype(np.uint8)
    if paint:
        e = cv2.bilateralFilter(q, 7, 26, 5)
        q = (q * (1 - paint) + e * paint).astype(F) / 255
    else:
        q = q.astype(F) / 255
    l = q.mean(2, keepdims=True)
    q = l + (q - l) * sat
    q = (q - 0.5) * con + 0.5
    return np.clip(q, 0, 1)


def save(b, n, q=93):
    if b.shape[2] == 4:
        Image.fromarray((np.clip(b, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(OUT + n + ".png")
        print(n, b.shape, "png")
        return
    r = np.random.default_rng(1).normal(0, 0.0022, b.shape[:2])[..., None]
    Image.fromarray((np.clip(b + r, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
        OUT + n + ".jpg", quality=q, subsampling=0
    )
    print(n, b.shape, "jpg")


def garland(
    im, pts, r, seed=1, cols=("#ff8a1e", "#ffb52e", "#ffd24a", "#e8641a"), S=1
):  # marigolds along a line into an RGBA float array
    rr = np.random.default_rng(seed)
    p = np.array(pts, float)
    d = np.r_[0, np.cumsum(np.hypot(*(p[1:] - p[:-1]).T))]
    n = int(d[-1] / (r * 1.25))
    H, W = im.shape[:2]
    for i in range(n + 1):
        t = d[-1] * i / n
        x = np.interp(t, d, p[:, 0])
        y = np.interp(t, d, p[:, 1])
        c = hx(cols[rr.integers(len(cols))])
        R = r * (0.9 + 0.25 * rr.random())
        for k, (f, m) in enumerate(((1.12, 0.50), (1, 0.86), (0.78, 1.02), (0.52, 1.16), (0.28, 0.86))):
            a = rr.random() * 6
            pp = []
            N = 11
            for j in range(N * 2):
                q = R * f * (1 if j % 2 else 0.80)
                pp.append((x + np.cos(a + j * np.pi / N) * q, y + np.sin(a + j * np.pi / N) * q))
            cc = np.clip(c * m, 0, 1)
            cv2.fillPoly(
                im, [(np.array(pp) * 16).astype(np.int32)], tuple(float(v) for v in cc) + (1.0,), cv2.LINE_AA, 4
            )
    return im
