// 29.1.0 · Η πρόβα δοκιμάζει ΟΛΑ τα νέα της 28.0.0 και της 29.0.0, με τους ίδιους μηχανισμούς της αληθινής βραδιάς:
//  ✅ Τεστ πριν τη βραδιά (TV + εικονικά κινητά) · 🎙️ Φωνή παρουσιαστή · 🎧 DJ Κονσόλα (και τα 12 κουμπιά) · «Πες στην TV»
//  📱 Κονσόλα στο κινητό (πόντος, αναίρεση, διάλειμμα, σκηνοθέτης, ΣΤΟΠ/συνέχεια, δοκιμασία, κάρτα) — μέσω του server, όπως το /host
//  💎 Πρόβα «VIP»: VIP βραδιά από την αρχή (Εναλλακτική −4, έντονες ποινές πρώτες, Τροχός VIP, μυστικό στην TV) · «Κανονική»: χωρίς VIP (Εναλλακτική −2)
//  🎞️ Μοντάζ φινάλε στην TV πριν από τη στέψη.
// Καθαρές συναρτήσεις. Ένα βήμα μπορεί να έχει side(t) → αλλαγή στο state της βραδιάς (TV) και host → εντολή «κινητού».
// ΔΕΝ τρέχουν ποτέ στον Αυτόματο Σκηνοθέτη της αληθινής βραδιάς (movieFullAuto: director).
import * as E from './campaignEngine.js';
import { DJ_PADS, djPress, sayPatch } from './djDeck.js';
import { testPingPatch } from './nightTest.js';
import { MONTAGE_SLIDE_MS } from './nightMontage.js';
import { CREDITS_AFTER_MS } from './soundscape.js';
import { VIP_WANTS, VIP_INTENSE_TRIALS } from '../data/vipContent.js';
import { cardOf } from '../data/modes/campaignContent.js';

export const HOST_ACTIONS_REH = ['points', 'undo', 'standby', 'director', 'stop', 'trial', 'card', 'wheel']; // 4.0.0 · + 🎧 DJ Tablet: Τροχός
export const REH_VIP_SECRETS = ['Έχει στείλει μήνυμα στον πρώην μετά τα μεσάνυχτα αυτόν τον μήνα.', 'Κρατάει κρυφά τις χειροπέδες από το προηγούμενο πάρτι.', 'Έχει φιλήσει άγνωστο σε μπαρ για στοίχημα.'];
export const REH_SAFE_WORD = 'ΚΟΚΚΙΝΟ';

export const xOf = (cg) => cg?.rehX || {};
export const markX = (c, patch) => ({ ...c, rehX: { ...(c.rehX || {}), ...patch } });
export const pushX = (c, key, v) => markX(c, { [key]: [...(xOf(c)[key] || []), v] });
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || '';

// Σήμα πριν από τον πρώτο γύρο: Τεστ πριν τη βραδιά + Φωνή παρουσιαστή ON.
export function extrasStart({ cg, players = [], step }) {
  if (!xOf(cg).testAt) {
    return { ...step('rx-test', 3000, '✅ Τεστ πριν τη βραδιά · 🎙️ Φωνή ON', (c) => markX(c, { testAt: Date.now(), voice: true })),
      side: (t) => ({ ...testPingPatch(t), testPing: { at: t, reh: true }, announcer: true }) };
  }
  // 29.3.0 · Πρόβα «💎 VIP»: η βραδιά είναι VIP από την αρχή· εδώ μπαίνουν μόνο τα VIP προφίλ των εικονικών.
  if (cg.vip && !xOf(cg).vipAt) return vipStep({ players, step });
  return null;
}
function vipStep({ players, step }) {
  return { ...step('rx-vip', 3000, '💎 VIP προφίλ εικονικών', (c) => markX(c, { vipAt: Date.now() })),
    side: () => ({ players: players.map((p, i) => (p.bot ? { ...p, vipProfile: { vip29: true, wants: [VIP_WANTS[i % VIP_WANTS.length].id, VIP_WANTS[(i + 3) % VIP_WANTS.length].id], safeWord: REH_SAFE_WORD, secrets: [REH_VIP_SECRETS[i % REH_VIP_SECRETS.length]] } } : p)) }) };
}

