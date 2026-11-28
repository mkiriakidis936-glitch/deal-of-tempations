// Κοινή κατάσταση σύνδεσης της συσκευής: πόσες αλλαγές περιμένουν να σταλούν (π.χ. έπεσε το WiFi).
let pendingWrites = 0;
const listeners = new Set();

export const getPendingWrites = () => pendingWrites;
export function setPendingWrites(count) {
  if (count === pendingWrites) return;
  pendingWrites = count;
  listeners.forEach((fn) => { try { fn(count); } catch { /* ignore */ } });
}
export function subscribePendingWrites(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Σφάλμα δικτύου ή προσωρινό σφάλμα server (επανεκκίνηση): η αλλαγή ξαναστέλνεται αργότερα.
// Σφάλμα 4xx (απαγόρευση/λάθος δεδομένα): ΔΕΝ ξαναστέλνεται.
export function isRetryableError(error) {
  const status = error?.status;
  if (!status) return true;
  return status === 408 || status === 429 || status >= 500;
}

// 13.0.1 · «Απασχολημένο» (ένα άλλο κινητό μόλις έστειλε ενέργεια): ξαναδοκιμάζει γρήγορα και σε τυχαία στιγμή,
// ώστε 8–10 κινητά που ψηφίζουν μαζί να μη χτυπούν όλα ταυτόχρονα κάθε 3″ και να μην ξεπερνούν το όριο των 25″ του server.
export const retryDelayFor = (error, fallback, rnd = Math.random) => (error?.data?.code === 'action_busy' ? 300 + Math.round(rnd() * 900) : fallback);
