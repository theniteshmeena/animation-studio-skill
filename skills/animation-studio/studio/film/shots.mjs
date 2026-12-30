/* Five short shots. Each one is a function of t, the seconds since its cut, and nothing else. */
import {
  g,
  W,
  H,
  CX,
  CY,
  PI,
  TAU,
  D2R,
  clamp,
  lerp,
  E,
  ease,
  key,
  A,
  mix,
  noise,
  hash,
  P,
  ell,
  rr,
  line,
  poly,
  smooth,
  tube,
  fill,
  stroke,
  clip,
  softLine,
  blob,
  at,
  lg,
  rg,
  actor,
  raw,
  layer,
  setG
} from '../engine/core.mjs';
import { plate, blurred, lampLit, cam, still, world, onScreen, wash, mood, IMG } from '../engine/stage.mjs';
import { hand, cupped, cuppedWrists, heldOffset } from '../engine/hand.mjs';
import { mannequin, SKINS, CLOTH, shoe } from '../engine/body.mjs';
import { walker, walkPlan } from '../engine/walk.mjs';
import { arms, calm, blink, exKey, settle } from '../engine/act.mjs';
import { glow, rays, star, sparks, motes, orbit, comet, night } from '../engine/light.mjs';
import { petals, confetti } from '../engine/fx.mjs';
import { lantern } from '../engine/props.mjs';
import { makeWheel } from '../engine/spinner.mjs';

const clay = SKINS.clay;
/* seconds, inside their shots, when something lands; the film hangs its effects on these */
export const T = { pinch: 0.95, stop: 2.35, rise: 0.95 };
/* the little star: warm core, two glints, always the brightest thing in the frame */
export function spark(x, y, r, t, k = 1) {
  glow(x, y, r * 9, '#ffb84a', 0.55 * k);
  glow(x, y, r * 4, '#ffe08a', 0.8 * k);
  rays(x, y, r * 8, 14, t * 0.6, '#ffe9b0', 0.5 * k, 0.5, 3);
  fill(ell(x, y, r), rg(x, y, 0, r, '#ffffff', '#fff2b0', '#ffc94a'), k);
  star(x, y, r * 5.4 * (1 + 0.08 * Math.sin(t * 9)), k, '#fff4cc', 0.2 + t * 0.3);
  star(x, y, r * 3, 0.8 * k, '#fff4cc', 0.98 + t * 0.3);
}

/* ---------- 1. a walk: planted feet, a lantern that swings late, light that wakes the wall ---------- */
const plan = walkPlan({ t0: -0.4, t1: 4.2, cyc: 1.16, S: 330, s: 0.86 }),
  path = t => [70 + plan(t).x, 868];
export function walk(t) {
  const C = cam(t, [
      [-0.4, 372, 955, 1.1],
      [3.8, 742, 930, 1.18]
    ]),
    p = plan(t),
    [hx, hy] = path(t),
    s = 0.86;
  /* the hand leads the lantern; the lantern answers its speed a moment later */
  const sw = 0.1 * Math.sin(TAU * p.ph * 2 - 1.1) + 0.05,
    W1 = [112 + 7 * Math.sin(TAU * p.ph * 2), 226 + 6 * Math.cos(TAU * p.ph * 2)],
    ring = [W1[0] + 58, W1[1] + 40],
    lx = hx + (ring[0] + 4) * s,
    ly = hy + (ring[1] + 128) * s,
    [px, py] = onScreen(C, 1, lx, ly);
  lampLit('street', C, 1, '#5a58a8', px, py, 860, { warm: '#ff9a3a' });
  glow(px, py, 620, '#ffa640', 0.34);
  world(C, 1, () => {
    blob(hx + 26, hy + 903 * s, 190, 24, '#0a0420', 0.62);
    for (const k of [-1, 1]) blob(lx + k * 10, hy + 905 * s, 330, 60, '#ffb24a', 0.16, 0, 'screen');
  });
  const near = { W: W1, pref: 'd', ha: 0.62, pose: { pose: { base: 'fist', k: 'abs', P: [0.15, 0.55, -0.8] }, pitch: -0.1 } };
  actor(
    () =>
      world(C, 1, () =>
        walker({
          x: hx,
          y: hy,
          s,
          t,
          ph: p.ph,
          S: p.S,
          L: p.L,
          lean: 3,
          near,
          pos: path,
          between: () => lantern(ring[0], ring[1], 1, t, 1, sw),
          head: calm(t, 4, { yaw: 52, pitch: 2 + 2 * Math.sin(TAU * p.ph * 2), ex: { smile: 0.9, look: [0.35, 0] } })
        })
      ),
    {
      amb: '#beb4e4',
      key: [px, py, 660, '#ffb04a', 1],
      rim: [
        [-7, 2, '#ffcf8a', 0.75, 9],
        [6, -4, '#8a9cff', 0.55, 8]
      ]
    }
  );
  motes(t, 26, { a: 0.55 });
  /* leaves close to the lens: they pass fast and out of focus, which is what makes the depth */
  const l = layer('leaf', W / 2, H / 2),
    old = g;
  setG(l.x);
  l.x.save();
  l.x.scale(0.5, 0.5);
  for (let i = 0; i < 4; i++)
    at(1120 + i * 640 - (C.x - 372) * 2.6 - t * 60, -70 + (i % 2) * 50, PI + 0.1 * Math.sin(t * 1.4 + i), 1.75, () => {
      for (let k = 0; k < 7; k++)
        at(0, 0, -1.1 + k * 0.36 + 0.05 * Math.sin(t * 2 + k), 1, () =>
          fill(P('M0 0C34 -46 30 -118 0 -170C-30 -118 -34 -46 0 0Z'), k % 2 ? '#10203c' : '#182c4e')
        );
    });
  l.x.restore();
  setG(old);
  raw(() => {
    g.filter = 'blur(11px)';
    g.globalAlpha = 0.94;
    g.drawImage(l.c, 0, 0, W, H);
    g.filter = 'none';
  });
  mood('#5a4f96', '#ffffff', px, py, 280, 1500, 0.75);
}

