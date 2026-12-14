// 34.0.0 · Ζωντανό Σενάριο (PDF «DEAL OF TEMPATIONS», εικόνα 2): μετά από κάθε δοκιμασία ο Σκηνοθέτης
// διαβάζει τι έγινε (ποια κέρδισε / έχασε / έκανε ΠΑΣΟ, κατάταξη, Wanted, όσα έχουν ήδη συμβεί στη βραδιά)
// και προτείνει ΕΠΟΜΕΝΗ ΣΚΗΝΗ στο Tablet. Τίποτα δεν αλλάζει και τίποτα δεν βγαίνει στην TV χωρίς «ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ».
// «ΑΛΛΑΓΗ ΠΡΟΤΑΣΗΣ» φέρνει την επόμενη πρόταση για το ίδιο αποτέλεσμα.
// Μνήμη ιστορίας: cg.story = { decided: <at της δοκιμασίας που αποφασίστηκε>, alt, log: [...], scene: { at, title, text } }
import * as E from './campaignEngine.js';
import { startDuel } from './showExtras.js';
import { chairIn } from './movieGamesEngine.js';
import { trialOf } from '../data/modes/campaignContent.js';

export const STORY_SCENE_MS = 9000;
const up = (s = '') => s.toLocaleUpperCase('el').normalize('NFD').replace(/[̀-ͯ]/g, '');

// Ποια αποτελέσματα περιμένουν απόφαση: η τελευταία δοκιμασία, αν δεν έχει ήδη εγκριθεί/απορριφθεί σκηνή γι' αυτήν.
export function storyPending(cg) {
  const lt = cg?.lastTrial;
  if (!lt?.at || !lt.pid) return null;
  if (cg.story?.decided === lt.at) return null;
  return lt;
}

// Στόχος της πρότασης: όποια είναι ακριβώς πάνω ή κάτω από την πρωταγωνίστρια στην κατάταξη.
// Η μνήμη μετράει: προτιμάται όποια έχει ήδη κάνει ΠΑΣΟ ή ήταν ξανά στόχος νωρίτερα.
function rivalOf(cg, players, pid) {
  const rank = E.ranking(cg, players).filter((p) => p.id !== pid && !E.isJailed(cg, p.id));
  if (!rank.length) return null;
  const memory = cg.story?.log || [];
  const scoreOf = (p) => (E.statsOf(cg, p.id).passes || 0) * 2 + memory.filter((m) => m.target === p.id).length;
  const me = E.ranking(cg, players).findIndex((p) => p.id === pid);
  const near = [...rank].sort((a, b) => scoreOf(b) - scoreOf(a) || Math.abs(E.ranking(cg, players).findIndex((p) => p.id === a.id) - me) - Math.abs(E.ranking(cg, players).findIndex((p) => p.id === b.id) - me));
  return near[0];
}

