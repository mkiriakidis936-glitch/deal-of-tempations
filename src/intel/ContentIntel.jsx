// 19.0.0 · CONTENT INTELLIGENCE — Παιχνίδι → THE GAME LIBRARY → Έλεγχος περιεχομένου.
// Εργαλείο ελέγχου και διάγνωσης: δεν αλλάζει κείμενα, κάρτες, φωτογραφίες, βαθμολογίες ή μηχανισμούς.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, FileDown, FileSpreadsheet, Play, Network, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  PHOTO_STATES, GAME_KINDS, SCREEN_PATHS, photoAudit, cardAudit, runGame, doubleSubmitTower, dependencies,
  overview, problems, reportRows, excelXml, reportHtml, readFindings, TOWER_TOTAL,
} from './audit';
import './intel.css';

const VERSION = '19.0.0';
const RESULTS_KEY = 'dot.intel.games.19';
const HISTORY_KEY = 'dot.intel.history.19';
const LEVEL = { red: '🔴', orange: '🟠', yellow: '🟡', white: '⚪' };
const mark = { ok: '✓', warn: '⚠', na: '—', none: '○' };
const kb = (n) => (n ? (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB') : '—');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* χωρίς storage */ } };
const pause = () => new Promise((r) => setTimeout(r, 0));
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function openSlot(file) {
  try { sessionStorage.setItem('a2_media_q', file); } catch { /* χωρίς storage */ }
  window.location.assign('/admin?tab=media');
}

function Thumb({ p, onFail, onSize }) {
  const ref = useRef();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!p.url || !ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShow(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [p.url]);
  return <span ref={ref} className="ci-thumb">{p.url && show ? <img src={p.url} alt="" loading="lazy" onError={() => onFail(p.url)} onLoad={(e) => onSize(p.url, e.target.naturalWidth + '×' + e.target.naturalHeight)} /> : null}</span>;
}

function Tree({ dep }) {
  if (!dep) return <p className="ci-muted">Διάλεξε φωτογραφία ή κάρτα.</p>;
  return <div className="ci-tree">
    <div className="ci-node is-root"><small>{dep.kind}</small><b>{dep.title}</b><span>{dep.slot}</span></div>
    <div className="ci-edge" />
    <div className="ci-level">{dep.games.length ? dep.games.map((g, i) => <div className="ci-branch" key={i}>
      <div className="ci-node"><small>{g.category}</small><b>{g.title}</b></div>
      <div className="ci-edge" />
      <div className="ci-node is-acts">{g.acts.length ? g.acts.slice(0, 8).map((a) => <span key={a}>{a}</span>) : <span>Ελεύθερη επιλογή / χωρίς σταθερή πράξη</span>}{g.acts.length > 8 && <span>+{g.acts.length - 8}</span>}</div>
    </div>) : <div className="ci-node is-warn"><b>Δεν βρέθηκε παιχνίδι ή κάρτα της βιβλιοθήκης που να τη διαβάζει</b><span>Η θέση εμφανίζεται μόνο όπου τη δηλώνει ο κατάλογος media.</span></div>}</div>
    <div className="ci-edge" />
    <div className="ci-level is-devices">{(dep.devices.length ? dep.devices : ['Δεν δηλώνονται συσκευές']).map((d) => <div className="ci-node is-device" key={d}>{d}</div>)}<div className="ci-node is-device">Simulator</div></div>
  </div>;
}

export default function ContentIntel({ section, rows = [], entries = [], files = null, failed, onFail, openSim, openRow, reload, busy }) {
  const [sizes, setSizes] = useState({});
  const [photoFilter, PF] = useState('all');
  const [q, Q] = useState('');
  const [cardFilter, CF] = useState('bad');
  const [games, G] = useState(() => load(RESULTS_KEY, []));
  const [running, R] = useState('');
  const [kinds, K] = useState(['quick', 'tower']);
  const [runs, N] = useState(10);
  const [players, P] = useState(5);
  const [screens, S] = useState(null);
  const [sounds, SO] = useState(null);
  const [target, T] = useState(null);
  const [level, L] = useState('quick');
  const [only, O] = useState('quick');
  const [report, RP] = useState(null);
  const [areaFilter, AF] = useState('');
  const [double, D] = useState(null);
  const photos = useMemo(() => photoAudit(entries, files, rows, failed), [entries, files, rows, failed]);
  const cards = useMemo(() => cardAudit(rows, failed), [rows, failed]);
  const ov = useMemo(() => overview({ rows, photos, cards, games, entries, screens, sounds }), [rows, photos, cards, games, entries, screens, sounds]);
  const findings = useMemo(() => readFindings(), [games, section]);
  const probs = useMemo(() => problems({ photos, cards, games, screens: screens || [], extra: [
    ...findings.map((f) => ({ level: 'red', area: 'Simulator Pro', text: f.text, detail: f.detail || '', action: 'replay', ref: f.run })),
    ...(double && double.twice ? [{ level: 'red', area: 'Βαθμολογία & χρόνοι', text: `Black Tower · ${double.twice} εντολές εφαρμόστηκαν δύο φορές`, detail: 'Διπλή υποβολή', action: 'recheck', ref: { double: true } }] : []),
  ] }), [photos, cards, games, screens, findings, double]);
  // Ιστορικό εμφάνισης κάθε προβλήματος (πρώτη/τελευταία φορά).
  const [hist, H] = useState(() => load(HISTORY_KEY, {}));
  useEffect(() => {
    if (!probs.length) return;
    const now = Date.now(), next = { ...hist };
    for (const p of probs) { const k = p.area + '|' + p.text; next[k] = { first: next[k]?.first || now, last: now, n: (next[k]?.n || 0) + (next[k]?.last && now - next[k].last < 5000 ? 0 : 1) }; }
    H(next); save(HISTORY_KEY, next);
  }, [probs.length]); // eslint-disable-line react-hooks/exhaustive-deps

  async function runGames(list = kinds, n = runs, count = players) {
    const out = []; R('Έναρξη…');
    for (const kind of list) for (let i = 0; i < n; i++) {
      R(`${GAME_KINDS[kind]} · παρτίδα ${i + 1}/${n}`);
      await pause();
      out.push(runGame(kind, { seed: i + 1, players: count, result: ['win', 'loss', 'tie'][i % 3] }));
    }
    const dbl = list.some((k) => ['tower', 'parallel', 'roulette', 'collapse'].includes(k)) ? doubleSubmitTower(7, count) : null;
    D(dbl);
    const merged = [...games.filter((g) => !list.includes(g.kind)), ...out];
    G(merged); save(RESULTS_KEY, merged.map((g) => ({ ...g, cover: g.cover ? { extraTrials: { done: g.cover.extraTrials?.done?.length || 0, missing: g.cover.extraTrials?.missing || [] } } : null })));
    R('');
    return out;
  }
  async function runScreens() {
    R('Έλεγχος οθονών…');
    const out = [];
    for (const [group, label, path] of SCREEN_PATHS) {
      const t = performance.now();
      try { const r = await fetch(path, { credentials: 'same-origin', cache: 'no-store' }); out.push({ group, label, path, ok: r.ok, status: r.status, ms: Math.round(performance.now() - t) }); }
      catch (e) { out.push({ group, label, path, ok: false, status: e.message, ms: Math.round(performance.now() - t) }); }
    }
    S(out);
    const audio = entries.filter((e) => e.kind === 'audio' && e.url);
    const known = files ? new Set(files.map((f) => f.url.split('?')[0])) : null;
    SO(new Set(audio.filter((e) => known && e.url.startsWith('/media/') && !known.has(e.url.split('?')[0])).map((e) => e.url)));
    R('');
    return out;
  }
  async function makeReport(kind) {
    L(kind);
    let gameList = [], scr = screens;
    if (kind === 'quick') scr = await runScreens();
    if (kind === 'full') { scr = await runScreens(); gameList = await runGames(Object.keys(GAME_KINDS), 1, players); }
    if (kind === 'game') gameList = await runGames([only], 10, players);
    if (kind === 'night') { scr = await runScreens(); gameList = await runGames(['quick'], 3, players); }
    const ovr = overview({ rows, photos, cards, games: gameList.length ? gameList : games, entries, screens: scr, sounds });
    const unverified = [
      'Οπτική επιβεβαίωση κάθε οθόνης (γίνεται στον Simulator Pro με τα πραγματικά παράθυρα)',
      'Πατήματα κουμπιών σε πραγματικές συσκευές',
      ...(kind === 'quick' ? ['Μηχανισμοί παιχνιδιών (τρέχουν στον «Πλήρη έλεγχο»)'] : []),
      ...(kind !== 'full' ? ['Παιχνίδια που δεν συμπεριλήφθηκαν σε αυτόν τον έλεγχο'] : []),
    ];
    const rowsOut = reportRows({ level: kind, overviewRows: ovr, photos: kind === 'game' ? [] : photos, cards: kind === 'game' ? cards.filter((c) => (GAME_KINDS[only] || '').includes('Tower') ? c.kind === 'tower' : true) : cards, games: gameList, screens: kind === 'game' ? [] : scr || [], issues: unverified });
    const title = { quick: 'Γρήγορος έλεγχος', full: 'Πλήρης έλεγχος', game: 'Έλεγχος παιχνιδιού · ' + GAME_KINDS[only], night: 'Έλεγχος ολόκληρης βραδιάς' }[kind];
    RP({ title, rows: rowsOut, at: new Date().toLocaleString('el-GR') });
  }
  function exportPdf() {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(reportHtml('DEAL OF TEMPATIONS · ' + report.title, report.rows, `Έκδοση ${VERSION} · ${report.at}`));
    w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
  }
  const fold = (s) => String(s || '').toLowerCase();
  const photoList = photos.filter((p) => (photoFilter === 'all' || p.state === photoFilter) && fold([p.filename, p.label, p.group, ...p.uses.map((u) => u.title)].join(' ')).includes(fold(q)));
  const cardList = cards.filter((c) => (cardFilter === 'all' || c.bad.length) && fold(c.title + ' ' + c.category).includes(fold(q)));
  const count = (st) => photos.filter((p) => p.state === st).length;
  const dep = useMemo(() => dependencies(target, { photos, rows }), [target, photos, rows]);
  const towerCover = new Set(games.filter((g) => g.cards?.length).flatMap((g) => g.cards)).size;

  return <section className="ci19">
    <div className="ci-bar">
      <b>CONTENT INTELLIGENCE</b>
      <span>{rows.length} εγγραφές · {photos.length} θέσεις & αρχεία · {cards.length} κάρτες</span>
      <button onClick={reload} disabled={busy}><RefreshCw size={14} /> Ανανέωση δεδομένων</button>
      {running && <em role="status">{running}</em>}
    </div>
    {!files && <p role="alert" className="ci-warn">Η λίστα αρχείων του server δεν φορτώθηκε: η διαθεσιμότητα αρχείων μένει ανεπιβεβαίωτη.</p>}

    {section === 'check' && <>
      <h3>1.1 · Κεντρική επισκόπηση</h3>
      <table className="ci-table"><thead><tr><th>Κατηγορία</th><th>Σύνολο</th><th>Λειτουργούν</th><th>Προβλήματα</th><th /></tr></thead>
        <tbody>{ov.map((o) => <tr key={o.label}><td>{o.label}</td><td>{o.total ?? '—'}</td><td>{o.ok ?? 'Ανεπιβεβαίωτο'}</td><td className={o.bad ? 'is-bad' : ''}>{o.bad ?? '—'}</td><td className="ci-muted">{o.note}</td></tr>)}</tbody></table>
      <div className="ci-tools">
        <button onClick={runScreens} disabled={!!running}><Network size={14} /> Έλεγχος οθονών & ήχων</button>
        <button onClick={() => runGames()} disabled={!!running}><Play size={14} /> Έλεγχος παιχνιδιών</button>
      </div>

      <h3>1.2 · Έλεγχος φωτογραφιών</h3>
      <div className="ci-chips">
        <button aria-pressed={photoFilter === 'all'} onClick={() => PF('all')}>Όλες · {photos.length}</button>
        {Object.entries(PHOTO_STATES).map(([k, [e, l]]) => <button key={k} aria-pressed={photoFilter === k} onClick={() => PF(k)}>{e} {l} · {count(k)}</button>)}
      </div>
      <input className="ci-search" placeholder="Αρχείο, θέση, παιχνίδι ή κάρτα" value={q} onChange={(e) => Q(e.target.value)} />
      <div className="ci-scroll"><table className="ci-table is-photos"><thead><tr><th /><th>Αρχείο</th><th>Ανάλυση</th><th>Μέγεθος</th><th>Θέση στο Admin</th><th>Παιχνίδι · κάρτα · πράξη</th><th>Συσκευές</th><th>Ταινία</th><th>Διπλό</th><th /></tr></thead>
        <tbody>{photoList.slice(0, 400).map((p) => <tr key={p.id}>
          <td>{PHOTO_STATES[p.state][0]}</td>
          <td><Thumb p={p} onFail={onFail} onSize={(u, s) => setSizes((o) => ({ ...o, [u]: s }))} /><b>{p.filename}</b></td>
          <td>{sizes[p.url] || (p.url ? '…' : '—')}</td><td>{kb(p.size)}</td>
          <td>{p.group}<br /><small>{p.label}</small></td>
          <td>{p.uses.length ? p.uses.slice(0, 3).map((u) => <div key={u.key}>{u.title}<small> · {u.category}{u.acts.length ? ' · ' + u.acts.length + ' πράξεις' : ''}</small></div>) : <small className="ci-muted">{p.where || '—'}</small>}{p.uses.length > 3 && <small>+{p.uses.length - 3}</small>}</td>
          <td>{p.surfaces.join(' / ') || '—'}</td>
          <td>{p.movie ? 'Διαθέσιμο' : '—'}</td>
          <td>{p.shared > 1 ? `${p.shared} θέσεις` : p.twins.length ? 'Ίδιο μέγεθος ×' + (p.twins.length + 1) : '—'}</td>
          <td><button onClick={() => openSlot(p.filename)}>Θέση</button><button onClick={() => T({ type: 'photo', id: p.id })}>Σύνδεση</button></td>
        </tr>)}</tbody></table>{photoList.length > 400 && <p className="ci-muted">Εμφανίζονται 400 από {photoList.length}. Περιόρισε με φίλτρο ή αναζήτηση.</p>}</div>
      <p className="ci-muted">Καμία αυτόματη διαγραφή, συμπίεση ή αντικατάσταση. Η ανάλυση μετράται όταν φορτωθεί η μικρογραφία.</p>
      {target?.type === 'photo' && <><h3>Συνδέσεις · {dep?.title}</h3><Tree dep={dep} /></>}

      <h3>1.3 · Έλεγχος καρτών</h3>
      <div className="ci-chips"><button aria-pressed={cardFilter === 'bad'} onClick={() => CF('bad')}>Με εύρημα · {cards.filter((c) => c.bad.length).length}</button><button aria-pressed={cardFilter === 'all'} onClick={() => CF('all')}>Όλες · {cards.length}</button></div>
      <div className="ci-scroll"><table className="ci-table is-cards"><thead><tr><th>Κάρτα</th>{cards[0] && Object.keys(cards[0].checks).map((k) => <th key={k}>{k}</th>)}<th /></tr></thead>
        <tbody>{cardList.slice(0, 300).map((c) => <tr key={c.key}><td><b>{c.title}</b><br /><small>{c.category}</small></td>
          {Object.entries(c.checks).map(([k, v]) => <td key={k} className={'is-' + v} title={k}>{mark[v]}</td>)}
          <td><button onClick={() => openRow(c.key)}>Προεπισκόπηση</button><button onClick={() => T({ type: 'card', id: c.key })}>Έλεγχος</button><button onClick={() => openSim(c.key)}>Simulator</button></td></tr>)}</tbody></table></div>
      <p className="ci-muted">✓ ελέγχθηκε · ⚠ λείπει από την εγγραφή · — δεν προβλέπεται από τον μηχανισμό · ○ χωρίς συνδεδεμένη φωτογραφία. Χρονόμετρα, ρόλοι και βαθμολογία σε λειτουργία ελέγχονται στις δοκιμαστικές παρτίδες.</p>
      {target?.type === 'card' && <><h3>Συνδέσεις · {dep?.title}</h3><Tree dep={dep} /></>}

      <h3>1.4 / 1.8 · Έλεγχος παιχνιδιών, βαθμολογίας και χρονομέτρων</h3>
      <div className="ci-kinds">{Object.entries(GAME_KINDS).map(([k, l]) => <label key={k}><input type="checkbox" checked={kinds.includes(k)} onChange={(e) => K(e.target.checked ? [...kinds, k] : kinds.filter((x) => x !== k))} /> {l}</label>)}</div>
      <div className="ci-tools">
        <select aria-label="Παρτίδες ανά παιχνίδι" value={runs} onChange={(e) => N(+e.target.value)}>{[1, 10, 100].map((n) => <option key={n} value={n}>{n} παρτίδες ανά παιχνίδι</option>)}</select>
        <select aria-label="Παίκτριες" value={players} onChange={(e) => P(+e.target.value)}>{[3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n} παίκτριες</option>)}</select>
        <button className="gold" onClick={() => runGames()} disabled={!!running || !kinds.length}><Play size={14} /> Εκτέλεση</button>
      </div>
      {games.length > 0 && <table className="ci-table"><thead><tr><th>Παιχνίδι</th><th>Παρτίδες</th><th>Ολοκληρώθηκαν</th><th>Σταμάτησαν</th><th>Ευρήματα βαθμολογίας / χρόνου</th></tr></thead>
        <tbody>{Object.keys(GAME_KINDS).filter((k) => games.some((g) => g.kind === k)).map((k) => { const list = games.filter((g) => g.kind === k); return <tr key={k}><td>{GAME_KINDS[k]}</td><td>{list.length}</td><td>{list.filter((g) => g.ok).length}</td><td className={list.some((g) => !g.ok) ? 'is-bad' : ''}>{list.filter((g) => !g.ok).length}</td><td>{[...new Set(list.flatMap((g) => g.issues))].join(' · ') || '—'}</td></tr>; })}</tbody></table>}
      {towerCover > 0 && <p className="ci-muted">Κάρτες Black Tower που εμφανίστηκαν στις δοκιμαστικές παρτίδες: {towerCover} / {TOWER_TOTAL}.</p>}
      {double && <p className={double.twice ? 'ci-warn' : 'ci-ok'}>{double.twice ? '⚠' : '✓'} Διπλή υποβολή εντολών Black Tower: {double.applied} εντολές, {double.twice} εφαρμόστηκαν δεύτερη φορά.</p>}
      {screens && <><h3>1.6 / 1.7 · Οθόνες και χρόνοι απόκρισης</h3><table className="ci-table"><thead><tr><th>Οθόνη</th><th>Διαδρομή</th><th>Απάντηση</th><th>Χρόνος</th></tr></thead><tbody>{screens.map((s) => <tr key={s.path}><td>{s.label}</td><td>{s.path}</td><td className={s.ok ? '' : 'is-bad'}>{s.ok ? '✓ ' + s.status : '⚠ ' + s.status}</td><td>{s.ms} ms</td></tr>)}</tbody></table>
        <p className="ci-muted">Ελέγχεται ότι κάθε σελίδα απαντά από τον server. Ο συγχρονισμός εικονικών συσκευών, τα πατήματα κουμπιών και η οπτική επιβεβαίωση γίνονται στον Simulator Pro → Τεχνικός έλεγχος.</p></>}
    </>}

    {section === 'map' && <>
      <h3>1.5 · Χάρτης εξαρτήσεων</h3>
      <div className="ci-tools">
        <select aria-label="Φωτογραφία" value={target?.type === 'photo' ? target.id : ''} onChange={(e) => T({ type: 'photo', id: e.target.value })}><option value="">Φωτογραφία…</option>{photos.filter((p) => p.url).map((p) => <option key={p.id} value={p.id}>{p.filename} · {p.group}</option>)}</select>
        <select aria-label="Κάρτα ή παιχνίδι" value={target?.type === 'card' ? target.id : ''} onChange={(e) => T({ type: 'card', id: e.target.value })}><option value="">Κάρτα ή παιχνίδι…</option>{rows.map((r) => <option key={r.key} value={r.key}>{r.title} · {r.category}</option>)}</select>
        {dep && <button onClick={() => openSim(target.type === 'card' ? target.id : dep.games[0] && rows.find((r) => r.title === dep.games[0].title)?.key)}><Play size={14} /> Simulator</button>}
      </div>
      <Tree dep={dep} />
      {dep?.photos?.length > 0 && <div className="ci-gallery">{dep.photos.map((u) => <img key={u} src={u} alt="" onError={() => onFail(u)} />)}</div>}
    </>}

    {section === 'problems' && <>
      <h3>1.9 · Κέντρο προβλημάτων · {probs.length}</h3>
      <div className="ci-chips"><button aria-pressed={!areaFilter} onClick={() => AF('')}>Όλα</button>{[...new Set(probs.map((p) => p.area))].map((a) => <button key={a} aria-pressed={areaFilter === a} onClick={() => AF(a)}>{a} · {probs.filter((p) => p.area === a).length}</button>)}</div>
      {!probs.length && <p className="ci-ok"><CheckCircle2 size={15} /> Δεν βρέθηκαν προβλήματα στους ελέγχους που έτρεξαν. Ό,τι δεν έτρεξε μένει ανεπιβεβαίωτο.</p>}
      <div className="ci-scroll"><table className="ci-table"><thead><tr><th /><th>Ενότητα</th><th>Πρόβλημα</th><th>Ιστορικό</th><th>Ενέργεια</th></tr></thead>
        <tbody>{probs.filter((p) => !areaFilter || p.area === areaFilter).slice(0, 500).map((p, i) => { const h = hist[p.area + '|' + p.text]; return <tr key={i}>
          <td>{LEVEL[p.level]}</td><td>{p.area}</td><td><b>{p.text}</b><br /><small>{p.detail}</small></td>
          <td><small>{h ? `Πρώτη φορά ${new Date(h.first).toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short' })} · ${h.n}×` : '—'}</small></td>
          <td>
            {p.action === 'slot' && <button onClick={() => openSlot(p.file)}>Άνοιγμα θέσης</button>}
            {p.action === 'compare' && <button onClick={() => { T({ type: 'photo', id: p.ref }); }}>Σύγκριση</button>}
            {p.action === 'sim' && <button onClick={() => openSim(p.ref)}>Simulator</button>}
            {p.action === 'replay' && p.ref?.kind && <button onClick={() => openSim(null, p.ref)}>Αναπαραγωγή στον Simulator</button>}
            {(p.action === 'recheck' || p.area === 'Παιχνίδια' || p.area === 'Βαθμολογία & χρόνοι') && <button onClick={() => (p.area === 'Οθόνες' ? runScreens() : runGames(p.ref?.kind ? [p.ref.kind] : kinds, 10, players))}>Επανέλεγχος</button>}
          </td></tr>; })}</tbody></table></div>
      {target?.type === 'photo' && <Tree dep={dep} />}
    </>}

    {section === 'reports' && <>
      <h3>1.10 · Τελική αναφορά</h3>
      <div className="ci-tools">
        <button onClick={() => makeReport('quick')} disabled={!!running}>Γρήγορος έλεγχος</button>
        <button onClick={() => makeReport('full')} disabled={!!running}>Πλήρης έλεγχος</button>
        <select aria-label="Παιχνίδι" value={only} onChange={(e) => O(e.target.value)}>{Object.entries(GAME_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button onClick={() => makeReport('game')} disabled={!!running}>Έλεγχος παιχνιδιού</button>
        <button onClick={() => makeReport('night')} disabled={!!running}>Έλεγχος ολόκληρης βραδιάς</button>
      </div>
      <p className="ci-muted">Γρήγορος: συνδέσεις, αρχεία, βασική λειτουργία · Πλήρης: όλο το περιεχόμενο και 1 παρτίδα από κάθε παιχνίδι · Παιχνιδιού: 10 παρτίδες με διαφορετικές εκβάσεις · Βραδιάς: Site, φόρμες, οθόνες και 3 πλήρεις βραδιές.</p>
      {report && <>
        <div className="ci-tools"><b>{report.title} · {report.at}</b>
          <button onClick={exportPdf}><FileDown size={14} /> PDF</button>
          <button onClick={() => download(`DOT-${level}-${Date.now()}.xls`, excelXml(report.rows), 'application/vnd.ms-excel')}><FileSpreadsheet size={14} /> Excel</button></div>
        <div className="ci-sum">
          <span className="ci-ok"><CheckCircle2 size={14} /> Επιτυχίες · {report.rows.filter((r) => r[2] === 'Επιτυχία' || /λειτουργούν · 0 προβλ/.test(r[2])).length}</span>
          <span className="ci-warn"><AlertTriangle size={14} /> Αποτυχίες · {report.rows.filter((r) => r[2] === 'Αποτυχία' || /Δεν φορτώνουν|Κενές|διπλότυπα/.test(r[2])).length}</span>
          <span className="ci-muted">Ανεπιβεβαίωτα · {report.rows.filter((r) => r[2] === 'Ανεπιβεβαίωτο' || r[2] === 'Δεν ελέγχθηκε').length}</span>
        </div>
        <div className="ci-scroll"><table className="ci-table"><thead><tr>{report.rows[0].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{report.rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
      </>}
    </>}
  </section>;
}