/* ---------- 2. a pinch: the hand reaches, two fingers close, the light moves the face ---------- */
const Hy = [392, 1140, 1.26],
  PIN = { base: 'pinch', k: 'abs', P: [0.7, 0.1, 0.7], pitch: 0.1 },
  pinch = k => ({ pose: k < 1 ? { mix: ['reach', PIN, k] } : PIN, pitch: 0.1, grip: { kind: 'pinch', r: 13, k } }),
  away = (ha, s) => heldOffset(pinch(1), ha, 1, 0.76 * s);
export const STAR_HIGH = [762, 872],
  STAR_REST = [508, 1398];
export function pick(t) {
  const C = cam(t, [
      [-0.2, 545, 1010, 1.04],
      [0.95, 612, 968, 1.42],
      [1.35, 612, 990, 1.42],
      [2.6, 520, 1190, 1.34],
      [3.3, 520, 1200, 1.38]
    ]),
    [hx, hy, s] = Hy,
    sd = 1;
  plate('starroad', C, 0.45, { oy: 60, s: 1.06 });
  wash('#1a1250', 0.25);
  motes(t, 34, { c: '#c8b8ff', a: 0.7 });
  for (let i = 0; i < 6; i++) star(120 + i * 170, 210 + 90 * Math.sin(i * 2.1), 34 + 14 * Math.sin(t * 3 + i * 2), 0.7, '#dfe4ff');
  /* the star rides on an arc from the sky to the heart; wrist = star minus what the grip holds away from the wrist */
  const held = ease(t, T.pinch - 0.22, T.pinch, 'ios'),
    dn = ease(t, 1.28, 2.45, 'io'),
    arc = Math.sin(dn * PI) * 92,
    S = [lerp(STAR_HIGH[0], STAR_REST[0], dn) + arc, lerp(STAR_HIGH[1], STAR_REST[1], dn)],
    ha = lerp(-1.18, -1.92, dn),
    off = away(ha, s);
  const grab = [(S[0] - off[0] - hx) / s, (S[1] - off[1] - hy) / s],
    start = [178, 300],
    up = ease(t, 0.1, T.pinch - 0.1, 'io'),
    Wp = [lerp(start[0], grab[0], up) + Math.sin(up * PI) * 62, lerp(start[1], grab[1], up)];
  const R = { W: Wp, pref: 'r', ha: lerp(1.2, ha, E.ios(up)), pose: pinch(held), over: true, still: 1 },
    L = arms(
      t,
      [
        [0, [-146, 330], 'rest', 1.6],
        [1.5, [-146, 330], 'rest', 1.6],
        [2.6, [-34, 318], { base: 'offer', pitch: 0.25 }, -0.12]
      ],
      { pref: 'o', seed: 3 }
    );
  const look = ease(t, 0.05, 0.5, 'ios') - ease(t, 1.4, 2.4, 'ios'),
    [sx, sy] = onScreen(C, 1, S[0], S[1]);
  const draw = part =>
    mannequin({
      x: hx,
      y: hy,
      s,
      t,
      by: 10,
      part,
      L,
      R,
      wind: [-0.5, 0.55],
      head: calm(t, 8, {
        yaw: 14 + 14 * look - 4 * dn,
        pitch: 12 * look - 13 * dn,
        roll: 5 * look - 4 * dn,
        ex: exKey(t, [
          [0.2, { smile: 0.5, brow: 0.3, o: 0, look: [0.3, -0.2] }],
          [0.9, { smile: 0.9, brow: 1, o: 0.5, look: [0.4, -0.3] }],
          [1.5, { smile: 1, brow: 0.8, o: 0.4 }],
          [2.4, { smile: 1, brow: 0.3, o: 0, look: [0.25, 0.5] }]
        ])
      })
    });
  const lit = {
    amb: '#a79ee6',
    key: [sx, sy, 820, '#ffc04a', 1],
    rim: [
      [-6, 5, '#ffd98a', 0.85, 9],
      [7, -3, '#9a8cff', 0.7, 9]
    ]
  };
  lit.key[4] = 0.72 + 0.28 * held;
  actor(() => world(C, 1, () => draw()), lit);
  world(C, 1, () => {
    spark(S[0], S[1], 13, t, 0.8 + 0.2 * held);
  });
  /* the finger tips lie over the star */
  if (held > 0) actor(() => world(C, 1, () => draw('arms')), { ...lit, id: 2, alpha: 0.6 * held, soft: [sx, sy, 78] });
  comet(
    clamp((t - 1.5) / 1.1) * 1.29,
    u => {
      const [a, b] = onScreen(C, 1, 170 + u * 640, 560 - Math.sin(u * PI) * 210);
      return [a, b];
    },
    10,
    '#b8a8ff',
    0.8
  );
}

