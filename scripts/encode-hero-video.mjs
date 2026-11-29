// Encodes the hero "Now playing" video from video-source/hero-source.mp4 into src/assets/video/.
//   npm run encode:hero
// Needs ffmpeg (macOS: `brew install ffmpeg`). Outputs, no audio, 4:5 crop, seamless loop:
//   hero.webm / hero.mp4         576x720  (<= 2.5 MB each)
//   hero-480.webm / hero-480.mp4 384x480  (<= 1.2 MB each, for phones)
//   hero-poster.avif / .jpg      the best single frame
// The footage's colors are never altered (no tint, no filters): brand color lives in the frame.
//
// Options (all optional): --src <file> --start <sec> --length <sec> --crop-y <px> --poster-at <sec>
//   start/length pick the section; the last 0.5s crossfades into the first frame so the loop is seamless.
//   crop-y is the top of the 4:5 crop inside the source frame (default: centered).
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync, existsSync, rmSync } from 'node:fs';
import sharp from 'sharp';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : d; };
const SRC = arg('src', 'video-source/hero-source.mp4');
const START = Number(arg('start', 18));      // strongest section of the 2025 session clip: sketch, needle, wipe
const LENGTH = Number(arg('length', 10.8));  // stops before the old end-card logo
const POSTER_AT = Number(arg('poster-at', 26)); // needle going in, tattoo clearly visible
const FADE = 0.5;
const OUT = 'src/assets/video';

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });
if (run('ffmpeg', ['-version']).status !== 0) {
  console.error('ffmpeg not found. Install it first (macOS: `brew install ffmpeg`), then run `npm run encode:hero` again.');
  process.exit(1);
}
if (!existsSync(SRC)) { console.error(`Source video not found: ${SRC}`); process.exit(1); }
mkdirSync(OUT, { recursive: true });

// Source geometry -> a 4:5 crop at full width.
const probe = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', SRC]).stdout.trim().split(',').map(Number);
const [sw, sh] = probe;
const cw = sw; // full width
const ch = Math.min(sh, Math.round((sw * 5) / 4 / 2) * 2);
const cropY = Number(arg('crop-y', Math.floor((sh - ch) / 2)));

// Seamless loop: out(u) = mix(tail(u), head(u), u/FADE) for u<FADE, then the middle. Length = LENGTH - FADE.
const X = FADE, L = LENGTH;
const graph = (w, h) => [
  `[0:v]trim=start=${START}:end=${START + L},setpts=PTS-STARTPTS,fps=30,crop=${cw}:${ch}:0:${cropY},scale=${w}:${h}:flags=lanczos,format=yuv420p,split=3[h0][m0][t0]`,
  `[h0]trim=0:${X},setpts=PTS-STARTPTS[h]`,
  `[m0]trim=${X}:${L - X},setpts=PTS-STARTPTS[m]`,
  `[t0]trim=${L - X}:${L},setpts=PTS-STARTPTS[t]`,
  `[t][h]blend=all_expr='A*(1-T/${X})+B*(T/${X})'[b]`,
  `[b][m]concat=n=2:v=1:a=0[v]`,
].join(';');

const size = (f) => statSync(f).size;
const mb = (n) => (n / 1048576).toFixed(2);

function encode({ name, w, h, limit }) {
  for (const kind of ['webm', 'mp4']) {
    const file = `${OUT}/${name}.${kind}`;
    let crf = kind === 'webm' ? 30 : 23;
    for (;;) {
      const codec = kind === 'webm'
        ? ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(crf), '-row-mt', '1', '-deadline', 'good', '-cpu-used', '1', '-pix_fmt', 'yuv420p']
        : ['-c:v', 'libx264', '-crf', String(crf), '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
      const r = run('ffmpeg', ['-v', 'error', '-y', '-i', SRC, '-filter_complex', graph(w, h), '-map', '[v]', '-an', ...codec, file]);
      if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
      if (size(file) <= limit || crf >= 52) break;
      crf += 2; // lower the quality before going over the size budget
    }
    console.log(`${file}  ${mb(size(file))} MB (crf ${crf}, limit ${mb(limit)} MB)${size(file) > limit ? '  OVER BUDGET' : ''}`);
  }
}

encode({ name: 'hero', w: 576, h: 720, limit: 2.5 * 1048576 });
encode({ name: 'hero-480', w: 384, h: 480, limit: 1.2 * 1048576 });

// Poster: the best single frame, same crop, no color changes.
const png = `${OUT}/.poster.png`;
const pr = run('ffmpeg', ['-v', 'error', '-y', '-ss', String(POSTER_AT), '-i', SRC, '-frames:v', '1', '-vf', `crop=${cw}:${ch}:0:${cropY},scale=576:720:flags=lanczos`, png]);
if (pr.status !== 0) { console.error(pr.stderr); process.exit(1); }
await sharp(png).avif({ quality: 52, effort: 6 }).toFile(`${OUT}/hero-poster.avif`);
await sharp(png).jpeg({ quality: 78, mozjpeg: true }).toFile(`${OUT}/hero-poster.jpg`);
rmSync(png);
for (const f of ['hero-poster.avif', 'hero-poster.jpg']) console.log(`${OUT}/${f}  ${mb(size(`${OUT}/${f}`))} MB`);
