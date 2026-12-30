/* Hands. A real 3D hand (skinned mesh, 25 joints) is posed for every frame, then shaded and inked like a drawing.
   Mesh: WebXR generic hand, MIT licence, Copyright (c) 2019 Amazon, see THIRD_PARTY.md.
   Hand space: X to the fingertips, Y to the little finger, Z out of the back of the hand, about 1 unit = 1 mm.
   Screen space: x right, y down, z toward the viewer.

   The one call most scenes need is   hand(skin, {pose, grip, pitch}, angle, side)   with the wrist at 0,0.
   side -1 = viewer's left (a right hand), +1 = viewer's right (a left hand). angle = where the fingers point, 0 = right, PI/2 = down. */
import fs from 'fs';
import { createCanvas, g, PI, D2R, clamp, lerp, rgb, mix, fill, stroke, P as path, layer, ROOT } from './core.mjs';

const D = JSON.parse(fs.readFileSync(ROOT + '/engine/hand.json', 'utf8'));
const NV = D.v.length / 3,
  V = Float64Array.from(D.v),
  N = Float64Array.from(D.n),
  JI = D.j,
  JW = D.w,
  JP = D.jp;
/* every triangle is cut in four once, so the silhouette is round */
const edges = new Map(),
  mid = [],
  TRI = [];
const em = (a, b) => {
  const k = a < b ? a * 1e5 + b : b * 1e5 + a;
  let m = edges.get(k);
  if (m === undefined) {
    m = NV + mid.length;
    edges.set(k, m);
    mid.push([a, b]);
  }
  return m;
};
for (let i = 0; i < D.i.length; i += 3) {
  const [a, b, c] = [D.i[i], D.i[i + 1], D.i[i + 2]],
    x = em(a, b),
    y = em(b, c),
    z = em(c, a);
  TRI.push(a, x, z, x, b, y, z, y, c, x, y, z);
}
const NT = NV + mid.length;
const FING = {
  thumb: [1, 2, 3, 4],
  index: [6, 7, 8, 9],
  middle: [11, 12, 13, 14],
  ring: [16, 17, 18, 19],
  pinky: [21, 22, 23, 24]
};

/* ---------- small vector kit ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const rotM = (ax, t) => {
  const [x, y, z] = nrm(ax),
    c = Math.cos(t),
    s = Math.sin(t),
    q = 1 - c;
  return [
    c + x * x * q,
    x * y * q - z * s,
    x * z * q + y * s,
    y * x * q + z * s,
    c + y * y * q,
    y * z * q - x * s,
    z * x * q - y * s,
    z * y * q + x * s,
    c + z * z * q
  ];
};
const mm = (a, b) => {
  const o = new Array(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
const mv = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
];
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/* ---------- finger poses, in degrees ----------
   finger: [knuckle, middle joint, end joint, spread]      thumb: [roll across the palm, away from the palm, joint, end joint]
   Fingers never bend equally: the little finger always leads a little. That is what makes a pose look alive. */
export const POSES = {
  relax: { index: [16, 22, 9, -2], middle: [22, 29, 11, 0], ring: [27, 34, 13, 2], pinky: [31, 37, 14, 5], thumb: [14, 4, 10, 14] },
  rest: { index: [9, 16, 8, -3], middle: [12, 20, 9, 0], ring: [16, 24, 10, 3], pinky: [20, 27, 11, 7], thumb: [6, 8, 6, 10] },
  offer: { index: [8, 12, 6, -3], middle: [11, 16, 7, 0], ring: [15, 20, 8, 2], pinky: [19, 24, 9, 6], thumb: [2, 14, 4, 8] },
  open: { index: [4, 8, 4, -5], middle: [6, 10, 5, 0], ring: [9, 13, 6, 4], pinky: [12, 17, 7, 10], thumb: [0, 18, 2, 6] },
  flat: { index: [1, 3, 2, 1], middle: [1, 3, 2, 0], ring: [2, 4, 2, -1], pinky: [3, 6, 3, -2], thumb: [2, 2, 6, 8] },
  tap: { index: [14, 16, 8, -2], middle: [27, 33, 14, 0], ring: [34, 41, 17, 2], pinky: [39, 45, 18, 5], thumb: [16, 2, 14, 18] },
  pick: { index: [34, 30, 12, 0], middle: [38, 34, 14, 0], ring: [44, 42, 16, 1], pinky: [48, 48, 18, 3], thumb: [42, 4, 16, 14] },
  pour: { index: [7, 10, 5, 1], middle: [8, 12, 5, 0], ring: [10, 14, 6, -1], pinky: [13, 18, 7, -3], thumb: [4, 2, 6, 10] },
  scoop: { index: [34, 36, 14, 0], middle: [37, 39, 15, 0], ring: [41, 42, 16, 1], pinky: [45, 46, 17, 3], thumb: [34, 6, 16, 16] },
  fist: {
    index: [84, 100, 62, 0],
    middle: [86, 102, 62, 0],
    ring: [87, 101, 60, 0],
    pinky: [88, 98, 56, 0],
    thumb: [52, -10, 42, 50]
  },
  point: { index: [6, 8, 4, -2], middle: [62, 82, 40, 0], ring: [70, 88, 46, 0], pinky: [74, 88, 46, 0], thumb: [44, 0, 28, 30] },
  grip: { index: [66, 88, 44, 0], middle: [70, 92, 48, 0], ring: [74, 94, 50, 0], pinky: [78, 92, 48, 0], thumb: [50, -6, 30, 34] },
  thumbup: {
    index: [80, 96, 50, 0],
    middle: [84, 98, 52, 0],
    ring: [86, 98, 52, 0],
    pinky: [88, 96, 50, 0],
    thumb: [-16, 34, -4, -6]
  },
  cup: {
    index: [24, 24, 11, 3],
    middle: [26, 26, 12, 0],
    ring: [28, 28, 12, -2],
    pinky: [31, 31, 13, -4],
    thumb: [10, -4, 10, 12]
  },
  joined: { index: [-3, 2, 0, 1], middle: [-3, 2, 0, 0], ring: [-2, 3, 1, -3], pinky: [-1, 4, 2, -7], thumb: [-32, -26, 2, 2] }
};
const fingers = p => (typeof p === 'string' ? POSES[p] : p);
/* from one pose to another: the little finger leads when the hand closes, the index leads when it opens */
export const mixFingers = (a, b, k) => {
  const x = fingers(a),
    y = fingers(b);
  if (k <= 0) return x;
  if (k >= 1) return y;
  const o = {},
    lead = { pinky: 0.1, ring: 0.06, middle: 0.02, index: -0.03, thumb: -0.02 };
  for (const f in x) {
    const closing = y[f][0] + y[f][1] > x[f][0] + x[f][1],
      kk = clamp(k + (closing ? lead[f] : -lead[f]) * Math.sin(k * PI) * 1.6);
    o[f] = x[f].map((v, i) => lerp(v, y[f][i], kk));
  }
  return o;
};

