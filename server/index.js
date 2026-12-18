import { screenCode } from './suite.js';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { migrate, pool } from './db.js';
import { attachUser, authRoutes, issueStreamTicket } from './auth.js';
import { entityRoutes, closeAllStreams, startRealtimeBus, stopRealtimeBus, realtimeStatus } from './entities.js';
import { functionRoutes } from './functions.js';
import { mediaRoutes, mediaStatic, UPLOAD_DIR, MAX_MB, storageOf } from './media.js';
import { brandingRoutes } from './branding.js';
import { pushRoutes, startMarathonReminders } from './push.js';
import { visitRoutes } from './visits.js';
import { backupRoutes, startAutoBackup, BACKUP_DIR } from './backup.js';
import { cameraRoutes } from './camera.js';
import { lightRoutes, lights } from './lights.js';
import { onSessionChange, onLiveChange } from './entities.js';
import { releaseNotesFor } from './releaseNotes.js';
import { rewindRoutes, startRewindCapture } from './rewind.js';
import { safetyRoutes, startSafetyLog } from './safety.js';

const app = express();
app.set('trust proxy', 1); // Railway terminates TLS in front of us

// Security headers (camera/microphone μένουν ανοιχτά για QR scanner και Live Feed).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  if (req.headers['x-forwarded-proto'] === 'https') res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  next();
});

// πριν από τον γενικό parser των 2MB: τα αντίγραφα ασφαλείας έχουν δικό τους, μεγαλύτερο όριο
app.use('/api/backup', attachUser, backupRoutes());
app.use(express.json({ limit: '2mb' }));
app.use(attachUser);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/clock', (_req, res) => res.set('Cache-Control', 'no-store').json({ now: Date.now() }));

// Σφάλματα live: από τις συσκευές (POST /api/client-errors) και του server. Τα τελευταία 100 στη μνήμη → Admin → Υγεία.
const liveErrors = [];
const errBuckets = new Map();
const pushLiveError = (e) => { liveErrors.unshift({ at: Date.now(), ...e }); if (liveErrors.length > 100) liveErrors.length = 100; };
app.post('/api/client-errors', express.text({ type: '*/*', limit: '8kb' }), (req, res) => {
  const ip = req.ip || 'x';
  const b = errBuckets.get(ip) || { at: Date.now(), n: 0 };
  if (Date.now() - b.at > 600000) { b.at = Date.now(); b.n = 0; }
  b.n += 1; errBuckets.set(ip, b);
  if (errBuckets.size > 5000) errBuckets.clear();
  if (b.n > 30) return res.status(204).end();
  let d = req.body;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = {}; } }
  const s = (v, n) => String(v ?? '').slice(0, n);
  const e = { source: 'συσκευή', kind: s(d?.kind, 60), message: s(d?.message, 300), stack: s(d?.stack, 1200), path: s(d?.path, 120), ua: s(d?.ua, 160) };
  if (!e.message) return res.status(204).end();
  pushLiveError(e);
  console.error('[client-error]', e.path, e.kind, e.message);
  return res.status(204).end();
});

// 12.0 · Υγεία server για το Admin (μόνο admin): έκδοση, χρόνος λειτουργίας, μνήμη, βάση, χώρος αποθήκευσης.
app.get('/api/admin/health', async (req, res) => {
  if (req.user?.role !== 'admin') return res.status(req.user ? 403 : 401).json({ error: 'Unauthorized' });
  const out = { version: PACKAGE_VERSION, uptimeSec: Math.round(process.uptime()), node: process.version, memoryMB: Math.round(process.memoryUsage().rss / 1048576), now: Date.now() };
  const t0 = Date.now();
  try {
    const { rows } = await pool.query("SELECT entity, count(*)::int AS n FROM records GROUP BY entity");
    out.db = { ok: true, latencyMs: Date.now() - t0, records: Object.fromEntries(rows.map((r) => [r.entity, r.n])) };
  } catch (e) { out.db = { ok: false, error: e.message }; }
  const dirSize = async (dir) => {
    try {
      const names = await fs.promises.readdir(dir);
      let size = 0; let files = 0; let last = 0;
      for (const n of names) { if (n.startsWith('.')) continue; try { const st = await fs.promises.stat(path.join(dir, n)); if (st.isFile()) { size += st.size; files += 1; last = Math.max(last, st.mtimeMs); } } catch { /* αγνόησε */ } }
      return { size, files, last };
    } catch { return null; }
  };
  out.errors = liveErrors.slice(0, 30);
  out.realtime = realtimeStatus(); // 14.0.0 · κανάλι αλλαγών μεταξύ replicas
  out.uploads = await dirSize(UPLOAD_DIR);
  out.backups = await dirSize(BACKUP_DIR);
  // 24.1.0 · Railway: γράφονται τα αρχεία στο μόνιμο Volume;
  const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH || '';
  const rel = mount ? path.relative(path.resolve(mount), UPLOAD_DIR) : '..';
  out.storage = { railway: !!(process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_PROJECT_ID), volume: !!mount && !rel.startsWith('..') && !path.isAbsolute(rel), volumeName: process.env.RAILWAY_VOLUME_NAME || '', maxUploadMB: MAX_MB };
  out.disk = storageOf((out.uploads?.size || 0) + (out.backups?.size || 0)); // 5GB του Railway
  res.set('Cache-Control', 'no-store').json(out);
});