/* ---------- 3. two hands as a bowl: the light comes from the thing itself ---------- */
export function bowl(t) {
  const C = cam(t, [
      [-0.2, CX, CY, 1.0],
      [2.6, CX, CY + 34, 1.12]
    ]),
    y0 = 1130,
    k = 3.5,
    fall = ease(t, -0.1, 0.95, 'io'),
    bob = Math.sin(t * 2.6) * 9 * ease(t, 0.8, 1.3),
    sy = lerp(520, 905, fall) + bob,
    [px, py] = onScreen(C, 1, CX, sy);
  plate('starroad', C, 0.3, { blur: 14, s: 1.12, oy: 40 });
  wash('#140c40', 0.45);
  glow(px, py, 900, '#ff9a3a', 0.3);
  rays(px, py, 1000, 26, t * 0.12, '#ffcf7a', 0.42, 0.5, 7);
  world(C, 1, () => {
    spark(CX, sy, 34, t);
    orbit(CX, sy, 250, 62, t, ease(t, 0.7, 1.2), '#ffd98a', false, 3);
  });
  actor(
    () =>
      world(C, 1, () => {
        const ws = cuppedWrists(0, k * 0.92);
        for (const [i, sd] of [
          [0, -1],
          [1, 1]
        ]) {
          const w = ws[i],
            x = CX + w[0],
            y = y0 + w[1],
            ex = CX + sd * 610,
            p = tube(
              [
                [ex, H + 260, 200],
                [lerp(ex, x, 0.52) + sd * 34, lerp(H + 260, y, 0.52), 152],
                [x + sd * 10, y + 34, 88]
              ],
              9
            );
          stroke(p, clay.ln, 16);
          fill(p, clay.b);
          clip(p, () => {
            softLine(line(ex + sd * 150, H + 200, x + sd * 96, y), 170, clay.s, 0.85, 10);
            softLine(line(ex - sd * 120, H + 200, x - sd * 40, y + 30), 80, clay.l, 0.8, 8);
          });
          const j = ell(x + sd * 6, y + 34, 82);
          stroke(j, CLOTH.teal.d, 14);
          fill(j, rg(x - 20, y + 4, 8, 110, CLOTH.teal.l, CLOTH.teal.b, CLOTH.teal.s));
        }
        at(CX, y0, 0, k, () => cupped(clay, 1, 0, null, { up: 0.42, s: 0.92, lw: 2.1 }));
      }),
    {
      amb: '#a096e2',
      key: [
        [px, py, 700, '#ffb93a', 1],
        [px, py + 120, 420, '#fff0c0', 0.55]
      ],
      rim: [
        [0, 12, '#ffe2a0', 0.9, 14],
        [0, -9, '#7a70e8', 0.5, 12]
      ]
    }
  );
  world(C, 1, () => {
    orbit(CX, sy, 250, 62, t, ease(t, 0.7, 1.2), '#ffd98a', true, 3);
    sparks(t - 0.95, CX, sy + 60, { n: 30, T: 1.1, sp: 700, c: '#ffd35c', r: 7, g: 260, dir: -PI / 2, arc: 2.6, seed: 5 });
  });
  motes(t, 30, { a: 0.8 });
  mood('#3a2a80', '#ffffff', px, py, 300, 1500, 0.8);
}

