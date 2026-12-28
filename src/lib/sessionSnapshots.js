// 23.3.0 · Upgrade 2.0 / 1γ–1δ: αντίγραφα της παρτίδας στον server (GameSessionSnapshot) και επαναφορά τους.
// Τα αντίγραφα μόνο προστίθενται· η επαναφορά κρατά ΠΡΩΤΑ αντίγραφο της τωρινής κατάστασης, άρα αναιρείται κι αυτή.
import { appApi } from '@/api/apiClient';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Ο server ενώνει (merge) το statePatch· για πλήρη αντικατάσταση, ό,τι δεν υπάρχει στο αντίγραφο στέλνεται ως null.
export function replacePatch(cur, snap) {
  if (!isObj(cur) || !isObj(snap)) return snap;
  const out = {};
  for (const k of Object.keys(cur)) if (!(k in snap)) out[k] = null;
  for (const [k, v] of Object.entries(snap)) out[k] = isObj(cur[k]) && isObj(v) ? replacePatch(cur[k], v) : v;
  return out;
}

export async function saveSessionSnapshot(session, label) {
  const state = session?.state || {};
  return appApi.entities.GameSessionSnapshot.create({
    sessionId: session.id, sessionCode: session.sessionCode, mode: state.mode || session.mode || '',
    stage: Number(state.stage ?? 0), playerCount: Array.isArray(state.players) ? state.players.length : 0,
    label, state: JSON.parse(JSON.stringify(state)), sourceUpdatedAt: session.updated_date || session.created_date || null,
  });
}

// Αυτόματο αντίγραφο από το Tablet (κλείσιμο πράξης). Μία φορά για κάθε κλείσιμο, και μετά από ανανέωση.
export async function autoSnapshot(sessionCode, stamp, label) {
  const key = `dot_snap_${String(sessionCode).toUpperCase()}`;
  try { if (localStorage.getItem(key) === String(stamp)) return null; } catch { /* χωρίς storage */ }
  const { items } = await appApi.entities.GameSession.filter({ sessionCode }, { limit: 1 });
  if (!items?.[0]) return null;
  const rec = await saveSessionSnapshot(items[0], label);
  try { localStorage.setItem(key, String(stamp)); } catch { /* χωρίς storage */ }
  return rec;
}

export async function listSnapshots(sessionCode) {
  const { items } = await appApi.entities.GameSessionSnapshot.filter({ sessionCode }, { sort: '-created_date', limit: 30 });
  return items || [];
}

export async function restoreSnapshot(session, snap) {
  await saveSessionSnapshot(session, 'Αυτόματο στιγμιότυπο πριν από επαναφορά');
  return appApi.entities.GameSession.update(session.id, { statePatch: replacePatch(session.state || {}, snap.state || {}) });
}