/* ---------- skeleton ---------- */
function chain(name, q, JR, JT) {
  const id = FING[name],
    p = id.map(i => JP[i]);
  if (name === 'thumb') {
    const R0 = mm(rotM([1, 0, 0], q[0] * D2R), rotM([0, 0, 1], -q[1] * D2R));
    JR[id[0]] = R0;
    JT[id[0]] = p[0];
    let R = R0,
      pos = add(p[0], mv(R0, sub(p[1], p[0])));
    for (let k = 1; k < 3; k++) {
      const d = mv(R, nrm(sub(p[k + 1], p[k])));
      let n = mv(R, D.pal[id[k]]);
      n = nrm(sub(n, mul(d, dot(n, d))));
      R = mm(rotM(cross(d, n), q[k + 1] * D2R), R);
      JR[id[k]] = R;
      JT[id[k]] = pos;
      pos = add(pos, mv(R, sub(p[k + 1], p[k])));
    }
    JR[id[3]] = R;
    JT[id[3]] = pos;
    return;
  }
  let R = rotM([0, 0, 1], (q[3] || 0) * D2R),
    pos = p[0];
  for (let k = 0; k < 3; k++) {
    const d = mv(R, nrm(sub(p[k + 1], p[k])));
    let n = mv(R, D.pal[id[k]]);
    n = nrm(sub(n, mul(d, dot(n, d))));
    R = mm(rotM(cross(d, n), q[k] * D2R), R);
    JR[id[k]] = R;
    JT[id[k]] = pos;
    pos = add(pos, mv(R, sub(p[k + 1], p[k])));
  }
  JR[id[3]] = R;
  JT[id[3]] = pos;
}
const distSeg = (a, b, c) => {
  const ab = sub(b, a),
    t = clamp(dot(sub(c, a), ab) / dot(ab, ab));
  return Math.hypot(...sub(add(a, mul(ab, t)), c));
};
const distAxis = (a, b, c, u) => {
  let m = 1e9;
  for (let i = 0; i <= 4; i++) {
    const w = sub(add(a, mul(sub(b, a), i / 4)), c);
    m = Math.min(m, Math.hypot(...sub(w, mul(u, dot(w, u)))));
  }
  return m;
};
/* close every finger until it touches the thing: obj {c:[x,y,z], r, axis?} = a ball, or a rod when axis is given */
const kept = new Map();
export function grasp(base, obj, name) {
  if (name && kept.has(name)) return kept.get(name);
  const o = {},
    flesh = { index: 8.6, middle: 8.8, ring: 8.4, pinky: 7.6, thumb: 9.6 };
  for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
    const q = base[f].slice(),
      th = f === 'thumb',
      joints = th ? [2, 3] : [0, 1, 2],
      most = th ? [0, 0, 55, 70] : [92, 104, 66];
    const dist = s => {
      const JR = [],
        JT = [];
      chain(f, q, JR, JT);
      const id = FING[f],
        k = th ? s - 1 : s;
      return obj.axis ? distAxis(JT[id[k]], JT[id[k + 1]], obj.c, obj.axis) : distSeg(JT[id[k]], JT[id[k + 1]], obj.c);
    };
    if (th) {
      const lim = obj.r + flesh.thumb;
      for (let a = q[0]; a < 80; a += 2) {
        q[0] = a;
        if (dist(3) <= lim + 1 || dist(2) <= lim) break;
      }
    }
    for (const s of joints) {
      const lim = obj.r + flesh[f] - 1.2;
      for (let a = q[s]; a <= most[s]; a += 2) {
        q[s] = a;
        if (dist(s) <= lim) break;
      }
      if (!th && s === 0) q[0] = Math.min(q[0], obj.max0 || 78); /* a knuckle shares its bend with the next joint */
    }
    o[f] = q;
  }
  if (name) kept.set(name, o);
  return o;
}
const PX = new Float64Array(NT * 3),
  NX = new Float64Array(NT * 3);
