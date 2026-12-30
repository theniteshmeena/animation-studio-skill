/* Bodies: two-bone limbs that bend at a real elbow, sleeves with folds, a head whose face turns, loose cloth that follows,
   and a plain clay mannequin that shows how the parts go together. Build your own characters from the same parts. */
import {
  Path2D,
  g,
  PI,
  TAU,
  D2R,
  clamp,
  lerp,
  E,
  mix,
  tones,
  dark,
  P,
  smooth,
  poly,
  crv,
  tube,
  ell,
  join,
  line,
  fill,
  stroke,
  strokeEx,
  softLine,
  clip,
  blob,
  lg,
  rg,
  at,
  noise
} from './core.mjs';
import { hand } from './hand.mjs';

/* skin tones for hands and faces: b base, s shade, l light, ln ink, d deep shade, lip, bl blush */
export const SKINS = {
  clay: { b: '#f2dcc2', s: '#cf9f7c', l: '#fff8ea', ln: '#5a3626', d: '#a8745a', lip: '#c8705a', bl: '#f2a58a' },
  light: { b: '#f6cfae', s: '#dd9a78', l: '#fff0dc', ln: '#6a3224', d: '#b06a4e', lip: '#d8605a', bl: '#f59a88' },
  tan: { b: '#dda276', s: '#b06f4a', l: '#f8d2a8', ln: '#55281a', d: '#84482e', lip: '#b85048', bl: '#e08468' },
  brown: { b: '#a96f4a', s: '#7a452c', l: '#d8a478', ln: '#3a1a10', d: '#58301e', lip: '#94443c', bl: '#c06a50' },
  deep: { b: '#6f452f', s: '#4c2a1c', l: '#a87350', ln: '#241008', d: '#351a10', lip: '#7a3a34', bl: '#8f4a38' }
};
export const CLOTH = {
  coral: tones('#f0683a'),
  teal: tones('#1f97a0', '#0f5f70', '#84dfe0', '#06343c'),
  cream: tones('#fbefdc', '#d8b79c', '#ffffff', '#7d4f3e'),
  navy: tones('#2f4a9a', '#1c2c66', '#86a4ec', '#0e163a'),
  gold: tones('#ffc23c', '#d6891a', '#ffeca0', '#7a4508'),
  green: tones('#2f9f6a', '#176244', '#8fe2b4', '#07352a'),
  plum: tones('#7d3f9f', '#4a2170', '#c493e6', '#28103f')
};

/* ---------- two-bone limbs ----------
   Shoulder S, target T, bone lengths a and b, bend +1 or -1 -> { E: elbow, W: wrist that can really be reached } */
export function ik(S, T, a, b, bend = 1) {
  let dx = T[0] - S[0],
    dy = T[1] - S[1],
    d = Math.hypot(dx, dy);
  const most = a + b - 2,
    least = Math.abs(a - b) + 4;
  if (d > most) {
    dx *= most / d;
    dy *= most / d;
    d = most;
  }
  if (d < least) {
    const k = least / (d || 1);
    dx *= k;
    dy *= k;
    d = least;
  }
  const t = Math.atan2(dy, dx) - bend * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return { E: [S[0] + Math.cos(t) * a, S[1] + Math.sin(t) * a], W: [S[0] + dx, S[1] + dy] };
}
/* the same, but told where the elbow should go: 'd' down, 'u' up, 'o' away from the body, 'i' toward it, 'l', 'r' */
export function ikTo(S, T, a, b, pref = 'd', side = 1) {
  const p = ik(S, T, a, b, 1),
    q = ik(S, T, a, b, -1),
    f =
      typeof pref === 'function'
        ? pref
        : { d: v => v.E[1], u: v => -v.E[1], o: v => v.E[0] * side, i: v => -v.E[0] * side, l: v => -v.E[0], r: v => v.E[0] }[pref];
  return f(p) >= f(q) ? p : q;
}
const part = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const solve = (S, a, la, lb, side) => {
  if (a.E) return { E: a.E, W: a.W };
  if (a.mixp) {
    const [p, q, k] = a.mixp,
      x = ikTo(S, a.W, la, lb, p, side),
      y = ikTo(S, a.W, la, lb, q, side);
    return { E: part(x.E, y.E, k), W: x.W };
  } // the elbow passes softly from one side to the other
  return ikTo(S, a.W, la, lb, a.pref || 'd', side);
};
/* light from the upper left (sd 1) or upper right (sd -1) along a limb: a wide shade on one edge, a thin light on the other */
function limbShade(p, q, r, C, sd, far = 1) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1],
    l = Math.hypot(dx, dy) || 1;
  let nx = -dy / l,
    ny = dx / l;
  if (nx * sd + ny * 0.4 < 0) {
    nx = -nx;
    ny = -ny;
  }
  const off = (k, m) => line(p[0] + nx * r * k, p[1] + ny * r * k, q[0] + nx * r * m, q[1] + ny * r * m);
  softLine(off(0.8, 0.62), r * 1.1, C.s, 0.62 * far, 7);
  softLine(off(-0.4, -0.3), r * 0.6, C.l, 0.55 * far, 6);
}
/* a turned ball joint */
export function ball(x, y, r, C) {
  const p = ell(x, y, r);
  stroke(p, C.ln || C.d, 5);
  fill(p, rg(x - r * 0.3, y - r * 0.4, r * 0.1, r * 1.25, C.l, C.b, C.s));
}

