// 27.0.0 · 📸 Paparazzi: φωτογραφίες από τα κινητά την ώρα δοκιμασίας άλλης παίκτριας (state.snaps, από τον server).
import { trialOf } from '../data/modes/campaignContent.js';

export const SNAP_SHOW_MS = 7000;
export const canSnap = (cg, myId) => !!cg?.trial && !cg.trial.done && !!cg.trial.pid && cg.trial.pid !== myId;
// Λεζάντα: «από την Χ · Δοκιμασία της Υ».
export function snapCaption(s, players = []) {
  const name = (id) => players.find((p) => p.id === id)?.name || '—';
  const t = s?.trial?.id ? trialOf(s.trial.id) : null;
  return `από την ${name(s.by)}${s?.trial?.pid ? ` · ${t?.title || 'Δοκιμασία'} της ${name(s.trial.pid)}` : ''}`;
}
export const snapCaptions = (snaps = [], cg = {}, players = []) => (snaps || []).filter((s) => s?.url).map((s) => ({ url: s.url, at: s.at, caption: snapCaption(s, players) }));
// Η πιο πρόσφατη φωτογραφία, όσο φαίνεται ακόμα στην TV.
export const liveSnap = (snaps = [], now = Date.now()) => { const s = (snaps || [])[snaps.length - 1]; return s && now - s.at < SNAP_SHOW_MS ? s : null; };
