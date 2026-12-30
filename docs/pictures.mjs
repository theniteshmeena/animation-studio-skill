/* Draws the pictures of the README with the studio itself.
   node docs/pictures.mjs sheets                      hands, walk, light, joins, backgrounds
   SIZE=1600x640 node docs/pictures.mjs banner        the banner ; SIZE=1280x640 ... social      the link preview
   node docs/pictures.mjs person                      the 3D person in the street, after pictures3d.py person */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)),
  S = path.join(HERE, '../skills/animation-studio/studio/');
const K = await import(S + 'engine/core.mjs'),
  ST = await import(S + 'engine/stage.mjs'),
  B = await import(S + 'engine/body.mjs'),
  Hn = await import(S + 'engine/hand.mjs'),
  Wk = await import(S + 'engine/walk.mjs'),
  A = await import(S + 'engine/act.mjs'),
  L = await import(S + 'engine/light.mjs'),
  T = await import(S + 'engine/text.mjs'),
  PR = await import(S + 'engine/props.mjs');
const { createCanvas, setG, W, H, PI, TAU, fill, stroke, rr, at, lg, line, clip, ell, clamp, lerp } = K;
const save = (c, n, w = c.width, q = 88) => {
  const h = Math.round((c.height * w) / c.width),
    o = createCanvas(w, h),
    x = o.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, w, h);
  fs.writeFileSync(path.join(HERE, n), /jpg$/.test(n) ? o.toBuffer('image/jpeg', q) : o.toBuffer('image/png'));
  console.log(n, w + 'x' + h, Math.round(fs.statSync(path.join(HERE, n)).size / 1024) + ' KB');
};
const card = (x, y, w, h, c = '#2f2b5a') => fill(rr(x, y, w, h, 22), c);
const say = (s, x, y, z = 30, c = '#ffe9c4') => T.label(s, x, y, z, { font: 'Mukta600', fill: c, ink: null });
const what = process.argv[2] || 'sheets';

