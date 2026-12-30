/* Finished frames side by side.   node tools/look.mjs out.png 6 0.5,1.2,3   (S=.34 size of each, JPG=1 for a jpg)
   With a number instead of a list it takes that many moments spread over the film:  node tools/look.mjs out.png 6 24 */
import fs from 'fs';
import { createCanvas, W, H } from '../engine/core.mjs';
import F from '../film/film.mjs';
const [, , out = 'look.png', cols = '6', q = '12'] = process.argv,
  n = +cols,
  s = +(process.env.S || 0.3),
  many = !q.includes(',') && Number.isInteger(+q) && +q > 1;
const L = many ? Array.from({ length: +q }, (_, i) => +(((i + 0.5) * F.length) / +q).toFixed(2)) : q.split(',').map(Number),
  w = Math.round(W * s),
  h = Math.round(H * s),
  o = createCanvas(w * n, h * Math.ceil(L.length / n)),
  O = o.getContext('2d'),
  c = createCanvas(W, H);
O.imageSmoothingQuality = 'high';
let ms = 0;
L.forEach((t, i) => {
  const a = Date.now();
  F.draw(t, c);
  ms += Date.now() - a;
  O.drawImage(c, (i % n) * w, Math.floor(i / n) * h, w, h);
});
fs.writeFileSync(out, process.env.JPG || /\.jpe?g$/.test(out) ? o.toBuffer('image/jpeg', 90) : o.toBuffer('image/png'));
console.log(out, 'seconds', L.join(' '), '| film', F.length, 's |', Math.round(ms / L.length), 'ms a frame');
process.exit(0);
