/* Joins between two shots. a = the last picture, b = the next one (whole frames), k = 0..1 through the join.
   Every join keeps moving in the direction the pictures already move, and none lasts longer than half a second. */
import { g, setG, W, H, U, CX, CY, PI, TAU, clamp, lerp, E, prog, hash, ell, fill, layer, raw } from './core.mjs';
import { glow, star } from './light.mjs';
import { fallingGlass } from './fx.mjs';

const EYE = H * 0.43; // a little above the middle, where faces are
/* smear outward from cx, cy: k strength, z0 zoom */
export function zoomBlur(src, k, cx = CX, cy = CY, n = 8, z0 = 1) {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    const z = z0 * (1 + (k * i) / n);
    g.globalAlpha = 1 / (i + 1);
    g.drawImage(src, cx - cx * z, cy - cy * z, W * z, H * z);
  }
  g.restore();
}
/* the picture is thrown aside and the next one flies in, with mirrored edges and real motion blur */
function whip(a, b, k, dx, dy) {
  const e = E.io(k),
    v = Math.sin(k * PI),
    hz = !!dx,
    sg = Math.sign(dx || dy),
    L = hz ? W : H,
    ox = -(dx || dy) * e;
  const put = (x, s, m) => {
    const one = (im, p, flip) => {
      x.save();
      if (hz) {
        x.translate(p * s + m + (flip ? W * s : 0), 0);
        x.scale(flip ? -1 : 1, 1);
      } else {
        x.translate(0, p * s + m + (flip ? H * s : 0));
        x.scale(1, flip ? -1 : 1);
      }
      x.drawImage(im, 0, 0, W * s, H * s);
      x.restore();
    };
    one(a, ox - sg * L, 1);
    one(b, ox + sg * 2 * L, 1);
    one(a, ox, 0);
    one(b, ox + sg * L, 0);
  };
  put(g, 1, 0);
  const f = clamp(v / 0.16);
  if (f <= 0.01) return;
  const s = 0.5,
    m = Math.round(260 * U),
    w = W * s + (hz ? 2 * m : 0),
    h = H * s + (hz ? 0 : 2 * m),
    nm = hz ? 'h' : 'v',
    p = layer('wpA' + nm, w, h),
    q = layer('wpB' + nm, w, h),
    r = layer('wpC' + nm, w, h);
  put(p.x, s, m);
  const D = (hz ? 430 : 470) * U * v,
    n = Math.max(6, Math.ceil(Math.sqrt(D) * 1.25)),
    pass = (x, im, d) => {
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * d;
        x.globalAlpha = 1 / (i + 1);
        x.drawImage(im, hz ? u : 0, hz ? 0 : u);
      }
      x.globalAlpha = 1;
    };
  pass(q.x, p.c, D / n);
  pass(r.x, q.c, D);
  g.save();
  g.globalAlpha = f;
  g.imageSmoothingQuality = 'high';
  g.drawImage(r.c, hz ? m : 0, hz ? 0 : m, W * s, H * s, 0, 0, W, H);
  g.restore();
}
export const JOINS = {
  cut: (a, b, k) => {
    g.drawImage(k < 0.5 ? a : b, 0, 0);
  },
  /* fly into the point c, for "look closer" */
  push(a, b, k, c = [CX, EYE]) {
    const bl = Math.sin(k * PI);
    if (k < 0.56) zoomBlur(a, 0.05 + 0.42 * bl, c[0], c[1], 9, 1 + E.i(clamp(k / 0.56)) * 0.85);
    if (k > 0.4) {
      const l = layer('jb'),
        O = g;
      setG(l.x);
      zoomBlur(b, 0.3 * bl, CX, EYE, 9, 1 + 0.26 * (1 - E.o(prog(k, 0.4, 1))));
      setG(O);
      raw(() => {
        g.globalAlpha = E.ios(prog(k, 0.4, 0.62));
        g.drawImage(l.c, 0, 0);
      });
    }
  },
  whipL: (a, b, k) => whip(a, b, k, W, 0),
  whipR: (a, b, k) => whip(a, b, k, -W, 0),
  whipU: (a, b, k) => whip(a, b, k, 0, H),
  whipD: (a, b, k) => whip(a, b, k, 0, -H),
  /* one warm flash: use it once or twice in a film */
  flash(a, b, k) {
    zoomBlur(k < 0.5 ? a : b, 0.1 * Math.sin(k * PI), CX, EYE, 7, k < 0.5 ? 1 + 0.1 * E.i(k * 2) : 1 + 0.1 * (1 - E.o(k * 2 - 1)));
    g.fillStyle = `rgba(255,240,205,${Math.sin(k * PI) ** 1.4 * 0.92})`;
    g.fillRect(0, 0, W, H);
  },
  /* a slow dissolve through soft focus, for time passing */
  soft(a, b, k) {
    const bl = Math.sin(k * PI);
    g.drawImage(a, 0, 0);
    const l = layer('js', W / 4, H / 4);
    l.x.filter = `blur(${3.5 * bl + 0.1}px)`;
    l.x.drawImage(a, 0, 0, W / 4, H / 4);
    l.x.filter = 'none';
    g.globalAlpha = bl * 0.9;
    g.drawImage(l.c, 0, 0, W, H);
    g.globalAlpha = E.ios(k);
    g.drawImage(b, 0, 0);
    g.globalAlpha = 1;
    glow(CX, EYE, W * 1.1, '#ffdf9e', 0.3 * bl);
  },
  /* a blade of light that wipes the old picture off */
  wipe(a, b, k) {
    const sk = 360 * U,
      m = 520 * U,
      x = lerp(-m, W + m, E.ios(k)),
      up = Math.sin(k * PI);
    g.drawImage(a, 0, 0);
    g.save();
    g.beginPath();
    g.moveTo(-m * 1.2, 0);
    g.lineTo(x + sk / 2, 0);
    g.lineTo(x - sk / 2, H);
    g.lineTo(-m * 1.2, H);
    g.closePath();
    g.clip();
    g.drawImage(b, -(1 - E.o(k)) * 70, 0, W + 70, H);
    g.restore();
    g.save();
    g.globalCompositeOperation = 'screen';
    for (const [w, q] of [
      [330, 0.22],
      [150, 0.42],
      [54, 0.75],
      [12, 1]
    ]) {
      const d = (w * U) / 2,
        G = g.createLinearGradient(x - d, 0, x + d, 0);
      G.addColorStop(0, 'rgba(255,196,90,0)');
      G.addColorStop(0.5, `rgba(255,226,160,${q})`);
      G.addColorStop(1, 'rgba(255,196,90,0)');
      g.fillStyle = G;
      g.save();
      g.transform(1, 0, -sk / H, 1, sk / 2, 0);
      g.fillRect(x - d, 0, d * 2, H);
      g.restore();
    }
    g.restore();
    for (let i = 0; i < 26; i++) {
      const y = hash(i * 3.7) * H;
      star(x + sk / 2 - (sk * y) / H - hash(i * 7.1) * 230 * up, y, 16 + 44 * hash(i), 0.85 * up, '#ffe9b0', i);
    }
  },
  /* the old picture breaks like glass */
  shatter(a, b, k) {
    const z = 1.1 - 0.1 * E.o(k);
    g.drawImage(b, CX - CX * z, CY - CY * z, W * z, H * z);
    fallingGlass(a, k);
  },
  /* light leaks, as when a film ends: a memory, another time */
  burn(a, b, k) {
    g.drawImage(a, 0, 0);
    g.globalAlpha = E.ios(prog(k, 0.3, 0.72));
    g.drawImage(b, 0, 0);
    g.globalAlpha = 1;
    const q = Math.sin(k * PI) ** 1.1;
    for (const [x, y, r, c, s] of [
      [-0.07, 0.16, 0.83, '#ff7a1a', 1],
      [1.07, 0.47, 0.93, '#ffb03a', -1],
      [0.19, 0.89, 0.83, '#ff4a2a', 1],
      [0.83, 0.06, 0.7, '#ffe08a', -1],
      [0.5, 0.5, 0.83, '#fff0d0', 0]
    ])
      glow(x * W + s * k * W * 0.48, y * H + Math.sin(k * 4 + x * W) * 80, r * W * (0.8 + 0.4 * q), c, 0.95 * q);
    raw(() => {
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = 0.55 * q;
      g.fillStyle = '#ffb060';
      g.fillRect(0, 0, W, H);
    });
  },
  /* a round window opens at c and we fly through it */
  portal(a, b, k, c = [CX, CY], r0 = 286 * U) {
    const r = lerp(r0, Math.hypot(W, H) * 0.6, Math.pow(k, 2.1)),
      z = r / r0,
      cx = lerp(c[0], CX, E.ios(k)),
      cy = lerp(c[1], CY, E.ios(k)),
      bl = Math.sin(k * PI);
    if (k < 0.86) {
      g.save();
      for (let i = 0; i < 6; i++) {
        const q = z * (1 + 0.05 * bl * i);
        g.globalAlpha = 1 / (i + 1);
        g.drawImage(a, cx - c[0] * q, cy - c[1] * q, W * q, H * q);
      }
      g.restore();
    }
    const f = clamp(k / 0.3),
      l = layer('pt'),
      O = g;
    setG(l.x);
    zoomBlur(b, 0.16 * bl, CX, H * 0.47, 6, lerp(1.34, 1, E.o(k)));
    setG(O);
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.clip();
    g.globalAlpha = E.ios(f);
    const s0 = lerp(0.6, 1, E.ios(clamp(k * 1.25)));
    g.drawImage(l.c, cx - CX * s0, cy - CY * s0, W * s0, H * s0);
    if (s0 < 1 && k < 0.9) {
      g.globalCompositeOperation = 'destination-over';
      g.drawImage(l.c, 0, 0);
    }
    g.restore();
    g.save();
    g.globalCompositeOperation = 'screen';
    const q = 1 - clamp((k - 0.75) / 0.25);
    for (const [w, al, cc] of [
      [90, 0.28, '#ffb84a'],
      [34, 0.55, '#ffe08a'],
      [9, 1, '#fffbe6']
    ]) {
      g.strokeStyle = cc;
      g.globalAlpha = al * q;
      g.lineWidth = w * U * (1 + k);
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.stroke();
    }
    g.restore();
    for (let i = 0; i < 30; i++) {
      const t = hash(i * 3.1) * TAU + k * 2.2,
        R = r + (hash(i * 7) - 0.3) * 90;
      star(cx + Math.cos(t) * R, cy + Math.sin(t) * R, (16 + 34 * hash(i)) * bl + 4, q, '#ffe9b0', i);
    }
  },
  /* a sheet of water washes the picture away */
  water(a, b, k) {
    const y = lerp(-260 * U, H + 260 * U, E.ios(k)),
      at = x => y + Math.sin(x * 0.011 + k * 9) * 44 + Math.sin(x * 0.027 - k * 14) * 20;
    g.drawImage(b, 0, -(1 - E.o(k)) * 60, W, H + 60);
    g.save();
    g.beginPath();
    g.moveTo(0, H + 9);
    for (let x = 0; x <= W + 30; x += 30) g.lineTo(x, at(x));
    g.lineTo(W + 30, H + 9);
    g.closePath();
    g.clip();
    g.drawImage(a, 0, 0);
    g.restore();
    g.save();
    g.beginPath();
    for (let x = 0; x <= W + 30; x += 30) g.lineTo(x, at(x) - 190 - 30 * Math.sin(x * 0.016 + k * 7));
    for (let x = W + 30; x >= 0; x -= 30) g.lineTo(x, at(x));
    g.closePath();
    const G = g.createLinearGradient(0, y - 230, 0, y + 30);
    G.addColorStop(0, 'rgba(160,240,255,0)');
    G.addColorStop(0.45, 'rgba(90,205,240,.80)');
    G.addColorStop(0.85, 'rgba(220,252,255,.92)');
    G.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = G;
    g.fill();
    for (let i = 0; i < 60; i++) {
      const x = hash(i * 3.3) * W,
        d = hash(i * 7.7);
      fill(ell(x, at(x) + 20 - d * 250 + 40 * Math.sin(i + k * 20), 3 + 9 * hash(i)), '#ffffff', 0.85 * (1 - d * 0.6));
    }
    g.restore();
  }
};
