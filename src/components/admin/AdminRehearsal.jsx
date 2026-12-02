import React, { useEffect, useRef, useState } from 'react';
import { fetchOverrides, listMedia } from '@/lib/media';
import { buildMediaManifest, needsAttention } from '@/lib/mediaManifest';
import { buildRehearsalReport, missingForMode } from '@/lib/rehearsalReport';
import { appApi } from '@/api/apiClient';
import { GAME_MODES } from '@/data/gameConfig';
import { createInitialState, generateSessionCode } from '@/lib/gameLogic';
import { NEW_MODES } from '@/data/modes/modeRegistry';
import { getActiveSessionCode, setActiveSessionCode, clearActiveSessionCode } from '@/lib/activeSession';
import { initVilla } from '@/lib/villaEngine';
import * as E from '@/lib/campaignEngine';
import { makeBots } from '@/lib/rehearsalBots';
import { autoPlayStep, autoPlayStatus } from '@/lib/modeAutoPlay';

// 13.3.0 · Πρόβα: 4 παίκτριες μπαίνουν μόνες τους και η βραδιά παίζεται ΟΛΗ, από την αρχή ως το τέλος, σε κάθε mode.
// Η Ταινία τρέχει από το Tablet (μέσα στη σελίδα)· τα άλλα modes τα «παίζει» εδώ ο σκηνοθέτης (lib/modeAutoPlay.js)
// με τις ίδιες συναρτήσεις του Tablet, ώστε TV και κινητά να δείχνουν ό,τι σε αληθινή βραδιά.
// Η πρόβα που τρέχει θυμάται σε αυτή τη συσκευή, ώστε αν κλείσει/ανανεωθεί η σελίδα να σβηστεί στο επόμενο άνοιγμα.
const RUN_KEY = 'dot_rehearsal_run';
const saveRun = (r) => { try { if (r) localStorage.setItem(RUN_KEY, JSON.stringify(r)); else localStorage.removeItem(RUN_KEY); } catch { /* χωρίς storage */ } };
const loadRun = () => { try { return JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); } catch { return null; } };
const FAKE = ['Λένα', 'Ντίνα', 'Κική', 'Ζωή', 'Μαίρη', 'Νίνα', 'Έφη', 'Σίσσυ', 'Βίκυ', 'Τζένη'].map((n) => ({ name: `Δοκιμή ${n}` }));
// 14.0.0 · Πόσες παίκτριες ανά mode (όπως στις αληθινές βραδιές). Η μηχανή ελέγχθηκε με 2–10 σε όλα τα modes.
const PLAYER_RANGE = { classic: [2, 6], arrest_heist: [4, 10] };
const rangeOf = (mode) => PLAYER_RANGE[mode] || (() => { const m = NEW_MODES.find((x) => x.id === mode); return [Math.max(2, m?.min || 3), Math.min(10, m?.max || 10)]; })();
// Πόση ώρα χωρίς καμία αλλαγή θεωρείται «κόλλημα» (το μεγαλύτερο βήμα της κανονικής ταχύτητας είναι ~40″).
const STALL_MS = { fast: 45000, normal: 90000 };
const TIME_HINT = { deal_movie: ['~10–15′', '~30–40′'], classic: ['~4′', '~10′'], arrest_heist: ['~3′', '~7′'], lockdown: ['~2′', '~5′'], marathon_4h: ['~3′', '~8′'], villa_takeover: ['~6′', '~16′'] };

// 13.3.0 · Η Ταινία: ΑΛΗΘΙΝΗ βραδιά από την αρχή ως τη στέψη. 4 «Ρομπο-» παίκτριες (bot: true) + πλήρης αυτόματη πρόβα.
// Το Tablet (μέσα σε αυτή τη σελίδα) τρέχει τον ίδιο μηχανισμό με μια κανονική βραδιά· οι Ρομπο- κάνουν ό,τι ένα κινητό.
const MOVIE = 'deal_movie';
const STATUS_LABEL = { transition: '🗺️ Μετάβαση / κάρτα πράξης', active: '🎲 Παίζεται η πράξη', standby: '⏸ Διάλειμμα', finale: '👑 Μεγάλο Φινάλε' };

