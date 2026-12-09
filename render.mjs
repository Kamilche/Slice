// Offline renderer for world-slices-xl.html.
// usage: node render.mjs <outdir> [chunkFrames=150] [first=0] [last=2999]
// Renders each frame with window.renderAt-equivalent (__renderSync) at 2880x1620,
// reads pixels back, and pipes raw RGB into ffmpeg (vflip + lanczos to 1920x1080).
// Each chunk is written as a near-lossless intermediate; finished chunks are skipped on resume.
import { chromium } from '/home/user/tools/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const T = '/home/user/tools/node_modules/three';
const HTML = process.env.HTML || '/home/user/work/world-slices-xl.html';
const [,, outdir, CH = '150', F0 = '0', F1 = '2999'] = process.argv;
const W = 2880, H = 1620, FPS = 30;
fs.mkdirSync(outdir, { recursive: true });

async function openPage() {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, env: { ...process.env, DISPLAY: ':99' },
    args: ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-sandbox', '--js-flags=--max-old-space-size=8192'] });
  const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await pg.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', r => { const u = new URL(r.request().url()); r.fulfill({ path: T + u.pathname.replace('/npm/three@0.187.0', ''), contentType: 'application/javascript' }); });
  pg.on('pageerror', e => console.log('PAGEERROR', e.message));
  await pg.goto('file://' + HTML + '?render=1');
  await pg.waitForFunction('window.ready'); await pg.evaluate('window.ready');
  const gl = await pg.evaluate(() => { const c = document.querySelector('canvas'); const g = c.getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return { vendor: g.getParameter(e.UNMASKED_VENDOR_WEBGL), renderer: g.getParameter(e.UNMASKED_RENDERER_WEBGL), w: g.drawingBufferWidth, h: g.drawingBufferHeight }; });
  console.log('GL', JSON.stringify(gl));
  if (gl.w !== W || gl.h !== H) throw new Error('bad drawing buffer ' + gl.w + 'x' + gl.h);
  return { b, pg };
}

const grab = async (pg, t) => { const r = await pg.evaluate((t) => { window.__renderSync(t); return window.__grab(); }, t); return Buffer.from(r.b64, 'base64'); };

if (process.env.DETERMINISM) {
  const ts = process.env.DETERMINISM.split(',').map(Number);
  const crypto = await import('node:crypto');
  const h = async () => { const { b, pg } = await openPage(); const o = []; for (const t of ts) o.push(crypto.createHash('md5').update(await grab(pg, t)).digest('hex')); await b.close(); return o; };
  const a = await h(), c = await h();
  console.log('run1', a.join(' ')); console.log('run2', c.join(' ')); console.log(a.join() === c.join() ? 'DETERMINISTIC' : 'DIFFERENT');
  process.exit(0);
}

const N0 = +F0, N1 = +F1, C = +CH;
for (let s = N0; s <= N1; s += C) {
  const e = Math.min(N1, s + C - 1);
  const name = `${outdir}/chunk_${String(s).padStart(4, '0')}_${String(e).padStart(4, '0')}.mkv`;
  const tmp = name + '.part.mkv';
  if (fs.existsSync(name) || (fs.existsSync(tmp) && Date.now() - fs.statSync(tmp).mtimeMs < 120000)) { console.log('skip', name); continue; }
  const t0 = Date.now();
  const { b, pg } = await openPage();
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-vf', 'vflip,scale=1920:1080:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '4', '-pix_fmt', 'yuv444p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
  for (let f = s; f <= e; f++) {
    const buf = await grab(pg, f / FPS);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 10 === 0) console.log('frame', f, ((Date.now() - t0) / (f - s + 1) / 1000).toFixed(2) + 's/f');
  }
  ff.stdin.end(); await done; await b.close();
  fs.renameSync(tmp, name);
  console.log('chunk', name, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
console.log('ALL DONE');
