import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import express from 'express';
import { requireAdmin } from './auth.js';
import { query } from './db.js';
import { validateContent } from './upload-validate.js';
import { enqueueCompress, compressState, findFfmpeg } from './videoCompress.js'; // 15.8.0
import { spawn } from 'node:child_process'; // 32.9.4 · ελαφριές εκδόσεις φωτογραφιών
import { Zip, ZipPassThrough } from 'fflate'; // 32.9.4 · όλα τα media σε zip με τα σωστά ονόματα

// Railway: prefer the mounted Volume path so uploads survive deployments.
const volumeRoot = process.env.RAILWAY_VOLUME_MOUNT_PATH;
const defaultUploadDir = volumeRoot ? path.join(volumeRoot, 'uploads') : path.join(import.meta.dirname, '..', 'uploads');
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || defaultUploadDir);
const PRIVATE_UPLOAD_DIR = path.join(UPLOAD_DIR, '.private');
fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });
export const MAX_MB = Number(process.env.MAX_UPLOAD_MB) || 5120; // 5GB ανά αρχείο (όσο και ο χώρος του Railway)
import { diskOf } from './storage.js';
const MAX_BYTES = MAX_MB * 1024 * 1024;
const KINDS = {
  '.jpg': 'image', '.jpeg': 'image', '.png': 'image', '.webp': 'image', '.gif': 'image', '.avif': 'image', '.svg': 'graphic',
  '.mp3': 'audio', '.wav': 'audio', '.ogg': 'audio', '.m4a': 'audio', '.aac': 'audio',
};
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
// Καθαρισμός ημιτελών ανεβασμάτων (.part) από προηγούμενο crash/restart.
// Κανένα βίντεο πουθενά (απόφαση του χρήστη): κάθε .mp4/.m4v/.mov/.webm σβήνεται οριστικά σε κάθε εκκίνηση.
// 5.0 · Χωρίς εξαιρέσεις: τα «Βίντεο 4.0» αφαιρέθηκαν.
const VIDEO_FILE = /\.(mp4|m4v|mov|webm)$/i;
const blockedVideo = (n) => VIDEO_FILE.test(n); // 5.0 · κανένα βίντεο (ούτε τα «Βίντεο 4.0»)
for (const dir of [UPLOAD_DIR, PRIVATE_UPLOAD_DIR]) {
  try { for (const n of fs.readdirSync(dir)) if (n.endsWith('.part') || blockedVideo(n)) fs.rmSync(path.join(dir, n), { force: true }); } catch { /* ignore */ }
}

const slugOf = (base) => base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
const kindOf = (name) => KINDS[path.extname(name).toLowerCase()];

