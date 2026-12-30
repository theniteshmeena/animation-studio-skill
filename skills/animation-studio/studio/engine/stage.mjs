/* The stage: painted backgrounds ("plates") with depth, one eased camera, and the last grade over the finished picture. */
import fs from 'fs';
import { createCanvas, loadImage, g, setG, W, H, U, CX, CY, D2R, clamp, lerp, noise, layer, raw, A, ROOT } from './core.mjs';

/* ---------- plates ---------- */
export const IMG = {};
/* load('street', 'room') reads plates/street.jpg, .png or .webp ; load() reads them all */
export async function load(...names) {
  const dir = ROOT + '/plates/',
    all = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/i.test(f)) : [];
  for (const n of names.length ? names.flat() : all.map(f => f.replace(/\.\w+$/, ''))) {
    if (IMG[n]) continue;
    const f = all.find(f => f.replace(/\.\w+$/, '') === n);
    if (!f) throw new Error(`plates/${n} is missing. Make it with bg/scenes/${n}.py or put a picture there.`);
    IMG[n] = await loadImage(dir + f);
  }
}
const soft = {};
/* a copy out of focus, made once ; n is a name or a picture that tinted() made */
export function blurred(n, px) {
  const i = typeof n === 'string' ? IMG[n] : n,
    k = (typeof n === 'string' ? n : (n.key ||= 'picture' + Object.keys(soft).length)) + '~' + px;
  if (!soft[k]) {
    const c = createCanvas(Math.round(i.width / 2), Math.round(i.height / 2)),
      x = c.getContext('2d');
    x.filter = `blur(${px / 2}px)`;
    x.drawImage(i, -6, -6, c.width + 12, c.height + 12);
    soft[k] = c;
  }
  return soft[k];
}
/* a copy seen in a coloured light, made once ; lift brightens the darks */
export function tinted(n, colour, lift) {
  const k = n + colour + (lift || '');
  if (!soft[k]) {
    const i = IMG[n],
      c = createCanvas(i.width, i.height),
      x = c.getContext('2d');
    x.drawImage(i, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = colour;
    x.fillRect(0, 0, c.width, c.height);
    if (lift) {
      x.globalCompositeOperation = 'screen';
      x.fillStyle = lift;
      x.fillRect(0, 0, c.width, c.height);
    }
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(i, 0, 0);
    soft[k] = c;
  }
  return soft[k];
}

/* ---------- camera ----------
   C = {x, y, z, r}: the point looked at, zoom, tilt in degrees. {x:CX, y:CY, z:1, r:0} is the plain frame.
   depth 1 = moves with the hero, .3 = far away, 1.3 = close to the lens. Different depths make the parallax. */
export const still = { x: CX, y: CY, z: 1, r: 0 };
export function world(C, depth, fn) {
  const z = 1 + (C.z - 1) * depth;
  g.save();
  g.translate(CX, CY);
  if (C.r) g.rotate(C.r * D2R * depth);
  g.scale(z, z);
  g.translate(-(CX + (C.x - CX) * depth), -(CY + (C.y - CY) * depth));
  fn();
  g.restore();
}
/* a plate in the world. s size, ox / oy shift, blur, a. It must cover the frame at every camera position: tools/check.py finds gaps */
export const FIT = Math.max(W / 1080, H / 1920);
export function plate(n, C, depth, o = {}) {
  if (typeof n === 'string' && !IMG[n]) throw new Error(`plate '${n}' is not loaded: add it to load() in film/film.mjs`);
  const src = typeof n === 'string' ? IMG[n] : n,
    im = o.blur ? blurred(n, o.blur) : src,
    s = (o.s || 1) * FIT,
    w = src.width * s,
    h = src.height * s;
  world(C, depth, () => {
    const a = g.globalAlpha;
    g.globalAlpha = a * (o.a ?? 1);
    g.drawImage(im, CX - w / 2 + (o.ox || 0), CY - h / 2 + (o.oy || 0), w, h);
    g.globalAlpha = a;
  });
}
/* a plate at dusk with one pool of its own true colours round a lamp at x, y (frame pixels): the light wakes the paint as it passes */
export function lampLit(n, C, depth, dusk, x, y, r, o = {}) {
  plate(tinted(n, dusk, o.lift), C, depth, o);
  const l = layer('lit'),
    old = g,
    k = o.k ?? 1;
  if (k <= 0) return;
  setG(l.x);
  l.x.save();
  plate(n, C, depth, o);
  l.x.setTransform(1, 0, 0, 1, 0, 0);
  l.x.globalCompositeOperation = 'destination-in';
  const q = l.x.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, `rgba(0,0,0,${k})`);
  q.addColorStop(0.35, `rgba(0,0,0,${0.72 * k})`);
  q.addColorStop(0.7, `rgba(0,0,0,${0.22 * k})`);
  q.addColorStop(1, 'rgba(0,0,0,0)');
  l.x.fillStyle = q;
  l.x.fillRect(0, 0, W, H);
  l.x.globalCompositeOperation = 'source-atop';
  l.x.fillStyle = A(o.warm || '#ff9a3a', 0.16);
  l.x.fillRect(0, 0, W, H);
  l.x.restore();
  setG(old);
  raw(() => g.drawImage(l.c, 0, 0));
}
/* where a point of the world lies in the frame, for lamps and effects that must follow it */
export const onScreen = (C, depth, x, y) => {
  const z = 1 + (C.z - 1) * depth,
    a = (C.r || 0) * D2R * depth,
    dx = (x - CX - (C.x - CX) * depth) * z,
    dy = (y - CY - (C.y - CY) * depth) * z;
  return [CX + dx * Math.cos(a) - dy * Math.sin(a), CY + dx * Math.sin(a) + dy * Math.cos(a)];
};
/* a spline through [t, x, y, ...] ; two equal neighbours give a true stop, it never overshoots */
export function spline(t, K) {
  const n = K.length;
  if (t <= K[0][0]) return K[0].slice(1);
  if (t >= K[n - 1][0]) return K[n - 1].slice(1);
  let i = 0;
  while (K[i + 1][0] < t) i++;
  const a = K[i],
    b = K[i + 1],
    dt = b[0] - a[0],
    u = (t - a[0]) / dt,
    p = K[i - 1],
    q = K[i + 2],
    tame = (m, s0, s1) => (s0 * s1 <= 0 ? 0 : Math.sign(m) * Math.min(Math.abs(m), 3 * Math.min(Math.abs(s0), Math.abs(s1))));
  return a.slice(1).map((x0, j) => {
    const x1 = b[j + 1],
      s = (x1 - x0) / dt;
    let m0 = 0,
      m1 = 0;
    if (p) m0 = tame((x1 - p[j + 1]) / (b[0] - p[0]), (x0 - p[j + 1]) / (a[0] - p[0]), s);
    if (q) m1 = tame((q[j + 1] - x0) / (q[0] - a[0]), s, (q[j + 1] - x1) / (q[0] - b[0]));
    const u2 = u * u,
      u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * dt * m0 + (-2 * u3 + 3 * u2) * x1 + (u3 - u2) * dt * m1;
  });
}
/* camera from keys [t, x, y, zoom, (tilt)] with a breath of drift, so that it is never dead. drift:0 switches that off */
export const cam = (t, K, o = {}) => {
  const q = spline(
      t,
      K.map(k => [k[0], k[1], k[2], k[3], k[4] || 0])
    ),
    d = (o.drift ?? 3) * U;
  return { x: q[0] + noise(t * 0.35, 71) * d, y: q[1] + noise(t * 0.3, 73) * d, z: q[2], r: q[3] };
};

