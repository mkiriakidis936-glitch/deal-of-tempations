import {Console365} from '@/experience365/Live';
// 19.0.0 · DIRECTOR'S DESK — η κονσόλα παραγωγής της διοργανώτριας (Απόψε → Director's Desk).
// Ενώνει τα υπάρχοντα εργαλεία: TV 1–3, θεατές, παίκτριες, κάρτες, φωτογραφίες, ήχους, ειδοποιήσεις,
// βαθμολογία, χρονόμετρα, ουρά ενεργειών, επαναφορά και τεχνική κατάσταση. Οι διάρκειες, οι κάρτες και οι
// μηχανισμοί μένουν ως έχουν· ό,τι προετοιμάζεται στην ΠΡΟΕΠΙΣΚΟΠΗΣΗ δεν αλλάζει την παρτίδα μέχρι τη «ΜΕΤΑΔΟΣΗ».
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { request, appApi } from '@/api/apiClient';
import { useGameSession } from '@/hooks/useGameSession';
import ScaledFrame from '@/components/shared/ScaledFrame';
import { sessionNow } from '@/lib/sessionClock';
import * as E from '@/lib/campaignEngine';
import { hostLive } from '@/lib/hostRemote';
import { scoreOf } from '@/lib/nightDirector';
import { fetchOverrides, listMedia } from '@/lib/media';
import { fetchModesRecord } from '@/lib/modesContentStore';
import { buildMediaManifest } from '@/lib/mediaManifest';
import { listSnapshots, restoreSnapshot } from '@/lib/sessionSnapshots';
import { SOUNDS } from '@/data/soundLibrary';
import { entries as libraryEntries } from '@/library/bridge';
import { fold, continents } from '@/library/catalog';
const continentName = (cg) => { try { const id = E.currentAct(cg)?.continent; return continents.find((c) => c.id === id)?.name || ''; } catch { return ''; } };
import { DeskCast } from './cast';
import { OPENING_STAGES, TRANSITIONS, cinema as cinemaCfg } from '@/cinema/config';
import { trialOf } from '@/data/modes/campaignContent';
import { Timer, arenaStage, ARENA_STAGES } from '@/cinema/Cinema';
import { Timeline as NightTimeline } from '@/night/NightPanel'; // 23.1.0
import './desk.css';

const ONLINE_MS = 45_000;
const LAYOUT_KEY = 'dot.desk.layout.19';
const PANELS = [
  ['stage', 'Προεπισκόπηση & Live'], ['tvs', 'Τηλεοράσεις'], ['players', 'Παίκτριες'], ['cards', 'Κέντρο καρτών'],
  ['photos', 'Κέντρο φωτογραφιών'], ['audio', 'Κέντρο ήχου'], ['notify', 'Ειδοποιήσεις'], ['score', 'Βαθμολογία'],
  ['timers', 'Χρονόμετρα'], ['queue', 'Ουρά ενεργειών'], ['recovery', 'Recovery Center'], ['tech', 'Τεχνική κατάσταση'],
  ['cinema', 'Cinematic (20.1)'], ['arena', 'Challenge Control (20.4)'], ['night', 'Σενάριο βραδιάς (23.1)'],
];
const MODES = [
  ['manual', 'Χειροκίνητος', 'Η διοργανώτρια επιλέγει κάθε επόμενο βήμα'],
  ['semi', 'Ημιαυτόματος', 'Η εφαρμογή προτείνει και η διοργανώτρια εγκρίνει'],
  ['auto', 'Αυτόματος', 'Εκτελείται η ήδη προβλεπόμενη αυτόματη ροή'],
  ['tablet', 'Tablet Control', 'Ο χειρισμός πραγματοποιείται από το Tablet'],
  ['watch', 'Παρακολούθηση', 'Το MacBook εμφανίζει μόνο την εξέλιξη'],
];
const AUTO_KEYS = ['entry', 'act', 'rules', 'win'];
const TVS = [['tv', 'TV 1', '/tv'], ['tv2', 'TV 2', '/tv2'], ['tv3', 'TV 3', '/tv3']];
const DEFAULT_KEYS = { cast: 'b', next: 'n', pause: 'p', clear: 'x' };
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':'); };
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* χωρίς storage */ } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const rehearsalCode = () => { try { const r = JSON.parse(localStorage.getItem('dot_rehearsal_run') || 'null'); return r?.code && !r.archived ? String(r.code) : JSON.parse(localStorage.getItem('bt-test') || 'null')?.code || ''; } catch { return ''; } };

function Panel({ id, title, layout, children, extra }) {
  if (layout.hidden.includes(id)) return null;
  const size = layout.size[id] || 'm';
  return <section className={'dk-panel is-' + size + (layout.pinned.includes(id) ? ' is-pinned' : '')} style={{ order: layout.order.indexOf(id) + 1 || 50 }}>
    <header><h3>{title}</h3>{extra}</header>
    <div className="dk-body">{children}</div>
  </section>;
}

function Preview({ item }) {
  if (!item) return <div className="dk-screen is-empty">Τίποτα σε προετοιμασία</div>;
  return <div className="dk-screen">
    {item.image && <img src={item.image} alt="" />}
    <div className="dk-screen-copy">{item.kicker && <small>{item.kicker}</small>}{item.title && <b>{item.title}</b>}{item.text && <p>{item.text}</p>}{item.kind === 'test' && <b>ΔΟΚΙΜΗ ΕΙΚΟΝΑΣ</b>}{item.kind === 'sound' && <b>🔊 {item.title}</b>}{item.kind === 'score' && <b>🏆 Βαθμολογία</b>}{item.kind === 'msg' && <p>✉️ {item.text}</p>}</div>
    <span className="dk-targets">{(item.targets || []).join(' · ')}</span>
  </div>;
}

export default function DirectorsDesk({ activeSession }) {
  const [rcode, setRcode] = useState(() => rehearsalCode());
  useEffect(() => { const t = setInterval(() => setRcode(rehearsalCode()), 5000); return () => clearInterval(t); }, []);
  const code = activeSession?.sessionCode || rcode || '';
  if (!code) return <div className="dk19"><p className="dk-muted">Δεν παίζει βραδιά ούτε πρόβα. Άνοιξε το Tablet ή ξεκίνα πρόβα και το Director's Desk συνδέεται μόνο του.</p></div>;
  return <Desk key={code} code={code} />;
}

