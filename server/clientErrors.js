// 25.0.0 · Σφάλματα συσκευών αποθηκευμένα στη βάση (τα τελευταία 1000), ίδια ομαδοποιημένα («×12»), με ρόλο συσκευής και πράξη.
// Δεν χάνονται σε επανεκκίνηση του server. Αν η βάση δεν απαντά, τίποτα δεν σπάει (μένει η λίστα στη μνήμη).
import express from 'express';
import { createHash } from 'node:crypto';
import { query } from './db.js';
import { requireAdmin } from './auth.js';

export const KEEP = 1000;
export const GROUP_MS = 24 * 3600 * 1000;
export const sigOf = (e) => createHash('sha1').update([e.source, e.kind, e.message, e.path, e.device].join('|')).digest('hex').slice(0, 20);

export const initClientErrors = () => query(`CREATE TABLE IF NOT EXISTS client_errors(
  id bigserial primary key, sig text not null, first_at timestamptz not null default now(), last_at timestamptz not null default now(),
  count int not null default 1, source text, kind text, message text, stack text, path text, ua text, device text, act text, session text)`)
  .then(() => query('CREATE INDEX IF NOT EXISTS client_errors_last ON client_errors(last_at DESC)'))
  .then(() => query('CREATE INDEX IF NOT EXISTS client_errors_sig ON client_errors(sig, last_at DESC)'));

let pending = 0;
export async function saveClientError(e, now = Date.now()) {
  if (pending > 20) return; // πολλά μαζί → μόνο στη μνήμη
  pending += 1;
  try {
    const sig = sigOf(e);
    const up = await query('UPDATE client_errors SET count = count + 1, last_at = to_timestamp($2/1000.0), stack = COALESCE(NULLIF($3, \'\'), stack), act = COALESCE(NULLIF($4, \'\'), act), session = COALESCE(NULLIF($5, \'\'), session) WHERE id = (SELECT id FROM client_errors WHERE sig = $1 AND last_at > to_timestamp($6/1000.0) ORDER BY last_at DESC LIMIT 1) RETURNING id',
      [sig, now, e.stack || '', e.act || '', e.session || '', now - GROUP_MS]);
    if (!up.rows?.length) {
      await query('INSERT INTO client_errors(sig, first_at, last_at, source, kind, message, stack, path, ua, device, act, session) VALUES ($1, to_timestamp($2/1000.0), to_timestamp($2/1000.0), $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [sig, now, e.source || '', e.kind || '', e.message || '', e.stack || '', e.path || '', e.ua || '', e.device || '', e.act || '', e.session || '']);
      if (Math.random() < 0.05) await query(`DELETE FROM client_errors WHERE id IN (SELECT id FROM client_errors ORDER BY last_at DESC OFFSET ${KEEP})`);
    }
  } catch (err) { console.error('[client-errors db]', err.message); }
  finally { pending -= 1; }
}

export function clientErrorRoutes() {
  const r = express.Router();
  r.get('/', requireAdmin, async (req, res) => {
    const since = Number(req.query.since) || 0;
    try {
      const { rows } = await query('SELECT id, extract(epoch from first_at)*1000 AS first, extract(epoch from last_at)*1000 AS last, count, source, kind, message, stack, path, ua, device, act, session FROM client_errors WHERE last_at >= to_timestamp($1/1000.0) ORDER BY last_at DESC LIMIT 300', [since]);
      res.set('Cache-Control', 'no-store').json({ rows: rows.map((x) => ({ ...x, first: Number(x.first), last: Number(x.last) })) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });
  r.delete('/', requireAdmin, async (_req, res) => {
    try { await query('DELETE FROM client_errors'); res.json({ ok: true }); } catch (e) { res.status(500).json({ error: e.message }); }
  });
  return r;
}
