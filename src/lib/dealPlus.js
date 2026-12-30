// 20.3 · DEAL SIGNATURE EDITION · προαιρετικοί μηχανισμοί πάνω στο υπάρχον DEAL (Admin → Παιχνίδι → Cinematic → Deal Configurator).
// Όσο είναι απενεργοποιημένο, το Κλασικό Deal μένει ακριβώς όπως ήταν. Καμία τιμή δεν επινοείται: προσφορές, ετικέτες,
// συμβόλαια, γρίφοι και τελικές επιλογές έρχονται από τη διοργανώτρια.
import { applyDelta } from './campaignEngine.js';
import { onSetting } from './settingsBus.js'; // 25.0.0

export const CASE_KINDS = {
  golden: ['👑', 'Golden Case', 'Ειδικό προνόμιο (+1 Μάρκα)'],
  locked: ['🔐', 'Locked Case', 'Ανοίγει μόνο με λύση γρίφου ή κλειδί'],
  mystery: ['❓', 'Mystery Case', 'Το περιεχόμενο αποκαλύπτεται στο τέλος'],
  exchange: ['🔄', 'Exchange Case', 'Δυνατότητα ανταλλαγής της δικής της βαλίτσας'],
  team: ['👥', 'Team Case', 'Το περιεχόμενο ισχύει για όλη την ομάδα'],
  gift: ['🎁', 'Gift Case', 'Πραγματικό ή ψηφιακό δώρο'],
  key: ['🗝', 'Key Case', 'Κλειδί για Locked Case'],
  time: ['⏳', 'Time Case', 'Ενεργοποιείται στο τελικό άνοιγμα'],
  contract: ['📜', 'Contract Case', 'Περιέχει προετοιμασμένη συμφωνία'],
  role: ['🎭', 'Role Case', 'Συνδέεται με υπάρχοντα ρόλο'],
  travel: ['🌍', 'Travel Case', 'Συνδέεται με περιοχή του χάρτη'],
};
export const DEAL_TYPES = {
  classic: ['Classic Deal', 'Η σημερινή λειτουργία'],
  double: ['Double Deal', 'Δύο παράλληλες προσφορές, επιλογή μίας'],
  team: ['Team Deal', 'Η ομάδα αποφασίζει από κοινού'],
  secret: ['Secret Deal', 'Η προσφορά φαίνεται μόνο στο κινητό της'],
  escape: ['Escape Deal', 'Η αποδοχή θέλει λύση γρίφου'],
  mystery: ['Mystery Deal', 'Γνωστή προσφορά ή κλειστή βαλίτσα'],
  exchange: ['Exchange Deal', 'Αλλαγή βαλίτσας με συγκεκριμένες επιλογές'],
  final: ['The Final Deal', 'Τελική διαπραγμάτευση με επιλογές της διοργανώτριας'],
};
export const DP_DEFAULTS = {
  enabled: false, type: 'classic', count: 16, cases: {}, labels: {}, look: 'gold',
  riddles: [], finalOptions: [], contract: { title: "THE BANKER'S OFFER", exchange: '' }, roles: [], travel: [],
  banker: { name: 'Ο Τραπεζίτης', photo: '', voice: '', messages: [], offers: [], callAfter: 0, mode: 'manual', style: 'phone', reactions: { deal: '', nodeal: '' } },
};
let current = { ...DP_DEFAULTS };
export function setDealPlus(cfg) { current = { ...DP_DEFAULTS, ...(cfg || {}), banker: { ...DP_DEFAULTS.banker, ...(cfg?.banker || {}) }, contract: { ...DP_DEFAULTS.contract, ...(cfg?.contract || {}) } }; }
export function dealPlus() { return current; }
export const ROUNDS_FOR = { 16: [5, 4, 3, 2, 1], 12: [4, 3, 2, 1, 1], 8: [3, 2, 1, 1] };

const rngPick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
function riddle(cfg, rng) {
  const list = (cfg.riddles || []).filter((r) => r && r.q && r.a != null);
  if (list.length) { const r = rngPick(rng, list); return { q: String(r.q), a: String(r.a).trim().toLowerCase() }; }
  const a = 11 + Math.floor(rng() * 80), b = 11 + Math.floor(rng() * 80);
  return { q: `${a} + ${b} = ;`, a: String(a + b) };
}
export const answerOk = (pending, v) => String(v ?? '').trim().toLowerCase() === String(pending?.a ?? '').toLowerCase();

