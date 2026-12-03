// 20.0.0 · Ντουλάπα Δώρων: αποθήκευση στο AppSetting «gift_wardrobe» (μόνο Admin/Tablet).
import { appApi } from '@/api/apiClient';

export const WARDROBE_KEY = 'gift_wardrobe';
// ---------- Ντουλάπα Δώρων (AppSetting) ----------
export async function loadWardrobe() {
  const { items } = await appApi.entities.AppSetting.filter({ key: WARDROBE_KEY }, { limit: 1 });
  const v = items?.[0]?.value;
  return { id: items?.[0]?.id || null, list: Array.isArray(v) ? v : [] };
}
export async function saveWardrobe(id, list) {
  if (id) return appApi.entities.AppSetting.update(id, { value: list });
  const rec = await appApi.entities.AppSetting.create({ key: WARDROBE_KEY, value: list });
  return rec;
}