/* ---------- one arm ----------
   S shoulder, side -1 viewer's left / +1 viewer's right, sk skin, C sleeve tones or null.
   a: { W: wrist target, pose: gesture or {pose, grip, pitch}, ha: finger angle (default: straight on from the forearm), pref: elbow, handBehind, hs }
   o: { la, lb bone lengths, w width, sd light side, cut sleeve length 0..1 of the whole arm, sw/ew/cw sleeve width at shoulder/elbow/cuff,
        joint tones of the ball joints, fore: only the forearm (to lay it over the chest again) } */
export function arm(S, a, side, sk, C, o = {}) {
  const la = a.la || o.la || 150,
    lb = a.lb || o.lb || 138,
    w = o.w || 1,
    sd = o.sd || 1,
    cut = o.cut ?? 0.93,
    J = solve(S, a, la, lb, side),
    El = J.E,
    W = J.W;
  const an = Math.atan2(W[1] - El[1], W[0] - El[0]),
    ha = a.ha ?? an,
    hs = (a.hs || o.hs || 1) * w * 0.76,
    turned = o.joint;
  const drawHand = () => {
    if (a.pose !== null)
      at(W[0], W[1], 0, hs, () => {
        const p = a.pose || 'relax',
          spec = typeof p === 'object' && (p.pose || p.grip || p.F) ? p : { pose: p };
        hand(sk, Object.assign({ lw: 2.7 / hs }, spec), ha, side, sd);
      });
  };
  if (a.frontOnly) {
    drawHand();
    return { E: El, W, an };
  }
  if (a.handBehind) drawHand();
  /* the bare arm */
  const up = turned
    ? tube(
        [
          [...part(S, El, 0.1), 25 * w],
          [...part(S, El, 0.45), 34 * w],
          [...part(S, El, 0.9), 22 * w]
        ],
        6
      )
    : tube(
        [
          [...S, 40 * w],
          [...part(S, El, 0.4), 37 * w],
          [...El, 29 * w]
        ],
        6
      );
  const lo = turned
    ? tube(
        [
          [...part(El, W, 0.1), 21 * w],
          [...part(El, W, 0.38), 29 * w],
          [...part(El, W, 0.97), 18 * w]
        ],
        6
      )
    : tube(
        [
          [...El, 29 * w],
          [...part(El, W, 0.3), 30 * w],
          [...part(El, W, 0.7), 24 * w],
          [...W, 19.5 * w]
        ],
        6
      );
  const bare = (p, from, to, r) => {
    stroke(p, sk.ln, 5.6);
    fill(p, sk.b);
    clip(p, () => limbShade(from, to, r, sk, sd));
  };
  if (turned) {
    if (!o.fore) bare(up, S, El, 32 * w);
    bare(lo, El, W, 26 * w);
    if (!o.fore) ball(S[0], S[1], 33 * w, turned);
    ball(El[0], El[1], 23 * w, turned);
  } else {
    const all = o.fore ? lo : join(up, lo);
    stroke(all, sk.ln, 5.6);
    fill(all, sk.b);
    clip(all, () => {
      if (!o.fore) limbShade(S, El, 36 * w, sk, sd);
      limbShade(El, W, 26 * w, sk, sd);
    });
  }
  if (!a.handBehind && !a.handLast) drawHand();
  if (C) sleeve(S, El, W, la, lb, cut, w, sd, C, o);
  if (a.handLast && !a.handBehind) drawHand();
  if (turned) ball(W[0], W[1], 17.5 * w, turned);
  return { E: El, W, an };
}
function sleeve(S, El, W, la, lb, cut, w, sd, C, o) {
  const an = Math.atan2(W[1] - El[1], W[0] - El[0]),
    c = cut * (la + lb),
    wS = (o.sw || 47) * w,
    wE = (o.ew || 38) * w,
    wC = (o.cw || 32) * w;
  let up,
    lo = null,
    ce,
    cd;
  if (c <= la) {
    const k = c / la;
    ce = part(S, El, k);
    cd = Math.atan2(El[1] - S[1], El[0] - S[0]);
    up = tube(
      [
        [...S, wS],
        [...part(S, El, k * 0.5), wS * 0.97],
        [...ce, (o.cw || 40) * w]
      ],
      6,
      true,
      false
    );
  } else {
    const k = (c - la) / lb;
    ce = part(El, W, k);
    cd = an;
    up = tube(
      [
        [...S, wS],
        [...part(S, El, 0.5), wS * 0.95],
        [...El, wE]
      ],
      6
    );
    lo = tube(
      [
        [...El, wE],
        [...part(El, W, k * 0.45), wE * 0.98],
        [...ce, wC]
      ],
      6,
      true,
      false
    );
  }
  const all = lo ? (o.fore ? lo : join(up, lo)) : up;
  stroke(all, C.d, 6);
  fill(all, C.b);
  clip(all, () => {
    for (const [p, q, r] of lo
      ? o.fore
        ? [[El, ce, wE]]
        : [
            [S, El, wS],
            [El, ce, wE]
          ]
      : [[S, ce, wS]])
      limbShade(p, q, r, C, sd, 1.2);
    if (!lo) return;
    /* creases run out from the inner elbow, and only when it is bent */
    const a1 = Math.atan2(S[1] - El[1], S[0] - El[0]),
      a2 = Math.atan2(ce[1] - El[1], ce[0] - El[0]);
    let d = a2 - a1;
    while (d > PI) d -= TAU;
    while (d < -PI) d += TAU;
    const m = a1 + d / 2,
      bent = 1 - Math.abs(d) / PI,
      ip = [El[0] + Math.cos(m) * wE * 0.86, El[1] + Math.sin(m) * wE * 0.86],
      ox = -Math.cos(m),
      oy = -Math.sin(m),
      tx = -oy,
      ty = ox;
    for (const [k, l] of [
      [-17, 0.62],
      [-3, 1],
      [12, 0.78]
    ]) {
      const s = [ip[0] + tx * k * 1.25, ip[1] + ty * k * 1.25],
        e = [s[0] + ox * wE * 1.25 * l + tx * k * 0.5, s[1] + oy * wE * 1.25 * l + ty * k * 0.5],
        md = [lerp(s[0], e[0], 0.5) + tx * (k * 0.35 - 3), lerp(s[1], e[1], 0.5) + ty * (k * 0.35 - 3)],
        p = smooth([s, md, e], false);
      softLine(p, 10 * w, C.s, 0.75 * bent, 4);
      stroke(p, C.d, 1.8, 0.7 * bent);
    }
  });
  at(ce[0], ce[1], cd, 1, () => {
    const r = (c <= la ? o.cw || 40 : o.cw || 32) * w,
      p = P(`M-9 ${-r - 1}Q-3 0 -9 ${r + 1}L2 ${r}Q8 0 2 ${-r}Z`);
    stroke(p, C.d, 4.6);
    fill(p, o.cuff || C.b);
    stroke(P(`M-6 ${-r}Q0 0 -6 ${r}`), C.s, 1.6, 0.8);
  });
}

