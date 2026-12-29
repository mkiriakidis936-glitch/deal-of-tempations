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

// 27.1.2 · σταθερή φωτογραφία ανά παρτίδα (ίδια κάθε φορά για τον ίδιο κωδικό)
export function photoFor(key = '') {
  const list = openPhotos();
  if (!list.length) return '';
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

// 27.1.2 · ποια φωτογραφία ανοίγματος έχει ποια στάση του Τροχού (από τη λίστα των 20 που εγκρίθηκε)
export const POSE_OPEN = {
  w2_bed: [1, 20], w4_foot_stocks: [1, 20], w4_souvla: [2, 19], w4_suspension: [3, 18], w4_xcross: [3, 19],
  w3_tickle_tiptoe: [4], w4_barre_tiptoe: [4], w4_armsup_spreader: [5], w2_tiptoe: [5],
  w4_cuffs_arrest: [6], w4_cuffs_ankle: [6], w3_tickle_hogtie: [7], w4_tickle_hogtie: [7],
  w4_hogtie_rug: [8], w2_hogtie: [8], w4_hogtie_sofa: [9], w2_sofa: [9], w4_cuffs_sofa: [9], w4_tickle_group: [10],
  w2_chair: [11], w4_chair_heels: [11], w4_tickle_chair: [11], w4_tickle_feather: [12], w4_tickle_brush: [12],
  w2_feettoes: [13], w2_feet: [13], w4_crosslegged: [13], w4_mermaid: [14], w4_frogtie: [14],
  w4_backtoback: [15], w4_backtoback_floor: [15], w4_cuffs_pair: [16], w4_cuffs_flipflops: [16], w2_cuffs: [16],
  w3_serve: [17], w3_bounddance: [17], w4_ladder: [18],
};
export function poseOpenPhoto(itemId = '', seed = 0) {
  const nums = POSE_OPEN[itemId] || [];
  const urls = nums.map((n) => movieArt(OPEN_IDS[n - 1])).filter(Boolean);
  return urls.length ? urls[Math.abs(Number(seed) || 0) % urls.length] : '';
}