if (what === 'sheets') {
  const F = (await import(S + 'film/film.mjs')).default;
  await ST.load();
  {
    // the walk
    const c = createCanvas(2240, 880);
    setG(c.getContext('2d'));
    fill(rr(0, 0, 2240, 880, 0), lg(0, 0, 0, 880, '#2b3a78', '#4a5fa8'));
    fill(rr(0, 800, 2240, 80, 0), '#22305f');
    fill(rr(0, 798, 2240, 4, 0), '#ffe0a0', 0.7);
    const plan = Wk.walkPlan({ t1: 5, s: 0.66 });
    for (let i = 0; i < 8; i++) {
      const t = 1.12 + (1.12 * i) / 8,
        p = plan(t);
      Wk.walker({
        x: 150 + i * 268,
        y: 200,
        s: 0.66,
        t,
        ph: p.ph,
        L: p.L,
        S: p.S,
        pos: u => [plan(u).x, 0],
        head: A.calm(t, 3, { yaw: 54, ex: { smile: 0.9, open: 1 } })
      });
    }
    save(c, 'walk.png', 1400);
  }
  {
    // light, one layer at a time
    const c = createCanvas(4 * 560, 1000),
      x = c.getContext('2d'),
      steps = [
        ['1. pasted on', {}],
        ['2. + colour of the room', { amb: 1 }],
        ['3. + the lamp', { amb: 1, key: 1 }],
        ['4. + rim light', { amb: 1, key: 1, rim: 1 }]
      ];
    setG(x);
    fill(rr(0, 0, c.width, c.height, 0), '#1c1838');
    steps.forEach(([name, o], i) => {
      const f = createCanvas(W, H),
        C = { x: 560, y: 1080, z: 1.22, r: 0 },
        s = 0.86,
        hx = 430,
        hy = 868,
        ring = [170, 262],
        [px, py] = ST.onScreen(C, 1, hx + ring[0] * s, hy + (ring[1] + 126) * s);
      setG(f.getContext('2d'));
      ST.lampLit('street', C, 1, '#4e4c9c', px, py, 840, { k: o.key ? 1 : 0 });
      if (o.key) L.glow(px, py, 600, '#ffa640', 0.34);
      const near = {
        W: [112, 222],
        pref: 'd',
        ha: 0.62,
        pose: { pose: { base: 'fist', k: 'abs', P: [0.15, 0.55, -0.8] }, pitch: -0.1 }
      };
      ST.world(C, 1, () => K.blob(hx + 20, hy + 903 * s, 190, 24, '#0a0420', 0.55));
      K.actor(
        () =>
          ST.world(C, 1, () =>
            Wk.walker({
              x: hx,
              y: hy,
              s,
              t: 0.5,
              ph: 0.93,
              near,
              pos: u => [hx + u * 240, 0],
              between: () => PR.lantern(ring[0], ring[1], 1, 1.2, o.key ? 1 : 0, 0.05),
              head: A.calm(1.2, 4, { yaw: 50, ex: { smile: 0.9, open: 1, look: [0.3, 0.1] } })
            })
          ),
        {
          amb: o.amb && '#8e88d4',
          key: o.key && [px, py, 660, '#ffb04a', 1],
          rim: o.rim && [
            [-8, 3, '#ffcf8a', 0.85, 9],
            [7, -4, '#8a9cff', 0.7, 9]
          ]
        }
      );
      setG(x);
      x.save();
      x.beginPath();
      x.roundRect(i * 560 + 10, 10, 540, 900, 26);
      x.clip();
      x.imageSmoothingQuality = 'high';
      x.drawImage(f, 130, 420, 840, 1400, i * 560 + 10, 10, 540, 900);
      x.restore();
      say(name, i * 560 + 280, 956, 38, '#ffffff');
    });
    save(c, 'light.jpg', 1400);
  }
  {
    // the joins, caught in the middle
    const { JOINS } = await import(S + 'engine/joins.mjs'),
      a = F.draw(1.5, createCanvas(W, H), false),
      b = F.draw(14.3, createCanvas(W, H), false),
      at_ = {
        push: 0.47,
        whipL: 0.5,
        whipR: 0.4,
        whipU: 0.5,
        whipD: 0.42,
        flash: 0.3,
        soft: 0.5,
        wipe: 0.52,
        shatter: 0.42,
        burn: 0.5,
        portal: 0.46,
        water: 0.5
      },
      names = Object.keys(at_),
      w = 330,
      h = Math.round((w * 16) / 9),
      c = createCanvas(6 * (w + 20) + 20, 2 * (h + 78) + 20),
      x = c.getContext('2d');
    setG(x);
    fill(rr(0, 0, c.width, c.height, 0), '#1c1838');
    names.forEach((n, i) => {
      const f = createCanvas(W, H);
      setG(f.getContext('2d'));
      JOINS[n](a, b, at_[n]);
      setG(x);
      const X = 20 + (i % 6) * (w + 20),
        Y = 20 + Math.floor(i / 6) * (h + 78);
      x.save();
      x.beginPath();
      x.roundRect(X, Y, w, h, 18);
      x.clip();
      x.imageSmoothingQuality = 'high';
      x.drawImage(f, X, Y, w, h);
      x.restore();
      say(n, X + w / 2, Y + h + 34, 34, '#ffffff');
    });
    save(c, 'joins.jpg', 1400);
  }
  {
    // the painted places
    const names = ['street', 'room', 'door', 'bridge_night', 'bridge_day', 'starroad', 'peak'],
      w = 330,
      h = Math.round((w * 2300) / 1400),
      c = createCanvas(names.length * (w + 16) + 16, h + 32),
      x = c.getContext('2d');
    setG(x);
    fill(rr(0, 0, c.width, c.height, 0), '#1c1838');
    x.imageSmoothingQuality = 'high';
    names.forEach((n, i) => {
      const X = 16 + i * (w + 16);
      x.save();
      x.beginPath();
      x.roundRect(X, 16, w, h, 18);
      x.clip();
      x.drawImage(ST.IMG[n], X, 16, w, h);
      x.restore();
    });
    save(c, 'backgrounds.jpg', 1600, 90);
  }
} else if (what === 'person') {
  const { person, follow } = await import(S + 'engine/people.mjs');
  await ST.load('street');
  const c = createCanvas(W, H),
    [x, y] = follow('person', 'lamp', 0);
  setG(c.getContext('2d'));
  ST.lampLit('street', { x: 600, y: 1010, z: 1.28, r: 0 }, 1, '#4e4c9c', x, y, 950, { blur: 9 });
  L.glow(x, y, 640, '#ffa640', 0.4);
  L.motes(3.3, 26, { a: 0.6 });
  K.actor(() => person('person', 0), { shadow: [14, 10, 40, 0.4] });
  L.glow(x, y, 210, '#ffb84a', 0.35);
  ST.grade({});
  const part = createCanvas(1080, 810);
  part.getContext('2d').drawImage(c, 0, -180);
  save(part, 'person-3d.jpg', 1080, 90);
} else {
  await ST.load('starroad');
  const c = createCanvas(W, H),
    x = c.getContext('2d'),
    social = what === 'social',
    u = H / 640;
  setG(x);
  const C = ST.still,
    sx = W * (social ? 0.585 : 0.6),
    sy = 228 * u,
    im = ST.IMG.starroad,
    z = (W / 1400) * 1.0;
  x.drawImage(im, 0, -560 * z, 1400 * z, 2300 * z);
  ST.wash('#140c40', 0.3);
  L.night(2, 0.35);
  const g2 = x.createLinearGradient(0, 0, W * 0.62, 0);
  g2.addColorStop(0, 'rgba(14,8,44,.86)');
  g2.addColorStop(1, 'rgba(14,8,44,0)');
  x.fillStyle = g2;
  x.fillRect(0, 0, W, H);
  const PIN = { base: 'pinch', k: 'abs', P: [0.7, 0.1, 0.7], pitch: 0.1 },
    s = 1.16 * u,
    hx = W * (social ? 0.8 : 0.795),
    hy = 372 * u,
    ha = -2.05,
    spec = { pose: PIN, pitch: 0.1, grip: { kind: 'pinch', r: 13, k: 1 } },
    off = Hn.heldOffset(spec, ha, -1, 0.76 * s),
    Lf = { W: [(sx - off[0] - hx) / s, (sy - off[1] - hy) / s], ha, pref: 'l', pose: spec, still: 1 },
    t = 1.5;
  const draw = part =>
      B.mannequin({
        x: hx,
        y: hy,
        s,
        t,
        by: -14,
        part,
        L: Lf,
        R: { W: [150, 300], pose: 'rest', ha: 1.5, pref: 'o' },
        wind: [0.75, 0.25],
        head: A.calm(t, 8, { yaw: -26, pitch: 4, roll: -4, ex: { smile: 1, open: 1, o: 0.35, brow: 0.7, look: [-0.4, -0.1] } })
      }),
    lit = {
      amb: '#b2a8ea',
      key: [sx, sy, 640 * u, '#ffc04a', 1],
      rim: [
        [7, 4, '#ffd98a', 0.85, 9],
        [-6, -3, '#9a8cff', 0.7, 9]
      ]
    };
  L.rays(sx, sy, 620 * u, 26, 0.4, '#ffcf7a', 0.45, 0.5, 7);
  K.actor(() => draw(), lit);
  L.glow(sx, sy, 300 * u, '#ffb84a', 0.5);
  const { spark } = await import(S + 'film/shots.mjs').catch(() => ({}));
  if (spark) spark(sx, sy, 15 * u, t);
  K.actor(() => draw('arms'), { ...lit, id: 2, alpha: 0.6, soft: [sx, sy, 74 * u] });
  L.motes(3, 30, { a: 0.7 });
  const X = W * (social ? 0.052 : 0.045),
    big = (social ? 108 : 118) * u;
  T.label('Animation', X, 208 * u, big, { align: 'left', gold: true, width: 0.13 });
  T.label('Studio', X, 208 * u + big * 1.0, big, { align: 'left', gold: true, width: 0.13 });
  T.label('A film studio in code, for Claude.', X + 4, 208 * u + big * 1.86, 40 * u, {
    align: 'left',
    font: 'Mukta600',
    width: 0.14
  });
  T.label(
    'Hands that hold.  Feet that stay.  Light with a source.',
    X + 4,
    208 * u + big * 1.86 + 54 * u,
    (social ? 25.5 : 29) * u,
    { align: 'left', font: 'Mukta600', width: 0.14, fill: '#d8d0ff' }
  );
  ST.grade({ contrast: 0.14, bloom: 0.2, corners: 0.8 });
  save(c, what + '.jpg', W, 91);
}
process.exit(0);
