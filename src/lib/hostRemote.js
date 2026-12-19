// 28.0.0 · 📱 Κονσόλα στο κινητό: τι βλέπει η διοργανώτρια στο κινητό της και πώς το Tablet εκτελεί τις εντολές.
import * as E from './campaignEngine.js';
import { cardOf, trialOf } from '../data/modes/campaignContent.js';
import { miniOf } from './miniGames.js'; // 31.1.0
import { turnPid } from './movieBoardEngine.js'; // 4.0.0 · 🎧 DJ Tablet: Τροχός

// Τι τρέχει τώρα (για το κινητό): δοκιμασία ή κάρτα με αποτέλεσμα που περιμένει απόφαση.
export function hostLive(cg = {}, now = Date.now()) {
  if (cg.trial && !cg.trial.done) {
    const t = trialOf(cg.trial.id);
    const left = cg.trial.until ? Math.max(0, Math.ceil((cg.trial.until - now) / 1000)) : null;
    return t ? { kind: 'trial', pid: cg.trial.pid, title: `${t.icon || ''} ${t.title}`.trim(), left } : null;
  }
  if (cg.card && cg.card.pid && !cg.card.done) {
    const c = cardOf(cg.card.id);
    if (!c) return null;
    return { kind: 'card', pid: cg.card.pid, title: `🎴 ${c.title}`, opts: (c.opts || []).map((o) => o.label) };
  }
  return null;
}

// Μια «υπογραφή» της κατάστασης: αν δεν αλλάξει λίγο μετά την εντολή, το Tablet μάλλον δεν είναι ανοιχτό.
export const hostStamp = (mg = {}) => {
  const cg = mg.cg || {};
  return `${cg.log?.[0]?.t || 0}|${(cg.log || []).length}|${cg.status || ''}|${mg.stop ? 1 : 0}|${(cg.undo || []).length}`;
};

// Το Tablet αποφασίζει τι θα κάνει με μια εντολή. Επιστρέφει { do, ... } ή { skip: 'λόγος' }.
import { canGolden, canTwist } from './showExtras11.js'; // 11.0.0
export function planHostCmd(cmd = {}, { cg, players = [], directorKey = null } = {}) {
  if (!cg) return { skip: 'χωρίς βραδιά' };
  const a = cmd.arg || {};
  switch (cmd.action) {
    case 'director':
      if (!directorKey) return { skip: 'δεν υπάρχει βήμα να γίνει τώρα' };
      if (a.key && a.key !== directorKey) return { skip: 'το βήμα άλλαξε στο μεταξύ' };
      return { do: 'director' };
    case 'stop': return { do: 'stop' };
    case 'standby': return cg.status === 'finale' ? { skip: 'στο φινάλε δεν γίνεται διάλειμμα' } : { do: 'standby' };
    case 'undo': return (cg.undo || []).length ? { do: 'undo' } : { skip: 'δεν υπάρχει κίνηση για αναίρεση' };
    case 'trial':
      if (!cg.trial || cg.trial.done) return { skip: 'δεν τρέχει δοκιμασία' };
      if (!['win', 'lose', 'pass'].includes(a.outcome)) return { skip: 'λάθος αποτέλεσμα' };
      return { do: 'trial', outcome: a.outcome };
    case 'card': {
      const c = cg.card && cardOf(cg.card.id);
      if (!c || !cg.card.pid || cg.card.done) return { skip: 'δεν υπάρχει κάρτα που περιμένει' };
      if (c.opts?.length) {
        const o = Number.isInteger(a.opt) ? c.opts[a.opt] : null;
        if (o?.transfer && E.cardBlock(cg,o)) return { skip:E.cardBlock(cg,o) };
        return o ? { do: 'cardOpt', opt: a.opt } : { skip: 'λάθος επιλογή κάρτας' };
      }
      if (!['win', 'lose'].includes(a.outcome)) return { skip: 'λάθος αποτέλεσμα' };
      return { do: 'card', outcome: a.outcome };
    }
    case 'points':
      if (!players.some((p) => p.id === a.pid) || ![-1, 1].includes(a.delta)) return { skip: 'λάθος παίκτρια' };
      return { do: 'points', pid: a.pid, delta: a.delta };
    case 'mini': // 31.1.0 · Control Panel: ξεκίνα mini-game για μία παίκτρια
      if (!miniOf(a.key) || !players.some((p) => p.id === a.pid)) return { skip: 'λάθος mini-game ή παίκτρια' };
      if (cg.mini && !cg.mini.done) return { skip: 'τρέχει ήδη mini-game' };
      return { do: 'mini', key: a.key, pid: a.pid };
    case 'miniEnd': return cg.mini ? { do: 'miniEnd' } : { skip: 'δεν τρέχει mini-game' };
    case 'lounge': return Number.isInteger(a.opt) ? { do: 'lounge', card: a.opt } : { skip: 'χωρίς κάρτα' }; // 5.0 · Πρόβα → TV
    case 'wheel': { // Τροχός για την παίκτρια που έχει σειρά (ή όποια διάλεξε) · 5.0 · Πρόβα: «πέσε εδώ» (a.key)
      if (cg.status !== 'active') return { skip: 'ο Τροχός γυρίζει μόνο σε ενεργή πράξη' };
      if (cg.wheel && !cg.wheel.done) return { skip: 'ήδη γυρίζει Τροχός' };
      const pid = players.some((p) => p.id === a.pid) ? a.pid : turnPid(cg) || players[0]?.id;
      if (!pid) return { skip: 'καμία παίκτρια' };
      const wheelId = [1, 2, 3, 4].includes(a.opt) ? a.opt : 2;
      return { do: 'wheel', pid, wheelId, ...(a.key ? { force: a.key } : {}) };
    }
    case 'golden': { const why = canGolden(cg); return why ? { skip: why } : { do: 'golden' }; } // 11.0.0 · ⭐
    case 'goldenEnd': return cg.golden && !cg.golden.done ? { do: 'goldenEnd' } : { skip: 'δεν τρέχει Χρυσή ερώτηση' };
    case 'twist': { const why = canTwist(cg); return why ? { skip: why } : { do: 'twist' }; } // 11.0.0 · 🎲
    default: return { skip: 'άγνωστη εντολή' };
  }
}

// Κατάταξη για το κινητό (ίδια με την TV).
export const hostRanking = (cg, players) => { try { return E.ranking(cg, players); } catch { return []; } };