// 34.0.0 · Οι σκηνές του Σκηνοθέτη — επεξεργάσιμες από Admin → Περιεχόμενο → Κείμενα.
// {who} = η παίκτρια της δοκιμασίας · {rival} = η αντίπαλος · {leader} = η πρώτη της κατάταξης.
export const STORY_SCENES = [
  { id: 'wanted_duel', scene: 'ΜΟΝΟΜΑΧΙΑ', text: 'Η {rival} μπαίνει στο στόχαστρο ως WANTED +1 και καλείται σε Μονομαχία 1v1 με δεμένα χέρια.', tv: '{rival}: WANTED +1 · Μονομαχία 1v1 με την {who}' },
  { id: 'steal', scene: 'ΛΗΣΤΕΙΑ', text: 'Ανατροπή: η {who} κλέβει 1 Λεία από την {leader} που είναι πρώτη.', tv: 'Ανατροπή! Η {who} κλέβει 1 Λεία από την {leader}' },
  { id: 'wanted_self', scene: 'ΚΑΤΑΔΙΩΞΗ', text: 'Η {who} γίνεται η νέα Καταζητούμενη: WANTED +1 για την υπόλοιπη πράξη.', tv: 'Η {who} γίνεται Καταζητούμενη · WANTED +1' },
  { id: 'chair', scene: 'ΑΝΑΚΡΙΣΗ', text: 'Η {who} οδηγείται στο Δωμάτιο Ανάκρισης: Καρέκλα, Αλήθεια ή Θάρρος υπό πίεση.', tv: 'Η {who} οδηγείται στην Καρέκλα Ανάκρισης' },
  { id: 'reveal', scene: 'ΑΠΟΚΑΛΥΨΗ', text: 'Αποκάλυψη: η TV δείχνει την κατάταξη και ποια απειλεί την πρώτη θέση.', tv: '' },
  { id: 'token', scene: 'ΝΕΑ ΑΠΟΣΤΟΛΗ', text: 'Νέα αποστολή: η {who} παίρνει +1 Token και διαλέγει ποια θα είναι η επόμενη στη σκηνή.', tv: 'Νέα αποστολή για την {who} · +1 Token' },
];
const sceneOf = (id) => STORY_SCENES.find((x) => x.id === id) || {};
const fill = (tpl, v) => String(tpl || '').replace(/\{(who|rival|leader)\}/g, (m, k) => v[k] || '—');

export function storyProposals(cg, players = []) {
  const lt = storyPending(cg);
  if (!lt) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const who = nameOf(lt.pid);
  const t = trialOf(lt.id);
  const title = t?.title || 'τη δοκιμασία';
  const headline = lt.outcome === 'win' ? `Η ${up(who)} ΚΕΡΔΙΣΕ ${up(title.startsWith('Το ') || title.startsWith('Η ') || title.startsWith('Ο ') ? title : `«${title}»`)}!`
    : lt.outcome === 'pass' ? `Η ${up(who)} ΕΚΑΝΕ ΠΑΣΟ ΣΤΟ «${up(title)}»!`
      : `Η ${up(who)} ΕΧΑΣΕ ΣΤΟ «${up(title)}»!`;
  const rival = rivalOf(cg, players, lt.pid);
  const leader = E.ranking(cg, players)[0];
  const opts = [];
  const big = { who: up(who), rival: rival ? up(rival.name) : '', leader: leader ? up(leader.name) : '' };
  const small = { who, rival: rival?.name || '', leader: leader?.name || '' };
  const S = (id, fallbackTv) => { const x = sceneOf(id); return { scene: x.scene || id, text: fill(x.text, big), tv: x.tv ? fill(x.tv, small) : fallbackTv }; };
  if (rival) {
    opts.push({
      id: 'wanted_duel', target: rival.id, ...S('wanted_duel', `${rival.name}: WANTED +1`),
      apply: (c, t = Date.now()) => startDuel(E.applyDelta(c, rival.id, { wanted: 1 }), players, { pids: [lt.pid, rival.id], now: t }),
    });
  }
  if (lt.outcome === 'win' && leader && leader.id !== lt.pid && E.statsOf(cg, leader.id).loot > 0) {
    opts.push({
      id: 'steal', target: leader.id, ...S('steal', `Ανατροπή! Η ${who} κλέβει 1 Λεία`),
      apply: (c) => E.applyDelta(E.applyDelta(c, leader.id, { loot: -1 }), lt.pid, { loot: 1 }),
    });
  }
  if (lt.outcome !== 'win') {
    opts.push({
      id: 'wanted_self', target: lt.pid, ...S('wanted_self', `Η ${who} γίνεται Καταζητούμενη`),
      apply: (c) => E.applyDelta(c, lt.pid, { wanted: 1 }),
    });
  }
  // 34.0.0 · PDF «ΠΡΟΤΑΣΗ ΕΠΟΜΕΝΗΣ ΣΚΗΝΗΣ: ΑΝΑΚΡΙΣΗ» — μετά από ήττα/ΠΑΣΟ η παίκτρια οδηγείται στο Δωμάτιο Ανάκρισης.
  if (lt.outcome !== 'win' && !cg.chair?.active) {
    opts.push({
      id: 'chair', target: lt.pid, ...S('chair', `Η ${who} στην Καρέκλα Ανάκρισης`),
      apply: (c, t = Date.now()) => chairIn(c, lt.pid, t),
    });
  }
  opts.push({
    id: 'reveal', target: null, ...S('reveal', null),
  });
  const rv = opts[opts.length - 1];
  if (!rv.tv) rv.tv = leader ? `Στην κορυφή η ${leader.name} · ${rival ? `απειλεί η ${rival.name}` : 'καμία απειλή ακόμα'}` : 'Η κατάταξη αλλάζει';
  rv.apply = (c) => c;
  if (rival) {
    opts.push({
      id: 'token', target: lt.pid, ...S('token', `Νέα αποστολή για την ${who}`),
      apply: (c) => E.applyDelta(c, lt.pid, { tokens: 1 }),
    });
  }
  // Χωρίς επαναλήψεις: ό,τι εγκρίθηκε στις 2 τελευταίες σκηνές πάει στο τέλος της λίστας.
  const recent = (cg.story?.log || []).filter((l) => l.kind !== 'rejected').slice(0, 2).map((l) => l.kind);
  opts.sort((a, b) => (recent.includes(a.id) ? 1 : 0) - (recent.includes(b.id) ? 1 : 0));
  const alt = (cg.story?.altFor === lt.at ? cg.story.alt || 0 : 0) % opts.length;
  return { pending: lt, headline, options: opts, current: opts[alt], index: alt };
}

