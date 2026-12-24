// 25.0.0 · Ένα Tablet οδηγεί τη βραδιά ΚΑΙ ανάμεσα σε διαφορετικές συσκευές (όχι μόνο στον ίδιο browser).
// Το Tablet που οδηγεί ανανεώνει κάθε 5″ την «άδεια» του· αν σβήσει ή χαθεί, μετά από 15″ την παίρνει αυτόματα το επόμενο Tablet.
// Η κατάσταση της βραδιάς είναι ήδη στον server, οπότε το δεύτερο Tablet συνεχίζει από εκεί που έμεινε.
import express from 'express';
import { query } from './db.js';

export const LEASE_MS = 15000;
export const initDriveLease = () => query('CREATE TABLE IF NOT EXISTS drive_leases(session text primary key, tab text not null, until timestamptz not null)');

export function driveLeaseRoutes() {
  const r = express.Router();
  r.post('/', express.json({ limit: '2kb' }), async (req, res) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const session = String(req.body?.session || '').slice(0, 40); const tab = String(req.body?.tab || '').slice(0, 60);
    if (!session || !tab) return res.status(400).json({ error: 'session/tab' });
    try {
      if (req.body?.release) { await query('DELETE FROM drive_leases WHERE session = $1 AND tab = $2', [session, tab]); return res.json({ leader: false, released: true }); }
      const { rows } = await query(`INSERT INTO drive_leases(session, tab, until) VALUES ($1, $2, now() + ($3 || ' milliseconds')::interval)
        ON CONFLICT (session) DO UPDATE SET tab = EXCLUDED.tab, until = EXCLUDED.until
        WHERE drive_leases.tab = EXCLUDED.tab OR drive_leases.until < now() RETURNING tab`, [session, tab, String(LEASE_MS)]);
      res.set('Cache-Control', 'no-store').json({ leader: rows.length > 0 });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });
  return r;
}