// Πάνω σε δοκιμασία/κάρτα που τρέχει: Εναλλακτική (κανονική & VIP) και αποτέλεσμα από το «κινητό».
export function extrasLive({ cg, players, step }) {
  const x = xOf(cg);
  const t = cg.trial;
  if (t && !t.done && cg.players?.[t.pid]) {
    const skip = (key, label) => step(`rx-${key}:${t.at}`, 5000, label, (c) => {
      if (!c.trial || c.trial.done || c.trial.at !== t.at) return c;
      const before = E.statsOf(c, t.pid).points || 0;
      const out = E.skipPenalty(c, t.pid);
      return markX(out, { [key]: { cost: before - (E.statsOf(out, t.pid).points || 0), name: nameOf(players, t.pid), vip: !!c.vip } });
    });
    if (!cg.vip && !x.skip2) return skip('skip2', `⏭ Εναλλακτική · ${nameOf(players, t.pid)}`);
    if (cg.vip && !x.skip4) return skip('skip4', `⏭ Εναλλακτική · ${nameOf(players, t.pid)} (💎 VIP)`);
    if (!x.hostTrialSent) return { ...step(`rx-htrial:${t.at}`, 3000, '📱 Κινητό: ✅ αποτέλεσμα δοκιμασίας', (c) => markX(c, { hostTrialSent: Date.now() })), host: { action: 'trial', arg: { outcome: 'win' } } };
  }
  const k = cg.card;
  const card = k && cardOf(k.id);
  if (k && k.pid && !k.autoDone && card?.opts?.length && !x.hostCardSent) {
    return { ...step(`rx-hcard:${k.at}`, 3000, `📱 Κινητό: ${card.opts[0].label}`, (c) => markX(c, { hostCardSent: Date.now() })), host: { action: 'card', arg: { opt: 0 } } };
  }
  return null;
}

