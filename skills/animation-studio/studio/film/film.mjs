/* The film: order of the shots, joins, effects over them, words. This demo shows one principle per shot.
   Replace the shots with your own; the tools in ../tools read this file. */
import { W, H, CX, clamp, PI, ease, E } from '../engine/core.mjs';
import { film } from '../engine/film.mjs';
import { load } from '../engine/stage.mjs';
import { sparks, streaks, wave, flare, sweep, star } from '../engine/light.mjs';
import { popper, speedLines, split, shake } from '../engine/fx.mjs';
import { knock } from '../engine/act.mjs';
import * as S from './shots.mjs';

await load('street', 'starroad', 'peak', 'bridge_night', 'bridge_day');

const at = { walk: 0, pick: 3.4, bowl: 6.5, spin: 8.9, dawn: 12.0 },
  length = 16;
const PICK = at.pick + S.T.pinch,
  STOP = at.spin + S.T.stop,
  RISE = at.dawn + S.T.rise; // the moments that land

export default film({
  length,
  shots: [
    { at: at.walk, name: 'walk', draw: S.walk },
    { at: at.pick, name: 'pick', draw: S.pick, join: 'whipL', d: 0.3 },
    { at: at.bowl, name: 'bowl', draw: S.bowl, join: 'push', d: 0.34, c: S.STAR_REST },
    { at: at.spin, name: 'spin', draw: S.spin, join: 'portal', d: 0.5 },
    { at: at.dawn, name: 'dawn', draw: S.dawn, join: 'flash', d: 0.34 }
  ],
  over(T, shots) {
    const end = i => shots[i + 1]?.at ?? length; // no effect may outlive its shot
    if (T < end(1)) {
      const [x, y] = S.STAR_HIGH;
      streaks(T - PICK, x, y, 420, 22, '#ffe08a', 0.36, 4, 6);
      wave(T - PICK, x, y, 620, '#ffd35c', 0.9, 22);
    }
    if (T > at.spin && T < end(3)) {
      const u = T - STOP;
      streaks(u, CX, H * 0.53, 900, 34, '#ffe08a', 0.44, 8, 9);
      wave(u, CX, H * 0.53, 1100, '#ffe08a', 1, 36);
      sparks(u, CX, H * 0.275, { n: 34, T: 0.9, sp: 1200, c: '#ffd35c', r: 7, g: 900, dir: PI / 2, arc: 2.8, seed: 9 });
      speedLines(T, 0.34 * ease(T, at.spin + 0.3, at.spin + 0.6) * (1 - ease(T, STOP - 0.9, STOP - 0.5)), CX, H * 0.53, '#ffe9c0');
    }
    if (T > at.dawn) {
      const u = T - RISE,
        [x, y] = S.STAR_UP;
      flare(x, y, 0.85 * Math.max(0, 1 - Math.abs(u - 0.08) / 0.9), '#ffd98a', 1);
      streaks(u, x, y, 1200, 44, '#ffe9b0', 0.5, 12, 10);
      sweep(u - 0.35, 0.9, 0.5);
      popper(u - 0.25, -20, H * 0.84, -PI / 2 + 0.42, 60);
      popper(u - 0.25, W + 20, H * 0.84, -PI / 2 - 0.42, 60);
      const d = u >= 0 && u < 0.2 ? 10 * (1 - u / 0.2) ** 2 : 0;
      split(d);
    }
    shake(
      knock(T, [
        [PICK, 5, 0.22],
        [STOP, 9, 0.3],
        [RISE, 16, 0.5]
      ])
    );
  },
  captionStyle: { y: H * 0.168 }, // up in the sky: the feet and hands stay free
  captions: [
    { from: 0.35, to: 3.0, text: 'Every step / is *planted.*' },
    { from: 3.75, to: 6.2, text: 'Every finger / really *holds.*' },
    { from: 6.8, to: 8.6, text: 'Light has / a *source.*' },
    { from: 9.3, to: 11.7, text: 'Speed has / *weight.*' },
    { from: 13.0, to: 16.5, text: 'Now make / *your film.*' }
  ]
});
