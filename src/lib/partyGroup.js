// 34.3.0 · Κωδικός παρέας για το /forms: τα στοιχεία της βραδιάς ταξιδεύουν μέσα στο link.
export const cleanGroup = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);
export const newGroup = (rnd = Math.random) => `DOT-${Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(rnd() * 32)]).join('')}`;
export const cleanDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
export const VIBES = { chill: 'Χαλαρή', party: 'Πάρτι', glam: 'Glam' };
export const groupLink = (origin, { group, format, date, vibe }) =>
  `${origin}/forms?${new URLSearchParams({ group, ...(format ? { format } : {}), ...(date ? { date } : {}), ...(vibe ? { vibe } : {}) })}`;

const fold = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ').trim().replace(/\s+/g, ' ');
// expected: ονόματα που περιμένεις. Επιστρέφει μία γραμμή ανά κοπέλα.
export function groupStatus(records, group, expected = []) {
  const mine = records.filter((r) => r.partyGroup === group);
  const rows = mine.map((r) => ({ name: r.name, state: r.approved ? 'approved' : 'pending' }));
  const have = new Set(mine.map((r) => fold(r.name)));
  return [...rows, ...expected.map((n) => n.trim()).filter((n) => n && !have.has(fold(n))).map((name) => ({ name, state: 'missing' }))];
}
