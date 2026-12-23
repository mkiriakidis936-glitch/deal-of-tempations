// 19.0.0 · CONTENT INTELLIGENCE · καθαρές συναρτήσεις ελέγχου (χωρίς React, χωρίς server).
// Δεν αλλάζουν τίποτα: διαβάζουν τον κατάλογο media, τα αρχεία του server, τη βιβλιοθήκη παιχνιδιών
// και τρέχουν τους πραγματικούς μηχανισμούς σε δοκιμαστική κατάσταση.
import { begin, plan } from '../simulator/engine.js';
import { initTower, step, rehearsalCommand, byId as towerCards } from '../tower/core.js';
import { ranking } from '../lib/campaignEngine.js';
import { coverageReport } from '../lib/rehearsalCoverage.js';

export const PHOTO_STATES = {
  ok: ['🟢', 'Σωστά συνδεδεμένες'],
  broken: ['🔴', 'Αρχεία που δεν φορτώνουν'],
  empty: ['🟠', 'Κενές θέσεις'],
  dupe: ['🟡', 'Πιθανά διπλότυπα'],
  orphan: ['🔵', 'Ανεβασμένες χωρίς αντιστοίχιση'],
  unseen: ['🟣', 'Συνδεδεμένες χωρίς επιβεβαιωμένη προβολή'],
  optional: ['⚪', 'Προαιρετικές θέσεις'],
};
const clean = (u) => String(u || '').split('?')[0];
const isImage = (e) => String(e.kind || '').startsWith('image') || e.kind === 'graphic';

// Για κάθε URL: ποια παιχνίδια / κάρτες / πράξεις της βιβλιοθήκης το χρησιμοποιούν.
export function usageIndex(rows = []) {
  const map = new Map();
  for (const r of rows) for (const p of r.photos || []) {
    const k = clean(p.url);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push({ key: r.key, title: r.title, category: r.category, kind: r.kind, acts: r.acts || [], screens: p.label });
  }
  return map;
}

// 1.2 · Έλεγχος φωτογραφιών. failed: Set από URL που δεν φόρτωσαν στον browser.
export function photoAudit(entries = [], files = null, rows = [], failed = new Set()) {
  const known = files ? new Map(files.map((f) => [clean(f.url), f])) : null;
  const used = usageIndex(rows);
  const imgs = entries.filter((e) => isImage(e) && e.need !== 'inactive');
  const byUrl = new Map();
  for (const e of imgs) if (e.url) byUrl.set(clean(e.url), (byUrl.get(clean(e.url)) || 0) + 1);
  // ίδιο μέγεθος & ίδια κατάληξη σε διαφορετικά αρχεία = πιθανό ίδιο αρχείο ανεβασμένο δύο φορές
  const bySize = new Map();
  for (const f of files || []) if (String(f.kind || '').startsWith('image') && f.size) {
    const k = f.size + '|' + String(f.name).split('.').pop().toLowerCase();
    bySize.set(k, [...(bySize.get(k) || []), clean(f.url)]);
  }
  const twin = new Map();
  for (const list of bySize.values()) if (list.length > 1) for (const u of list) twin.set(u, list.filter((x) => x !== u));
  const out = imgs.map((e) => {
    const url = clean(e.url), file = known?.get(url), local = url.startsWith('/media/');
    const uses = used.get(url) || [];
    let state;
    if (!e.url) state = e.need === 'optional' ? 'optional' : 'empty';
    else if ((known && local && !file) || failed.has(e.url) || failed.has(url) || e.status === 'broken') state = 'broken';
    else if (byUrl.get(url) > 1 || twin.has(url)) state = 'dupe';
    else if (!(e.surfaces || []).length && !uses.length) state = 'unseen';
    else state = 'ok';
    return {
      id: e.id, filename: e.filename, label: e.label, group: e.groupLabel || e.group, url: e.url || '', where: e.where || '',
      surfaces: e.surfaces || [], need: e.need, state, size: file?.size || null, modified: file?.modified || null,
      shared: byUrl.get(url) || 0, twins: twin.get(url) || [], uses, verified: !!known,
      movie: !!file, // διαθέσιμο για επιλογή στην Ταινία βιβλιοθήκης (Photo Studio διαβάζει τα αρχεία του server)
    };
  });
  if (files) {
    const linked = new Set(imgs.filter((e) => e.url).map((e) => clean(e.url)));
    for (const f of files) {
      const u = clean(f.url);
      if (!String(f.kind || '').startsWith('image') || linked.has(u) || used.has(u)) continue;
      out.push({ id: 'file:' + f.name, filename: f.name, label: f.name, group: 'Αρχεία server', url: f.url, where: '', surfaces: [], need: 'optional',
        state: twin.has(u) ? 'dupe' : 'orphan', size: f.size, modified: f.modified, shared: 0, twins: twin.get(u) || [], uses: [], verified: true, movie: true });
    }
  }
  return out;
}

