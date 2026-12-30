/* Walking: feet that stay where they are planted, a body that rises and falls, arms that swing against the legs,
   and a clay mannequin in side view. Everything comes from one number, the phase ph (1 = two steps). */
import {
  g,
  PI,
  TAU,
  D2R,
  clamp,
  lerp,
  E,
  mix,
  smooth,
  tube,
  ell,
  stroke,
  fill,
  softLine,
  line,
  clip,
  blob,
  lg,
  noise
} from './core.mjs';
import { ikTo, arm, leg, head, cloth, ball, scarfWrap, trail, strip, SKINS, CLOTH } from './body.mjs';

const frac = x => x - Math.floor(x);
/* One leg over the cycle; ph 0 = the heel touches down. S = stride (length of two steps), FOOT = heel to ball of the foot.
   -> x of the ankle from the hip (forward +), h how high, a foot pitch in degrees (+ toes down), sw 1 while it swings.
   For 60% of the time the foot stands and x runs back at walking speed, so on screen it does not slide. */
export function gait(ph, S, lively = 1, FOOT = 92) {
  const p = frac(ph),
    st = 0.6;
  if (p < st) {
    const k = p / st;
    let x = lerp(0.3, -0.3, k) * S,
      a = 0,
      h = 0;
    if (k < 0.14)
      a = lerp(-20, 0, E.ios(k / 0.14)) * lively; // heel first
    else if (k > 0.6) {
      a = 48 * E.ii((k - 0.6) / 0.4) * lively;
      h = Math.sin(a * D2R) * FOOT * 0.72;
      x += FOOT * 0.72 * (1 - Math.cos(a * D2R));
    } // rolls over the toes
    return { x, h, a, sw: 0 };
  }
  const q = (p - st) / (1 - st),
    a0 = 48 * lively,
    x0 = -0.3 * S + FOOT * 0.72 * (1 - Math.cos(a0 * D2R)),
    h0 = Math.sin(a0 * D2R) * FOOT * 0.72;
  return {
    x: lerp(x0, 0.3 * S, E.sin(q)),
    h: lerp(h0, 0, E.o(q)) + Math.sin(PI * Math.pow(q, 0.8)) * 26 * lively,
    a: q < 0.55 ? lerp(a0, -4 * lively, E.ios(q / 0.55)) : lerp(-4 * lively, -20 * lively, E.ios((q - 0.55) / 0.45)),
    sw: 1
  };
}
/* how far the hips sink below standing height: lowest when both feet are down, highest over the standing leg */
export const sink = (ph, lively = 1) => lively * (14 - 12 * Math.cos(TAU * 2 * (ph - 0.3)));
/* the arm opposite the leg with phase ph; the forearm follows a little later */
export function swing(S, ph, dir, o = {}) {
  const la = o.la || 150,
    lb = o.lb || 138,
    s = Math.sin(TAU * ph),
    late = Math.sin(TAU * ph - 0.55),
    up = 90 - dir * (s * (o.amp ?? 21) + (o.base ?? 2)),
    fo = up - dir * (9 + 12 * Math.max(0, late) + (o.flex || 0));
  const El = [S[0] + Math.cos(up * D2R) * la, S[1] + Math.sin(up * D2R) * la],
    W = [El[0] + Math.cos(fo * D2R) * lb, El[1] + Math.sin(fo * D2R) * lb];
  return { E: El, W, ha: (fo + dir * (8 - 10 * Math.sin(TAU * ph - 1.1))) * D2R };
}
/* A walk that starts and stops softly. v(t) = speed 0..1, cyc = seconds for two steps, S = stride, s = size of the figure.
   -> at(t) = { ph, x: distance walked on screen, L: liveliness, S: stride right now } */
