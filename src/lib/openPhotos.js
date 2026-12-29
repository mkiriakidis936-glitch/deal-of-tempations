import { movieArt } from '@/lib/movieArt';
// 27.1.0 · οι 20 φωτογραφίες ανοίγματος (Admin → Φωτογραφίες → 🖼️ Φόντα οθονών → «Άνοιγμα εφαρμογής 1–20»).
// Το καλοκαίρι δείχνονται αυτόματα οι καλοκαιρινές (open_01_summer_16x9.jpg …) όπου υπάρχουν.
export const OPEN_IDS = Array.from({ length: 20 }, (_, i) => `open_${String(i + 1).padStart(2, '0')}`);
export const openPhotos = () => OPEN_IDS.map((id) => movieArt(id)).filter(Boolean);
export function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
