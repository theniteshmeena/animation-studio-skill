/* Parts of finished frames, enlarged: look at every hand and every face this way before a full render.
   node tools/crop.mjs out.png 1.2@300,900,420,420 3@100,200,500,500      (second@x,y,width,height ; HH=900 height of the result, NW=1 without words) */
import fs from 'fs';
import { createCanvas, W, H } from '../engine/core.mjs';
import F from '../film/film.mjs';
const [, , out, ...Q] = process.argv,
  HH = +(process.env.HH || 900),
  im = Q.map(q => {
    const [t, x, y, w, h] = q.split(/[@,]/).map(Number),
      c = createCanvas(W, H);
    F.draw(t, c, !process.env.NW);
    return [c, x, y, w, h];
  });
const o = createCanvas(
    im.reduce((a, i) => a + Math.round((i[3] * HH) / i[4]), 0),
    HH
  ),
  O = o.getContext('2d');
O.imageSmoothingQuality = 'high';
let X = 0;
for (const [c, x, y, w, h] of im) {
  const ww = Math.round((w * HH) / h);
  O.drawImage(c, x, y, w, h, X, 0, ww, HH);
  X += ww;
}
fs.writeFileSync(out, o.toBuffer('image/png'));
process.exit(0);
