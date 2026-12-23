// 23.0.0 · THE FIRST IMPRESSION · κρατήσεις, κοινός σύνδεσμος παρέας, προσωπικές προσκλήσεις/σελίδες και check-in.
// Δεν επανεισάγεται το παλιό υποχρεωτικό σύστημα «Διοργανώσεων»: οι φόρμες μένουν αυτόνομες και απλώς φέρουν τον κωδικό παρέας.
import express from 'express';
import { randomBytes } from 'node:crypto';
import { query } from './db.js';
import { requireAdmin } from './auth.js';

export const initSite23 = () => query('CREATE TABLE IF NOT EXISTS site23_records(id text primary key, kind text not null, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now())');
const code6 = () => Array.from(randomBytes(6), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const token = () => randomBytes(18).toString('base64url');
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const span = (b) => Array.from({ length: Math.max(1, Math.min(7, Number(b.days) || 1)) }, (_, i) => addDays(b.date, i));
const str = (v, n = 200) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const hits = new Map(); setInterval(() => hits.clear(), 3600_000).unref();
const limit = (req, res, next) => { const k = req.ip || 'x'; const n = (hits.get(k) || 0) + 1; hits.set(k, n); return n > 20 ? res.status(429).json({ error: 'Πολλές αιτήσεις. Δοκίμασε αργότερα.' }) : next(); };

async function all(kind) { const { rows } = await query('SELECT id, data FROM site23_records WHERE kind=$1 ORDER BY created_at', [kind]); return rows.map((r) => ({ id: r.id, ...r.data })); }
async function get(kind, id) { const { rows } = await query('SELECT data FROM site23_records WHERE kind=$1 AND id=$2', [kind, id]); return rows[0] ? { id, ...rows[0].data } : null; }
async function put(kind, id, data) { const { id: _drop, ...rest } = data; await query('INSERT INTO site23_records(id, kind, data) VALUES ($1,$2,$3) ON CONFLICT (id) DO UPDATE SET data=$3, updated_at=now()', [id, kind, JSON.stringify(rest)]); return { id, ...rest }; }
async function liveContent() { const { rows } = await query("SELECT data FROM records WHERE entity='AppSetting' AND data->>'key'='site23_live' ORDER BY updated_date DESC LIMIT 1"); return rows[0]?.data?.value || {}; }
async function intakes(code) { const { rows } = await query("SELECT id, data FROM records WHERE entity='PajamaIntake' AND data->>'groupCode'=$1 ORDER BY created_date", [code]); return rows.map((r) => ({ id: r.id, ...r.data })); }
const ACTIVE = ['pending', 'approved'];
const busy = (list, except = '') => { const out = {}; for (const b of list) if (b.id !== except && ACTIVE.includes(b.status)) for (const d of span(b)) out[d] = b.id; return out; };
const missing = (f) => ['email', 'phone'].filter((k) => !f[k]).concat(f.movieProfile && !f.movieProfile.shoeSize ? ['shoeSize'] : []);

export function site23Routes() {
  const r = express.Router();
  // Δημόσιο ημερολόγιο: μόνο ημερομηνίες, χωρίς ονόματα.
  r.get('/calendar', async (_req, res) => {
    const [bookings, blocks] = await Promise.all([all('booking'), all('block')]);
    const taken = busy(bookings);
    const wait = {}; for (const b of bookings) if (b.status === 'waitlist') wait[b.date] = (wait[b.date] || 0) + 1;
    res.json({ booked: Object.keys(taken), blocked: blocks.map((b) => b.id), waitlist: wait });
  });
  // Αίτηση αρχηγού παρέας → κοινός σύνδεσμος συμμετοχής.
  r.post('/booking', limit, async (req, res) => {
    const b = req.body || {};
    const exp = str(b.experience, 60), date = str(b.date, 10), name = str(b.name, 80), email = str(b.email, 200).toLowerCase(), phone = str(b.phone, 25);
    const days = Math.max(1, Math.min(3, Number(b.days) || 1)), size = Math.max(1, Math.min(40, Number(b.size) || 1));
    if (!exp || !DAY.test(date) || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Συμπλήρωσε εμπειρία, ημερομηνία, όνομα και σωστό email.' });
    if (phone && !/^[+\d\s().-]{6,25}$/.test(phone)) return res.status(400).json({ error: 'Έλεγξε το κινητό.' });
    if (b.adult !== true) return res.status(400).json({ error: 'Απαιτείται επιβεβαίωση 18+.' });
    const content = await liveContent();
    // Ίδιες προεπιλογές με το Site (src/site23/model.js) όταν δεν έχουν οριστεί δικές σου εμπειρίες.
    const DEF = [['classic', 'DEAL OF TEMPATIONS · Μία βραδιά', '/forms?mode=deal_movie', 'classic'], ['h48', 'Μαραθώνιος 48 ωρών', '/forms?mode=deal_movie', 'h48'], ['h72', 'Μαραθώνιος 72 ωρών', '/forms?mode=deal_movie', 'h72'], ['bachelorette', 'Bachelorette Edition', '/bachelorette', 'bachelorette'], ['tower', 'The Black Tower', '/forms?mode=deal_movie&experience=tower', 'tower']].map(([id, name, form, invite]) => ({ id, name, form, invite }));
    const ex = (content.experiences?.length ? content.experiences : DEF).find((x) => x.id === exp && x.visible !== false);
    if (!ex) return res.status(400).json({ error: 'Η εμπειρία δεν είναι διαθέσιμη.' });
    const [bookings, blocks] = await Promise.all([all('booking'), all('block')]);
    const want = { date, days }; const taken = busy(bookings); const blocked = new Set(blocks.map((x) => x.id));
    const clash = span(want).some((d) => taken[d] || blocked.has(d));
    if (clash && !b.waitlist) return res.status(409).json({ error: 'Η ημερομηνία δεν είναι διαθέσιμη. Μπορείς να μπεις σε λίστα αναμονής.', waitlistable: true });
    const id = 'DOT-' + code6();
    const doc = await put('booking', id, { experience: exp, experienceName: str(ex.name, 120), form: str(ex.form, 200) || '/forms', date, days, size, leader: { name, email, phone }, notes: str(b.notes, 1000), status: clash ? 'waitlist' : 'pending', members: [], arrival: '', location: '', locationOn: false, instructions: '', template: ex.invite || 'classic', sessionCode: '', at: Date.now() });
    res.json({ code: doc.id, status: doc.status, link: `/join/${doc.id}` });
  });
  // Κοινός σύνδεσμος παρέας (δημόσιο): μόνο ό,τι χρειάζεται για να συμπληρώσει η καθεμία τη δική της φόρμα.
  r.get('/group/:code', async (req, res) => {
    const b = await get('booking', req.params.code);
    if (!b) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const f = await intakes(b.id);
    res.json({ code: b.id, experience: b.experienceName, date: b.date, days: b.days, size: b.size, status: b.status, done: f.length, form: b.form, leader: b.leader.name });
  });
  // Προσωπική σελίδα / πρόσκληση (δημόσιο με ιδιωτικό token).
  r.get('/me/:token', async (req, res) => {
    const list = await all('booking');
    const b = list.find((x) => (x.members || []).some((m) => m.token === req.params.token));
    const m = b?.members.find((x) => x.token === req.params.token);
    if (!m) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const content = await liveContent();
    const ex = (content.experiences || []).find((x) => x.id === b.experience) || {};
    res.json({ name: m.name, experience: b.experienceName, duration: ex.duration || '', date: b.date, days: b.days, arrival: m.arrival || b.arrival, code: m.code, qr: 'dot23:' + m.token, location: b.locationOn ? b.location : '', instructions: [b.instructions, m.instructions].filter(Boolean).join('\n\n'), template: m.template || b.template, arrived: !!m.arrived, sessionCode: m.arrived ? b.sessionCode : '', villa: m.villaId && m.villaToken ? { id: m.villaId, token: m.villaToken } : null, form: b.form, group: b.id, program: ex.program || '', contact: content.contact || {} });
  });

  // «Η πρόσκλησή μου» από το Site: προσωπικός κωδικός → προσωπικός σύνδεσμος (με όριο προσπαθειών).
  r.get('/code/:code', limit, async (req, res) => {
    const cd = str(req.params.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const b = (await all('booking')).find((x) => (x.members || []).some((m) => m.code === cd));
    const m = b?.members.find((x) => x.code === cd);
    if (!m) return res.status(404).json({ error: 'Ο κωδικός δεν βρέθηκε.' });
    res.json({ token: m.token });
  });
  // ---- Admin ----
  r.get('/admin/bookings', requireAdmin, async (_req, res) => {
    const [list, blocks] = await Promise.all([all('booking'), all('block')]);
    const out = [];
    for (const b of list) { const f = await intakes(b.id); out.push({ ...b, intakes: f.map((x) => ({ id: x.id, name: x.name, email: x.email, approved: x.approved === true, missing: missing(x), at: x.created_date || x.submittedAt || '' })) }); }
    res.json({ bookings: out.reverse(), blocks: blocks.map((x) => ({ date: x.id, note: x.note || '' })) });
  });
  r.patch('/admin/booking/:code', requireAdmin, async (req, res) => {
    const b = await get('booking', req.params.code); if (!b) return res.status(404).json({ error: 'Δεν βρέθηκε.' });
    const p = req.body || {}; const next = { ...b };
    if (p.status && ['pending', 'approved', 'waitlist', 'cancelled', 'done'].includes(p.status)) {
      if (ACTIVE.includes(p.status) && !ACTIVE.includes(b.status)) { const [bookings, blocks] = await Promise.all([all('booking'), all('block')]); const taken = busy(bookings, b.id); const blocked = new Set(blocks.map((x) => x.id)); if (span(b).some((d) => taken[d] || blocked.has(d))) return res.status(409).json({ error: 'Επικαλύπτεται με άλλη κράτηση ή κλειστή ημερομηνία.' }); }
      next.status = p.status;
    }
    for (const k of ['arrival', 'location', 'instructions', 'template', 'sessionCode', 'experienceName', 'form']) if (typeof p[k] === 'string') next[k] = str(p[k], 1500);
    if (typeof p.locationOn === 'boolean') next.locationOn = p.locationOn;
    if (DAY.test(p.date || '')) next.date = p.date;
    if (p.days) next.days = Math.max(1, Math.min(3, Number(p.days) || 1));
    res.json(await put('booking', b.id, next));
  });
  r.delete('/admin/booking/:code', requireAdmin, async (req, res) => { await query("DELETE FROM site23_records WHERE kind='booking' AND id=$1", [req.params.code]); res.json({ ok: true }); });
  // Προσκλήσεις: μία προσωπική για κάθε καταχωρισμένη φόρμα της παρέας (ή για όσες εγκρίθηκαν).
  r.post('/admin/booking/:code/invite', requireAdmin, async (req, res) => {
    const b = await get('booking', req.params.code); if (!b) return res.status(404).json({ error: 'Δεν βρέθηκε.' });
    const f = await intakes(b.id); const only = req.body?.approvedOnly !== false;
    const members = [...(b.members || [])];
    for (const x of f) if ((!only || x.approved === true) && !members.some((m) => m.intakeId === x.id)) members.push({ token: token(), intakeId: x.id, name: str(x.name, 80), code: code6(), arrived: false, arrival: '', instructions: '', template: '', villaId: '', villaToken: '' });
    res.json(await put('booking', b.id, { ...b, members }));
  });
  r.patch('/admin/member/:token', requireAdmin, async (req, res) => {
    const list = await all('booking'); const b = list.find((x) => (x.members || []).some((m) => m.token === req.params.token));
    if (!b) return res.status(404).json({ error: 'Δεν βρέθηκε.' });
    const p = req.body || {};
    const members = b.members.map((m) => { if (m.token !== req.params.token) return m; const n = { ...m }; for (const k of ['name', 'arrival', 'instructions', 'template', 'villaId', 'villaToken']) if (typeof p[k] === 'string') n[k] = str(p[k], 1500); if (typeof p.arrived === 'boolean') { n.arrived = p.arrived; n.arrivedAt = p.arrived ? Date.now() : null; } return n; });
    res.json(await put('booking', b.id, { ...b, members }));
  });
  r.post('/admin/block', requireAdmin, async (req, res) => {
    const d = str(req.body?.date, 10); if (!DAY.test(d)) return res.status(400).json({ error: 'Λάθος ημερομηνία.' });
    if (req.body?.on === false) await query("DELETE FROM site23_records WHERE kind='block' AND id=$1", [d]); else await put('block', d, { note: str(req.body?.note, 200) });
    res.json({ ok: true });
  });
  // Check-in: QR «dot23:<token>» ή προσωπικός κωδικός.
  r.post('/admin/checkin', requireAdmin, async (req, res) => {
    const raw = str(req.body?.value, 200); const tk = raw.startsWith('dot23:') ? raw.slice(6) : ''; const cd = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const list = await all('booking');
    const b = list.find((x) => (x.members || []).some((m) => (tk && m.token === tk) || (!tk && m.code === cd)));
    const m = b?.members.find((x) => (tk && x.token === tk) || (!tk && x.code === cd));
    if (!m) return res.status(404).json({ error: 'Η καταχώριση δεν βρέθηκε.' });
    if (b.status !== 'approved') return res.status(409).json({ error: `Η κράτηση δεν είναι εγκεκριμένη (${b.status}).`, member: m.name });
    const already = !!m.arrived;
    const members = b.members.map((x) => (x.token === m.token ? { ...x, arrived: true, arrivedAt: x.arrivedAt || Date.now() } : x));
    await put('booking', b.id, { ...b, members });
    const f = (await intakes(b.id)).find((x) => x.id === m.intakeId);
    res.json({ already, name: m.name, token: m.token, booking: b.id, experience: b.experienceName, date: b.date, sessionCode: b.sessionCode, approved: f?.approved === true, arrivedCount: members.filter((x) => x.arrived).length, total: members.length });
  });
  return r;
}
