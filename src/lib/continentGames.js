// 21.0.0 · Παιχνίδια Ηπείρων 2–5 — καθαρές συναρτήσεις (state.mg.cg.cgame). Το Tablet αλλάζει το παιχνίδι·
// τα κινητά δείχνουν την κάρτα και (στο 2.3) στέλνουν παρεμβολές μέσω /poll (kind: tgint).
import * as E from './campaignEngine.js';
import { contGameOf, VILLA_ZONES } from '../data/modes/continentGames.js';

export const cgameActive = (cg) => !!cg?.cgame && !cg.cgame.outcome;
export const cgameVisible = (cg, now = Date.now()) => !!cg?.cgame && (!cg.cgame.outcome || now - cg.cgame.endedAt < 15_000);
// 23.1.0 · Παύση Ασφαλείας: όσο g.pausedAt, ο χρόνος μένει παγωμένος στο δευτερόλεπτο που σταμάτησε.
export const secsLeft = (g, now = Date.now()) => (g && !g.outcome ? Math.max(0, Math.ceil((g.until - (g.pausedAt || now)) / 1000)) : 0);
export const elapsedSecs = (g, now = Date.now()) => (g ? Math.max(0, Math.floor(((g.outcome ? g.endedAt : now) - g.at) / 1000 / (g.scale || 1))) : 0);
const nameIn = (players, id) => players.find((p) => p.id === id)?.name || '—';

function applyFx(cg, roles, fx = []) {
  let out = cg;
  for (const [role, delta] of fx) {
    const pid = roles[role];
    if (pid) out = E.applyDelta(out, pid, delta, { undoable: false });
  }
  return out;
}
// Τρέχων γύρος (3B) / μέρος (3C) με βάση τον χρόνο που πέρασε.
export const roundOf = (g, def, now = Date.now()) => (def?.rounds ? Math.min(def.rounds.n - 1, Math.floor(elapsedSecs(g, now) / def.rounds.secs)) : 0);
export const partOf = (g, def, now = Date.now()) => (def?.parts ? def.parts.find(([a, b]) => elapsedSecs(g, now) >= a && elapsedSecs(g, now) < b) || def.parts[def.parts.length - 1] : null);

// Ζώνες βίλας: ποια κατέχει ποια ζώνη (+3 η καθεμία στο φινάλε μέσω stats.zones).
export function setZoneOwner(cg, zone, pid, now = Date.now()) {
  if (!zone || !pid) return cg;
  const owners = { ...(cg.villaZones || {}) };
  const prev = owners[zone];
  if (prev === pid) return cg;
  let out = cg;
  if (prev) out = E.applyDelta(out, prev, { zones: -1 }, { undoable: false });
  out = E.applyDelta(out, pid, { zones: 1 }, { undoable: false });
  owners[zone] = pid;
  // 23.3.0 · Upgrade 2.0 / 6α: από πότε κατέχει τη ζώνη (και από ποια την πήρε) για τον πίνακα ζωνών.
  const since = { ...(cg.villaZoneSince || {}), [zone]: { pid, from: prev || null, at: now, act: cg.act || 0, changes: ((cg.villaZoneSince || {})[zone]?.changes || 0) + 1 } };
  return { ...out, villaZones: owners, villaZoneSince: since };
}
export const freeZone = (cg) => VILLA_ZONES.find((z) => !(cg.villaZones || {})[z]) || VILLA_ZONES[0];

// Έναρξη: roles = { ρόλος: pid } · zone (μόνο 5A–5C) · scale (πρόβα: συντομότερος χρόνος).
export function startContGame(cg, id, roles = {}, players = [], { now = Date.now(), zone = '', scale = 1, skipOnStart = false, link = null } = {}) {
  const def = contGameOf(id);
  if (!def || cgameActive(cg)) return cg;
  const need = Object.entries(def.roles).filter(([, r]) => !r.optional).map(([k]) => k);
  if (need.some((k) => !roles[k])) return cg;
  const ids = Object.values(roles).filter(Boolean);
  if (new Set(ids).size !== ids.length) return cg;
  let out = cg;
  for (const [k, r] of Object.entries(def.roles)) if (r.bind && roles[k]) out = E.setState(out, roles[k], { release: true, ...r.bind });
  if (def.onStart && !skipOnStart) out = applyFx(out, roles, def.onStart);
  const g = { id, at: now, until: now + def.secs * 1000 * scale, scale, roles: { ...roles }, count: 0, counts: {}, decisions: {}, rounds: [], inter: [], zone: def.zone ? (zone || freeZone(cg)) : '', outcome: null, link };
  out = { ...out, cgame: g, cgamesPlayed: [...(cg.cgamesPlayed || []), { id, act: cg.act || 0, at: now }].slice(-60) };
  return E.logLine(out, `🎮 ${def.no} ${def.title}${def.zone ? ` · ${g.zone}` : ''}`, now);
}