// «ΑΛΛΑΓΗ ΠΡΟΤΑΣΗΣ»: επόμενη πρόταση για το ίδιο αποτέλεσμα.
export function nextProposal(cg) {
  const lt = storyPending(cg);
  if (!lt) return cg;
  const alt = cg.story?.altFor === lt.at ? (cg.story.alt || 0) + 1 : 1;
  return { ...cg, story: { ...(cg.story || {}), altFor: lt.at, alt } };
}

// «ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ»: εφαρμόζει την πρόταση, τη γράφει στη μνήμη ιστορίας και τη βγάζει στην TV.
export function approveProposal(cg, players = [], now = Date.now()) {
  const p = storyProposals(cg, players);
  if (!p) return cg;
  const o = p.current;
  let out = o.apply(cg, now);
  const story = out.story || cg.story || {};
  out = {
    ...out,
    story: {
      ...story, decided: p.pending.at, alt: 0, altFor: null,
      log: [{ at: now, kind: o.id, pid: p.pending.pid, target: o.target, outcome: p.pending.outcome, text: o.tv }, ...(story.log || [])].slice(0, 40),
      scene: { at: now, title: p.headline, text: o.tv, name: o.scene, music: true },
    },
  };
  return E.logLine(out, `🎬 Σκηνή: ${o.tv}`, now);
}

// 34.0.0 · «ΑΠΟΡΡΙΨΗ»: τίποτα δεν αλλάζει στην TV· η απόφαση γράφεται στη μνήμη ώστε η ροή να συνεχίσει ομαλά.
export function rejectProposal(cg, players = [], now = Date.now()) {
  const p = storyProposals(cg, players);
  if (!p) return cg;
  const story = cg.story || {};
  return E.logLine({ ...cg, story: { ...story, decided: p.pending.at, alt: 0, altFor: null, log: [{ at: now, kind: 'rejected', pid: p.pending.pid, outcome: p.pending.outcome, text: p.current.tv }, ...(story.log || [])].slice(0, 40) } }, '🎬 Πρόταση σκηνής: απορρίφθηκε', now);
}

export const storySceneVisible = (cg, now = Date.now()) => !!cg?.story?.scene?.at && now - cg.story.scene.at < STORY_SCENE_MS;
