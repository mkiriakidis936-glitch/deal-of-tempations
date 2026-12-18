// 32.5.0 · Release 3.0 Beta 5 · 💾 Πρότυπα βραδιάς (18): αποθηκεύεις ολόκληρη βραδιά (διάρκεια, πρόγραμμα πράξεων με
// mini-games / ομαδικές / κουτιά / Banker / Speed round, Mini φινάλε, ομάδες) και την ξαναφορτώνεις με ένα κλικ.
// Αποθήκευση στον server (AppSetting «night_templates») ώστε να υπάρχουν σε κάθε συσκευή.
import { appApi } from '../api/apiClient.js';
export { templateFromNight, templateFromPlan, teamsFromNames } from './nightTemplatesCore.js';

export const TEMPLATES_KEY = 'night_templates';
const MAX = 30;

export async function loadTemplates(strict = false) {
  try {
    const { items } = await appApi.entities.AppSetting.filter({ key: TEMPLATES_KEY }, { limit: 1 });
    return Array.isArray(items?.[0]?.value) ? items[0].value : [];
  } catch (error) { if (strict) throw error; return []; }
}
async function write(list) {
  const { items } = await appApi.entities.AppSetting.filter({ key: TEMPLATES_KEY }, { limit: 1 });
  const rec = items?.[0];
  if (rec?.id) await appApi.entities.AppSetting.update(rec.id, { value: list });
  else await appApi.entities.AppSetting.create({ key: TEMPLATES_KEY, value: list });
  return list;
}
export async function saveTemplate(tpl) {
  const list = (await loadTemplates(true)).filter((t) => t.name !== tpl.name);
  if (list.length >= MAX) throw new Error('Υπάρχουν 30 πρότυπα. Αφαίρεσε ένα από το Tablet ή ενημέρωσε υπάρχον πρότυπο.');
  return write([tpl, ...list]);
}
export async function deleteTemplate(id) {
  return write((await loadTemplates(true)).filter((t) => t.id !== id));
}
