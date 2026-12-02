// 14.0.0 · /api/safety — καταγραφή ΣΤΟΠ / PASS για όλα τα modes (μόνο admin).
// Ακούει κάθε αλλαγή βραδιάς στον server· η λογική είναι στο src/lib/safetyLog.js.
import express from 'express';
import crypto from 'node:crypto';
import { requireAdmin } from './auth.js';
import { query } from './db.js';
import { onSessionChange } from './entities.js';
import { safetySignals, detectSafetyEvents, mergeSafetyLog, safetySummary } from '../src/lib/safetyLog.js';

const ENTITY = 'SafetyLog'; // εκτός γενικού API
const lastSignals = new Map(); // sessionCode -> signals
let chain = Promise.resolve(); // μία εγγραφή τη φορά (όχι χαμένες ενημερώσεις)

async function append(code, events) {
  const { rows } = await query("SELECT id, data FROM records WHERE entity = $1 AND data->>'sessionCode' = $2 LIMIT 1", [ENTITY, code]);
  const items = mergeSafetyLog(rows[0]?.data?.items || [], events);
  if (rows[0]) await query("UPDATE records SET data = jsonb_set(data, '{items}', $1::jsonb), updated_date = now() WHERE id = $2", [JSON.stringify(items), rows[0].id]);
  else await query('INSERT INTO records (id, entity, data) VALUES ($1, $2, $3)', [crypto.randomUUID(), ENTITY, JSON.stringify({ sessionCode: code, items })]);
}

export function startSafetyLog() {
  return onSessionChange((session) => {
    const code = String(session?.sessionCode || '').toUpperCase();
    if (!code || !session?.state || session.state.rehearsal) return; // όχι για δοκιμαστικές βραδιές
    const next = safetySignals(session.state);
    const prev = lastSignals.get(code);
    lastSignals.set(code, next);
    const names = Object.fromEntries((Array.isArray(session.state.players) ? session.state.players : []).map((p) => [String(p?.id), p?.name || '']));
    const events = detectSafetyEvents(prev, next, names);
    // Πρώτη φορά που βλέπουμε τη βραδιά (π.χ. μετά από restart): γράφουμε μόνο αν είναι ήδη σε ΣΤΟΠ/PASS· το id αποτρέπει διπλά.
    if (!events.length) return;
    chain = chain.then(() => append(code, events)).catch((e) => console.warn('[safety] καταγραφή απέτυχε:', e.message));
  });
}

export function safetyRoutes() {
  const r = express.Router();
  r.use(requireAdmin);
  r.get('/:sessionCode', async (req, res) => {
    const code = String(req.params.sessionCode || '').toUpperCase();
    const { rows } = await query("SELECT data FROM records WHERE entity = $1 AND data->>'sessionCode' = $2 LIMIT 1", [ENTITY, code]);
    const items = rows[0]?.data?.items || [];
    res.set('Cache-Control', 'no-store').json({ items: [...items].reverse(), summary: safetySummary(items) });
  });
  return r;
}
