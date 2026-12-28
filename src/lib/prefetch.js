// 26.1.0 · 📥 «Ετοίμασε συσκευές»: πριν τη βραδιά, TV, Tablet και κινητά κατεβάζουν από πριν όλες τις
// φωτογραφίες (στο σωστό μέγεθος της συσκευής) και τους ήχους του παιχνιδιού. Αν μετά πέσει το Wi-Fi, είναι ήδη εκεί.
import { useEffect, useRef, useState } from 'react';
import { MOVIE_MEGA_SECTIONS } from '@/data/modes/movieMedia';
import { movieArt } from '@/lib/movieArt';
import { ART, PHOTO } from '@/data/brandArt';
import { IMAGE_SLOTS, PHOTO_SPOTS } from '@/data/mediaSlots';
import { GAME_SOUNDS } from '@/lib/gameSounds';
import { EXTRA_PHOTOS } from '@/lib/extraPhotos';
import { pingScreen } from '@/lib/screens';

const isImg = (u) => typeof u === 'string' && /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i.test(u);
const isAudio = (u) => typeof u === 'string' && /\.(mp3|m4a|wav|ogg|aac)(\?|#|$)/i.test(u);

// Κάθε συσκευή κατεβάζει μόνο ό,τι δείχνει η ίδια. Θέση χωρίς δηλωμένη οθόνη: την παίρνουν όλες.
const SURFACE = { tv: 'tv', tv2: 'tv', tv3: 'tv', tablet: 'tablet', host: 'tablet', control: 'tablet', play: 'mobile' };
export const usedOn = (slot, screen) => !SURFACE[screen] || !slot?.surfaces?.length || slot.surfaces.includes(SURFACE[screen]);

export function prefetchList(screen) {
  const out = new Set();
  const add = (u) => { if (isImg(u)) out.add(u); };
  for (const s of MOVIE_MEGA_SECTIONS) {
    if (s.kind === 'video') continue;
    if (usedOn(s, screen)) add(movieArt(s.id));
    else if (SURFACE[screen] !== 'tv' && s.id.endsWith('_tv') && s.surfaces.includes('tv') && !movieArt(s.id.slice(0, -3))) add(movieArt(s.id)); // χωρίς δική του, το κινητό/Tablet δείχνει της TV (phoneArt)
  }
  const slots = new Map([...IMAGE_SLOTS, ...PHOTO_SPOTS].map((s) => [s.id, s]));
  for (const [id, v] of [...Object.entries(ART), ...Object.entries(PHOTO)]) if (usedOn(slots.get(id), screen)) add(v);
  if (SURFACE[screen] !== 'tablet') EXTRA_PHOTOS.forEach(add); // Αναμονή: TV & κινητά
  const sounds = new Set();
  for (const v of Object.values(GAME_SOUNDS)) if (isAudio(v)) sounds.add(v);
  return { images: [...out], sounds: [...sounds] };
}

// true = κατέβηκε (ή ο server λέει ότι δεν υπάρχει πια, άρα δεν λείπει κάτι)· false = απέτυχε.
const loadAny = (u) => fetch(u, { credentials: 'same-origin' }).then(async (r) => { if (r.ok) await r.blob(); return r.ok || r.status === 404 || r.status === 410; }).catch(() => false);
const loadImg = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(true); im.onerror = () => ok(loadAny(u)); im.src = u; });

export async function runPrefetch(onProgress, stopped = () => false, screen = '', { list = prefetchList(screen), img = loadImg, any = loadAny } = {}) {
  let todo = [...list.images.map((u) => [u, img]), ...list.sounds.map((u) => [u, any])];
  const total = todo.length;
  let done = 0;
  const pct = () => (total ? Math.floor((done / total) * 100) : 100);
  onProgress?.(total ? 0 : 100);
  for (let round = 0; round < 2 && todo.length && !stopped(); round += 1) { // όσα απέτυχαν ξαναδοκιμάζονται μία φορά
    const failed = [];
    let i = 0;
    const worker = async () => {
      while (i < todo.length && !stopped()) {
        const job = todo[i++];
        if (await job[1](job[0])) { done += 1; onProgress?.(pct()); } else failed.push(job);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    todo = failed;
  }
  return { total, done, pct: pct(), complete: done === total };
}

// Σε κάθε συσκευή: όταν το Tablet στείλει state.prefetch.at, κατεβάζει τα δικά της και στέλνει την πρόοδο (%).
// «Έτοιμη» (100) μόνο αν κατέβηκαν όλα. Επιστρέφει { pct, missing } όσο έχει κάτι να δείξει.
export function usePrefetch(prefetch, screen) {
  const [view, setView] = useState(null);
  const seen = useRef(0);
  useEffect(() => {
    const at = Number(prefetch?.at) || 0;
    if (!at || at === seen.current || Date.now() - at > 30 * 60000) return undefined;
    seen.current = at;
    let alive = true; let last = 0;
    const timers = [];
    const send = (pre) => alive && pingScreen(screen, { pre, preAt: at });
    runPrefetch((p) => {
      if (!alive) return;
      setView({ pct: p, missing: 0 });
      if (Date.now() - last > 4500) { last = Date.now(); send(p); }
    }, () => !alive, screen).then((r) => {
      if (!alive) return;
      setView({ pct: r.pct, missing: r.total - r.done });
      for (const ms of [0, 4500, 9500]) timers.push(setTimeout(() => send(r.pct), ms)); // ο server κρατά ένα σήμα ανά 4″
      timers.push(setTimeout(() => alive && setView(null), r.complete ? 6000 : 15000));
    });
    return () => { alive = false; seen.current = 0; timers.forEach(clearTimeout); };
  }, [prefetch?.at, screen]);
  return view;
}