const PACKAGE_VERSION = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'package.json'), 'utf8')).version;
const startedAt = new Date().toISOString();
app.get('/api/version', (_req, res) => {
  let info = { version: PACKAGE_VERSION, build: 'dev', builtAt: '' };
  try { info = { ...info, ...JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'dist', 'version.json'), 'utf8')) }; } catch { /* χωρίς build */ }
  let notes = '';
  try { notes = releaseNotesFor(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'CHANGELOG.md'), 'utf8'), info.version); } catch { /* χωρίς CHANGELOG */ }
  res.set('Cache-Control', 'no-store').json({ ...info, notes, serverStartedAt: startedAt });
});

app.get('/api/production/privacy', async (req, res) => {
  const sessionCode = String(req.query.event || '').trim().toUpperCase();
  if (!sessionCode || sessionCode.length > 40) return res.status(400).json({ error: 'Μη έγκυρος κωδικός διοργάνωσης.' });
  try {
    const { rows } = await pool.query(
      "SELECT data FROM records WHERE entity = 'ShowProduction' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1",
      [sessionCode]
    );
    const data = rows[0]?.data || {};
    return res.json({
      title: String(data.title || ''),
      controllerName: String(data.privacyControllerName || ''),
      controllerContact: String(data.privacyControllerContact || ''),
      retentionDays: Number(data.privacyRetentionDays) || 0,
    });
  } catch {
    return res.status(500).json({ error: 'Δεν ήταν δυνατή η φόρτωση των πληροφοριών απορρήτου.' });
  }
});