function skin(q) {
  const JR = new Array(25).fill(ID),
    JT = JP.slice();
  for (const f in FING) chain(f, q[f], JR, JT);
  for (let i = 0; i < NV; i++) {
    let x = 0,
      y = 0,
      z = 0,
      a = 0,
      b = 0,
      c = 0;
    const vx = V[i * 3],
      vy = V[i * 3 + 1],
      vz = V[i * 3 + 2],
      nx = N[i * 3],
      ny = N[i * 3 + 1],
      nz = N[i * 3 + 2];
    for (let k = 0; k < 4; k++) {
      const w = JW[i * 4 + k];
      if (w <= 0) continue;
      const j = JI[i * 4 + k],
        R = JR[j],
        p = JP[j],
        t = JT[j],
        dx = vx - p[0],
        dy = vy - p[1],
        dz = vz - p[2];
      x += w * (R[0] * dx + R[1] * dy + R[2] * dz + t[0]);
      y += w * (R[3] * dx + R[4] * dy + R[5] * dz + t[1]);
      z += w * (R[6] * dx + R[7] * dy + R[8] * dz + t[2]);
      a += w * (R[0] * nx + R[1] * ny + R[2] * nz);
      b += w * (R[3] * nx + R[4] * ny + R[5] * nz);
      c += w * (R[6] * nx + R[7] * ny + R[8] * nz);
    }
    PX[i * 3] = x;
    PX[i * 3 + 1] = y;
    PX[i * 3 + 2] = z;
    const l = Math.hypot(a, b, c) || 1;
    NX[i * 3] = a / l;
    NX[i * 3 + 1] = b / l;
    NX[i * 3 + 2] = c / l;
  }
  /* the added points are pulled out along the normals (Phong tessellation) */
  for (let m = 0; m < mid.length; m++) {
    const [a, b] = mid[m],
      i = (NV + m) * 3,
      A = a * 3,
      B = b * 3;
    let x = (PX[A] + PX[B]) / 2,
      y = (PX[A + 1] + PX[B + 1]) / 2,
      z = (PX[A + 2] + PX[B + 2]) / 2;
    const da = (x - PX[A]) * NX[A] + (y - PX[A + 1]) * NX[A + 1] + (z - PX[A + 2]) * NX[A + 2],
      db = (x - PX[B]) * NX[B] + (y - PX[B + 1]) * NX[B + 1] + (z - PX[B + 2]) * NX[B + 2],
      al = 0.62;
    x -= (al * (da * NX[A] + db * NX[B])) / 2;
    y -= (al * (da * NX[A + 1] + db * NX[B + 1])) / 2;
    z -= (al * (da * NX[A + 2] + db * NX[B + 2])) / 2;
    PX[i] = x;
    PX[i + 1] = y;
    PX[i + 2] = z;
    const p = NX[A] + NX[B],
      q2 = NX[A + 1] + NX[B + 1],
      r = NX[A + 2] + NX[B + 2],
      l = Math.hypot(p, q2, r) || 1;
    NX[i] = p / l;
    NX[i + 1] = q2 / l;
    NX[i + 2] = r / l;
  }
  return { JR, JT };
}
/* turn of the whole hand from the finger direction F and the palm direction Q ; chir 'R' or 'L' */
export function orient(F, Q, chir) {
  const X = nrm(F),
    Z = mul(nrm(sub(Q, mul(X, dot(Q, X)))), -1);
  let Y = cross(Z, X);
  if (chir === 'L') Y = mul(Y, -1);
  return [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]];
}
export const dir3 = (angle, pitch = 0) => [Math.cos(angle) * Math.cos(pitch), Math.sin(angle) * Math.cos(pitch), Math.sin(pitch)];

/* ---------- drawing: one or more posed hands in one depth buffer ----------
   list: [{q finger pose, F, P palm direction, chir, at:[x,y,z], s, sk}]
   opt.split(x,y) -> depth of a held thing: the part of the hand behind it is drawn, then opt.obj(), then the part in front */