/* ---------- 4. the wheel: long run, hard brake, a stop that lands ---------- */
const icons = {
  Hands: () => at(4, 74, 0, 0.92, () => hand(clay, 'open', -PI / 2, -1)),
  Walk: () => {
    for (const [x, y, a] of [
      [-34, 26, 0],
      [34, -34, 14]
    ])
      at(x, y, 0, 1.15, () => shoe(0, 0, a, 1, CLOTH.gold, false));
  },
  Light: () => at(0, -92, 0, 0.84, () => lantern(0, 0, 1, 0.3, 1, 0)),
  Camera: () => {
    const b = rr(-66, -34, 100, 78, 14);
    stroke(b, '#14102a', 8);
    fill(b, lg(0, -34, 0, 44, '#6a74a8', '#2f3664'));
    const h = P('M38 -4L74 -28L74 38L38 14Z');
    stroke(h, '#14102a', 8);
    fill(h, '#4a5490');
    for (const x of [-40, 6]) {
      const r = ell(x, -54, 25);
      stroke(r, '#14102a', 8);
      fill(r, '#8d98cc');
      fill(ell(x, -54, 9), '#14102a');
    }
    fill(ell(-16, 6, 20), '#0e0a20');
    fill(ell(-16, 6, 14), rg(-22, 0, 1, 20, '#bfe8ff', '#3f8fd0', '#12305a'));
  },
  Joins: () => {
    for (const [x, y, c] of [
      [-26, -18, '#ff9a5a'],
      [24, 20, '#ffe08a']
    ]) {
      const p = rr(x - 40, y - 52, 80, 104, 10);
      stroke(p, '#3a1020', 8);
      fill(p, c);
    }
    const a = P('M-46 6L6 6L6 -16L48 16L6 48L6 26L-46 26Z');
    stroke(a, '#3a1020', 8);
    fill(a, '#fffaf0');
  },
  Effects: () => {
    const p = P(
      Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * TAU,
          r = i % 2 ? 42 : i % 4 ? 70 : 92;
        return (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1);
      }).join('') + 'Z'
    );
    stroke(p, '#4a1408', 8);
    fill(p, rg(0, 0, 6, 92, '#ffffff', '#ffe27a', '#ff8a2a'));
  },
  Words: () => {
    g.font = '104px Baloo2800';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = '#14142a';
    g.lineWidth = 18;
    g.strokeText('Aa', 0, 6);
    g.fillStyle = '#fffaf0';
    g.fillText('Aa', 0, 6);
  },
  Places: () => {
    const f = rr(-74, -58, 148, 116, 14);
    stroke(f, '#1a2030', 9);
    fill(f, lg(0, -58, 0, 58, '#5a9af0', '#ffe0b0'));
    clip(f, () => {
      fill(ell(34, -22, 17), '#fff6d0');
      fill(P('M-90 60L-30 -34L14 40L40 4L90 60Z'), '#4a5a90');
      fill(P('M-30 -34L-46 -9L-32 -14L-20 -6L-12 -4Z'), '#ffffff');
      fill(P('M-90 60Q-20 24 90 44V70H-90Z'), '#3f9a5a');
    });
  }
};
const COL = ['#f0683a', '#1f97a0', '#7d3f9f', '#3a6fd8', '#e0457a', '#2f9f6a', '#d8503a', '#ffb02e'],
  wheel = makeWheel(
    Object.keys(icons).map((name, i) => ({ c: COL[i], name, icon: icons[name] })),
    { nameSize: 44, icon: 0.92 }
  );
export function spin(t) {
  const C = cam(t, [
      [-0.3, CX, CY, 1.0],
      [1.5, CX, CY, 1.03],
      [T.stop, CX, H * 0.46, 1.12],
      [3.4, CX, H * 0.46, 1.13]
    ]),
    land = ease(t, T.stop, T.stop + 0.18),
    [a, sp] = wheel.turn(t, T.stop, 5, -0.6, { d: 2.45, n: 4, p: 2.7 });
  plate('peak', C, 0.4, { blur: 10, s: 1.1 });
  wash('#1a1050', 0.55);
  rays(CX, H * 0.53, 1300, 34, t * 0.15, '#ffd98a', 0.38 + 0.3 * land, 0.5, 5);
  motes(t, 24, {});
  world(C, 1, () =>
    wheel.draw(CX, H * 0.53, 0.96, a + settle(t, T.stop, 0.012, 3.2, 5), {
      t,
      speed: sp,
      lit: Array.from({ length: 8 }, (_, i) => (i === 5 ? land : 0))
    })
  );
  mood('#3a2466', '#ffffff', CX, H * 0.5, 420, 1500, 0.75);
}

