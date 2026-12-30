/* The drawing core: maths, easing, colour, paths, brushes, layers and the lit "actor" layer.
   Everything draws on the live context `g`. Swap it with setG() and always put the old one back. */
import { createCanvas, Path2D, GlobalFonts, loadImage } from '@napi-rs/canvas';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
/* fonts/Name-800.ttf becomes the family "Name800" */
for (const f of fs.existsSync(ROOT + '/fonts') ? fs.readdirSync(ROOT + '/fonts') : [])
  if (/\.(ttf|otf)$/i.test(f)) GlobalFonts.registerFromPath(ROOT + '/fonts/' + f, f.replace(/\.\w+$/, '').replace('-', ''));

/* picture size and speed: film/config.json, or SIZE=1920x1080 FPS=24 in the environment */
const cf = ROOT + '/film/config.json',
  conf = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : {};
const env = (process.env.SIZE || '').split('x').map(Number);
export const W = env[0] || conf.width || 1080,
  H = env[1] || conf.height || 1920,
  FPS = +process.env.FPS || conf.fps || 30;
/* U: one design unit. Sizes written for a 1080 wide upright frame are multiplied by U. */
export const U = Math.min(W, H) / 1080,
  CX = W / 2,
  CY = H / 2;
export { createCanvas, Path2D, loadImage };
export let g = null;
export const setG = x => {
  g = x;
};

/* ---------- maths ---------- */
export const PI = Math.PI,
  TAU = PI * 2,
  D2R = PI / 180;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, b) => clamp((t - a) / (b - a));