// Όταν δεν παίζει τίποτα άλλο: κινητό-κονσόλα, VIP, μυστικό, «Πες στην TV», DJ.
export function extrasFree({ cg, players, step, acts = 1 }) {
  const x = xOf(cg);
  const act = cg.act || 0;
  const last = Math.max(0, acts - 1);
  const sent = x.hostSent || {};
  const done = x.host || [];
  const hostStep = (action, arg, label) => ({ ...step(`rx-host:${action}`, 4000, `📱 Κινητό: ${label}`, (c) => markX(c, { hostSent: { ...(xOf(c).hostSent || {}), [action]: Date.now() } })), host: { action, arg } });
  const bot = players[0];
  // 1η πράξη: +1 πόντος από το κινητό και μετά ↶ Αναίρεση
  if (!sent.points && bot) return hostStep('points', { pid: bot.id, delta: 1 }, `+1 πόντος στην ${bot.name}`);
  if (sent.points && !sent.undo && done.some((d) => d.do === 'points')) return hostStep('undo', {}, '↶ Αναίρεση');
  // 4.0.0 · 🎧 DJ Tablet: 🎡 Τροχός από την κονσόλα (ίδιος δρόμος με το /dj)
  if (sent.undo && !sent.wheel && cg.status === 'active' && !(cg.wheel && !cg.wheel.done) && bot) return hostStep('wheel', { opt: 2, pid: bot.id }, '🎧 DJ: 🎡 Τροχός');
  // «Πες στην TV» μία φορά σε κάθε πράξη
  if (!(x.say || []).includes(act)) {
    const title = E.currentAct(cg)?.title || '';
    return { ...step(`rx-say:${act}`, 3000, '🎙️ «Πες στην TV»', (c) => pushX(c, 'say', act)), side: (t) => sayPatch(`Πρόβα. Πράξη ${act + 1}${title ? `: ${title}` : ''}. Με ακούτε;`, t) };
  }
  if (cg.vip && !x.secretAt && players.length >= 2) {
    const text = REH_VIP_SECRETS[0];
    const target = players[1];
    return step('rx-secret', 5000, '🤫 Μυστικό VIP στην TV · «Ποια το είπε;»', (c) => {
      const card = cardOf('who');
      if (!card) return markX(c, { secretAt: Date.now(), secretSkip: true });
      const out = E.openVote({ ...c, trial: null, card: { id: 'who', pid: target.id, pid2: '', prompt: text, at: Date.now() } }, { kind: card.vote, q: card.title, cardId: 'who', pid: target.id });
      return markX(E.logLine(out, `🎴 ${card.title} → ${target.name} · 🤫 μυστικό VIP (πρόβα)`), { secretAt: Date.now() });
    });
  }
  // 📱 Διάλειμμα, Σκηνοθέτης και ΣΤΟΠ από το κινητό (2η πράξη και μετά)
  if (act >= Math.min(1, last)) {
    if (!sent.standby && cg.status !== 'finale') return hostStep('standby', {}, '☕ Διάλειμμα');
    if (!sent.director && cg.status !== 'standby') return hostStep('director', {}, '🎬 Κάνε το επόμενο βήμα');
  }
  if (act >= last && !sent.stop && sent.director) return hostStep('stop', {}, '🛑 ΣΤΟΠ (και συνέχεια σε 4″)');
  // 🎧 DJ: και τα 12 κουμπιά, μοιρασμένα στις πράξεις
  const pressed = x.dj || [];
  const due = Math.ceil((DJ_PADS.length * (act + 1)) / Math.max(1, acts));
  if (pressed.length < Math.min(DJ_PADS.length, due)) {
    const pad = DJ_PADS[pressed.length];
    return { ...step(`rx-dj:${pad.id}`, 2500, `🎧 DJ · ${pad.icon} ${pad.label}`, (c) => pushX(c, 'dj', pad.id)), side: (t) => djPress(pad.id, t) };
  }
  return null;
}

// Στο τέλος του φινάλε (πριν από τη στέψη): οι τίτλοι τέλους με το μοντάζ στην TV.
export function extrasFinale({ cg, now, fast = false }) {
  const x = xOf(cg);
  if (x.montageAt || !cg.finaleAt) return null;
  if (now < cg.finaleAt + CREDITS_AFTER_MS) return null; // η TV δείχνει ακόμα αφίσα & βραβεία
  const slides = fast ? 3 : 6;
  return { key: 'rx-montage', wait: slides * MONTAGE_SLIDE_MS, label: '🎞️ Μοντάζ φινάλε στην TV', run: (c) => markX(c, { montageAt: Date.now() }) };
}

// Τι έκανε το Tablet με μια εντολή του κινητού (το γράφει ο ακροατής dot-host όσο τρέχει η πρόβα).
export function hostMark(c, plan = {}, action = '') {
  let out = pushX(c, 'host', { action, do: plan.do || null, skip: plan.skip || null, at: Date.now() });
  if ((plan.do === 'card' || plan.do === 'cardOpt') && out.card) out = { ...out, card: { ...out.card, autoDone: true } };
  return out;
}

// Σημάδια από το ταμπλό (VIP: έντονη δοκιμασία, Τροχός).
export const markVipTrial = (c, id) => (c.vip && VIP_INTENSE_TRIALS.includes(id) ? pushX(c, 'intense', id) : c);
export const markVipWheel = (c) => (c.vip ? markX(c, { vipWheels: (xOf(c).vipWheels || 0) + 1 }) : c);

