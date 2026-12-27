import express from 'express';
import crypto from 'node:crypto';
import { requireAdmin } from './auth.js';
import { query } from './db.js';
import { presenterOk, saveFans, saveAudVotes } from './entities.js';

// Ζωντανές κάμερες (Tablet / κινητά) → TV & Στούντιο (WebRTC, απευθείας μέσα στο WiFi).
// Ο server μεταφέρει ΜΟΝΟ τη «χειραψία» (SDP). Η εικόνα δεν περνά ποτέ από εδώ και δεν αποθηκεύεται.
// Έως MAX_CAMS κάμερες ανά βραδιά. Κινητό-κάμερα μπαίνει με «εισιτήριο» από το Στούντιο (QR), χωρίς login διαχειριστή·
// μετά απαντά στις οθόνες με το δικό της κλειδί (camKey). Όλα ζουν στη μνήμη και λήγουν μόνα τους.
const ROOM_TTL = 6 * 60 * 60 * 1000;
const VIEWER_TTL = 2 * 60 * 1000;
const TICKET_TTL = 15 * 60 * 1000;
const MAX_VIEWERS = 16; // 19.0.0 · και οι θεατές του δημόσιου LIVE λινκ
const MAX_CAMS = 4;
const MAX_SDP = 24 * 1024;

// code → { cams: Map(camId → { key, label, startedAt, seenAt, viewers: Map(viewerId → { offer, answer, at }) }), tickets: Map(ticket → expiresAt) }
const rooms = new Map();
// 20.0.0 · ψήφοι κοινού του LIVE: token → Map(συσκευή → pid)
const fanVotes = new Map();
const audVotes = new Map(); // 4.0.0 · `${token}|${pollId}` → Map(voter → optId)
// Η ψηφοφορία του κοινού που φαίνεται στο LIVE (μόνο ό,τι χρειάζεται η σελίδα).
const pollOf = (data) => { const p = data?.state?.mg?.cg?.audPoll; if (!p || typeof p !== 'object' || !p.id) return null; return { id: String(p.id), kind: ['winner', 'trial', 'tie'].includes(p.kind) ? p.kind : 'penalty', title: String(p.title || '').slice(0, 120), options: (Array.isArray(p.options) ? p.options : []).slice(0, 6).map((o) => ({ id: String(o?.id || ''), label: String(o?.label || '').slice(0, 80) })), open: !!p.open, until: Number(p.until) || 0, result: p.result || null }; };
const voterKey = (req, device = '') => `${req.ip || req.socket?.remoteAddress || '?'}|${String(device || req.get?.('user-agent') || '').slice(0, 60)}`;


const codeOf = (req) => String(req.params.code || '').trim().toUpperCase().slice(0, 12);
const validSdp = (sdp) => typeof sdp === 'string' && sdp.length > 20 && sdp.length <= MAX_SDP && sdp.startsWith('v=0');
const isAdmin = (req) => req.user?.role === 'admin';
const token = () => crypto.randomBytes(8).toString('hex');
const cleanLabel = (s, fallback) => String(s || '').replace(/[<>]/g, '').trim().slice(0, 30) || fallback;
const roomOf = (code) => {
  if (!rooms.has(code)) rooms.set(code, { cams: new Map(), tickets: new Map() });
  return rooms.get(code);
};
const camOf = (req, camId) => rooms.get(codeOf(req))?.cams.get(String(camId || ''));

function sweep() {
  const now = Date.now();
  for (const [code, room] of rooms) {
    for (const [camId, cam] of room.cams) {
      if (now - cam.startedAt > ROOM_TTL) { room.cams.delete(camId); continue; }
      for (const [id, viewer] of cam.viewers) if (now - viewer.at > VIEWER_TTL) cam.viewers.delete(id);
    }
    for (const [t, exp] of room.tickets) if (exp < now) room.tickets.delete(t);
    if (!room.cams.size && !room.tickets.size) rooms.delete(code);
  }
}
setInterval(sweep, 30_000).unref?.();

// Απλό όριο ανά IP για τα δημόσια αιτήματα (TV, κινητά-κάμερες).
const hits = new Map();
function limited(req) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = hits.get(ip) || { at: now, n: 0 };
  if (now - bucket.at > 60_000) { bucket.at = now; bucket.n = 0; }
  bucket.n += 1;
  hits.set(ip, bucket);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.at > 60_000) hits.delete(k);
  return bucket.n > 240;
}

