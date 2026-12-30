/* Words on the picture: captions that arrive word by word, golden key words, plates. Latin and Devanagari letters both work. */
import {
  createCanvas,
  g,
  W,
  H,
  U,
  CX,
  PI,
  clamp,
  lerp,
  E,
  ease,
  prog,
  A,
  fill,
  stroke,
  lg,
  rr,
  poly,
  rng,
  layer
} from './core.mjs';

const ruler = createCanvas(8, 8).getContext('2d');
export const textWidth = (s, size, font = 'Mukta800') => {
  ruler.font = `${size}px ${font}`;
  return ruler.measureText(s).width;
};
export const GOLD = (y, h) => lg(0, y - h * 0.55, 0, y + h * 0.45, '#fffbe0', '#ffdc6e', '#f0991f');
/* one word or line with an outline and a soft shadow. o: {font, fill, ink, s scale, a, rot, shine 0..1, gold} */
export function label(s, x, y, size, o = {}) {
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  if (o.s != null) g.scale(o.s, o.s);
  g.globalAlpha *= o.a ?? 1;
  g.font = `${size}px ${o.font || 'Mukta800'}`;
  g.textAlign = o.align || 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  if (o.ink !== null) {
    if (o.shadow !== 0) {
      g.shadowColor = 'rgba(24,4,24,.70)';
      g.shadowBlur = size * 0.26;
      g.shadowOffsetY = size * 0.07;
    }
    g.strokeStyle = o.ink || (o.gold ? '#4a0c1a' : '#22091f');
    g.lineWidth = size * (o.width ?? 0.185);
    g.strokeText(s, 0, 0);
    g.shadowColor = 'transparent';
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
  }
  if (o.gold) {
    g.strokeStyle = '#8a2f0c';
    g.lineWidth = size * 0.07;
    g.strokeText(s, 0, 0);
    g.fillStyle = GOLD(0, size);
  } else g.fillStyle = o.fill || '#ffffff';
  g.fillText(s, 0, 0);
  if (o.shine > 0 && o.shine < 1) {
    const w = g.measureText(s).width,
      sx = lerp(-w / 2 - 80, w / 2 + 80, o.shine);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = lg(sx - 46, 0, sx + 46, 18, 'rgba(255,255,255,0)', 'rgba(255,255,255,.85)', 'rgba(255,255,255,0)');
    g.fillText(s, 0, 0);
  }
  g.restore();
}
/* ---------- captions ----------
   list: [{ from, to, text: 'Every *hand* / is real', times: [..] }]  "/" = new row, *word* = golden key word.
   times = the second each word appears; without them the words are spread over the first 60 percent of the caption.
   Keep the block inside the safe area: on a 1080x1920 phone frame between y 250 and y 1600. */
export function prepare(list, o = {}) {
  const out = list.map(c => {
    const rows = c.text.split('/').map(r =>
        r
          .trim()
          .split(/\s+/)
          .map(w => ({ s: w.replace(/\*/g, ''), key: /\*/.test(w) }))
      ),
      all = rows.flat(),
      n = all.length;
    all.forEach((w, i) => {
      w.t = c.times?.[i] ?? c.from + ((c.to - c.from) * 0.6 * i) / n;
    });
    return { ...o, ...c, rows };
  });
  out.forEach((c, i) => {
    const n = out[i + 1];
    c.end = Math.min(c.to, n ? n.from - 0.1 : 1e9);
  });
  return out;
}
export function captions(T, list) {
  for (const c of list) {
    if (T < c.from - 0.06 || T > c.end + 0.12) continue;
    const out = 1 - ease(T, c.end - 0.02, c.end + 0.12, 'i'),
      size = (c.size || 94) * U,
      lh = size * 1.22,
      y0 = c.y ?? H * 0.73,
      n = c.rows.length;
    c.rows.forEach((row, ri) => {
      const ws = row.map(w => textWidth(w.s, w.key ? size * 1.1 : size)),
        sp = size * 0.25,
        tot = ws.reduce((p, q) => p + q + sp, -sp),
        fit = Math.min(1, (W * 0.87) / tot),
        y = y0 + (ri - (n - 1) / 2) * lh;
      let x = CX - (tot * fit) / 2;
      row.forEach((w, i) => {
        const k = prog(T, w.t - 0.05, w.t + 0.17),
          s = (w.key ? size * 1.1 : size) * fit;
        if (k > 0)
          label(w.s, x + (ws[i] * fit) / 2, y + (1 - E.o(k)) * 24 * U, s, {
            s: 0.8 + 0.2 * E.back(k),
            a: E.o(clamp(k * 1.7)) * out,
            gold: w.key,
            shine: w.key ? prog(T, w.t + 0.12, w.t + 0.62) : 0
          });
        x += (ws[i] + sp) * fit;
      });
    });
  }
}
/* a line on a strip of torn paper, slightly turned: for notes and place names */
export function paper(T, from, to, text, o = {}) {
  if (T < from || T > to) return;
  const k = ease(T, from, from + 0.2, 'o'),
    out = 1 - ease(T, to - 0.1, to, 'i'),
    size = (o.size || 56) * U,
    w = textWidth(text, size, 'Mukta600'),
    hh = size * 1.34,
    r = rng(Math.round(from * 100) + 3),
    x0 = -w / 2 - size * 0.5,
    x1 = w / 2 + size * 0.5,
    pts = [],
    n = Math.ceil((x1 - x0) / 26);
  g.save();
  g.globalAlpha *= k * out;
  g.translate(o.x ?? CX, (o.y ?? H * 0.78) + (1 - k) * 22);
  g.rotate(o.rot ?? -0.012);
  for (let i = 0; i <= n; i++) pts.push([lerp(x0, x1, i / n), -hh * 0.55 + (r() - 0.5) * 5]);
  for (let i = 0; i < 4; i++) pts.push([x1 + (r() - 0.3) * 8, -hh * 0.55 + (hh * (i + 1)) / 5]);
  for (let i = n; i >= 0; i--) pts.push([lerp(x0, x1, i / n), hh * 0.47 + (r() - 0.5) * 5]);
  for (let i = 3; i >= 0; i--) pts.push([x0 - (r() - 0.3) * 8, -hh * 0.55 + (hh * (i + 1)) / 5]);
  const p = poly(pts);
  g.shadowColor = 'rgba(10,4,20,.55)';
  g.shadowBlur = 16;
  g.shadowOffsetY = 6;
  fill(p, '#fbf1da');
  g.shadowColor = 'transparent';
  stroke(p, '#d9c49a', 2, 0.9);
  g.font = `${size}px Mukta600`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#2a1420';
  g.fillText(text, 0, 0);
  g.restore();
}
/* a soft dark band under captions on a bright picture. Draw it before the words, never over them */
export function band(y0, y1, a = 0.4, c = '#180822') {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = lg(0, y0, 0, y1, [0, A(c, 0)], [0.35, A(c, a)], [0.65, A(c, a)], [1, A(c, 0)]);
  g.fillRect(0, y0, W, y1 - y0);
  g.restore();
}
