// 17.0.0 · Selfie παικτριών. Κάθε κοπέλα βγάζει selfie από το κινητό της (POST /api/entities/selfie) και ο server
// τη γράφει στο state.selfies = { [playerId]: '/media/selfie-….jpg' }. Εδώ κρατάμε έναν γρήγορο κατάλογο
// (id → url, όνομα → url) ώστε ΚΑΘΕ avatar της εφαρμογής (TV, Tablet, κινητό) να δείχνει το πρόσωπο αντί για αρχικό.
const byId = new Map();
const byName = new Map();
let sig = '';

export function syncSelfies(state) {
  const map = state?.selfies && typeof state.selfies === 'object' ? state.selfies : {};
  const players = Array.isArray(state?.players) ? state.players : [];
  const next = JSON.stringify(map) + players.map((p) => `${p?.id}:${p?.name}`).join('|');
  if (next === sig) return;
  sig = next;
  byId.clear(); byName.clear();
  for (const [id, url] of Object.entries(map)) {
    if (typeof url !== 'string' || !/^\/media\/selfie-[\w.-]+\.jpg$/.test(url)) continue;
    byId.set(id, url);
    const name = players.find((p) => p?.id === id)?.name;
    if (name) byName.set(String(name).trim().toLocaleLowerCase('el'), url);
  }
}

export const selfieById = (id) => (id ? byId.get(id) || '' : '');
export const selfieByName = (name) => (name ? byName.get(String(name).trim().toLocaleLowerCase('el')) || '' : '');

/** Φωτογραφία → τετράγωνη JPEG 360px (κέντρο), ως data URL. Μικρό αρχείο (~25–40KB), γρήγορο ανέβασμα. */
export async function squareJpeg(file, size = 360) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url; });
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - s) / 2;
    const sy = Math.max(0, (img.naturalHeight - s) / 2 - s * 0.08); // λίγο πιο πάνω: το πρόσωπο είναι συνήθως στο πάνω μισό
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    c.getContext('2d').drawImage(img, sx, sy, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
