/* node tools/selftest.mjs : draws everything once and measures the promises this studio makes. */
import { createCanvas, setG, g, W, H, PI, ell, fill } from '../engine/core.mjs';
import { GESTURES, POSES, hand, joined, cupped, grasp, gripObj, fingerEnds, heldOffset } from '../engine/hand.mjs';
import { JOINS } from '../engine/joins.mjs';
import * as FX from '../engine/fx.mjs';
import * as LT from '../engine/light.mjs';
import * as PR from '../engine/props.mjs';
import { SKINS } from '../engine/body.mjs';
import { gait, walkPlan } from '../engine/walk.mjs';
import F from '../film/film.mjs';

let bad = 0;
const say = (ok, what, note = '') => {
  console.log((ok ? 'ok    ' : 'FAIL  ') + what + (note ? '  (' + note + ')' : ''));
  if (!ok) bad++;
};
const c = createCanvas(W, H),
  x = c.getContext('2d');
const wipe = () => {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
  x.filter = 'none';
  x.clearRect(0, 0, W, H);
  setG(x);
};
const inked = () => {
  const d = x.getImageData(0, 0, W, H).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i]) n++;
  return n;
};
const bytes = k => Buffer.from(k.data());

/* 1. every gesture and both joined hands leave a drawing */
const poor = Object.keys(GESTURES).filter(k => {
  wipe();
  x.translate(W / 2, H / 2);
  hand(SKINS.clay, k, -PI / 2, -1);
  return inked() < 400;
});
wipe();
x.translate(W / 2, H / 2);
joined(SKINS.clay);
cupped(SKINS.clay);
say(!poor.length, Object.keys(GESTURES).length + ' gestures, joined and cupped hands draw', poor.join(' '));

/* 2. fingers touch what they hold: gap between fingertip flesh and object, in mm of a real hand */
const seg = (a, b, p) => {
  const ab = b.map((v, i) => v - a[i]),
    t = Math.max(0, Math.min(1, ab.reduce((s, v, i) => s + v * (p[i] - a[i]), 0) / ab.reduce((s, v) => s + v * v, 0)));
  return Math.hypot(...a.map((v, i) => v + ab[i] * t - p[i]));
};
let worst = 0;
for (const r of [6, 8, 10, 12, 14, 16, 18]) {
  const ob = gripObj({ kind: 'pinch', r }),
    q = grasp({ ...POSES.pick, index: [20, 24, 10, 0], thumb: [20, 6, 8, 8] }, ob),
    e = fingerEnds(q);
  worst = Math.max(worst, Math.abs(seg(...e.index, ob.c) - r - 8.6), Math.abs(seg(...e.thumb, ob.c) - r - 9.6));
}
say(worst < 3.5, 'thumb and first finger touch a small thing', 'largest error ' + worst.toFixed(1) + ' mm');

/* 3. a planted foot stays where it is while the body walks on */
const S = 330,
  plan = walkPlan({ t1: 4, S });
let lo = 1e9,
  hi = -1e9,
  slide = 0,
  was = false;
for (let t = 1; t < 3.6; t += 1 / 60) {
  const p = plan(t),
    q = gait(p.ph, p.S, p.L),
    k = ((p.ph % 1) + 1) % 1;
  const flat = k > 0.14 * 0.6 && k < 0.6 * 0.6;
  if (flat) {
    const X = p.x + q.x;
    if (!was) {
      lo = hi = X;
    }
    lo = Math.min(lo, X);
    hi = Math.max(hi, X);
    slide = Math.max(slide, hi - lo);
  }
  was = flat;
}
say(slide < 1.5, 'a planted foot does not slide', slide.toFixed(2) + ' px while the body moves ' + (S * 0.276).toFixed(0) + ' px');

/* 4. joins, light, effects and props run at every stage */
const a = createCanvas(W, H),
  b = createCanvas(W, H);
for (const [k, col] of [
  [a, '#c04a2a'],
  [b, '#2a4ac0']
]) {
  const y = k.getContext('2d');
  y.fillStyle = col;
  y.fillRect(0, 0, W, H);
}
const broken = [];
for (const n in JOINS)
  for (const k of [0.02, 0.3, 0.5, 0.7, 0.98]) {
    wipe();
    try {
      JOINS[n](a, b, k);
      if (inked() < 1000) broken.push(n + ' empty');
    } catch (e) {
      broken.push(n + ': ' + e.message);
    }
  }
say(!broken.length, Object.keys(JOINS).length - 1 + ' joins and the cut', broken.join(', '));
const tries = {
  glow: [300, 300, 90, '#ffcc66'],
  rays: [300, 300, 300, 12, 1, '#ffcc66', 0.8],
  star: [300, 300, 60],
  sparks: [0.2, 300, 300],
  streaks: [0.1, 300, 300, 300, 12, '#ffcc66'],
  wave: [0.2, 300, 300, 400, '#ffcc66'],
  comet: [0.5, u => [u * 500, 300], 10, '#ffcc66'],
  orbit: [300, 300, 90, 30, 1, 1, '#ffcc66', true],
  flare: [300, 300, 0.8],
  sweep: [0.3],
  smoke: [300, 900, 0.8],
  motes: [1, 30],
  night: [1, 1],
  speedLines: [1, 0.8],
  confetti: [1, 40],
  popper: [0.4, 300, 900, -1.5],
  hearts: [0.5, 300, 900],
  dust: [0.2, 300, 900],
  rocket: [0.8, 300, 500, '#ff8866'],
  petals: [1, 30],
  bolt: [0.05, 300, 0, 400, 900],
  lensDrops: [1, 1],
  searchlights: [1, 1],
  edgePulse: [0.6],
  oldFilm: [1, 1],
  glitch: [1, 1],
  split: [9],
  shake: [[9, 5, 0.01]],
  crack: [0.3],
  fallingGlass: [a, 0.4],
  flame: [300, 500, 1, 1],
  lantern: [300, 300, 1, 1],
  mug: [300, 300, 1],
  coin: [40],
  stream: [[300, 100], [360, 700], 1],
  phone: [300, 300, 1, 0],
  toy: [300, 300, 60]
};
const none = [],
  failed = [];
for (const [mod, M] of [
  ['fx', FX],
  ['light', LT],
  ['props', PR]
])
  for (const n in M) {
    if (typeof M[n] !== 'function') continue;
    if (!tries[n]) {
      none.push(n);
      continue;
    }
    wipe();
    x.drawImage(a, 0, 0);
    const before = bytes(c);
    try {
      M[n](...tries[n]);
      if (bytes(c).equals(before)) failed.push(n + ' drew nothing');
    } catch (e) {
      failed.push(n + ': ' + e.message);
    }
  }
say(
  !failed.length && !none.length,
  Object.keys(tries).length + ' light, effect and prop brushes',
  [...failed, ...none.map(n => n + ' has no test')].join(', ')
);

/* 5. a frame depends on its second only: drawn twice with others in between, it is the same to the last bit */
const T = F.length * 0.31,
  one = bytes(F.draw(T));
F.draw(F.length * 0.8);
F.draw(F.length * 0.1);
say(one.equals(bytes(F.draw(T))), 'the same second gives the same picture');
const old = [];
for (const s of F.shots)
  for (const T2 of [s.at - s.d / 2 + 0.001, s.at + 0.001])
    if (T2 >= 0)
      try {
        F.draw(T2);
      } catch (e) {
        old.push(s.name + ': ' + e.message);
      }
say(!old.length, F.shots.length + ' shots of the film survive their joins', old.join(', '));
console.log(bad ? bad + ' failed' : 'all good');
process.exit(bad ? 1 : 0);
