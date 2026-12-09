// 27.0.0 · Ζωντανή κατάταξη με ανατροπές.
// Συγκρίνει τη σειρά της κατάταξης με την προηγούμενη και κρατά για λίγα δευτερόλεπτα:
//  · moves: { pid: +2 | -1 … } (θέσεις που ανέβηκε/έπεσε η καθεμία)
//  · lead:  { pid, prev, at } όταν αλλάζει η 1η θέση («ΑΝΑΤΡΟΠΗ!»)
import React from 'react';

export const MOVE_MS = 8000;
export const LEAD_MS = 6000;

// Καθαρή συνάρτηση (για tests): διαφορές θέσεων ανάμεσα σε δύο σειρές id.
export function diffOrder(prevIds = [], nextIds = []) {
  const moves = {};
  nextIds.forEach((id, i) => {
    const before = prevIds.indexOf(id);
    if (before >= 0 && before !== i) moves[id] = before - i; // θετικό = ανέβηκε
  });
  const lead = prevIds.length && nextIds.length && prevIds[0] !== nextIds[0] ? { pid: nextIds[0], prev: prevIds[0] } : null;
  return { moves, lead };
}

// rank: [{ id, score }] · active: μόνο όταν παίζεται πράξη (όχι στο φινάλε / στην αρχή).
export function useRankMoves(rank = [], active = true) {
  const ids = rank.map((p) => p.id).join('|');
  const topScore = rank[0]?.score || 0;
  const prev = React.useRef(null);
  const [state, setState] = React.useState({ moves: {}, movesAt: 0, lead: null });
  React.useEffect(() => {
    const next = ids ? ids.split('|') : [];
    if (!active || prev.current == null) { prev.current = next; return; }
    const { moves, lead } = diffOrder(prev.current, next);
    prev.current = next;
    if (!Object.keys(moves).length) return;
    const at = Date.now();
    setState((s) => ({ moves, movesAt: at, lead: lead && topScore > 0 ? { ...lead, at } : s.lead }));
  }, [ids, active]);
  return state;
}
// Τι ισχύει ΤΩΡΑ (καλείται σε κάθε render της οθόνης που κάνει tick).
export const liveMoves = (st, now = Date.now()) => (st && now - st.movesAt < MOVE_MS ? st.moves : {});
export const liveLead = (st, now = Date.now()) => (st?.lead && now - st.lead.at < LEAD_MS ? st.lead : null);