// «Επιτυχία / Σύλληψη / Μεταφορά / Κάλτσα» (+1 στον μετρητή).
export function hit(cg, players = [], now = Date.now(), role = '') {
  const g = cg?.cgame;
  const def = contGameOf(g?.id);
  if (!g || g.outcome || !def?.counter) return cg;
  if (def.counter.max && g.count >= def.counter.max) return cg;
  const control = def.counter.control ? { at: now, until: now + def.counter.control * 1000 * (g.scale || 1) } : null;
  if (def.counter.duo) {
    // Π1 · πιασίματα και των δύο πλευρών (μετά από «εναλλαγή θέσης» πιάνει και η στόχος)
    if (!def.counter.duo.includes(role)) return cg;
    const counts = { ...(g.counts || {}), [role]: ((g.counts || {})[role] || 0) + 1 };
    // 22.5.0 · Τρίλιζα: +1 πόντος σε κάθε κλειδωμένο τετράγωνο
    if (def.counter.fx === 'cellPoint') cg = E.applyDelta(cg, g.roles[role], { points: 1 }, { undoable: false });
    return E.logLine({ ...cg, cgame: { ...g, counts, count: g.count + 1, control } }, `${def.counter.unit} ${def.counter.label}: ${nameIn(players, g.roles[role])} ${counts[role]}`, now);
  }
  let out = { ...cg, cgame: { ...g, count: g.count + 1, control } };
  if (def.counter.fx === 'namePoint') out = E.applyDelta(out, g.roles.p, { points: 2 }, { undoable: false }); // 22.5.0 · Τυφλό Hogtie: +2 ανά σωστό όνομα
  if (def.counter.fx === 'sockLoot') out = E.applyDelta(out, g.roles.b, { loot: 2 }, { undoable: false });
  if (def.counter.fx === 'heist') {
    // +2 Λεία στη λησταρχίνα και −2 από τη στόχο· αν η στόχος δεν έχει λεία: +3 πόντοι στη λησταρχίνα.
    const t = g.roles.t; const p = g.roles.p;
    if (E.statsOf(out, t).loot >= 2) out = E.applyDelta(E.applyDelta(out, t, { loot: -2 }, { undoable: false }), p, { loot: 2 }, { undoable: false });
    else out = E.applyDelta(out, p, { points: 3 }, { undoable: false });
  }
  return E.logLine(out, `${def.counter.unit || '✔'} ${def.counter.label}: ${g.count + 1}${def.counter.max ? `/${def.counter.max}` : ''}`, now);
}
// 22.5.0 · Ποινή μέσα στο παιχνίδι χωρίς να τελειώσει (def.penalties)
export function penalty(cg, idx, players = [], now = Date.now()) {
  const g = cg?.cgame;
  const def = contGameOf(g?.id);
  const pen = def?.penalties?.[idx];
  // Upgrade 2.0 §4 · ρόλος ή λίστα ρόλων (δυάδα) · θετικό delta = κέρδος επιπέδου (όχι ποινή)
  const pids = pen ? [].concat(pen[0]).map((r) => g?.roles?.[r]).filter(Boolean) : [];
  if (!g || g.outcome || !pids.length) return cg;
  const neg = Object.values(pen[2]).some((v) => v < 0);
  let out = cg;
  pids.forEach((pid) => { out = E.applyDelta(out, pid, pen[2], { penalty: neg, undoable: false }); });
  return E.logLine(out, `${neg ? '⚠️' : '✅'} ${pen[1]}: ${pids.map((pid) => nameIn(players, pid)).join(' & ')}`, now);
}
// −1 μόνο σε μετρητές χωρίς άμεσο αποτέλεσμα (μεταφορές, κάλτσες, κάρτες, συλλήψεις).
export function unhit(cg) {
  const g = cg?.cgame;
  const def = contGameOf(g?.id);
  if (!g || g.outcome || !def?.counter || def.counter.fx || def.counter.duo || g.count <= 0) return cg;
  return { ...cg, cgame: { ...g, count: g.count - 1 } };
}

