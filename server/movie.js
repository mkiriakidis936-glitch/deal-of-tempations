// 14.0.0 · /api/movie — η δημόσια σελίδα «Η Ταινία» (/movie) και η διαχείρισή της από το Admin.
// Οι ρυθμίσεις μένουν στο AppSetting «movie_page» (μόνο admin από το γενικό API· εδώ δημόσια προβολή χωρίς κωδικό).
// Προαιρετικός κωδικός πρόσβασης: αποθηκεύεται μόνο ως hash (bcrypt). Χωρίς σωστό κωδικό δεν στέλνονται τα βίντεο.
import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { requireAdmin } from './auth.js';
import { query } from './db.js';
import { snapshotSettingBeforeChange } from './entities.js';
import { MOVIE_PAGE_KEY, sanitizeMovieConfig, publicMovieView } from '../src/lib/moviePage.js';

async function readSetting(key) {
  const { rows } = await query("SELECT id, data FROM records WHERE entity = 'AppSetting' AND data->>'key' = $1 ORDER BY updated_date DESC LIMIT 1", [key]);
  return rows[0] || null;
}

let cache = { at: 0, cfg: null, hash: '' };
export async function loadMovie({ fresh = false } = {}) {
  if (!fresh && cache.cfg && Date.now() - cache.at < 30_000) return cache;
  const row = await readSetting(MOVIE_PAGE_KEY);
  const value = row?.data?.value || {};
  cache = { at: Date.now(), cfg: sanitizeMovieConfig(value), hash: typeof value.passwordHash === 'string' ? value.passwordHash : '', id: row?.id || null };
  return cache;
}
// Για τις προεπισκοπήσεις (WhatsApp/Viber): τίτλος, περιγραφή, εικόνα της σελίδας /movie.
export async function movieMeta() {
  try {
    const { cfg } = await loadMovie();
    return { title: [cfg.title, cfg.subtitle].filter(Boolean).join(' — '), desc: cfg.tagline || cfg.description.slice(0, 180), image: cfg.ogImage || cfg.poster || '' };
  } catch { return null; }
}

const attempts = new Map(); // ip -> { n, until }
const tooMany = (ip) => {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.until < now) { attempts.set(ip, { n: 1, until: now + 60_000 }); return false; }
  a.n += 1;
  return a.n > 10; // έως 10 προσπάθειες κωδικού το λεπτό
};

export function movieRoutes() {
  const r = express.Router();

  // Δημόσιο: η σελίδα. Κωδικός (αν υπάρχει) στο header X-Movie-Key.
  r.get('/', async (req, res) => {
    const { cfg, hash } = await loadMovie();
    const ov = (await readSetting('media_overrides'))?.data?.value || {};
    let unlocked = !hash;
    const key = String(req.get('x-movie-key') || '');
    if (hash && key) {
      if (tooMany(req.ip)) return res.status(429).json({ error: 'Πολλές προσπάθειες. Δοκίμασε ξανά σε 1 λεπτό.' });
      unlocked = await bcrypt.compare(key.slice(0, 100), hash);
      if (!unlocked) return res.status(403).json({ error: 'Λάθος κωδικός.' });
    }
    res.set('Cache-Control', 'no-store').json(publicMovieView(cfg, ov, { unlocked, hasPassword: !!hash, fallbackPoster: ov.siteHero || ov.poster || '' }));
  });

  r.get('/admin', requireAdmin, async (_req, res) => {
    const { cfg, hash } = await loadMovie({ fresh: true });
    res.set('Cache-Control', 'no-store').json({ ...cfg, hasPassword: !!hash });
  });

  // Admin: αποθήκευση. password: string = νέος κωδικός · null = αφαίρεση κωδικού · undefined = όπως ήταν.
  r.put('/admin', requireAdmin, async (req, res) => {
    const cfg = sanitizeMovieConfig(req.body?.config || {});
    const { hash: oldHash, id } = await loadMovie({ fresh: true });
    let passwordHash = oldHash;
    const pw = req.body?.password;
    if (pw === null) passwordHash = '';
    else if (typeof pw === 'string' && pw.trim()) {
      if (pw.trim().length < 4) return res.status(400).json({ error: 'Ο κωδικός θέλει τουλάχιστον 4 χαρακτήρες.' });
      passwordHash = await bcrypt.hash(pw.trim().slice(0, 100), 10);
    }
    const value = { ...cfg, ...(passwordHash ? { passwordHash } : {}) };
    if (id) {
      await snapshotSettingBeforeChange(id, req.user?.email || 'Admin').catch(() => {});
      await query("UPDATE records SET data = jsonb_set(data, '{value}', $1::jsonb), updated_date = now() WHERE id = $2", [JSON.stringify(value), id]);
    } else {
      await query("INSERT INTO records (id, entity, data) VALUES ($1, 'AppSetting', $2)", [crypto.randomUUID(), JSON.stringify({ key: MOVIE_PAGE_KEY, value })]);
    }
    const fresh = await loadMovie({ fresh: true });
    res.json({ ...fresh.cfg, hasPassword: !!fresh.hash });
  });

  return r;
}
