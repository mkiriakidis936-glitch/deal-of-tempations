// Δικοί σου ήχοι για το παιχνίδι (Admin → Φωτογραφίες & βίντεο → Site & TV → Ήχοι παιχνιδιού).
// Αν μια θέση έχει αρχείο, παίζει αυτό· αλλιώς παίζει ο ενσωματωμένος συνθετικός ήχος.

// 32.9.3 · Οι θέσεις ήχων (ετικέτες για το Admin) είναι στο @/data/gameSoundSlots, ώστε να μη φορτώνουν στο Site.

export const GAME_SOUNDS = {};

export function setGameSounds(map = {}) {
  for (const key of Object.keys(GAME_SOUNDS)) delete GAME_SOUNDS[key];
  for (const [key, url] of Object.entries(map || {})) if (typeof url === 'string' && url) GAME_SOUNDS[key] = url;
}

let lastAudio = null;
let fileLevel = 1; // 23.3.0 · 8α: ένταση TV από το Tablet
export const setFileVolume = (v) => { fileLevel = Math.max(0, Math.min(1, Number(v))); };
export function playSoundFile(url, volume = 0.9) {
  if (typeof window !== 'undefined' && window.__dotMuteAll) return; // 5.0 · MUTE ALL
  try {
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, volume * fileLevel));
    audio.play().catch(() => {});
    lastAudio = audio;
    return audio;
  } catch { return null; }
}
export const stopSoundFile = () => { try { lastAudio?.pause(); } catch { /* ignore */ } };

// Τυλίγει ένα αντικείμενο ήχων: αν υπάρχει δικό σου αρχείο για τη θέση, παίζει εκείνο.
export function withCustomSounds(prefix, sounds) {
  for (const key of Object.keys(sounds)) {
    const synth = sounds[key];
    sounds[key] = (...args) => {
      const url = GAME_SOUNDS[`${prefix}.${key}`];
      if (url) { playSoundFile(url); return undefined; }
      return synth(...args);
    };
  }
  return sounds;
}
