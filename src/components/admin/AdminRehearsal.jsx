import React, { useEffect, useRef, useState } from 'react';
import { fetchOverrides, listMedia } from '@/lib/media';
import { buildMediaManifest, needsAttention } from '@/lib/mediaManifest';
import { buildRehearsalReport, missingForMode } from '@/lib/rehearsalReport';
import { appApi } from '@/api/apiClient';
import { GAME_MODES } from '@/data/gameConfig';
import { createInitialState, generateSessionCode } from '@/lib/gameLogic';
import { getActiveSessionCode, setActiveSessionCode } from '@/lib/activeSession';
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
const FAKE = [{ name: 'Δοκιμή Λένα' }, { name: 'Δοκιμή Ντίνα' }, { name: 'Δοκιμή Κική' }, { name: 'Δοκιμή Ζωή' }];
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

  const add = (text) => setLog((l) => [`${new Date().toLocaleTimeString('el-GR')} · ${text}`, ...l].slice(0, 20));
  const patch = (id, statePatch) => appApi.entities.GameSession.update(id, { statePatch });

  async function start() {
    const previous = await getActiveSessionCode().catch(() => '');
    const code = `T${generateSessionCode().slice(0, 4)}`;
    const movie = mode === MOVIE;
    const now = Date.now();
    const fake = movie ? makeBots([], 4, now) : FAKE;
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
    setLog([]);
    setLive(null);
    const r = { id: session.id, code, startedAt: Date.now(), previous, movie, mode, speed };
    saveRun(r);
    setRun(r);
    add(movie
      ? `Ξεκίνησε η πρόβα της Ταινίας με 4 Ρομπο-παίκτριες (${state.players.map((p) => p.name).join(', ')}). Κωδικός ${code}. Όλη η βραδιά παίζεται μόνη της ως τη στέψη.`
      : `Ξεκίνησε η πρόβα (${GAME_MODES.find((m) => m.id === mode)?.name}) με 4 δοκιμαστικές παίκτριες (${state.players.map((p) => p.name).join(', ')}). Κωδικός ${code}. Όλο το παιχνίδι παίζεται μόνο του ως το τέλος.`);
  }

  async function stop(reason = 'Η πρόβα τελείωσε') {
    const current = runRef.current;
    runRef.current = null;
    saveRun(null);
    setRun(null);
    if (!current) return;
    try { await appApi.entities.GameSession.delete(current.id); } catch { /* ήδη σβησμένη */ }
    if (current.previous) await setActiveSessionCode(current.previous).catch(() => {});
    add(`${reason}. Η δοκιμαστική βραδιά σβήστηκε${current.previous ? ` και η TV επέστρεψε στη βραδιά ${current.previous}` : ''}.`);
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
        const st = items?.[0]?.state;
        if (!alive || !st) return;
        setLive(st);
        const s = autoPlayStep(st, { speed: run.speed || 'fast' });
        if (!s) { setNextStep(null); return; }
        if (s.key !== pend.key) { pendingRef.current = { key: s.key, at: Date.now(), busy: false }; setNextStep({ label: s.label, due: Date.now() + s.wait }); return; }
        if (Date.now() - pend.at < s.wait) return;
        pendingRef.current = { ...pend, busy: true };
        await patch(run.id, s.patch());
        pendingRef.current = { key: `done:${s.key}`, at: Date.now(), busy: false };
      } catch (e) { pendingRef.current = { ...pendingRef.current, busy: false }; if (alive) add(`Σφάλμα: ${e.message}`); }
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
        const st = items?.[0]?.state;
        if (alive && st) setLive(st);
      } catch { /* επόμενη φορά */ }
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => { alive = false; clearInterval(id); };
  }, [run?.id]);

  // 13.0.1 · Αν φύγεις από την καρτέλα ή κλείσεις τη σελίδα, η δοκιμαστική βραδιά σβήνεται και η TV γυρίζει στην προηγούμενη
  // (πριν έμενε «ορφανή» και η TV/τα κινητά κολλούσαν στον κωδικό της πρόβας).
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
          <div className="grid grid-cols-2 gap-2">
            {[['fast', '⚡ Γρήγορη', 0], ['normal', '🐢 Κανονική', 1]].map(([id, label, i]) => (
              <button key={id} type="button" onClick={() => setSpeed(id)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${speed === id ? 'bg-[#E8C26B] text-black' : 'bg-[#2C2C2E] text-white'}`}>{label} <span className="opacity-70">{(TIME_HINT[mode] || [])[i]}</span></button>
            ))}
          </div>
        )}
        {!run
          ? <button type="button" onClick={() => start().catch((e) => add(`Σφάλμα: ${e.message}`))} className="h-12 w-full rounded-full bg-[#E8C26B] text-[16px] font-bold text-black">{isMovie ? '▶ Έναρξη πρόβας με 4 Ρομπο-παίκτριες' : '▶ Έναρξη πρόβας με 4 παίκτριες'}</button>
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
            </div>}
      </section>
      {run && <RehearsalReport run={run} live={live} />}
      {run?.movie && <MovieLive run={run} live={live} />}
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
function MovieLive({ run, live }) {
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
          <iframe title="Tablet πρόβας" src={`/?code=${encodeURIComponent(run.code)}`} className="block h-[620px] w-full border-0" />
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