// Μετά το dondStart: αριθμός βαλιτσών, ετικέτες, ειδικές κατηγορίες, τύπος DEAL.
export function prepare(d, cfg = current, rng = Math.random) {
  if (!cfg?.enabled) return d;
  let boxes = d.boxes;
  const n = [8, 12, 16].includes(+cfg.count) ? +cfg.count : 16;
  if (n < boxes.length) {
    const byValue = [...boxes].sort((a, b) => a.value - b.value);
    const keep = new Set(Array.from({ length: n }, (_, i) => byValue[Math.round((i * (byValue.length - 1)) / (n - 1))]));
    boxes = boxes.filter((b) => keep.has(b)).map((b, i) => ({ ...b, no: i + 1 }));
  }
  boxes = boxes.map((b) => ({ ...b, label: cfg.labels?.[b.label] || b.label })); // 28.0.0 · η φωτογραφία ακολουθεί το περιεχόμενο (deal_case_*)
  const free = boxes.map((b, i) => i);
  for (const [kind, count] of Object.entries(cfg.cases || {})) {
    for (let k = 0; k < Math.min(Number(count) || 0, 3) && free.length > 1; k++) {
      const j = free.splice(Math.floor(rng() * free.length), 1)[0];
      const b = { ...boxes[j], special: kind };
      if (kind === 'time' || kind === 'mystery') { b.later = b.delta || null; b.delta = null; }
      if (kind === 'role' && cfg.roles?.length) b.extra = rngPick(rng, cfg.roles);
      if (kind === 'travel' && cfg.travel?.length) b.extra = rngPick(rng, cfg.travel);
      if (kind === 'contract') b.extra = cfg.contract?.exchange || '';
      if (kind === 'locked') b.riddle = riddle(cfg, rng);
      boxes[j] = b;
    }
  }
  return { ...d, boxes, rounds: ROUNDS_FOR[n], dp: { type: DEAL_TYPES[cfg.type] ? cfg.type : 'classic', keys: 0, unlocked: [], pending: null, votes: {}, perks: [], banker: cfg.banker?.name || '', look: cfg.look, contract: cfg.contract, finalOptions: cfg.finalOptions || [], riddles: cfg.riddles || [] } };
}
const hist = (d, entry) => ({ ...d, history: [...(d.history || []), entry].slice(-40) });

