// 28.0.0 · ✅ Τεστ πριν τη βραδιά: το Tablet στέλνει σήμα (state.testPing), TV και κινητά απαντούν.
// Καθαρή συνάρτηση: από τις απαντήσεις φτιάχνει τη λίστα ✅ / 🟠 / ⛔ με το «πώς το φτιάχνεις».
export const TEST_WAIT_MS = 8000; // τόσο περιμένουμε τις απαντήσεις πριν βγει η τελική αναφορά
export const testPingPatch = (now = Date.now()) => ({ testPing: { at: now } });
// Η TV/το κινητό απαντά μόνο σε φρέσκο τεστ (όχι σε παλιό όταν ανοίγει αργότερα).
export const testFresh = (ping, now = Date.now()) => !!(ping?.at && now - ping.at >= 0 && now - ping.at < 60000);

export function testReport({ ping, ack, players = [], now = Date.now(), serverMs = null, liveOk = true, selfies = 0 } = {}) {
  if (!ping?.at) return { state: 'idle', checks: [] };
  const done = now - ping.at >= TEST_WAIT_MS;
  const a = ack && Number(ack.at) === Number(ping.at) ? ack : { tv: null, players: {} };
  const humans = players.filter((p) => p && !p.bot);
  const out = [];
  const add = (id, level, title, fix = '') => out.push({ id, level, title, fix });

  if (serverMs == null) add('server', done ? 'bad' : 'wait', done ? 'Ο server δεν απάντησε' : 'Server…', 'Έλεγξε το WiFi του Tablet και ότι το Railway είναι Online.');
  else add('server', serverMs > 1500 ? 'warn' : 'ok', `Server & βάση: ${serverMs}ms`, serverMs > 1500 ? 'Αργή σύνδεση: δοκίμασε πιο κοντά στο router ή άλλο δίκτυο.' : '');
  add('live', liveOk ? 'ok' : 'warn', liveOk ? 'Ζωντανή σύνδεση Tablet: ανοιχτή' : 'Ζωντανή σύνδεση Tablet: επανασυνδέεται', liveOk ? '' : 'Περίμενε λίγα δευτερόλεπτα· αν μείνει, ανανέωσε το Tablet.');

  if (!a.tv) add('tv', done ? 'bad' : 'wait', done ? 'Η TV δεν απάντησε' : 'TV…', 'Άνοιξε την TV στη βραδιά (Admin → Απόψε → 📺 Άνοιξε την TV).');
  else {
    add('tv', a.tv.ms > 3000 ? 'warn' : 'ok', `TV απάντησε σε ${(a.tv.ms / 1000).toFixed(1)}″${a.tv.w ? ` · ${a.tv.w}×${a.tv.h}` : ''}`);
    add('tv-sound', a.tv.sound ? 'ok' : 'bad', a.tv.sound ? 'Ήχος TV: ξεκλείδωτος (άκουσες το «ντινγκ»;)' : 'Ήχος TV: κλειδωμένος', 'Πάτα μία φορά οπουδήποτε στην οθόνη της TV.');
    add('tv-voice', a.tv.voice ? 'ok' : 'warn', a.tv.voice ? 'Ελληνική φωνή στην TV: υπάρχει' : 'Ελληνική φωνή στην TV: δεν βρέθηκε', a.tv.voice ? '' : 'Η Φωνή παρουσιαστή δεν θα ακούγεται σε αυτή την TV (όλα τα άλλα δουλεύουν).');
    if (a.tv.w && a.tv.w < a.tv.h) add('tv-orient', 'warn', 'Η TV φαίνεται κάθετη', 'Γύρισέ τη οριζόντια ή άνοιξε σε πλήρη οθόνη.');
  }

  if (!humans.length) add('phones', 'bad', 'Δεν έχει μπει καμία παίκτρια', 'Δείξε το QR της βραδιάς.');
  else {
    const ok = humans.filter((p) => a.players?.[p.id]);
    const miss = humans.filter((p) => !a.players?.[p.id]);
    const slow = ok.filter((p) => a.players[p.id].ms > 4000);
    const level = !miss.length ? (slow.length ? 'warn' : 'ok') : done ? (ok.length ? 'warn' : 'bad') : 'wait';
    add('phones', level, `Κινητά απάντησαν: ${ok.length}/${humans.length}`, miss.length ? `${done ? 'Δεν απάντησαν' : 'Περιμένουμε'}: ${miss.map((p) => p.name).join(', ')} — ας ανοίξουν ξανά τη σελίδα του παιχνιδιού.` : slow.length ? `Αργά: ${slow.map((p) => p.name).join(', ')}` : '');
    add('selfies', selfies >= humans.length ? 'ok' : 'warn', `Σέλφι: ${Math.min(selfies, humans.length)}/${humans.length}`, selfies >= humans.length ? '' : 'Όποια δεν έχει σέλφι, ας τη βγάλει από το κινητό (φαίνεται στην TV, στο μοντάζ και στο Βιβλίο).');
  }

  const bad = out.filter((c) => c.level === 'bad').length;
  const warn = out.filter((c) => c.level === 'warn').length;
  const waiting = out.some((c) => c.level === 'wait');
  return { state: waiting && !done ? 'running' : 'done', checks: out, bad, warn, ok: !bad };
}
