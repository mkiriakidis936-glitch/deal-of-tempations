// 10.5.2 · Οδηγός πρώτης βραδιάς (Tablet, Ταινία): «τι πατάω τώρα;».
// Καθαρή συνάρτηση: από την κατάσταση βγάζει ΕΝΑ επόμενο βήμα, με την καρτέλα του Tablet όπου βρίσκεται το κουμπί.
// Μόνο οδηγίες· δεν αλλάζει τίποτα στο παιχνίδι.
// Καρτέλες (ActCampaign): 9 Ξεκίνημα, Παιχνίδια & Κάρτες (21.1.0) · 8 Ταμπλό & Ζάρι · 1 Πράξεις & ΣΤΟΠ · 7 Τροχοί, Deal & Παιχνίδια · 2 Κλήρωση & Νύχια · 5 Πόντοι & Κατάταξη.

import { nextActIndex, actTime, dayAndTime, untilText, dayScreen, isMultiDay } from './marathonDays.js'; // 22.1.0
import { gamesForAct } from '../data/modes/continentGames.js'; // 23.3.0
import { currentAct } from './campaignEngine.js'; // 23.3.0


export function movieGuideStep({ mg = {}, players = [], stopped = false, now = Date.now(), nameOf = (id) => id } = {}) {
  const cg = mg.cg;
  const step = (id, icon, title, text, tab = null) => ({ id, icon, title, text, tab });

  if (stopped) return step('stop', '⏸', 'Το παιχνίδι είναι σε ΣΤΟΠ', 'Όταν όλες είναι εντάξει, πάτα ξανά το ΣΤΟΠ για να συνεχίσει.');
  if (players.length < 2) return step('players', '👥', 'Πρόσθεσε τις παίκτριες', `Χρειάζονται τουλάχιστον 2 (τώρα ${players.length}). Δείξε το QR για να μπουν από τα κινητά.`);
  if (!cg) return step('start', '🎬', 'Διάλεξε διάρκεια και πάτα «Ξεκίνα»', 'Κάτω από τον χάρτη: 48 ωρών, 72 ωρών κ.λπ. Μετά ανοίγει η TV με το παιχνίδι.');

  const status = cg.status || 'transition';
  if (status === 'finale') return step('finale', '👑', 'Μεγάλο Φινάλε', 'Η TV δείχνει τη νικήτρια. Στο «Πόντοι & Κατάταξη» κάνεις την απονομή του Μεγάλου Δώρου.', 5);
  if (cg.mandatory?.pending) {
    return cg.mandatory.pid
      ? step('mandatory-wheel', '⚠️', `Υποχρεωτικό: Τροχός για ${nameOf(cg.mandatory.pid)}`, 'Στις «Πράξεις & ΣΤΟΠ», στο πλαίσιο «Υποχρεωτικό γεγονός», γύρνα τον Τροχό.', 1)
      : step('mandatory-draw', '⚠️', 'Υποχρεωτική κλήρωση', 'Στις «Πράξεις & ΣΤΟΠ», στο πλαίσιο «Υποχρεωτικό γεγονός», πάτα την κλήρωση. Μετά ανοίγει η επόμενη πράξη.', 1);
  }
  if (status === 'standby') {
    // 22.1.0 · Μαραθώνιος: «Τέλος Ημέρας» στην TV και ώρα της επόμενης πράξης
    const at = actTime(cg, nextActIndex(cg));
    const ds = dayScreen(cg);
    const head = ds?.kind === 'dayEnd' ? `Τέλος Ημέρας ${ds.day} · Διάλειμμα` : 'Διάλειμμα';
    if (at && at > now) return step('standby', '⏸', head, `Η επόμενη πράξη ξεκινά ${dayAndTime(at, now)} (σε ${untilText(at, now)}). Όταν επιστρέψετε, πάτα «ΤΕΛΟΣ ΔΙΑΛΕΙΜΜΑΤΟΣ» στις «Πράξεις & ΣΤΟΠ».`, 1);
    if (at) return step('standby', '⏰', 'Ήρθε η ώρα της επόμενης πράξης', 'Πάτα «ΤΕΛΟΣ ΔΙΑΛΕΙΜΜΑΤΟΣ» στις «Πράξεις & ΣΤΟΠ».', 1);
    const back = 'Όταν επιστρέψετε, πάτα «ΤΕΛΟΣ ΔΙΑΛΕΙΜΜΑΤΟΣ» στις «Πράξεις & ΣΤΟΠ».';
    return step('standby', '⏸', head, isMultiDay(cg) ? `Βάλε ώρα στην επόμενη πράξη στο «🗓️ Πρόγραμμα Μαραθωνίου» (ίδια καρτέλα). ${back}` : back, 1);
  }
  // 24.1.0 · Bachelorette: δικό του Ξεκίνημα και ό,τι τρέχει τώρα (καρτέλα 10)
  const bc = cg.bach;
  if (bc && status === 'transition' && (cg.act || 0) === 0 && !(cg.conquered || {})[0] && bc.kick?.stage !== 'done') return step('bach-kick', '👰', 'Το Ξεκίνημα του Bachelorette', 'Καρτέλα «🚪 Ξεκίνημα»: Στάδιο 1 → 2 → 3, ή «⏭ Τέλος Ξεκινήματος».', 10);
  if (bc && ((bc.live && !bc.live.outcome) || (bc.hunt && bc.hunt.phase !== 'over') || (bc.cops && bc.cops.phase !== 'over'))) return step('bach', '👰', `Bachelorette: ${bc.live && !bc.live.outcome ? bc.live.title : bc.hunt && bc.hunt.phase !== 'over' ? 'Κρυμμένος Θησαυρός' : 'Κλέφτες & Αστυνόμοι'}`, 'Όταν τελειώσει, πάτα το αποτέλεσμα στην καρτέλα «👰 Bachelorette».', 10);
  // 21.1.0 · ΤΟ ΞΕΚΙΝΗΜΑ (πριν την 1η πράξη) και ό,τι της v21 τρέχει τώρα · καρτέλα 9 «🆕 Ξεκίνημα, Παιχνίδια & Κάρτες»
  const kk = cg.kick;
  if (status === 'transition' && (cg.act || 0) === 0 && !(cg.conquered || {})[0] && !kk) {
    return step('kick-start', '🚪', 'Ξεκίνα «Το Ξεκίνημα»', 'Παπούτσια ένα-ένα → κάλτσες μία-μία → σύλληψη & 1v1. Πάτα «▶ ΕΝΑΡΞΗ ΞΕΚΙΝΗΜΑΤΟΣ» (ή «Χωρίς Ξεκίνημα»).', 9);
  }
  if (kk && kk.stage !== 'done') {
    if (kk.stage === 1 && kk.ready2) return step('kick-s2', '🧦', 'Βγήκαν όλα τα παπούτσια', 'Πάτα «🧦 ΕΝΑΡΞΗ ΣΤΑΔΙΟΥ 2» (κάλτσες μία-μία).', 9);
    if (kk.stage === 1 || kk.stage === 2) return step('kick-q', kk.stage === 1 ? '👟' : '🧦', kk.q ? `Σωστό ή Λάθος: απαντά η ${nameOf(kk.q.pid)}` : 'Ετοιμάζεται η επόμενη ερώτηση', 'Απαντά από το κινητό της· αν απαντήσει φωναχτά, πάτα ✓ ή ✗.', 9);
    if (!kk.s3?.chair) return step('kick-s3', '⛓️', 'Στάδιο 3: διάλεξε τις 4', 'Δεμένη Α (καρέκλα), Δεμένη Β (hogtie) και οι 2 του 1v1 → «⛓️ ΣΥΛΛΗΨΗ · ΔΕΣΙΜΟ».', 9);
    if (kk.s3.free && !kk.s3.freed) return step('kick-free', '🔓', `Η ${nameOf(kk.s3.finalWinner)} διαλέγει ποια θα λύσει`, 'Από το κινητό της — ή πάτα εσύ το κουμπί.', 9);
    if (kk.s3.freed) return step('kick-close', '■', 'Κλείσε τη Φάση Εκκίνησης', 'Πάτα «■ ΚΛΕΙΣΙΜΟ ΦΑΣΗΣ ΕΚΚΙΝΗΣΗΣ» — λύνονται όλα τα δεσίματα.', 9);
    return step('kick-1v1', '⚔️', 'Στάδιο 3: γύρος 1v1', 'Καταχώρησε ποια κέρδισε τον γύρο (και σε ποια δεμένη πάει το γαργάλημα).', 9);
  }
  if (cg.cgame && !cg.cgame.outcome) return step('cgame', '🎮', 'Παιχνίδι σε εξέλιξη', 'Πάτα τα +1 όσο παίζεται και στο τέλος το αποτέλεσμα. 🛑 ΣΤΟΠ = λύσιμο αμέσως.', 9);
  if (cg.cgame?.outcome) return step('cgame-close', '✓', 'Το παιχνίδι τελείωσε', 'Πάτα «✓ ΚΛΕΙΣΙΜΟ ΠΑΙΧΝΙΔΙΟΥ».', 9);
  if (cg.vcard && !cg.vcard.outcome) return step('vcard', '🃏', 'Κάρτα στην TV', 'Όταν γίνει, πάτα το αποτέλεσμα της κάρτας.', 9);
  if (cg.vcard?.outcome) return step('vcard-close', '✓', 'Η κάρτα τελείωσε', 'Πάτα «✓ ΚΛΕΙΣΙΜΟ ΚΑΡΤΑΣ».', 9);
  if (cg.dgame && !cg.dgame.done && cg.dgame.kind !== 'radar') return step('dgame', '📱', 'Ψηφιακό παιχνίδι', 'Περιμένουμε την απόφαση από το κινητό (ή πάτα εσύ).', 9);
  if (status === 'transition') {
    if ((cg.conquered || {})[cg.act || 0]) { // η τρέχουσα πράξη έκλεισε, δεν έγινε ακόμα η μετάβαση
      return step('next', '➡️', 'Η πράξη έκλεισε', 'Πάτα «ΜΕΤΑΒΑΣΗ ΣΕ ΕΠΟΜΕΝΗ ΗΠΕΙΡΟ» στις «Πράξεις & ΣΤΟΠ», ή «ΦΙΝΑΛΕ» αν ήταν η τελευταία.', 1);
    }
    return step('act', '▶', 'Ξεκίνα την πράξη', 'Πάτα «▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ» στις «Πράξεις & ΣΤΟΠ». Η TV δείχνει την κάρτα της πράξης.', 1);
  }

  // Ενεργή πράξη: πρώτα ό,τι τρέχει τώρα στην TV.
  if (cg.trial && !cg.trial.done) return step('trial', '⛓️', `Δοκιμασία: ${nameOf(cg.trial.pid)}`, 'Όταν τελειώσει, πάτα «✅ Επιτυχία», «❌ Ποινή» ή «⏭ ΠΑΣΟ» στο κόκκινο πλαίσιο της δοκιμασίας.');
  if (cg.wheel && !cg.wheel.done) return step('wheel', '🎡', `Τροχός για ${nameOf(cg.wheel.pid)}`, 'Ο Τροχός γυρίζει στην TV. Όταν γίνει η ποινή, ολοκλήρωσέ τη στο «Τροχοί, Deal & Παιχνίδια».', 7);
  if (cg.game === 'dond' && cg.dond && !['won', 'lost'].includes(cg.dond.status)) {
    const d = cg.dond;
    const text = d.status === 'pick' ? 'Η παίκτρια διαλέγει το δικό της κουτί από το κινητό.'
      : d.status === 'offer_wait' ? 'Γράψε την προσφορά του «τραπεζίτη» και στείλ\' την.'
        : d.status === 'offer' ? 'Περίμενε ΣΥΜΦΩΝΙΑ ή ΟΧΙ ΣΥΜΦΩΝΙΑ από το κινητό.'
          : d.status === 'final' ? 'Πάτα «🎁 ΑΝΟΙΓΜΑ ΤΟΥ ΚΟΥΤΙΟΥ ΤΗΣ».'
            : d.status === 'revealed' || d.status === 'deal' ? 'Κάνε την απονομή (κέρδισε ή έχασε).' : 'Η παίκτρια ανοίγει κουτιά από το κινητό.';
    return step('dond', '💼', 'Deal or No Deal', text, 7);
  }
  if (cg.game && cg.game !== 'dond') return step('game', '🎮', 'Παιχνίδι σε εξέλιξη', 'Συνέχισέ το ή κλείσ\' το στο «Τροχοί, Deal & Παιχνίδια».', 7);

  const b = cg.board;
  if (b?.on) {
    if (b.allDone) return step('board-done', '🏁', 'Όλες τερμάτισαν το ταμπλό', 'Πάτα «■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ» στις «Πράξεις & ΣΤΟΠ».', 1);
    if (b.pending) return step('square', '🎯', `${nameOf(b.pending.pid)} έπεσε σε τετράγωνο`, 'Στο «Ταμπλό & Ζάρι» πάτα το κουμπί του τετραγώνου. Όταν τελειώσει η σκηνή, πάτα «Επόμενη σειρά».', 8);
    const order = b.order || [];
    const turn = order.length ? order[((b.turn % order.length) + order.length) % order.length] : null;
    return step('roll', '🎲', `Σειρά για ζαριά: ${turn ? nameOf(turn) : '—'}`, 'Ρίχνει από το κινητό της. Αν αργεί, πάτα «Ρίξε για εκείνη» ή «ΠΑΣΟ» στο «Ταμπλό & Ζάρι».', 8);
  }
  if (cg.boardMode === false || !b) {
    return step('play', '🎰', 'Η πράξη τρέχει', 'Κάνε κλήρωση στο «Κλήρωση & Νύχια», γύρνα Τροχό ή ξεκίνα παιχνίδι. Όταν τελειώσετε, «■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ».', 2);
  }
  return step('play', '🎰', 'Η πράξη τρέχει', 'Όταν τελειώσετε, πάτα «■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ» στις «Πράξεις & ΣΤΟΠ».', 1);
}