/* ---------- 5. dawn: one gesture changes the colour of the world ---------- */
export const STAR_UP = [742, 560];
export function dawn(t) {
  const C = cam(t, [
      [-0.2, 560, 940, 1.22],
      [T.rise, 566, 900, 1.16],
      [2.2, CX, 960, 1.0],
      [4.2, CX, 960, 1.02]
    ]),
    s = 0.92,
    hx = 508,
    hy = 832,
    up = ease(t, 0.34, T.rise, 'io'),
    k = clamp((t - T.rise) / 0.85),
    R = E.o(k) * Math.hypot(W, H) * 1.05;
  const Sx = lerp(604, 716, up),
    Sy = lerp(1108, 566, up) - Math.sin(clamp((t - 0.16) / 0.3) * PI) * -16,
    ha = lerp(-1.9, -1.36, up),
    off = away(ha, s),
    [px, py] = onScreen(C, 1, Sx, Sy);
  STAR_UP[0] = px;
  STAR_UP[1] = py;
  plate('bridge_night', C, 0.7);
  if (R > 0) {
    g.save();
    g.beginPath();
    g.arc(px, py, R, 0, TAU);
    g.clip();
    plate('bridge_day', C, 0.7);
    g.restore();
    if (k < 1)
      for (const [w, a, c] of [
        [120, 0.3, '#ffb84a'],
        [46, 0.55, '#ffe08a'],
        [12, 1, '#fffbe6']
      ]) {
        g.save();
        g.globalCompositeOperation = 'screen';
        stroke(ell(px, py, R), A(c, a * (1 - k)), w);
        g.restore();
      }
  }
  const d = ease(t, T.rise, T.rise + 0.4),
    M = { x: hx, y: hy, s, t, by: 6, wind: [-0.72, 0.3], sway: 1.2 },
    wv = Math.sin(t * 8.5) * 0.24 * ease(t, 1.7, 2.0);
  const Rr = { W: [(Sx - off[0] - hx) / s, (Sy - off[1] - hy) / s], pref: 'r', ha, pose: pinch(1), still: 1 },
    L = arms(
      t,
      [
        [0, [-150, 330], 'rest', 1.62],
        [1.25, [-150, 330], 'rest', 1.62],
        [1.85, [-206, -112], 'wave', -1.72, 'io']
      ],
      { pk: [1.25, 1.7, 'o', 'l'], seed: 6, arcS: -1 }
    );
  L.ha += wv;
  L.W = [L.W[0] + wv * 46, L.W[1]];
  const draw = part =>
    mannequin({
      ...M,
      part,
      L,
      R: Rr,
      head: calm(t, 12, {
        yaw: lerp(18, 2, ease(t, 1.4, 1.9)),
        pitch: 9 * up * (1 - ease(t, 1.4, 1.9)),
        ex: exKey(t, [
          [0.2, { smile: 0.7, o: 0, brow: 0.2 }],
          [T.rise, { smile: 1, o: 0.55, brow: 1 }],
          [1.7, { smile: 1, o: 0.8, brow: 0.8 }],
          [3.0, { smile: 1, o: 0.45, brow: 0.6 }]
        ])
      })
    });
  world(C, 1, () => blob(hx, hy + 902 * s, 230, 26, '#1a0a2a', 0.5));
  const lit = {
    amb: mix('#7f8ab8', '#fff0dc', d),
    key: [px, py, 620, '#ffc04a', 0.85],
    rim: [
      [-6, 5, mix('#c8d4ff', '#ffe0a0', d), 0.7, 9],
      [7, 2, mix('#8a9cff', '#ff9ac0', d), 0.7, 9]
    ]
  };
  actor(() => world(C, 1, () => draw()), lit);
  world(C, 1, () => spark(Sx, Sy, 13, t));
  actor(() => world(C, 1, () => draw('arms')), { ...lit, id: 2, alpha: 0.6, soft: [px, py, 58] });
  if (d > 0) {
    petals(t + 4, 26, { a: d, s: 1.3 });
    confetti(t + 2, 30, { a: d * ease(t, 1.6, 2.4) });
  } else motes(t, 20, { c: '#c8d4ff', a: 0.4 });
}
