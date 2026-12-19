// 14.0.0 · Κοινό «κανάλι» αλλαγών μέσω Postgres (LISTEN/NOTIFY).
// Κάθε αλλαγή που στέλνει ένας server στις συσκευές του, τη λέει και στους άλλους servers (replicas) μέσω της βάσης,
// ώστε TV/κινητά/Tablet να βλέπουν τα ίδια όποιον server κι αν έχουν πετύχει. Με ένα replica δεν αλλάζει τίποτα.
// Ασφάλεια: αν η βάση δεν απαντά, το παιχνίδι συνεχίζει κανονικά στον ίδιο server· το κανάλι ξανασυνδέεται μόνο του.
// Απενεργοποίηση: REALTIME_BUS=off.
import crypto from 'node:crypto';

export const CHANNEL = 'dot_realtime';
// Το NOTIFY δέχεται έως 8000 bytes. Μεγαλύτερες εγγραφές (π.χ. κατάσταση βραδιάς) στέλνονται χωρίς data
// και ο άλλος server τις διαβάζει από τη βάση με το id.
export const MAX_INLINE_BYTES = 7000;

export function encodeEvent(instance, entity, event) {
  const base = { i: instance, e: entity, t: event?.type, id: event?.id ?? event?.data?.id ?? null, sc: event?.data?.sessionCode ?? null };
  // The receiving replica fetches large sessions by id. Avoid encoding the whole undo stack.
  if (entity === 'GameSession' && base.id && event?.type === 'update' && event.data?.state?.mg?.cg?.undo?.length >= 5) return JSON.stringify(base);
  const full = JSON.stringify({ ...base, d: event?.data ?? null });
  return Buffer.byteLength(full, 'utf8') <= MAX_INLINE_BYTES ? full : JSON.stringify(base);
}

export function decodeEvent(payload) {
  try {
    const m = JSON.parse(payload);
    if (!m || typeof m.e !== 'string' || typeof m.t !== 'string') return null;
    return m;
  } catch {
    return null;
  }
}

// pool: pg Pool (ή ψεύτικο στα tests) · deliver(entity, event): στέλνει στις συσκευές ΑΥΤΟΥ του server.
// fetchRecord(id) → η εγγραφή όπως τη βλέπουν οι συσκευές (για μεγάλα events χωρίς data).
export function createRealtimeBus({ pool, deliver, fetchRecord, enabled = process.env.REALTIME_BUS !== 'off', log = console, retryMs = 3000 } = {}) {
  const instance = crypto.randomBytes(6).toString('hex');
  let client = null;
  let stopped = false;
  let timer = null;
  const stats = { published: 0, received: 0, errors: 0, connected: false };

  const onNotification = async (msg) => {
    if (msg?.channel !== CHANNEL) return;
    const m = decodeEvent(msg.payload);
    if (!m || m.i === instance) return; // δικό μας: το έχουμε ήδη στείλει τοπικά
    stats.received += 1;
    let data = m.d;
    if (data == null && m.t !== 'delete' && m.id != null) {
      try { data = await fetchRecord(m.id); } catch (error) { stats.errors += 1; log.warn?.('[realtime] ανάγνωση εγγραφής απέτυχε:', error.message); return; }
      if (!data) return; // σβήστηκε στο μεταξύ
    }
    if (data == null) data = { id: m.id, ...(m.sc ? { sessionCode: m.sc } : {}) };
    try { deliver(m.e, { type: m.t, id: m.id, data }); } catch (error) { stats.errors += 1; log.warn?.('[realtime] παράδοση απέτυχε:', error.message); }
  };

  const scheduleReconnect = () => {
    stats.connected = false;
    if (stopped || timer) return;
    timer = setTimeout(() => { timer = null; connect(); }, retryMs);
    timer.unref?.();
  };

  async function connect() {
    if (!enabled || stopped) return;
    try {
      const c = await pool.connect();
      client = c;
      c.on('notification', onNotification);
      c.on('error', (error) => {
        stats.errors += 1;
        log.warn?.('[realtime] το κανάλι έκλεισε, ξανασυνδέεται:', error.message);
        try { c.release(true); } catch { /* ήδη κλειστό */ }
        if (client === c) client = null;
        scheduleReconnect();
      });
      await c.query(`LISTEN ${CHANNEL}`);
      stats.connected = true;
    } catch (error) {
      stats.errors += 1;
      log.warn?.('[realtime] σύνδεση καναλιού απέτυχε, νέα προσπάθεια:', error.message);
      if (client) { try { client.release(true); } catch { /* */ } client = null; }
      scheduleReconnect();
    }
  }

  return {
    instance,
    stats,
    start: connect,
    // Ποτέ δεν πετά σφάλμα: η τοπική παράδοση έχει ήδη γίνει.
    publish(entity, event) {
      if (!enabled || stopped) return;
      stats.published += 1;
      Promise.resolve()
        .then(() => pool.query('SELECT pg_notify($1, $2)', [CHANNEL, encodeEvent(instance, entity, event)]))
        .catch((error) => { stats.errors += 1; log.warn?.('[realtime] δημοσίευση απέτυχε:', error.message); });
    },
    async stop() {
      stopped = true;
      if (timer) { clearTimeout(timer); timer = null; }
      const c = client; client = null; stats.connected = false;
      if (c) { try { await c.query(`UNLISTEN ${CHANNEL}`); } catch { /* */ } try { c.release(); } catch { /* */ } }
    },
    _onNotification: onNotification, // για τα tests
  };
}