let bufs = null;
const buf = n => {
  if (!bufs || bufs.n < n) bufs = { n, z: new Float32Array(n), i: new Float32Array(n), id: new Int16Array(n) };
  return bufs;
};
let TC = null;
export function drawHands(list, opt = {}) {
  const m = g.getTransform(),
    sc = clamp(Math.hypot(m.a, m.b), 0.25, 3.2),
    SS = opt.ss || (sc < 0.55 ? 3 : sc < 0.95 ? 2.4 : 2),
    k = sc * SS;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  const geo = [];
  for (const h of list) {
    const sk = skin(h.q),
      O = orient(h.F, h.P, h.chir),
      s = h.s || 1,
      o = h.at || [0, 0, 0],
      pts = new Float32Array(NT * 3),
      nr = new Float32Array(NT * 3);
    for (let i = 0; i < NT; i++) {
      const a = PX[i * 3],
        b = PX[i * 3 + 1],
        c = PX[i * 3 + 2],
        x = (O[0] * a + O[1] * b + O[2] * c) * s + o[0],
        y = (O[3] * a + O[4] * b + O[5] * c) * s + o[1],
        z = (O[6] * a + O[7] * b + O[8] * c) * s + o[2];
      pts[i * 3] = x;
      pts[i * 3 + 1] = y;
      pts[i * 3 + 2] = z;
      const p = NX[i * 3],
        q = NX[i * 3 + 1],
        r = NX[i * 3 + 2];
      nr[i * 3] = O[0] * p + O[1] * q + O[2] * r;
      nr[i * 3 + 1] = O[3] * p + O[4] * q + O[5] * r;
      nr[i * 3 + 2] = O[6] * p + O[7] * q + O[8] * r;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    geo.push({
      pts,
      nr,
      h,
      J: sk.JT.map(p => {
        const r = mv(O, p);
        return [r[0] * s + o[0], r[1] * s + o[1], r[2] * s + o[2]];
      }),
      JR: sk.JR,
      O
    });
  }
  const pad = 8;
  x0 -= pad;
  y0 -= pad;
  x1 += pad;
  y1 += pad;
  const w = Math.min(opt.max || 1900, Math.ceil((x1 - x0) * k)),
    hh = Math.min(opt.max || 1900, Math.ceil((y1 - y0) * k)),
    n = w * hh,
    B = buf(n);
  B.z.fill(-1e9, 0, n);
  B.id.fill(-1, 0, n);
  const Lx = -0.42 * (opt.sd ?? 1),
    Ly = -0.62,
    Lz = 0.66,
    Ll = Math.hypot(Lx, Ly, Lz);
  geo.forEach((G, gi) => {
    const { pts, nr } = G;
    for (let t = 0; t < TRI.length; t += 3) {
      const a = TRI[t] * 3,
        b = TRI[t + 1] * 3,
        c = TRI[t + 2] * 3,
        ax = (pts[a] - x0) * k,
        ay = (pts[a + 1] - y0) * k,
        bx = (pts[b] - x0) * k,
        by = (pts[b + 1] - y0) * k,
        cx = (pts[c] - x0) * k,
        cy = (pts[c + 1] - y0) * k,
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(den) < 1e-6) continue;
      const mx = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
        Mx = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))),
        my = Math.max(0, Math.floor(Math.min(ay, by, cy))),
        My = Math.min(hh - 1, Math.ceil(Math.max(ay, by, cy)));
      const ia = (nr[a] * Lx + nr[a + 1] * Ly + nr[a + 2] * Lz) / Ll,
        ib = (nr[b] * Lx + nr[b + 1] * Ly + nr[b + 2] * Lz) / Ll,
        ic = (nr[c] * Lx + nr[c + 1] * Ly + nr[c + 2] * Lz) / Ll;
      for (let y = my; y <= My; y++)
        for (let x = mx; x <= Mx; x++) {
          const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den,
            v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den,
            q = 1 - u - v;
          if (u < -0.002 || v < -0.002 || q < -0.002) continue;
          const z = u * pts[a + 2] + v * pts[b + 2] + q * pts[c + 2],
            id = y * w + x;
          if (z > B.z[id]) {
            B.z[id] = z;
            B.i[id] = u * ia + v * ib + q * ic;
            B.id[id] = gi;
          }
        }
    }
  });
  if (!TC || TC.width < w || TC.height < hh)
    TC = createCanvas(Math.max(w, TC?.width || 0, 600), Math.max(hh, TC?.height || 0, 600));
  const split = opt.split;
  /* three soft tones, darker hollows, and an ink line wherever one finger lies in front of another. mode 0 behind, 1 in front, 2 all */
  const paint = mode => {
    const x = TC.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
    x.clearRect(0, 0, TC.width, TC.height);
    const im = x.createImageData(w, hh),
      d = im.data,
      cols = geo.map(G => {
        const s = G.h.sk;
        return { s: rgb(s.s), b: rgb(s.b), l: rgb(s.l), ln: rgb(s.ln), d: rgb(mix(s.s, s.ln, 0.45)) };
      }),
      e = Math.max(1, Math.round((opt.ink ?? 0.85) * k)),
      T = 4.6;
    for (let y = 0; y < hh; y++)
      for (let xx = 0; xx < w; xx++) {
        const i = y * w + xx,
          gi = B.id[i];
        if (gi < 0) continue;
        const z = B.z[i];
        if (split && mode !== 2) {
          const f = z > split(xx / k + x0, y / k + y0);
          if ((mode === 1) !== f) continue;
        }
        const c = cols[gi],
          I = B.i[i];
        let a = clamp((I + 0.12) / 0.4);
        a = a * a * (3 - 2 * a);
        let h = clamp((I - 0.62) / 0.3);
        h = h * h * (3 - 2 * h) * 0.62;
        const dk = clamp((-I - 0.1) / 0.5) * 0.55;
        let r = lerp(c.s[0], c.b[0], a),
          G = lerp(c.s[1], c.b[1], a),
          b = lerp(c.s[2], c.b[2], a);
        r = lerp(r, c.l[0], h);
        G = lerp(G, c.l[1], h);
        b = lerp(b, c.l[2], h);
        r = lerp(r, c.d[0], dk);
        G = lerp(G, c.d[1], dk);
        b = lerp(b, c.d[2], dk);
        let ink = 0,
          occ = 0;
        for (let q = 0; q < 8; q++) {
          const ox = [1, -1, 0, 0, 1, -1, 1, -1][q] * e,
            oy = [0, 0, 1, -1, 1, -1, -1, 1][q] * e,
            X = xx + ox,
            Y = y + oy;
          if (X < 0 || Y < 0 || X >= w || Y >= hh) continue;
          const j = Y * w + X;
          if (B.id[j] < 0) continue;
          const dz = B.z[j] - z;
          if (dz > T) ink = Math.max(ink, clamp((dz - T) / 3.5));
          const X2 = xx + ox * 4,
            Y2 = y + oy * 4;
          if (X2 >= 0 && Y2 >= 0 && X2 < w && Y2 < hh) {
            const j2 = Y2 * w + X2;
            if (B.id[j2] >= 0 && B.z[j2] - z > 5) occ += 0.085;
          }
        }
        occ = Math.min(0.5, occ);
        r = lerp(r, c.s[0] * 0.86, occ);
        G = lerp(G, c.s[1] * 0.84, occ);
        b = lerp(b, c.s[2] * 0.84, occ);
        if (ink > 0) {
          r = lerp(r, c.ln[0], ink * 0.92);
          G = lerp(G, c.ln[1], ink * 0.92);
          b = lerp(b, c.ln[2], ink * 0.92);
        }
        const o = i * 4;
        d[o] = r;
        d[o + 1] = G;
        d[o + 2] = b;
        d[o + 3] = 255;
      }
    x.putImageData(im, 0, 0);
  };
  const lw = opt.lw ?? 2.7,
    lay = c => g.drawImage(c, 0, 0, w, hh, x0, y0, w / k, hh / k);
  const inkCopy = () => {
    const o = layer('h3o', TC.width, TC.height);
    o.x.save();
    o.x.drawImage(TC, 0, 0);
    o.x.globalCompositeOperation = 'source-in';
    o.x.fillStyle = geo[0].h.sk.ln;
    o.x.fillRect(0, 0, TC.width, TC.height);
    o.x.restore();
    return o.c;
  };
  const outline = () => {
    const o = inkCopy();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2;
      g.drawImage(o, 0, 0, w, hh, x0 + Math.cos(a) * lw, y0 + Math.sin(a) * lw, w / k, hh / k);
    }
  };
  /* no outline where the hand runs into the forearm */
  const joinClip = fn => {
    if (opt.wristClip === false) {
      fn();
      return;
    }
    g.save();
    const q = path('');
    q.rect(-4000, -4000, 8000, 8000);
    for (const G of geo) {
      const J = G.J[0],
        r = (opt.wr || 24) * (G.h.s || 1),
        F = nrm(G.h.F),
        cx = J[0] - F[0] * 16,
        cy = J[1] - F[1] * 16;
      q.moveTo(cx + r, cy);
      q.arc(cx, cy, r, 0, PI * 2);
    }
    g.clip(q, 'evenodd');
    fn();
    g.restore();
  };
  const nails = () => {
    if (opt.nails === false) return;
    geo.forEach(G => {
      const sk = G.h.sk,
        s = G.h.s || 1;
      for (const f in FING) {
        const id = FING[f],
          R = mm(G.O, G.JR[id[2]]),
          pd = nrm(D.pal[id[3]]),
          dn = mv(R, mul(pd, -1)),
          fd = mv(R, nrm(sub(JP[id[3]], JP[id[2]]))),
          lat = nrm(cross(fd, dn)),
          th = f === 'thumb',
          c = add(add(G.J[id[3]], mul(dn, (th ? 8.4 : 6.6) * s)), mul(fd, (th ? -4 : -3.4) * s));
        if (dn[2] < 0.16) continue;
        const X = Math.round((c[0] - x0) * k),
          Y = Math.round((c[1] - y0) * k);
        if (X < 0 || Y < 0 || X >= w || Y >= hh) continue;
        if (B.z[Y * w + X] > c[2] + 4.5 * s) continue;
        if (split) {
          const sz = split(c[0], c[1]);
          if (sz < 1e8 ? c[2] < sz : opt.front) continue;
        }
        const a = (th ? 7 : 5.6) * s,
          L = (th ? 8 : 6.8) * s,
          pts = [];
        for (let i = 0; i < 14; i++) {
          const t = (i / 14) * PI * 2,
            q = Math.cos(t) > 0 ? 0.92 : 1,
            u = Math.cos(t) * L * q,
            v = Math.sin(t) * a * q;
          pts.push([c[0] + fd[0] * u + lat[0] * v, c[1] + fd[1] * u + lat[1] * v]);
        }
        let ins = 0;
        for (const p of pts) {
          const X2 = Math.round((p[0] - x0) * k),
            Y2 = Math.round((p[1] - y0) * k);
          if (X2 >= 0 && Y2 >= 0 && X2 < w && Y2 < hh && B.id[Y2 * w + X2] >= 0 && Math.abs(B.z[Y2 * w + X2] - c[2]) < 11 * s)
            ins++;
        }
        const na = clamp((ins / 14 - 0.72) / 0.24);
        if (na <= 0) continue;
        const pth = path('M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L') + 'Z'),
          see = clamp((dn[2] - 0.16) / 0.25);
        fill(pth, sk.nail || mix(sk.l, '#ffc4b0', 0.42), 0.9 * na * see);
        stroke(pth, sk.ln, 1.05, 0.5 * na * see);
      }
    });
  };
  if (!split) {
    paint(2);
    joinClip(outline);
    lay(TC);
    nails();
    return geo;
  }
  if (!opt.front) {
    paint(2);
    joinClip(outline);
    lay(TC);
    if (opt.obj) opt.obj(geo);
  }
  paint(1);
  /* the fingers in front get their outline only over the held thing */
  const om = layer('h3m', TC.width, TC.height),
    st = 4,
    dd = lw * 1.7;
  om.x.fillStyle = '#000';
  for (let y = 0; y < hh; y += st) {
    let run = -1;
    for (let x = 0; x <= w; x += st) {
      const sx = (x + st / 2) / k + x0,
        sy = (y + st / 2) / k + y0,
        on =
          x < w &&
          split(sx, sy) < 1e8 &&
          split(sx + dd, sy) < 1e8 &&
          split(sx - dd, sy) < 1e8 &&
          split(sx, sy + dd) < 1e8 &&
          split(sx, sy - dd) < 1e8;
      if (on && run < 0) run = x;
      if (!on && run >= 0) {
        om.x.fillRect(run, y, x - run, st);
        run = -1;
      }
    }
    if (run >= 0) om.x.fillRect(run, y, w - run, st);
  }
  const oo = inkCopy(),
    o2 = layer('h3p', TC.width, TC.height),
    lk = lw * k;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    o2.x.drawImage(oo, Math.cos(a) * lk, Math.sin(a) * lk);
  }
  o2.x.save();
  o2.x.globalCompositeOperation = 'destination-in';
  o2.x.drawImage(om.c, 0, 0);
  o2.x.restore();
  lay(o2.c);
  lay(TC);
  nails();
  return geo;
}