/* ---------- cloth ----------
   A panel with folds. span [x0, x1] and y place the light that runs across it. folds: [{p: points of the fold line, w width, a strength, line:false for a soft one}], pat() draws a pattern inside */
export function cloth(p, C, o = {}) {
  const sd = o.sd || 1,
    [x0, x1] = o.span || [-150, 150];
  stroke(p, C.d, (o.lw || 3) * 2);
  fill(
    p,
    o.fill ||
      lg(sd > 0 ? x0 : x1, o.y ?? 0, sd > 0 ? x1 : x0, (o.y ?? 0) + (o.dy ?? 60), [0, C.l], [0.3, C.b], [0.66, C.b], [1, C.s])
  );
  clip(p, () => {
    if (o.pat) o.pat();
    for (const f of o.folds || []) {
      const w = f.w || 16,
        a = f.a ?? 0.55;
      softLine(
        smooth(
          f.p.map(v => [v[0] + sd * w * 0.3, v[1]]),
          false
        ),
        w,
        C.s,
        a,
        6
      );
      softLine(
        smooth(
          f.p.map(v => [v[0] - sd * w * 0.42, v[1]]),
          false
        ),
        w * 0.5,
        C.l,
        a * 0.55,
        4
      );
      if (f.line !== 0 && f.line !== false) stroke(smooth(f.p, false), C.d, 1.6, 0.5);
    }
    if (o.inner) o.inner();
  });
}
/* Follow-through without a simulation: every link goes where the body was a moment ago, plus wind and its own weight.
   anchor(t) -> [x, y]. The answer depends on t alone, so frames can be drawn in any order. */
