"""Carved buildings as height fields: every bead, petal and statue is real relief, lit by one sun, with shade in the hollows and cast shadows.
Units = film pixels; S = supersampling. z grows toward the viewer."""

import numpy as np
from scipy import ndimage as nd
from PIL import Image

F = np.float32


def hx(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], F)


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(F)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055).astype(F)


def L_(h):
    return lin(hx(h))


def mixc(a, b, k):
    return hx(a) * (1 - k) + hx(b) * k


def tohex(c):
    return "#%02x%02x%02x" % tuple(int(np.clip(v, 0, 1) * 255 + 0.5) for v in c)


def fnoise(h, w, cell, seed, oct=4, gain=0.5, ridge=False, ax=1.0):
    r = np.random.default_rng(seed)
    o = np.zeros((h, w), F)
    a = 1
    t = 0
    for k in range(oct):
        ch, cw = max(2, int(h / cell) + 3), max(2, int(w / (cell * ax)) + 3)
        n = r.random((ch, cw)).astype(F)
        z = nd.zoom(
            n,
            ((h + 2 * cell) / ch + 0.01, (w + 2 * cell * ax) / cw + 0.01),
            order=1 if cell < 3 else 3,
            mode="nearest",
            prefilter=False,
        )
        z = z[:h, :w]
        if z.shape != (h, w):
            z = np.pad(z, ((0, h - z.shape[0]), (0, w - z.shape[1])), mode="edge")
        if ridge:
            z = 1 - np.abs(2 * z - 1)
        o += a * z
        t += a
        a *= gain
        cell = cell / 2
        if cell < 1:
            break
    return o / t