// 3B · Τυφλό: κρυφή επιλογή γαργαλήτριας ανά γύρο και καταχώρηση σωστής/λάθους αναγνώρισης.
export function setTickler(cg, round, pid) {
  const g = cg?.cgame;
  if (!g || g.outcome) return cg;
  const rounds = [...(g.rounds || [])];
  rounds[round] = { ...(rounds[round] || {}), tickler: pid };
  return { ...cg, cgame: { ...g, rounds } };
}
export function roundResult(cg, round, ok, players = [], now = Date.now()) {
  const g = cg?.cgame;
  if (!g || g.outcome) return cg;
  const r = (g.rounds || [])[round];
  if (!r?.tickler || r.ok != null) return cg;
  const rounds = [...g.rounds];
  rounds[round] = { ...r, ok, at: now };
  let out = { ...cg, cgame: { ...g, rounds } };
  const b = g.roles.b;
  if (ok) out = E.applyDelta(out, b, { points: 2 }, { undoable: false });
  else out = E.applyDelta(E.applyDelta(out, b, { points: -2 }, { undoable: false }), r.tickler, { loot: 2 }, { undoable: false });
  return E.logLine(out, `🙈 Γύρος ${round + 1}: ${ok ? `η ${nameIn(players, b)} βρήκε την ${nameIn(players, r.tickler)} (+2)` : `η ${nameIn(players, r.tickler)} την ξεγέλασε (+2 Λεία)`}`, now);
}