export function trail(t, anchor, o = {}) {
  const n = o.n || 9,
    seg = o.seg || 22,
    lag = o.lag || 0.05,
    [wx, wy] = o.wind || [-0.5, 0.6],
    sway = o.sway ?? 1,
    p = [anchor(t)];
  for (let i = 1; i <= n; i++) {
    const a = anchor(t - i * lag),
      b = p[i - 1],
      x = a[0] + wx * seg * i + Math.sin(t * 4.6 - i * 0.62 + (o.seed || 0)) * i * 1.5 * sway,
      y = a[1] + wy * seg * i + Math.cos(t * 3.9 - i * 0.55 + (o.seed || 0)) * i * 2.3 * sway,
      l = Math.hypot(x - b[0], y - b[1]) || 1;
    p.push([b[0] + ((x - b[0]) / l) * seg, b[1] + ((y - b[1]) / l) * seg]);
  }
  return p;
}
/* a band of cloth along such points */
export function strip(pts, w0, w1, C, o = {}) {
  const s = crv(pts, 5),
    L = [],
    R = [];
  s.forEach((p, i) => {
    const a = s[Math.max(0, i - 1)],
      b = s[Math.min(s.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l,
      w = lerp(w0, w1, i / (s.length - 1)) * (1 + 0.1 * Math.sin(i * 0.55 + (o.ph || 0)));
    L.push([p[0] + nx * w, p[1] + ny * w]);
    R.push([p[0] - nx * w, p[1] - ny * w]);
  });
  const p = poly([...L, ...R.slice().reverse()]);
  stroke(p, C.d, 5.4);
  fill(p, C.b);
  clip(p, () => {
    softLine(smooth(R, false), w0 * 1.1, C.s, 0.8, 6);
    softLine(
      smooth(
        L.map((q, i) => part(q, R[i], 0.28)),
        false
      ),
      w0 * 0.5,
      C.l,
      0.8,
      5
    );
    for (const k of [0.45, 0.7])
      stroke(
        smooth(
          L.map((q, i) => part(q, R[i], k)),
          false
        ),
        C.d,
        1.4,
        0.32
      );
    if (o.stripe)
      for (const i of [s.length - 5, s.length - 9]) if (i > 0) stroke(line(...L[i], ...R[i]), o.stripe, 7, 0.95, 'butt');
  });
  if (o.fringe !== false) {
    const e = s.length - 1,
      a = L[e],
      b = R[e],
      q = s[e - 2],
      l = Math.hypot(s[e][0] - q[0], s[e][1] - q[1]) || 1,
      dx = ((s[e][0] - q[0]) / l) * 15,
      dy = ((s[e][1] - q[1]) / l) * 15;
    for (let i = 0; i <= 5; i++) {
      const f = part(a, b, i / 5);
      stroke(line(f[0], f[1], f[0] + dx, f[1] + dy), C.d, 4.6);
      stroke(line(f[0], f[1], f[0] + dx, f[1] + dy), i % 2 ? C.b : C.l, 2.6);
    }
  }
}

/* ---------- a head whose face really turns ----------
   The features sit on a ball and are turned with it: yaw (+ to the viewer's right), pitch (+ up), roll, in degrees.
   ex: { open 0..1, look:[x,y], smile -1..1, o mouth open 0..1, brow -1..1, blush 0..1 } */
export function head(o = {}) {
  const sk = o.sk || SKINS.clay,
    x = o.ex || {},
    yw = (o.yaw || 0) * D2R,
    pt = (o.pitch || 0) * D2R,
    sd = o.sd || 1,
    R = 92,
    sy = Math.sin(yw),
    cy = Math.cos(yw),
    sp = Math.sin(pt),
    cp = Math.cos(pt);
  /* a point on the head: az to the side, el up, in degrees -> [x, y, depth] */
  const on = (az, el, r = 1) => {
    const a = az * D2R,
      e = el * D2R,
      X = Math.sin(a) * Math.cos(e),
      Y = Math.sin(e),
      Z = Math.cos(a) * Math.cos(e),
      Y2 = Y * cp + Z * sp,
      Z2 = -Y * sp + Z * cp;
    return [(X * cy + Z2 * sy) * R * 0.93 * r, -Y2 * R * 1.1 * r, (-X * sy + Z2 * cy) * r];
  };
  at(o.x || 0, o.y || 0, (o.roll || 0) * D2R, o.s || 1, () => {
    const nose = on(0, -4, 1.13),
      nb = on(0, 9, 0.98),
      nu = on(0, -13, 0.98),
      side = Math.abs(sy);
    const shape = smooth(
      [
        [0, -108],
        [58, -92],
        [88, -44],
        [87, 8],
        [68, 62],
        [34, 100],
        [0, 110],
        [-34, 100],
        [-68, 62],
        [-87, 8],
        [-88, -44],
        [-58, -92]
      ].map(([a, b]) => [a + sy * (b > 20 ? 8 : -3), b - sp * 6]),
      true,
      0.95
    );
    const bump =
        side > 0.5
          ? smooth(
              [nb, nose, nu, on(0, 0, 0.8)].map(p => [p[0], p[1]]),
              true,
              0.7
            )
          : null,
      all = bump ? join(shape, bump) : shape;
    stroke(all, sk.ln, 5.6);
    fill(shape, sk.b);
    if (bump) fill(bump, sk.b);
    clip(shape, () => {
      softLine(
        smooth(
          [
            [sd * 78, -84],
            [sd * 96, -20],
            [sd * 88, 40],
            [sd * 50, 96],
            [sd * -6, 114]
          ],
          false
        ),
        52,
        sk.s,
        0.72,
        9
      );
      blob(-sd * 40, -58, 52, 40, sk.l, 0.95, -0.5 * sd);
      softLine(
        smooth(
          [
            [-sd * 84, -30],
            [-sd * 80, 24],
            [-sd * 58, 66]
          ],
          false
        ),
        9,
        sk.l,
        0.55,
        4
      );
      if (x.blush !== 0)
        for (const k of [-1, 1]) {
          const p = on(k * 40, -20);
          if (p[2] > 0.15) blob(p[0], p[1], 19 * clamp(p[2] * 1.3), 13, sk.bl, 0.6 * (x.blush ?? 1));
        }
    });
    if (side <= 0.5) {
      const a = on(sd * 5, -9),
        t = on(0, -4, 1.06);
      stroke(P(`M${a[0]} ${a[1]}Q${t[0] + sd * 7} ${t[1] + 11} ${t[0] - sd * 5} ${t[1] + 10}`), sk.ln, 3, 0.75);
    }
    const op = clamp(x.open ?? 1),
      look = x.look || [0, 0];
    for (const k of [-1, 1]) {
      const p = on(k * 23, 9),
        q = on(k * 23, 26 + (x.brow || 0) * 5);
      if (p[2] < 0.1) continue;
      const f = clamp(p[2] * 1.25, 0.28, 1),
        rx = 9.2 * f,
        ry = 14.5 * op;
      if (op < 0.16 || x.happy > 0.5)
        stroke(
          P(
            `M${p[0] - rx * 1.5} ${p[1] + (x.happy > 0.5 ? 5 : 0)}Q${p[0]} ${p[1] + (x.happy > 0.5 ? -11 : 9)} ${p[0] + rx * 1.5} ${p[1] + (x.happy > 0.5 ? 5 : 0)}`
          ),
          '#33170f',
          5
        );
      else {
        const cx = p[0] + look[0] * 5,
          c2 = p[1] + look[1] * 5;
        fill(ell(cx, c2, rx, ry), '#33170f');
        fill(ell(cx - 2.6 * f, c2 - ry * 0.36, 3.5 * f, 3.9 * Math.min(1, op * 1.3)), '#ffffff');
        fill(ell(cx + 3 * f, c2 + ry * 0.42, 1.8 * f, 1.8), '#ffffff', 0.75);
      }
      stroke(
        P(
          `M${q[0] - 13 * f} ${q[1] + 3 - k * (x.worry || 0) * 6}Q${q[0]} ${q[1] - 6} ${q[0] + 13 * f} ${q[1] + 3 + k * (x.worry || 0) * 6}`
        ),
        sk.ln,
        5,
        0.8
      );
    }
    /* mouth: a line that smiles, or an open shape */
    const m = on(0, -31),
      sm = x.smile ?? 0.6,
      mo = x.o || 0;
    if (m[2] > 0.02) {
      const f = clamp(m[2] * 1.2, 0.34, 1),
        w = lerp(17, 25, clamp(sm)) * f,
        sh = sy * 4;
      if (mo > 0.06) {
        const p = P(
          `M${m[0] - w} ${m[1] - 5 * sm}Q${m[0] + sh} ${m[1] + 3 * sm} ${m[0] + w} ${m[1] - 5 * sm}Q${m[0] + w * 0.8} ${m[1] + 8 + 26 * mo} ${m[0]} ${m[1] + 8 + 28 * mo}Q${m[0] - w * 0.8} ${m[1] + 8 + 26 * mo} ${m[0] - w} ${m[1] - 5 * sm}Z`
        );
        fill(p, '#7a2018');
        clip(p, () => {
          fill(ell(m[0], m[1] + 14 + 26 * mo, w * 0.62, 11), '#f07a68');
          fill(ell(m[0], m[1] - 6, w, 9), '#fffaf0');
        });
        stroke(p, sk.ln, 3.4);
      } else stroke(P(`M${m[0] - w} ${m[1] - 7 * sm}Q${m[0] + sh} ${m[1] + 11 * sm} ${m[0] + w} ${m[1] - 7 * sm}`), sk.ln, 4.6);
    }
    if (o.over) o.over(on);
  });
}

/* ---------- the mannequin, from the front ----------
   Origin = base of the neck, feet at y 905. o: { x, y, s size, t, by turn of the body in degrees, rot lean,
   L and R arm specs (viewer's left and right), head {yaw, pitch, roll, ex}, scarf tones or null, wind, top cloth tones or null,
   part:'arms' draws only the arms again (to lay a hand over a prop), between() is drawn after the body and before arms marked over:true } */
export function mannequin(o = {}) {
  const t = o.t || 0,
    sk = o.sk || SKINS.clay,
    J = o.joint || CLOTH.teal,
    sd = o.sd || 1,
    by = (o.by || 0) * D2R,
    c = Math.cos(by),
    s = Math.sin(by),
    br = Math.sin(t * 1.7) * 1.6,
    X = (x, z = 0) => x * lerp(1, c, 0.8) + z * s,
    z = o.s || 1,
    top = o.top;
  const SL = [X(-104, -6), 62 - br],
    SR = [X(104, -6), 62 - br],
    ao = { sd, joint: top ? null : J, cut: o.cut ?? 0.42, sw: 44, ew: 38, cw: 41 };
  const aL = o.L || { W: [-X(142), 334], pose: 'rest', ha: 1.6, pref: 'o', behind: 1 },
    aR = o.R || { W: [X(142), 334], pose: 'rest', ha: 1.54, pref: 'o', behind: 1 },
    limb = (S, a, k) => a.skip || arm(S, a, k, sk, top || null, ao);
  g.save();
  g.translate(o.x || 0, o.y || 0);
  g.rotate((o.rot || 0) * D2R);
  g.scale(z * (o.flip ? -1 : 1), z);
  if (o.part === 'arms') {
    limb(SL, aL, -1);
    limb(SR, aR, 1);
    g.restore();
    return;
  }
  if (o.scarf !== null) scarfTail(o, t, X, br);
  if (aL.behind) limb(SL, aL, -1);
  if (aR.behind) limb(SR, aR, 1);
  const pel = smooth(
    [
      [X(-66), 318],
      [X(0, 22), 306],
      [X(66), 318],
      [X(92), 372],
      [X(88), 430],
      [X(44), 462],
      [X(0, 10), 470],
      [X(-44), 462],
      [X(-88), 430],
      [X(-92), 372]
    ],
    true,
    0.9
  );
  if (o.bottom) cloth(pel, o.bottom, { sd, span: [-96, 96], y: 350 });
  if (o.legs !== false)
    for (const k of [-1, 1]) {
      const st = (o.legs?.st || [
          [-52, 0],
          [52, 0]
        ])[k < 0 ? 0 : 1],
        hip = [X(k * 46), 432],
        foot = [X(k * 46) + st[0] - k * 46 + k * 6, 868 + st[1]],
        l = Math.max(436, Math.hypot(foot[0] - hip[0], foot[1] - hip[1])) / 2,
        n = ikTo(hip, foot, l + 1.6, l + 0.6, k < 0 ? 'l' : 'r', k);
      leg(hip, n.E, foot, 0, k, sk, J, sd, o.bottom, 1);
    }
  const body = (p, x0, x1, y) => {
    stroke(p, sk.ln, 6);
    fill(p, lg(sd > 0 ? x0 : x1, y, sd > 0 ? x1 : x0, y + 60, [0, sk.l], [0.34, sk.b], [0.7, sk.b], [1, sk.s]));
  };
  if (!o.bottom) {
    body(pel, -96, 96, 350);
    clip(pel, () => {
      softLine(
        smooth(
          [
            [X(-90), 440],
            [X(0, 10), 474],
            [X(90), 440]
          ],
          false
        ),
        30,
        sk.s,
        0.7,
        6
      );
      blob(X(-sd * 34, 20), 350, 40, 24, sk.l, 0.6);
    });
  }
  ball(X(0, 8), 284, 47, J);
  neck(sk, o.head?.x || s * 12, -118, sd);
  const ch = smooth(
    [
      [X(-34), -14],
      [X(-84), 6 - br],
      [X(-112), 44 - br],
      [X(-110), 104],
      [X(-88), 180],
      [X(-66), 236],
      [X(0, 24), 252],
      [X(66), 236],
      [X(88), 180],
      [X(110), 104],
      [X(112), 44 - br],
      [X(84), 6 - br],
      [X(34), -14],
      [X(0, 20), -4]
    ],
    true,
    0.9
  );
  if (top) {
    cloth(
      smooth(
        [
          [X(-34), -16],
          [X(-84), 4 - br],
          [X(-114), 44 - br],
          [X(-110), 110],
          [X(-94), 210],
          [X(-100), 340],
          [X(-104), 392],
          [X(0, 30), 402],
          [X(104), 392],
          [X(100), 340],
          [X(94), 210],
          [X(110), 110],
          [X(114), 44 - br],
          [X(84), 4 - br],
          [X(34), -16],
          [X(0, 24), 10]
        ],
        true,
        0.85
      ),
      top,
      {
        sd,
        span: [-120, 120],
        y: 90,
        folds: [
          {
            p: [
              [X(80), 90],
              [X(58, 20), 180],
              [X(66, 20), 380]
            ],
            w: 20,
            a: 0.45
          },
          {
            p: [
              [X(-80), 90],
              [X(-58, 20), 180],
              [X(-66, 20), 380]
            ],
            w: 20,
            a: 0.4
          },
          {
            p: [
              [X(8, 30), 220],
              [X(14, 30), 300],
              [X(4, 30), 390]
            ],
            w: 16,
            a: 0.35
          }
        ],
        pat: o.pat
      }
    );
  } else {
    body(ch, -116, 116, 70);
    clip(ch, () => {
      softLine(
        smooth(
          [
            [X(-64), 236],
            [X(0, 24), 250],
            [X(64), 236]
          ],
          false
        ),
        34,
        sk.s,
        0.75,
        7
      );
      softLine(line(X(0, 30), 60, X(0, 30), 214), 14, sk.s, 0.34, 5);
      blob(X(-sd * 46, 24), 76, 48, 36, sk.l, 0.75);
    });
  }
  if (!aL.behind && !aL.over) limb(SL, aL, -1);
  if (!aR.behind && !aR.over) limb(SR, aR, 1);
  head(Object.assign({ x: s * 12, y: -128 - br * 0.6, sk, sd }, o.head));
  if (o.scarf !== null) scarfWrap(o, X, br);
  if (o.between) o.between(X);
  if (aL.over) limb(SL, aL, -1);
  if (aR.over) limb(SR, aR, 1);
  g.restore();
}
export function neck(sk, hx, hy, sd = 1, w = 29) {
  const p = tube(
    [
      [hx * 0.8, hy + 60, w],
      [hx * 0.3, -28, w * 0.95],
      [0, 14, w * 1.15]
    ],
    5
  );
  stroke(p, sk.ln, 5.4);
  fill(p, sk.b);
  clip(p, () => {
    softLine(line(sd * w, -80, sd * w, 20), 26, sk.s, 0.7, 6);
    blob(hx * 0.6, hy + 76, 52, 26, sk.d, 0.62);
  });
}
/* thigh, knee, shin and shoe. a = foot pitch in degrees (+ toes down), dir = the way the toes point, front = seen from the front */
export function leg(hip, knee, foot, a, dir, sk, J, sd, C, front, dim = 0) {
  const S = dim ? { ...sk, b: mix(sk.b, sk.s, dim), l: mix(sk.l, sk.b, dim), s: mix(sk.s, sk.d, dim) } : sk,
    Jn = dim ? { ...J, b: mix(J.b, J.s, dim), l: J.b, s: mix(J.s, J.d, dim) } : J;
  const th = tube(
      [
        [...part(hip, knee, 0.06), 37],
        [...part(hip, knee, 0.42), 42],
        [...part(hip, knee, 0.92), 25]
      ],
      6
    ),
    sh = tube(
      [
        [...part(knee, foot, 0.08), 24],
        [...part(knee, foot, 0.36), 32],
        [...part(knee, foot, 0.94), 17]
      ],
      6
    );
  shoe(foot[0], foot[1], a, dir, Jn, front);
  for (const [p, x, y, r] of [
    [sh, knee, foot, 28],
    [th, hip, knee, 40]
  ]) {
    stroke(p, S.ln, 5.6);
    fill(p, S.b);
    clip(p, () => limbShade(x, y, r, S, sd));
  }
  ball(foot[0], foot[1] - 4, 17, Jn);
  ball(knee[0], knee[1], 25, Jn);
  if (C) {
    const p = tube(
      [
        [hip[0], hip[1] - 26, 52],
        [...part(hip, knee, 0.5), 48],
        [...part(knee, foot, 0.02), 40],
        [...part(knee, foot, 0.8), 33]
      ],
      6,
      true,
      false
    );
    cloth(p, C, {
      sd,
      span: [Math.min(hip[0], knee[0], foot[0]) - 46, Math.max(hip[0], knee[0], foot[0]) + 46],
      y: knee[1] - 30,
      folds: [{ p: [part(hip, knee, 0.5), knee, part(knee, foot, 0.7)], w: 14, a: 0.4 }]
    });
  }
}
export function shoe(x, y, a, dir, C, front) {
  at(x, y, dir * a * D2R, [dir, 1], () => {
    const p = front
      ? P('M-22 -8C-28 12 -30 34 -14 37L34 37C52 36 50 18 38 8C30 0 22 -4 20 -8Z')
      : P('M-24 -10C-30 4 -36 18 -36 28C-36 36 -30 38 -20 38L74 38C92 38 92 24 78 18C58 10 38 4 24 -10Z');
    stroke(p, C.d, 5.4);
    fill(p, lg(0, -10, 0, 38, C.l, C.b, C.s));
    fill(front ? P('M-24 30H46V37H-20Z') : P('M-36 30H86V38H-30Z'), C.d, 0.55);
    blob(front ? 14 : 46, 14, 16, 7, '#ffffff', 0.35);
  });
}
const scarfAnchor = (o, X, br) => [X(o.scarfSide ?? 44, 10), -22 - br];
function scarfTail(o, t, X, br) {
  const C = o.scarf || CLOTH.coral,
    z = o.s || 1,
    [ax, ay] = scarfAnchor(o, X, br),
    pos = o.pos || (() => [0, 0]),
    p0 = pos(t);
  for (const [k, n, sd] of [
    [-16, 8, 2],
    [0, 10, 0]
  ]) {
    const q = trail(
      t,
      u => {
        const p = pos(u);
        return [ax + k + ((p[0] - p0[0]) / z) * (o.flip ? -1 : 1), ay + (p[1] - p0[1]) / z];
      },
      { n, seg: 23, wind: o.wind || [0.42, 0.74], seed: sd, sway: o.sway }
    );
    strip(q, 21, 26, sd ? { ...C, b: mix(C.b, C.s, 0.4), l: C.b } : C, { ph: t * 3, stripe: C.l });
  }
}
export function scarfWrap(o, X, br) {
  const C = o.scarf || CLOTH.coral,
    p = smooth(
      [
        [X(-52), -40 - br],
        [X(0, 22), -22 - br],
        [X(52), -40 - br],
        [X(66), -14 - br],
        [X(42, 10), 14 - br],
        [X(0, 24), 24 - br],
        [X(-42, 10), 14 - br],
        [X(-66), -14 - br]
      ],
      true,
      0.9
    );
  stroke(p, C.d, 5.6);
  fill(p, lg(0, -44, 0, 26, C.l, C.b, C.s));
  clip(p, () => {
    for (const k of [0, 14, 28]) {
      const q = smooth(
        [
          [X(-66), -26 + k - br],
          [X(0, 24), -4 + k - br],
          [X(66), -26 + k - br]
        ],
        false
      );
      softLine(q, 11, C.s, 0.7, 4);
      stroke(q, C.d, 1.6, 0.5);
    }
  });
}
