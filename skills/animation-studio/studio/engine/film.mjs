/* Puts shots together: which one is on, which join is running, the effects over them, the grade, the words. */
import { createCanvas, g, setG, W, H, FPS, clamp, raw } from './core.mjs';
import { JOINS } from './joins.mjs';
import { grade } from './stage.mjs';
import { prepare, captions } from './text.mjs';

/* film({
     length,                          seconds
     shots: [{ at, draw(t, T), join: 'whipL', d: .28, c: [x, y], name }],
                                      at = second of the cut, t = seconds since that cut, T = second of the film.
                                      join = how this shot takes over from the one before; it lies around `at`.
     over(T, shots),                  effects over shots and joins. Stop each one before its shot ends, or it spills into the next.
     captions: [{from, to, text}],    see text.mjs
     words(T),                        anything else that must stay sharp and unshaken
     grade: {contrast, bloom, corners}
   }) */
export function film(o) {
  const S = o.shots.map(s => ({ join: 'cut', ...s, d: s.join && s.join !== 'cut' ? (s.d ?? 0.28) : 0 })),
    caps = prepare(o.captions || [], o.captionStyle),
    cv = [createCanvas(W, H), createCanvas(W, H)];
  const clean = x => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.filter = 'none';
    x.shadowColor = 'transparent';
    x.shadowBlur = 0;
  };
  const into = (c, fn) => {
    const old = g,
      x = c.getContext('2d');
    clean(x);
    setG(x);
    x.fillStyle = '#000';
    x.fillRect(0, 0, W, H);
    x.save();
    try {
      fn();
    } finally {
      x.restore();
      clean(x);
      setG(old);
    }
    return c;
  };
  const show = (s, T) => s.draw(T - s.at, T);
  function picture(T) {
    let i = 0;
    while (i < S.length - 1 && T >= S[i + 1].at) i++;
    const now = S[i],
      next = S[i + 1];
    let a = null,
      b = null;
    if (next && next.d && T > next.at - next.d / 2) {
      a = now;
      b = next;
    } else if (i && now.d && T < now.at + now.d / 2) {
      a = S[i - 1];
      b = now;
    }
    if (!b) {
      g.save();
      show(now, T);
      g.restore();
      return;
    }
    const k = clamp((T - (b.at - b.d / 2)) / b.d),
      A = into(cv[0], () => show(a, T)),
      B = into(cv[1], () => show(b, T));
    g.save();
    JOINS[b.join](A, B, k, b.c);
    g.restore();
  }
  function frame(T) {
    picture(T);
    if (o.over) raw(() => o.over(T, S));
    if (o.grade !== false) grade(o.grade || {});
  }
  function words(T) {
    raw(() => {
      captions(T, caps);
      if (o.words) o.words(T);
    });
  }
  /* one finished picture on a canvas of its own */
  function draw(T, c = createCanvas(W, H), withWords = true) {
    const x = c.getContext('2d'),
      old = g;
    clean(x);
    setG(x);
    x.fillStyle = '#000';
    x.fillRect(0, 0, W, H);
    frame(T);
    clean(x);
    if (withWords) words(T);
    clean(x);
    setG(old);
    return c;
  }
  return { length: o.length, shots: S, frames: Math.round(o.length * FPS), picture, frame, words, draw, clean };
}