function Desk({ code }) {
  const { session, state, joinByCode, updateState } = useGameSession({ autoLoad: false });
  useEffect(() => { if (code) joinByCode(code); }, [code, joinByCode]);

  const [layout, setLayout] = useState(() => load(LAYOUT_KEY, { hidden: [], order: PANELS.map((p) => p[0]), size: {}, pinned: ['stage'], keys: DEFAULT_KEYS, perGame: {} }));
  const [config, setConfig] = useState(false);
  const [prep, setPrep] = useState(null); // ΠΡΟΕΠΙΣΚΟΠΗΣΗ (δεν αλλάζει την παρτίδα)
  const [queue, setQueue] = useState(() => { try { return JSON.parse(localStorage.getItem('dot.desk.queue.' + code) || '[]'); } catch { return []; } });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [presence, setPresence] = useState({});
  const [tvOn, setTvOn] = useState(null);
  const [tablet, setTablet] = useState(null);
  const [health, setHealth] = useState(null);
  const [rtt, setRtt] = useState(null);
  const [acks, setAcks] = useState({});
  const [imgFail, setImgFail] = useState(0);
  const [actFail, setActFail] = useState(0);
  const [frames, setFrames] = useState({});
  const [focus, setFocus] = useState('');
  const [peek, setPeek] = useState('');
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { save('dot.desk.queue.' + code, queue); }, [queue, code]);
  useEffect(() => save(LAYOUT_KEY, layout), [layout]);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(''), 3000); return () => clearTimeout(t); }, [note]);

  // 3.15 · Τεχνική κατάσταση (κάθε 10″)
  useEffect(() => {
    if (!code) return undefined;
    let alive = true;
    const id = encodeURIComponent(code);
    const read = async () => {
      const t0 = performance.now();
      const [h, p, tv, tb, ack] = await Promise.all([
        request('GET', '/api/admin/health').catch(() => ({ down: true })),
        request('GET', '/api/entities/player-presence/' + id).catch(() => null),
        request('GET', '/api/entities/tv-presence/' + id).catch(() => null),
        request('GET', '/api/entities/tablet-beat/' + id).catch(() => null),
        request('GET', '/api/entities/desk-ack/' + id).catch(() => null),
      ]);
      if (!alive) return;
      setRtt(Math.round(performance.now() - t0));
      setHealth(h);
      if (p) setPresence(Object.fromEntries((p.players || []).map((x) => [x.playerId, Number(x.lastSeenAt)])));
      setTvOn(tv ? !!tv.online : null);
      setTablet(tb ? !!tb.on : null);
      if (ack) setAcks(ack.acks || {});
    };
    read();
    const t = setInterval(read, 10_000);
    return () => { alive = false; clearInterval(t); };
  }, [code]);

  // Κατάλογος καρτών & φωτογραφιών (ίδια βιβλιοθήκη με το THE GAME LIBRARY)
  const [lib, setLib] = useState({ rows: [], photos: [], sounds: [] });
  useEffect(() => {
    let alive = true;
    Promise.all([fetchOverrides(), fetchModesRecord(), appApi.entities.AppSetting.filter({ key: 'admin_factory_v15' }, { limit: 1 }), listMedia({ force: true }).catch(() => null)]).then(([a, b, c, files]) => {
      if (!alive) return;
      const rows = libraryEntries(a?.value || {}, b?.value || {}, c.items?.[0]?.value || [], files);
      const manifest = buildMediaManifest(a?.value || {}, files || []);
      setLib({
        rows,
        photos: (files || []).filter((f) => String(f.kind || '').startsWith('image')),
        sounds: manifest.filter((e) => e.kind === 'audio' && e.url).map((e) => ({ id: e.id, label: e.label, url: e.url })),
      });
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const players = (state?.players || []).filter(Boolean);
  const cg = state?.mg?.cg;
  const tower = state?.tower;
  const desk = state?.desk || {};
  const control = desk.control || { mode: 'manual' };
  const readOnly = control.mode === 'watch';
  const gameLocked = readOnly || control.mode === 'tablet';
  const online = (pid) => presence[pid] && Date.now() - presence[pid] <= ONLINE_MS;
  const now = sessionNow();
  const act = cg ? (cg.act || 0) + 1 : null;

  async function run(fn, ok) {
    if (busy || readOnly) return;
    setBusy(true);
    try { await fn(); if (ok) setNote(ok); }
    catch (e) { setActFail((n) => n + 1); setNote(e?.message || 'Δεν έγινε.'); }
    finally { setBusy(false); }
  }
  const patchDesk = (patch) => updateState({ desk: { ...desk, ...patch } });
  const hostCmd = (action, arg) => run(async () => {
    if (gameLocked) throw Error(control.mode === 'tablet' ? 'Ο χειρισμός είναι στο Tablet.' : 'Παρακολούθηση: χωρίς ενέργειες.');
    if (tablet === false) throw Error('Το Tablet της βραδιάς δεν είναι ανοιχτό.');
    await request('POST', '/api/entities/host-cmd', { sessionCode: code, action, arg });
  }, 'Στάλθηκε στο Tablet');

  // 3.2 · ΜΕΤΑΔΟΣΗ
  function broadcast(item = prep) {
    if (!item) return;
    run(async () => {
      if (item.kind === 'sound') return patchDesk({ sound: { id: uid(), url: item.url, targets: item.targets, fade: !!item.fade, at: now } });
      if (item.kind === 'msg') return sendMsg(item.to, item.text, item.ask);
      if (item.kind === 'score') return patchDesk({ cast: { id: uid(), kind: 'announce', kicker: 'ΒΑΘΜΟΛΟΓΙΑ', title: rank.map((r, i) => (i + 1) + '. ' + r.name + ' · ' + r.score).slice(0, 5).join('\n'), targets: item.targets, secs: 15, at: now } });
      return patchDesk({ cast: { id: uid(), kind: item.kind, kicker: item.kicker || '', title: item.title || '', text: item.text || '', image: item.image || '', pos: item.pos || '', targets: item.targets || ['tv'], secs: item.secs ?? 20, at: now } });
    }, '🔴 ΜΕΤΑΔΟΣΗ');
  }
  const clearCast = () => run(() => patchDesk({ cast: { id: uid(), kind: 'clear', targets: [], at: now } }), 'Διακοπή προβολής');
  const previous = useRef([]);
  useEffect(() => { if (desk.cast?.id && desk.cast.kind !== 'clear') previous.current = [desk.cast, ...previous.current.filter((c) => c.id !== desk.cast.id)].slice(0, 5); }, [desk.cast?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // 3.9 · Ειδοποιήσεις
  function sendMsg(to, text, ask) {
    const msg = { id: uid(), to, text: String(text || '').slice(0, 300), at: now, ...(ask?.length ? { ask } : {}) };
    return patchDesk({ msgs: [...(desk.msgs || []), msg].slice(-25) });
  }
  function msgStatus(m) {
    const a = acks[m.id] || {};
    const list = Object.values(a);
    const expected = m.to === 'all' ? players.length : m.to.startsWith('team:') ? m.to.slice(5).split(',').length : m.to === 'tvall' ? 3 : m.to === 'devices' ? players.length + 4 : 1;
    if (list.some((x) => x.answered)) return ['✅', 'Απαντήθηκε', list.filter((x) => x.answered).length, expected];
    if (list.some((x) => x.shown)) return ['🟢', 'Εμφανίστηκε', list.filter((x) => x.shown).length, expected];
    if (list.some((x) => x.rx)) return ['🟡', 'Παραλήφθηκε', list.length, expected];
    if (now - m.at > 60_000) return ['🔴', 'Αποτυχία παράδοσης', 0, expected];
    return ['🔵', 'Απεστάλη', 0, expected];
  }

  // 3.10 · Βαθμολογία: πίνακας μεταβολών (από τη στιγμή που άνοιξε η κονσόλα) + ημερολόγιο του παιχνιδιού
  const rank = useMemo(() => {
    if (cg) return E.ranking(cg, players).map((r) => ({ id: r.id, name: r.name, score: r.score }));
    if (tower) return players.map((p) => ({ id: p.id, name: p.name, score: tower.chips?.[p.id] ?? 0 })).sort((a, b) => b.score - a.score);
    return players.map((p) => ({ id: p.id, name: p.name, score: state ? scoreOf(state, p) : 0 })).sort((a, b) => b.score - a.score);
  }, [cg, tower, players, state]);
  const [ledger, setLedger] = useState([]);
  const lastScores = useRef(null);
  useEffect(() => {
    const cur = Object.fromEntries(rank.map((r) => [r.id, r.score]));
    const prev = lastScores.current;
    if (prev) {
      const cause = cg?.log?.[0]?.text || tower?.log?.[0]?.text || '—';
      const rows = rank.filter((r) => prev[r.id] != null && prev[r.id] !== r.score).map((r) => ({ at: Date.now(), pid: r.id, name: r.name, cause, delta: r.score - prev[r.id], total: r.score, before: prev[r.id] }));
      if (rows.length) setLedger((old) => [...rows, ...old].slice(0, 300));
    }
    lastScores.current = cur;
  }, [rank.map((r) => r.id + ':' + r.score).join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const dupes = new Set(ledger.filter((r, i) => ledger.some((o, j) => j !== i && o.pid === r.pid && o.delta === r.delta && o.cause === r.cause && Math.abs(o.at - r.at) < 3000)).map((r) => r.at + r.pid));
  const [ledgerFilter, setLedgerFilter] = useState('');

  // 3.11 · Χρονόμετρα
  const timers = [
    ['ΣΥΝΟΛΙΚΟΣ ΧΡΟΝΟΣ', state?.gameStartedAt ? now - state.gameStartedAt - (state.gamePausedMs || 0) : null, 'TV 2 · Tablet'],
    ['ΤΡΕΧΟΥΣΑ ΠΡΑΞΗ', cg?.actStartedAt ? now - cg.actStartedAt : null, 'TV 1 · TV 2'],
    ['ΤΡΕΧΟΥΣΑ ΔΟΚΙΜΑΣΙΑ', cg?.trial && !cg.trial.done && cg.trial.until ? cg.trial.until - now : tower?.until ? tower.until - now : null, 'TV 1 · κινητό παίκτριας'],
    ['ΠΡΟΘΕΣΜΙΑ ΑΠΑΝΤΗΣΗΣ', cg?.golden && !cg.golden.done && cg.golden.until ? cg.golden.until - now : cg?.dond?.offerAt && cg.dond.status === 'offer' ? cg.dond.offerAt + 30000 - now : null, 'TV 1 · όλα τα κινητά'],
  ];

  // 3.12 · Ουρά
  const addQueue = (item) => { setQueue((q) => [...q, { ...item, qid: uid() }]); setNote('Στην ουρά'); };
  const [drag, setDrag] = useState(null);
  function available(item) {
    if (item.kind === 'card' && item.ref) return lib.rows.some((r) => r.key === item.ref);
    if (item.kind === 'photo') return !imgBroken.has(item.image);
    return true;
  }
  const [imgBroken, setImgBroken] = useState(new Set());
  function nextFromQueue() { const [first, ...rest] = queue; if (!first) return; setPrep(first); setQueue(rest); }

  // 3.13 · Recovery
  const [snaps, setSnaps] = useState(null);
  const [pickSnap, setPickSnap] = useState(null);
  const loadSnaps = () => run(async () => setSnaps(await listSnapshots(code)));
  function diff(snap) {
    const s = snap.state || {}, out = [];
    const cgS = s.mg?.cg;
    if ((cgS?.act ?? null) !== (cg?.act ?? null)) out.push(`Πράξη ${cgS ? (cgS.act || 0) + 1 : '—'} (τώρα ${act ?? '—'})`);
    if ((s.players || []).length !== players.length) out.push(`Παίκτριες ${(s.players || []).length} (τώρα ${players.length})`);
    if (cgS) for (const p of players) { const a = E.liveScore(cgS, p.id), b = cg ? E.liveScore(cg, p.id) : 0; if (a !== b) out.push(`${p.name}: ${a} (τώρα ${b})`); }
    if (!!s.tower !== !!tower) out.push(s.tower ? 'Black Tower ενεργό' : 'Χωρίς Black Tower');
    if (cgS?.trial?.id !== cg?.trial?.id) out.push('Άλλη τρέχουσα δοκιμασία');
    return out.length ? out : ['Καμία διαφορά στα βασικά στοιχεία'];
  }

  // Συντομεύσεις
  useEffect(() => {
    const k = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      const key = e.key.toLowerCase(), map = layout.keys || DEFAULT_KEYS;
      if (key === map.cast) broadcast();
      else if (key === map.next) nextFromQueue();
      else if (key === map.pause) togglePause();
      else if (key === map.clear) clearCast();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  function togglePause() {
    const paused = state?.suiteStop;
    if (paused && !window.confirm(`Επιβεβαιώνεις ότι είναι ασφαλές να συνεχιστεί η παρτίδα ${code};`)) return;
    run(() => request('POST', '/api/entities/suite/stop', { code, resume: !!paused, at: paused?.at }), paused ? '▶ Συνέχεια' : '⏸ Κεντρική παύση');
  }
  function setMode(mode) {
    if (mode === control.mode) return;
    if (['auto', 'manual'].includes(mode) && !window.confirm(mode === 'auto' ? 'Ενεργοποίηση όλων των αυτόματων βημάτων του Αυτόματου σκηνοθέτη;' : 'Απενεργοποίηση των αυτόματων βημάτων; Κάθε βήμα θα το επιλέγεις εσύ.')) return;
    run(() => updateState({
      desk: { ...desk, control: { mode, by: mode === 'tablet' ? 'tablet' : mode === 'watch' ? 'none' : 'desk', at: now } },
      ...(mode === 'auto' ? { autoDir: Object.fromEntries(AUTO_KEYS.map((k) => [k, true])) } : mode === 'manual' ? { autoDir: Object.fromEntries(AUTO_KEYS.map((k) => [k, false])) } : {}),
    }), 'Τρόπος χειρισμού · ' + MODES.find((m) => m[0] === mode)[1]);
  }
  // Ημιαυτόματος: πρόταση από την εφαρμογή
  const live = cg ? hostLive(cg, now) : null;
  const suggestion = control.mode === 'semi' ? (queue[0] ? { label: 'Επόμενο από την ουρά · ' + (queue[0].title || queue[0].text || queue[0].kind), go: nextFromQueue }
    : live ? { label: 'Εκκρεμεί αποτέλεσμα · ' + live.title, go: () => setFocus(live.pid) } : null) : null;

  const cards = useMemo(() => lib.rows.filter((r) => ['trial', 'card', 'deck', 'wheel', 'tower', 'bachdeck', 'btrial', 'dilemma', 'team', 'factory'].includes(r.kind)), [lib.rows]);
  const [cq, setCq] = useState(''), [ccat, setCcat] = useState(''), [ccont, setCcont] = useState(''), [crole, setCrole] = useState('');
  const cardList = cards.filter((r) => (!cq || r.search.includes(fold(cq))) && (!ccat || r.category === ccat) && (!ccont || r.conts.includes(ccont)) && (!crole || r.roles.some((x) => (x.label || x) === crole))).slice(0, 80);
  const usedTonight = new Set([...(cg?.log || []).map((l) => l.text), ...(tower?.used || [])]);
  const [pq, setPq] = useState('');
  const [openStages, setOpenStages] = useState(() => cinemaCfg().opening || OPENING_STAGES.map((x) => x[0]));
  const [introPid, setIntroPid] = useState(''), [trKind, setTrKind] = useState('curtain'), [trLabel, setTrLabel] = useState('');
  const photoList = lib.photos.filter((f) => !pq || fold(f.name).includes(fold(pq))).slice(0, 60);
  const [msgTo, setMsgTo] = useState('all'), [msgText, setMsgText] = useState(''), [msgAsk, setMsgAsk] = useState('');
  const [team, setTeam] = useState([]);
  const [targets, setTargets] = useState(['tv']);
  const toggleTarget = (t) => setTargets((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));
  const prepare = (item) => setPrep({ targets, ...item });
  const errs = (health?.errors || []).filter((e) => Date.now() - (e.at || 0) < 3600_000);
  const onCount = players.filter((p) => online(p.id)).length;
  const lastTvBeat = tvOn;

  const checks = [
    ['Server', health?.down ? 'bad' : health ? 'ok' : 'wait', health?.down ? 'δεν απαντά' : rtt != null ? rtt + ' ms' : '…'],
    ['PostgreSQL', health?.db?.ok === false ? 'bad' : health?.db ? 'ok' : 'wait', health?.db?.ok === false ? 'δεν απαντά' : health?.db?.ms != null ? health.db.ms + ' ms' : health?.db ? 'ok' : '…'],
    ['Χώρος Railway', health?.disk ? (health.disk.freePct < 10 ? 'bad' : 'ok') : 'wait', health?.disk ? `${health.disk.freeGb ?? '?'} GB ελεύθερα` : 'Σύστημα → Αποθηκευτικός χώρος'],
    ['Κινητά', !players.length ? 'wait' : onCount === players.length ? 'ok' : onCount ? 'warn' : 'bad', `${onCount}/${players.length}`],
    ['TV 1', lastTvBeat ? 'ok' : lastTvBeat === false ? 'bad' : 'wait', lastTvBeat ? 'ανοιχτή' : lastTvBeat === false ? 'κλειστή' : '…'],
    ['Tablet', tablet ? 'ok' : tablet === false ? 'bad' : 'wait', tablet ? 'ανοιχτό' : tablet === false ? 'κλειστό' : '…'],
    ['Θεατές', state?.live?.on ? 'ok' : 'warn', state?.live?.on ? 'LIVE ανοιχτό' : 'κλειστό'],
    ['Καθυστέρηση δικτύου', rtt == null ? 'wait' : rtt > 1500 ? 'bad' : rtt > 600 ? 'warn' : 'ok', rtt == null ? '…' : rtt + ' ms'],
    ['Αποτυχίες εικόνων', imgFail ? 'warn' : 'ok', String(imgFail)],
    ['Αποτυχίες ενεργειών', actFail || errs.length ? 'warn' : 'ok', `${actFail} κονσόλα · ${errs.length} server (1 ώρα)`],
  ];

  const L = layout;
  const setL = (patch) => setLayout((x) => ({ ...x, ...patch }));
  const gameKind = tower ? 'tower' : cg ? 'movie' : 'other';

  return <div className="dk19" onErrorCapture={(e) => { if (e.target?.tagName === 'IMG') { setImgFail((n) => n + 1); setImgBroken((s) => new Set([...s, e.target.getAttribute('src')])); } }}>
    {/* 3.1 · Κεντρική γραμμή */}
    <Console365 code={code} screen="desk" sessionState={state} update={updateState}/><div className="dk-top">
      <b>DEAL OF TEMPATIONS</b>
      <span>{tower ? 'BLACK TOWER · διαδρομή ' + (tower.ride || 0) : act ? 'ΠΡΑΞΗ ' + act : state?.mode || '—'}</span>
      <span className="dk-clock">{timers[0][1] != null ? clock(timers[0][1]) : '—'}</span>
      <span className={'dk-live' + (state?.suiteStop ? ' is-paused' : '')}>{state?.suiteStop ? '⏸ ΠΑΥΣΗ' : '🔴 LIVE'} · {code}</span>
      <span className="dk-who">Χειρισμός: <b>{control.by === 'tablet' ? 'Tablet' : control.by === 'none' ? 'κανένας (παρακολούθηση)' : "Director's Desk"}</b></span>
      <select aria-label="Τρόπος χειρισμού" value={control.mode} onChange={(e) => setMode(e.target.value)} disabled={busy}>{MODES.map(([k, l, h]) => <option key={k} value={k} title={h}>{l}</option>)}</select>
      <button onClick={() => setConfig(!config)}>⚙︎ Διάταξη</button>
    </div>
    {note && <div className="dk-note" role="status">{note}</div>}
    {suggestion && <div className="dk-suggest">💡 Πρόταση: {suggestion.label} <button onClick={suggestion.go} disabled={readOnly}>Έγκριση</button></div>}

    {config && <div className="dk-config">
      <p>Επίλεξε ποια εργαλεία εμφανίζονται, τη σειρά (↑↓), το μέγεθος και ποια μένουν σταθερά. Η διάταξη αποθηκεύεται σε αυτόν τον υπολογιστή.</p>
      {PANELS.map(([id, t]) => <div key={id} className="dk-cfg-row">
        <label><input type="checkbox" checked={!L.hidden.includes(id)} onChange={(e) => setL({ hidden: e.target.checked ? L.hidden.filter((x) => x !== id) : [...L.hidden, id] })} /> {t}</label>
        <button onClick={() => { const o = [...L.order]; const i = o.indexOf(id); if (i > 0) [o[i - 1], o[i]] = [o[i], o[i - 1]]; setL({ order: o }); }}>↑</button>
        <button onClick={() => { const o = [...L.order]; const i = o.indexOf(id); if (i < o.length - 1) [o[i + 1], o[i]] = [o[i], o[i + 1]]; setL({ order: o }); }}>↓</button>
        <select value={L.size[id] || 'm'} onChange={(e) => setL({ size: { ...L.size, [id]: e.target.value } })}><option value="s">Μικρό</option><option value="m">Μεσαίο</option><option value="l">Μεγάλο</option></select>
        <label><input type="checkbox" checked={L.pinned.includes(id)} onChange={(e) => setL({ pinned: e.target.checked ? [...L.pinned, id] : L.pinned.filter((x) => x !== id) })} /> Σταθερό</label>
      </div>)}
      <div className="dk-cfg-row">Συντομεύσεις: {Object.entries({ cast: 'ΜΕΤΑΔΟΣΗ', next: 'Επόμενο ουράς', pause: 'Παύση', clear: 'Διακοπή προβολής' }).map(([k, l]) => <label key={k}>{l} <input maxLength={1} value={(L.keys || DEFAULT_KEYS)[k]} onChange={(e) => setL({ keys: { ...(L.keys || DEFAULT_KEYS), [k]: e.target.value.toLowerCase() } })} /></label>)}</div>
      <div className="dk-cfg-row">Διάταξη ανά είδος παιχνιδιού ({gameKind === 'tower' ? 'Black Tower' : gameKind === 'movie' ? 'Ταινία' : 'Άλλο'}):
        <button onClick={() => { setL({ perGame: { ...L.perGame, [gameKind]: { hidden: L.hidden, order: L.order, size: L.size, pinned: L.pinned } } }); setNote('Αποθηκεύτηκε'); }}>Αποθήκευση</button>
        <button disabled={!L.perGame?.[gameKind]} onClick={() => setL(L.perGame[gameKind])}>Φόρτωση</button>
        <button onClick={() => setL({ hidden: [], order: PANELS.map((p) => p[0]), size: {}, pinned: ['stage'] })}>Προεπιλογή</button></div>
    </div>}

    <div className="dk-grid">
      {/* 3.2 · Preview & Live */}
      <Panel id="stage" title="🟡 ΠΡΟΕΠΙΣΚΟΠΗΣΗ · 🔴 LIVE" layout={L}>
        <div className="dk-stage">
          <div><h4>🟡 ΠΡΟΕΠΙΣΚΟΠΗΣΗ · επόμενο</h4><Preview item={prep} />
            <div className="dk-row">
              {TVS.map(([k, l]) => <label key={k}><input type="checkbox" checked={targets.includes(k)} onChange={() => toggleTarget(k)} /> {l}</label>)}
              {prep && <button onClick={() => setPrep({ ...prep, targets })}>Εφαρμογή οθονών</button>}
              {prep && <button onClick={() => addQueue(prep)}>+ Ουρά</button>}
              {prep && <button onClick={() => setPrep(null)}>✕</button>}
            </div>
            <div className="dk-row">
              <button onClick={() => prepare({ kind: 'announce', kicker: 'ΑΝΑΚΟΙΝΩΣΗ', title: window.prompt('Κείμενο ανακοίνωσης') || '' })}>📣 Ανακοίνωση</button>
              <button onClick={() => prepare({ kind: 'score' })}>🏆 Βαθμολογία</button>
              <button onClick={() => prepare({ kind: 'test', title: 'Δοκιμή εικόνας', secs: 8 })}>🧪 Δοκιμή εικόνας</button>
            </div>
          </div>
          <div><h4>🔴 ΣΤΟΝ ΑΕΡΑ · TV 1</h4><ScaledFrame title="LIVE TV 1" src={`/tv?code=${encodeURIComponent(code)}&preview=1`} w={1920} h={1080} frameKey={frames.tv} />
            <p className="dk-muted">{desk.cast && desk.cast.kind !== 'clear' ? 'Μετάδοση: ' + (desk.cast.title || desk.cast.kind) + ' · ' + (desk.cast.targets || []).join(', ') : 'Κανονική ροή του παιχνιδιού'}</p></div>
        </div>
        <div className="dk-transport">
          <button disabled={!previous.current[1] || readOnly} onClick={() => broadcast({ ...previous.current[1] })}>⏮ ΠΡΟΗΓΟΥΜΕΝΟ</button>
          <button className={state?.suiteStop ? 'is-on' : ''} disabled={readOnly} onClick={togglePause}>{state?.suiteStop ? '▶ ΣΥΝΕΧΕΙΑ' : '⏸ ΠΑΥΣΗ'}</button>
          <button className="dk-cast-btn" disabled={!prep || readOnly || busy} onClick={() => broadcast()}>[ ΜΕΤΑΔΟΣΗ ]</button>
          <button disabled={readOnly} onClick={clearCast}>⏹ ΔΙΑΚΟΠΗ ΠΡΟΒΟΛΗΣ</button>
          <button disabled={!queue.length || readOnly} onClick={nextFromQueue}>⏭ ΕΠΟΜΕΝΟ</button>
          <button disabled={gameLocked} onClick={() => window.confirm('Αναίρεση της τελευταίας κίνησης του παιχνιδιού;') && hostCmd('undo')}>↺ ΕΠΑΝΑΦΟΡΑ</button>
        </div>
        <p className="dk-muted">Η προετοιμασία δεν αλλάζει την παρτίδα. Η μετάδοση γίνεται μόνο με «ΜΕΤΑΔΟΣΗ» ({(L.keys || DEFAULT_KEYS).cast.toUpperCase()}).</p>
      </Panel>

      {/* 3.5 · Τηλεοράσεις & θεατές */}
      <Panel id="tvs" title="📺 TV 1 · TV 2 · TV 3 · ΘΕΑΤΕΣ" layout={L}>
        <div className="dk-tvs">{[...TVS, ['live', 'ΘΕΑΤΕΣ', state?.live?.token ? '/live/' + state.live.token : '']].map(([k, l, path]) => <div key={k} className="dk-tv">
          <div className="dk-row"><b>{l}</b>
            <span className="dk-muted">{k === 'tv' ? (tvOn ? '● συνδεδεμένη' : tvOn === false ? '○ κλειστή' : '…') : k === 'live' ? (state?.live?.on ? '● LIVE' : '○ κλειστό') : 'προεπισκόπηση'}</span></div>
          {path ? <ScaledFrame title={l} src={`${path}${path.includes('?') ? '&' : '?'}code=${encodeURIComponent(code)}${k === 'live' ? '' : '&preview=1'}`} w={k === 'live' ? 420 : 1920} h={k === 'live' ? 860 : 1080} frameKey={frames[k]} /> : <p className="dk-muted">Το LIVE λινκ δεν είναι ανοιχτό.</p>}
          {k !== 'live' && <div className="dk-row">
            <select aria-label={'Προβολή ' + l} value={(desk.view || {})[k] || ''} disabled={readOnly} onChange={(e) => run(() => patchDesk({ view: { ...(desk.view || {}), [k]: e.target.value } }), l + ' · προβολή')}><option value="">Προεπιλεγμένη προβολή</option><option value="score">Βαθμολογία</option><option value="photo">Μόνο φωτογραφίες Desk</option></select>
            <button disabled={readOnly} onClick={() => run(() => patchDesk({ mute: { ...(desk.mute || {}), [k]: !desk.mute?.[k] } }), l + (desk.mute?.[k] ? ' · ήχος' : ' · σίγαση'))}>{desk.mute?.[k] ? '🔇' : '🔊'}</button>
            <input type="range" min="0" max="1" step="0.05" aria-label={'Ένταση ' + l} value={desk.vol?.[k] ?? 1} disabled={readOnly} onChange={(e) => patchDesk({ vol: { ...(desk.vol || {}), [k]: +e.target.value } })} />
            <button disabled={readOnly} onClick={() => broadcast({ kind: 'test', targets: [k], secs: 8 })}>Δοκιμή εικόνας</button>
            <button onClick={() => setFrames((f) => ({ ...f, [k]: (f[k] || 0) + 1 }))}>Επανασύνδεση</button>
            <a href={`${path}?code=${encodeURIComponent(code)}`} target="_blank" rel="noreferrer">Πλήρης οθόνη ↗</a>
          </div>}
        </div>)}</div>
        <p className="dk-muted">Οι σημερινές λειτουργίες κάθε TV μένουν οι προεπιλεγμένες. Η «Προβολή» αφορά μόνο ό,τι στέλνει το Desk.</p>
      </Panel>

      {/* 3.4 · Παίκτριες */}
      <Panel id="players" title="👥 ΠΑΙΚΤΡΙΕΣ" layout={L}>
        <div className="dk-players">{rank.map((r, i) => {
          const p = players.find((x) => x.id === r.id) || {};
          const role = tower?.roles?.[tower.floor]?.[r.id] || (p.presenter ? 'Παρουσιάστρια' : '');
          const waiting = (cg?.golden && !cg.golden.done && cg.golden.answers?.[r.id] == null) || (tower?.phase === 'card' && tower.votes?.[r.id] == null) || (live?.pid === r.id);
          return <div key={r.id} className={'dk-player' + (focus === r.id ? ' is-open' : '')}>
            <div className="dk-row"><b>{r.name}</b><span>{online(r.id) ? '🟢' : '⚪'}</span></div>
            <small>Βαθμολογία {r.score} · {i + 1}η{cg && continentName(cg) ? ' · ' + continentName(cg) : ''}{role ? ' · ' + role : ''}</small>
            <small>Κινητό {online(r.id) ? 'συνδεδεμένο' : presence[r.id] ? 'εκτός · ' + Math.round((Date.now() - presence[r.id]) / 60000) + '′' : 'δεν μπήκε'} · Απάντηση {waiting ? 'αναμονή' : '—'}</small>
            <div className="dk-row">
              <button onClick={() => setPeek(peek === r.id ? '' : r.id)}>Προβολή</button>
              <button onClick={() => { setMsgTo('p:' + r.id); setL({ hidden: L.hidden.filter((x) => x !== 'notify') }); }}>Μήνυμα</button>
              <button onClick={() => { setLedgerFilter(r.id); setFocus(focus === r.id ? '' : r.id); }}>Ιστορ.</button>
              <button disabled={gameLocked} onClick={() => hostCmd('points', { pid: r.id, delta: 1 })}>+1</button>
              <button disabled={gameLocked} onClick={() => hostCmd('points', { pid: r.id, delta: -1 })}>−1</button>
            </div>
            {focus === r.id && <div className="dk-detail">
              <p>Ενεργές κάρτες: {live?.pid === r.id ? live.title : tower?.phase === 'card' && tower.player === r.id ? (tower.cards || []).join(', ') : '—'}</p>
              {cg && <p>Λεία {E.statsOf(cg, r.id).loot} · Tokens {E.statsOf(cg, r.id).tokens} · Ζώνες {E.statsOf(cg, r.id).zones}</p>}
              <p>Συμμετοχές στο ημερολόγιο: {(cg?.log || []).filter((l) => (l.text || '').includes(r.name)).length}</p>
              <p>Τελευταία ενημέρωση: {presence[r.id] ? new Date(presence[r.id]).toLocaleTimeString('el-GR') : '—'}</p>
              <div className="dk-mini">{ledger.filter((l) => l.pid === r.id).slice(0, 6).map((l) => <span key={l.at + l.cause}>{new Date(l.at).toLocaleTimeString('el-GR')} · {l.delta > 0 ? '+' : ''}{l.delta}</span>)}</div>
            </div>}
            {peek === r.id && <ScaledFrame title={'Κινητό ' + r.name} src={`/play/preview?code=${encodeURIComponent(code)}&player=${encodeURIComponent(r.id)}`} w={390} h={844} />}
          </div>;
        })}{!players.length && <p className="dk-muted">Δεν υπάρχουν παίκτριες ακόμα.</p>}</div>
      </Panel>

      {/* 3.6 · Κέντρο καρτών */}
      <Panel id="cards" title="🃏 ΚΕΝΤΡΟ ΚΑΡΤΩΝ" layout={L}>
        <div className="dk-row">
          <input placeholder="Αναζήτηση κάρτας" value={cq} onChange={(e) => setCq(e.target.value)} />
          <select value={ccont} onChange={(e) => setCcont(e.target.value)}><option value="">Όλες οι ήπειροι</option>{continents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select value={ccat} onChange={(e) => setCcat(e.target.value)}><option value="">Όλα τα παιχνίδια</option>{[...new Set(cards.map((r) => r.category))].map((c) => <option key={c}>{c}</option>)}</select>
          <select value={crole} onChange={(e) => setCrole(e.target.value)}><option value="">Όλοι οι ρόλοι</option>{[...new Set(cards.flatMap((r) => r.roles.map((x) => x.label || x)).filter((x) => typeof x === 'string'))].map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div className="dk-list">{cardList.map((r) => {
          const photo = r.photos.find((p) => !p.missing)?.url;
          const text = r.d?.text || r.d?.desc || r.d?.description || r.detail || '';
          const shown = usedTonight.has(r.d?.id) || [...usedTonight].some((t) => typeof t === 'string' && t.includes(r.title));
          return <details key={r.key}><summary>{photo && <img src={photo} alt="" />}<b>{r.title}</b> <small>{r.category}{shown ? ' · ✓ εμφανίστηκε απόψε' : ''}</small></summary>
            <p>{text}</p>
            {r.needs.length > 0 && <p className="dk-muted">Αντικείμενα: {r.needs.join(', ')}</p>}
            {r.acts.length > 0 && <p className="dk-muted">Πράξεις: {r.acts.slice(0, 6).map((a) => a.i + 1).join(', ')}{cg && !r.acts.some((a) => a.i === cg.act) ? ' · δεν ανήκει στην τρέχουσα πράξη' : ''}</p>}
            <div className="dk-row"><button onClick={() => prepare({ kind: 'card', ref: r.key, kicker: r.category, title: r.title, text, image: photo })}>Προετοιμασία για μετάδοση</button><button onClick={() => addQueue({ kind: 'card', ref: r.key, kicker: r.category, title: r.title, text, image: photo, targets })}>+ Ουρά</button></div>
          </details>;
        })}{!lib.rows.length && <p className="dk-muted">Φόρτωση βιβλιοθήκης…</p>}</div>
      </Panel>

      {/* 3.7 · Κέντρο φωτογραφιών */}
      <Panel id="photos" title="📸 ΚΕΝΤΡΟ ΦΩΤΟΓΡΑΦΙΩΝ" layout={L} extra={<a href="/admin?tab=photostudio">Photo Studio · Ταινία βιβλιοθήκης ↗</a>}>
        <input placeholder="Αναζήτηση φωτογραφίας στον server" value={pq} onChange={(e) => setPq(e.target.value)} />
        <div className="dk-photos">{photoList.map((f) => <figure key={f.url}>
          <div className="dk-crops"><img className="is-tv" src={f.url} alt="" loading="lazy" /><img className="is-phone" src={f.url} alt="" loading="lazy" /></div>
          <figcaption>{f.name}</figcaption>
          <div className="dk-row"><button onClick={() => prepare({ kind: 'photo', image: f.url, title: '' })}>Προετοιμασία</button><button onClick={() => addQueue({ kind: 'photo', image: f.url, targets })}>+ Ουρά</button></div>
        </figure>)}</div>
        <div className="dk-row"><button disabled={readOnly} onClick={clearCast}>Διακοπή προβολής</button><button disabled={!previous.current[1] || readOnly} onClick={() => broadcast({ ...previous.current[1] })}>Επιστροφή στην προηγούμενη σκηνή</button></div>
        <p className="dk-muted">Αριστερά το κάδρο TV (16∶9), δεξιά του κινητού (9∶16).</p>
      </Panel>

      {/* 3.8 · Κέντρο ήχου */}
      <Panel id="audio" title="🎧 ΚΕΝΤΡΟ ΗΧΟΥ" layout={L}>
        <h4>Ηχητικά εφέ της εφαρμογής</h4>
        <div className="dk-row">{Object.entries(SOUNDS).map(([k, s]) => <span key={k} className="dk-chip">{s.icon} {s.name}
          <button title="Δοκιμή τοπικά στο MacBook" onClick={() => { try { s.play(); } catch { /* */ } }}>▶ MacBook</button>
          <button disabled={readOnly} onClick={() => run(() => updateState({ audioSync: { ...(state?.audioSync || {}), effect: { id: uid(), name: k } } }), s.name + ' · TV')}>📺 TV</button></span>)}</div>
        <h4>Αρχεία ήχου (μουσική, ανακοινώσεις)</h4>
        {lib.sounds.length ? <div className="dk-list">{lib.sounds.map((s) => <div key={s.id} className="dk-row"><b>{s.label}</b>
          <audio controls preload="none" src={s.url} />
          <button onClick={() => prepare({ kind: 'sound', title: s.label, url: s.url, fade: false })}>Προετοιμασία</button>
          <button disabled={readOnly} onClick={() => broadcast({ kind: 'sound', title: s.label, url: s.url, fade: true, targets })}>Σταδιακή έναρξη</button>
        </div>)}</div> : <p className="dk-muted">Δεν υπάρχουν ανεβασμένα αρχεία ήχου.</p>}
        <div className="dk-row">
          <button disabled={readOnly} onClick={() => run(() => patchDesk({ sound: { id: uid(), stop: true, fade: true, targets: ['tv', 'tv2', 'tv3'], at: now } }), 'Σταδιακή διακοπή')}>Σταδιακή διακοπή</button>
          <button disabled={readOnly} onClick={() => run(() => patchDesk({ sound: { id: uid(), stop: true, fade: false, targets: ['tv', 'tv2', 'tv3'], at: now } }), 'Διακοπή ήχου')}>⏹ Διακοπή</button>
          <span className="dk-muted">Ενεργός ήχος: {desk.sound && !desk.sound.stop ? (lib.sounds.find((s) => s.url === desk.sound.url)?.label || 'αρχείο') + ' · ' + (desk.sound.targets || []).join(', ') : 'κανένας από το Desk'}</span>
        </div>
        <p className="dk-muted">Ένταση και σίγαση ανά έξοδο: στο πλαίσιο «Τηλεοράσεις».</p>
      </Panel>

      {/* 3.9 · Ειδοποιήσεις */}
      <Panel id="notify" title="✉️ ΚΕΝΤΡΟ ΕΙΔΟΠΟΙΗΣΕΩΝ" layout={L}>
        <div className="dk-row">
          <select aria-label="Παραλήπτες" value={msgTo} onChange={(e) => setMsgTo(e.target.value)}>
            <option value="all">Όλες οι παίκτριες</option>
            <option value={'team:' + team.join(',')}>Ομάδα ({team.length})</option>
            {players.map((p) => <option key={p.id} value={'p:' + p.id}>{p.name}</option>)}
            <option value="live">Θεατές</option><option value="tv">TV 1</option><option value="tv2">TV 2</option><option value="tv3">TV 3</option><option value="tvall">Όλες οι TV</option><option value="devices">Όλες οι προβλεπόμενες συσκευές</option>
          </select>
          {msgTo.startsWith('team:') && players.map((p) => <label key={p.id}><input type="checkbox" checked={team.includes(p.id)} onChange={(e) => { const t = e.target.checked ? [...team, p.id] : team.filter((x) => x !== p.id); setTeam(t); setMsgTo('team:' + t.join(',')); }} /> {p.name}</label>)}
        </div>
        <textarea rows={2} maxLength={300} placeholder="Μήνυμα" value={msgText} onChange={(e) => setMsgText(e.target.value)} />
        <input placeholder="Επιλογές απάντησης χωρισμένες με κόμμα (προαιρετικά)" value={msgAsk} onChange={(e) => setMsgAsk(e.target.value)} />
        <div className="dk-row">
          <button onClick={() => prepare({ kind: 'msg', to: msgTo, text: msgText, ask: msgAsk.split(',').map((x) => x.trim()).filter(Boolean) })} disabled={!msgText.trim()}>⚪ Προετοιμασία</button>
          <button disabled={!msgText.trim() || readOnly || (msgTo.startsWith('team:') && !team.length)} onClick={() => run(() => sendMsg(msgTo, msgText, msgAsk.split(',').map((x) => x.trim()).filter(Boolean)).then(() => setMsgText('')), 'Απεστάλη')}>Αποστολή</button>
        </div>
        <table className="dk-table"><thead><tr><th>Κατάσταση</th><th>Προς</th><th>Μήνυμα</th><th>Συσκευές</th></tr></thead><tbody>
          {[...(desk.msgs || [])].reverse().slice(0, 12).map((m) => { const [e, l, n, all] = msgStatus(m); const ans = Object.values(acks[m.id] || {}).map((x) => x.answer).filter(Boolean); return <tr key={m.id}><td>{e} {l}</td><td>{m.to.startsWith('p:') ? players.find((p) => 'p:' + p.id === m.to)?.name : m.to.startsWith('team:') ? 'Ομάδα' : ({ all: 'Όλες', live: 'Θεατές', tvall: 'Όλες οι TV', devices: 'Όλες οι συσκευές' })[m.to] || m.to.toUpperCase()}</td><td>{m.text}{ans.length ? ' · ' + ans.join(', ') : ''}</td><td>{n}/{all}</td></tr>; })}
        </tbody></table>
        <p className="dk-muted">⚪ Προετοιμασία · 🔵 Απεστάλη (στον server) · 🟡 Παραλήφθηκε · 🟢 Εμφανίστηκε · ✅ Απαντήθηκε · 🔴 Αποτυχία. Η «Εμφάνιση» επιβεβαιώνεται από την εφαρμογή της συσκευής, όχι ότι το διάβασε η παίκτρια.</p>
      </Panel>

      {/* 3.10 · Βαθμολογία */}
      <Panel id="score" title="🏆 ΧΕΙΡΙΣΜΟΣ ΒΑΘΜΟΛΟΓΙΑΣ" layout={L} extra={ledgerFilter && <button onClick={() => setLedgerFilter('')}>Όλες</button>}>
        <table className="dk-table"><thead><tr><th>Ώρα</th><th>Παίκτρια</th><th>Αιτία</th><th>Μεταβολή</th><th>Σύνολο</th></tr></thead><tbody>
          {ledger.filter((l) => !ledgerFilter || l.pid === ledgerFilter).slice(0, 60).map((l) => <tr key={l.at + l.pid} className={dupes.has(l.at + l.pid) ? 'is-dupe' : ''}><td>{new Date(l.at).toLocaleTimeString('el-GR')}</td><td>{l.name}</td><td>{l.cause}</td><td>{l.delta > 0 ? '+' : ''}{l.delta}{dupes.has(l.at + l.pid) ? ' ⚠ πιθανή διπλή' : ''}</td><td title={'Πριν ' + l.before}>{l.total}</td></tr>)}
          {!ledger.length && <tr><td colSpan={5} className="dk-muted">Οι μεταβολές καταγράφονται από τη στιγμή που άνοιξε η κονσόλα.</td></tr>}
        </tbody></table>
        <div className="dk-row">
          <button disabled={gameLocked || !(cg?.undo || []).length} onClick={() => window.confirm('Αναίρεση της τελευταίας ενέργειας του παιχνιδιού;') && hostCmd('undo')}>↺ Αναίρεση λανθασμένης ενέργειας</button>
          <a href="/admin?tab=control">VAR / Control Room ↗</a>
        </div>
        <details><summary>Ημερολόγιο παιχνιδιού</summary>{(cg?.log || tower?.log || []).slice(0, 40).map((l, i) => <p key={i}><small>{new Date(l.t || l.at || 0).toLocaleTimeString('el-GR')}</small> {l.text}</p>)}</details>
      </Panel>

      {/* 3.11 · Χρονόμετρα */}
      <Panel id="timers" title="⏱ ΚΕΝΤΡΙΚΑ ΧΡΟΝΟΜΕΤΡΑ" layout={L}>
        <table className="dk-table"><tbody>{timers.map(([l, ms, where]) => <tr key={l}><td>{l}</td><td className="dk-clock">{ms == null ? '—' : clock(ms)}</td><td className="dk-muted">{ms == null ? 'ανενεργό' : where}</td></tr>)}</tbody></table>
        <p className="dk-muted">Οι διάρκειες του παιχνιδιού μένουν ως έχουν.</p>
      </Panel>

      {/* 23.1.0 · Σενάριο βραδιάς με χρόνους */}
      <Panel id="night" title="🕒 ΣΕΝΑΡΙΟ ΒΡΑΔΙΑΣ" layout={L}>{cg ? <NightTimeline cg={cg} /> : <p className="dk-muted">Δεν τρέχει βραδιά DEAL.</p>}</Panel>

      {/* 3.12 · Ουρά */}
      <Panel id="queue" title="📋 ΟΥΡΑ ΕΠΟΜΕΝΩΝ ΕΝΕΡΓΕΙΩΝ" layout={L}>
        <p>🔴 ΤΩΡΑ · {live?.title || (tower?.phase === 'card' ? 'Κάρτα Black Tower' : desk.cast && desk.cast.kind !== 'clear' ? desk.cast.title || desk.cast.kind : 'Κανονική ροή')}</p>
        <p>🟡 ΕΠΟΜΕΝΟ · {prep ? prep.title || prep.text || prep.kind : queue[0] ? queue[0].title || queue[0].kind : '—'}</p>
        <ol className="dk-queue">{queue.map((q, i) => <li key={q.qid} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag == null) return; const n = [...queue]; const [x] = n.splice(drag, 1); n.splice(i, 0, x); setQueue(n); setDrag(null); }}>
          <span>⚪ {q.title || q.text || q.kind}{!available(q) ? ' · ⚠ μη διαθέσιμο' : ''}</span>
          <button onClick={() => setPrep(q)}>Προεπισκόπηση</button>
          <button disabled={readOnly || !available(q)} onClick={() => { broadcast(q); setQueue(queue.filter((x) => x.qid !== q.qid)); }}>Εκτέλεση</button>
          <button onClick={() => setQueue(queue.filter((x) => x.qid !== q.qid))}>✕</button>
        </li>)}</ol>
        {!queue.length && <p className="dk-muted">Η ουρά είναι άδεια. Πρόσθεσε κάρτες, φωτογραφίες, ήχους ή ανακοινώσεις με «+ Ουρά».</p>}
      </Panel>

      {/* 3.13 · Recovery */}
      <Panel id="recovery" title="🛟 RECOVERY CENTER" layout={L}>
        <div className="dk-row"><button onClick={loadSnaps}>Διαθέσιμα στιγμιότυπα</button><button disabled={gameLocked || !(cg?.undo || []).length} onClick={() => window.confirm('Επιστροφή στην προηγούμενη κατάσταση (αναίρεση τελευταίας κίνησης);') && hostCmd('undo')}>Προηγούμενη κατάσταση</button></div>
        <p className="dk-muted">Τελευταία κάρτα: {cg?.card?.id || tower?.cards?.[0] || '—'} · Τελευταία δοκιμασία: {cg?.trial?.id || '—'} · Αρχή πράξης: {cg?.actStartedAt ? new Date(cg.actStartedAt).toLocaleTimeString('el-GR') : '—'}{state?.gameStartedAt ? ' · Αρχή παιχνιδιού: ' + new Date(state.gameStartedAt).toLocaleTimeString('el-GR') : ''}</p>
        {snaps && (snaps.length ? <div className="dk-list">{snaps.map((sn) => <div key={sn.id} className="dk-row"><span>{new Date(sn.created_date).toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short' })} · {sn.label}</span><button onClick={() => setPickSnap(pickSnap?.id === sn.id ? null : sn)}>Τι θα αλλάξει</button></div>)}</div> : <p className="dk-muted">Δεν υπάρχουν στιγμιότυπα για αυτή την παρτίδα.</p>)}
        {pickSnap && <div className="dk-detail"><b>Επαναφορά στο «{pickSnap.label}»</b><ul>{diff(pickSnap).map((d) => <li key={d}>{d}</li>)}</ul>
          <p className="dk-muted">Πριν την επαναφορά κρατιέται στιγμιότυπο της τωρινής κατάστασης. Μηνύματα που έχουν ήδη παραδοθεί σε συσκευές δεν αναιρούνται.</p>
          <button disabled={gameLocked || !session} onClick={() => window.confirm('Επαναφορά της παρτίδας στο επιλεγμένο στιγμιότυπο;') && run(async () => { await restoreSnapshot(session, pickSnap); setPickSnap(null); }, 'Έγινε επαναφορά')}>Επαναφορά</button></div>}
      </Panel>

      {/* 20.1 · Cinematic */}
      <Panel id="cinema" title="🎬 CINEMATIC" layout={L} extra={<a href="/admin?tab=cinema">Ρυθμίσεις ↗</a>}>
        <h4>Grand Opening</h4>
        <div className="dk-row">{OPENING_STAGES.map(([k, l]) => <label key={k}><input type="checkbox" checked={openStages.includes(k)} onChange={(e) => setOpenStages(e.target.checked ? OPENING_STAGES.map((x) => x[0]).filter((x) => x === k || openStages.includes(x)) : openStages.filter((x) => x !== k))} /> {l}</label>)}</div>
        <div className="dk-row"><button disabled={readOnly || !openStages.length} onClick={() => run(() => updateState({ cinema: { ...(state?.cinema || {}), opening: { at: now, stages: openStages } } }), '🎬 Grand Opening στην TV')}>▶ Έναρξη Grand Opening</button>
          <button disabled={readOnly} onClick={() => run(() => updateState({ cinema: { ...(state?.cinema || {}), opening: null } }), 'Διακοπή')}>⏹</button></div>
        <h4>Παρουσίαση παίκτριας</h4>
        <div className="dk-row"><select value={introPid} onChange={(e) => setIntroPid(e.target.value)}><option value="">Παίκτρια…</option>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button disabled={readOnly || !introPid} onClick={() => run(() => updateState({ cinema: { ...(state?.cinema || {}), intro: { pid: introPid, at: now } } }), 'Παρουσίαση στην TV')}>▶ Στην TV</button></div>
        <h4>Τηλεοπτική βαθμολογία</h4>
        <div className="dk-row"><button disabled={readOnly || !cg} onClick={() => run(() => updateState({ cinema: { ...(state?.cinema || {}), score: { at: now, secs: 20 } } }), 'Βαθμολογία στην TV')}>🏆 Βαθμολογία</button>
          <button disabled={readOnly || !cg} onClick={() => run(() => updateState({ cinema: { ...(state?.cinema || {}), score: { at: now, secs: 30, final: true } } }), 'Ανακοίνωση νικήτριας')}>👑 Ανακοίνωση νικήτριας</button></div>
        <h4>Μετάβαση</h4>
        <div className="dk-row"><select value={trKind} onChange={(e) => setTrKind(e.target.value)}>{Object.entries(TRANSITIONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <input placeholder="Τίτλος (προαιρετικά)" value={trLabel} onChange={(e) => setTrLabel(e.target.value)} />
          <button disabled={readOnly} onClick={() => run(() => updateState({ cinema: { ...(state?.cinema || {}), transition: { kind: trKind, label: trLabel, at: now } } }), 'Μετάβαση στην TV')}>▶ Στην TV</button></div>
        <p className="dk-muted">{cinemaCfg().enabled === false ? 'Το Cinematic είναι απενεργοποιημένο από τις ρυθμίσεις.' : 'Οι αυτόματες μεταβάσεις (αλλαγή πράξης, κάρτα, αποτέλεσμα) τρέχουν μόνες τους.'}</p>
      </Panel>

      {/* 20.4.3 · Challenge Control */}
      <Panel id="arena" title="⛓️ CHALLENGE CONTROL" layout={L} extra={<a href="/admin?tab=control">VAR Room ↗</a>}>
        {cg?.trial ? (() => { const t = trialOf(cg.trial.id) || {}; const st = arenaStage(cg.trial, now, t); return <>
          <p><b>{t.icon} {t.title}</b> · {players.find((p) => p.id === cg.trial.pid)?.name || '—'}</p>
          <div className="dk-row">{ARENA_STAGES.filter(([k]) => k !== 'roles' || t.roles).map(([k, l]) => <span key={k} className={'dk-chip' + (k === st ? ' is-now' : '')}>{l}</span>)}</div>
          <p className="dk-muted">{t.text}</p>
          {t.needs?.length > 0 && <p className="dk-muted">Υλικό · {t.needs.join(', ')}</p>}
          {cg.trial.until && !cg.trial.done && <Timer until={cg.trial.until} total={cg.trial.secs || t.secs} compact />}
          <div className="dk-row">
            <button disabled={gameLocked || cg.trial.done} onClick={() => hostCmd('trial', { outcome: 'win' })}>✓ Επιτυχία</button>
            <button disabled={gameLocked || cg.trial.done} onClick={() => hostCmd('trial', { outcome: 'lose' })}>✕ Αποτυχία</button>
            <button disabled={gameLocked || cg.trial.done} onClick={() => hostCmd('trial', { outcome: 'pass' })}>Πάσο</button>
            <button disabled={gameLocked} onClick={() => prepare({ kind: 'card', kicker: 'ΔΟΚΙΜΑΣΙΑ', title: t.title, text: t.text })}>Προεπισκόπηση</button>
          </div>
        </>; })() : <p className="dk-muted">Δεν τρέχει δοκιμασία. Οι δοκιμασίες επιλέγονται από τη ροή του παιχνιδιού / Tablet.</p>}
        <details><summary>Ιστορικό ενεργειών</summary>{(cg?.log || []).filter((l) => /⛓|✅|❌|Δοκιμασ/u.test(l.text || '')).slice(0, 20).map((l, i) => <p key={i}><small>{new Date(l.t || 0).toLocaleTimeString('el-GR')}</small> {l.text}</p>)}</details>
      </Panel>

      {/* 3.15 · Τεχνική κατάσταση */}
      <Panel id="tech" title="🛠 ΤΕΧΝΙΚΗ ΚΑΤΑΣΤΑΣΗ" layout={L} extra={<a href="/admin?tab=health">Σύστημα ↗</a>}>
        <div className="dk-checks">{checks.map(([l, lv, t]) => <div key={l} className={'is-' + lv}><b>{l}</b><span>{t}</span></div>)}</div>
        {errs.length > 0 && <details><summary>Σφάλματα server (1 ώρα) · {errs.length}</summary>{errs.slice(0, 12).map((e, i) => <p key={i}><small>{new Date(e.at).toLocaleTimeString('el-GR')}</small> {e.source} {e.message}</p>)}</details>}
      </Panel>
    </div>
    <DeskCast state={state} sessionCode={code} screen="desk" disabled />
  </div>;
}
