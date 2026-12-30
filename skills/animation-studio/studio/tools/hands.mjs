/* node tools/hands.mjs out.png [angle] : every gesture side by side, to choose from and to check */
import fs from 'fs';
import { createCanvas, setG, ell, fill, stroke, rr, at, PI, D2R, lg, rg, CX } from '../engine/core.mjs';
import { hand, GESTURES, joined, cupped } from '../engine/hand.mjs';
import { SKINS } from '../engine/body.mjs';
const out = process.argv[2] || 'hands.png',
  ang = (+process.argv[3] || -90) * D2R,
  sk = SKINS.clay,
  names = Object.keys(GESTURES),
  n = 6,
  cw = 300,
  ch = 330;
const holds = [
  [
    'hold: ball',
    {
      pose: 'offer',
      grip: {
        kind: 'ball',
        r: 34,
        draw: (x, y) => {
          const p = ell(x, y, 34);
          stroke(p, '#7a1f12', 5);
          fill(p, '#ff7a4a');
          fill(ell(x - 11, y - 12, 9, 6, -0.6), '#fff', 0.8);
        }
      }
    }
  ],
  [
    'hold: rod',
    {
      pose: 'offer',
      grip: {
        kind: 'rod',
        r: 12,
        draw: (x, y, z, a) =>
          at(x, y, a, 1, () => {
            const p = rr(-120, -12, 240, 24, 10);
            stroke(p, '#3a1f12', 5);
            fill(p, '#a8683a');
          })
      }
    }
  ],
  [
    'hold: pinch',
    {
      pose: 'pinch',
      grip: {
        kind: 'pinch',
        r: 12,
        draw: (x, y) => {
          const p = ell(x, y, 12);
          stroke(p, '#7a5a0a', 4);
          fill(p, '#ffd24a');
          fill(ell(x - 4, y - 4, 3), '#fff', 0.9);
        }
      }
    }
  ]
];
const all = [...names.map(k => [k, { pose: k }]), ...holds, ['joined', 'J'], ['cupped', 'C']],
  c = createCanvas(cw * n, ch * Math.ceil(all.length / n)),
  x = c.getContext('2d');
setG(x);
x.fillStyle = '#232044';
x.fillRect(0, 0, c.width, c.height);
all.forEach(([nm, sp], i) => {
  const X = ((i % n) + 0.5) * cw,
    Y = (Math.floor(i / n) + 0.5) * ch;
  at(X, Y, 0, 1, () => {
    fill(rr(-cw / 2 + 8, -ch / 2 + 8, cw - 16, ch - 16, 22), '#2f2b5a');
    x.fillStyle = '#ffe9c4';
    x.font = '26px Mukta600';
    x.textAlign = 'center';
    x.fillText(nm, 0, ch / 2 - 24);
  });
  at(X, Y + 62, 0, 1, () => {
    if (sp === 'J') joined(sk, 1, 20);
    else if (sp === 'C') at(0, -40, 0, 1, () => cupped(sk, 1, 0));
    else if (nm === 'thumbup') at(-70, -60, 0, 1, () => hand(sk, sp, 0, 1));
    else hand(sk, sp, ang, -1);
  });
});
fs.writeFileSync(out, c.toBuffer('image/png'));
console.log(out, c.width + 'x' + c.height);
