/* A golden wheel that spins, ticks past its pegs and stops exactly where you want.
   const wheel = makeWheel([{ c: '#f0683a', name: 'Sun', icon() { ... } }, ...]);
   const [angle, speed] = wheel.turn(t, stopAt, index, startAngle);   wheel.draw(x, y, scale, angle, { t, speed, lit });
   Radius 500 in its own units. icon() draws upright in about -90..90. */
import {
  Path2D,
  createCanvas,
  g,
  setG,
  PI,
  TAU,
  clamp,
  lerp,
  mix,
  dark,
  P,
  ell,
  fill,
  stroke,
  softLine,
  clip,
  blob,
  lg,
  rg,
  at,
  hash
} from './core.mjs';
import { flame } from './props.mjs';

const RIM = [
  '#fff3b8',
  '#e0a02e',
  '#8a4a10',
  '#f7d06a',
  '#fff6cc',
  '#c9822a',
  '#7a3d0c',
  '#f4c04a',
  '#fff0a8',
  '#b8701c',
  '#8a4a10',
  '#ffe08a',
  '#fff3b8'
];
const conic = cs => {
  const q = g.createConicGradient(0, 0, 0);
  cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c));
  return q;
};
const sector = (r0, r1, a0, a1) => {
  const p = new Path2D();
  p.arc(0, 0, r1, a0, a1);
  p.arc(0, 0, r0, a1, a0, true);
  p.closePath();
  return p;
};
const gem = (x, y, r, c) => {
  fill(ell(x, y, r * 1.45), '#6e3a0c');
  fill(ell(x, y, r), rg(x - r * 0.3, y - r * 0.4, 0, r * 1.3, mix(c, '#ffffff', 0.65), c, dark(c, 0.5)));
  fill(ell(x - r * 0.3, y - r * 0.4, r * 0.3, r * 0.2, -0.6), '#ffffff', 0.9);
};

