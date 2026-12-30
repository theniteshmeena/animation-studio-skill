/* Effects over a scene. t = seconds since the effect began, k = strength 0..1. Everything repeats exactly for the same t. */
import {
  g,
  W,
  H,
  U,
  CX,
  CY,
  PI,
  TAU,
  clamp,
  lerp,
  E,
  ease,
  A,
  mix,
  P,
  ell,
  rr,
  line,
  poly,
  smooth,
  fill,
  stroke,
  lg,
  at,
  hash,
  noise,
  layer,
  raw,
  blob
} from './core.mjs';
import { glow, star } from './light.mjs';

/* comic speed lines toward a point */
export function speedLines(T, k, cx = CX, cy = H * 0.43, c = '#ffffff') {
  if (k <= 0.01) return;
  const f = Math.floor(T * 20),
    far = Math.hypot(W, H);
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 54; i++) {
    const a = hash(i * 3.7 + f * 1.9) * TAU,
      r0 = far * (0.25 + 0.16 * hash(i * 5.1 + f)),
      w = 0.006 + 0.018 * hash(i + f * 3);
    g.fillStyle = A(c, 0.62 * k * (0.3 + 0.7 * hash(i * 7 + f)));
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a - w) * far, cy + Math.sin(a - w) * far);
    g.lineTo(cx + Math.cos(a + w) * far, cy + Math.sin(a + w) * far);
    g.closePath();
    g.fill();
  }
  g.restore();
}
const PARTY = ['#ff5a6e', '#ffd35c', '#4ac0b0', '#8f6fe0', '#ff9a4a', '#ffffff'];
/* paper that rains */
export const confetti = (t, n, o = {}) => {
  const C = o.c || PARTY;
  for (let i = 0; i < n; i++) {
    const ph = (t * (0.1 + hash(i * 2.1) * 0.13) + hash(i * 5.7)) % 1,
      k = Math.sin(t * (3 + hash(i) * 4) + i);
    at(
      hash(i * 3.3) * W * 1.1 - W * 0.05 + Math.sin(t * 1.6 + i) * 30,
      -40 + ph * (H + 80),
      t * (1 + hash(i)) + i,
      [1, 0.25 + 0.75 * Math.abs(k)],
      () => fill(rr(-7, -4.5, 14, 9, 1.5), k > 0 ? C[i % C.length] : mix(C[i % C.length], '#3a1a4a', 0.35), o.a ?? 1)
    );
  }
};
/* a party popper from x, y in direction dir */
export function popper(t, x, y, dir, n = 46, power = 1) {
  if (t < 0 || t > 1.9) return;
  for (let i = 0; i < n; i++) {
    const a = dir + (hash(i * 3.1 + x) - 0.5) * 0.95,
      d = ((900 + hash(i * 5.7) * 1500) * power * (1 - Math.exp(-2.4 * t))) / 2.4,
      X = x + Math.cos(a) * d + Math.sin(t * 5 + i) * 18,
      Y = y + Math.sin(a) * d + 430 * t * t,
      q = 1 - ease(t, 1.2, 1.9),
      k = Math.sin(t * (9 + hash(i) * 6) + i);
    if (i % 6 === 0) {
      const p = [];
      for (let m = 0; m < 9; m++)
        p.push([
          X - m * 9 * Math.cos(a) + Math.sin(m * 1.3 + t * 8) * 10,
          Y - m * 9 * Math.sin(a) + Math.cos(m * 1.1 + t * 8) * 10
        ]);
      stroke(smooth(p, false, 0.9), PARTY[i % 5], 7, q);
    } else
      at(X, Y, t * (3 + hash(i) * 5) + i, [1, 0.25 + 0.75 * Math.abs(k)], () =>
        fill(rr(-9, -6, 18, 12, 2), k > 0 ? PARTY[i % 6] : mix(PARTY[i % 6], '#3a1a4a', 0.35), q)
      );
  }
}
export function hearts(t, x, y, n = 10, spread = 420, c = '#ff3a5e') {
  if (t < 0 || t > 1.8) return;
  for (let i = 0; i < n; i++) {
    const u = clamp((t - i * 0.05) / 1.3);
    if (u <= 0 || u >= 1) continue;
    at(
      x + (hash(i * 3) - 0.5) * spread * E.o(u) + Math.sin(u * 6 + i) * 22,
      y - u * 620,
      Math.sin(t * 4 + i) * 0.25,
      (0.5 + hash(i) * 0.7) * Math.sin(u * PI) ** 0.5,
      () => {
        const p = P('M0 26C-40 -4 -30 -36 -8 -30C-3 -28 0 -22 0 -18C0 -22 3 -28 8 -30C30 -36 40 -4 0 26Z');
        fill(p, c);
        stroke(p, '#ffffff', 3, 0.8);
        fill(ell(-11, -16, 5, 7, -0.5), '#ffffff', 0.6);
      }
    );
  }
}
/* dust kicked up on both sides of a landing */
export const dust = (t, x, y, w = 260, n = 14, c = '#fff0d8') => {
  if (t < 0 || t > 0.7) return;
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1,
      u = t / 0.7;
    blob(
      x + s * (w * 0.35 + E.o(u) * w * (0.4 + 0.7 * hash(i * 3))),
      y - E.o(u) * 60 * hash(i * 5) + 10,
      (18 + 34 * u) * (0.6 + 0.6 * hash(i)),
      (14 + 24 * u) * (0.6 + 0.6 * hash(i)),
      c,
      0.55 * (1 - u)
    );
  }
};
export function rocket(t, x, y, c, seed = 1, R = 300) {
  if (t < 0) return;
  if (t < 0.42) {
    const py = lerp(y + 620, y, E.o(t / 0.42));
    star(x, py, 26, 0.9, c);
    for (let i = 0; i < 9; i++) glow(x + noise(t * 20 + i) * 4, py + i * 16, 12, c, 0.35 * (1 - i / 9));
    return;
  }
  const k = t - 0.42;
  if (k > 1.5) return;
  g.save();
  g.globalCompositeOperation = 'screen';
  const n = 46,
    f = E.o(clamp(k)),
    a = 1 - clamp((k - 0.55) / 0.95);
  glow(x, y, R * 1.4, c, 0.55 * Math.exp(-k * 5));
  for (let i = 0; i < n; i++) {
    const an = (i / n) * TAU + hash(i + seed) * 0.12,
      r = R * (0.72 + 0.28 * hash(i * 3 + seed) * (i % 2 ? 1 : 0.55)) * f,
      x1 = x + Math.cos(an) * r,
      y1 = y + Math.sin(an) * r + 70 * k * k,
      x0 = x + Math.cos(an) * r * (0.62 + 0.25 * clamp(k)),
      y0 = y + Math.sin(an) * r * (0.62 + 0.25 * clamp(k)) + 50 * k * k,
      q = g.createLinearGradient(x0, y0, x1, y1);
    q.addColorStop(0, A(c, 0));
    q.addColorStop(1, A(i % 3 ? c : '#ffffff', a));
    g.strokeStyle = q;
    g.lineWidth = 4.4 * (1 - k * 0.4);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    if (k > 0.35) fill(ell(x1, y1, 2.6), '#ffffff', a * Math.max(0, Math.sin(t * 26 + i * 4)));
  }
  g.restore();
}
/* petals or leaves that tumble down */
export function petals(t, n, o = {}) {
  const C = o.c || ['#f6a21c', '#f0601e', '#ff9fc0', '#fff2dc'];
  for (let i = 0; i < n; i++) {
    const ph = (t * (0.07 + hash(i * 2.1) * 0.09) + hash(i * 5.7)) % 1,
      s = (0.6 + hash(i * 7.7) * 1.1) * (o.s || 1);
    at(
      hash(i * 3.3) * W * 1.2 - W * 0.1 + Math.sin(t * 1.3 + i) * 34 + ph * 60 * (o.wind || 0),
      -60 + ph * (H + 120),
      t * 1.6 + i * 2 + Math.sin(t * 2 + i),
      [s * (0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.7))), s],
      () =>
        fill(P('M0 -14C12 -8 12 8 0 14C-10 8 -10 -8 0 -14Z'), C[i % C.length], (o.a ?? 0.95) * Math.min(1, ph * 8, (1 - ph) * 8))
    );
  }
}
/* lightning from x0,y0 to x1,y1 ; it lights the frame once, softly */
export function bolt(t, x0, y0, x1, y1, seed = 1) {
  if (t < 0 || t > 0.34) return;
  const on = t < 0.07 ? 1 : t < 0.11 ? 0.25 : t < 0.2 ? 0.9 : 1 - (t - 0.2) / 0.14,
    mk = (ax, ay, bx, by, n, d, sd) => {
      const p = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          j = i && i < n;
        p.push([
          lerp(ax, bx, u) + (j ? (hash(i * 3.3 + sd) - 0.5) * d : 0),
          lerp(ay, by, u) + (j ? (hash(i * 5.1 + sd) - 0.5) * d * 0.4 : 0)
        ]);
      }
      return p;
    },
    m = mk(x0, y0, x1, y1, 13, 150, seed),
    dr = (p, w, a) => {
      const q = poly(p, false);
      stroke(q, A('#6a7cff', 0.35 * a * on), w * 7);
      stroke(q, A('#b8c8ff', 0.7 * a * on), w * 2.4);
      stroke(q, A('#ffffff', a * on), w);
    };
  g.save();
  g.globalCompositeOperation = 'screen';
  dr(m, 6, 1);
  for (const [i, dx, dy] of [
    [4, -260, 230],
    [7, 230, 260],
    [9, -170, 190]
  ])
    dr(mk(m[i][0], m[i][1], m[i][0] + dx, m[i][1] + dy, 6, 80, seed + i), 3, 0.75);
  g.restore();
  raw(() => {
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = 0.4 * (t < 0.04 ? t / 0.04 : Math.exp(-(t - 0.04) * 9));
    g.fillStyle = '#b9c4ff';
    g.fillRect(0, 0, W, H);
  });
}
/* rain drops that run down the lens */
export function lensDrops(t, k) {
  if (k <= 0.01) return;
  for (let i = 0; i < 11; i++) {
    const p = 1.5 + hash(i) * 1.6,
      u = (t / p + hash(i * 3.7)) % 1,
      x = W * (0.06 + hash(i * 7.1 + Math.floor(t / p + hash(i * 3.7))) * 0.88) + Math.sin(u * 9 + i) * 9,
      y = -60 + E.i(u) * H * 1.07 * (0.55 + 0.45 * hash(i * 2)),
      r = 11 + hash(i * 5) * 17,
      a = k * Math.min(1, u * 8),
      d = P(
        `M${x} ${y - r * 1.7}C${x + r * 0.5} ${y - r * 0.6} ${x + r} ${y - r * 0.1} ${x + r} ${y + r * 0.35}A${r} ${r} 0 1 1 ${x - r} ${y + r * 0.35}C${x - r} ${y - r * 0.1} ${x - r * 0.5} ${y - r * 0.6} ${x} ${y - r * 1.7}Z`
      );
    fill(d, lg(x, y - r, x, y + r * 1.4, 'rgba(20,30,80,.42)', 'rgba(190,214,255,.30)', 'rgba(235,245,255,.72)'), a);
    stroke(d, '#eaf2ff', 1.8, 0.55 * a);
    fill(ell(x - r * 0.34, y - r * 0.1, r * 0.2, r * 0.34), '#ffffff', 0.95 * a);
    fill(
      rr(x - r * 0.28, y - r * 8, r * 0.56, r * 7, r * 0.2),
      lg(x, y - r * 8, x, y - r, 'rgba(220,234,255,0)', 'rgba(220,234,255,.26)'),
      a
    );
  }
}
/* coloured searchlights from the bottom edge */
export function searchlights(T, k, y0 = H, C = ['#ff5ac8', '#5ac8ff', '#ffd35c', '#8a6bff']) {
  if (k <= 0.01) return;
  const L = H * 0.89;
  C.forEach((c, i) => {
    const x = W * (0.055 + i * 0.296);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.translate(x, y0);
    g.rotate(Math.sin(T * (1.5 + i * 0.23) + i * 1.9) * 0.42);
    const q = g.createLinearGradient(0, 0, 0, -L);
    q.addColorStop(0, A(c, 0.62 * k));
    q.addColorStop(0.5, A(c, 0.22 * k));
    q.addColorStop(1, A(c, 0));
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(-13, 0);
    g.lineTo(-190, -L);
    g.lineTo(190, -L);
    g.lineTo(13, 0);
    g.closePath();
    g.fill();
    g.restore();
    glow(x, y0, 80, c, 0.8 * k);
  });
}
/* a red warning at the edges */
export function edgePulse(a, c = '#e10a18') {
  if (a <= 0.01) return;
  raw(() => {
    const q = g.createRadialGradient(CX, H * 0.47, H * 0.22, CX, H * 0.47, H * 0.65);
    q.addColorStop(0, A(c, 0));
    q.addColorStop(1, A(c, 0.85 * a));
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  });
}
/* old film: dirt, scratches, perforations */
export function oldFilm(T, k) {
  if (k <= 0.01) return;
  const f = Math.floor(T * 16);
  raw(() => {
    g.globalAlpha = k * (0.05 + 0.13 * hash(f * 1.3));
    g.fillStyle = '#1a0c04';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = k;
    for (let i = 0; i < 3; i++) {
      if (hash(f * 2.1 + i * 5) < 0.35) continue;
      g.fillStyle = `rgba(255,246,220,${0.16 + 0.3 * hash(f * 3 + i)})`;
      g.fillRect((hash(Math.floor(f / 5) + i * 13) * 0.86 + 0.07) * W + (hash(f + i) - 0.5) * 7, 0, 1.5 + 2.2 * hash(i + f), H);
    }
    for (let i = 0; i < 9; i++) {
      const x = hash(f * 3.7 + i * 7) * W,
        y = hash(f * 5.3 + i * 3) * H,
        r = 2 + hash(f + i * 9) * 7;
      g.fillStyle = i % 3 ? 'rgba(24,10,4,.65)' : 'rgba(255,248,226,.75)';
      g.beginPath();
      g.ellipse(x, y, r, r * (0.4 + hash(i + f * 2)), hash(i) * 3, 0, TAU);
      g.fill();
    }
    const w = 62 * U,
      step = 132 * U,
      off = (T * 1500) % step;
    for (const sx of [0, W - w]) {
      g.fillStyle = 'rgba(14,7,4,.94)';
      g.fillRect(sx, 0, w, H);
      for (let y = -step + off; y < H + step; y += step) {
        g.fillStyle = 'rgba(255,238,205,.92)';
        g.beginPath();
        g.roundRect(sx + 13 * U, y, 36 * U, 62 * U, 9 * U);
        g.fill();
      }
    }
  });
}
/* a screen that breaks up: slices jump, colours slip */
export function glitch(T, k) {
  if (k <= 0.02) return;
  const c = g.canvas,
    f = Math.floor(T * 24);
  raw(() => {
    for (let i = 0; i < 9; i++) {
      const y = hash(f * 3.1 + i * 7) * H,
        h = 16 + hash(f + i * 3) * 120;
      g.drawImage(c, 0, y, W, h, (hash(f * 7 + i * 5) - 0.5) * 190 * k, y, W, h);
    }
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) {
      g.fillStyle = A(['#00e5ff', '#ff2a78', '#7a5cff'][i % 3], 0.42 * k);
      g.fillRect((hash(f + i * 2) - 0.5) * 300, hash(f * 5 + i * 11) * H, W * (0.4 + hash(i + f)), 4 + hash(f * 2 + i) * 20);
    }
  });
}
/* red and cyan pulled apart by d pixels: a blow you can feel, for three or four frames */
export function split(d) {
  if (Math.abs(d) < 0.6) return;
  const c = g.canvas,
    a = layer('fxr'),
    b = layer('fxb');
  for (const [l, q] of [
    [a, '#ff0000'],
    [b, '#00ffff']
  ]) {
    l.x.drawImage(c, 0, 0);
    l.x.globalCompositeOperation = 'multiply';
    l.x.fillStyle = q;
    l.x.fillRect(0, 0, W, H);
    l.x.globalCompositeOperation = 'source-over';
  }
  raw(() => {
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(a.c, -d, 0);
    g.drawImage(b.c, d, 0);
  });
}
/* the whole picture shaken: give it the result of knock() from act.mjs */
export function shake([x, y, r]) {
  if (Math.abs(x) + Math.abs(y) < 0.5) return;
  const c = g.canvas,
    l = layer('fxs');
  l.x.drawImage(c, 0, 0);
  const z = 1.012 + Math.hypot(x, y) * 0.0016;
  raw(() => {
    g.translate(CX + x, CY + y);
    g.rotate(r);
    g.scale(z, z);
    g.drawImage(l.c, -CX, -CY);
  });
}