/* ---------- gestures: a finger pose plus how the palm faces ----------
   k 'rig'  the palm turns with the arm, f degrees toward the viewer
   k 'up'   the palm looks up, tilted f degrees to the viewer (offering, carrying)
   k 'abs'  the palm keeps the screen direction P: [toward the body side, down, to the viewer] */
export const GESTURES = {
  relax: { q: 'relax', k: 'rig', f: -18 },
  rest: { q: 'rest', k: 'abs', P: [0.12, 0.85, -0.5], pitch: 0.42 },
  reach: { q: 'rest', k: 'abs', P: [0.1, 0.9, -0.35], pitch: 0.2 },
  tap: { q: 'tap', k: 'abs', P: [0.1, 0.75, -0.65], pitch: 0.52 },
  offer: { q: 'offer', k: 'up', f: 22, pitch: 0.05 },
  pour: { q: 'pour', k: 'up', f: 24, pitch: 0.1 },
  scoop: { q: 'cup', k: 'up', f: 20, pitch: 0.08 },
  cup: { q: 'cup', k: 'up', f: 18, pitch: 0.1 },
  tray: {
    q: { index: [10, 20, 10, -4], middle: [12, 22, 11, -1], ring: [14, 24, 11, 2], pinky: [17, 26, 12, 5], thumb: [2, 20, 6, 14] },
    k: 'up',
    f: 16,
    pitch: 0.06
  },
  grab: {
    q: { index: [20, 34, 16, -7], middle: [22, 36, 17, -2], ring: [24, 37, 17, 4], pinky: [28, 38, 17, 10], thumb: [8, 24, 6, 14] },
    k: 'abs',
    P: [0.5, 0.1, -0.86],
    pitch: -0.1
  },
  press: {
    q: { index: [7, 14, 8, -6], middle: [8, 15, 8, -1], ring: [10, 17, 9, 4], pinky: [13, 20, 10, 10], thumb: [8, 12, 6, 12] },
    k: 'abs',
    P: [0.1, 0.8, -0.6],
    pitch: 0.05
  },
  hug: {
    q: { index: [14, 24, 12, -5], middle: [16, 26, 12, -1], ring: [18, 28, 13, 3], pinky: [21, 30, 14, 7], thumb: [10, 16, 6, 12] },
    k: 'abs',
    P: [0.1, 0.1, -1],
    pitch: 0.1
  },
  open: { q: 'open', k: 'rig', f: 72 },
  stop: { q: 'flat', k: 'abs', P: [0, 0, 1] },
  wave: { q: 'open', k: 'abs', P: [0, 0, 1] },
  fist: { q: 'fist', k: 'rig', f: -14 },
  point: { q: 'point', k: 'abs', P: [0, 1, -0.3] },
  thumbup: { q: 'thumbup', k: 'abs', P: [1, 0, 0.1] },
  pinch: { q: 'pick', k: 'abs', P: [0.3, 0.8, 0.35], pitch: 0.1 }
};
const basis = (F, ha, side) => {
  const r = side < 0 ? [Math.sin(ha), -Math.cos(ha), 0] : [-Math.sin(ha), Math.cos(ha), 0],
    up = nrm(sub(r, mul(F, dot(F, r))));
  return { up, sv: side < 0 ? cross(up, F) : cross(F, up) };
};
const phiOf = (Q, B) => Math.atan2(dot(Q, B.sv), dot(Q, B.up)) / D2R;
/* a gesture name, {base:'offer', q:..., pitch:...}, or {mix:[a, b, k]} -> fingers, pitch, turn of the palm */
export function resolve(p, side, ha = PI / 2) {
  if (p && p.mix) {
    const a = resolve(p.mix[0], side, ha),
      b = resolve(p.mix[1], side, ha),
      k = p.mix[2],
      e = k * k * (3 - 2 * k);
    let fb = b.phi;
    while (fb - a.phi > 180) fb -= 360;
    while (fb - a.phi < -180) fb += 360;
    return { q: mixFingers(a.q, b.q, k), pitch: lerp(a.pitch, b.pitch, e), phi: lerp(a.phi, fb, e) };
  }
  const d = typeof p === 'string' ? GESTURES[p] || GESTURES.relax : Object.assign({}, GESTURES[p.base || 'relax'], p),
    pitch = d.pitch || 0,
    F = dir3(ha, pitch),
    B = basis(F, ha, side),
    m = side < 0 ? 1 : -1;
  return {
    q: fingers(d.q),
    pitch,
    phi: d.k === 'rig' ? d.f : d.k === 'up' ? phiOf([0, -1, Math.tan((d.f || 0) * D2R)], B) : phiOf([d.P[0] * m, d.P[1], d.P[2]], B)
  };
}
export function aim(p, side, ha, o = {}) {
  const r = resolve(p, side, ha),
    F = o.F || dir3(ha, o.pitch ?? r.pitch);
  if (o.P) return { q: r.q, F, P: o.P };
  const B = basis(F, ha, side),
    f = r.phi * D2R;
  return { q: r.q, F, P: add(mul(B.up, Math.cos(f)), mul(B.sv, Math.sin(f))) };
}