class Rel:
    def __init__(s, w, h, S=2, seed=1):
        s.w, s.h, s.S = w, h, S
        s.W, s.HH = int(w * S), int(h * S)
        s.H = np.full((s.HH, s.W), -1e4, F)
        s.C = np.zeros((s.HH, s.W, 3), F)
        s.R = np.random.default_rng(seed)
        s.E = None
        s.G = np.zeros((s.HH, s.W), F)  # G gloss

    def g(s, x0, y0, x1, y1):
        S = s.S
        i0, i1 = max(0, int(np.floor(x0 * S))), min(s.W, int(np.ceil(x1 * S)))
        j0, j1 = max(0, int(np.floor(y0 * S))), min(s.HH, int(np.ceil(y1 * S)))
        if i1 <= i0 or j1 <= j0:
            return None
        X = ((np.arange(i0, i1, dtype=F) + 0.5) / S)[None, :]
        Y = ((np.arange(j0, j1, dtype=F) + 0.5) / S)[:, None]
        return (slice(j0, j1), slice(i0, i1)), X, Y

    def put(s, sl, hh, m, col=None, mode="max", gl=None, var=0):
        H = s.H[sl]
        hh = np.broadcast_to(hh, H.shape)
        m = np.broadcast_to(m, H.shape)
        if mode == "max":
            u = m & (hh > H)
        elif mode == "cut":
            u = m & (hh < H) & (H > -5e3)
        elif mode == "add":
            u = m & (H > -5e3)
            H[u] += hh[u]
            if col is not None:
                s.C[sl][u] = L_(col) if isinstance(col, str) else col
            return
        else:
            u = m
        H[u] = hh[u]
        if col is not None:
            c = L_(col) if isinstance(col, str) else np.asarray(col, F)
            if c.ndim == 3:
                s.C[sl][u] = np.broadcast_to(c, H.shape + (3,))[u]
            else:
                s.C[sl][u] = c * (1 + var)
        if gl is not None:
            s.G[sl][u] = gl

    # ---------- solids
    def box(s, x0, y0, x1, y1, z, b=2.0, col=None, **k):
        q = s.g(x0, y0, x1, y1)
        if not q:
            return
        sl, X, Y = q
        d = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y))
        s.put(sl, z - b * (1 - np.clip(d / b, 0, 1)) ** 2 if b > 0 else np.full(d.shape, z, F), d > 0, col, **k)

    def tor(s, x0, x1, yc, r, z, k=1.0, col=None, end=1, **kw):
        q = s.g(x0, yc - r, x1, yc + r)
        if not q:
            return
        sl, X, Y = q
        t = np.clip(1 - ((Y - yc) / r) ** 2, 0, 1)
        e = np.clip(np.minimum(X - x0, x1 - X) / r, 0, 1) if end else 1
        s.put(
            sl,
            z + k * r * np.sqrt(t * (1 - (1 - e) ** 2) if end else t) + 0 * X,
            (t > 0) & (X > x0) & (X < x1),
            col,
            **kw
        )

    def cove(
        s, x0, x1, y0, y1, z0, z1, p=2.0, col=None, **kw
    ):  # sloping / hollow band, z0 at the top edge, z1 at the bottom
        q = s.g(x0, y0, x1, y1)
        if not q:
            return
        sl, X, Y = q
        u = np.clip((Y - y0) / (y1 - y0), 0, 1)
        s.put(sl, z0 + (z1 - z0) * u**p + 0 * X, (X > x0) & (X < x1), col, **kw)

    def lathe(
        s, xc, prof, z, k=1.0, col=None, rib=0, rd=0.08, tw=0, xs=None, **kw
    ):  # prof: [(y,r)...] ; turned on a wheel
        ys = np.array([p[0] for p in prof], F)
        rs = np.array([p[1] for p in prof], F)
        rm = rs.max()
        q = s.g(xc - rm - 1, ys[0], xc + rm + 1, ys[-1])
        if not q:
            return
        sl, X, Y = q
        r = np.interp(Y[:, 0], ys, rs)[:, None].astype(F)
        u = (X - xc) / np.maximum(r, 0.01)
        m = np.abs(u) < 1
        v = np.sqrt(np.clip(1 - u * u, 0, 1))
        hh = z + k * r * v
        if rib:
            th = np.arcsin(np.clip(u, -1, 1))
            hh = hh - k * r * rd * (0.5 - 0.5 * np.cos(th * rib + tw * (Y - ys[0])))
        s.put(sl, hh, m, col, **kw)

    def bead(s, x, y, r, z, k=1.0, col=None, ry=None, **kw):
        ry = ry or r
        q = s.g(x - r, y - ry, x + r, y + ry)
        if not q:
            return
        sl, X, Y = q
        d = 1 - ((X - x) / r) ** 2 - ((Y - y) / ry) ** 2
        s.put(sl, z + k * min(r, ry) * np.sqrt(np.clip(d, 0, 1)), d > 0, col, **kw)

    def cap(s, x0, y0, x1, y1, r0, r1, z, k=1.0, col=None, **kw):  # rounded limb
        r = max(r0, r1)
        q = s.g(min(x0, x1) - r, min(y0, y1) - r, max(x0, x1) + r, max(y0, y1) + r)
        if not q:
            return
        sl, X, Y = q
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((X - x0) * dx + (Y - y0) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
        rr = r0 + (r1 - r0) * t
        d2 = (X - x0 - dx * t) ** 2 + (Y - y0 - dy * t) ** 2
        s.put(sl, z + k * np.sqrt(np.clip(rr * rr - d2, 0, None)), d2 < rr * rr, col, **kw)

    def ring(s, x, y, r, w, z, k=1.0, col=None, a0=None, a1=None, **kw):
        R = r + w
        q = s.g(x - R, y - R, x + R, y + R)
        if not q:
            return
        sl, X, Y = q
        d = np.hypot(X - x, Y - y)
        t = 1 - ((d - r) / w) ** 2
        m = t > 0
        if a0 is not None:
            a = np.arctan2(Y - y, X - x)
            m = m & (a > a0) & (a < a1)
        s.put(sl, z + k * w * np.sqrt(np.clip(t, 0, 1)), m, col, **kw)

    def disc(s, x, y, r, z, b=2.0, col=None, **kw):
        q = s.g(x - r, y - r, x + r, y + r)
        if not q:
            return
        sl, X, Y = q
        d = r - np.hypot(X - x, Y - y)
        s.put(sl, z - b * (1 - np.clip(d / b, 0, 1)) ** 2, d > 0, col, **kw)

    # ---------- rows of carving (whole row at once)
    def cells(s, x0, x1, y0, y1, n):
        q = s.g(x0, y0, x1, y1)
        if not q:
            return None
        sl, X, Y = q
        c = (x1 - x0) / n
        i = np.floor((X - x0) / c)
        u = ((X - x0) / c - i) * 2 - 1
        v = (Y - y0) / (y1 - y0)
        return sl, X, Y, u, v, i, c

    def petals(s, x0, x1, y0, y1, n, z, h=4.0, up=True, col=None, tip=0, off=0, **kw):
        q = s.cells(x0, x1, y0, y1, n)
        if not q:
            return
        sl, X, Y, u, v, i, c = q
        v = v if up else 1 - v
        w = np.sqrt(np.clip(1 - (np.clip((0.62 - v) / 0.62, 0, 1)) ** 2.2, 0, 1)) * 0.97
        w = np.where(v > 0.62, 0.97 * (1 - 0.12 * (v - 0.62) / 0.38), w)
        if tip:
            w = np.where(
                v < 0.66,
                0.99 * np.sin(np.pi / 2 * np.clip(v / 0.66, 0, 1)) ** 0.92,
                0.99 * (1 - 0.30 * np.clip((v - 0.66) / 0.34, 0, 1) ** 1.6),
            )
            w = np.maximum(w, 1e-3)
        t = np.clip(1 - (u / np.maximum(w, 0.01)) ** 2, 0, 1)
        inn = np.clip(1 - (u / np.maximum(w * 0.62, 0.01)) ** 2, 0, 1) * (v > 0.22)
        rg = (0.10 * np.exp(-((u / 0.07) ** 2)) + 0.05 * np.cos(u / np.maximum(w, 0.05) * 9)) if tip else 0
        s.put(
            sl,
            z + h * (0.72 * np.sqrt(t) + 0.28 * np.sqrt(inn) + rg) * np.clip(v * 3.2, 0, 1) ** 0.5,
            (t > 0) & (np.abs(u) < w),
            col,
            **kw
        )

    def dentils(s, x0, x1, y0, y1, n, z, h=3.0, gap=0.34, col=None, **kw):
        q = s.cells(x0, x1, y0, y1, n)
        if not q:
            return
        sl, X, Y, u, v, i, c = q
        d = np.minimum((1 - gap - np.abs(u)) * c / 2, np.minimum(Y - y0, y1 - Y))
        s.put(sl, z + h * np.clip(d / 1.4, 0, 1), d > 0, col, **kw)

    def beads(s, x0, x1, y, r, n, z, k=1.0, col=None, **kw):
        q = s.cells(x0, x1, y - r, y + r, n)
        if not q:
            return
        sl, X, Y, u, v, i, c = q
        d = 1 - ((u * c / 2) / r) ** 2 - ((Y - y) / r) ** 2
        s.put(sl, z + k * r * np.sqrt(np.clip(d, 0, 1)), d > 0, col, **kw)

    def gavs(s, x0, x1, yb, h_, n, z, h=4.0, col=None, inner=None, **kw):  # row of horseshoe arches standing on yb
        q = s.cells(x0, x1, yb - h_, yb, n)
        if not q:
            return
        sl, X, Y, u, v, i, c = q
        R = min(c * 0.47, h_ * 0.56)
        cx = u * c / 2
        cy = Y - (yb - R * 0.86)
        d = np.hypot(cx, cy)
        pt = (np.abs(cx) < np.clip((cy + R * 1.75) * 0.40, 0, None)) & (cy < -R * 0.7) & (cy > -h_ + R * 0.86)
        t = 1 - ((d - R * 0.74) / (R * 0.26)) ** 2
        rg = (t > 0) & (cy < R * 0.62)
        s.put(sl, z + h * np.sqrt(np.clip(t, 0, 1)), rg, col, **kw)
        s.put(sl, z + h * 0.8, pt, col, **kw)
        i2 = 1 - (d / (R * 0.40)) ** 2
        s.put(sl, z + h * 0.8 * np.sqrt(np.clip(i2, 0, 1)), i2 > 0, inner or col, **kw)

    def scroll(s, x0, x1, yc, a, lam, z, w=2.2, h=3.0, col=None, **kw):  # running vine with leaves
        q = s.g(x0, yc - a * 1.5, x1, yc + a * 1.5)
        if not q:
            return
        sl, X, Y = q
        ph = (X - x0) / lam * 2 * np.pi
        yy = yc + a * 0.62 * np.sin(ph)
        sl_ = a * 0.62 * 2 * np.pi / lam * np.cos(ph)
        d = np.abs(Y - yy) / np.sqrt(1 + sl_**2)
        t = 1 - (d / w) ** 2
        s.put(sl, z + h * np.sqrt(np.clip(t, 0, 1)), t > 0, col, **kw)
        k = np.round((X - x0) / (lam / 2) - 0.5) + 0.5
        cx = x0 + k * lam / 2
        sg = np.where((np.floor(k).astype(int) % 2) == 0, -1.0, 1.0)
        cy = yc + sg * a * 0.10
        dd = np.hypot(X - cx, (Y - cy))
        th = np.arctan2(Y - cy, X - cx)
        rr = a * 0.62 * (0.74 + 0.26 * np.cos(th * 5))
        t2 = 1 - (dd / rr) ** 2
        s.put(sl, z + h * 1.1 * np.sqrt(np.clip(t2, 0, 1)), (t2 > 0) & (X > x0 + 3) & (X < x1 - 3), col, **kw)

    def diamonds(s, x0, x1, y0, y1, n, z, h=3.0, col=None, **kw):
        q = s.cells(x0, x1, y0, y1, n)
        if not q:
            return
        sl, X, Y, u, v, i, c = q
        d = 1 - np.abs(u) - np.abs(v * 2 - 1)
        s.put(sl, z + h * np.clip(d * 1.6, 0, 1) - h * 0.55 * np.clip((d - 0.45) * 3, 0, 1), d > 0.02, col, **kw)

    def jaali(s, x0, y0, x1, y1, c, z, dep=8.0, **kw):  # pierced screen
        q = s.g(x0, y0, x1, y1)
        if not q:
            return
        sl, X, Y = q
        nx = max(1, round((x1 - x0) / c))
        ny = max(1, round((y1 - y0) / c))
        u = ((X - x0) / (x1 - x0) * nx % 1) * 2 - 1
        v = ((Y - y0) / (y1 - y0) * ny % 1) * 2 - 1
        r = np.hypot(u, v)
        th = np.arctan2(v, u)
        st = r < 0.70 + 0.16 * np.cos(th * 8)
        cr = np.hypot(np.abs(u) - 1, np.abs(v) - 1) < 0.24
        s.put(sl, np.full(st.shape, z - dep, F), st | cr, mode="cut", **kw)

    # ---------- masks with bevelled lips
    def mask(
        s, x0, y0, x1, y1, m, z, b=2.0, col=None, mode="max", rim=None, rh=4.0, rcol=None, **kw
    ):  # m(X,Y)->bool ; rim = width of a raised moulding round the shape
        pad = (rim or 0) + 2
        q = s.g(x0 - pad, y0 - pad, x1 + pad, y1 + pad)
        if not q:
            return
        sl, X, Y = q
        M = np.broadcast_to(m(X, Y), (Y.shape[0], X.shape[1]))
        if mode == "max":
            d = nd.distance_transform_edt(M) / s.S
            s.put(sl, z - b * (1 - np.clip(d / b, 0, 1)) ** 2, M, col, **kw)
        else:
            s.put(sl, np.full(M.shape, z, F), M, col, "cut", **kw)
        if rim:
            d = nd.distance_transform_edt(~M) / s.S
            t = 1 - ((d - rim / 2) / (rim / 2)) ** 2
            base = s.H[sl].copy()
            u = (~M) & (d < rim) & (base > -5e3)
            hh = base + rh * np.sqrt(np.clip(t, 0, 1))
            s.H[sl][u] = hh[u]
            if rcol:
                s.C[sl][u] = L_(rcol)

    def poly(s, pts, z, b=2.0, col=None, **kw):
        from PIL import ImageDraw

        p = np.array(pts, float)
        x0, y0 = p.min(0)
        x1, y1 = p.max(0)

        def m(X, Y):
            im = Image.new("L", (X.shape[1], Y.shape[0]), 0)
            ox, oy = X[0, 0] - 0.5 / s.S, Y[0, 0] - 0.5 / s.S
            ImageDraw.Draw(im).polygon([((a - ox) * s.S, (c - oy) * s.S) for a, c in pts], fill=1)
            return np.asarray(im) > 0

        s.mask(x0, y0, x1, y1, m, z, b, col, **kw)

    # ---------- surface
    def courses(
        s, x0, y0, x1, y1, ch, z0=None, g=1.6, dep=1.6, hv=0.8, cv=0.10, asp=2.2, seed=1, only=None
    ):  # stone blocks on whatever is already there
        q = s.g(x0, y0, x1, y1)
        if not q:
            return
        sl, X, Y = q
        r = np.random.default_rng(seed)
        row = np.floor((Y - y0) / ch).astype(int)
        nr = row.max() + 2
        off = r.random(nr)[row] * ch * asp
        wd = (ch * asp * (0.8 + 0.5 * r.random(nr)))[row]
        c = np.floor((X - x0 + off) / wd).astype(int)
        fx = ((X - x0 + off) / wd - c) * wd
        fx = np.minimum(fx, wd - fx)
        fy = (Y - y0) - row * ch
        fy = np.minimum(fy, ch - fy)
        d = np.minimum(fx, fy)
        rv = np.sin(row * 12.9898 + c * 78.233 + seed) * 43758.5453
        rv = rv - np.floor(rv)
        H = s.H[sl]
        m = H > -5e3
        if only is not None:
            m = m & (np.abs(H - only) < 1.5)
        dh = -dep * (1 - np.clip(d / g, 0, 1)) ** 2 + hv * (rv - 0.5)
        H[m] += dh[m].astype(F)
        k = (1 + cv * (rv * 2 - 1)) * (1 - 0.35 * (1 - np.clip(d / g, 0, 1)) ** 2)
        s.C[sl][m] *= k[m][:, None].astype(F)

    def weather(s, amt=0.12, rough=0.5, stain=0.35, seed=5, moss=None):
        h, w = s.H.shape
        n = fnoise(h, w, 90 * s.S, seed, 5)
        n2 = fnoise(h, w, 5 * s.S, seed + 1, 3)
        m = s.H > -5e3
        s.H[m] += ((n2 - 0.5) * rough * 2)[m]
        s.C *= (1 + amt * 2 * (n - 0.5) + amt * 0.9 * (n2 - 0.5))[..., None]
        # dark tears under every ledge
        Hb = np.where(m, s.H, 0)
        led = np.clip(nd.shift(Hb, (int(5 * s.S), 0), order=0) - Hb, 0, 12) / 12
        st = nd.uniform_filter1d(led, int(60 * s.S), axis=0, origin=-int(28 * s.S))
        st *= fnoise(h, w, 10 * s.S, seed + 2, 3, ax=0.35) * 1.6
        s.C *= (1 - stain * np.clip(st * 2.2, 0, 1))[..., None]
        if moss:
            k = np.clip((fnoise(h, w, 60 * s.S, seed + 3, 5) - 0.52) * 4, 0, 1) * np.clip(led * 3 + 0.25, 0, 1) * 0.6
            s.C = s.C * (1 - k[..., None]) + L_(moss) * k[..., None]

    # ---------- light
    def shade(
        s,
        sun=(-0.55, -0.62, 0.62),
        sunc="#fff0d0",
        si=2.6,
        sky="#a8c8ff",
        ski=0.55,
        bnc="#d8a070",
        bi=0.30,
        ao=1.0,
        sh=0.86,
        shl=70,
        k=1.0,
        spec=0.10,
        lamps=(),
        rimc=None,
        rimi=0,
        fog=None,
        pre=None,
    ):
        S = s.S
        m = s.H > -5e3
        fl = float(s.H[m].min()) if m.any() else 0
        H = np.where(m, s.H, fl - 30).astype(F)
        dx = np.empty_like(H)
        dy = np.empty_like(H)
        dx[:, 1:-1] = (H[:, 2:] - H[:, :-2]) * S * 0.5
        dx[:, 0] = 0
        dx[:, -1] = 0
        dy[1:-1] = (H[2:] - H[:-2]) * S * 0.5
        dy[0] = 0
        dy[-1] = 0
        dx = np.clip(dx * k, -4, 4)
        dy = np.clip(dy * k, -4, 4)
        iv = 1 / np.sqrt(dx * dx + dy * dy + 1)
        nx, ny, nz = -dx * iv, -dy * iv, iv
        l = np.array(sun, F)
        l /= np.linalg.norm(l)
        ld = np.clip(nx * l[0] + ny * l[1] + nz * l[2], 0, 1)
        # cast shadows
        if sh > 0:
            occ = np.zeros_like(H)
            n = int(max(4, shl * S / 2.5))
            st = 2.5 / S
            hl = np.hypot(l[0], l[1]) + 1e-6
            ux, uy = l[0] / hl, l[1] / hl
            sp = l[2] / hl
            i = 1.0
            while i * st < shl:
                d = i * st
                ox, oy = int(round(ux * d * S)), int(round(uy * d * S))
                q = roll(H, -oy, -ox)
                np.maximum(occ, np.clip((q - H - d * sp) / (1.2 + d * 0.05), 0, 1), out=occ)
                i *= 1.10 if i > 6 else 1
                i += 0 if i > 6.0 else 1
            ld *= 1 - sh * nd.gaussian_filter(occ, 0.7 * S)
        a = np.ones_like(H)
        for r, w in ((2.2, 0.30), (7, 0.34), (22, 0.30), (60, 0.20)):
            b = blur(H, r * S)
            a *= 1 - np.clip((b - H) / (r * 1.15), 0, 1) * w * ao
        up = np.clip(0.5 - 0.5 * ny, 0, 1)
        amb = (L_(bnc) * bi)[None, None] * (1 - up)[..., None] + (L_(sky) * ski)[None, None] * up[..., None]
        o = s.C * (ld[..., None] * L_(sunc) * si + amb * (a**1.6)[..., None])
        if spec:
            hv = l + np.array([0, 0, 1], F)
            hv /= np.linalg.norm(hv)
            sp_ = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1)
            o += ((sp_**26) * (ld > 0) * (spec + s.G) * si * 0.5 * a)[..., None] * L_(sunc)
        if len(lamps):
            yy = ((np.arange(s.HH, dtype=F) + 0.5) / S)[:, None]
            xx = ((np.arange(s.W, dtype=F) + 0.5) / S)[None, :]
            for x, y, z, r, c, I in lamps:
                vx, vy, vz = x - xx, y - yy, z - (H - fl)
                d2 = vx * vx + vy * vy + vz * vz
                d = np.sqrt(d2) + 1e-3
                nl = np.clip((nx * vx + ny * vy + nz * vz) / d, 0, 1) * 0.86 + 0.14
                o += s.C * (nl * I * np.clip(1 - d / r, 0, 1) ** 2 * (0.45 + 0.55 * a))[..., None] * L_(c)
        if rimc:
            o += (np.clip(ny * -1 - 0.35, 0, 1) * rimi * a)[..., None] * L_(rimc) * (0.35 + s.C)
        if s.E is not None:
            o += s.E
        s.O = o
        s.A = m
        s.AO = a
        return s

    def img(s, exp=1.0, con=1.0, sat=1.0, clar=0.35):
        o = s.O * exp
        o = o * (1 + o / 6) / (1 + o) * 1.18
        c = srgb(o)
        if clar:
            lum = c.mean(2)
            d = lum - blur(lum, 9 * s.S)
            c = np.clip(c + (clar * d)[..., None], 0, 1)
        if con != 1:
            c = np.clip((c - 0.5) * con + 0.5, 0, 1)
        if sat != 1:
            l = c.mean(2, keepdims=True)
            c = np.clip(l + (c - l) * sat, 0, 1)
        a = s.A.astype(F)
        rgba = np.dstack([c * a[..., None], a])
        S = int(s.S)
        if S > 1:
            h, w = rgba.shape[0] // S, rgba.shape[1] // S
            rgba = rgba[: h * S, : w * S].reshape(h, S, w, S, 4).mean((1, 3))
        al = rgba[..., 3:4]
        rgb = np.where(al > 1e-3, rgba[..., :3] / np.maximum(al, 1e-3), 0)
        return Image.fromarray((np.dstack([rgb, al]) * 255 + 0.5).astype(np.uint8), "RGBA")


def roll(H, dy, dx):
    h, w = H.shape
    o = np.full_like(H, -1e4)
    y0, y1 = max(0, -dy), min(h, h - dy)
    x0, x1 = max(0, -dx), min(w, w - dx)
    # o[y,x]=H[y-dy... ] sample toward the light
    ys = slice(max(0, dy), min(h, h + dy))
    xs = slice(max(0, dx), min(w, w + dx))
    yd = slice(max(0, -dy), min(h, h - dy))
    xd = slice(max(0, -dx), min(w, w - dx))
    o[ys, xs] = H[yd, xd]
    return o


def blur(a, sg):
    if sg < 3:
        return nd.gaussian_filter(a, sg)
    f = max(1, int(sg / 2.2))
    h, w = a.shape
    H, W = h // f * f, w // f * f
    q = a[:H, :W].reshape(h // f, f, w // f, f).mean((1, 3))
    q = nd.gaussian_filter(q, sg / f)
    z = nd.zoom(q, (H / q.shape[0], W / q.shape[1]), order=1, grid_mode=True, mode="nearest")
    return np.pad(z, ((0, h - z.shape[0]), (0, w - z.shape[1])), mode="edge") if z.shape != (h, w) else z
