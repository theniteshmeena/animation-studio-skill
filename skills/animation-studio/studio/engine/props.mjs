/* A few things to hold, light and pour. Each is centred on 0,0 of the place given, so a grip can draw it. */
import {
  Path2D,
  g,
  PI,
  TAU,
  clamp,
  lerp,
  mix,
  P,
  smooth,
  tube,
  ell,
  rr,
  line,
  join,
  fill,
  stroke,
  inked,
  softLine,
  clip,
  blob,
  lg,
  rg,
  at,
  metal,
  noise,
  hash
} from './core.mjs';

/* a living flame, base at x, y */
export function flame(x, y, s, t, o = {}) {
  const f = noise(t * 7, o.seed || 1) * 0.1 + noise(t * 15, 3) * 0.05,
    h = (1 + noise(t * 9, 5) * 0.1) * (o.h ?? 1);
  if (o.glow !== 0)
    blob(x, y - 26 * s, 210 * s, 210 * s, '#ffb347', 0.55 * (o.a ?? 1) * (0.92 + noise(t * 8, 9) * 0.08), 0, 'screen');
  at(x, y, f * 0.8, s, () => {
    g.globalAlpha *= o.a ?? 1;
    fill(
      P(
        `M0 0C-17 -8 -19 -28 ${-6 + f * 40} ${-46 * h}C${-2 + f * 60} ${-60 * h} ${f * 70} ${-70 * h} ${2 + f * 80} ${-84 * h}C${6 + f * 50} ${-60 * h} 21 -34 16 -14C13 -4 7 0 0 0Z`
      ),
      lg(0, 0, 0, -84 * h, '#ff7a1e', '#ffb62e', '#fff2a8')
    );
    fill(P(`M0 -3C-8 -8 -9 -22 ${f * 20} ${-44 * h}C8 -28 9 -10 0 -3Z`), '#fffbe0', 0.95);
    fill(ell(0, -4, 5, 4), '#5a8fe0', 0.5);
  });
}
/* a lantern that hangs from its ring at 0,0 ; swing in radians, k how brightly it burns */
export function lantern(x, y, s, t, k = 1, swing = 0) {
  at(x, y, swing, s, () => {
    if (k > 0) blob(0, 118, 330, 330, '#ffb24a', 0.55 * k * (0.95 + 0.05 * noise(t * 8, 4)), 0, 'screen');
    const M = () => metal(-46, 0, 46, 0),
      ink = '#4a2107';
    stroke(ell(0, 0, 15), ink, 13);
    stroke(ell(0, 0, 15), '#f2c04a', 7);
    stroke(P('M-34 62C-34 26 -14 18 0 16C14 18 34 26 34 62'), ink, 9);
    stroke(P('M-34 62C-34 26 -14 18 0 16C14 18 34 26 34 62'), '#e8b040', 4.4);
    inked(P('M-26 66Q0 34 26 66Z'), M(), ink, 3);
    inked(rr(-44, 64, 88, 13, 5), M(), ink, 3);
    const gl = P('M-36 78C-48 108 -48 138 -36 164L36 164C48 138 48 108 36 78Z');
    fill(gl, lg(0, 78, 0, 164, '#fff6d8', '#ffd98a', '#ffb04a'), 0.22 + 0.62 * k);
    clip(gl, () => {
      if (k > 0) {
        blob(0, 126, 50, 56, '#fff2b8', 0.9 * k);
        flame(0, 158, 0.74 * (0.3 + 0.7 * k), t, { glow: 0, a: k });
      }
      softLine(line(-34, 84, -40, 156), 10, '#ffffff', 0.7, 4);
    });
    stroke(gl, ink, 4);
    for (const q of [-13, 13]) stroke(P(`M${q} 78C${q * 1.5} 108 ${q * 1.5} 138 ${q} 164`), ink, 3, 0.8);
    inked(rr(-46, 162, 92, 14, 5), M(), ink, 3);
    inked(rr(-34, 175, 68, 11, 5), M(), ink, 3);
  });
}
/* a mug seen from the side, middle of its body at 0,0 ; handle +1 right, -1 left */
export function mug(x, y, s, o = {}) {
  const c = o.c || ['#1c5f8a', '#3f9fd0', '#bfe8ff', '#0c2c46'],
    h = o.handle ?? 1;
  at(x, y, o.rot || 0, s, () => {
    if (h) {
      const q = P(`M${h * 36} -24C${h * 78} -30 ${h * 78} 28 ${h * 34} 24`);
      stroke(q, c[3], 22);
      stroke(q, c[1], 13);
      stroke(q, c[2], 3.4, 0.8);
    }
    const p = P('M-42 -46L-38 40Q-36 50 -24 50L24 50Q36 50 38 40L42 -46Z');
    stroke(p, c[3], 6);
    fill(p, lg(-42, 0, 42, 0, [0, c[1]], [0.22, c[2]], [0.45, c[1]], [1, c[0]]));
    clip(p, () => {
      stroke(P('M-44 -18Q0 -8 44 -18'), '#fff6e0', 9, 0.9);
      for (let i = -2; i <= 2; i++) fill(ell(i * 17, 12, 4.6), '#fff6e0', 0.85);
    });
    inked(ell(0, -46, 42, 11), c[0], c[3], 3);
    fill(ell(0, -44, 35, 7.6), o.tea || '#8a4a22');
    fill(ell(-12, -45, 12, 2.6), '#e8b070', 0.8);
  });
}
/* a tumbling coin */
export function coin(r, tumble = 0, spin = 0) {
  const k = Math.max(0.06, Math.abs(Math.cos(tumble))),
    th = r * 0.17 * Math.sqrt(1 - k * k);
  g.save();
  g.rotate(spin);
  if (th > 0.6) {
    const p = new Path2D();
    p.rect(-r, 0, 2 * r, th);
    inked(join(ell(0, th, r, r * k), p), lg(-r, 0, r, 0, '#6e3a0c', '#d99a32', '#8a4a12', '#c98a2a', '#5a2d09'), '#4a2107', 1.4);
  }
  const q = g.createRadialGradient(-r * 0.4, -r * 0.4 * k, 0, 0, 0, r * 1.15);
  q.addColorStop(0, '#fffbd6');
  q.addColorStop(0.5, '#ffd257');
  q.addColorStop(1, '#d98f22');
  inked(ell(0, 0, r, r * k), q, '#4a2107', 1.6);
  if (r > 7) {
    g.scale(1, k);
    stroke(ell(0, 0, r * 0.8), '#a9651a', Math.max(1, r * 0.05));
    fill(
      P(
        `M0 ${-r * 0.52}L${r * 0.14} ${-r * 0.16}L${r * 0.52} ${-r * 0.12}L${r * 0.22} ${r * 0.12}L${r * 0.32} ${r * 0.5}L0 ${r * 0.28}L${-r * 0.32} ${r * 0.5}L${-r * 0.22} ${r * 0.12}L${-r * 0.52} ${-r * 0.12}L${-r * 0.14} ${-r * 0.16}Z`
      ),
      '#b8731e',
      0.85
    );
    fill(ell(-r * 0.34, -r * 0.42, r * 0.24, r * 0.1, -0.7), '#ffffff', 0.85);
  }
  g.restore();
}
/* a stream that falls from p0 to p1, k 0..1 how far it has come */
export function stream(p0, p1, t, k = 1, w = 10, c = ['#dff4ff', '#8fd0f4', '#ffffff'], ink = '#3a78a8') {
  if (k <= 0) return;
  const n = 30,
    L = [],
    R = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * k,
      x = lerp(p0[0], p1[0], 1 - Math.pow(1 - u, 1.9)) + Math.sin(t * 13 + u * 9) * 2.4 * u,
      y = p0[1] + (p1[1] - p0[1]) * Math.pow(u, 1.55),
      q = w * (1 - 0.25 * u) + Math.sin(t * 17 + u * 14) * 1.6;
    L.push([x - q, y]);
    R.push([x + q, y]);
  }
  stroke(smooth([...L, ...R.slice().reverse()], true, 0.9), ink, 3, 0.7);
  fill(smooth([...L, ...R.slice().reverse()], true, 0.9), lg(p0[0], p0[1], p1[0], p1[1], c[2], c[0], c[1]));
  if (k >= 1)
    for (let i = 0; i < 16; i++) {
      const ph = (t * 2.6 + hash(i)) % 1,
        a = -PI * (0.12 + hash(i + 9) * 0.76),
        v = 60 + hash(i + 3) * 70;
      fill(
        ell(p1[0] + Math.cos(a) * v * ph, p1[1] + Math.sin(a) * v * ph + 160 * ph * ph, 3.4 * (1 - ph) + 0.8),
        c[0],
        0.95 * (1 - ph)
      );
    }
}
/* a phone held upright ; screen() draws inside -55..55, -116..116 */
export function phone(x, y, s, rot, screen) {
  at(x, y, rot, s, () => {
    const b = rr(-64, -126, 128, 252, 20);
    stroke(b, '#120a1a', 7);
    fill(b, '#1d1626');
    const q = rr(-55, -116, 110, 232, 13);
    fill(q, '#101428');
    if (screen) clip(q, screen);
    fill(rr(-15, -110, 30, 7, 4), '#05030a');
    stroke(q, '#ffffff', 1, 0.2);
  });
}
/* a ball with a soft light and a stripe */
export function toy(x, y, r, c = '#f0683a', turn = 0) {
  const p = ell(x, y, r);
  stroke(p, mix(c, '#2c0d18', 0.72), 5);
  fill(p, rg(x - r * 0.35, y - r * 0.4, r * 0.1, r * 1.3, mix(c, '#fff2cc', 0.6), c, mix(c, '#3a0f2a', 0.4)));
  clip(p, () => at(x, y, turn, 1, () => stroke(P(`M${-r} ${-r * 0.1}Q0 ${r * 0.4} ${r} ${-r * 0.1}`), '#fff4dc', r * 0.26, 0.9)));
  fill(ell(x - r * 0.36, y - r * 0.42, r * 0.2, r * 0.13, -0.6), '#ffffff', 0.85);
}
