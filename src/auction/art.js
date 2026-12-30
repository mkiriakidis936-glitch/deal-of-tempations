import { movieArt } from '../lib/movieArt.js';
// 27.4.0 · Admin → Φωτογραφίες → «🔨 Δημοπρασία στάσεων» / «⏱ Ρεκόρ αντοχής»
export const aucArt = (n, phone = false) => movieArt(`auc_${n}${phone ? '_m' : ''}`) || '';
export const blackArt = (phone = false) => movieArt(`black_1${phone ? '_m' : ''}`) || '';
export const holdArt = (pose) => movieArt(`hold_${pose}`) || '';
export const boardArt = () => movieArt('hold_board') || '';