// Τέλος: εφαρμόζει το αποτέλεσμα, λύνει όλα τα δεσίματα του παιχνιδιού.
// 22.5.1 · Ποινή ρούχων στα αποτελέσματα: shoe = 1 παπούτσι · sockIfBare = 1 κάλτσα μόνο αν έχει βγει το παπούτσι ·
// next = το επόμενο κομμάτι (παπούτσι, μετά κάλτσα) · socks = όλα ως τις δύο κάλτσες. Ισχύει ο κανόνας «παπούτσι πριν την κάλτσα».
export function stripPiece(cg, pid, kind) {
  if (!pid) return cg;
  if (kind === 'socks') return ['shoeL', 'shoeR', 'sockL', 'sockR'].reduce((c, p) => E.removePiece(c, pid, p).cg, cg);
  const order = kind === 'shoe' ? ['shoeL', 'shoeR'] : kind === 'sockIfBare' ? ['sockL', 'sockR'] : ['shoeL', 'shoeR', 'sockL', 'sockR'];
  for (const p of order) { const r = E.removePiece(cg, pid, p); if (r.ok) return r.cg; }
  return cg;
}
export function endContGame(cg, outcomeId, { cutter = '' } = {}, players = [], now = Date.now()) {
  const g = cg?.cgame;
  const def = contGameOf(g?.id);
  if (!g || g.outcome || !def) return cg;
  const oc = def.outcomes.find((o) => o.id === outcomeId);
  if (!oc) return cg;
  const roles = { ...g.roles, ...(cutter ? { cutter } : {}) };
  if (oc.needs === 'cutter' && !roles.cutter) return cg;
  let out = cg;
  if (Array.isArray(oc.fx)) out = applyFx(out, roles, oc.fx);
  if (oc.strip) for (const [r, kind] of oc.strip) out = stripPiece(out, roles[r], kind); // 22.5.1
  else if (oc.fx === 'pursuers') {
    out = E.applyDelta(out, roles.b, { points: -4 }, { undoable: false });
    const hs = [roles.h, roles.h2].filter(Boolean);
    hs.forEach((h) => { out = E.applyDelta(out, h, { loot: hs.length > 1 ? 2 : 4 }, { undoable: false }); });
  } else if (oc.fx === 'heistEnd' && g.count === 0) out = E.applyDelta(out, roles.t, { points: 4, tokens: 1 }, { undoable: false });
  if (oc.shield && roles[oc.shield]) {
    const s = E.statsOf(out, roles[oc.shield]);
    out = { ...out, players: { ...out.players, [roles[oc.shield]]: { ...s, flags: { ...(s.flags || {}), shield: true } } } };
  }
  if (oc.steal) {
    const [to, n, from] = oc.steal;
    const take = Math.min(n, E.statsOf(out, roles[from]).loot);
    if (take > 0) out = E.applyDelta(E.applyDelta(out, roles[from], { loot: -take }, { undoable: false }), roles[to], { loot: take }, { undoable: false });
  }
  if (oc.give) {
    const [from, delta, to] = oc.give;
    if (roles[from] && roles[to]) {
      const k = Object.keys(delta)[0];
      const have = E.statsOf(out, roles[from])[k] || 0;
      const n = Math.min(delta[k], have);
      if (n > 0) out = E.applyDelta(E.applyDelta(out, roles[from], { [k]: -n }, { undoable: false }), roles[to], { [k]: n }, { undoable: false });
    }
  }
  if (oc.decisions && def.decisions) for (const [key, , delta] of def.decisions) if (g.decisions?.[key]) out = E.applyDelta(out, g.decisions[key], delta, { undoable: false });
  if (oc.zoneTo && roles[oc.zoneTo]) out = setZoneOwner(out, g.zone, roles[oc.zoneTo]);
  if (g.link?.type === 'hpanel') {
    // Ψηφιακό Πάνελ Ληστείας: αντέχει η αμυνόμενη → παίρνει εκείνη το ποσό· αλλιώς η κλοπή περνά.
    const { att, def: dfd, kind, amount } = g.link;
    const [from, to] = oc.tone === 'win' ? [att, dfd] : [dfd, att];
    const n = kind === 'loot' ? Math.min(amount, E.statsOf(out, from).loot) : amount;
    if (n > 0) out = E.applyDelta(E.applyDelta(out, from, { [kind]: -n }, { undoable: false }), to, { [kind]: n }, { undoable: false });
  }
  for (const [k, r] of Object.entries(def.roles)) if (r.bind && roles[k]) out = E.releaseAll(out, roles[k]);
  out = { ...out, cgame: { ...g, outcome: oc.id, endedAt: now, cutter: cutter || null, control: null } };
  return E.logLine(out, `🎮 ${def.no}: ${oc.label}`, now);
}
// Προτεινόμενο αποτέλεσμα από τον μετρητή (3A, 4C).
export function suggestedOutcome(g, def) {
  if (def?.counter?.duo) {
    const [x, y] = def.counter.duo;
    const cx = (g?.counts || {})[x] || 0; const cy = (g?.counts || {})[y] || 0;
    if (cx === cy) return null;
    return def.outcomes.find((o) => o.duoWin === (cx > cy ? x : y))?.id || null;
  }
  return def?.outcomes.find((o) => o.when && o.when(g?.count))?.id || null;
}
// Σ5 · οι 3 αποφάσεις της δεμένης
export function setDecision(cg, key, pid) {
  const g = cg?.cgame;
  if (!g || g.outcome) return cg;
  return { ...cg, cgame: { ...g, decisions: { ...(g.decisions || {}), [key]: pid } } };
}
// 23.1.0 · ⏸️ ΠΑΥΣΗ ΑΣΦΑΛΕΙΑΣ / ΟΡΙΟ: παγώνει το χρονόμετρο (χωρίς ποινή)· ▶ ΣΥΝΕΧΕΙΑ από το ίδιο δευτερόλεπτο.
export function pauseGame(cg, now = Date.now()) {
  const g = cg?.cgame;
  if (!g || g.outcome || g.pausedAt) return cg;
  return E.logLine({ ...cg, cgame: { ...g, pausedAt: now } }, '⏸️ Παύση ασφαλείας', now);
}
export function resumeGame(cg, now = Date.now()) {
  const g = cg?.cgame;
  if (!g || !g.pausedAt) return cg;
  const d = Math.max(0, now - g.pausedAt);
  const control = g.control ? { ...g.control, until: g.control.until + d } : g.control;
  return E.logLine({ ...cg, cgame: { ...g, until: g.until + d, control, pausedAt: null } }, '▶ Συνέχεια σκηνής', now);
}

// Σ2 · έξτρα 30″ έντασης (μία φορά)
export function extendGame(cg) {
  const g = cg?.cgame;
  const def = contGameOf(g?.id);
  if (!g || g.outcome || !def?.extend || g.extended) return cg;
  return E.logLine({ ...cg, cgame: { ...g, until: g.until + def.extend * 1000 * (g.scale || 1), extended: true } }, `⏱ +${def.extend}″ έντασης`);
}
// Διακοπή χωρίς αποτέλεσμα (ΣΤΟΠ): λύνονται όλα, κανένας πόντος.
export function abortContGame(cg, now = Date.now()) {
  const g = cg?.cgame;
  const def = contGameOf(g?.id);
  if (!g || g.outcome) return cg;
  let out = cg;
  for (const [k, r] of Object.entries(def?.roles || {})) if (r.bind && g.roles[k]) out = E.releaseAll(out, g.roles[k]);
  return E.logLine({ ...out, cgame: null }, `🛑 Διακοπή: ${def?.no || ''} — λύθηκαν όλα`, now);
}
export const clearContGame = (cg) => (cg?.cgame?.outcome ? { ...cg, cgame: null } : cg);
