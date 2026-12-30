import { pauseEscape, resumeEscape } from '../src/escape/engine.js';

// ΣΤΟΠ: τα χρονόμετρα του Game Factory, του Black Tower και του Escape παγώνουν και συνεχίζουν από εκεί που έμειναν.
// Ο server σημειώνει πότε ξεκίνησε η παύση (haltAt) και στην άρση μεταφέρει κάθε προθεσμία κατά τη διάρκειά της.
export const halted = (state) => !!(state?.suiteStop || state?.stopActive || state?.mg?.stop);

const shift = (until, from, by) => (until > from ? until + by : until);

// Escape: όσο κρατά το ΣΤΟΠ μένει σε παύση και συνεχίζει μόνο του. Ό,τι έβαλε σε παύση η διοργανώτρια δεν το αγγίζει.
function holdEscape(state, now) {
  const e = state.mg?.cg?.escRoom;
  if (!e) return state;
  const stop = halted(state);
  let cg = state.mg.cg;
  if (stop && e.status === 'running') { cg = pauseEscape(cg, state.haltAt || now); cg = { ...cg, escRoom: { ...cg.escRoom, byStop: true } }; }
  else if (!stop && e.status === 'paused' && e.byStop) cg = resumeEscape(cg, now);
  return cg === state.mg.cg ? state : { ...state, mg: { ...state.mg, cg } };
}

export function holdClocks(before, after, now = Date.now()) {
  return holdEscape(shiftClocks(before, after, now), now);
}

function shiftClocks(before, after, now) {
  const { haltAt: _old, ...next } = after;
  if (halted(after)) return { ...next, haltAt: halted(before) && before.haltAt ? before.haltAt : now };
  const from = halted(before) ? before.haltAt : 0;
  if (!from) return next;
  const by = Math.max(0, now - from);
  if (next.tower) {
    const move = (t) => ({ ...t, until: shift(t.until, from, by) });
    next.tower = move(next.tower);
    if (next.tower.lanes) next.tower.lanes = next.tower.lanes.map(move);
  }
  // 27.4.0 · 🔨 Δημοπρασία & ⏱ Αντοχή: ο χρόνος του ΣΤΟΠ δεν μετράει
  const cg = next.mg?.cg;
  if (cg?.auc?.phase === 'bid') next.mg = { ...next.mg, cg: { ...next.mg.cg, auc: { ...cg.auc, until: shift(cg.auc.until, from, by) } } };
  // 28.1.0 · 🎰 Ρουλέτα που γυρίζει & 🎤 απολογία
  if (cg?.cas?.phase === 'spin') next.mg = { ...next.mg, cg: { ...next.mg.cg, cas: { ...cg.cas, spinAt: cg.cas.spinAt + by } } };
  if (cg?.gc?.phase === 'apology') next.mg = { ...next.mg, cg: { ...next.mg.cg, gc: { ...cg.gc, at: cg.gc.at + by } } };
  // 28.2.0 · 🗺️ Η Οδός: η φωτογραφία της στάσης μένει όσο της αναλογεί
  if (cg?.odos) next.mg = { ...next.mg, cg: { ...next.mg.cg, odos: { ...cg.odos, since: cg.odos.since + by } } };
  if (cg?.hold && !cg.hold.done) next.mg = { ...next.mg, cg: { ...next.mg.cg, hold: { ...cg.hold, at: cg.hold.at + by } } };
  return next;
}