// 32.9.4 · Ελαφριές εκδόσεις: /media/<αρχείο>?w=1080 (κινητά) ή ?w=1920 (TV/Tablet). Φτιάχνονται μία φορά με
// ffmpeg και μένουν στο .v/<w>/· αν κάτι αποτύχει, σερβίρεται το αρχικό αρχείο (τίποτα δεν χαλάει).
export const VARIANT_WIDTHS = new Set([720, 1080, 1920]);
const VARIANT_IMG = /\.(jpe?g|png|webp)$/i;
const variantJobs = new Map();
export const variantArgs = (src, dest, w) => ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-vf', `scale='min(${w},iw)':-2:flags=lanczos`, ...(/\.png$/i.test(dest) ? [] : ['-q:v', '3']), '-frames:v', '1', dest];
async function makeVariant(name, w) {
  const src = path.join(UPLOAD_DIR, name);
  const ext = /\.png$/i.test(name) ? '.png' : '.jpg';
  const dir = path.join(UPLOAD_DIR, '.v', String(w));
  const dest = path.join(dir, `${name}${ext}`);
  if (fs.existsSync(dest)) return dest;
  const key = `${w}/${name}`;
  if (!variantJobs.has(key)) {
    variantJobs.set(key, (async () => {
      const bin = await findFfmpeg();
      if (!bin || !fs.existsSync(src)) return '';
      await fsp.mkdir(dir, { recursive: true });
      const tmp = `${dest}.part${ext}`;
      await new Promise((resolve, reject) => {
        const p = spawn(bin, variantArgs(src, tmp, w), { stdio: 'ignore' });
        const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('TIMEOUT')); }, 60000);
        p.on('error', (e) => { clearTimeout(t); reject(e); });
        p.on('exit', (code) => { clearTimeout(t); code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`)); });
      });
      const [a, b] = await Promise.all([fsp.stat(src), fsp.stat(tmp)]);
      if (b.size >= a.size) { await fsp.rm(tmp, { force: true }); await fsp.copyFile(src, dest); } else await fsp.rename(tmp, dest);
      return dest;
    })().catch(() => '').finally(() => variantJobs.delete(key)));
  }
  return variantJobs.get(key);
}
// Σβήνεται η φωτογραφία → σβήνονται και οι ελαφριές εκδόσεις της (αλλιώς πιάνουν χώρο και σερβίρονται ακόμα).
export const removeVariants = (name) => (VARIANT_IMG.test(name) ? Promise.all([...VARIANT_WIDTHS].map((w) => fsp.rm(path.join(UPLOAD_DIR, '.v', String(w), `${name}${/\.png$/i.test(name) ? '.png' : '.jpg'}`), { force: true }))) : Promise.resolve());
const imageVariant = async (req, res, next) => {
  const w = Number(req.query.w);
  const name = path.basename(decodeURIComponent(req.path || ''));
  if (!VARIANT_WIDTHS.has(w) || !VARIANT_IMG.test(name) || name.startsWith('.') || name.startsWith('published-')) return next();
  try {
    const file = await makeVariant(name, w);
    if (!file) return next();
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // 33.1.1 · ο φάκελος .v ξεκινά με τελεία: χωρίς dotfiles:'allow' το Express απαντούσε 404 (σπασμένες φωτογραφίες).
    // Αν κάτι αποτύχει, σερβίρεται το αρχικό αρχείο.
    return res.sendFile(path.resolve(file), { dotfiles: 'allow' }, (err) => { if (err && !res.headersSent) { res.removeHeader('Cache-Control'); next(); } });
  } catch { return next(); }
};

// Δημόσιο: σερβίρει τα αρχεία (Range requests για seek στα βίντεο). Τα ονόματα είναι μοναδικά => μόνιμο cache.
export const mediaStatic = [
  (req, res, next) => (blockedVideo(req.path) ? res.status(404).end() : next()), // κανένα βίντεο
  imageVariant, // 32.9.4
  express.static(UPLOAD_DIR, {
    index: false,
    dotfiles: 'ignore',
    maxAge: '30d',
    immutable: true,
    setHeaders: (res, file) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      // MOV/M4V του iPhone είναι ίδιο format με το MP4· ως video/mp4 παίζουν και σε Chrome, Android και Smart TV.
      if (/\.(mov|m4v)$/i.test(file)) res.setHeader('Content-Type', 'video/mp4');
      if (/\.svg$/i.test(file)) res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
      if (path.basename(file).startsWith('published-')) res.setHeader('Cache-Control', 'no-store, max-age=0');
    },
  }),
  (_req, res) => res.status(404).end(),
];

export function mediaRoutes() {
  const r = express.Router();

  // 32.9.4 · ⬇ Όλα τα media σε zip με τα ονόματα των θέσεων (Admin). Σώμα: { files: [{ url: '/media/…', name: 'wheel_souvla.jpg' }] }
  r.post('/export-named', requireAdmin, express.json({ limit: '2mb' }), async (req, res) => {
    const list = Array.isArray(req.body?.files) ? req.body.files.slice(0, 3000) : [];
    const seen = new Set();
    const items = [];
    for (const f of list) {
      const file = path.basename(String(f?.url || '').split('?')[0]);
      let name = path.basename(String(f?.name || '')).replace(/[^\w.\-]+/g, '_');
      if (!file || !name || file.startsWith('.') || !String(f.url).startsWith('/media/')) continue;
      const src = path.join(UPLOAD_DIR, file);
      if (!fs.existsSync(src)) continue;
      const ext = path.extname(file).toLowerCase();
      name = name.replace(/\.[a-z0-9]+$/i, '') + ext; // η πραγματική κατάληξη του αρχείου
      if (seen.has(name)) continue;
      seen.add(name); items.push({ src, name });
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="DEAL_OF_TEMPATIONS_MEDIA.zip"');
    const zip = new Zip((err, chunk, final) => { if (err) { res.destroy(err); return; } res.write(Buffer.from(chunk)); if (final) res.end(); });
    try {
      for (const it of items) {
        const entry = new ZipPassThrough(it.name);
        zip.add(entry);
        await new Promise((resolve, reject) => {
          const rs = fs.createReadStream(it.src);
          rs.on('data', (d) => entry.push(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)));
          rs.on('end', () => { entry.push(new Uint8Array(0), true); resolve(); });
          rs.on('error', reject);
        });
      }
      zip.end();
    } catch (err) { res.destroy(err); }
  });

  // Public feedback photo upload: image-only, strict size limit, random filename.
  const publicUploads = new Map();
  r.post('/public-image', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const nowTs = Date.now();
    let bucket = publicUploads.get(ip);
    if (!bucket || nowTs - bucket.startedAt >= 3600_000) { bucket = { startedAt: nowTs, count: 0 }; publicUploads.set(ip, bucket); }
    if (bucket.count >= 20) return res.status(429).json({ error: 'Πολλά ανεβάσματα. Δοκίμασε ξανά αργότερα.' });
    bucket.count += 1;
    if (publicUploads.size > 5000) for (const [k, v] of publicUploads) if (nowTs - v.startedAt >= 3600_000) publicUploads.delete(k);
    const original = path.basename(String(req.query.name || 'photo'));
    const ext = path.extname(original).toLowerCase();
    const allowed = new Set(['.jpg', '.jpeg', '.png', '.webp']);
    if (!allowed.has(ext)) return res.status(415).json({ error: 'Επιτρέπονται μόνο JPG, PNG και WEBP.' });
    const limit = 8 * 1024 * 1024;
    if (Number(req.headers['content-length'] || 0) > limit) return res.status(413).json({ error: 'Η φωτογραφία πρέπει να είναι έως 8MB.' });
    const name = `public-${Date.now().toString(36)}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const tmp = path.join(UPLOAD_DIR, `.${name}.part`);
    let size = 0;
    const counter = new Transform({ transform(chunk, _enc, cb) { size += chunk.length; size > limit ? cb(new Error('TOO_BIG')) : cb(null, chunk); } });
    try {
      await pipeline(req, counter, fs.createWriteStream(tmp));
      if (!size) throw new Error('EMPTY');
      // το περιεχόμενο πρέπει να είναι πραγματικά εικόνα (όχι απλώς όνομα .jpg)
      const fh = await fsp.open(tmp, 'r');
      const head = Buffer.alloc(12);
      await fh.read(head, 0, 12, 0);
      await fh.close();
      const isJpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      const isPng = head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const isWebp = head.subarray(0, 4).toString() === 'RIFF' && head.subarray(8, 12).toString() === 'WEBP';
      if (!(isJpg || isPng || isWebp)) throw new Error('BAD_TYPE');
      await fsp.rename(tmp, path.join(UPLOAD_DIR, name));
      return res.json({ url: `/media/${name}`, name, size, kind: 'image' });
    } catch (e) {
      await fsp.rm(tmp, { force: true });
      if (e.message === 'TOO_BIG') return res.status(413).json({ error: 'Η φωτογραφία πρέπει να είναι έως 8MB.' });
      if (e.message === 'BAD_TYPE') return res.status(415).json({ error: 'Το αρχείο δεν είναι έγκυρη εικόνα.' });
      if (e.message === 'EMPTY') return res.status(400).json({ error: 'Το αρχείο είναι κενό.' });
      return res.status(400).json({ error: 'Η μεταφόρτωση απέτυχε.' });
    }
  });

  // POST /api/media/upload?name=photo.jpg  — raw body (octet-stream), μόνο admin
  r.post('/upload', requireAdmin, async (req, res) => {
    const original = path.basename(String(req.query.name || ''));
    const ext = path.extname(original).toLowerCase();
    const kind = KINDS[ext];
    if (!kind) return res.status(415).json({ error: 'Μη υποστηριζόμενος τύπος. Επιτρέπονται: JPG, PNG, WEBP, GIF, AVIF, SVG, MP3, WAV, OGG, M4A, AAC.' });
    if (Number(req.headers['content-length'] || 0) > MAX_BYTES) return res.status(413).json({ error: `Το αρχείο ξεπερνά τα ${MAX_MB}MB.` });

    const name = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}-${slugOf(path.basename(original, ext))}${ext}`;
    const tmp = path.join(UPLOAD_DIR, `.${name}.part`);
    let size = 0;
    const counter = new Transform({
      transform(chunk, _enc, cb) {
        size += chunk.length;
        size > MAX_BYTES ? cb(new Error('TOO_BIG')) : cb(null, chunk);
      },
    });
    try {
      await pipeline(req, counter, fs.createWriteStream(tmp));
      if (!size) throw new Error('EMPTY');
      if (!(await validateContent(tmp, ext))) throw new Error('BAD_TYPE');
      await fsp.rename(tmp, path.join(UPLOAD_DIR, name));
      // 26.1.0 · ελαφριές εκδόσεις έτοιμες από πριν (κινητά 1080 / TV-Tablet 1920), στο παρασκήνιο
      if (VARIANT_IMG.test(name)) setTimeout(() => { makeVariant(name, 1080).then(() => makeVariant(name, 1920)).catch(() => {}); }, 500);
    } catch (e) {
      await fsp.rm(tmp, { force: true });
      if (res.headersSent) return;
      if (e.message === 'BAD_TYPE') return res.status(415).json({ error: `Το «${original}» δεν είναι έγκυρο αρχείο ${ext.slice(1).toUpperCase()} (ή περιέχει μη ασφαλές περιεχόμενο).` });
      if (e.message === 'TOO_BIG') return res.status(413).json({ error: `Το αρχείο ξεπερνά τα ${MAX_MB}MB.` });
      if (e.message === 'EMPTY') return res.status(400).json({ error: 'Κενό αρχείο.' });
      if (e.code === 'ENOSPC' || e.code === 'EDQUOT') return res.status(507).json({ error: 'Ο χώρος αποθήκευσης του server γέμισε. Σβήσε παλιά αρχεία/αντίγραφα ή μεγάλωσε το Volume στο Railway.' });
      return res.status(400).json({ error: 'Η μεταφόρτωση διακόπηκε. Δοκίμασε ξανά.' });
    }
    // 15.8.0 · κάθε βίντεο συμπιέζεται αυτόματα στο παρασκήνιο (ίδιο όνομα/URL, πολύ μικρότερο αρχείο)
    if (kind === 'video') enqueueCompress(UPLOAD_DIR, name);
    res.json({ url: `/media/${name}`, name, size, kind, compressing: kind === 'video' });
  });

  // 15.8.0 · Συμπίεση βίντεο: κατάσταση & «συμπίεσε όλα όσα υπάρχουν ήδη»
  r.get('/compress', requireAdmin, async (_req, res) => {
    res.json({ available: !!(await findFfmpeg()), ...compressState });
  });
  r.post('/compress', requireAdmin, async (_req, res) => {
    if (!(await findFfmpeg())) return res.status(501).json({ error: 'Δεν βρέθηκε ffmpeg στον server (βλ. nixpacks.toml / railpack.json ή FFMPEG_PATH).' });
    const names = (await fsp.readdir(UPLOAD_DIR)).filter((n) => !n.startsWith('.') && kindOf(n) === 'video');
    names.forEach((n) => enqueueCompress(UPLOAD_DIR, n));
    res.json({ queued: names.length, ...compressState });
  });

  // GET /api/media — βιβλιοθήκη
  r.get('/', requireAdmin, async (_req, res) => {
    const names = (await fsp.readdir(UPLOAD_DIR)).filter((n) => !n.startsWith('.') && !n.startsWith('selfie-') && kindOf(n)); // 17.0.0 · οι selfie δεν μπαίνουν στη βιβλιοθήκη
    const items = await Promise.all(names.map(async (n) => {
      const st = await fsp.stat(path.join(UPLOAD_DIR, n));
      return { name: n, url: `/media/${n}`, size: st.size, kind: kindOf(n), modified: st.mtimeMs };
    }));
    items.sort((a, b) => b.modified - a.modified);
    // Χώρος αποθήκευσης (για να φαίνεται στο Admin πριν γεμίσει).
    const storage = await diskOf(UPLOAD_DIR);
    res.json({ items, storage });
  });

  // DELETE /api/media?kind=image|video|all — μαζική διαγραφή, μόνο admin
  r.delete('/', requireAdmin, async (req, res) => {
    const kind = String(req.query.kind || 'all');
    if (!['image', 'video', 'audio', 'graphic', 'all'].includes(kind)) return res.status(400).json({ error: 'Μη έγκυρος τύπος διαγραφής.' });
    const names = (await fsp.readdir(UPLOAD_DIR)).filter((n) => !n.startsWith('.') && kindOf(n) && (kind === 'all' || kindOf(n) === kind));
    const results = await Promise.all(names.map((n) => fsp.rm(path.join(UPLOAD_DIR, n), { force: true }).then(() => removeVariants(n))));
    res.json({ success: true, deleted: names.length, kind });
  });

  // DELETE /api/media/:name
  r.delete('/:name', requireAdmin, async (req, res) => {
    const n = req.params.name;
    if (!/^[A-Za-z0-9._-]+$/.test(n) || n.startsWith('.') || !kindOf(n)) return res.status(400).json({ error: 'Μη έγκυρο όνομα' });
    await fsp.rm(path.join(UPLOAD_DIR, n), { force: true });
    await removeVariants(n);
    res.json({ success: true });
  });


  // Private production media: never exposed by the public /media static route.
  r.post('/private-upload', requireAdmin, async (req, res) => {
    const original = path.basename(String(req.query.name || ''));
    const ext = path.extname(original).toLowerCase();
    const kind = KINDS[ext];
    if (!kind) return res.status(415).json({ error: 'Μη υποστηριζόμενος τύπος αρχείου.' });
    if (Number(req.headers['content-length'] || 0) > MAX_BYTES) return res.status(413).json({ error: `Το αρχείο ξεπερνά τα ${MAX_MB}MB.` });
    const name = `private-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const tmp = path.join(PRIVATE_UPLOAD_DIR, `.${name}.part`);
    let size = 0;
    const counter = new Transform({ transform(chunk, _enc, cb) { size += chunk.length; size > MAX_BYTES ? cb(new Error('TOO_BIG')) : cb(null, chunk); } });
    try {
      await pipeline(req, counter, fs.createWriteStream(tmp));
      if (!size) throw new Error('EMPTY');
      if (!(await validateContent(tmp, ext))) throw new Error('BAD_TYPE');
      await fsp.rename(tmp, path.join(PRIVATE_UPLOAD_DIR, name));
      return res.json({ name, size, kind, private: true });
    } catch (error) {
      await fsp.rm(tmp, { force: true });
      if (error.message === 'BAD_TYPE') return res.status(415).json({ error: 'Το αρχείο δεν είναι έγκυρο για τον τύπο του.' });
      if (error.message === 'TOO_BIG') return res.status(413).json({ error: `Το αρχείο ξεπερνά τα ${MAX_MB}MB.` });
      if (error.message === 'EMPTY') return res.status(400).json({ error: 'Κενό αρχείο.' });
      return res.status(400).json({ error: 'Η ιδιωτική μεταφόρτωση απέτυχε.' });
    }
  });

  // Publish a private recap asset only after the latest consent from every depicted participant allows public use.
  r.post('/publish-private', requireAdmin, async (req, res) => {
    const name = String(req.body?.name || '');
    const sessionCode = String(req.body?.sessionCode || '').trim().toUpperCase();
    const participants = Array.isArray(req.body?.participants) ? [...new Set(req.body.participants.map(value => String(value || '').trim()).filter(Boolean))] : [];
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('.') || !name.startsWith('private-') || !kindOf(name)) {
      return res.status(400).json({ error: 'Μη έγκυρο ιδιωτικό αρχείο.' });
    }
    if (!sessionCode || !participants.length) return res.status(400).json({ error: 'Λείπουν τα στοιχεία διοργάνωσης ή συμμετεχόντων.' });
    const privateFile = path.join(PRIVATE_UPLOAD_DIR, name);
    if (!fs.existsSync(privateFile)) return res.status(404).json({ error: 'Το ιδιωτικό αρχείο δεν βρέθηκε.' });
    const { rows } = await query(
      "SELECT data FROM records WHERE entity = 'ProductionConsent' AND data->>'sessionCode' = $1 ORDER BY created_date DESC",
      [sessionCode]
    );
    const latest = new Map();
    for (const row of rows) {
      const consent = row.data || {};
      const key = String(consent.participantName || '').trim().toLocaleLowerCase('el-GR');
      if (key && !latest.has(key)) latest.set(key, consent);
    }
    const missing = participants.filter(participant => {
      const consent = latest.get(participant.toLocaleLowerCase('el-GR'));
      return !consent || consent.withdrawn === true || consent.adultConfirmed !== true || consent.recordingConsent !== true || consent.publicUseConsent !== true;
    });
    if (missing.length) return res.status(403).json({ error: 'Η δημόσια δημοσίευση δεν επιτρέπεται: λείπει ενεργή συγκατάθεση καταγραφής και δημόσιας χρήσης για όλους τους συμμετέχοντες.' });
    const ext = path.extname(name).toLowerCase();
    const publicName = `published-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    await fsp.copyFile(privateFile, path.join(UPLOAD_DIR, publicName));
    return res.json({ name: publicName, url: `/media/${publicName}`, kind: kindOf(publicName), public: true });
  });

  r.get('/private/:name', requireAdmin, async (req, res) => {
    const name = req.params.name;
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('.')) return res.status(400).json({ error: 'Μη έγκυρο όνομα αρχείου.' });
    const file = path.join(PRIVATE_UPLOAD_DIR, name);
    if (!fs.existsSync(file) || !kindOf(name)) return res.status(404).json({ error: 'Το αρχείο δεν βρέθηκε.' });
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (/\.(mov|m4v)$/i.test(name)) res.type('video/mp4');
    return res.sendFile(file);
  });

  r.delete('/private/:name', requireAdmin, async (req, res) => {
    const name = req.params.name;
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('.') || !kindOf(name)) return res.status(400).json({ error: 'Μη έγκυρο όνομα αρχείου.' });
    await fsp.rm(path.join(PRIVATE_UPLOAD_DIR, name), { force: true });
    return res.json({ success: true });
  });

  return r;
}
