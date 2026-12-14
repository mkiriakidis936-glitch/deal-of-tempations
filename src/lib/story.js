// 34.0.0 · Ζωντανό σενάριο: μνήμη βραδιάς → πρόταση σκηνής → έγκριση → TV.
import { statsOf, ranking, applyDelta, logLine } from './campaignEngine.js';

// {p} = παίκτρια. Κάθε είδος: [ρόλος, τίτλος, αφήγηση].
const T = {
  leader: [['Βασίλισσα', 'Νέο στέμμα στη βίλα', 'Η {p} πέρασε πρώτη. Από εδώ και πέρα όλα τα βλέμματα είναι πάνω της.'], ['Στόχος', 'Ο θρόνος καίει', 'Η {p} ανέβηκε στην κορυφή και οι συμμαχίες εναντίον της αρχίζουν να ψιθυρίζονται.']],
  rise: [['Φαβορί', 'Η μεγάλη άνοδος', 'Η {p} μαζεύει πόντους αθόρυβα. Κάποιες μόλις το κατάλαβαν.'], ['Ηρωίδα', 'Η στιγμή της', 'Η {p} τόλμησε και της βγήκε. Η βίλα τη χειροκροτεί, προς το παρόν.']],
  fall: [['Εκδικήτρια', 'Η πτώση', 'Η {p} έχασε έδαφος. Το βλέμμα της λέει ότι δεν το ξεχνά.'], ['Ύποπτη', 'Σκιές στη βίλα', 'Η {p} βρέθηκε σε δύσκολη θέση. Ήταν ατυχία ή κάτι κρύβει;']],
  pass: [['Αινιγματική', 'Το μεγάλο ΠΑΣΟ', 'Η {p} είπε όχι και κράτησε τα χαρτιά της κλειστά.'], ['Στρατηγός', 'Υπολογισμένη κίνηση', 'Η {p} άφησε αυτή τη μάχη. Ίσως κρατιέται για μια μεγαλύτερη.']],
  spotlight: [['Άσος στο μανίκι', 'Η ξεχασμένη', 'Κανείς δεν ασχολήθηκε αρκετά με την {p}. Αυτό μπορεί να είναι λάθος.'], ['Μάρτυρας', 'Είδε περισσότερα', 'Η {p} παρακολουθεί σιωπηλή. Σήμερα ξέρει κάτι που οι άλλες δεν ξέρουν.']],
};
const snapshot = (cg, players) => Object.fromEntries(players.map((p) => {
  const s = statsOf(cg, p.id);
  return [p.id, { score: (s.points || 0) + (s.loot || 0), passes: s.passes || 0, wanted: s.wanted || 0 }];
}));
export const stageOf = (n) => (n < 3 ? 'Αρχή' : n < 7 ? 'Ανατροπές' : 'Κορύφωση');

export function proposals(cg, players = []) {
  if (!players.length) return [];
  const story = cg.story || {};
  const history = story.history || [];
  const now = snapshot(cg, players);
  const before = story.seen || {};
  const diff = players.map((p) => {
    const a = before[p.id] || { score: 0, passes: 0, wanted: 0 };
    return { p, score: now[p.id].score - a.score, passes: now[p.id].passes - a.passes, wanted: now[p.id].wanted - a.wanted };
  });
  const found = [];
  const top = ranking(cg, players)[0];
  if (top && top.score > 0 && top.id !== story.leader) found.push(['leader', top]);
  const best = [...diff].sort((a, b) => b.score - a.score)[0];
  if (best.score > 0) found.push(['rise', best.p]);
  diff.filter((d) => d.passes > 0).forEach((d) => found.push(['pass', d.p]));
  diff.filter((d) => d.score < 0 || d.wanted > 0).forEach((d) => found.push(['fall', d.p]));
  const seenCount = (id) => history.filter((h) => h.pid === id).length;
  found.push(['spotlight', [...players].sort((a, b) => seenCount(a.id) - seenCount(b.id))[0]]);

  return [0, 1].flatMap((v) => found.map(([kind, p]) => {
    const [role, title, text] = T[kind][(history.length + v) % 2];
    const last = [...history].reverse().find((h) => h.pid === p.id);
    const memory = last ? `Στη σκηνή «${last.title}» ήταν ${last.role}. ` : '';
    return { kind, pid: p.id, role, title, text: memory + text.replace('{p}', p.name), bonus: kind === 'fall' || kind === 'spotlight' ? 1 : 0 };
  }));
}

export function approve(cg, scene, players, { withBonus = false, now = Date.now() } = {}) {
  const history = cg.story?.history || [];
  let out = withBonus && scene.bonus && scene.pid ? applyDelta(cg, scene.pid, { points: scene.bonus }) : cg;
  const entry = { pid: scene.pid, role: scene.role, title: scene.title, text: scene.text, ...(scene.image ? { image: scene.image } : {}), stage: stageOf(history.length), at: now };
  // seen/leader μετά το μπόνους, ώστε το ίδιο το μπόνους να μη γεννά νέα πρόταση.
  out = { ...out, story: { history: [...history, { ...entry, image: undefined }].slice(-40), live: entry, seen: snapshot(out, players), leader: ranking(out, players)[0]?.id || null } };
  return logLine(out, `🎬 Σκηνή: ${scene.title}${withBonus && scene.bonus ? ` (+${scene.bonus})` : ''}`, now);
}
export const closeScene = (cg) => ({ ...cg, story: { ...cg.story, live: null } });

export function finale(cg, players = []) {
  const history = cg.story?.history || [];
  const queen = ranking(cg, players)[0];
  const arcs = players.map((p) => {
    const roles = [...new Set(history.filter((h) => h.pid === p.id).map((h) => h.role))];
    return roles.length ? `${p.name}: ${roles.join(' → ')}` : null;
  }).filter(Boolean);
  return { kind: 'finale', pid: queen?.id || null, role: 'Πρωταγωνίστρια', title: 'Το τελευταίο επεισόδιο', bonus: 0,
    text: [`Μετά από ${history.length} σκηνές, η ${queen?.name || '—'} κλείνει τη βραδιά πρώτη.`, ...arcs].join('\n') };
}