/* named eases. io = slow in and out, o = arrives softly, i = starts softly, back = a small overshoot */
export const E = {
  lin: x => x,
  io: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  ios: x => x * x * (3 - 2 * x),
  o: x => 1 - Math.pow(1 - x, 3),
  oo: x => 1 - Math.pow(1 - x, 5),
  i: x => x * x * x,
  ii: x => x * x,
  back: x => {
    const c = 1.25;
    return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
  },
  sin: x => -(Math.cos(PI * x) - 1) / 2
};
/* 0..1 between two times */
export const ease = (t, a, b, f = 'io') => E[f](prog(t, a, b));
/* value at t from [[time, value, ease], ...]; a value may be a number or a list */
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++)
    if (t <= ks[i][0]) {
      const a = ks[i - 1],
        b = ks[i],
        k = E[b[2] || 'io']((t - a[0]) / (b[0] - a[0]));
      return Array.isArray(a[1]) ? a[1].map((v, j) => lerp(v, b[1][j], k)) : lerp(a[1], b[1], k);
    }
  return ks[ks.length - 1][1];
}
/* repeatable chance: hash(n) and rng(seed) never change between two renders, Math.random() would */
export const hash = n => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export function rng(s) {
  let a = (s * 2654435761) >>> 0 || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* smooth wander between -1 and 1 */
export function noise(t, s = 0) {
  const i = Math.floor(t),
    f = t - i,
    u = f * f * (3 - 2 * f);
  return lerp(hash(i + s * 57.3), hash(i + 1 + s * 57.3), u) * 2 - 1;
}

/* ---------- colour (hex in, hex or rgba out) ---------- */
export const rgb = h => {
  h = h.replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
export const A = (h, a) => {
  const c = rgb(h);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};
export const mix = (a, b, k) => {
  const x = rgb(a),
    y = rgb(b);
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(clamp(lerp(v, y[i], k), 0, 255))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};
export const dark = (h, k) => mix(h, '#1a0612', k),
  light = (h, k) => mix(h, '#fff3d0', k);
/* four tones of one cloth or skin: b base, s shade, l light, d line */
export const tones = (b, s, l, d) => ({
  b,
  s: s || mix(b, '#5a1f2a', 0.34),
  l: l || mix(b, '#fff2cc', 0.48),
  d: d || mix(b, '#2c0d18', 0.72)
});

/* ---------- paths ---------- */
export const P = s => new Path2D(s);
/* soft curve through points */
export function smooth(pts, closed = true, ten = 1) {
  const p = new Path2D(),
    n = pts.length,
    at = i => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]),
    k = ten / 6;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    p.bezierCurveTo(
      b[0] + (c[0] - a[0]) * k,
      b[1] + (c[1] - a[1]) * k,
      c[0] - (d[0] - b[0]) * k,
      c[1] - (d[1] - b[1]) * k,
      c[0],
      c[1]
    );
  }
  if (closed) p.closePath();
  return p;
}
export function poly(pts, closed = true) {
  const p = new Path2D();
  pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
  if (closed) p.closePath();
  return p;
}
/* samples of the curve through [x, y, (width)] */
export function crv(pts, n = 8) {
  const o = [],
    N = pts.length,
    at = i => pts[clamp(i, 0, N - 1)];
  for (let i = 0; i < N - 1; i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        t2 = t * t,
        t3 = t2 * t;
      o.push(
        b.map(
          (_, k) =>
            0.5 *
            (2 * b[k] +
              (-a[k] + c[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 +
              (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3)
        )
      );
    }
  }
  o.push(pts[N - 1].slice());
  return o;
}
/* a limb: points [x, y, radius] with round ends */
export function tube(pts, n = 7, capA = true, capB = true) {
  const s = crv(pts, n),
    L = [],
    R = [];
  for (let i = 0; i < s.length; i++) {
    const a = s[Math.max(0, i - 1)],
      b = s[Math.min(s.length - 1, i + 1)];
    let dx = b[0] - a[0],
      dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1,
      w = Math.max(0.2, s[i][2]);
    dx /= l;
    dy /= l;
    L.push([s[i][0] - dy * w, s[i][1] + dx * w]);
    R.push([s[i][0] + dy * w, s[i][1] - dx * w]);
  }
  const e = s[s.length - 1],
    e0 = s[s.length - 2],
    b = s[0],
    b1 = s[1];
  const aE = Math.atan2(e[1] - e0[1], e[0] - e0[0]),
    aB = Math.atan2(b[1] - b1[1], b[0] - b1[0]),
    NC = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const cap = (on, c, a) =>
    on
      ? NC.map(k => {
          const q = a + PI / 2 - (PI * k) / 12;
          return [c[0] + Math.cos(q) * c[2], c[1] + Math.sin(q) * c[2]];
        })
      : [];
  return poly([...L, ...cap(capB, e, aE), ...R.reverse(), ...cap(capA, b, aB)]);
}
export function ell(x, y, rx, ry = rx, rot = 0, a0 = 0, a1 = TAU) {
  const p = new Path2D();
  p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, a0, a1);
  return p;
}
export function rr(x, y, w, h, r) {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}
export const join = (...ps) => {
  const p = new Path2D();
  ps.forEach(q => q && p.addPath(q));
  return p;
};
export const line = (...a) => {
  const p = new Path2D();
  p.moveTo(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]);
  return p;
};

