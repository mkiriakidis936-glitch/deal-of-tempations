// 33.2.0 · Privacy Mode — κοινός διακόπτης για όλες τις οθόνες.
import express from 'express';
import { requireAdmin } from './auth.js';
import { query } from './db.js';

const ID = 'privacy-mode';
export function privacyRoutes() {
  const r = express.Router();
  r.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  r.get('/', async (_req, res) => {
    try {
      const { rows } = await query('SELECT data FROM records WHERE id = $1', [ID]);
      res.json({ on: !!rows[0]?.data?.on });
    } catch { res.status(503).json({ error: 'Μη διαθέσιμο.' }); }
  });
  r.put('/', requireAdmin, async (req, res) => {
    try {
      const on = req.body?.on === true;
      await query(`INSERT INTO records (id, entity, data) VALUES ($1,'PrivacyMode',$2)
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_date = now()`, [ID, JSON.stringify({ on })]);
      res.json({ on });
    } catch { res.status(503).json({ error: 'Μη διαθέσιμο.' }); }
  });
  return r;
}
