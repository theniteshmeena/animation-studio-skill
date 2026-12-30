/* 3D people in a 2D shot: plays the pictures that studio3d renders (frames/<name>/0000.png ... and film.json).
   The pictures have a clear background, so plates, light, joins and words of this studio work with them. */
import fs from 'fs';
import { Image } from '@napi-rs/canvas';
import { g, W, H, ROOT, clamp, lerp } from './core.mjs';

const films = {},
  kept = new Map();
export function filmInfo(name) {
  if (!films[name]) {
    const f = `${ROOT}/frames/${name}/film.json`;
    if (!fs.existsSync(f)) throw new Error(`frames/${name} is missing. Render it with studio3d, then copy its folder to frames/.`);
    films[name] = JSON.parse(fs.readFileSync(f));
  }
  return films[name];
}
function picture(path) {
  let i = kept.get(path);
  if (!i) {
    i = new Image();
    i.src = fs.readFileSync(path);
    kept.set(path, i);
    if (kept.size > 6) kept.delete(kept.keys().next().value);
  }
  return i;
}
const place = (F, o) => {
  const h = H * (o.s ?? 1),
    w = (h * F.width) / F.height;
  return [(W - w) / 2 + (o.x || 0), (H - h) / 2 + (o.y || 0), w, h];
};
const frameAt = (F, t, loop) => (loop ? (((t * F.fps) % F.n) + F.n) % F.n : clamp(t * F.fps, 0, F.n - 1));

/* the picture of second t, over the whole frame. x, y move it in pixels, s scales it, a fades it, loop: true repeats it */
export function person(name, t, o = {}) {
  const F = filmInfo(name),
    i = Math.min(F.n - 1, Math.round(frameAt(F, t, o.loop))),
    q = g.globalAlpha;
  g.globalAlpha = q * (o.a ?? 1);
  g.imageSmoothingQuality = 'high';
  g.drawImage(picture(`${ROOT}/frames/${name}/${String(i).padStart(4, '0')}.png`), ...place(F, o));
  g.globalAlpha = q;
}
/* where a followed point (lamp, hand, eyes ...) is at second t, in pixels: for a glow, a spark or the light on a wall */
export function follow(name, point, t, o = {}) {
  const F = filmInfo(name),
    P = F.points?.[point];
  if (!P) throw new Error(`frames/${name} follows no point '${point}'. It has: ${Object.keys(F.points || {}).join(', ') || 'none, run kit/between.py'}`);
  const f = frameAt(F, t, o.loop),
    i = Math.floor(f),
    j = Math.min(F.n - 1, i + 1),
    [x, y, w, h] = place(F, o);
  return [x + lerp(P[i][0], P[j][0], f - i) * w, y + lerp(P[i][1], P[j][1], f - i) * h];
}