/* ---------- glass: one set of cracks, used first to break and then to fall ---------- */
const NR = 11;
let GL = null;
function glass() {
  if (GL) return GL;
  const cx = CX,
    cy = H / 3,
    far = Math.hypot(W, H) * 0.78,
    RB = [0, 0.088, 0.194, 0.33, 0.506, 1].map(k => k * far),
    J = RB.map((R, r) =>
      Array.from({ length: NR }, (_, i) => {
        const a = ((i + (hash(i * 3.3 + r * 7) - 0.5) * 0.55) / NR) * TAU + 0.2,
          q = R * (1 + (r < 5 ? (hash(i * 5.1 + r * 3) - 0.5) * 0.22 : 0));
        return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
      })
    ),
    SH = [];
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < NR; i++) {
      const j = (i + 1) % NR,
        p = r ? [J[r][i], J[r + 1][i], J[r + 1][j], J[r][j]] : [[cx, cy], J[1][i], J[1][j]];
      SH.push({
        p,
        cx: p.reduce((s, q) => s + q[0], 0) / p.length,
        cy: p.reduce((s, q) => s + q[1], 0) / p.length,
        r,
        h: hash(i * 7.7 + r * 3.1),
        h2: hash(i * 2.9 + r * 11)
      });
    }
  return (GL = { cx, cy, J, SH });
}
export function crack(t, k = 1) {
  if (t < 0) return;
  const { J, cx, cy } = glass(),
    u = E.o(clamp(t / 0.13));
  raw(() => {
    const seg = (a, b, w) => {
      g.lineCap = 'round';
      for (const [o, c, m] of [
        [3, 'rgba(10,2,16,.55)', 1.6],
        [0, 'rgba(255,255,255,.95)', 1],
        [-1.6, 'rgba(170,214,255,.55)', 0.7]
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w * m;
        g.beginPath();
        g.moveTo(a[0] + o, a[1] + o);
        g.lineTo(b[0] + o, b[1] + o);
        g.stroke();
      }
    };
    g.globalAlpha = k;
    for (let i = 0; i < NR; i++)
      for (let r = 0; r < 5; r++) {
        const q = clamp(u * 5 - r);
        if (q <= 0) continue;
        const a = r ? J[r][i] : [cx, cy],
          b = J[r + 1][i];
        seg(a, [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], 5.5 - r * 0.8);
        if (r && hash(i * 3 + r * 5) > 0.22 && q >= 1) seg(J[r][i], J[r][(i + 1) % NR], 3.2 - r * 0.35);
      }
  });
  glow(cx, cy, 240, '#ffffff', 0.8 * Math.exp(-t * 7) * k);
}
export function fallingGlass(im, k) {
  const { SH, cx, cy } = glass();
  for (const s of SH) {
    const d = 0.1 * s.h + 0.03 * s.r,
      u = clamp((k - d) / (1 - d)),
      dx = (s.cx - cx) * 0.55 * u,
      dy = (s.cy - cy) * 0.3 * u + H * 1.2 * u * u * (0.7 + 0.6 * s.h2) - 150 * u,
      z = 1 + 0.3 * u * (s.h2 - 0.3);
    if (s.cy + dy > H * 1.47) continue;
    g.save();
    g.translate(s.cx + dx, s.cy + dy);
    g.rotate((s.h - 0.5) * 2.6 * u);
    g.scale(z * (1 - 0.5 * u * s.h), z);
    g.translate(-s.cx, -s.cy);
    const p = poly(s.p, true);
    g.save();
    g.clip(p);
    g.drawImage(im, 0, 0);
    if (u > 0) {
      g.fillStyle = `rgba(255,255,255,${0.2 * Math.sin(u * PI) * (s.h > 0.5 ? 1 : 0.3)})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
    stroke(p, '#ffffff', 3.2, 0.85);
    stroke(p, '#8ac4ff', 7, 0.25);
    g.restore();
  }
}
