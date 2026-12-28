// 23.0.0 · THE FIRST IMPRESSION · κρατήσεις, κοινός σύνδεσμος παρέας, προσωπικές προσκλήσεις/σελίδες και check-in.
// Δεν επανεισάγεται το παλιό υποχρεωτικό σύστημα «Διοργανώσεων»: οι φόρμες μένουν αυτόνομες και απλώς φέρουν τον κωδικό παρέας.
import express from 'express';
import { randomBytes } from 'node:crypto';
import { query } from './db.js';
import { requireAdmin } from './auth.js';
import { sendToSubscription } from './push.js'; // 23.1.0
import { mailConfigured, sendEmail } from './mail.js';

// 25.1.0 · Διάρκεια φόρμας από την εμπειρία της κράτησης (48ωρο/72ωρο) ή από τις ημέρες.
const formatOf = (b) => (['h48', 'h72', 'tower'].includes(b.kind) ? b.kind : (b.days >= 3 ? 'h72' : b.days === 2 ? 'h48' : 'quick'));
export const initSite23 = () => query('CREATE TABLE IF NOT EXISTS site23_records(id text primary key, kind text not null, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now())');
const code6 = () => Array.from(randomBytes(6), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const token = () => randomBytes(18).toString('base64url');
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// Πραγματική ημερομηνία (όχι 2026-99-99 ή 31 Φεβρουαρίου) και η σημερινή μέρα στην Ελλάδα.
export const realDay = (d) => { if (typeof d !== 'string' || !DAY.test(d)) return false; const t = new Date(d + 'T12:00:00Z'); return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === d; };
export const todayAthens = (now = Date.now()) => new Date(now).toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' });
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

// 23.1.0 · Υπενθυμίσεις 7 μέρες, 1 μέρα και 3 ώρες πριν: ώρα άφιξης και τι να φέρει (push στο κινητό και email αν έχει ρυθμιστεί).
export const REMINDERS = [['d7', 7 * 864e5, '7 μέρες'], ['d1', 864e5, 'αύριο'], ['h3', 3 * 36e5, 'σε 3 ώρες']];
const athensAt = (date, time) => { const t = /^\d{2}:\d{2}$/.test(time || '') ? time : '20:00'; const guess = Date.parse(`${date}T${t}:00Z`); const off = (new Date(guess).toLocaleString('en-US', { timeZone: 'Europe/Athens', timeZoneName: 'shortOffset' }).match(/GMT([+-]\d+)/) || [])[1]; return guess - (Number(off) || 2) * 36e5; };
export async function sendSiteReminders(now = Date.now()) {
  const content = await liveContent();
  let sent = 0;
  for (const b of await all('booking')) {
    if (b.status !== 'approved' || !DAY.test(b.date || '')) continue;
    const ex = (content.experiences || []).find((x) => x.id === b.experience) || {};
    let changed = false;
    const members = [];
    for (const m of b.members || []) {
      const at = athensAt(b.date, m.arrival || b.arrival);
      const done = new Set(m.reminded || []);
      let push = m.push || [];
      for (const [key, before, label] of REMINDERS) {
        if (done.has(key) || now < at - before || now > at) continue;
        if (now > at - before + 6 * 36e5 && key !== 'h3') { done.add(key); changed = true; continue; } // χαμένο παράθυρο: δεν στέλνεται αργά
        const time = m.arrival || b.arrival;
        let villaPack = [];
        if (m.villaId && m.villaToken) { try { const { rows } = await query("SELECT doc FROM villa_production WHERE id=$1", [m.villaId]); const doc = rows[0]?.doc; const g = doc?.guests?.find((x) => x.token === m.villaToken); villaPack = (g?.packing || []).filter((x) => !(g?.packed || []).includes(x)); } catch { /* χωρίς Villa */ } }
        const bring = (villaPack.length ? villaPack : [ex.bring]).filter(Boolean).join(' · ');
        const title = `⏰ ${b.experienceName} · ${label}`;
        const body = `${time ? `Άφιξη ${time}. ` : ''}${bring ? `Φέρε: ${bring}` : ''}`.trim();
        const url = `/me/${m.token}`;
        if (m.remind) { const keep = []; for (const sub of push) if (await sendToSubscription(sub, { title, body, url })) keep.push(sub); push = keep; }
        const f = mailConfigured() ? (await intakes(b.id)).find((x) => x.id === m.intakeId) : null;
        if (f?.email) await sendEmail(f.email, title, `${body}\n\nΗ σελίδα σου: ${process.env.PUBLIC_URL || ''}${url}`).catch(() => {});
        done.add(key); changed = true; sent += 1;
      }
      members.push({ ...m, push, reminded: [...done] });
    }
    if (changed) await put('booking', b.id, { ...b, members });
  }
  return sent;
}
export function startSiteReminders() { const t = setInterval(() => { sendSiteReminders().catch((e) => console.error('[site-reminders]', e.message)); }, 5 * 60_000); t.unref?.(); }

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
  // Μία κράτηση: από το Site (αρχηγός) ή από το «Ξανά μαζί» (23.1.0).
  async function makeBooking(b, extra = {}) {
    const out = (code, body, doc = null) => ({ code, body, doc });
        const exp = str(b.experience, 60), date = str(b.date, 10), name = str(b.name, 80), email = str(b.email, 200).toLowerCase(), phone = str(b.phone, 25);
    const days = Math.max(1, Math.min(3, Number(b.days) || 1)), size = Math.max(1, Math.min(40, Number(b.size) || 1));
    if (!exp || !realDay(date) || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return out(400, { error: 'Συμπλήρωσε εμπειρία, ημερομηνία, όνομα και σωστό email.' });
    if (date < todayAthens()) return out(400, { error: 'Η ημερομηνία έχει περάσει. Διάλεξε άλλη.' });
    if (phone && !/^[+\d\s().-]{6,25}$/.test(phone)) return out(400, { error: 'Έλεγξε το κινητό.' });
    if (b.adult !== true) return out(400, { error: 'Απαιτείται επιβεβαίωση 18+.' });
    const content = await liveContent();
    // Ίδιες προεπιλογές με το Site (src/site23/model.js) όταν δεν έχουν οριστεί δικές σου εμπειρίες.
    const DEF = [['classic', 'DEAL OF TEMPATIONS · Μία βραδιά', '/forms?mode=deal_movie', 'classic'], ['h48', 'Μαραθώνιος 48 ωρών', '/forms?mode=deal_movie', 'h48'], ['h72', 'Μαραθώνιος 72 ωρών', '/forms?mode=deal_movie', 'h72'], ['bachelorette', 'Bachelorette Edition', '/bachelorette', 'bachelorette'], ['tower', 'The Black Tower', '/forms?mode=deal_movie&experience=tower', 'tower']].map(([id, name, form, invite]) => ({ id, name, form, invite }));
    const ex = (content.experiences?.length ? content.experiences : DEF).find((x) => x.id === exp && x.visible !== false);
    if (!ex) return out(400, { error: 'Η εμπειρία δεν είναι διαθέσιμη.' });
    const [bookings, blocks] = await Promise.all([all('booking'), all('block')]);
    const want = { date, days }; const taken = busy(bookings); const blocked = new Set(blocks.map((x) => x.id));
    const clash = span(want).some((d) => taken[d] || blocked.has(d));
    if (clash && !b.waitlist) return out(409, { error: 'Η ημερομηνία δεν είναι διαθέσιμη. Μπορείς να μπεις σε λίστα αναμονής.', waitlistable: true });
    const id = 'DOT-' + code6();
    const doc = await put('booking', id, { experience: exp, kind: str(ex.kind, 20), experienceName: str(ex.name, 120), /* 25.1.0 · kind */ form: str(ex.form, 200) || '/forms', date, days, size, leader: { name, email, phone }, notes: str(b.notes, 1000), edition: b.edition === 'summer' ? 'summer' : 'winter', occasion: str(b.occasion, 120), prefs: str(b.prefs, 1000), /* 25.0.0 · έκδοση, περίσταση, προτιμήσεις & όρια */ ...extra, status: clash ? 'waitlist' : 'pending', members: [], arrival: '', location: '', locationOn: false, instructions: '', template: ex.invite || 'classic', sessionCode: '', at: Date.now() });
    return out(200, { code: doc.id, status: doc.status, link: `/join/${doc.id}` }, doc);
  }
  r.post('/booking', limit, async (req, res) => { const r0 = await makeBooking(req.body || {}); res.status(r0.code).json(r0.body); });
  // Κοινός σύνδεσμος παρέας (δημόσιο): μόνο ό,τι χρειάζεται για να συμπληρώσει η καθεμία τη δική της φόρμα.
  r.get('/group/:code', async (req, res) => {
    const b = await get('booking', req.params.code);
    if (!b) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const f = await intakes(b.id);
    res.json({ code: b.id, experience: b.experienceName, date: b.date, days: b.days, size: b.size, status: b.status, done: f.length, form: b.form, leader: b.leader.name, edition: b.edition || 'winter', format: formatOf(b) }); // 25.0.0 · edition · 25.1.0 · format
  });
  // Προσωπική σελίδα / πρόσκληση (δημόσιο με ιδιωτικό token).
  r.get('/me/:token', async (req, res) => {
    const list = await all('booking');
    const b = list.find((x) => (x.members || []).some((m) => m.token === req.params.token));
    const m = b?.members.find((x) => x.token === req.params.token);
    if (!m) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const content = await liveContent();
    const ex = (content.experiences || []).find((x) => x.id === b.experience) || {};
    const at = Date.parse(`${b.date}T12:00:00Z`);
    const teasers = (ex.teasers || []).filter((t) => t && (t.text || t.media)).map((t) => { const open = Date.now() >= at - (Number(t.days) || 0) * 864e5; return open ? { days: Number(t.days) || 0, text: t.text || '', media: t.media || '', open } : { days: Number(t.days) || 0, open }; }).sort((x, y) => y.days - x.days);
    const nxt = b.next ? await get('booking', b.next) : null;
    res.json({ token: m.token, kind: ex.kind || b.experience, teasers, remind: (m.push || []).length > 0, past: b.status === 'done' || Date.now() > at + Math.max(1, b.days || 1) * 864e5, again: nxt ? { code: nxt.id, date: nxt.date, status: nxt.status, form: nxt.form, edition: nxt.edition || 'winter' } : null, edition: b.edition || 'winter', /* 25.1.0 */ name: m.name, experience: b.experienceName, duration: ex.duration || '', date: b.date, days: b.days, arrival: m.arrival || b.arrival, code: m.code, qr: 'dot23:' + m.token, location: b.locationOn ? b.location : '', instructions: [b.instructions, m.instructions].filter(Boolean).join('\n\n'), template: m.template || b.template, arrived: !!m.arrived, sessionCode: m.arrived ? b.sessionCode : '', villa: m.villaId && m.villaToken ? { id: m.villaId, token: m.villaToken } : null, form: b.form, group: b.id, program: ex.program || '', contact: content.contact || {} });
  });

  // «Η πρόσκλησή μου» από το Site: προσωπικός κωδικός → προσωπικός σύνδεσμος (με όριο προσπαθειών).
  r.get('/code/:code', limit, async (req, res) => {
    const cd = str(req.params.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const b = (await all('booking')).find((x) => (x.members || []).some((m) => m.code === cd));
    const m = b?.members.find((x) => x.code === cd);
    if (!m) return res.status(404).json({ error: 'Ο κωδικός δεν βρέθηκε.' });
    res.json({ token: m.token });
  });
  // 23.1.0 · Υπενθυμίσεις: η παίκτρια ενεργοποιεί ειδοποιήσεις από την προσωπική της σελίδα.
  r.post('/me/:token/push', limit, async (req, res) => {
    const sub = req.body?.subscription;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth || JSON.stringify(sub).length > 2000) return res.status(400).json({ error: 'Μη έγκυρη συνδρομή.' });
    const b = (await all('booking')).find((x) => (x.members || []).some((m) => m.token === req.params.token));
    if (!b) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const members = b.members.map((m) => (m.token === req.params.token ? { ...m, push: [...(m.push || []).filter((x) => x.endpoint !== sub.endpoint), sub].slice(-4), remind: true } : m));
    await put('booking', b.id, { ...b, members });
    res.json({ ok: true });
  });
  // 23.1.0 · «Ξανά μαζί»: νέα κράτηση με την ίδια εμπειρία, το ίδιο μέγεθος παρέας και την ίδια αρχηγό· διαλέγεις μόνο ημερομηνία.
  r.post('/again/:token', limit, async (req, res) => {
    const list = await all('booking');
    const old = list.find((x) => (x.members || []).some((m) => m.token === req.params.token));
    if (!old) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const r0 = await makeBooking({ experience: old.experience, date: req.body?.date, days: old.days, size: old.size, name: old.leader?.name, email: old.leader?.email, phone: old.leader?.phone, notes: `Ξανά μαζί · από ${old.id}`, adult: true, waitlist: !!req.body?.waitlist, edition: ['summer', 'winter'].includes(req.body?.edition) ? req.body.edition : (old.edition || 'winter'), occasion: old.occasion, prefs: old.prefs }, { again: old.id }); // 25.1.0 · κρατά την έκδοση (αλλάζει από την παρέα)
    if (r0.code !== 200) return res.status(r0.code).json(r0.body);
    await put('booking', old.id, { ...old, next: r0.doc.id });
    res.json(r0.body);
  });
  // Προσυμπλήρωση της φόρμας για τη νέα βραδιά με τις απαντήσεις της προηγούμενης (μόνο με τον προσωπικό σύνδεσμο).
  r.get('/prefill/:token', limit, async (req, res) => {
    const b = (await all('booking')).find((x) => (x.members || []).some((m) => m.token === req.params.token));
    const m = b?.members.find((x) => x.token === req.params.token);
    if (!m) return res.status(404).json({ error: 'Ο σύνδεσμος δεν ισχύει.' });
    const f = (await intakes(b.id)).find((x) => x.id === m.intakeId);
    if (!f) return res.status(404).json({ error: 'Δεν βρέθηκε η προηγούμενη φόρμα.' });
    const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
    res.json({ ...pick(f, ['name', 'email', 'phone', 'pajamaStyle', 'nailColor', 'bringsOwnSlippers', 'slipperType', 'footSensitivity', 'ticklish']), movieProfile: pick(f.movieProfile || {}, ['format', 'shoeType', 'shoeSize', 'sockType', 'health', 'favGames']) });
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
      next.status = p.status;
    }
    for (const k of ['arrival', 'location', 'instructions', 'template', 'sessionCode', 'experienceName', 'form']) if (typeof p[k] === 'string') next[k] = str(p[k], 1500);
    if (typeof p.locationOn === 'boolean') next.locationOn = p.locationOn;
    if (p.date !== undefined && p.date !== b.date) {
      if (!realDay(p.date)) return res.status(400).json({ error: 'Λάθος ημερομηνία.' });
      if (p.date < todayAthens()) return res.status(400).json({ error: 'Η ημερομηνία έχει περάσει. Διάλεξε άλλη.' });
      next.date = p.date;
      next.members = (b.members || []).map((m) => ({ ...m, reminded: [] })); // νέα μέρα → οι υπενθυμίσεις ξαναστέλνονται
    }
    if (p.days) next.days = Math.max(1, Math.min(3, Number(p.days) || 1));
    // Ενεργοποίηση ή αλλαγή ημερών: ποτέ πάνω σε άλλη κράτηση ή κλειστή ημερομηνία.
    if (ACTIVE.includes(next.status) && (!ACTIVE.includes(b.status) || next.date !== b.date || next.days !== b.days)) {
      const [bookings, blocks] = await Promise.all([all('booking'), all('block')]);
      const taken = busy(bookings, b.id); const blocked = new Set(blocks.map((x) => x.id));
      if (span(next).some((d) => taken[d] || blocked.has(d))) return res.status(409).json({ error: 'Επικαλύπτεται με άλλη κράτηση ή κλειστή ημερομηνία.' });
    }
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
    const d = str(req.body?.date, 10); if (!realDay(d)) return res.status(400).json({ error: 'Λάθος ημερομηνία.' });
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
