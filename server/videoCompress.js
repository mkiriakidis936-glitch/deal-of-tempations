// 15.8.0 · Αυτόματη συμπίεση βίντεο στον server, για να μην πιάνουν τόσο χώρο.
// Κάθε βίντεο που ανεβαίνει (και όσα υπάρχουν ήδη, με το κουμπί του Admin) ξανακωδικοποιείται σε
// MP4 H.264 έως 1280px πλάτος, CRF 28, AAC 96k, faststart. Αν το αποτέλεσμα ΔΕΝ είναι μικρότερο, μένει το αρχικό.
// Το όνομα/URL ΔΕΝ αλλάζει (το .mov σερβίρεται ήδη ως video/mp4), άρα οι θέσεις του Admin μένουν σωστές.
// Το ffmpeg βρίσκεται: FFMPEG_PATH → ffmpeg-static → ffmpeg του συστήματος (nixpacks.toml / railpack.json).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const VIDEO_EXT = /\.(mp4|m4v|mov|webm)$/i;
let binPromise = null;

function tryRun(bin) {
  return new Promise((resolve) => {
    try {
      const p = spawn(bin, ['-version'], { stdio: 'ignore' });
      p.on('error', () => resolve(false));
      p.on('exit', (code) => resolve(code === 0));
    } catch { resolve(false); }
  });
}

export function findFfmpeg() {
  if (!binPromise) {
    binPromise = (async () => {
      const candidates = [];
      if (process.env.FFMPEG_PATH) candidates.push(process.env.FFMPEG_PATH);
      try { const m = await import('ffmpeg-static'); if (m.default && fs.existsSync(m.default)) candidates.push(m.default); } catch { /* δεν υπάρχει */ }
      candidates.push('ffmpeg');
      for (const c of candidates) if (await tryRun(c)) return c;
      return null;
    })();
  }
  return binPromise;
}

export const compressArgs = (src, dest) => [
  '-y', '-hide_banner', '-loglevel', 'error', '-i', src,
  '-map', '0:v:0', '-map', '0:a:0?',
  '-vf', "scale='min(1280,iw)':-2:flags=lanczos,fps='min(30,source_fps)'",
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
  '-c:a', 'aac', '-b:a', '96k', '-ac', '2',
  '-movflags', '+faststart', '-f', 'mp4', dest,
];

function run(bin, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
    const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('TIMEOUT')); }, timeoutMs);
    p.on('error', (e) => { clearTimeout(t); reject(e); });
    p.on('exit', (code) => { clearTimeout(t); code === 0 ? resolve() : reject(new Error(err || `ffmpeg ${code}`)); });
  });
}

// Μητρώο όσων έχουν ήδη συμπιεστεί (για να μη γίνονται ξανά και ξανά).
const markFile = (dir) => path.join(dir, '.compressed.json');
async function readMarks(dir) { try { return JSON.parse(await fsp.readFile(markFile(dir), 'utf8')); } catch { return {}; } }
async function writeMarks(dir, marks) { try { await fsp.writeFile(markFile(dir), JSON.stringify(marks)); } catch { /* αγνόησε */ } }

export async function compressVideoFile(dir, name, { timeoutMs = 20 * 60 * 1000 } = {}) {
  if (!VIDEO_EXT.test(name)) return { name, skipped: 'not-video' };
  const bin = await findFfmpeg();
  if (!bin) return { name, skipped: 'no-ffmpeg' };
  const marks = await readMarks(dir);
  if (marks[name]) return { name, skipped: 'done' };
  const src = path.join(dir, name);
  const tmp = path.join(dir, `.${name}.cmp.mp4`);
  const before = (await fsp.stat(src)).size;
  try {
    await run(bin, compressArgs(src, tmp), timeoutMs);
    const after = (await fsp.stat(tmp)).size;
    if (after > 0 && after < before * 0.95) await fsp.rename(tmp, src);
    else await fsp.rm(tmp, { force: true });
    const saved = after > 0 && after < before * 0.95 ? before - after : 0;
    marks[name] = { before, after: saved ? after : before, at: Date.now() };
    await writeMarks(dir, marks);
    return { name, before, after: saved ? after : before, saved };
  } catch (e) {
    await fsp.rm(tmp, { force: true });
    return { name, error: String(e.message || e).slice(0, 200) };
  }
}

// Μία-μία στο παρασκήνιο (να μη «γονατίζει» ο server την ώρα του παιχνιδιού).
const queue = [];
let running = false;
export const compressState = { pending: 0, current: '', done: 0, saved: 0, errors: 0, last: null };
export function enqueueCompress(dir, name) {
  if (!VIDEO_EXT.test(name) || queue.includes(name) || compressState.current === name) return;
  queue.push(name);
  compressState.pending = queue.length;
  if (!running) drain(dir);
}
async function drain(dir) {
  running = true;
  while (queue.length) {
    const name = queue.shift();
    compressState.pending = queue.length;
    compressState.current = name;
    try {
      if (fs.existsSync(path.join(dir, name))) {
        const r = await compressVideoFile(dir, name);
        compressState.last = r;
        if (r.error) compressState.errors += 1;
        else if (!r.skipped) { compressState.done += 1; compressState.saved += r.saved || 0; }
      }
    } catch { compressState.errors += 1; }
  }
  compressState.current = '';
  running = false;
}