// Πριν ανοίξει βαλίτσα: Locked Case χωρίς κλειδί → γρίφος στο κινητό.
export function beforeOpen(d, no) {
  const b = d?.boxes?.find((x) => x.no === no);
  if (!d?.dp || !b || b.special !== 'locked' || d.dp.unlocked.includes(no)) return { d, ok: true };
  if (d.dp.keys > 0) return { d: hist({ ...d, dp: { ...d.dp, keys: d.dp.keys - 1, unlocked: [...d.dp.unlocked, no] } }, { t: 'key', no, at: Date.now() }), ok: true };
  return { d: { ...d, dp: { ...d.dp, pending: { kind: 'unlock', no, q: b.riddle?.q || '', a: b.riddle?.a || '' } } }, ok: false };
}
// Μετά το άνοιγμα: εφέ ειδικών βαλιτσών.
export function afterOpen(cg, no) {
  const d = cg.dond; const b = d?.boxes?.find((x) => x.no === no);
  if (!d?.dp || !b?.special) return cg;
  let out = cg, dp = { ...d.dp };
  if (b.special === 'golden') { out = applyDelta(out, d.pid, { tokens: 1 }, { undoable: false }); dp.perks = [...dp.perks, 'golden']; }
  if (b.special === 'key') dp.keys += 1;
  if (b.special === 'team' && b.delta) for (const id of Object.keys(out.players || {})) if (id !== d.pid) out = applyDelta(out, id, b.delta, { undoable: false });
  if (b.special === 'exchange' && ['open', 'offer_wait'].includes(out.dond.status)) dp.pending = { kind: 'swap', from: no };
  return { ...out, dond: hist({ ...out.dond, dp }, { t: 'special', no, kind: b.special, at: Date.now() }) };
}
export function answerUnlock(d, value) {
  const p = d?.dp?.pending; if (p?.kind !== 'unlock') return { d, open: null };
  const ok = answerOk(p, value);
  return { d: hist({ ...d, dp: { ...d.dp, pending: null, unlocked: ok ? [...d.dp.unlocked, p.no] : d.dp.unlocked } }, { t: 'unlock', no: p.no, ok, at: Date.now() }), open: ok ? p.no : null };
}
export function swap(d, to) {
  const p = d?.dp?.pending; if (p?.kind !== 'swap' && p?.kind !== 'exchange') return d;
  const target = d.boxes.find((b) => b.no === Number(to) && !b.open && b.no !== d.myBox);
  const dp = { ...d.dp, pending: null };
  if (!target) return hist({ ...d, dp }, { t: 'swap', no: null, at: Date.now() });
  return hist({ ...d, myBox: target.no, dp }, { t: 'swap', from: d.myBox, no: target.no, at: Date.now() });
}
// Προσφορά: Double Deal = δύο προσφορές.
export const offerPair = (d, second) => (d?.dp ? { ...d, offer2: String(second || '').slice(0, 120) } : d);
// Απόφαση πάνω στους τύπους DEAL. Επιστρέφει { d, value } — value για το υπάρχον dondDecide, ή null αν περιμένει κάτι ακόμα.
export function decide(d, value, rng = Math.random) {
  const t = d?.dp?.type;
  if (!t || t === 'classic' || t === 'secret') return { d, value };
  if (t === 'double' && value === 'deal2') return { d: { ...d, offer: d.offer2 || d.offer }, value: 'deal' };
  if (t === 'escape' && value === 'deal') return { d: { ...d, dp: { ...d.dp, pending: { kind: 'escape', ...riddle({ riddles: d.dp.riddles }, rng) } } }, value: null };
  if (t === 'mystery' && value === 'mystery') {
    const closed = d.boxes.filter((b) => !b.open && b.no !== d.myBox);
    const pick = closed.length ? rngPick(rng, closed) : null;
    return { d: hist({ ...d, offer: pick ? `Κλειστή βαλίτσα ${pick.no} · ${pick.label}` : d.offer }, { t: 'mystery', no: pick?.no, at: Date.now() }), value: 'deal' };
  }
  if (t === 'exchange' && value === 'swap') return { d: { ...d, dp: { ...d.dp, pending: { kind: 'exchange' } } }, value: null };
  return { d, value };
}
export function answerEscape(d, v) { const p = d?.dp?.pending; if (p?.kind !== 'escape') return { d, value: null }; const ok = answerOk(p, v); return { d: hist({ ...d, dp: { ...d.dp, pending: null } }, { t: 'escape', ok, at: Date.now() }), value: ok ? 'deal' : 'nodeal' }; }
// Team Deal: ψήφοι όλων· η πλειοψηφία αποφασίζει (ισοπαλία = ΟΧΙ).
export function vote(d, pid, value) { if (d?.dp?.type !== 'team' || d.status !== 'offer' || !['deal', 'nodeal'].includes(value)) return d; return { ...d, dp: { ...d.dp, votes: { ...d.dp.votes, [d.offerAt + ':' + pid]: value } } }; }
export function tally(d) { const pre = d?.offerAt + ':'; const v = Object.entries(d?.dp?.votes || {}).filter(([k]) => k.startsWith(pre)).map(([, x]) => x); return { deal: v.filter((x) => x === 'deal').length, nodeal: v.filter((x) => x === 'nodeal').length, total: v.length }; }
export const teamResult = (d) => { const t = tally(d); return t.deal > t.nodeal ? 'deal' : 'nodeal'; };
// The Final Deal: στο τελικό στάδιο, επιλογή από τις επιλογές της διοργανώτριας.
export function finalChoice(d, index) {
  const opts = d?.dp?.finalOptions || [];
  if (d?.dp?.type !== 'final' || d.status !== 'final' || !opts[index]) return d;
  return hist({ ...d, status: 'deal', decision: 'deal', decidedAt: Date.now(), offer: opts[index], result: { kind: 'deal', text: opts[index], win: true } }, { t: 'deal', text: opts[index], round: d.round, at: Date.now() });
}
// Στο τελικό άνοιγμα: Mystery / Time Cases δείχνουν και εφαρμόζουν ό,τι κρατούσαν.
export function onReveal(cg) {
  const d = cg.dond; if (!d?.dp) return cg;
  let out = cg;
  for (const b of d.boxes) if (b.later && (b.open || b.no === d.myBox)) out = applyDelta(out, d.pid, b.later, { undoable: false });
  return out;
}
export const caseLabel = (b, d) => (b?.special === 'mystery' && b.open && d?.status !== 'revealed' ? '❓' : b?.label) + (b?.special && b.open ? ' ' + CASE_KINDS[b.special][0] : '') + (b?.extra && b.open ? ' · ' + b.extra : '');

onSetting('dealPlus', setDealPlus); // 25.0.0 · από το brandArt χωρίς στατικό import