// ---------- 23.3.0 · Upgrade 2.0 / Ενότητα 3: Λίστα πράξης & Υπενθυμίσεις ----------
// Καθαρές συναρτήσεις, μόνο ανάγνωση: «τι έγινε / τι μένει» στην τρέχουσα πράξη και ό,τι έμεινε ανοιχτό πολύ ώρα.

const inAct = (list, cg) => (list || []).filter((x) => (x.act || 0) === (cg.act || 0) && (x.at || 0) >= (cg.actStartedAt || 0));

export function actChecklist(mg = {}, now = Date.now()) {
  const cg = mg.cg;
  if (!cg || !['active', 'transition'].includes(cg.status || 'transition')) return [];
  const items = [];
  const games = gamesForAct(currentAct(cg).continent, cg.format, cg.act || 0) || [];
  if (games.length) {
    const done = new Set(inAct(cg.cgamesPlayed, cg).map((x) => x.id));
    const n = games.filter((g) => done.has(g.id)).length;
    items.push({ id: 'games', icon: '🎮', label: `Παιχνίδια πράξης ${n}/${games.length}`, done: n >= games.length, optional: false });
  }
  const cards = inAct(cg.vcardsPlayed, cg).length;
  items.push({ id: 'cards', icon: '🃏', label: `Κάρτες ${cards}`, done: cards > 0, optional: true });
  const missions = Object.values(mg.missions || {}).filter((m) => (m?.sentAt || 0) >= (cg.actStartedAt || Infinity)).length;
  items.push({ id: 'missions', icon: '📲', label: `Αποστολές ${missions}`, done: missions > 0, optional: true });
  const digital = inAct(cg.dgamesPlayed, cg).length;
  if (digital) items.push({ id: 'digital', icon: '📱', label: `Ψηφιακά ${digital}`, done: true, optional: true });
  if (cg.status === 'transition' && (cg.conquered || {})[cg.act || 0]) {
    if (cg.mvp?.pid) items.push({ id: 'mvp', icon: '🏅', label: 'Προνόμιο MVP', done: !!cg.mvp.perk, optional: false });
    if (cg.mandatory?.pending) items.push({ id: 'mandatory', icon: '⚠️', label: 'Υποχρεωτικό μετά την ήπειρο', done: false, optional: false });
  }
  return items;
}

export function pendingAlerts(mg = {}, now = Date.now(), nameOf = (id) => id) {
  const cg = mg.cg;
  const out = [];
  if (!cg || cg.status === 'finale') return out;
  const t = cg.trial;
  if (t && !t.done && ((t.until && now > t.until + 15000) || (!t.until && t.at && now - t.at > 5 * 60000))) out.push({ id: 'trial', text: `⛓️ Η δοκιμασία της ${nameOf(t.pid)} έμεινε ανοιχτή: πάτα αποτέλεσμα.` });
  const v = cg.vcard;
  if (v && !v.outcome && v.until && now > v.until + 15000) out.push({ id: 'vcard', text: '🃏 Η κάρτα στην TV τελείωσε: πάτα το αποτέλεσμα.' });
  for (const m of Object.values(mg.missions || {})) {
    if (m?.status === 'active' && m.expiresAt && now > m.expiresAt) out.push({ id: `m:${m.playerId}`, text: `📲 Η αποστολή της ${nameOf(m.playerId)} έληξε: ✓ ή ✗.` });
  }
  return out;
}
