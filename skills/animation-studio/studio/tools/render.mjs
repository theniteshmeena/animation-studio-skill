/* The film as one mp4 per shot.   node tools/render.mjs [folder] [shot numbers: 0,3,4]
   Run it twice at the same time to use two cores (a third worker needs more than 8 GB). Finished shots are skipped:
   to redo one, delete its file. A join lives in the file of the shot BEFORE it.
   DRAFT=1 half size and quick ; CLIP=2.5,4 only these seconds, as clip.mp4 */
import fs from 'fs';
import { spawn } from 'child_process';
import { createCanvas, W, H, FPS } from '../engine/core.mjs';
import F from '../film/film.mjs';
const [, , dir = 'seg', only = ''] = process.argv,
  draft = !!process.env.DRAFT,
  N = F.frames,
  a = createCanvas(W, H),
  c = createCanvas(W, H);
fs.mkdirSync(dir, { recursive: true });
/* files start just after a join has ended */
const cuts = [0, ...F.shots.slice(1).map(s => Math.round((s.at + s.d / 2) * FPS) + (s.d ? 1 : 0)), N];
/* fast joins get two moments per frame, which reads as motion blur */
const fast = t => (F.shots.some(s => /whip/.test(s.join) && Math.abs(t - s.at) < s.d / 2 + 0.02) ? 2 : 1);
async function part(f0, f1, out) {
  const tmp = out.replace(/\.mp4$/, '.part.mp4'),
    scale = draft ? `scale=${Math.round(W / 4) * 2}:${Math.round(H / 4) * 2}:flags=area,` : '';
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${W}x${H}`,
      '-r',
      `${FPS}`,
      '-i',
      '-',
      '-vf',
      scale + 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v',
      'libx264',
      '-preset',
      draft ? 'veryfast' : 'medium',
      '-crf',
      draft ? '23' : '17',
      '-profile:v',
      'high',
      '-g',
      `${FPS}`,
      '-bf',
      '2',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-video_track_timescale',
      '30000',
      tmp
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );
  const t0 = Date.now(),
    x = a.getContext('2d');
  for (let f = f0; f < f1; f++) {
    const T = f / FPS,
      n = draft ? 1 : fast(T);
    F.clean(x);
    if (n === 1) F.draw(T, a);
    else {
      for (let k = 0; k < n; k++) {
        F.draw(Math.max(0, T + ((k + 0.5) / n - 0.5) / FPS / 2), c);
        F.clean(x);
        x.globalAlpha = 1 / (k + 1);
        x.drawImage(c, 0, 0);
      }
      F.clean(x);
    }
    if (!ff.stdin.write(Buffer.from(a.data()))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  if (code) throw new Error('ffmpeg stopped with ' + code + ' on ' + out);
  fs.renameSync(tmp, out);
  console.log(out, f1 - f0, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
if (process.env.CLIP) {
  const [p, q] = process.env.CLIP.split(',').map(Number);
  await part(Math.round(p * FPS), Math.round(q * FPS), dir + '/clip.mp4');
} else {
  const want = only ? only.split(',').map(Number) : null;
  for (let s = 0; s < cuts.length - 1; s++) {
    if (want && !want.includes(s)) continue;
    const out = `${dir}/s${String(s).padStart(2, '0')}.mp4`,
      claim = out + '.claim';
    if (fs.existsSync(out)) continue;
    try {
      fs.closeSync(fs.openSync(claim, 'wx'));
    } catch {
      continue;
    }
    try {
      await part(cuts[s], cuts[s + 1], out);
    } finally {
      fs.rmSync(claim, { force: true });
    }
  }
}
process.exit(0);