/* ---------- brushes ---------- */
/* fill with nothing to see returns at once: an alpha of 0 would otherwise be lost in globalAlpha */
export function fill(p, c, a = 1) {
  if (!(a > 0)) return;
  g.globalAlpha *= a;
  g.fillStyle = c;
  g.fill(p);
  g.globalAlpha /= a;
}
export function stroke(p, c, lw = 3, a = 1, cap = 'round') {
  const o = g.globalAlpha;
  g.globalAlpha = o * a;
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.lineCap = cap;
  g.lineJoin = 'round';
  g.stroke(p);
  g.globalAlpha = o;
}
/* outline first, then the fill on top: the ink stays outside the shape */
export function inked(p, fillStyle, ink = '#2b0f12', lw = 4) {
  if (ink && lw) stroke(p, ink, lw * 2);
  if (fillStyle) {
    g.fillStyle = fillStyle;
    g.fill(p);
  }
}
/* stroke with a round gap at x, y: where a limb leaves the body there must be no line */
export function strokeEx(p, c, lw, x, y, r) {
  g.save();
  const q = new Path2D();
  q.rect(-4000, -4000, 8000, 8000);
  q.moveTo(x + r, y);
  q.arc(x, y, r, 0, TAU);
  g.clip(q, 'evenodd');
  stroke(p, c, lw);
  g.restore();
}
/* a soft painted band: the main tool for form shading, always inside clip() */
export function softLine(p, w, c, a = 0.4, n = 6) {
  for (let i = 1; i <= n; i++) stroke(p, c, (w * i) / n, (a / n) * 1.35);
}
export function clip(p, fn) {
  g.save();
  g.clip(p);
  fn();
  g.restore();
}
export function blob(x, y, rx, ry, c, a = 0.5, rot = 0, mode) {
  g.save();
  if (mode) g.globalCompositeOperation = mode;
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, ry / rx);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  r.addColorStop(0, A(c, a));
  r.addColorStop(0.35, A(c, a * 0.72));
  r.addColorStop(0.7, A(c, a * 0.22));
  r.addColorStop(1, A(c, 0));
  g.fillStyle = r;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}
const stops = (r, st) => {
  st.forEach((s, i) => (Array.isArray(s) ? r.addColorStop(s[0], s[1]) : r.addColorStop(i / (st.length - 1), s)));
  return r;
};
export const lg = (x0, y0, x1, y1, ...st) => stops(g.createLinearGradient(x0, y0, x1, y1), st);
export const rg = (x, y, r0, r1, ...st) => stops(g.createRadialGradient(x, y, r0, x, y, r1), st);
export function at(x, y, rot, s, fn) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (s !== 1 && s != null) Array.isArray(s) ? g.scale(s[0], s[1]) : g.scale(s, s);
  fn();
  g.restore();
}
export const metal = (x0, y0, x1, y1) =>
  lg(
    x0,
    y0,
    x1,
    y1,
    [0, '#5e300a'],
    [0.1, '#b06d1b'],
    [0.24, '#ffe797'],
    [0.33, '#fbd267'],
    [0.48, '#e09f30'],
    [0.64, '#a9671b'],
    [0.8, '#f2c358'],
    [0.9, '#b87520'],
    [1, '#5a2d09']
  );

/* ---------- layers ---------- */
const pool = {};
export function layer(name, w = W, h = H, clear = true) {
  w = Math.ceil(w);
  h = Math.ceil(h);
  let l = pool[name];
  if (!l || l.c.width !== w || l.c.height !== h) {
    const c = createCanvas(w, h);
    l = pool[name] = { c, x: c.getContext('2d') };
  }
  if (clear) {
    l.x.setTransform(1, 0, 0, 1, 0, 0);
    l.x.globalAlpha = 1;
    l.x.globalCompositeOperation = 'source-over';
    l.x.clearRect(0, 0, w, h);
  }
  return l;
}
/* draw fn on another layer, by default with the camera of the current one */
export function onto(l, fn, copy = true) {
  const o = g,
    m = o && copy ? o.getTransform() : null,
    x = l.x;
  x.save();
  if (m) x.setTransform(m);
  setG(x);
  try {
    fn();
  } finally {
    x.restore();
    setG(o);
  }
  return l.c;
}
/* draw in frame pixels, whatever the camera does */
export function raw(fn) {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  try {
    fn();
  } finally {
    g.restore();
  }
}

/* ---------- actor: a character or prop on its own layer, relit, then laid into the picture ----------
   o.amb    colour of the room, multiplied in: '#ffe0c0'
   o.key    [x, y, radius, colour, strength] or a list of them: a lamp near the actor, in frame pixels
   o.rim    [dx, dy, colour, strength, softness] or a list: a bright edge on the side dx, dy points away from
   o.shadow [dx, dy, blur, strength]   o.aura [blur, colour, strength]   o.alpha   o.blur   o.id
   o.soft   [x, y, radius] keeps only a soft circle: to lay fingertips over a light they hold */
