/* Light: glows, rays, stars, sparks, rings, comets, flares, smoke. All in frame pixels of the current camera; sizes for a 1080 wide frame. */
import {
  g,
  setG,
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
  prog,
  A,
  hash,
  rng,
  noise,
  P,
  ell,
  line,
  smooth,
  tube,
  fill,
  stroke,
  blob,
  at,
  lg,
  raw,
  createCanvas
} from './core.mjs';

export const glow = (x, y, r, c, a = 0.6) => blob(x, y, r, r, c, a, 0, 'screen');
/* soft beams round a point, turning slowly */
const kept = {};
export function rays(x, y, r, n, rot, c, a, w = 0.5, seed = 1) {
  if (a <= 0.004) return;
  const k = [n, seed, w, c].join('_');
  let q = kept[k];
  if (!q) {
    q = kept[k] = createCanvas(420, 420);
    const X = q.getContext('2d');
    X.translate(210, 210);
    X.filter = 'blur(5px)';
    const G = X.createRadialGradient(0, 0, 8, 0, 0, 205);
    G.addColorStop(0, A(c, 1));
    G.addColorStop(0.35, A(c, 0.5));
    G.addColorStop(0.75, A(c, 0.14));
    G.addColorStop(1, A(c, 0));
    X.fillStyle = G;
    for (let i = 0; i < n; i++) {
      const b = (i / n) * TAU + (((hash(i * 5.7 + seed) - 0.5) * 0.5) / n) * TAU,
        kk = (w * (0.25 + 1.1 * hash(i * 3.1 + seed)) * PI) / n,
        l = 205 * (0.55 + 0.45 * hash(i + seed * 7));
      X.globalAlpha = 0.35 + 0.65 * hash(i * 2.9 + seed);
      X.beginPath();
      X.moveTo(0, 0);
      X.lineTo(Math.cos(b - kk) * l, Math.sin(b - kk) * l);
      X.lineTo(Math.cos(b + kk) * l, Math.sin(b + kk) * l);
      X.closePath();
      X.fill();
    }
  }
  g.save();
  g.globalCompositeOperation = 'screen';
  g.translate(x, y);
  g.globalAlpha *= Math.min(1, a * 0.95);
  g.rotate(rot);
  g.drawImage(q, -r, -r, r * 2, r * 2);
  g.globalAlpha *= 0.6;
  g.rotate(-rot * 1.9 + 0.4);
  g.drawImage(q, -r * 0.86, -r * 0.86, r * 1.72, r * 1.72);
  g.restore();
}
/* a four-pointed glint */
export function star(x, y, r, a = 1, c = '#fff6d8', rot = 0) {
  if (r <= 0 || a <= 0) return;
  g.save();
  g.globalCompositeOperation = 'screen';
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(rot);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
  q.addColorStop(0, '#ffffff');
  q.addColorStop(0.25, A(c, 0.9));
  q.addColorStop(1, A(c, 0));
  g.fillStyle = q;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const b = (i * PI) / 4,
      l = i % 2 ? r * 0.09 : r;
    g.lineTo(Math.cos(b) * l, Math.sin(b) * l);
  }
  g.closePath();
  g.fill();
  g.restore();
}
/* a burst that flies out and falls. t = seconds since the hit. o: {n, T, sp speed, g gravity, c, r, dir, arc, seed} */
export function sparks(t, x, y, o = {}) {
  const n = o.n || 26,
    T = o.T || 0.9,
    s = o.seed || 3,
    sp = o.sp || 520,
    gr = o.g ?? 420,
    c = o.c || '#ffd166';
  if (t < 0 || t > T) return;
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const an = (o.dir ?? 0) + (hash(i * 2.3 + s) - 0.5) * (o.arc ?? TAU),
      v = sp * (0.35 + 0.9 * hash(i * 4.7 + s)),
      u = t / (T * (0.5 + 0.5 * hash(i * 9.1 + s)));
    if (u >= 1) continue;
    const d = (v * T * (1 - Math.exp((-2.6 * t) / T))) / 2.6,
      px = x + Math.cos(an) * d,
      py = y + Math.sin(an) * d + gr * t * t * 0.5,
      r = (o.r || 5) * (1 - u) * (0.6 + hash(i)),
      a = 1 - u * u,
      q = g.createRadialGradient(px, py, 0, px, py, r * 2.6);
    q.addColorStop(0, A('#ffffff', a));
    q.addColorStop(0.35, A(c, a * 0.9));
    q.addColorStop(1, A(c, 0));
    g.fillStyle = q;
    g.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
  }
  g.restore();
}
/* thin lines thrown outward by a hit */
export function streaks(t, x, y, R, n, c, T = 0.38, seed = 1, w = 7) {
  if (t <= 0 || t >= T) return;
  const k = t / T;
  g.save();
  g.globalCompositeOperation = 'screen';
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = ((i + hash(i * 3 + seed) * 0.7) / n) * TAU,
      r0 = R * (0.22 + 0.8 * E.o(k)) * (0.75 + 0.35 * hash(i + seed)),
      l = R * 0.42 * (1 - k) * (0.35 + 0.9 * hash(i * 7 + seed)),
      q = g.createLinearGradient(
        x + Math.cos(a) * r0,
        y + Math.sin(a) * r0,
        x + Math.cos(a) * (r0 + l),
        y + Math.sin(a) * (r0 + l)
      );
    q.addColorStop(0, A(c, 0));
    q.addColorStop(1, A('#ffffff', 1 - k));
    g.strokeStyle = q;
    g.lineWidth = w * (1 - k * 0.6) * (0.5 + hash(i * 2 + seed));
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    g.lineTo(x + Math.cos(a) * (r0 + l), y + Math.sin(a) * (r0 + l));
    g.stroke();
  }
  g.restore();
}
/* a ring of light that runs outward */
export function wave(t, x, y, R, c, T = 0.85, w = 20, a = 1, r0 = 60) {
  if (t <= 0 || t >= T) return;
  const k = t / T,
    p = ell(x, y, lerp(r0, R, E.o(k))),
    q = (1 - k) ** 1.5 * a;
  g.save();
  g.globalCompositeOperation = 'screen';
  stroke(p, A(c, 0.22 * q), w * 2.2);
  stroke(p, A(c, 0.55 * q), w * 0.8);
  stroke(p, A('#ffffff', 0.85 * q), 3.2);
  g.restore();
}
/* a ball of light with a tail ; pos(u) gives its path for u 0..1 */
export function comet(u, pos, r, c, a = 1, n = 20, len = 0.3) {
  if (u <= 0 || u >= 1 + len) return;
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = n; i >= 0; i--) {
    const q = u - (i / n) * len;
    if (q < 0 || q > 1) continue;
    const [x, y] = pos(q),
      k = 1 - i / n,
      R = r * (0.25 + 0.75 * k),
      h = g.createRadialGradient(x, y, 0, x, y, R * 2.2);
    h.addColorStop(0, A(i ? c : '#ffffff', a * (i ? 0.55 * k : 1)));
    h.addColorStop(0.3, A(c, a * 0.5 * k));
    h.addColorStop(1, A(c, 0));
    g.fillStyle = h;
    g.fillRect(x - R * 2.2, y - R * 2.2, R * 4.4, R * 4.4);
  }
  g.restore();
  if (u <= 1) {
    const [x, y] = pos(u);
    star(x, y, r * 4.2, a, '#fff4cc', u * 3);
  }
}
/* lights that circle something: call once with front false before it is drawn, once with true after */
export function orbit(x, y, rx, ry, t, k, c, front, n = 3) {
  if (k <= 0.01) return;
  for (let j = 0; j < n; j++) {
    for (let i = 16; i >= 0; i--) {
      const a = t * 2.6 + (j / n) * TAU - i * 0.055,
        z = Math.sin(a);
      if (z > 0 !== front) continue;
      glow(
        x + Math.cos(a) * rx,
        y + Math.sin(a) * ry + Math.sin(a * 0.5 + j) * 14,
        (i ? 15 : 22) * (0.8 + 0.3 * z) * 2,
        i ? c : '#ffffff',
        0.75 * (1 - i / 17) * k
      );
    }
    const a = t * 2.6 + (j / n) * TAU;
    if (Math.sin(a) > 0 === front)
      star(x + Math.cos(a) * rx, y + Math.sin(a) * ry + Math.sin(a * 0.5 + j) * 14, 54, k, '#fff6d8', t * 2);
  }
}
/* lens flare with ghosts through the middle of the frame */
export function flare(x, y, a, c = '#ffd98a', s = 1) {
  if (a <= 0.01) return;
  glow(x, y, 430 * s, c, 0.55 * a);
  at(x, y, 0, [1, 0.035], () => glow(0, 0, 980 * s, '#fff0cc', 0.95 * a));
  at(x, y, 0, [1, 0.1], () => glow(0, 0, 560 * s, c, 0.6 * a));
  star(x, y, 190 * s, a, '#fffaf0', 0.2);
  for (const [k, r, q, b] of [
    [0.35, 70, '#ffb060', 0.2],
    [0.62, 40, '#9ad0ff', 0.24],
    [1.25, 110, '#ff90b0', 0.14],
    [1.6, 60, '#a0ffd0', 0.18],
    [1.95, 150, '#ffd080', 0.12]
  ]) {
    const X = x + (CX - x) * k,
      Y = y + (CY - y) * k;
    g.save();
    g.globalCompositeOperation = 'screen';
    const h = g.createRadialGradient(X, Y, r * 0.55 * s, X, Y, r * s);
    h.addColorStop(0, A(q, b * a * 0.55));
    h.addColorStop(0.85, A(q, b * a));
    h.addColorStop(1, A(q, 0));
    g.fillStyle = h;
    g.beginPath();
    g.arc(X, Y, r * s, 0, TAU);
    g.fill();
    g.restore();
  }
}
/* a band of light that crosses the frame, t in seconds */
export function sweep(t, T = 0.7, a = 0.6, ang = -0.35, c = '#fff4d0') {
  if (t <= 0 || t >= T) return;
  const x = lerp(-900, W + 900, E.ios(t / T));
  raw(() => {
    g.translate(x, CY);
    g.rotate(ang);
    for (const [m, q] of [
      ['soft-light', 1],
      ['screen', 0.42]
    ]) {
      g.globalCompositeOperation = m;
      g.fillStyle = lg(-300, 0, 300, 0, A(c, 0), A(c, a * q), A(c, 0));
      g.fillRect(-300, -H, 600, H * 2);
    }
  });
}
/* smoke or steam that rises and curls */
export function smoke(x, y, t, o = {}) {
  if (t <= 0) return;
  const n = 26,
    h = (o.h || 420) * E.o(clamp(t / (o.T || 1.6))),
    a = (o.a ?? 0.55) * (1 - clamp((t - (o.hold ?? 1.4)) / (o.fade || 1.2)));
  if (a <= 0.01) return;
  for (let s = 0; s < 3; s++) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      pts.push([
        x + Math.sin(u * 5.2 - t * 2.4 + s * 1.9 + (o.seed || 0)) * (10 + u * (o.w || 60)) * u + s * 6 - 6,
        y - u * h,
        (1.4 + u * 13) * (1 - u * 0.35) * (1 - s * 0.2)
      ]);
    }
    g.save();
    g.globalAlpha *= a * (0.55 - s * 0.12);
    g.filter = `blur(${3 + s * 2}px)`;
    g.fillStyle = o.c || '#e9e2f2';
    g.fill(tube(pts, 3));
    g.restore();
  }
}
/* dust in the light, rising */
export function motes(t, n, o = {}) {
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const ph = (t * (0.05 + hash(i) * 0.07) + hash(i * 3.1)) % 1,
      x = (hash(i * 1.7) * 1.1 - 0.05) * W + Math.sin(t * 0.8 + i * 2.3) * 40,
      y = H * (1.05 - ph * 1.1),
      r = (1.6 + hash(i * 9.1) * 4) * (o.s || 1),
      a = (o.a ?? 0.8) * Math.sin(ph * PI) * (0.55 + 0.45 * Math.sin(t * 3 + i * 4));
    if (a <= 0.02) continue;
    blob(x, y, r * 4.5, r * 4.5, o.c || '#ffd98a', a * 0.7);
    fill(ell(x, y, r * 0.7), '#fffbe6', a);
  }
  g.restore();
}
/* a starry sky that turns slowly over the whole frame, k 0..1 lets night fall over any scene */
let SKY = null;
export function night(t, k = 1, o = {}) {
  if (k <= 0.01) return;
  if (!SKY) {
    const mk = (n, s, sd) => {
      const c = createCanvas(1500, 1500),
        x = c.getContext('2d');
      for (let i = 0; i < n; i++) {
        const r = s * (0.4 + 1.6 * hash(i * 1.7 + sd) ** 5),
          X = hash(i * 3.1 + sd) * 1500,
          Y = hash(i * 5.3 + sd) * 1500,
          q = x.createRadialGradient(X, Y, 0, X, Y, r * 3.4);
        q.addColorStop(0, '#ffffff');
        q.addColorStop(0.25, A(['#ffffff', '#cfe0ff', '#ffe6c0', '#ffd0ea'][i % 4], 0.9));
        q.addColorStop(1, 'rgba(200,220,255,0)');
        x.fillStyle = q;
        x.fillRect(X - r * 4, Y - r * 4, r * 8, r * 8);
      }
      return c;
    };
    SKY = [mk(420, 1.6, 1), mk(130, 3, 9)];
  }
  raw(() => {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = k;
    const q = g.createLinearGradient(0, 0, 0, H);
    [
      ['#0d0a34', 0],
      ['#1d1458', 0.35],
      ['#3a1f6e', 0.7],
      ['#4a2a6a', 1]
    ].forEach(([c, p]) => q.addColorStop(p, c));
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'screen';
    const z0 = (Math.hypot(W, H) / 1500) * 1.05;
    for (let i = 0; i < 2; i++) {
      g.save();
      g.translate(CX, H * 0.4);
      g.rotate((i ? -0.01 : 0.018) * t + i);
      const z = z0 + t * 0.012 * (i + 1);
      g.scale(z, z);
      g.globalAlpha = k * (i ? 0.75 + 0.25 * Math.sin(t * 2.3) : 0.95);
      g.drawImage(SKY[i], -750, -750);
      g.restore();
    }
  });
  for (let i = 0; i < 9; i++)
    star(
      hash(i * 7.7) * W,
      H * (0.03 + hash(i * 3.9) * 0.57),
      (26 + hash(i) * 30) * (0.5 + 0.5 * Math.sin(t * 3 + i * 2)),
      k * 0.9,
      '#dfe8ff',
      0.2
    );
}