authRoutes(app);
// Μόνο ο admin χρειάζεται εισιτήριο (πλήρη δεδομένα). Επισκέπτες και απλοί λογαριασμοί συνεχίζουν με δημόσια ροή — χωρίς σφάλμα.
app.post('/api/entities/stream-ticket', (req, res) => res.json({ ticket: req.user?.role === 'admin' ? issueStreamTicket(req.user.id) : null }));
app.use('/api/entities', entityRoutes());
app.use('/api/functions', functionRoutes());
app.use('/api/media', mediaRoutes());
app.use('/api/push', pushRoutes());
app.use('/api/visits', visitRoutes());
app.use('/api/camera', cameraRoutes());
app.use('/api/lights', lightRoutes());
app.use('/api/rewind', rewindRoutes()); // 14.0.0 · στιγμιότυπα βραδιάς
app.use('/api/safety', safetyRoutes()); // 14.0.0 · καταγραφή ΣΤΟΠ/PASS
// 11.1.0 · Τα φώτα του σπιτιού ακούν κάθε αλλαγή του παιχνιδιού (μόνο ανάγνωση).
// Σε αλλαγή μετάδοσης σταματούν οι παλιοί αυτοματισμοί, ακόμη κι αν
// η καινούργια παρτίδα δεν έχει στείλει ακόμα κίνηση.
let liveRevision=0;
let drivingCode='';
async function syncLights(record){
  const revision=++liveRevision;
  const {code,rehearsal}=await screenCode(); // 10.0.1 · και η πρόβα στην τηλεόραση οδηγεί τα φώτα
  if(revision!==liveRevision)return;
  if(drivingCode!==code) { lights.stop(); drivingCode=code; }
  if(!code)return;
  if(record?.sessionCode!==code){
    const {rows}=await pool.query("SELECT data FROM records WHERE entity='GameSession' AND data->>'sessionCode'=$1 LIMIT 1",[code]);
    record=rows[0]?.data;
  }
  if(revision===liveRevision && record?.state && (!record.state.rehearsal || rehearsal)) lights.onSession(record);
}
const refreshLights=record=>syncLights(record).catch(e=>console.warn('[lights]',e.message));
onLiveChange(refreshLights);
onSessionChange(record=>{
  if((!drivingCode && !record.state?.rehearsal) || record.sessionCode===drivingCode) refreshLights(record); // 10.0.1 · και η πρόβα στην τηλεόραση
});
app.use('/media', mediaStatic);
// Εικονίδιο εφαρμογής, εκκίνηση iPhone, εικόνα κοινοποίησης: αν το Admin ανέβασε δική του, σερβίρεται πριν από τα ενσωματωμένα.
app.use(brandingRoutes());
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built React app + SPA fallback (client-side routing: /tv, /play, /admin ...)
const dist = path.resolve(import.meta.dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  // index.html is rendered per request so shared links (WhatsApp, Viber, Messenger) get a proper title, description and preview image.
  const indexFile = path.join(dist, 'index.html');
  let indexTemplate = fs.readFileSync(indexFile, 'utf8');
  let indexMtime = fs.statSync(indexFile).mtimeMs;
  const currentIndex = () => {
    try {
      const mtime = fs.statSync(indexFile).mtimeMs;
      if (mtime !== indexMtime) { indexTemplate = fs.readFileSync(indexFile, 'utf8'); indexMtime = mtime; }
    } catch { /* κρατάμε το τελευταίο γνωστό */ }
    return indexTemplate;
  };
  const SITE_DESC = 'DEAL OF TEMPATIONS — The private reality game night. Ιδιωτική βιωματική Reality Show εμπειρία με παιχνίδια, σκηνοθεσία, ήχο, εικόνα και προαιρετικό recap. 18+.';
  const PAGES = {
    '/site': { title: 'DEAL OF TEMPATIONS — The private reality game night', desc: SITE_DESC, index: true },
    '/portal': { title: 'DEAL OF TEMPATIONS — Πληροφορίες Event', desc: 'Ημερομηνία, τοποθεσία και πρακτικές πληροφορίες της εκδήλωσης.' },
    '/promo': { title: 'DEAL OF TEMPATIONS — Trailer', desc: SITE_DESC, index: true },
    '/gift-unlock': { title: 'DEAL OF TEMPATIONS — Ξεκλείδωσε το δώρο σου', desc: 'Βάλε τον κωδικό σου και ξεκλείδωσε το δώρο.' },
    '/play': { title: 'DT Play — DEAL OF TEMPATIONS', desc: 'Το κινητό σου στο παιχνίδι.' },
    '/scan': { title: 'DEAL OF TEMPATIONS — Barefoot & Style Scan', desc: 'Πριν έρθεις: το στυλ σου και το δώρο σου.' }, // 5.0
    '/forms': { title: 'DEAL OF TEMPATIONS — Φόρμα συμμετοχής', desc: 'Συμπλήρωσε τη φόρμα και κλείσε τη θέση σου στη βραδιά.' },
    '/terms': { title: 'DEAL OF TEMPATIONS — Όροι Χρήσης', desc: 'Οι όροι χρήσης του παιχνιδιού. 18+.' },
    '/privacy': { title: 'DEAL OF TEMPATIONS — Πολιτική Απορρήτου', desc: 'Πώς συλλέγονται και προστατεύονται τα στοιχεία σου.' },
  };
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const renderIndex = (req, extra = null) => {
    const origin = (process.env.PUBLIC_URL || `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const route = req.path.replace(/\/+$/, '') || '/';
    const meta = extra || PAGES[route] || (route.startsWith('/live/') ? { title: '🔴 DEAL OF TEMPATIONS — ΖΩΝΤΑΝΑ', desc: 'Δες ζωντανά τη βραδιά: η TV του παιχνιδιού και οι κάμερες.' } : null) || { title: 'DEAL OF TEMPATIONS', desc: SITE_DESC };
    const indexable = !!meta.index;
    // 14.0.0 · δική της εικόνα προεπισκόπησης (π.χ. η αφίσα της Ταινίας)
    const image = meta.image ? (meta.image.startsWith('http') ? meta.image : origin + meta.image) : `${origin}/og-image.jpg`;
    return currentIndex()
      .replaceAll('__ORIGIN__/og-image.jpg', esc(image))
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`)
      .replaceAll('__TITLE__', esc(meta.title)).replaceAll('__DESC__', esc(meta.desc))
      .replaceAll('__ORIGIN__', origin).replaceAll('__URL__', esc(origin + route))
      .replaceAll('__ROBOTS__', indexable ? 'index,follow' : 'noindex,nofollow');
  };

  // 28.0.0 · Γρηγορότερο άνοιγμα: το build φτιάχνει έτοιμα .gz για JS/CSS· όποια συσκευή δέχεται gzip παίρνει το
  // συμπιεσμένο (≈3–4 φορές μικρότερο). Χωρίς επιπλέον πακέτο και χωρίς δουλειά για τον server την ώρα της βραδιάς.
  const GZ_TYPES = { '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };
  app.get(/^\/assets\/[^/]+\.(js|css|svg|json)$/, (req, res, next) => {
    if (!/\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) return next();
    const file = path.join(dist, req.path);
    if (!file.startsWith(path.join(dist, 'assets'))) return next();
    fs.stat(`${file}.gz`, (err, st) => {
      if (err || !st.isFile()) return next();
      res.set({ 'Content-Encoding': 'gzip', 'Content-Type': GZ_TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', Vary: 'Accept-Encoding', 'Content-Length': String(st.size) });
      fs.createReadStream(`${file}.gz`).on('error', () => res.destroy()).pipe(res);
    });
  });
  app.use(express.static(dist, {
    index: false,
    maxAge: '1h',
    // το service worker και το manifest δεν πρέπει να μένουν σε cache, αλλιώς δεν ενημερώνεται η εφαρμογή
    setHeaders: (res, file) => {
      if (/(^|[\/])(sw\.js|version\.json|manifest(-public|-play)?\.webmanifest)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
      else if (/[\/]assets[\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    },
  }));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    if (/^\/assets\/|\.(js|css|map|png|jpe?g|webp|svg|ico|json|webmanifest)$/i.test(req.path)) return res.status(404).end();
    // Η παλιά σελίδα βίντεο δεν υπάρχει πια: οι σύνδεσμοι που έχουν σταλεί πάνε στο Site.
    if (/^\/(movie|film)\/?$/.test(req.path)) return res.redirect(302, '/site');
    res.type('html').set('Cache-Control', 'no-cache').send(renderIndex(req));
  });
}


app.use((err, _req, res, _next) => {
  // Λάθος αίτημα από τον client (χαλασμένο JSON, πολύ μεγάλο σώμα): 4xx, όχι «σφάλμα server».
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Μη έγκυρα δεδομένα αιτήματος.' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Το αίτημα είναι πολύ μεγάλο.' });
  console.error(err);
  pushLiveError({ source: 'server', kind: `${_req.method} ${String(_req.path).slice(0, 80)}`, message: String(err?.message || err).slice(0, 300), stack: String(err?.stack || '').slice(0, 1200) });
  return res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT) || 3000;
await migrate();
refreshLights();
startRealtimeBus(pool); // 14.0.0 · αλλαγές μεταξύ replicas μέσω Postgres (REALTIME_BUS=off για απενεργοποίηση)
startRewindCapture(); // 14.0.0 · στιγμιότυπο κάθε 5′
startSafetyLog(); // 14.0.0 · ΣΤΟΠ/PASS σε όλα τα modes
startMarathonReminders(); // 22.1.0 · ειδοποίηση 15′ πριν την πράξη (48h/72h)
const server = app.listen(port, '0.0.0.0', () => console.log(`Server listening on :${port}`));
// Μεγάλα βίντεο από κινητό/αργό δίκτυο: το προεπιλεγμένο requestTimeout του Node (5′) διέκοπτε το ανέβασμα.
server.requestTimeout = 30 * 60 * 1000;
server.headersTimeout = 65 * 1000;
server.keepAliveTimeout = 65 * 1000;
startAutoBackup();

process.on('unhandledRejection', (error) => console.error('[server] μη χειρισμένο σφάλμα:', error?.message || error));

for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    stopRealtimeBus().catch(() => {});
    closeAllStreams();
    server.closeAllConnections?.();
    server.close(() => pool.end().catch(() => {}).then(() => process.exit(0)));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