/* ---------- light over the whole frame ---------- */
/* darker toward the edges, brightest at cx, cy: leads the eye before anything moves */
export function mood(edge, mid = '#ffffff', cx = CX, cy = H * 0.43, r0 = 120 * U, r1 = Math.max(W, H) * 0.6, a = 1) {
  raw(() => {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = a;
    const q = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
    q.addColorStop(0, mid);
    q.addColorStop(1, edge);
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  });
}
/* one flat light: multiply to darken and colour, screen to lift, soft-light to warm */
export const wash = (c, a, mode = 'multiply') => {
  if (a <= 0) return;
  raw(() => {
    g.globalCompositeOperation = mode;
    g.globalAlpha = a;
    g.fillStyle = c;
    g.fillRect(0, 0, W, H);
  });
};
/* the last step of every frame: a little contrast, bloom round bright things, soft corners */
let VG = null;
export function grade(o = {}) {
  const c = g.canvas;
  raw(() => {
    const k = o.contrast ?? 0.16;
    if (k > 0) {
      g.globalCompositeOperation = 'soft-light';
      g.globalAlpha = k;
      g.drawImage(c, 0, 0);
    }
    const b = o.bloom ?? 0.16;
    if (b > 0) {
      const s = layer('bloom', W / 6, H / 6);
      s.x.save();
      s.x.filter = 'brightness(.82) contrast(2.2) blur(5px)';
      s.x.drawImage(c, 0, 0, W / 6, H / 6);
      s.x.restore();
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = b;
      g.imageSmoothingQuality = 'low';
      g.drawImage(s.c, 0, 0, W, H);
    }
    g.globalCompositeOperation = 'source-over';
    if (!VG) {
      VG = createCanvas(Math.ceil(W / 2), Math.ceil(H / 2));
      const x = VG.getContext('2d');
      x.save();
      x.scale(W / 2, H / 2);
      const q = x.createRadialGradient(0.5, 0.48, 0.36, 0.5, 0.5, 0.72);
      q.addColorStop(0, 'rgba(20,8,38,0)');
      q.addColorStop(0.6, 'rgba(20,8,38,.10)');
      q.addColorStop(1, 'rgba(16,6,32,.46)');
      x.fillStyle = q;
      x.fillRect(0, 0, 1, 1);
      x.restore();
    }
    g.globalAlpha = o.corners ?? 0.9;
    g.drawImage(VG, 0, 0, W, H);
  });
}
