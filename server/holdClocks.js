// ΣΤΟΠ: τα χρονόμετρα του Game Factory και του Black Tower παγώνουν και συνεχίζουν από εκεί που έμειναν.
// Ο server σημειώνει πότε ξεκίνησε η παύση (haltAt) και στην άρση μεταφέρει κάθε προθεσμία κατά τη διάρκειά της.
export const halted = (state) => !!(state?.suiteStop || state?.stopActive || state?.mg?.stop);

const shift = (until, from, by) => (until > from ? until + by : until);

export function holdClocks(before, after, now = Date.now()) {
  const { haltAt: _old, ...next } = after;
  if (halted(after)) return { ...next, haltAt: halted(before) && before.haltAt ? before.haltAt : now };
  const from = halted(before) ? before.haltAt : 0;
  if (!from) return next;
  const by = Math.max(0, now - from);
  if (next.factory?.end) next.factory = { ...next.factory, end: shift(next.factory.end, from, by) };
  if (next.tower) {
    const move = (t) => ({ ...t, until: shift(t.until, from, by) });
    next.tower = move(next.tower);
    if (next.tower.lanes) next.tower.lanes = next.tower.lanes.map(move);
  }
  return next;
}
