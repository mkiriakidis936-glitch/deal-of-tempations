// Δικοί σου ήχοι για το παιχνίδι (Admin → Φωτογραφίες & βίντεο → Site & TV → Ήχοι παιχνιδιού).
// Αν μια θέση έχει αρχείο, παίζει αυτό· αλλιώς παίζει ο ενσωματωμένος συνθετικός ήχος.

export const GAME_SOUND_SLOTS = [
  { id: 'sfx.ok', label: '✅ Σωστό', where: 'Tablet & κινητά — επιτυχία' },
  { id: 'sfx.fail', label: '❌ Λάθος', where: 'Tablet & κινητά — αποτυχία' },
  { id: 'sfx.alarm', label: '🚨 Συναγερμός', where: 'ΣΤΟΠ, Κλείδωμα, προειδοποιήσεις' },
  { id: 'sfx.horn', label: '📯 Κόρνα', where: 'Λήξη χρόνου, αλλαγή φάσης' },
  { id: 'tv.dice', label: '🎲 Ζάρι', where: 'TV — ζαριά' },
  { id: 'tv.card', label: '🃏 Κάρτα', where: 'TV — αποκάλυψη κάρτας' },
  { id: 'tv.loot', label: '💰 Λεία', where: 'TV — κέρδος λείας' },
  { id: 'tv.arrest', label: '🚔 Σύλληψη', where: 'TV — χειροπέδες / σύλληψη' },
  { id: 'tv.market', label: '🕶️ Μαύρη αγορά', where: 'TV — μαύρη αγορά' },
  { id: 'tv.truth', label: '🟢 Αλήθεια', where: 'TV — ετυμηγορία αλήθεια' },
  { id: 'tv.lie', label: '🔴 Ψέμα', where: 'TV — ετυμηγορία ψέμα' },
  { id: 'tv.alert', label: '⚠️ Ειδοποίηση', where: 'TV — σημαντική ανακοίνωση' },
  { id: 'tv.round', label: '🔁 Νέος γύρος', where: 'TV — αρχή γύρου' },
  { id: 'tv.golden', label: '✨ Χρυσό λεπτό', where: 'TV — Χρυσό Λεπτό' },
  { id: 'tv.finale', label: '🥁 Φινάλε', where: 'TV — έναρξη φινάλε' },
  { id: 'tv.winner', label: '🏆 Νικήτρια', where: 'TV — ανακοίνωση νικήτριας' },
  { id: 'tv.crown', label: '👑 Στέψη', where: 'TV — τελετή στεφανώματος' },
  { id: 'tv.drama', label: '🎭 Δραματική στιγμή', where: 'TV — δραματική ανακοίνωση' },
  // 19.0.0 · Ήχος στούντιο
  { id: 'studio.drumroll', label: '🥁 Τύμπανα αποκάλυψης', where: 'TV — πριν ανοίξει βαλίτσα / νικήτρια' },
  { id: 'studio.applause', label: '👏 Χειροκρότημα', where: 'TV — νίκη, συμφωνία, φινάλε' },
  { id: 'studio.jingle', label: '🎺 Μουσικό σήμα', where: 'TV — αρχή πράξης, νικήτρια' },
  { id: 'studio.cymbal', label: '💥 Κύμβαλο', where: 'TV — μεγάλη στιγμή' },
  { id: 'studio.hit', label: '🔔 Χτύπημα αποκάλυψης', where: 'TV — αποκάλυψη ποινής / βαλίτσας' },
  { id: 'studio.sad', label: '📉 Κακό νέο', where: 'TV — παγίδα, «όχι συμφωνία»' },
  { id: 'studio.phone', label: '📞 Τηλέφωνο Τραπεζίτη', where: 'TV — ο Τραπεζίτης καλεί' },
  { id: 'studio.whoosh', label: '💨 Άνοιγμα βαλίτσας', where: 'TV — βαλίτσα ανοίγει' },
  { id: 'studio.buzzer', label: '📢 Λήξη χρόνου', where: 'TV — τέλος χρόνου' },
  // 28.0.0 · 🎧 DJ Κονσόλα (κουμπιά στο Tablet → TV) και μουσική του μοντάζ στους τίτλους τέλους
  { id: 'dj.airhorn', label: '📯 DJ · Airhorn', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.ooh', label: '😮 DJ · «Ουουου»', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.wow', label: '🤩 DJ · «Ουάου»', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.suspense', label: '😱 DJ · Σασπένς', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.rimshot', label: '🥁 DJ · Ba-dum-tss', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.scratch', label: '💿 DJ · Scratch', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.correct', label: '✅ DJ · Σωστό', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.wrong', label: '❌ DJ · Λάθος', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'dj.party', label: '🎉 DJ · Πάρτι', where: 'TV — κουμπί DJ Κονσόλας' },
  { id: 'music.montage', label: '🎞️ Μουσική μοντάζ', where: 'TV — μοντάζ φωτογραφιών στους τίτλους τέλους (παίζει σε λούπα)' },
];

export const GAME_SOUNDS = {};

export function setGameSounds(map = {}) {
  for (const key of Object.keys(GAME_SOUNDS)) delete GAME_SOUNDS[key];
  for (const [key, url] of Object.entries(map || {})) if (typeof url === 'string' && url) GAME_SOUNDS[key] = url;
}

let lastAudio = null;
let fileLevel = 1; // 23.3.0 · 8α: ένταση TV από το Tablet
export const setFileVolume = (v) => { fileLevel = Math.max(0, Math.min(1, Number(v))); };
export function playSoundFile(url, volume = 0.9) {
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