let BB = null;
function bbox(c) {
  const w = Math.ceil(W / 8),
    h = Math.ceil(H / 8);
  if (!BB) {
    const k = createCanvas(w, h);
    BB = k.getContext('2d', { willReadFrequently: true });
    BB.imageSmoothingQuality = 'medium';
  }
  BB.clearRect(0, 0, w, h);
  BB.drawImage(c, 0, 0, W / 8, H / 8);
  const d = new Uint32Array(BB.getImageData(0, 0, w, h).data.buffer);
  let x0 = w,
    x1 = -1,
    y0 = h,
    y1 = -1;
  for (let y = 0; y < h; y++) {
    const r = y * w;
    let a = 0;
    while (a < w && d[r + a] === 0) a++;
    if (a === w) continue;
    let b = w - 1;
    while (d[r + b] === 0) b--;
    if (a < x0) x0 = a;
    if (b > x1) x1 = b;
    if (y < y0) y0 = y;
    y1 = y;
  }
  if (x1 < 0) return null;
  const m = 5;
  x0 = Math.max(0, x0 - m);
  y0 = Math.max(0, y0 - m);
  x1 = Math.min(w, x1 + 1 + m);
  y1 = Math.min(h, y1 + 1 + m);
  return [x0 * 8, y0 * 8, (x1 - x0) * 8, (y1 - y0) * 8];
}
const lim = (x, b, k = 1) => {
  x.beginPath();
  x.rect(b[0] * k, b[1] * k, b[2] * k, b[3] * k);
  x.clip();
};
const grow = (b, l, t, r, d) => {
  const x0 = Math.max(0, b[0] - l),
    y0 = Math.max(0, b[1] - t),
    x1 = Math.min(W, b[0] + b[2] + r),
    y1 = Math.min(H, b[1] + b[3] + d);
  return [x0, y0, x1 - x0, y1 - y0];
};
export function actor(fn, o = {}) {
  const l = layer('act' + (o.id || 0)),
    x = l.x;
  onto(l, fn);
  if (o.soft) {
    const [sx, sy, sr] = o.soft,
      q = x.createRadialGradient(sx, sy, 0, sx, sy, sr);
    q.addColorStop(0.35, 'rgba(0,0,0,1)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'destination-in';
    x.fillStyle = q;
    x.fillRect(0, 0, W, H);
    x.restore();
  }
  const B = bbox(l.c);
  if (!B) return;
  /* colours laid only where the actor is */
  const only = (...paints) => {
    const m = layer('tmpM');
    m.x.save();
    lim(m.x, B);
    for (const paint of paints) {
      m.x.fillStyle = paint(m.x);
      m.x.fillRect(0, 0, W, H);
    }
    m.x.globalCompositeOperation = 'destination-in';
    m.x.drawImage(l.c, 0, 0);
    m.x.restore();
    return m.c;
  };
  const lamps = !o.key ? [] : Array.isArray(o.key[0]) ? o.key : [o.key];
  const lampPool = (q, [kx, ky, kr], c, a) => {
    const r = q.createRadialGradient(kx, ky, 0, kx, ky, kr);
    r.addColorStop(0, A(c, a));
    r.addColorStop(0.45, A(c, a * 0.62));
    r.addColorStop(1, A(c, 0));
    return r;
  };
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  lim(x, B);
  if (o.amb) {
    /* near a lamp the actor keeps its own colours, away from it the room tints it */
    const m = only(
      q => (typeof o.amb === 'function' ? o.amb(q) : o.amb),
      ...lamps.map(k => q => lampPool(q, k, mix(k[3], '#ffffff', 0.74), clamp(k[4] * 0.95)))
    );
    x.globalCompositeOperation = 'multiply';
    x.drawImage(m, 0, 0);
  }
  for (const k of lamps) {
    const m = only(q => lampPool(q, k, k[3], k[4]));
    x.globalCompositeOperation = 'soft-light';
    x.drawImage(m, 0, 0);
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = 0.16;
    x.drawImage(m, 0, 0);
    x.globalAlpha = 1;
  }
  if (o.rim) {
    /* a wide soft light for skin and cloth, and a thin bright edge on top: dark parts stay dark */
    const list = (Array.isArray(o.rim[0]) ? o.rim : [o.rim]).flatMap(([dx, dy, c, a = 0.8, b = 7]) => [
      [dx, dy, c, a, b, 'soft-light'],
      [dx * 0.42, dy * 0.42, c, a * 0.8, b * 0.36, 'screen']
    ]);
    for (const [dx, dy, c, a, b, mode] of list) {
      const w2 = W / 2,
        h2 = H / 2,
        q = layer('tmpR', w2, h2);
      q.x.save();
      lim(q.x, B, 0.5);
      q.x.drawImage(l.c, 0, 0, w2, h2);
      q.x.globalCompositeOperation = 'source-in';
      q.x.fillStyle = c;
      q.x.fillRect(0, 0, w2, h2);
      q.x.globalCompositeOperation = 'destination-out';
      q.x.filter = `blur(${b / 2}px)`;
      q.x.drawImage(l.c, -dx / 2, -dy / 2, w2, h2);
      q.x.filter = 'none';
      q.x.restore();
      const f = layer('tmpF');
      f.x.save();
      lim(f.x, B);
      f.x.drawImage(q.c, 0, 0, W, H);
      f.x.globalCompositeOperation = 'destination-in';
      f.x.drawImage(l.c, 0, 0);
      f.x.restore();
      x.globalCompositeOperation = mode;
      x.globalAlpha = a;
      x.drawImage(f.c, 0, 0);
      x.globalAlpha = 1;
    }
  }
  x.restore();
  /* a blurred copy in one colour, made at quarter size */
  const cast = (blur, colour, sx, sy, box) => {
    const s = layer('tmpS', W / 4, H / 4);
    s.x.save();
    lim(s.x, box, 0.25);
    s.x.filter = `blur(${blur / 4}px)`;
    s.x.drawImage(l.c, sx / 4, sy / 4, W / 4, H / 4);
    s.x.filter = 'none';
    s.x.globalCompositeOperation = 'source-in';
    s.x.fillStyle = colour;
    s.x.fillRect(0, 0, W / 4, H / 4);
    s.x.restore();
    return s.c;
  };
  raw(() => {
    if (o.shadow) {
      const [sx, sy, sb, sa] = o.shadow,
        R = sb * 2.2,
        box = grow(B, R - sx, R - sy, R + sx, R + sy),
        s = cast(sb, '#12041c', sx, sy, box);
      g.save();
      lim(g, box);
      g.globalAlpha = sa;
      g.drawImage(s, 0, 0, W, H);
      g.restore();
    }
    if (o.aura) {
      const [ab, ac, aa] = o.aura,
        R = ab * 2.2,
        box = grow(B, R, R, R, R),
        s = cast(ab, ac, 0, 0, box);
      g.save();
      lim(g, box);
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = aa;
      g.drawImage(s, 0, 0, W, H);
      g.restore();
    }
    g.globalAlpha = o.alpha ?? 1;
    if (o.blur) {
      const s = layer('tmpS2', W / 2, H / 2);
      s.x.save();
      s.x.filter = `blur(${o.blur / 2}px)`;
      s.x.drawImage(l.c, 0, 0, W / 2, H / 2);
      s.x.restore();
      g.drawImage(s.c, 0, 0, W, H);
    } else {
      g.save();
      lim(g, B);
      g.drawImage(l.c, 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;
  });
}