// Για τη λίστα ελέγχου της πρόβας: [{ id, label, ok, note }]
export function extrasReport(cg, { bach = false } = {}) {
  const x = xOf(cg);
  const host = x.host || [];
  const did = (a) => host.some((h) => h.action === a && h.do);
  const why = (a) => host.find((h) => h.action === a && h.skip)?.skip;
  const hostNote = HOST_ACTIONS_REH.map((a) => `${a}:${did(a) ? '✓' : why(a) ? `✕ (${why(a)})` : '—'}`).join(' · ');
  const stops = host.filter((h) => h.action === 'stop' && h.do).length;
  const t = x.test;
  const rows = [
    { id: 'test', label: '✅ Τεστ πριν τη βραδιά', ok: !!(t && t.tv && t.phones === t.of && t.of > 0),
      note: !x.testAt ? 'δεν έγινε' : !t ? 'περιμένει απαντήσεις…' : `TV: ${t.tv ? `ναι (${(t.tvMs / 1000).toFixed(1)}″, ήχος ${t.sound ? 'ΟΚ' : 'κλειδωμένος'}, ελληνική φωνή ${t.voice ? 'ναι' : 'όχι'})` : 'δεν απάντησε'} · εικονικά κινητά ${t.phones}/${t.of}` },
    { id: 'voice', label: '🎙️ Φωνή παρουσιαστή', ok: !!x.voice && (x.say || []).length > 0, note: `${x.voice ? 'ON' : 'OFF'} · «Πες στην TV» ${(x.say || []).length} φορές` },
    { id: 'dj', label: `🎧 DJ Κονσόλα ${(x.dj || []).length}/${DJ_PADS.length}`, ok: (x.dj || []).length >= DJ_PADS.length, note: (x.dj || []).map((id) => DJ_PADS.find((p) => p.id === id)?.icon || id).join(' ') },
    { id: 'host', label: `📱 Κονσόλα στο κινητό ${HOST_ACTIONS_REH.filter(did).length}/${HOST_ACTIONS_REH.length}`, ok: HOST_ACTIONS_REH.every(did) && stops >= 2, note: `${hostNote}${x.hostLocal ? ' · ⚠️ χωρίς server (τοπικά)' : ''}` },
  ];
  // 29.3.0 · Κανονική πρόβα: Εναλλακτική −2 · Πρόβα VIP: όλη η βραδιά VIP (−4, έντονες πρώτες, Τροχός VIP, μυστικό στην TV)
  if (cg.vip) {
    rows.push({ id: 'vip', label: '💎 VIP βραδιά', ok: !!x.vipAt && x.skip4?.cost === 4 && !!x.secretAt && !x.secretSkip,
      note: `Εναλλακτική VIP −${x.skip4?.cost ?? '?'} · έντονες δοκιμασίες ${(x.intense || []).length} · Τροχοί VIP ${x.vipWheels || 0} · μυστικό στην TV ${x.secretAt ? 'ναι' : 'όχι'}` });
  } else {
    rows.push({ id: 'alt', label: '⏭ Εναλλακτική', ok: x.skip2?.cost === 2, note: `−${x.skip2?.cost ?? '?'}` });
  }
  rows.push({ id: 'montage', label: '🎞️ Μοντάζ φινάλε', ok: !!x.montageAt, note: x.montageAt ? 'παίχτηκε στην TV πριν από τη στέψη' : 'δεν έφτασε' });
  if (bach) {
    const reh = cg.bach?.reh || [];
    rows.push({ id: 'glam', label: '🥂 Glam Party 18+', ok: ['glam_board', 'glam_panties', 'glam_pong'].every((k) => reh.includes(k)),
      note: [['glam_board', '🎲 Ταμπλό'], ['glam_panties', '👙 Panties'], ['glam_pong', '🎯 Bra Pong']].map(([k, l]) => `${l} ${reh.includes(k) ? '✓' : '—'}`).join(' · ') });
  }
  return rows;
}