export function makeWheel(fields, o = {}) {
  const N = fields.length,
    SA = TAU / N,
    Q = 2,
    R = 520,
    PEG = TAU / (N * 2);
  let disc = null;
  /* everything that turns is drawn once, large */
  function plate() {
    if (disc) return disc;
    const c = createCanvas(R * 2 * Q, R * 2 * Q),
      old = g,
      x = c.getContext('2d');
    setG(x);
    x.setTransform(Q, 0, 0, Q, R * Q, R * Q);
    fields.forEach((f, i) => {
      const m = -PI / 2 + i * SA,
        a0 = m - SA / 2,
        a1 = m + SA / 2,
        b = f.c,
        d = mix(b, '#2a0a2a', 0.5),
        l = mix(b, '#fff6d8', 0.62),
        p = sector(120, 456, a0, a1);
      fill(p, rg(0, 0, 120, 456, mix(b, d, 0.55), b, mix(b, l, 0.35)));
      clip(p, () => {
        g.save();
        g.rotate(m + PI / 2);
        g.globalAlpha = 0.2;
        for (let k = 0; k < 16; k++) {
          const q = PI / 2 + (k / 16) * TAU;
          fill(
            P(
              `M0 -272L${Math.cos(q - 0.09) * 330} ${-272 + Math.sin(q - 0.09) * 330}L${Math.cos(q + 0.09) * 330} ${-272 + Math.sin(q + 0.09) * 330}Z`
            ),
            l
          );
        }
        g.globalAlpha = 1;
        blob(0, -276, 128, 128, l, 0.75);
        for (let k = 0; k < 24; k++)
          fill(ell((hash(i * 7 + k * 3.1) - 0.5) * 230, -150 - hash(i * 3 + k * 5.7) * 300, 2), '#fffbe6', 0.6);
        for (let k = -3; k <= 3; k++)
          at(0, 0, k * SA * 0.15, 1, () => stroke(P('M0 -128C-9 -142 -7 -160 0 -170C7 -160 9 -142 0 -128Z'), l, 1.8, 0.8));
        g.restore();
        for (const a of [a0, a1]) {
          const s = Math.sign(m - a) || 1;
          softLine(
            P(
              `M${Math.cos(a + s * 0.012) * 120} ${Math.sin(a + s * 0.012) * 120}L${Math.cos(a + s * 0.012) * 456} ${Math.sin(a + s * 0.012) * 456}`
            ),
            26,
            d,
            0.55,
            5
          );
        }
      });
      if (f.icon) at(0, 0, i * SA, 1, () => at(0, -282, 0, o.icon || 1, f.icon));
    });
    for (let i = 0; i < N; i++)
      at(0, 0, (i + 0.5) * SA, 1, () => {
        const p = P('M-4.5 -120L-6.5 -458L6.5 -458L4.5 -120Z');
        stroke(p, '#5a2d09', 4);
        fill(p, lg(-6, 0, 6, 0, '#8a4a10', '#fff0a8', '#d9942a', '#7a3d0c'));
        gem(0, -214, 5, i % 2 ? '#1f9a62' : '#d3182b');
      });
    fields.forEach((f, i) => {
      const m = -PI / 2 + i * SA,
        p = sector(392, 452, m - SA / 2 + 0.01, m + SA / 2 - 0.01),
        d = mix(f.c, '#2a0a2a', 0.62);
      fill(p, rg(0, 0, 392, 452, dark(d, 0.25), mix(d, f.c, 0.35), dark(d, 0.35)));
      stroke(p, '#ffe08a', 2.4, 0.9);
      if (f.name)
        at(0, 0, i * SA, 1, () => {
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.lineJoin = 'round';
          g.font = `${o.nameSize || 46}px Baloo2800`;
          g.strokeStyle = '#2a0a14';
          g.lineWidth = 10;
          g.strokeText(f.name, 0, -419);
          g.fillStyle = lg(0, -446, 0, -394, '#fffbe0', '#ffe07a', '#f5a52a');
          g.fillText(f.name, 0, -419);
        });
    });
    stroke(ell(0, 0, 503), '#4a2107', 7);
    stroke(ell(0, 0, 451), '#4a2107', 5);
    fill(sector(452, 502, 0, TAU), conic([...RIM, ...RIM.slice(1), ...RIM.slice(1)]));
    for (const [r, w, c1] of [
      [496, 2.6, '#fff6d0'],
      [459, 2.6, '#fff0b0'],
      [490, 1.4, '#7a3d0c'],
      [465, 1.4, '#7a3d0c']
    ])
      stroke(ell(0, 0, r), c1, w, 0.85);
    for (let i = 0; i < N * 6; i++)
      at(0, 0, (i / (N * 6)) * TAU, 1, () => gem(0, -477, i % 3 ? 3.4 : 6, i % 3 ? '#fff6e0' : i % 2 ? '#1f9a62' : '#d3182b'));
    fill(ell(0, 0, 124), '#4a2107');
    for (let i = 0; i < 24; i++)
      at(0, 0, (i * TAU) / 24, 1, () => {
        const p = P('M0 -92C-17 -104 -15 -126 0 -140C15 -126 17 -104 0 -92Z');
        stroke(p, '#6a350a', 3);
        fill(p, i % 2 ? lg(0, -92, 0, -140, '#b8701c', '#fff0a8') : lg(0, -92, 0, -140, '#a3182b', '#ff8a7a'));
      });
    fill(ell(0, 0, 100), conic(RIM));
    stroke(ell(0, 0, 100), '#4a2107', 5);
    fill(ell(0, 0, 74), rg(-20, -26, 6, 84, '#fff6cc', '#f0b43c', '#9a5614'));
    fill(P('M0 -58L14 -19L55 -18L23 7L34 47L0 23L-34 47L-23 7L-55 -18L-14 -19Z'), '#a34a14', 0.9);
    fill(P('M0 -50L11 -17L46 -16L18 5L28 39L0 18L-28 39L-18 5L-46 -16L-11 -17Z'), '#ffe59a');
    setG(old);
    return (disc = c);
  }
  /* the pointer bends as every peg passes under it */
  function pointer(ang, sp) {
    const u = (((ang / PEG) % 1) + 1) % 1,
      near = Math.exp(-Math.pow((u < 0.5 ? u : 1 - u) / 0.17, 2)),
      bend = (sp > 0 ? 1 : -1) * (-0.36 * near * clamp(Math.abs(sp) * 3) - 0.1 * clamp(Math.abs(sp) / 2.4));
    at(0, -560, bend, 1, () => {
      g.save();
      g.shadowColor = 'rgba(20,4,30,.55)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 10;
      const b = P('M-36 -14C-44 32 -14 74 0 118C14 74 44 32 36 -14C24 -44 -24 -44 -36 -14Z');
      stroke(b, '#5a2d09', 7);
      g.restore();
      fill(b, lg(-36, 0, 36, 0, '#8a4a10', '#f7d06a', '#fff6cc', '#d9942a', '#7a3d0c'));
      clip(b, () => blob(-14, 4, 11, 30, '#ffffff', 0.8));
      gem(0, 4, 17, '#d3182b');
      gem(0, 48, 6, '#1f9a62');
    });
  }
  /* d: { t, speed rad/s, lit: 0..1 per field, glow, shadow } */
  function draw(x, y, s, ang, d = {}) {
    const sp = d.speed || 0,
      lit = d.lit || [];
    at(x, y, d.rot || 0, s, () => {
      if (d.glow !== 0) blob(0, 0, 900, 900, '#ffb84a', 0.5 * (d.glow ?? 1), 0, 'screen');
      if (d.shadow !== 0) {
        g.save();
        g.shadowColor = 'rgba(8,2,30,.75)';
        g.shadowBlur = 60 * s;
        g.shadowOffsetY = 26 * s;
        fill(ell(0, 0, 500), '#2a0f14');
        g.restore();
      }
      const im = plate(),
        n = Math.min(14, 1 + Math.floor(Math.abs(sp) / 30 / 0.012)),
        da = (sp / 30) * 0.62;
      g.save();
      g.imageSmoothingQuality = 'high';
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate(ang + (n > 1 ? ((i + 0.5) / n - 0.5) * da : 0));
        g.globalAlpha *= 1 / (i + 1);
        g.drawImage(im, -R, -R, 2 * R, 2 * R);
        g.restore();
      }
      g.restore();
      g.save();
      g.globalCompositeOperation = 'soft-light';
      fill(
        ell(0, 0, 500),
        lg(
          -420,
          -440,
          420,
          440,
          [0, 'rgba(255,255,255,.70)'],
          [0.38, 'rgba(255,255,255,.10)'],
          [0.6, 'rgba(0,0,0,0)'],
          [1, 'rgba(30,0,40,.75)']
        )
      );
      g.restore(); // the light stands still while the disc turns
      lit.forEach((k, i) => {
        if (k <= 0) return;
        const a = -PI / 2 + ang + i * SA;
        flame(Math.cos(a) * 478, Math.sin(a) * 478 + 14, 0.8 * k * clamp(1.2 - Math.abs(sp) / 14), (d.t || 0) + i, { seed: i + 2 });
      });
      if (d.pointer !== 0) pointer(ang, sp);
    });
  }
  /* slows down onto field i exactly at second T: d seconds of turning, at least n full rounds, p how hard it brakes */
  function turn(t, T, i, from = 0, { d = 1.6, n = 2, p = 2.8 } = {}) {
    let end = -i * SA;
    while (end < from + TAU * n) end += TAU;
    const u = clamp((t - (T - d)) / d);
    return [lerp(from, end, 1 - Math.pow(1 - u, p)), u > 0 && u < 1 ? ((end - from) * p * Math.pow(1 - u, p - 1)) / d : 0];
  }
  /* where the middle of field i is on screen */
  const spot = (x, y, s, ang, i, r = 280) => {
    const a = -PI / 2 + ang + i * SA;
    return [x + Math.cos(a) * r * s, y + Math.sin(a) * r * s];
  };
  return { draw, turn, spot, plate, N, SA };
}
