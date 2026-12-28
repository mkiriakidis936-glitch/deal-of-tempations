// 23.0.0 · Αποθήκευση Site: πρόχειρο (μόνο Admin), δημόσια έκδοση, ιστορικό, επαναφορά.
import { appApi, request } from '@/api/apiClient';
import { merge } from './model';

const rec = async (key) => (await appApi.entities.AppSetting.filter({ key }, { limit: 1 })).items?.[0] || null;
async function write(key, value) { const r = await rec(key); return r?.id ? appApi.entities.AppSetting.update(r.id, { value }) : appApi.entities.AppSetting.create({ key, value }); }
export async function loadLive() { try { return merge((await rec('site23_live'))?.value); } catch { return merge(null); } }
export async function loadDraft() { const r = await rec('site23_draft'); return r?.value ? merge(r.value) : loadLive(); }
export const saveDraft = (c) => write('site23_draft', c);
export async function loadHistory() { return (await rec('site23_history'))?.value?.items || []; }
export async function publish(c, by = 'Admin') {
  const prev = await rec('site23_live');
  const items = await loadHistory();
  if (prev?.value) items.unshift({ id: Date.now().toString(36), at: new Date().toISOString(), by, content: prev.value });
  await write('site23_history', { items: items.slice(0, 30) });
  await write('site23_live', c);
  await write('site23_draft', c);
}
export async function restore(item) { await write('site23_draft', item.content); }
// Κρατήσεις (server/site23.js)
export const api = {
  calendar: () => request('GET', '/api/site23/calendar'),
  book: (b) => request('POST', '/api/site23/booking', b),
  group: (c) => request('GET', `/api/site23/group/${encodeURIComponent(c)}`),
  byCode: (c) => request('GET', `/api/site23/code/${encodeURIComponent(c)}`),
  again: (t, date, waitlist = false, edition) => request('POST', `/api/site23/again/${encodeURIComponent(t)}`, { date, waitlist, edition }), // 25.1.0 · edition
  prefill: (t) => request('GET', `/api/site23/prefill/${encodeURIComponent(t)}`),
  me: (t) => request('GET', `/api/site23/me/${encodeURIComponent(t)}`),
  bookings: () => request('GET', '/api/site23/admin/bookings'),
  patch: (c, p) => request('PATCH', `/api/site23/admin/booking/${encodeURIComponent(c)}`, p),
  remove: (c) => request('DELETE', `/api/site23/admin/booking/${encodeURIComponent(c)}`),
  invite: (c, approvedOnly = true) => request('POST', `/api/site23/admin/booking/${encodeURIComponent(c)}/invite`, { approvedOnly }),
  member: (t, p) => request('PATCH', `/api/site23/admin/member/${encodeURIComponent(t)}`, p),
  block: (date, on = true, note = '') => request('POST', '/api/site23/admin/block', { date, on, note }),
  checkin: (value) => request('POST', '/api/site23/admin/checkin', { value }),
};