export function walkPlan({ t0 = 0, t1, cyc = 1.12, S = 330, s = 1, v = () => 1, ph0 = 0 }) {
  const n = Math.ceil((t1 - t0) * 240) + 2,
    ph = [ph0],
    x = [0];
  for (let i = 1; i < n; i++) {
    const q = clamp(v(t0 + i / 240));
    ph.push(ph[i - 1] + (q > 0 ? Math.pow(q, 0.55) / cyc / 240 : 0));
    x.push(x[i - 1] + (ph[i] - ph[i - 1]) * S * Math.pow(q, 0.45) * s);
  }
  return t => {
    const i = clamp((t - t0) * 240, 0, n - 1),
      a = Math.floor(i),
      b = Math.min(n - 1, a + 1),
      q = Math.pow(clamp(v(clamp(t, t0, t1))), 0.45);
    return { ph: lerp(ph[a], ph[b], i - a), x: lerp(x[a], x[b], i - a), L: q, S: S * q };
  };
}

/* ---------- the mannequin in side view ----------
   Origin = base of the neck over the hips, feet at y 905, facing right (flip:1 = left).
   o: { x, y, s, t, ph, S, L (from walkPlan), head, near / far arm specs instead of the swing, scarf, pos(t) for loose cloth, top, bottom, over() } */
