import { movieArt } from '../lib/movieArt.js';
// 27.3.0 · 🔐 Κρυφή Στάση — Admin → Φωτογραφίες → «🔐 Κρυφή Στάση» (κάρτα 1–20 · TV 16:9 + κινητό 9:16)
export const pickArt = (n, phone = false) => movieArt(`pick_${String(n).padStart(2, '0')}${phone ? '_m' : ''}`) || '';
