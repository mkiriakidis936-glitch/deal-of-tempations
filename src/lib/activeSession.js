import { appApi } from '@/api/apiClient';

const KEY = 'active_session';
let activeSessionWriteQueue = Promise.resolve();

export async function getActiveSessionCode({ strict = false } = {}) {
  try {
    const { items } = await appApi.entities.AppSetting.filter({ key: KEY }, { limit: 1 });
    return items?.[0]?.value || '';
  } catch (e) {
    console.error('active_session read failed', e);
    if (strict) throw e; // 28.0.0 · για τις επαναλήψεις σύνδεσης: «δεν απάντησε» ≠ «δεν παίζεται βραδιά»
    return '';
  }
}

export async function setActiveSessionCode(code) {
  const nextCode = String(code || '').trim().toUpperCase();
  if (!nextCode) return;
  activeSessionWriteQueue = activeSessionWriteQueue
    .catch(() => {})
    .then(async () => {
      // Έως 3 προσπάθειες: αν αποτύχει η εγγραφή, τα κινητά χωρίς κωδικό θα πήγαιναν σε λάθος βραδιά.
      for (let attempt = 0; ; attempt += 1) {
        try {
          const { items } = await appApi.entities.AppSetting.filter({ key: KEY }, { limit: 1 });
          const current = items?.[0] || null;
          if (current?.value === nextCode) return;
          if (current?.id) await appApi.entities.AppSetting.update(current.id, { value: nextCode });
          else await appApi.entities.AppSetting.create({ key: KEY, value: nextCode });
          return;
        } catch (error) {
          if (attempt >= 2 || error?.status === 401 || error?.status === 403) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
        }
      }
    })
    .catch((error) => {
      console.error('active_session write failed', error);
    });
  return activeSessionWriteQueue;
}

export function subscribeActiveSession(onCode) {
  return appApi.entities.AppSetting.subscribe((event) => {
    if (event?.data?.key !== KEY) return;
    if (event.type === 'delete') { onCode(''); return; }
    if (event?.data?.value) onCode(String(event.data.value).trim().toUpperCase());
  });
}
// 14.0.0 · Καμία ενεργή βραδιά (π.χ. τέλος πρόβας χωρίς προηγούμενη βραδιά): TV και κινητά πάνε σε αναμονή,
// αντί να μένουν σε κωδικό που σβήστηκε.
export async function clearActiveSessionCode(onlyIf = '') {
  activeSessionWriteQueue = activeSessionWriteQueue.catch(() => {}).then(async () => {
    const { items } = await appApi.entities.AppSetting.filter({ key: KEY }, { limit: 1 });
    const current = items?.[0];
    if (!current?.id || !current.value) return;
    if (onlyIf && String(current.value).toUpperCase() !== String(onlyIf).toUpperCase()) return; // άλλαξε στο μεταξύ: μην το πειράξεις
    await appApi.entities.AppSetting.update(current.id, { value: '' });
  }).catch((error) => console.error('active_session clear failed', error));
  return activeSessionWriteQueue;
}
