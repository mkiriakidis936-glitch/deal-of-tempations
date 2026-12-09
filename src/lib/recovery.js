// 28.0.0 · Αυτόματη ανάκτηση: TV, κινητά και Tablet ξαναβρίσκουν μόνα τους τη βραδιά μετά από
// πτώση δικτύου ή επανεκκίνηση του server, χωρίς να χαθεί τίποτα.

// Εφεδρικός έλεγχος: αν η ζωντανή σύνδεση δεν είναι ανοιχτή ή δεν έχει ακουστεί για 25″, διαβάζουμε την κατάσταση απευθείας.
export const SAFETY_POLL_MS = 8000;
export function needsSafetyPoll(health = {}, now = Date.now()) {
  if (!health.subscriptions) return false;
  if (health.state !== 'open') return true;
  return !health.lastSeen || now - health.lastSeen > 25000;
}

// Επαναλήψεις σύνδεσης στη βραδιά: 2″, 3″, 5″, 8″ και μετά κάθε 10″, για πάντα (μέχρι να μπει).
export const joinBackoff = (attempt = 0) => [2000, 3000, 5000, 8000][attempt] ?? 10000;

// Δοκιμάζει ξανά και ξανά μέχρι το try() να επιστρέψει true ή να γίνει stop(). Επιστρέφει stop().
export function keepTrying(tryOnce, { wait = setTimeout, clear = clearTimeout, onRetry = () => {} } = {}) {
  let alive = true;
  let timer = null;
  let attempt = 0;
  const run = async () => {
    if (!alive) return;
    let ok = false;
    try { ok = !!(await tryOnce()); } catch { ok = false; }
    if (ok || !alive) return;
    onRetry(attempt + 1);
    timer = wait(run, joinBackoff(attempt));
    attempt += 1;
  };
  run();
  return () => { alive = false; if (timer) clear(timer); };
}