function addCam(code, label) {
  const room = roomOf(code);
  if (room.cams.size >= MAX_CAMS) return null;
  const camId = token();
  const cam = { key: token() + token(), label: cleanLabel(label, `Κάμερα ${room.cams.size + 1}`), startedAt: Date.now(), seenAt: Date.now(), viewers: new Map() };
  room.cams.set(camId, cam);
  return { camId, camKey: cam.key, label: cam.label };
}
// Η κάμερα (admin ή όποια έχει το κλειδί της) απαντά στις οθόνες.
const camAuth = (req, cam, key) => !!cam && (isAdmin(req) || (typeof key === 'string' && key.length > 10 && key === cam.key));

export function cameraRoutes() {
  const r = express.Router();

  // 19.0.0 · Δημόσιο LIVE λινκ: /live/<token> → κωδικός βραδιάς + ενεργές κάμερες, ΜΟΝΟ όσο η διοργανώτρια το έχει ανοιχτό.
  r.get('/live/:token', async (req, res, next) => {
    try {
      if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
      const t = String(req.params.token || '');
      if (!/^[a-f0-9]{16,64}$/.test(t)) return res.status(404).json({ error: 'Το λινκ δεν υπάρχει.' });
      const { rows } = await query("SELECT data FROM records WHERE entity = 'GameSession' AND data->'state'->'live'->>'token' = $1 ORDER BY updated_date DESC LIMIT 1", [t]);
      const data = rows[0]?.data;
      if (!data) return res.status(404).json({ error: 'Το λινκ δεν υπάρχει.' });
      if (!data.state?.live?.on) return res.set('Cache-Control', 'no-store').json({ on: false });
      // 34.0.0 · Λειτουργία Απορρήτου: τίποτα (κάμερες, ονόματα, ψήφοι) όσο είναι ανοιχτή
      if (data.state?.privacy) return res.set('Cache-Control', 'no-store').json({ on: true, privacy: true, sessionCode: String(data.sessionCode || '').toUpperCase(), cams: [], players: [], fans: {}, poll: null, pollVotes: {} });
      const code = String(data.sessionCode || '').toUpperCase();
      const room = rooms.get(code);
      const now = Date.now();
      const cams = room ? [...room.cams].filter(([, c]) => now - c.seenAt < 15_000).map(([camId, c]) => ({ camId, label: c.label })) : [];
      // 20.0.0 · για την ψήφο «Η αγαπημένη του κοινού»: μόνο ονόματα + selfie (τίποτα ιδιωτικό)
      const players = (data.state?.players || []).filter((p) => p && !p.bot).map((p) => ({ id: p.id, name: p.name, selfie: data.state?.selfies?.[p.id] || '' }));
      const poll = pollOf(data); // 4.0.0 · 🗳️ Κοινό ψηφίζει
      const pollVotes = poll ? (data.state?.audVotes?.[poll.id] || {}) : {};
      const myPoll = poll ? audVotes.get(`${t}|${poll.id}`)?.get(voterKey(req, req.query.device)) || null : null;
      const deskMsg = (data.state?.desk?.msgs || []).filter((m) => m && (m.to === 'live' || m.to === 'devices')).map(({ id, text, at }) => ({ id, text, at })).at(-1) || null; // 19.0.0 · Director's Desk
      const active = String(data.state?.camera?.camId || ''); // 34.0.0 · ποια κάμερα είναι «στον αέρα» (MULTI-CAMERA DIRECTOR)
      return res.set('Cache-Control', 'no-store').json({ on: true, sessionCode: code, experience365: !!data.state?.experience365 && !data.state?.privacy && !data.state?.mg?.stop && !data.state?.suiteStop, cams, active, deskMsg, players, fans: data.state?.fans || {}, myFan: fanVotes.get(t)?.get(voterKey(req, req.query.device)) || null, poll, pollVotes, myPoll });
    } catch (e) { return next(e); }
  });
  // 20.0.0 · «Η αγαπημένη του κοινού»: οι θεατές του LIVE ψηφίζουν (1 ψήφος ανά συσκευή/δίκτυο, αλλάζει όποτε θέλουν).
  r.post('/live/:token/fan', async (req, res, next) => {
    try {
      if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
      const t = String(req.params.token || '');
      const pid = String(req.body?.pid || '');
      if (!/^[a-f0-9]{16,64}$/.test(t) || !/^[\w-]{1,80}$/.test(pid)) return res.status(400).json({ error: 'Λάθος ψήφος.' });
      const { rows } = await query("SELECT id, data FROM records WHERE entity = 'GameSession' AND data->'state'->'live'->>'token' = $1 ORDER BY updated_date DESC LIMIT 1", [t]);
      const rec = rows[0];
      if (!rec?.data?.state?.live?.on) return res.status(404).json({ error: 'Η μετάδοση δεν είναι ανοιχτή.' });
      if (!(rec.data.state.players || []).some((p) => p?.id === pid && !p.bot)) return res.status(400).json({ error: 'Λάθος ψήφος.' });
      if (!fanVotes.has(t)) fanVotes.set(t, new Map());
      const votes = fanVotes.get(t);
      votes.set(voterKey(req, req.body?.device), pid);
      const fans = {};
      for (const v of votes.values()) fans[v] = (fans[v] || 0) + 1;
      await saveFans(rec.id, fans);
      return res.json({ ok: true, fans });
    } catch (e) { return next(e); }
  });
  // 4.0.0 · 🗳️ Κοινό ψηφίζει: 1 ψήφος ανά συσκευή/δίκτυο, αλλάζει όσο η ψηφοφορία είναι ανοιχτή.
  r.post('/live/:token/poll', async (req, res, next) => {
    try {
      if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
      const t = String(req.params.token || '');
      const pollId = String(req.body?.pollId || '');
      const opt = String(req.body?.opt || '');
      if (!/^[a-f0-9]{16,64}$/.test(t) || !/^[\w-]{1,40}$/.test(pollId) || !/^[\w-]{1,80}$/.test(opt)) return res.status(400).json({ error: 'Λάθος ψήφος.' });
      const { rows } = await query("SELECT id, data FROM records WHERE entity = 'GameSession' AND data->'state'->'live'->>'token' = $1 ORDER BY updated_date DESC LIMIT 1", [t]);
      const rec = rows[0];
      if (!rec?.data?.state?.live?.on) return res.status(404).json({ error: 'Η μετάδοση δεν είναι ανοιχτή.' });
      const poll = pollOf(rec.data);
      if (!poll || poll.id !== pollId || !poll.open || Date.now() > poll.until + 5000) return res.status(409).json({ error: 'Η ψηφοφορία έκλεισε.' });
      if (!poll.options.some((o) => o.id === opt)) return res.status(400).json({ error: 'Λάθος ψήφος.' });
      const key = `${t}|${pollId}`;
      if (!audVotes.has(key)) { audVotes.clear(); audVotes.set(key, new Map()); } // κρατάμε μόνο την τρέχουσα ψηφοφορία
      const votes = audVotes.get(key);
      votes.set(voterKey(req, req.body?.device), opt);
      const counts = {};
      for (const v of votes.values()) counts[v] = (counts[v] || 0) + 1;
      await saveAudVotes(rec.id, pollId, counts);
      return res.json({ ok: true, counts });
    } catch (e) { return next(e); }
  });
  // 19.0.0 · Η Παρουσιάστρια ανοίγει κάμερα από το κινητό της (χωρίς QR): αρκεί να είναι η ορισμένη Παρουσιάστρια.
  r.post('/:code/presenter-cam', async (req, res, next) => {
    try {
      if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
      const { playerId, pin, label } = req.body || {};
      if (typeof playerId !== 'string' || !(await presenterOk(codeOf(req), playerId, pin))) return res.status(403).json({ error: 'Μόνο η Παρουσιάστρια ανοίγει κάμερα από εδώ.' });
      const out = addCam(codeOf(req), label || 'Παρουσιάστρια');
      if (!out) return res.status(429).json({ error: `Έως ${MAX_CAMS} κάμερες ανά βραδιά.` });
      return res.json(out);
    } catch (e) { return next(e); }
  });

  // Admin (Tablet): ξεκινά κάμερα για μια συνεδρία.
  r.post('/:code/start', requireAdmin, (req, res) => {
    const out = addCam(codeOf(req), req.body?.label || 'Tablet');
    if (!out) return res.status(429).json({ error: `Έως ${MAX_CAMS} κάμερες ανά βραδιά.` });
    res.json(out);
  });
  // Admin: σταματά όλες τις κάμερες της συνεδρίας.
  r.delete('/:code', requireAdmin, (req, res) => {
    rooms.delete(codeOf(req));
    res.json({ success: true });
  });
  // Admin (Στούντιο): εισιτήριο για να γίνει ένα κινητό κάμερα (QR). Ισχύει 15′ και για έως MAX_CAMS κάμερες.
  r.post('/:code/ticket', requireAdmin, (req, res) => {
    const t = token() + token();
    roomOf(codeOf(req)).tickets.set(t, Date.now() + TICKET_TTL);
    res.json({ ticket: t, expiresAt: Date.now() + TICKET_TTL });
  });
  // Admin (Στούντιο): ποιες κάμερες είναι ενεργές.
  r.get('/:code/cams', requireAdmin, (req, res) => {
    const room = rooms.get(codeOf(req));
    const now = Date.now();
    const cams = room ? [...room.cams].map(([camId, c]) => ({ camId, label: c.label, startedAt: c.startedAt, online: now - c.seenAt < 10_000, viewers: c.viewers.size })) : [];
    res.set('Cache-Control', 'no-store').json({ cams, max: MAX_CAMS });
  });
  // Κινητό-κάμερα: μπαίνει με εισιτήριο.
  r.post('/:code/cam', (req, res) => {
    if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
    const room = rooms.get(codeOf(req));
    const exp = room?.tickets.get(String(req.body?.ticket || ''));
    if (!exp || exp < Date.now()) return res.status(403).json({ error: 'Το QR της κάμερας έληξε. Πάρε νέο από το Στούντιο.' });
    const out = addCam(codeOf(req), req.body?.label);
    if (!out) return res.status(429).json({ error: `Έως ${MAX_CAMS} κάμερες ανά βραδιά.` });
    res.json(out);
  });
  // Μία κάμερα σταματά (admin ή η ίδια με το κλειδί της).
  r.delete('/:code/cam/:camId', (req, res) => {
    const cam = camOf(req, req.params.camId);
    if (!camAuth(req, cam, req.body?.camKey || req.query.key)) return res.status(cam ? 401 : 404).json({ error: 'Δεν επιτρέπεται.' });
    rooms.get(codeOf(req)).cams.delete(String(req.params.camId));
    res.json({ success: true });
  });

  // TV / Στούντιο: στέλνει την πρότασή του (offer) για να δει μια κάμερα.
  r.post('/:code/viewer', (req, res) => {
    if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
    const { camId, sdp } = req.body || {};
    const cam = camOf(req, camId);
    if (!cam) return res.status(404).json({ error: 'Η κάμερα δεν είναι ενεργή.' });
    if (!validSdp(sdp)) return res.status(400).json({ error: 'Μη έγκυρη σύνδεση.' });
    if (cam.viewers.size >= MAX_VIEWERS) return res.status(429).json({ error: 'Πολλές οθόνες συνδεδεμένες στην κάμερα.' });
    const viewerId = token();
    cam.viewers.set(viewerId, { offer: sdp, answer: null, at: Date.now() });
    res.json({ viewerId });
  });

  // TV / Στούντιο: περιμένει την απάντηση της κάμερας.
  r.get('/:code/viewer/:viewerId', (req, res) => {
    if (limited(req)) return res.status(429).json({ error: 'Πολλά αιτήματα.' });
    const room = rooms.get(codeOf(req));
    let viewer = null;
    for (const cam of room?.cams.values() || []) { viewer = cam.viewers.get(String(req.params.viewerId)); if (viewer) break; }
    if (!viewer) return res.status(404).json({ error: 'Η σύνδεση έληξε.' });
    res.set('Cache-Control', 'no-store').json({ answer: viewer.answer });
  });

  // Κάμερα: βλέπει ποιες οθόνες περιμένουν και απαντά (admin ή με το κλειδί της).
  r.get('/:code/pending', (req, res) => {
    const cam = camOf(req, req.query.camId);
    if (!cam) return res.status(isAdmin(req) || req.query.key ? 404 : 401).json({ error: 'Η κάμερα δεν είναι ενεργή.' });
    if (!camAuth(req, cam, req.query.key)) return res.status(401).json({ error: 'Unauthorized' });
    cam.seenAt = Date.now();
    const pending = [...cam.viewers].filter(([, v]) => !v.answer).map(([viewerId, v]) => ({ viewerId, sdp: v.offer }));
    res.set('Cache-Control', 'no-store').json({ pending, viewers: cam.viewers.size });
  });
  r.post('/:code/answer', (req, res) => {
    const { camId, camKey, viewerId, sdp } = req.body || {};
    const cam = camOf(req, camId);
    if (!cam) return res.status(404).json({ error: 'Η κάμερα δεν είναι ενεργή.' });
    if (!camAuth(req, cam, camKey)) return res.status(401).json({ error: 'Unauthorized' });
    const viewer = cam.viewers.get(String(viewerId));
    if (!viewer) return res.status(404).json({ error: 'Η οθόνη αποσυνδέθηκε.' });
    if (!validSdp(sdp)) return res.status(400).json({ error: 'Μη έγκυρη σύνδεση.' });
    viewer.answer = sdp;
    viewer.at = Date.now();
    res.json({ success: true });
  });

  return r;
}

// Για τα tests.
export const __cameraRooms = rooms;
