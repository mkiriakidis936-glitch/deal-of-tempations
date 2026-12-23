// 23.1.0 · Πλήρη Escape Rooms (με απαντήσεις) σε ρύθμιση που ανοίγει μόνο το Admin· τα δημόσια δεδομένα κρατούν μόνο τον γρίφο.
import { appApi } from '@/api/apiClient';
import { escapeRooms } from './store';
import { setEscapeSecrets } from './engine';

export const FULL_KEY = 'escape_rooms_full';
async function rec() { return (await appApi.entities.AppSetting.filter({ key: FULL_KEY }, { limit: 1 })).items?.[0] || null; }
export async function loadEscapeFull() {
  try { const r = await rec(); if (Array.isArray(r?.value?.rooms)) return r.value.rooms; } catch { /* όχι Admin */ }
  return escapeRooms(); // παλιά αποθήκευση (πριν την 23.1.0)
}
export async function saveEscapeFull(rooms) { const r = await rec(); return r?.id ? appApi.entities.AppSetting.update(r.id, { value: { rooms } }) : appApi.entities.AppSetting.create({ key: FULL_KEY, value: { rooms } }); }
export async function loadEscapeSecrets() { const rooms = await loadEscapeFull(); setEscapeSecrets(rooms); return rooms; }