export function walker(o = {}) {
  const t = o.t || 0,
    sk = o.sk || SKINS.clay,
    J = o.joint || CLOTH.teal,
    sd = o.sd || 1,
    z = o.s || 1,
    L = o.L ?? 1,
    S = o.S ?? 330,
    ph = o.ph || 0,
    dy = L > 0.02 ? sink(ph, L) : 0,
    br = Math.sin(t * 1.7) * 1.4 * (1 - L),
    lean = (o.lean ?? 4) * L,
    ground = 868;
  g.save();
  g.translate(o.x || 0, o.y || 0);
  g.scale(z * (o.flip ? -1 : 1), z);
  const mk = (p, near) => {
      const q = gait(p, S, L),
        hip = [near ? -2 : 4, 432 + dy],
        foot = [hip[0] + q.x + (near ? -9 : 9) * (1 - L), ground - q.h],
        n = ikTo(hip, foot, 220, 217, 'r', 1);
      return { hip, K: n.E, A: n.W, a: q.a };
    },
    N = mk(ph, 1),
    F = mk(ph + 0.5, 0);
  /* the body leans round the hips; everything above moves with it */
  const upper = fn => {
      g.save();
      g.translate(0, 400 + dy);
      g.rotate(lean * D2R + Math.sin(TAU * 2 * ph) * 0.012 * L);
      g.translate(0, -400);
      fn();
      g.restore();
    },
    SF = [8, 62 - br],
    SN = [-4, 62 - br],
    ao = { sd, joint: o.top ? null : J, cut: o.cut ?? 0.42, sw: 44, ew: 38, cw: 41 };
  const farT = { ...sk, b: mix(sk.b, sk.s, 0.42), l: mix(sk.l, sk.b, 0.5), s: mix(sk.s, sk.d, 0.3) },
    farJ = { ...J, b: mix(J.b, J.s, 0.5), l: J.b };
  const wN = swing(SN, ph + 0.5, 1, o),
    wF = swing(SF, ph, 1, o),
    idle = k => ({ E: [k * 6 + 2, 210], W: [k * 6 + 14, 346 + br], ha: 1.5 }),
    still = (a, b, k) => ({
      E: a.E.map((v, i) => lerp(b.E[i], v, L)),
      W: a.W.map((v, i) => lerp(b.W[i], v, L)),
      ha: lerp(b.ha, a.ha, L),
      pose: { base: 'relax', k: 'abs', P: [0, 0.12, k], pitch: 0 }
    });
  upper(() => {
    arm(SF, o.far || still(wF, idle(1), 1), 1, farT, o.top ? { ...o.top, b: mix(o.top.b, o.top.s, 0.5) } : null, {
      ...ao,
      joint: o.top ? null : farJ
    });
  });
  leg(
    F.hip,
    F.K,
    F.A,
    F.a,
    1,
    sk,
    J,
    sd,
    o.bottom ? { ...o.bottom, b: mix(o.bottom.b, o.bottom.s, 0.5), l: o.bottom.b } : null,
    0,
    0.45
  );
  if (o.scarf !== null)
    upper(() => {
      const C = o.scarf || CLOTH.coral,
        pos = o.pos || (() => [0, 0]),
        p0 = pos(t);
      for (const [k, n, q] of [
        [-12, 8, 2],
        [0, 10, 0]
      ])
        strip(
          trail(
            t,
            u => {
              const p = pos(u);
              return [-30 + k + ((p[0] - p0[0]) / z) * (o.flip ? -1 : 1), -18 + (p[1] - p0[1]) / z];
            },
            { n, seg: 24, wind: o.wind || [-0.26 - 0.3 * L, 0.8 - 0.28 * L], seed: q, sway: 0.8 + L * 0.7 }
          ),
          20,
          25,
          q ? { ...C, b: mix(C.b, C.s, 0.4), l: C.b } : C,
          { ph: t * 3, stripe: C.l }
        );
    });
  const body = (p, x0, x1, y) => {
    stroke(p, sk.ln, 6);
    fill(p, lg(x0, y, x1, y + 50, [0, sk.l], [0.34, sk.b], [0.7, sk.b], [1, sk.s]));
  };
  g.save();
  g.translate(0, dy);
  const pel = smooth(
    [
      [-52, 322],
      [4, 308],
      [52, 326],
      [66, 380],
      [54, 440],
      [8, 470],
      [-44, 456],
      [-74, 404]
    ],
    true,
    0.9
  );
  if (o.bottom) cloth(pel, o.bottom, { sd, span: [-76, 70], y: 360 });
  else {
    body(pel, -76, 70, 350);
    clip(pel, () =>
      softLine(
        smooth(
          [
            [-60, 446],
            [10, 474],
            [60, 436]
          ],
          false
        ),
        26,
        sk.s,
        0.7,
        6
      )
    );
  }
  g.restore();
  leg(N.hip, N.K, N.A, N.a, 1, sk, J, sd, o.bottom, 0);
  upper(() => {
    ball(0, 284, 45, J);
    const nk = tube(
      [
        [24, -66, 27],
        [10, -28, 27],
        [-4, 16, 34]
      ],
      5
    );
    stroke(nk, sk.ln, 5.4);
    fill(nk, sk.b);
    clip(nk, () => blob(40, -50, 44, 26, sk.d, 0.55));
    if (o.top)
      cloth(
        smooth(
          [
            [-30, -18],
            [-70, 18],
            [-86, 90],
            [-74, 190],
            [-80, 300],
            [-84, 390],
            [0, 404],
            [78, 390],
            [72, 300],
            [66, 200],
            [80, 96],
            [62, 24],
            [28, -14],
            [0, 4]
          ],
          true,
          0.85
        ),
        o.top,
        {
          sd,
          span: [-88, 84],
          y: 90,
          folds: [
            {
              p: [
                [-30, 100],
                [-24, 220],
                [-34, 384]
              ],
              w: 20,
              a: 0.45
            },
            {
              p: [
                [34, 120],
                [26, 240],
                [34, 384]
              ],
              w: 18,
              a: 0.4
            }
          ],
          pat: o.pat
        }
      );
    else {
      const ch = smooth(
        [
          [-28, -16],
          [-66, 16],
          [-84, 84],
          [-72, 160],
          [-50, 232],
          [2, 250],
          [48, 232],
          [68, 164],
          [80, 92],
          [62, 24],
          [26, -14],
          [0, -4]
        ],
        true,
        0.9
      );
      body(ch, -86, 82, 80);
      clip(ch, () => {
        softLine(
          smooth(
            [
              [-50, 232],
              [2, 250],
              [50, 230]
            ],
            false
          ),
          32,
          sk.s,
          0.75,
          7
        );
        blob(-34, 80, 40, 40, sk.l, 0.7);
      });
    }
    head(Object.assign({ x: 14, y: -128 - br * 0.5, sk, sd, yaw: 58 }, o.head));
    if (o.scarf !== null) scarfWrap(o, (x, zz = 0) => x * 0.92 + zz * 0.35 + 4, br);
    if (o.between) o.between();
    arm(SN, o.near || still(wN, idle(-1), -1), -1, sk, o.top || null, ao);
    if (o.over) o.over();
  });
  g.restore();
}
