// 25.1.0 · Λεξικό ελληνικής ορθογραφίας (hunspell el_GR από το πακέτο dictionary-el) για το Admin → 🩺 Έλεγχοι.
// Ο έλεγχος τρέχει στον browser του Admin· ο server μόνο σερβίρει τα δύο αρχεία του λεξικού.
import express from 'express';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { requireAdmin } from './auth.js';

const require = createRequire(import.meta.url);
const dir = () => { try { return path.dirname(require.resolve('dictionary-el')); } catch { return ''; } };

export function spellRoutes() {
  const r = express.Router();
  r.get('/dict/:file', requireAdmin, (req, res) => {
    const f = { aff: 'index.aff', dic: 'index.dic' }[req.params.file];
    const d = dir();
    if (!f || !d || !fs.existsSync(path.join(d, f))) return res.status(404).json({ error: 'Δεν βρέθηκε το λεξικό.' });
    res.set('Cache-Control', 'private, max-age=86400');
    res.type('text/plain; charset=utf-8');
    fs.createReadStream(path.join(d, f)).pipe(res);
  });
  return r;
}
