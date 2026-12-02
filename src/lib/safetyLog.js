// 14.0.0 · Καταγραφή ΣΤΟΠ / PASS για ΟΛΑ τα modes.
// Καθαρό module (ο server το τρέχει σε κάθε αλλαγή βραδιάς, τα tests το ελέγχουν). Δεν αλλάζει το παιχνίδι:
// μόνο σημειώνει ποια ζήτησε ΣΤΟΠ/PASS και πότε, για να το βλέπει η διοργανώτρια (Tablet → 🛡️ Ασφάλεια).

export const SAFETY_LOG_MAX = 300;

const isPassAction = (a) => !!a && typeof a === 'object' && !!a.playerId && (/pass/i.test(String(a.type || '')) || String(a.value || '') === 'pass');

// Τι «φαίνεται» από την κατάσταση: ΣΤΟΠ (κεντρικό ή του mode) και η τελευταία ενέργεια PASS κινητού.
export function safetySignals(state = {}) {
  const s = state && typeof state === 'object' ? state : {};
  const mg = s.mg && typeof s.mg === 'object' ? s.mg : {};
  const stopped = !!s.stopActive || !!mg.stop;
  const action = mg.playerAction;
  return {
    stopped,
    stopAt: Number(mg.stopAt) || Number(s.gamePausedAt) || 0,
    stopBy: mg.stopBy || (s.stopActive ? 'tablet' : ''),
    stopPid: mg.stopPid || mg.stopPlayerId || '',
    pass: isPassAction(action) ? { pid: String(action.playerId), at: Number(action.at) || 0, type: String(action.type || 'pass') } : null,
  };
}

// prev/next: safetySignals(...) · names: playerId → όνομα · now: ώρα server.
// Επιστρέφει νέες εγγραφές { id, k: 'stop' | 'resume' | 'pass', at, by, pid, name }. Το id είναι σταθερό, άρα ίδιο
// γεγονός που φτάνει δύο φορές (π.χ. από δύο replicas) γράφεται μία.
export function detectSafetyEvents(prev, next, names = {}, now = Date.now()) {
  const out = [];
  const p = prev || { stopped: false, pass: null };
  if (next.stopped && !p.stopped) {
    const at = next.stopAt || now;
    // Το κινητό γράφει stopBy = id της παίκτριας· Tablet/Admin γράφουν 'admin' ή τίποτα.
    const pid = next.stopPid || (names[next.stopBy] ? next.stopBy : '');
    out.push({ id: `stop:${at}`, k: 'stop', at, by: pid ? 'mobile' : (next.stopBy || 'tablet'), pid, name: names[pid] || '' });
  }
  if (!next.stopped && p.stopped) {
    const at = now;
    out.push({ id: `resume:${p.stopAt || at}`, k: 'resume', at, by: '', pid: '', name: '' });
  }
  if (next.pass && (!p.pass || p.pass.at !== next.pass.at || p.pass.pid !== next.pass.pid)) {
    out.push({ id: `pass:${next.pass.pid}:${next.pass.at}`, k: 'pass', at: next.pass.at || now, by: 'mobile', pid: next.pass.pid, name: names[next.pass.pid] || '', type: next.pass.type });
  }
  return out;
}

// Προσθέτει χωρίς διπλά (ίδιο id) και κρατά τις τελευταίες SAFETY_LOG_MAX.
export function mergeSafetyLog(items = [], add = []) {
  const seen = new Set(items.map((x) => x.id));
  const merged = [...items, ...add.filter((x) => !seen.has(x.id))];
  return merged.slice(-SAFETY_LOG_MAX);
}

// Σύνοψη για την οθόνη: πόσα ΣΤΟΠ/PASS, ανά παίκτρια.
export function safetySummary(items = []) {
  const byPlayer = {};
  for (const x of items) {
    if (!x.pid) continue;
    const r = (byPlayer[x.pid] ||= { name: x.name || x.pid, stop: 0, pass: 0 });
    if (x.k === 'stop') r.stop += 1;
    if (x.k === 'pass') r.pass += 1;
  }
  return { stops: items.filter((x) => x.k === 'stop').length, passes: items.filter((x) => x.k === 'pass').length, byPlayer };
}