/* ---------- holding ----------
   grip: {kind:'ball', r}  a fruit, a ball, a cup held from the side
         {kind:'rod', r}   a handle, a stick, a strap (axis across the palm)
         {kind:'pinch', r} a seed, a ring, a thread, between thumb and first finger
         {kind:'dish', inside:(x,y)=>bool, c, zf}  a plate or a book lying on the palm
   k 0..1 closes the fingers. draw(x, y, z, angle, foreshortening) draws the thing: the hand wraps round it by itself. */
const PINCH = { ...POSES.pick, index: [20, 24, 10, 0], thumb: [20, 6, 8, 8] };
export const gripObj = gr =>
  gr.kind === 'pinch'
    ? { c: gr.c || [84 - gr.r * 0.5, -26 - gr.r, -60 - gr.r], r: gr.r }
    : gr.kind === 'rod'
      ? { c: gr.c || [gr.x ?? 74, 2, -(gr.r + 13)], r: gr.r, axis: gr.axis || [0, 1, 0], max0: gr.max0 }
      : { c: gr.c || [84, 1, -(gr.r + 12)], r: gr.r, max0: gr.max0 };
const chirOf = (sp, side) => sp.chir || (side < 0 ? 'R' : 'L');
const heldAt = (F, Q, chir, c) => mv(orient(F, Q, chir), c);
export function hand(sk, spec = {}, ha = PI / 2, side = -1, sd = 1) {
  const sp = typeof spec === 'string' || spec.mix || spec.base ? { pose: spec } : spec,
    chir = chirOf(sp, side),
    a = aim(sp.pose || 'relax', side, ha, sp),
    F = a.F,
    Q = a.P,
    gr = sp.grip,
    o = { sd, nails: sp.nails, lw: sp.lw };
  let q = a.q;
  if (gr && gr.kind !== 'dish') {
    const ob = gripObj(gr);
    const pinch = gr.kind === 'pinch',
      got = grasp(pinch ? PINCH : POSES[gr.from || 'offer'], ob, [gr.kind, gr.r, gr.x, gr.max0, gr.from].join('_'));
    q = mixFingers(q, pinch ? { ...POSES.pick, index: got.index, thumb: got.thumb } : got, gr.k ?? 1);
    const hc = heldAt(F, Q, chir, ob.c);
    if (gr.draw) {
      const ax = gr.kind === 'rod' ? mv(orient(F, Q, chir), nrm(ob.axis)) : null,
        R = gr.r,
        pad = gr.pad ?? 3.5; /* the ink line round the thing belongs to it: fingers in front cover that too */
      if (!ax)
        o.split = (x, y) => {
          const dx = x - hc[0],
            dy = y - hc[1],
            d = Math.hypot(dx, dy);
          return d < R + pad ? hc[2] + Math.sqrt(Math.max(0, R * R - d * d)) * 0.55 - 2 : 1e9;
        };
      else {
        const l = Math.hypot(ax[0], ax[1]) || 1,
          ux = ax[0] / l,
          uy = ax[1] / l;
        o.split = (x, y) => {
          const dx = x - hc[0],
            dy = y - hc[1],
            pd = Math.abs(-dx * uy + dy * ux),
            al = (dx * ux + dy * uy) / l;
          return pd < (gr.wide || R + pad)
            ? hc[2] + ax[2] * al + Math.sqrt(Math.max(0, R * R - pd * pd)) * 0.55 - 1
            : 1e9;
        };
      }
      o.obj = () => gr.draw(hc[0], hc[1], hc[2], ax ? Math.atan2(-ax[1], -ax[0]) : 0, ax ? Math.hypot(ax[0], ax[1]) : 1);
    }
  } else if (gr) {
    if (gr.front) o.front = 1;
    const hc = heldAt(F, Q, chir, gr.c || [86, 0, -20]);
    o.split = (x, y) => (gr.inside(x - hc[0], y - hc[1]) ? hc[2] + (gr.zf ?? 0) : 1e9);
    o.obj = () => gr.draw(hc[0], hc[1], hc[2]);
  }
  return drawHands([{ q, F, P: Q, chir, sk }], o);
}
/* where things land, measured from the wrist: the middle of what is held, and a fingertip. Aim the wrist at (target - offset) */
export function heldOffset(sp, ha, side, s = 1) {
  const a = aim(sp.pose || 'offer', side, ha, sp),
    c = sp.grip.kind === 'dish' ? sp.grip.c || [86, 0, -20] : gripObj(sp.grip).c;
  return heldAt(a.F, a.P, chirOf(sp, side), c).map(v => v * s);
}
export function tipOffset(spec, ha, side, f = 'index', s = 1) {
  const sp = typeof spec === 'string' || spec.mix || spec.base ? { pose: spec } : spec,
    a = aim(sp.pose, side, ha, sp),
    JR = new Array(25).fill(ID),
    JT = JP.slice();
  chain(f, a.q[f], JR, JT);
  const v = mv(orient(a.F, a.P, chirOf(sp, side)), add(JT[FING[f][3]], [4, 0, 0]));
  return [v[0] * s, v[1] * s];
}