// 1.3 · Έλεγχος καρτών. Επιστρέφει ✓ / ⚠ / — (δεν προβλέπεται) για κάθε έλεγχο.
const CARD_KINDS = new Set(['trial', 'card', 'deck', 'wheel', 'tower', 'team', 'box', 'bank', 'bachdeck', 'dilemma', 'night', 'btrial', 'karaoke', 'bride', 'bvote', 'factory', 'bach']);
const SCORE_KEYS = ['win', 'lose', 'loss', 'tie', 'ok', 'no', 'score', 'bonus', 'gain', 'effect', 'reward', 'points', 'opts', 'outcomes'];
const has = (v) => v != null && v !== '' && !(Array.isArray(v) && !v.length);
export function secondsOf(d = {}) {
  if (Number(d.secs) > 0) return Number(d.secs);
  if (Number(d.seconds) > 0) return Number(d.seconds);
  const m = String(d.text || d.desc || '').match(/(\d+)\s*(″|"|''|δευτ|λεπτ|′)/);
  return m ? Number(m[1]) * (/λεπτ|′/.test(m[2]) ? 60 : 1) : 0;
}
export function cardAudit(rows = [], failed = new Set()) {
  return rows.filter((r) => CARD_KINDS.has(r.kind)).map((r) => {
    const d = r.d || {};
    const text = has(d.text || d.desc || d.description || d.t || d.cmd || r.detail);
    const photo = r.photos.some((p) => !p.missing && !failed.has(p.url));
    const declaresRoles = d.roles && typeof d.roles === 'object' && Object.keys(d.roles).length;
    const sec = r.seconds || secondsOf(d);
    const score = r.kind === 'tower' ? true : SCORE_KEYS.some((k) => has(d[k])) || has(r.score);
    const tie = has(d.tie) || (Array.isArray(d.outcomes) && d.outcomes.some((o) => /ισοπαλ|tie/i.test(JSON.stringify(o))));
    const next = r.acts.length > 0 || !!r.route;
    const checks = {
      Κείμενο: has(r.title) && text ? 'ok' : 'warn',
      Φωτογραφία: photo ? 'ok' : r.photos.length ? 'warn' : 'none',
      Ρόλοι: declaresRoles ? (r.roles.length ? 'ok' : 'warn') : 'na',
      Συμμετέχουσες: r.min ? 'ok' : 'na',
      Χρονόμετρο: sec ? 'ok' : 'na',
      Επιτυχία: score ? 'ok' : 'warn',
      Αποτυχία: score ? 'ok' : 'warn',
      Ισοπαλία: tie ? 'ok' : 'na',
      Βαθμολογία: score ? 'ok' : 'warn',
      'Επόμενο βήμα': next ? 'ok' : 'warn',
    };
    const bad = Object.entries(checks).filter(([, v]) => v === 'warn').map(([k]) => k);
    return { key: r.key, title: r.title, category: r.category, kind: r.kind, seconds: sec, checks, bad, photos: r.photos.length };
  });
}

// 1.4 / 1.8 · Πραγματικές παρτίδες σε δοκιμαστική κατάσταση (ίδιος κώδικας με το παιχνίδι).
export const GAME_KINDS = {
  quick: 'Κλασικό · Μία βραδιά', h48: '48 ώρες', h72: '72 ώρες', vip: 'VIP', bach: 'Bachelorette',
  tower: 'Black Tower', parallel: 'Parallel Floors', roulette: 'Role Roulette', collapse: 'Tower Collapse',
  hotel: 'Black Hotel', map: 'Villa Map 3D', gold: 'Golden Ticket', casting: 'The Casting', connection: 'The Connection',
};
function scoreIssues(s) {
  const out = [];
  if (s.cg) {
    const r = ranking(s.cg, s.players, { final: true });
    if (r.some((p) => !Number.isFinite(p.score))) out.push('Μη αριθμητική βαθμολογία στο φινάλε');
    const live = ranking(s.cg, s.players);
    if (live.some((p, i) => i && p.score > live[i - 1].score)) out.push('Λάθος σειρά κατάταξης');
    if (s.cg.trial && !s.cg.trial.done && s.cg.trial.until) out.push('Χρονόμετρο δοκιμασίας ενεργό μετά την ολοκλήρωση');
    if (s.cg.mini && !s.cg.mini.done) out.push('Mini-game ενεργό μετά την ολοκλήρωση');
  }
  if (s.tower) {
    const t = s.tower;
    if (Object.values(t.chips || {}).some((n) => !Number.isInteger(n) || n < 0)) out.push('Μάρκες εκτός ορίων');
    if (t.phase === 'done' && t.until > 0) out.push('Χρονόμετρο Πύργου συνεχίζει μετά το τέλος');
  }
  return out;
}
export function runGame(kind, { players = 5, seed = 1, result = 'win', rides = 6, base = 1700000000000 } = {}) {
  const t0 = Date.now();
  try {
    const s = begin(kind, players, base, undefined, rides);
    const rows = plan(s, result, seed);
    const last = rows.at(-1).s;
    const cover = last.cg ? coverageReport(last.cg) : null;
    const cards = last.tower ? [...new Set(last.tower.used || [])] : [];
    return { kind, seed, players, result, ok: true, steps: rows.length, ms: Date.now() - t0, issues: scoreIssues(last), cover, cards, label: rows.at(-1).label };
  } catch (e) {
    return { kind, seed, players, result, ok: false, steps: 0, ms: Date.now() - t0, issues: [String(e.message || e)], cover: null, cards: [], label: String(e.message || e) };
  }
}
// Διπλή υποβολή: κάθε εντολή του Πύργου ξαναστέλνεται· η δεύτερη πρέπει να αγνοηθεί.
export function doubleSubmitTower(seed = 1, players = 5) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let t = initTower(Array.from({ length: players }, (_, i) => ({ id: 'p' + i })), 6, true);
  let applied = 0, twice = 0;
  for (let n = 0; n < 500 && t.phase !== 'done'; n++) {
    const c = rehearsalCommand(t); if (!c) break;
    const next = step(t, c, 1000 + n * 1000, rnd); if (next === t) break;
    applied++;
    if (step(next, c, 1000 + n * 1000, rnd) !== next) twice++;
    t = next;
  }
  return { applied, twice, done: t.phase === 'done' };
}
export const TOWER_TOTAL = Object.keys(towerCards).length;

// 1.5 · Χάρτης εξαρτήσεων: φωτογραφία ή κάρτα → παιχνίδια → πράξεις → συσκευές.
export function dependencies(target, { photos = [], rows = [] } = {}) {
  if (!target) return null;
  if (target.type === 'photo') {
    const p = photos.find((x) => x.id === target.id);
    if (!p) return null;
    const games = p.uses.map((u) => ({ title: u.title, category: u.category, acts: u.acts.map((a) => (a.i + 1) + '. ' + a.title), screens: u.screens }));
    return { title: p.filename, kind: 'Φωτογραφία', slot: p.group + ' · ' + p.label, games, devices: [...new Set([...p.surfaces.map((x) => ({ tv: 'TV', mobile: 'Κινητό', tablet: 'Tablet', site: 'Site', forms: 'Φόρμες' })[x] || x), ...p.uses.flatMap((u) => String(u.screens).split(' · '))])].filter(Boolean), simulator: true };
  }
  const r = rows.find((x) => x.key === target.id);
  if (!r) return null;
  return { title: r.title, kind: r.category, slot: r.key, games: [{ title: r.title, category: r.category, acts: r.acts.map((a) => (a.i + 1) + '. ' + a.title), screens: '' }],
    photos: r.photos.map((p) => p.url), devices: [...new Set(r.photos.flatMap((p) => p.label.split(' · ')))].filter(Boolean), simulator: true };
}

// 1.1 · Κεντρική επισκόπηση (μόνο από πραγματικούς ελέγχους· όσα δεν ελέγχθηκαν μένουν «Ανεπιβεβαίωτο»).
export function overview({ rows = [], photos = [], cards = [], games = [], entries = [], screens = null, sounds = null }) {
  const n = (arr, f) => arr.filter(f).length;
  const gameRows = rows.filter((r) => !['trial', 'card', 'deck', 'wheel', 'tower'].includes(r.kind));
  const ran = new Map();
  for (const g of games) ran.set(g.kind, [...(ran.get(g.kind) || []), g]);
  const roles = rows.filter((r) => r.d?.roles && typeof r.d.roles === 'object');
  const timers = cards.filter((c) => c.seconds);
  const audio = entries.filter((e) => e.kind === 'audio');
  const runs = [...ran.values()].flat();
  const row = (label, total, okN, bad, note) => ({ label, total, ok: okN, bad, note });
  return [
    row('Παιχνίδια', gameRows.length, runs.length ? n(runs, (g) => g.ok && !g.issues.length) : null, runs.length ? n(runs, (g) => !g.ok || g.issues.length) : null, runs.length ? runs.length + ' δοκιμαστικές παρτίδες' : 'Τρέξε «Έλεγχος παιχνιδιών»'),
    row('Κάρτες', cards.length, n(cards, (c) => !c.bad.length), n(cards, (c) => c.bad.length)),
    row('Δοκιμασίες', n(cards, (c) => c.kind === 'trial' || c.kind === 'btrial'), n(cards, (c) => (c.kind === 'trial' || c.kind === 'btrial') && !c.bad.length), n(cards, (c) => (c.kind === 'trial' || c.kind === 'btrial') && c.bad.length)),
    row('Ρόλοι', roles.length, n(roles, (r) => r.roles.length), n(roles, (r) => !r.roles.length)),
    row('Φωτογραφίες', n(photos, (p) => p.state !== 'orphan'), n(photos, (p) => p.state === 'ok'), n(photos, (p) => ['broken', 'empty', 'dupe'].includes(p.state))),
    row('Ήχοι', audio.length, sounds ? n(audio, (e) => e.url && !sounds.has(e.url)) : n(audio, (e) => e.status === 'ok' || e.hasDefault), sounds ? n(audio, (e) => sounds.has(e.url)) : n(audio, (e) => e.need === 'required' && e.status === 'missing')),
    row('Χρονόμετρα', timers.length, runs.length ? timers.length - n(runs, (g) => g.issues.some((i) => /Χρονόμετρο/.test(i))) : null, runs.length ? n(runs, (g) => g.issues.some((i) => /Χρονόμετρο/.test(i))) : null),
    row('Βαθμολογίες', runs.length, runs.length ? n(runs, (g) => !g.issues.some((i) => /βαθμολ|κατάταξ|Μάρκες/i.test(i))) : null, runs.length ? n(runs, (g) => g.issues.some((i) => /βαθμολ|κατάταξ|Μάρκες/i.test(i))) : null),
    row('Ειδοποιήσεις', null, null, null, 'Ελέγχονται ζωντανά στο Director\'s Desk (επιβεβαιώσεις συσκευών)'),
    row('Φόρμες', null, screens ? n(screens, (s) => s.group === 'forms' && s.ok) : null, screens ? n(screens, (s) => s.group === 'forms' && !s.ok) : null, screens ? '' : 'Τρέξε «Έλεγχος οθονών»'),
    row('Κουμπιά', null, null, null, 'Ελέγχονται στον Simulator Pro (Τεχνικός έλεγχος)'),
    row('Οθόνες', screens ? screens.length : null, screens ? n(screens, (s) => s.ok) : null, screens ? n(screens, (s) => !s.ok) : null, screens ? '' : 'Τρέξε «Έλεγχος οθονών»'),
  ];
}

// 1.9 · Κέντρο προβλημάτων.
export function problems({ photos = [], cards = [], games = [], screens = [], extra = [] }) {
  const out = [];
  for (const p of photos) {
    if (p.state === 'broken') out.push({ level: 'red', area: 'Φωτογραφίες', text: `Δεν φορτώνει · ${p.filename}`, detail: p.group + ' · ' + p.label, action: 'slot', ref: p.id, file: p.filename });
    if (p.state === 'empty' && p.need === 'required') out.push({ level: 'red', area: 'Φωτογραφίες', text: `Κενή υποχρεωτική θέση · ${p.filename}`, detail: p.group + ' · ' + p.label, action: 'slot', ref: p.id, file: p.filename });
    if (p.state === 'dupe') out.push({ level: 'orange', area: 'Φωτογραφίες', text: `Πιθανό διπλότυπο · ${p.filename}`, detail: p.shared > 1 ? `Ίδιο αρχείο σε ${p.shared} θέσεις` : 'Ίδιο μέγεθος με ' + p.twins.map((t) => t.split('/').pop()).join(', '), action: 'compare', ref: p.id, file: p.filename });
    if (p.state === 'unseen') out.push({ level: 'yellow', area: 'Φωτογραφίες', text: `Συνδεδεμένη χωρίς επιβεβαιωμένη προβολή · ${p.filename}`, detail: p.group, action: 'slot', ref: p.id, file: p.filename });
  }
  for (const c of cards) if (c.bad.length) out.push({ level: c.bad.includes('Κείμενο') ? 'red' : 'yellow', area: 'Κάρτες', text: `${c.title} · ${c.bad.join(', ')}`, detail: c.category, action: 'sim', ref: c.key });
  for (const g of games) {
    if (!g.ok) out.push({ level: 'red', area: 'Παιχνίδια', text: `${GAME_KINDS[g.kind] || g.kind} σταμάτησε`, detail: g.label + ' · seed ' + g.seed, action: 'replay', ref: g });
    for (const i of g.ok ? g.issues : []) out.push({ level: 'red', area: 'Βαθμολογία & χρόνοι', text: `${GAME_KINDS[g.kind] || g.kind} · ${i}`, detail: 'seed ' + g.seed, action: 'replay', ref: g });
  }
  for (const s of screens) if (!s.ok) out.push({ level: 'red', area: 'Οθόνες', text: `${s.label} δεν απάντησε`, detail: s.path + (s.status ? ' · ' + s.status : ''), action: 'recheck', ref: s });
  out.push(...extra);
  const rank = { red: 0, orange: 1, yellow: 2, white: 3 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

// 1.10 · Αναφορά: γραμμές για PDF / Excel.
export function reportRows({ level, overviewRows = [], photos = [], cards = [], games = [], screens = [], issues = [] }) {
  const rows = [['Ενότητα', 'Έλεγχος', 'Αποτέλεσμα', 'Λεπτομέρεια']];
  for (const o of overviewRows) rows.push(['Επισκόπηση', o.label, o.ok == null ? 'Ανεπιβεβαίωτο' : `${o.ok} λειτουργούν · ${o.bad} προβλήματα`, o.total == null ? (o.note || '') : `Σύνολο ${o.total}${o.note ? ' · ' + o.note : ''}`]);
  for (const g of games) rows.push(['Παιχνίδια', GAME_KINDS[g.kind] || g.kind, g.ok && !g.issues.length ? 'Επιτυχία' : 'Αποτυχία', `seed ${g.seed} · ${g.players} παίκτριες · ${g.steps} βήματα${g.issues.length ? ' · ' + g.issues.join(' / ') : ''}`]);
  for (const s of screens) rows.push(['Οθόνες', s.label, s.ok ? 'Επιτυχία' : 'Αποτυχία', `${s.path} · ${s.ms} ms`]);
  if (level !== 'quick') for (const c of cards.filter((x) => x.bad.length)) rows.push(['Κάρτες', c.title, 'Αποτυχία', c.bad.join(', ')]);
  for (const p of photos.filter((x) => ['broken', 'empty', 'dupe'].includes(x.state))) rows.push(['Φωτογραφίες', p.filename, PHOTO_STATES[p.state][1], p.group + ' · ' + p.label]);
  for (const i of issues) rows.push(['Ανεπιβεβαίωτο', i, 'Δεν ελέγχθηκε', '']);
  return rows;
}
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Excel: SpreadsheetML 2003 (ανοίγει στο Excel/Numbers χωρίς πρόσθετη βιβλιοθήκη, σωστά ελληνικά).
export function excelXml(rows, sheet = 'Αναφορά') {
  const body = rows.map((r) => '<Row>' + r.map((c) => `<Cell><Data ss:Type="String">${esc(c)}</Data></Cell>`).join('') + '</Row>').join('');
  return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${esc(sheet).slice(0, 31)}"><Table>${body}</Table></Worksheet></Workbook>`;
}
export function reportHtml(title, rows, meta = '') {
  return `<!doctype html><html lang="el"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:12px -apple-system,Segoe UI,Arial,sans-serif;margin:24px;color:#111}h1{font-size:20px;margin:0 0 4px}p{color:#555;margin:0 0 14px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f1ece2}tr:nth-child(even) td{background:#faf8f4}@media print{@page{size:A4 landscape;margin:12mm}}</style></head><body><h1>${esc(title)}</h1><p>${esc(meta)}</p><table><thead><tr>${rows[0].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => '<tr>' + r.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>').join('')}</tbody></table></body></html>`;
}

// 1.6 / 1.7 · Οθόνες: οι πραγματικές σελίδες της εφαρμογής απαντούν (χρόνος απόκρισης).
export const SCREEN_PATHS = [
  ['site', 'Site', '/site'], ['forms', 'Φόρμες', '/forms'], ['forms', 'Bachelorette φόρμα', '/bachelorette'], ['admin', 'Admin', '/admin'],
  ['tablet', 'Tablet', '/'], ['tv', 'TV 1', '/tv'], ['tv', 'TV 2', '/tv2'], ['tv', 'TV 3', '/tv3'], ['phone', 'Κινητό', '/play'], ['host', 'Host', '/host'], ['control', 'Control', '/control'], ['api', 'Server', '/api/health'],
];
// Ευρήματα που άφησε ο Simulator Pro (localStorage) — τα διαβάζει το Κέντρο προβλημάτων.
export const FINDINGS_KEY = 'dot.intel.findings.19';
export function readFindings() { try { return JSON.parse(localStorage.getItem(FINDINGS_KEY) || '[]'); } catch { return []; } }
export function writeFindings(list) { try { localStorage.setItem(FINDINGS_KEY, JSON.stringify(list.slice(0, 300))); } catch { /* χωρίς storage */ } }
