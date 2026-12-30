/* Acting: arms that travel on arcs, fingers that follow late, eyes that blink, faces that change, a body that breathes. */
import { PI, TAU, clamp, lerp, E, ease, prog, noise, hash } from './core.mjs';

/* natural blinks from a seed: 1 open, 0 shut. Give every character its own seed so they never blink together */
export function blink(t, seed = 1, o = {}) {
  let k = 1;
  const p = o.every || 3.1,
    i = Math.floor(t / p);
  for (const j of [i - 1, i, i + 1]) {
    const d = t - (j + 0.25 + hash(j * 3.7 + seed) * 0.6) * p;
    if (d > -0.075 && d < 0.17) k = Math.min(k, d < 0 ? 1 - E.ios((d + 0.075) / 0.075) : d < 0.03 ? 0 : E.ios((d - 0.03) / 0.14));
  }
  return k;
}
/* a head at rest is never still. Use it as  head: calm(t, seed, {yaw, pitch, roll, ex}) */
export const calm = (t, seed = 5, o = {}) => ({
  yaw: (o.yaw || 0) + noise(t * 0.5, seed) * 2.4,
  pitch: (o.pitch || 0) + noise(t * 0.6, seed + 7) * 1.6,
  roll: (o.roll || 0) + noise(t * 0.42, seed + 3) * 1.5,
  ex: Object.assign({ smile: 0.75, open: blink(t, seed) }, o.ex || {})
});
/* from one expression to another: exKey(t, [[time, {smile, open, brow...}, ease], ...]) */
export const exMix = (a, b, k) => {
  const r = {};
  for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[q] ?? b[q],
      y = b[q] ?? a[q];
    r[q] = Array.isArray(x) ? x.map((c, i) => lerp(c, y[i], k)) : typeof x === 'number' ? lerp(x, y, k) : k < 0.5 ? x : y;
  }
  return r;
};
export function exKey(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++)
    if (t <= K[i][0]) return exMix(K[i - 1][1], K[i][1], E[K[i][2] || 'ios'](prog(t, K[i - 1][0], K[i][0])));
  return K[K.length - 1][1];
}

/* ---------- arms ----------
   K: [[time, [x, y], pose, finger angle, ease], ...]  ->  an arm spec for arm(), mannequin() or walker().
   The wrist travels on a soft arc, the fingers change a little later than the wrist, and a resting hand drifts by a few pixels.
   o: { pref elbow side, pk:[t0, t1, 'o', 'd'] the elbow passes from one side to the other between two times,
        arc how round the path is, arcS -1 bows it to the other side, seed, still:1 no drift (a hand that holds something fixed) } */
export function arms(t, K, o = {}) {
  if (o.pk) {
    const [a, b, p, q] = o.pk;
    o = Object.assign({}, o, { mixp: [p, q, ease(t, a, b, 'ios')] });
  }
  let a = K[0],
    b = K[0];
  for (let i = 0; i < K.length; i++) {
    if (K[i][0] <= t) a = K[i];
    if (K[i][0] >= t) {
      b = K[i];
      break;
    }
    b = K[i];
  }
  if (a === b || a[0] === b[0]) return Object.assign({ W: drift(a[1], t, o), pose: a[2], ha: a[3] }, o);
  const u = prog(t, a[0], b[0]),
    k = E[b[4] || 'io'](u),
    late = E.ios(clamp((u - 0.1) / 0.9));
  let d = (b[3] ?? 0) - (a[3] ?? 0);
  while (d > PI) d -= TAU;
  while (d < -PI) d += TAU;
  const dx = b[1][0] - a[1][0],
    dy = b[1][1] - a[1][1],
    l = Math.hypot(dx, dy) || 1,
    r = (o.arc ?? 0.12) * l * Math.sin(k * PI) * (o.arcS || 1),
    W = [a[1][0] + dx * k + (dy / l) * r, a[1][1] + dy * k - (dx / l) * r];
  return Object.assign(
    {
      W: drift(W, t, o),
      pose: a[2] === b[2] ? a[2] : { mix: [a[2], b[2], late] },
      ha: a[3] === undefined && b[3] === undefined ? undefined : (a[3] ?? 0) + d * E.ios(clamp((u - 0.05) / 0.95))
    },
    o
  );
}
const drift = (W, t, o) =>
  o.still ? W : [W[0] + noise(t * 0.8, (o.seed || 1) + 31) * 3.2, W[1] + noise(t * 0.9, (o.seed || 1) + 37) * 3.2];

/* ---------- weight ----------
   windup(t, t0, t1): 0 -> a small step back -> 1. The step back is what makes a big move readable and strong.
   settle(t, t1): a short soft after-swing round 0, for whatever is attached to the thing that just stopped. */
export function windup(t, t0, t1, back = 0.12, part = 0.34) {
  const u = prog(t, t0, t1);
  return u < part ? -back * E.sin(u / part) : lerp(-back, 1, E.io((u - part) / (1 - part)));
}
export const settle = (t, t1, amp = 1, freq = 2.6, fade = 3.6) =>
  t < t1 ? 0 : amp * Math.sin((t - t1) * freq * TAU) * Math.exp(-(t - t1) * fade);
/* knocks of the camera on hard hits: list [[time, pixels, seconds], ...] -> [x, y, turn] */
export function knock(t, list) {
  let x = 0,
    y = 0,
    r = 0;
  for (const [t0, a, d] of list) {
    const u = (t - t0) / d;
    if (u < 0 || u > 1) continue;
    const q = a * (1 - u) ** 2;
    x += q * Math.sin((t - t0) * 83 + t0);
    y += q * Math.cos((t - t0) * 97 + t0 * 2);
    r += q * 0.00042 * Math.sin((t - t0) * 71 + t0 * 3);
  }
  return [x, y, r];
}
