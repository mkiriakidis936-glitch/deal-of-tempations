// 14.0.0 · /api/rewind — Στιγμιότυπα ενεργής βραδιάς και επαναφορά (μόνο admin).
// Ο server κρατά αυτόματα ένα στιγμιότυπο κάθε 5′ όσο αλλάζει η βραδιά. Η επαναφορά κρατά πρώτα την τωρινή κατάσταση
// («πριν από επαναφορά»), άρα αναιρείται κι αυτή. Τα στιγμιότυπα δεν περνούν από το γενικό API ούτε μπαίνουν σε backup.
import express from 'express';
import crypto from 'node:crypto';
import { requireAdmin } from './auth.js';
import { query } from './db.js';
import { entityApi, onSessionChange } from './entities.js';
import { shouldCapture, summarizeState, pruneList } from './rewindCore.js';

const ENTITY = 'SessionRewind';
const lastCapture = new Map(); // sessionCode -> ms

async function saveRewind(session, kind = 'auto') {
  const code = String(session?.sessionCode || '').toUpperCase();
  if (!code || !session?.state) return null;
  const now = Date.now();
  const data = { sessionCode: code, sessionId: session.id, kind, created: now, summary: summarizeState(session.state), state: session.state };
  await query('INSERT INTO records (id, entity, data) VALUES ($1, $2, $3)', [crypto.randomUUID(), ENTITY, JSON.stringify(data)]);
  const { rows } = await query("SELECT id, (data->>'created')::bigint AS created, data->>'kind' AS kind FROM records WHERE entity = $1 AND data->>'sessionCode' = $2", [ENTITY, code]);
  const drop = pruneList(rows);
  if (drop.length) await query('DELETE FROM records WHERE entity = $1 AND id = ANY($2::text[])', [ENTITY, drop]);
  return now;
}

export function startRewindCapture() {
  return onSessionChange((session) => {
    const code = String(session?.sessionCode || '').toUpperCase();
    if (!code || session?.state?.rehearsal || !shouldCapture(lastCapture.get(code))) return; // όχι για δοκιμαστικές βραδιές
    lastCapture.set(code, Date.now()); // αμέσως, ώστε πολλές αλλαγές μαζί να μη γράψουν πολλά στιγμιότυπα
    saveRewind(session).catch((e) => { lastCapture.delete(code); console.warn('[rewind] αποθήκευση απέτυχε:', e.message); });
  });
}

export function rewindRoutes() {
  const r = express.Router();
  r.use(requireAdmin);

  r.get('/:sessionCode', async (req, res) => {
    const code = String(req.params.sessionCode || '').toUpperCase();
    const { rows } = await query(
      "SELECT id, data->'summary' AS summary, (data->>'created')::bigint AS created, data->>'kind' AS kind FROM records WHERE entity = $1 AND data->>'sessionCode' = $2 AND data->>'sessionId' IN (SELECT id::text FROM records WHERE entity='GameSession' AND data->>'sessionCode'=$2) ORDER BY (data->>'created')::bigint DESC",
      [ENTITY, code],
    );
    res.set('Cache-Control', 'no-store').json({ items: rows.map((x) => ({ ...x, created: Number(x.created) })) });
  });

  // Χειροκίνητο στιγμιότυπο τώρα (π.χ. πριν από μια δύσκολη πράξη).
  r.post('/:sessionCode/now', async (req, res) => {
    const code = String(req.params.sessionCode || '').toUpperCase();
    const [session] = await entityApi.filter('GameSession', { sessionCode: code }, { limit: 1 });
    if (!session) return res.status(404).json({ error: 'Δεν υπάρχει η βραδιά.' });
    await saveRewind(session, 'manual');
    lastCapture.set(code, Date.now());
    res.json({ success: true });
  });

  r.post('/:sessionCode/:id/restore', async (req, res) => {
    const code = String(req.params.sessionCode || '').toUpperCase();
    const { rows } = await query('SELECT data FROM records WHERE entity = $1 AND id = $2', [ENTITY, req.params.id]);
    const snap = rows[0]?.data;
    if (!snap || snap.sessionCode !== code) return res.status(404).json({ error: 'Δεν βρέθηκε το στιγμιότυπο.' });
    const [session] = await entityApi.filter('GameSession', { sessionCode: code }, { limit: 1 });
    if (!session || snap.sessionId !== session.id) return res.status(404).json({ error: 'Η βραδιά δεν είναι πια ενεργή.' });
    await saveRewind(session, 'before-restore'); // δίχτυ ασφαλείας: η επαναφορά αναιρείται
    lastCapture.set(code, Date.now());
    // Οι ενέργειες κινητών που είχαν γίνει δεκτές μένουν «ειδωμένες», ώστε να μην ξαναπαιχτούν μετά την επαναφορά.
    const state = { ...snap.state, mg: { ...(snap.state?.mg || {}), actionSeen: { ...(snap.state?.mg?.actionSeen || {}), ...(session.state?.mg?.actionSeen || {}) } }, restoredAt: Date.now() };
    const rec = await entityApi.update('GameSession', session.id, { state });
    res.json({ success: true, id: rec.id });
  });

  return r;
}