export default function AdminRehearsal() {
  const [mode, setMode] = useState(GAME_MODES[0]?.id || 'classic');
  const [run, setRun] = useState(null); // { id, code, startedAt, previous }
  const [now, setNow] = useState(Date.now());
  const [log, setLog] = useState([]);
  const pendingRef = useRef({ key: '', at: 0, busy: false });
  const [nextStep, setNextStep] = useState(null);
  const runRef = useRef(null);
  runRef.current = run;
  const [live, setLive] = useState(null); // 13.3.0 · τι γίνεται τώρα (Ταινία)
  const [speed, setSpeed] = useState('fast');
  const [count, setCount] = useState(4);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const forceRef = useRef(false); // «⏭ Επόμενο βήμα τώρα»
  const progressRef = useRef({ sig: '', at: Date.now() }); // τελευταία φορά που άλλαξε κάτι στη βραδιά
  const [hiddenFor, setHiddenFor] = useState(0); // 14.0.0 · η καρτέλα ήταν στο παρασκήνιο
  const [tabletKey, setTabletKey] = useState(0);
  const lastErr = useRef('');
  const [lo, hi] = rangeOf(mode);
  useEffect(() => { setCount((c) => Math.min(hi, Math.max(lo, c))); }, [lo, hi]);

  const add = (text) => setLog((l) => [`${new Date().toLocaleTimeString('el-GR')} · ${text}`, ...l].slice(0, 20));
  // Ίδιο σφάλμα κάθε 1″ δεν γεμίζει το ημερολόγιο: γράφεται μία φορά μέχρι να αλλάξει ή να περάσει.
  const addError = (e) => { const t = e?.message || String(e); if (lastErr.current === t) return; lastErr.current = t; add(`⚠️ Σφάλμα: ${t}`); };
  const patch = (id, statePatch) => appApi.entities.GameSession.update(id, { statePatch });

  async function start() {
    const previous = await getActiveSessionCode().catch(() => '');
    // 14.0.0 · Αν τρέχει αληθινή βραδιά, η πρόβα θα πάρει την TV και τα κινητά: ρώτα πρώτα.
    if (previous) {
      const { items } = await appApi.entities.GameSession.filter({ sessionCode: previous }, { limit: 1 }).catch(() => ({ items: [] }));
      const real = items?.[0] && !items[0].state?.rehearsal;
      if (real && !window.confirm(`Τρέχει η βραδιά ${previous}.\n\nΗ πρόβα θα πάρει την TV και τα κινητά μέχρι να πατήσεις «Τέλος πρόβας». Μετά γυρίζουν μόνα τους στη ${previous}.\n\nΣυνέχεια;`)) return;
    }
    const code = `T${generateSessionCode().slice(0, 4)}`;
    const movie = mode === MOVIE;
    const now = Date.now();
    const n = Math.min(hi, Math.max(lo, count));
    const fake = movie ? makeBots([], n, now) : FAKE.slice(0, n);
    const state = createInitialState(mode, 'medium', fake.map((p) => ({ ...p, footwearLevel: 1 })));
    // createInitialState δίνει νέα id· κρατάμε bot: true (ο μηχανισμός τις παίζει μόνο αν ΟΛΕΣ είναι εικονικές).
    if (movie) state.players = state.players.map((p) => ({ ...p, bot: true }));
    const consent = { done: true, players: Object.fromEntries(state.players.map((p) => [p.id, { confirmed: true, at: now, optOuts: [] }])) };
    state.mg = { ...(state.mg || {}), briefingRequired: false, briefingDone: true, briefingDoneAt: now, introAt: now, consentRequired: false, consent, rehearsal: true };
    if (mode === 'villa_takeover') state.mg.villa = initVilla(state.players);
    state.gameStartedAt = now;
    const extra = movie ? { rehearsalAuto: { on: true, speed }, videoMode: 'auto' } : { rehearsalAutoPlay: { speed }, videoMode: 'auto' };
    const session = await appApi.entities.GameSession.create({ sessionCode: code, mode, state: { ...state, ...extra, rehearsal: true } });
    await setActiveSessionCode(code);
    pendingRef.current = { key: '', at: 0, busy: false };
    progressRef.current = { sig: '', at: Date.now() };
    lastErr.current = '';
    setPaused(false);
    setHiddenFor(0);
    setLog([]);
    setLive(null);
    const r = { id: session.id, code, startedAt: Date.now(), previous, movie, mode, speed };
    saveRun(r);
    setRun(r);
    add(movie
      ? `Ξεκίνησε η πρόβα της Ταινίας με ${n} Ρομπο-παίκτριες (${state.players.map((p) => p.name).join(', ')}). Κωδικός ${code}. Όλη η βραδιά παίζεται μόνη της ως τη στέψη.`
      : `Ξεκίνησε η πρόβα (${GAME_MODES.find((m) => m.id === mode)?.name}) με ${n} δοκιμαστικές παίκτριες (${state.players.map((p) => p.name).join(', ')}). Κωδικός ${code}. Όλο το παιχνίδι παίζεται μόνο του ως το τέλος.`);
  }

  async function stop(reason = 'Η πρόβα τελείωσε') {
    const current = runRef.current;
    runRef.current = null;
    saveRun(null);
    setRun(null);
    if (!current) return;
    try { await appApi.entities.GameSession.delete(current.id); } catch { /* ήδη σβησμένη */ }
    // 14.0.0 · Χωρίς προηγούμενη βραδιά, η TV και τα κινητά πάνε σε αναμονή (πριν έμεναν σε κωδικό που σβήστηκε).
    if (current.previous && current.previous !== current.code) await setActiveSessionCode(current.previous).catch(() => {});
    else await clearActiveSessionCode(current.code).catch(() => {});
    add(`${reason}. Η δοκιμαστική βραδιά σβήστηκε${current.previous && current.previous !== current.code ? ` και η TV επέστρεψε στη βραδιά ${current.previous}` : ' και η TV πήγε σε αναμονή'}.`);
  }

  // 13.3.0 · Σκηνοθέτης για Classic / Arrest Heist / Lockdown / Pajama Heist / Villa: κάθε 1″ διαβάζει τη βραδιά,
  // βρίσκει το επόμενο βήμα και το εκτελεί όταν περάσει ο χρόνος του (ώστε να προλαβαίνεις να το δεις στην TV).
  useEffect(() => {
    if (!run || run.movie) return undefined;
    let alive = true;
    const tick = async () => {
      setNow(Date.now());
      const pend = pendingRef.current;
      if (pend.busy || !runRef.current) return;
      try {
        const { items } = await appApi.entities.GameSession.filter({ sessionCode: run.code }, { limit: 1 });
        const rec = items?.[0];
        const st = rec?.state;
        if (!alive) return;
        if (!rec) { addError(new Error('Η δοκιμαστική βραδιά δεν υπάρχει πια (σβήστηκε από αλλού). Πάτα «Τέλος πρόβας».')); return; }
        lastErr.current = '';
        setLive(st);
        const sig = String(rec.updated_date || '');
        if (sig !== progressRef.current.sig) progressRef.current = { sig, at: Date.now() };
        if (pausedRef.current) return;
        const s = autoPlayStep(st, { speed: runRef.current?.speed || run.speed || 'fast' });
        if (!s) { setNextStep(null); return; }
        const force = forceRef.current;
        if (s.key !== pend.key && !force) { pendingRef.current = { key: s.key, at: Date.now(), busy: false }; setNextStep({ label: s.label, due: Date.now() + s.wait }); return; }
        if (!force && Date.now() - pend.at < s.wait) return;
        forceRef.current = false;
        pendingRef.current = { key: s.key, at: pend.at, busy: true };
        await patch(run.id, s.patch());
        progressRef.current = { sig: progressRef.current.sig, at: Date.now() };
        pendingRef.current = { key: `done:${s.key}`, at: Date.now(), busy: false };
      } catch (e) { pendingRef.current = { ...pendingRef.current, busy: false }; if (alive) addError(e); }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => { alive = false; clearInterval(id); };
  }, [run?.id]);

  // 13.3.0 · Ταινία: διαβάζει τη βραδιά κάθε 2″ και δείχνει τι γίνεται (πράξη, κατάσταση, κατάταξη, ημερολόγιο).
  useEffect(() => {
    if (!run?.movie) return undefined;
    let alive = true;
    const tick = async () => {
      setNow(Date.now());
      try {
        const { items } = await appApi.entities.GameSession.filter({ sessionCode: run.code }, { limit: 1 });
        const rec = items?.[0];
        if (!alive) return;
        if (!rec) { addError(new Error('Η δοκιμαστική βραδιά δεν υπάρχει πια (σβήστηκε από αλλού). Πάτα «Τέλος πρόβας».')); return; }
        lastErr.current = '';
        setLive(rec.state);
        const sig = String(rec.updated_date || '');
        if (sig !== progressRef.current.sig) progressRef.current = { sig, at: Date.now() };
      } catch (e) { if (alive) addError(e); }
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => { alive = false; clearInterval(id); };
  }, [run?.id]);

  // 13.0.1 · Αν φύγεις από την καρτέλα ή κλείσεις τη σελίδα, η δοκιμαστική βραδιά σβήνεται και η TV γυρίζει στην προηγούμενη
  // (πριν έμενε «ορφανή» και η TV/τα κινητά κολλούσαν στον κωδικό της πρόβας).
  // 14.0.0 · Στο παρασκήνιο ο browser «κοιμίζει» τα χρονόμετρα: η πρόβα σταματά να προχωρά. Το λέμε καθαρά.
  useEffect(() => {
    if (!run) return undefined;
    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 5000) { setHiddenFor(Date.now() - hiddenAt); add(`Η καρτέλα ήταν στο παρασκήνιο ${Math.round((Date.now() - hiddenAt) / 1000)}″· η πρόβα συνεχίζει από εκεί που ήταν.`); }
      hiddenAt = 0;
      progressRef.current = { ...progressRef.current, at: Date.now() };
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [run?.id]);

  // 14.0.0 · Παύση / συνέχεια, ταχύτητα κατά τη διάρκεια, «επόμενο βήμα τώρα», ξεκόλλημα.
  const setRunSpeed = async (sp) => {
    const r = runRef.current; if (!r) return;
    const next = { ...r, speed: sp }; runRef.current = next; saveRun(next); setRun(next);
    if (r.movie) await patch(r.id, { rehearsalAuto: { on: !paused, speed: sp } }).catch(addError);
    add(`Ταχύτητα: ${sp === 'fast' ? '⚡ γρήγορη' : '🐢 κανονική'}`);
  };
  const togglePause = async () => {
    const r = runRef.current; if (!r) return;
    const p = !paused; setPaused(p);
    if (r.movie) await patch(r.id, { rehearsalAuto: { on: !p, speed: r.speed || 'fast' } }).catch(addError);
    progressRef.current = { ...progressRef.current, at: Date.now() };
    add(p ? '⏸ Παύση πρόβας' : '▶ Συνέχεια πρόβας');
  };
  const unstick = async () => {
    const r = runRef.current; if (!r) return;
    progressRef.current = { ...progressRef.current, at: Date.now() };
    if (r.movie) {
      // Κολλημένη ενέργεια «κινητού» ή Tablet που κοιμήθηκε: καθαρίζουμε την ενέργεια και ξαναφορτώνουμε το Tablet.
      await patch(r.id, { mg: { playerAction: null }, rehearsalAuto: { on: true, speed: r.speed || 'fast' } }).catch(addError);
      setPaused(false);
      setTabletKey((k) => k + 1);
      add('🔄 Ξεκόλλημα: το Tablet της πρόβας ξαναφορτώθηκε.');
    } else {
      forceRef.current = true;
      pendingRef.current = { ...pendingRef.current, busy: false };
      add('⏭ Επόμενο βήμα τώρα.');
    }
  };

  useEffect(() => {
    if (!run) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [run?.id]);  
  useEffect(() => {
    // Πρόβα που έμεινε από κλειστή/ανανεωμένη σελίδα: σβήνεται τώρα και η TV γυρίζει στην προηγούμενη βραδιά.
    const orphan = loadRun();
    if (orphan?.id && !runRef.current) { runRef.current = orphan; stop('Βρέθηκε πρόβα που είχε μείνει ανοιχτή'); }
    return () => { if (runRef.current) stop('Έφυγες από την Πρόβα'); };
  }, []);  

  const isMovie = mode === MOVIE;
  const mins = run ? Math.floor((now - run.startedAt) / 60000) : 0;
  const secs = run ? Math.floor(((now - run.startedAt) % 60000) / 1000) : 0;
  return (
    <div className={`mx-auto space-y-4 text-white ${run ? 'max-w-6xl' : 'max-w-3xl'}`}>
      <p className="text-[15px] text-white/60">
        {isMovie
          ? 'Πατάς Έναρξη και μπαίνουν μόνες τους 4 «Ρομπο-» παίκτριες. Η Ταινία παίζεται ολόκληρη μόνη της: νύχια, ήπειροι, ζάρια, δοκιμασίες, κάρτες, ψηφοφορίες, Τροχοί, διάλειμμα, φινάλε και στέψη. Βλέπεις εδώ το Tablet, την TV και τι γίνεται κάθε στιγμή.'
          : 'Πατάς Έναρξη και μπαίνουν μόνες τους 4 δοκιμαστικές παίκτριες. Όλο το παιχνίδι παίζεται μόνο του, από την αρχή ως το τέλος, με τους ίδιους κανόνες του Tablet. Βλέπεις εδώ την TV, τι γίνεται τώρα, ποιο είναι το επόμενο βήμα και το ημερολόγιο.'}
        {' '}Η δοκιμαστική βραδιά σβήνεται όταν πατήσεις «Τέλος» ή φύγεις από εδώ.
      </p>
      <section className="space-y-3 rounded-2xl bg-[#1C1C1E] p-4">
        <label className="block text-[13px] text-white/70">Mode
          <select className="mt-1 w-full rounded-xl bg-[#2C2C2E] px-3 py-2.5 text-[15px]" value={mode} disabled={!!run} onChange={(e) => setMode(e.target.value)}>
            {GAME_MODES.map((m) => <option key={m.id} value={m.id}>{m.icon} {m.name}</option>)}
          </select>
        </label>
        {!run && (
          <label className="block text-[13px] text-white/70">Παίκτριες: <b className="text-white">{count}</b>
            <input type="range" min={lo} max={hi} step={1} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-1 w-full accent-[#E8C26B]" aria-label="Πόσες δοκιμαστικές παίκτριες" />
            <span className="flex justify-between text-[11px] text-white/45"><span>{lo}</span><span>{hi}</span></span>
          </label>
        )}
        {!run && (
          <div className="grid grid-cols-2 gap-2">
            {[['fast', '⚡ Γρήγορη', 0], ['normal', '🐢 Κανονική', 1]].map(([id, label, i]) => (
              <button key={id} type="button" onClick={() => setSpeed(id)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${speed === id ? 'bg-[#E8C26B] text-black' : 'bg-[#2C2C2E] text-white'}`}>{label} <span className="opacity-70">{(TIME_HINT[mode] || [])[i]}</span></button>
            ))}
          </div>
        )}
        {!run
          ? <button type="button" onClick={() => start().catch((e) => add(`Σφάλμα: ${e.message}`))} className="h-12 w-full rounded-full bg-[#E8C26B] text-[16px] font-bold text-black">{isMovie ? `▶ Έναρξη πρόβας με ${count} Ρομπο-παίκτριες` : `▶ Έναρξη πρόβας με ${count} παίκτριες`}</button>
          : <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold tabular-nums">{mins}:{String(secs).padStart(2, '0')}</span>
                <span className="rounded-full bg-[#2C2C2E] px-3 py-1 text-sm">Κωδικός <b className="tracking-[0.2em]">{run.code}</b></span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <a href={`/tv?code=${run.code}`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[#2C2C2E] text-sm font-semibold text-[#0A84FF]">📺 TV ↗</a>
                {run.movie
                  ? <a href={`/tv?code=${run.code}&view=wall`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[#2C2C2E] text-sm font-semibold text-[#0A84FF]">🪟 Παράθυρα ↗</a>
                  : <a href={`/?code=${run.code}`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[#2C2C2E] text-sm font-semibold text-[#0A84FF]">📟 Tablet ↗</a>}
                <button type="button" onClick={() => stop('Η πρόβα σταμάτησε')} className="h-11 rounded-full bg-[#FF453A] text-sm font-bold text-white">■ Τέλος πρόβας</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={togglePause} className={`h-10 rounded-full text-sm font-semibold ${paused ? 'bg-[#30D158] text-black' : 'bg-[#2C2C2E]'}`}>{paused ? '▶ Συνέχεια' : '⏸ Παύση'}</button>
                <button type="button" onClick={() => setRunSpeed(run.speed === 'fast' ? 'normal' : 'fast')} className="h-10 rounded-full bg-[#2C2C2E] text-sm font-semibold">{run.speed === 'fast' ? '⚡ Γρήγορη' : '🐢 Κανονική'} ⇄</button>
                <button type="button" onClick={unstick} disabled={paused} className="h-10 rounded-full bg-[#2C2C2E] text-sm font-semibold disabled:opacity-40">{run.movie ? '🔄 Ξεκόλλημα' : '⏭ Επόμενο τώρα'}</button>
              </div>
              {(() => {
                const doneNow = run.movie ? !!live?.mg?.movieWinner : !!(live?.rehearsalDone || live?.mg?.finishedAll);
                const stalled = !paused && !doneNow && now - progressRef.current.at > (STALL_MS[run.speed] || STALL_MS.normal);
                return stalled ? (
                  <div className="rounded-2xl bg-[#FF9F0A]/20 p-3 text-sm">
                    <b>⚠️ Η πρόβα δεν προχωρά εδώ και {Math.round((now - progressRef.current.at) / 1000)}″.</b>
                    <div className="mt-1 text-white/75">{run.movie ? 'Συνήθως το Tablet της πρόβας «κοιμήθηκε». Πάτα «🔄 Ξεκόλλημα».' : 'Πάτα «⏭ Επόμενο τώρα» για να γίνει αμέσως το επόμενο βήμα.'} Κράτα αυτή την καρτέλα ανοιχτή και μπροστά όσο τρέχει η πρόβα.</div>
                    <button type="button" onClick={unstick} className="mt-2 h-10 w-full rounded-full bg-[#FF9F0A] font-bold text-black">{run.movie ? '🔄 Ξεκόλλημα τώρα' : '⏭ Επόμενο βήμα τώρα'}</button>
                  </div>
                ) : null;
              })()}
              {hiddenFor > 0 && <p className="text-xs text-white/50">ℹ️ Όσο η καρτέλα είναι στο παρασκήνιο, ο browser παγώνει την πρόβα. Κράτα την μπροστά.</p>}
            </div>}
      </section>
      {run && <RehearsalReport run={run} live={live} />}
      {run?.movie && <MovieLive run={run} live={live} tabletKey={tabletKey} />}
      {run && !run.movie && <ModeLive run={run} live={live} next={nextStep} now={now} />}
      {log.length > 0 && <section className="rounded-2xl bg-[#1C1C1E] p-4 text-sm text-white/75">{log.map((line) => <div key={line} className="border-b border-white/10 py-1.5 last:border-0">{line}</div>)}</section>}
    </div>
  );
}

// 13.4.0 · Όταν τελειώσει η πρόβα: αναφορά (διάρκεια, αποτέλεσμα, media που λείπουν για το mode) με αντιγραφή και λήψη TXT.
function RehearsalReport({ run, live }) {
  const winner = run.movie && live?.mg?.movieWinner && (live.players || []).find((p) => p.id === live.mg.movieWinner);
  const done = run.movie ? !!winner : !!(live?.rehearsalDone || live?.mg?.finishedAll);
  const endRef = useRef(0);
  const [missing, setMissing] = useState(null);
  const [copied, setCopied] = useState(false);
  if (done && !endRef.current) endRef.current = Date.now();
  useEffect(() => {
    if (!done) return undefined;
    let alive = true;
    Promise.all([fetchOverrides(), listMedia().catch(() => null)])
      .then(([ov, lib]) => { if (alive) setMissing(missingForMode(buildMediaManifest(ov?.value || {}, lib), run.mode, needsAttention)); })
      .catch(() => { if (alive) setMissing([]); });
    return () => { alive = false; };
  }, [done, run.mode]);
  if (!done) return null;
  const text = buildRehearsalReport({
    modeName: GAME_MODES.find((m) => m.id === run.mode)?.name || run.mode,
    startedAt: run.startedAt,
    endedAt: endRef.current,
    players: (live?.players || []).map((p) => p.name),
    result: run.movie ? `στέφθηκε η ${winner.name}` : 'η βραδιά έφτασε στο τέλος',
    logCount: ((run.movie ? live?.mg?.cg?.log : live?.mg?.log) || []).length,
    missing: (missing || []).map((e) => ({ label: e.label, filename: e.filename, need: e.need, status: e.status })),
  });
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* χωρίς πρόχειρο */ } };
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = `anafora-provas-${run.mode}-${new Date().toISOString().slice(0, 10)}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  return (
    <section className="space-y-2 rounded-2xl bg-[#1C1C1E] p-4">
      <div className="text-[13px] font-medium text-[#7BE495]">✓ Η πρόβα ολοκληρώθηκε — αναφορά</div>
      <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-[13px] text-white/80">{missing === null ? 'Έλεγχος media…' : text}</pre>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={copy} className="h-10 rounded-full bg-[#2C2C2E] text-sm font-semibold">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή'}</button>
        <button type="button" onClick={download} className="h-10 rounded-full bg-[#2C2C2E] text-sm font-semibold">⬇ Λήψη TXT</button>
      </div>
    </section>
  );
}

// 13.3.0 · Ζωντανή εικόνα της πρόβας της Ταινίας: Tablet (που τρέχει τη βραδιά) + TV + τι γίνεται τώρα.
function MovieLive({ run, live, tabletKey = 0 }) {
  const cg = live?.mg?.cg;
  const players = live?.players || [];
  const acts = cg ? E.actsOf(cg) : [];
  const act = cg ? E.currentAct(cg) : null;
  const status = cg?.status || 'transition';
  const winner = live?.mg?.movieWinner && players.find((p) => p.id === live.mg.movieWinner);
  const rank = cg ? E.ranking(cg, players, { final: status === 'finale' }) : [];
  const step = !cg ? 'Το Tablet ανοίγει και ξεκινά την ταινία (Γρήγορο σετ)…'
    : winner ? `🏁 Τέλος: στέφθηκε η ${winner.name}. Η πρόβα ολοκληρώθηκε.`
      : `${STATUS_LABEL[status] || status} · Πράξη ${(cg.act || 0) + 1}/${acts.length}${act?.title ? ` — ${act.title}` : ''}`;
  const pct = !cg ? 0 : winner ? 100 : Math.round((((cg.act || 0) + (status === 'finale' ? 1 : (cg.conquered || {})[cg.act || 0] ? 1 : 0.5)) / Math.max(1, acts.length + 1)) * 100);
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-2xl bg-[#1C1C1E] p-4">
        <div className="text-[13px] font-medium text-white/60">Τι γίνεται τώρα</div>
        <div className="text-lg font-bold">{step}</div>
        {live?.rehearsalAuto && live.rehearsalAuto.on === false && !winner && <div className="text-sm text-[#FF9F0A]">⏸ Η αυτόματη πρόβα είναι σε παύση.</div>}
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#30D158] transition-all" style={{ width: `${pct}%` }} /></div>
        {rank.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1 text-sm">
            {rank.map((p, i) => <span key={p.id} className="rounded-full bg-[#2C2C2E] px-3 py-1">{i === 0 ? '👑' : `${i + 1}.`} {p.name} · <b>{p.score}</b></span>)}
          </div>
        )}
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl bg-black">
          <div className="bg-[#1C1C1E] px-3 py-1.5 text-[12px] text-white/70">📟 Tablet — τρέχει τη βραδιά (μην το κλείσεις)</div>
          <iframe key={tabletKey} title="Tablet πρόβας" src={`/?code=${encodeURIComponent(run.code)}`} className="block h-[620px] w-full border-0" />
        </section>
        <section className="overflow-hidden rounded-2xl bg-black">
          <div className="bg-[#1C1C1E] px-3 py-1.5 text-[12px] text-white/70">📺 TV — ό,τι βλέπουν οι καλεσμένες</div>
          <iframe title="TV πρόβας" src={`/tv?code=${encodeURIComponent(run.code)}&embed=1`} className="block aspect-video w-full border-0" allow="autoplay; fullscreen" />
          <div className="px-3 py-2 text-[12px] text-white/60">Για τα κινητά των 4 Ρομπο-παικτριών άνοιξε τα «🪟 Παράθυρα».</div>
        </section>
      </div>
      {(cg?.log || []).length > 0 && (
        <section className="rounded-2xl bg-[#1C1C1E] p-4">
          <div className="mb-2 text-[13px] font-medium text-white/60">Ημερολόγιο βραδιάς (από την αρχή)</div>
          <ol className="max-h-80 space-y-0.5 overflow-auto text-[13px] text-white/80">
            {[...cg.log].reverse().map((l, i) => <li key={`${l.t}-${i}`} className="border-b border-white/5 py-1"><span className="tabular-nums text-white/40">{new Date(l.t).toLocaleTimeString('el-GR')}</span> · {l.text}</li>)}
          </ol>
        </section>
      )}
    </div>
  );
}

// 13.3.0 · Ζωντανή εικόνα της πρόβας για τα άλλα modes: τι γίνεται, επόμενο βήμα, κατάταξη, TV, ημερολόγιο.
function ModeLive({ run, live, next, now }) {
  const players = live?.players || [];
  const done = !!(live?.rehearsalDone || live?.mg?.finishedAll);
  const lines = live?.mg?.log || [];
  const scores = live?.mg?.scores || {};
  const loot = live?.mg?.lounge?.stats || {};
  const score = (p) => (run.mode === 'marathon_4h' ? (loot[p.id]?.loot ?? 0) : run.mode === 'villa_takeover' ? (scores[p.id] || 0) : (p.bounty || 0));
  const unit = run.mode === 'marathon_4h' || run.mode === 'classic' ? '€' : '';
  const showRank = ['marathon_4h', 'villa_takeover', 'classic'].includes(run.mode);
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-2xl bg-[#1C1C1E] p-4">
        <div className="text-[13px] font-medium text-white/60">Τι γίνεται τώρα</div>
        <div className="text-lg font-bold">{live ? autoPlayStatus(live) : 'Ξεκινά…'}</div>
        {!done && next && <div className="text-sm text-white/70">Επόμενο: <b>{next.label}</b> σε {Math.max(0, Math.ceil((next.due - now) / 1000))}″</div>}
        {done && <div className="text-sm text-[#7BE495]">✓ Η πρόβα ολοκληρώθηκε. Πάτα «■ Τέλος πρόβας» για να σβηστεί η δοκιμαστική βραδιά.</div>}
        {players.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1 text-sm">
            {(showRank ? [...players].sort((a, b) => score(b) - score(a)) : players).map((p, i) => (
              <span key={p.id} className="rounded-full bg-[#2C2C2E] px-3 py-1">{showRank ? (i === 0 ? '👑 ' : `${i + 1}. `) : ''}{p.name}{showRank ? <> · <b>{score(p).toLocaleString('el-GR')}{unit}</b></> : p.team ? ` · Team ${p.team === 'A' ? 'Alpha' : 'Beta'}${p.isLeader ? ' (αρχηγός)' : ''}` : ''}</span>
            ))}
          </div>
        )}
      </section>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="overflow-hidden rounded-2xl bg-black">
          <div className="bg-[#1C1C1E] px-3 py-1.5 text-[12px] text-white/70">📺 TV — ό,τι βλέπουν οι καλεσμένες</div>
          <iframe title="TV πρόβας" src={`/tv?code=${encodeURIComponent(run.code)}&embed=1`} className="block aspect-video w-full border-0" allow="autoplay; fullscreen" />
        </section>
        <section className="rounded-2xl bg-[#1C1C1E] p-4">
          <div className="mb-2 text-[13px] font-medium text-white/60">Ημερολόγιο βραδιάς (από την αρχή)</div>
          <ol className="max-h-[420px] space-y-0.5 overflow-auto text-[13px] text-white/80">
            {lines.length === 0 && <li className="text-white/45">Περιμένει το πρώτο βήμα…</li>}
            {[...lines].reverse().map((l, i) => <li key={`${l.t}-${i}`} className="border-b border-white/5 py-1"><span className="tabular-nums text-white/40">{new Date(l.t).toLocaleTimeString('el-GR')}</span> · {l.text}</li>)}
          </ol>
        </section>
      </div>
    </div>
  );
}
