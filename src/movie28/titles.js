// 28.0.0 · 🌍 Η ΤΑΙΝΙΑ · 14 · Ψηφιακοί τίτλοι ιδιοκτησίας της Μονόπολης (οι πέντε ήπειροι) — μόνο για τη βραδιά.
// Κρατιούνται μέσα στο cg.mono.titles: { [ήπειρος]: { history: [{ pid, at }], visits: [{ pid, at }] } }.
export const TITLE_MAX = 40;
const push = (list, x) => [...(Array.isArray(list) ? list : []), x].slice(-TITLE_MAX);
export function titleBuy(m, cont, pid, now = Date.now()) {
  if (!m || !cont || !pid) return m;
  const t = m.titles?.[cont] || {};
  return { ...m, titles: { ...(m.titles || {}), [cont]: { ...t, history: push(t.history, { pid, at: now }) } } };
}
export function titleVisit(m, cont, pid, now = Date.now()) {
  if (!m || !cont || !pid || !m.owner?.[cont] || m.owner[cont] === pid) return m;
  const t = m.titles?.[cont] || {};
  return { ...m, titles: { ...(m.titles || {}), [cont]: { ...t, visits: push(t.visits, { pid, at: now, owner: m.owner[cont] }) } } };
}
// Όλοι οι τίτλοι (από το ταμπλό της Μονόπολης): φωτογραφία ηπείρου, όνομα, ιδιοκτήτρια, τιμή, Τροχός, επισκέψεις, ιστορικό.
export function titlesOf(cg, board = []) {
  const m = cg?.mono || {};
  return board.filter((q) => q.kind === 'prop').map((q) => {
    const t = m.titles?.[q.cont] || {};
    return { cont: q.cont, name: q.title, no: q.no, price: q.price, wheel: q.wheel, owner: m.owner?.[q.cont] || null, visits: t.visits || [], history: t.history || [] };
  });
}
export const titlesOfPlayer = (cg, board, pid) => titlesOf(cg, board).filter((t) => t.owner === pid);