/* the last two joints of every finger in hand space, for working out new grips */
export function fingerEnds(q) {
  const JR = new Array(25).fill(ID),
    JT = JP.slice(),
    o = {};
  for (const f in FING) {
    chain(f, q[f], JR, JT);
    o[f] = [JT[FING[f][2]], JT[FING[f][3]]];
  }
  return o;
}

/* ---------- two hands together ---------- */
const ry = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
/* palm on palm, tips up, wrists at 0,0 ; yaw = turn of the body in degrees */
export function joined(sk, sd = 1, yaw = 0, o = {}) {
  const a = yaw * D2R,
    t = o.tilt ?? 0.16,
    s = 0.94,
    d = o.gap ?? 17;
  drawHands(
    [
      { q: POSES.joined, F: ry([0.03, -1, t], a), P: ry([1, 0.03, 0], a), chir: 'R', sk, s, at: ry([-d, 0, 0], a) },
      { q: POSES.joined, F: ry([-0.03, -1, t], a), P: ry([-1, 0.03, 0], a), chir: 'L', sk, s, at: ry([d, 0, 0], a) }
    ],
    { sd, lw: o.lw }
  );
}
/* two hands as a bowl toward the viewer ; inside(c) draws what lies in it */
export function cupped(sk, sd = 1, yaw = 0, inside, o = {}) {
  const a = yaw * D2R,
    f = o.up ?? -0.06,
    s = o.s || 0.92,
    L = { q: POSES.cup, F: ry([-0.1, f, 1], a), P: ry([-0.3, -1, 0.12], a), chir: 'L', sk, s, at: ry([40, 0, -70], a) },
    R = { q: POSES.cup, F: ry([0.1, f, 1], a), P: ry([0.3, -1, 0.12], a), chir: 'R', sk, s, at: ry([-40, 0, -70], a) },
    c = ry([0, -6 + Math.max(0, f) * 40, 14], a);
  drawHands([R, L], {
    sd,
    lw: o.lw,
    ...(inside
      ? {
          split: (x, y) => (Math.abs(x - c[0]) < 80 && y < c[1] + 40 ? c[2] + lerp(2, 16, clamp((y - c[1] + 30) / 40)) : 1e9),
          obj: () => inside(c)
        }
      : {})
  });
}
export const cuppedWrists = (yaw, s = 1) =>
  [ry([-40, 0, -70], yaw * D2R), ry([40, 0, -70], yaw * D2R)].map(v => [v[0] * s, v[1] * s]);
