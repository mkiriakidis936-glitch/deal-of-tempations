import Lab from '@/experience/Lab';
import ScenePicker from '../admin2/ScenePicker';
import { networkDrill } from '@/lib/rehearsalNetwork';
import ScaledFrame from '@/components/shared/ScaledFrame'; // 7.1.0
import TowerAdmin from '@/tower/Admin';
import React, { useEffect, useRef, useState } from 'react';
import { fetchOverrides, listMedia } from '@/lib/media';
import { buildMediaManifest, needsAttention } from '@/lib/mediaManifest';
import { buildRehearsalReport, missingForMode } from '@/lib/rehearsalReport';
import { extrasReport } from '@/lib/rehearsalExtras'; // 29.1.0
import { appApi, request } from '@/api/apiClient';
import { GAME_MODES } from '@/data/gameConfig';
import { createInitialState, generateSessionCode } from '@/lib/gameLogic';
import { NEW_MODES } from '@/data/modes/modeRegistry';
import * as E from '@/lib/campaignEngine';
import { makeBots } from '@/lib/rehearsalBots';
import { SHOE_STYLES } from '@/data/modes/movieMedia';
import { movieArt } from '@/lib/movieArt';
import { filmCheck, manifestArt, FILM_ORDER, filmRank } from '@/lib/nightFilm'; // 33.3.0 · φωτογραφίες ανά κομμάτι
import { ALL_GAMES } from '@/data/modes/continentGames'; // 21.1.0
import { V21_CARDS } from '@/data/modes/v21Cards';
const BASE_V21 = V21_CARDS.filter((c) => !c.conts); // Upgrade 2.0 §4 · γεγονότα/combo εκτός μέτρησης πρόβας
import { prefsSummary, GIFT_COLORS } from '@/lib/gifts';
import { coverageReport } from '@/lib/rehearsalCoverage'; // 26.0.0 · πλήρης πρόβα
import { X_GAMES } from '@/data/modes/xGames';
import { EXTRA_TRIALS } from '@/data/modes/extraTrials';
import { R2_FEATURES, R6_FEATURES, r6Done, r6Label } from '@/lib/rehearsalR2'; // 32.9.0 · όλο το app στην πρόβα · 34.0.0 νέα PDF
import { isMultiDay } from '@/lib/marathonDays';
import { LOUNGE_CARDS } from '@/lib/lounge'; // 5.0 · κάρτες Lounge στην πρόβα
import { WHEELS } from '@/data/modes/movieGames';
import { r11Report } from '@/lib/rehearsal11'; // 11.2.0 // 5.0 · «πέσε εδώ» στη δοκιμή Τροχού

// 13.3.0 · Πρόβα: 4 παίκτριες μπαίνουν μόνες τους και η βραδιά παίζεται ΟΛΗ, από την αρχή ως το τέλος, σε κάθε mode.
// Η Ταινία τρέχει από το Tablet (μέσα στη σελίδα)· τα άλλα modes τα «παίζει» εδώ ο σκηνοθέτης (σβήστηκε στο 24.2.0)
// με τις ίδιες συναρτήσεις του Tablet, ώστε TV και κινητά να δείχνουν ό,τι σε αληθινή βραδιά.
// Η πρόβα που τρέχει θυμάται σε αυτή τη συσκευή, ώστε αν κλείσει/ανανεωθεί η σελίδα να σβηστεί στο επόμενο άνοιγμα.
const RUN_KEY = 'dot_rehearsal_run';
const saveRun = (r, key=RUN_KEY) => { try { if (r) localStorage.setItem(key, JSON.stringify(r)); else localStorage.removeItem(key); } catch { /* χωρίς storage */ } };
// 10.0.1 · 📺 Πρόβα στην τηλεόραση: οι οθόνες χωρίς κωδικό ακολουθούν την πρόβα όσο δεν παίζει αληθινή βραδιά.
const setOnTv = (code) => request('POST', '/api/entities/suite/rehearsal-screen', { code: code || '' }).catch(() => {});
const loadRun = (key=RUN_KEY) => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
const FAKE = ['Λένα', 'Ντίνα', 'Κική', 'Ζωή', 'Μαίρη', 'Νίνα', 'Έφη', 'Σίσσυ', 'Βίκυ', 'Τζένη'].map((n) => ({ name: `Δοκιμή ${n}` }));
// 14.0.0 · Πόσες παίκτριες ανά mode (όπως στις αληθινές βραδιές). Η μηχανή ελέγχθηκε με 2–10 σε όλα τα modes.
const rangeOf = (mode) => { const m = NEW_MODES.find((x) => x.id === mode); return [Math.max(2, m?.min || 3), Math.min(10, m?.max || 10)]; };
// Πόση ώρα χωρίς καμία αλλαγή θεωρείται «κόλλημα» (το μεγαλύτερο βήμα της κανονικής ταχύτητας είναι ~40″).
const STALL_MS = { fast: 45000, normal: 90000 };
const TIME_HINT = { deal_movie: ['~35′', '~1½ ώρα'] }; // 24.2.0 · πρόβα μόνο για το DEAL OF TEMPATIONS

// 13.3.0 · Η Ταινία: ΑΛΗΘΙΝΗ βραδιά από την αρχή ως τη στέψη. 4 «Ρομπο-» παίκτριες (bot: true) + πλήρης αυτόματη πρόβα.
// Το Tablet (μέσα σε αυτή τη σελίδα) τρέχει τον ίδιο μηχανισμό με μια κανονική βραδιά· οι Ρομπο- κάνουν ό,τι ένα κινητό.
const MOVIE = 'deal_movie';
const STATUS_LABEL = { transition: '🗺️ Μετάβαση / κάρτα πράξης', active: '🎲 Παίζεται η πράξη', standby: '⏸ Διάλειμμα', finale: '👑 Μεγάλο Φινάλε' };

export default function AdminRehearsal({ privatePreview=false }) {
  const storageKey=privatePreview ? RUN_KEY+"_studio" : RUN_KEY;
  const [lab,openLab]=useState(false);
  const [towerOpen,setTowerOpen]=useState(false);
  const [starting,setStarting]=useState(false);
  const [manual,setManual]=useState(false);
  const [results,setResults]=useState(null);
  // 15.3.0 · ένα παιχνίδι: η πρόβα τρέχει πάντα την Ταινία (οι ήπειροι παίζονται μέσα της)
  const [mode] = useState('deal_movie');
  const [run, setRun] = useState(null); // { id, code, startedAt, previous }
  const [now, setNow] = useState(Date.now());
  const [log, setLog] = useState([]);
  const pendingRef = useRef({ key: '', at: 0, busy: false });
  const runRef = useRef(null);
  runRef.current = run;
  const [live, setLive] = useState(null); // 13.3.0 · τι γίνεται τώρα (Ταινία)
  const [speed, setSpeed] = useState('fast');
  const [count, setCount] = useState(4);
  const [fmt, setFmt] = useState(() => {const f=new URLSearchParams(location.search).get('format');return ['h48','h72'].includes(f)?f:'quick';}); // 32.2.0 · πρόβα: απόγευμα / 48h / 72h
  const [kind, setKind] = useState('normal'); // 29.3.0 · πρόβα: κανονική · VIP · Bachelorette
  const bach = kind === 'bach'; // 24.1.0 · πρόβα Bachelorette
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
    const code = `T${generateSessionCode().slice(0, 4)}`;
    const movie = mode === MOVIE;
    const now = Date.now();
    const n = Math.min(hi, Math.max(bach ? 3 : lo, count));
    const fake = movie ? makeBots([], n, now) : FAKE.slice(0, n);
    const state = createInitialState(mode, 'medium', fake.map((p) => ({ ...p, footwearLevel: 1 })));
    // createInitialState δίνει νέα id· κρατάμε bot: true (ο μηχανισμός τις παίζει μόνο αν ΟΛΕΣ είναι εικονικές).
    if (movie) state.players = state.players.map((p) => ({ ...p, bot: true }));
    const consent = { done: true, players: Object.fromEntries(state.players.map((p) => [p.id, { confirmed: true, at: now, optOuts: [] }])) };
    state.mg = { ...(state.mg || {}), briefingRequired: false, briefingDone: true, briefingDoneAt: now, introAt: now, consentRequired: false, consent, rehearsal: true };
    state.gameStartedAt = now;
    state.rehTrailerUntil = now + (speed === 'normal' ? 20000 : 10000); // 11.2.0 · 🎬 trailer στην TV πριν ξεκινήσει η βραδιά
    const extra = movie ? { rehearsalAuto: { on: !manual, speed }, videoMode: 'auto' } : { rehearsalAutoPlay: { speed }, videoMode: 'auto' };
    // 20.0.2 · ΟΛΗ η βραδιά στην πρόβα: ερωτηματολόγιο δώρου, Ντουλάπα με δοκιμαστικά δώρα, φόρμες συμμετοχής,
    // LIVE λινκ για το κοινό, ταμπλό ποινών, Χρυσή Βαλίτσα, δώρα. Όλα σβήνονται στο «Τέλος πρόβας».
    const STY = SHOE_STYLES.map((x) => x.id);
    const giftPrefs = movie ? Object.fromEntries(state.players.map((p, i) => [p.id, { size: 36 + i, styles: [STY[i % 6], STY[(i + 2) % 6]], colors: [GIFT_COLORS[i % GIFT_COLORS.length]], heel: ['flat', 'low', 'high'][i % 3], never: ['πολύ ψηλά τακούνια', 'πλατφόρμες', 'γούνινα', 'λουστρίνι', '', ''][i % 6], at: now }])) : {};
    const liveToken = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
    const movieExtra = movie ? { rehearsalBach: bach, rehearsalVip: kind === 'vip', rehearsalFormat: bach ? 'quick' : fmt, giftPrefs, live: { on: true, token: liveToken }, showPrefs: { penaltyBoard: true, goldAuto: true } } : {};
    const session = await appApi.entities.GameSession.create({ sessionCode: code, mode, state: { ...state, ...extra, ...movieExtra, rehearsal: true } });

    let giftIds = []; let formIds = [];
    if (movie) {
      // δοκιμαστικά δώρα στη Ντουλάπα: 2 για καθεμιά, στο νούμερό της, με τη φωτογραφία του στυλ της (αν έχει ανέβει)
      try {

        const test = state.players.flatMap((p, i) => giftPrefs[p.id].styles.map((st, k) => ({ id: `rh${code}${i}${k}`, title: `🧪 ${SHOE_STYLES.find((x) => x.id === st)?.label || 'Δώρο'} · Νο ${giftPrefs[p.id].size}`, photo: movieArt(SHOE_STYLES.find((x) => x.id === st)?.slot) || '', size: String(giftPrefs[p.id].size), style: st, color: giftPrefs[p.id].colors[0], forName: '', used: false, rehearsal: code })));
        giftIds = test.map((g) => g.id);
        await patch(session.id,{rehearsalGifts:test});
      } catch (e) { add(`⚠️ Ντουλάπα Δώρων: ${e.message}`); }
      // δοκιμαστικές φόρμες συμμετοχής (φαίνονται στο Admin → Αιτήσεις)
      for (const p of state.players) {
        try {
          // 23.0.0 · ίδια φόρμα με την αληθινή (/forms → PajamaIntake), ώστε να περάσει από έγκριση και Tablet
          const rec = await appApi.entities.PajamaIntake.create({ formType: bach ? 'bachelorette' : 'modes', ...(bach ? { bachGroup: `BCH-${code}`, bachRole: p === state.players[0] ? 'bride' : p === state.players[1] ? 'kumpara' : 'guest', secrets: p === state.players[0] ? [] : ['🧪 Μυστικό πρόβας'], limitsNo: [] } : {}), sessionCode: code, name: `🧪 ${p.name}`, preferredModes: [mode], adultConfirmed: true, safeWordConfirmed: true, rehearsal: true, movieProfile: { format: 'quick', shoeSize: String(giftPrefs[p.id].size) } });
          if (rec?.id) formIds.push(rec.id);
        } catch { /* χωρίς δικαίωμα */ }
      }
    }
    // 23.0.0 · Έγκριση των φορμών με τον ίδιο τρόπο που εγκρίνει το Admin → Αιτήσεις (μετά φαίνονται στο Tablet).
    let approvedN = 0;
    for (const fid of formIds) {
      try { await request('POST', `/api/entities/intake-approvals/PajamaIntake/${encodeURIComponent(fid)}`, {}); approvedN += 1; } catch { /* */ }
    }
    pendingRef.current = { key: '', at: 0, busy: false };
    progressRef.current = { sig: '', at: Date.now() };
    lastErr.current = '';
    setPaused(manual);
    setHiddenFor(0);
    setLog([]);
    setLive(null);
    const r = { privatePreview, id: session.id, code, startedAt: Date.now(), movie, mode, kind, speed, giftIds, formIds, approvedN, archived: false, liveToken: movie ? liveToken : '' };
    saveRun(r,storageKey);
    setRun(r);
    if(!privatePreview) setOnTv(code); // 10.0.1 · 📺 η πρόβα στην τηλεόραση (όταν δεν παίζει αληθινή βραδιά)
    if (movie) add(`📝 Φόρμες: ${formIds.length}/${n} · ✅ Εγκρίθηκαν: ${approvedN}/${formIds.length}`);
    add(movie
      ? `Ξεκίνησε η πρόβα με ${n} Ρομπο-παίκτριες (${state.players.map((p) => p.name).join(', ')}). Κωδικός ${code}. Όλη η βραδιά παίζεται μόνη της, με όλα τα κομμάτια, ως τη στέψη.`
      : `Ξεκίνησε η πρόβα (${GAME_MODES.find((m) => m.id === mode)?.name}) με ${n} δοκιμαστικές παίκτριες (${state.players.map((p) => p.name).join(', ')}). Κωδικός ${code}. Όλο το παιχνίδι παίζεται μόνο του ως το τέλος.`);
  }

  async function stop(reason = 'Η πρόβα τελείωσε') {
    const current = runRef.current;
    runRef.current = null;
    saveRun(null,storageKey);
    setRun(null);
    if (!current) return;
    if(!privatePreview) setOnTv(''); // 10.0.1
    try { await appApi.entities.GameSession.delete(current.id); } catch { /* ήδη σβησμένη */ }
    // Καθαρισμός αποκλειστικά των εγγραφών αυτής της πρόβας.
    const ids=new Set(current.formIds||[]);
    try {
      const {items}=await appApi.entities.PajamaIntake.filter({sessionCode:current.code},{limit:100});
      (items||[]).filter(f=>f.rehearsal).forEach(f=>ids.add(f.id));
    } catch { /* διατηρούμε τα γνωστά id */ }
    for(const id of ids) await request('DELETE','/api/entities/pajama-intakes/'+encodeURIComponent(id)).catch(()=>{});
    add(reason+' · Η έξοδος του χώρου δεν άλλαξε.');
  }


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

  // 23.0.0 · Στο τέλος (στέψη) η πρόβα αρχειοθετεί τη βραδιά όπως το Tablet («Αρχειοθέτηση & Τέλος»).
  useEffect(() => {
    const r = runRef.current;
    const wid = live?.mg?.movieWinner;
    if (!r?.movie || r.archived || !wid) return;
    const next = { ...r, archived: 'busy' }; runRef.current = next; saveRun(next,storageKey); setRun(next);
    const players = live.players || [];
    const stats = Object.fromEntries(players.map((p) => [p.name, { points: (live.mg?.scores || {})[p.id] || 0, penalties: 0, tokens: (live.mg?.tokens || {})[p.id] || 0, team: '' }]));
    appApi.functions.invoke('archiveSession', {
      sessionCode: r.code, mode: live.mode || 'deal_movie', winner: players.find((p) => p.id === wid)?.name || '',
      playerNames: players.map((p) => p.name), stats, confessions: [], highlights: [], showScenes: [], episodeSchedule: [], eventHistory: live.history || [],
    }).then(() => { if(runRef.current?.id!==r.id)return; const d = { ...runRef.current, archived: true }; runRef.current = d; saveRun(d,storageKey); setRun(d); add('Η πρόβα ολοκληρώθηκε χωρίς αλλαγές στο αρχείο των παικτριών.'); })
      .catch((e) => { if(runRef.current?.id!==r.id)return; const d = { ...runRef.current, archived: false }; runRef.current = d; saveRun(d,storageKey); setRun(d); addError(e); });
  }, [live?.mg?.movieWinner]);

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
    const next = { ...r, speed: sp }; runRef.current = next; saveRun(next,storageKey); setRun(next);
    if (r.movie) await patch(r.id, { rehearsalAuto: { on: !paused, speed: sp } }).catch(addError);
    add(`Ταχύτητα: ${({ fast: '⚡ γρήγορη', x4: '⏩ x4', x2: '▶▶ x2', normal: '🐢 κανονική' })[sp] || sp}`);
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
    const saved=loadRun(storageKey);
    if(!saved?.id || !!saved.privatePreview!==!!privatePreview) return;
    let alive=true;
    setStarting(true);
    appApi.entities.GameSession.get(saved.id).then(row=>{
      if(!alive || runRef.current)return;
      if(!row?.state?.rehearsal || row.sessionCode!==saved.code || row.state.tower){saveRun(null,storageKey);return;}
      setRun(saved);setLive(row.state);setSpeed(row.state.rehearsalAuto?.speed||saved.speed||'fast');
      setPaused(row.state.rehearsalAuto?.on===false);setKind(saved.kind||'normal');
      add('Συνέχεια πρόβας · '+saved.code);
    }).catch(e=>{if(alive){if(e.status===404)saveRun(null,storageKey);else addError(e)}}).finally(()=>{if(alive)setStarting(false)});
    return ()=>{alive=false};
  }, []);  

  // 20.0.3 · Τα δοκιμαστικά σβήνονται ΜΟΝΟ όταν πατήσεις «Τέλος πρόβας» (ποτέ αυτόματα).
  const cgL = live?.mg?.cg;
  const finished = !!(run?.movie && cgL?.status === 'finale');

  const isMovie = mode === MOVIE;
  const mins = run ? Math.floor((now - run.startedAt) / 60000) : 0;
  if(!run&&lab)return <Lab close={()=>openLab(false)}/>;
  if(!run && towerOpen) return <div className="space-y-3"><button className="bt-link" onClick={()=>setTowerOpen(false)}>← Όλες οι πρόβες</button><TowerAdmin practiceOnly /></div>;
  const secs = run ? Math.floor(((now - run.startedAt) % 60000) / 1000) : 0;
  return (
    <div className={`mx-auto space-y-4 text-white ${run ? 'max-w-6xl' : 'max-w-3xl'}`}>
      {!run&&<button type="button" className="w-full rounded-xl border border-amber-300/50 p-4 text-amber-200 font-bold" disabled={starting} onClick={()=>openLab(true)}>◆ Πρόβα 16.0 · Black Hotel, Living Villa, Game Factory &amp; όροφοι</button>}
      {!run&&<button disabled={starting} className="w-full rounded-xl border border-amber-300/50 bg-black p-4 font-bold text-amber-200" onClick={()=>setTowerOpen(true)}>◆ THE BLACK TOWER · Έναρξη πρόβας</button>}
      {!run&&<details className="rounded-xl border border-amber-300/30 p-4"><summary>Πρόβα 3.0 · Σκηνές, αποτελέσματα και Game Inspector</summary><div className="ns"><ScenePicker/></div></details>}
      {privatePreview && <p className="text-amber-200">Ιδιωτική προβολή · Tablet, 3 TV, Control Panel και κινητά. Οι οθόνες του χώρου παραμένουν στην τρέχουσα μετάδοση.</p>}
      {!run && <label className="flex items-center gap-2"><input type="checkbox" checked={manual} onChange={e=>setManual(e.target.checked)}/>Χειροκίνητη εκκίνηση με τον αυτοματισμό σε παύση</label>}
      <details className="rounded-xl border border-white/20 p-3">
        <summary>Πρόβα δικτύου · αποσύνδεση και ταυτόχρονες ενέργειες</summary>
        <p>Τοπική προσομοίωση με τρία κινητά. Η τρέχουσα βραδιά μένει ανέπαφη.</p>
        <button type="button" className="rounded-lg bg-emerald-700 px-3 py-2" onClick={()=>setResults(networkDrill())}>Εκτέλεση ελέγχου</button>
        <div role="status">{results?.map(([label,ok])=><div key={label}>{ok?'✓':'✗'} {label}</div>)}</div>
      </details>
      <p className="text-[15px] text-white/60">
        {isMovie
          ? 'Πατάς Έναρξη και μπαίνουν μόνες τους οι «Ρομπο-» παίκτριες. Το παιχνίδι παίζεται ολόκληρο μόνο του, σε σύντομη εκδοχή, με ΟΛΑ όσα έχει το app: trailer, είσοδος παικτριών, νύχια, ήπειροι, ζάρια, δοκιμασίες, κάρτες, ψηφοφορίες, Τροχοί, Χρυσή ερώτηση, Γεγονότα ηπείρων, Breaking news, όλα τα παιχνίδια, διάλειμμα, φινάλε και στέψη. Βλέπεις εδώ Tablet, TV, TV 2, TV 3, Control Panel και κινητά.'
          : 'Πατάς Έναρξη και μπαίνουν μόνες τους 4 δοκιμαστικές παίκτριες. Όλο το παιχνίδι παίζεται μόνο του, από την αρχή ως το τέλος, με τους ίδιους κανόνες του Tablet. Βλέπεις εδώ την TV, τι γίνεται τώρα, ποιο είναι το επόμενο βήμα και το ημερολόγιο.'}
        {' '}Η πρόβα παίζει στις δικές της οθόνες. Η δοκιμαστική βραδιά σβήνεται όταν πατήσεις «Τέλος» ή φύγεις από εδώ.
      </p>
      <section className="space-y-3 rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4">
        <label className="block text-[13px] text-white/70">Mode
          <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[['normal', '🎬 Κανονικό'], ['vip', '💎 VIP'], ['bach', '👰 Bachelorette']].map(([v, label]) => <button key={v} type="button" disabled={!!run} aria-pressed={kind === v} onClick={() => setKind(v)} className={`min-h-[44px] rounded-xl px-3 py-2 text-[15px] font-semibold ${kind === v ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-[color:var(--pg-1c1820,#1c1820)] text-white'}`}>{label}</button>)}
            {[['quick', '☀️ Απόγευμα'], ['h48', '🌙 48h'], ['h72', '🏰 72h']].map(([v, label]) => <button key={v} type="button" disabled={!!run || bach} aria-pressed={fmt === v && !bach} onClick={() => setFmt(v)} className={`min-h-[44px] rounded-xl px-3 py-2 text-[15px] font-semibold ${fmt === v && !bach ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-[color:var(--pg-1c1820,#1c1820)] text-white'}`}>{label}</button>)}
          </div>
        </label>
        {!run && (
          <label className="block text-[13px] text-white/70">Παίκτριες: <b className="text-white">{count}</b>
            <input type="range" min={lo} max={hi} step={1} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-1 w-full accent-[color:var(--pg-e8c26b,#E8C26B)]" aria-label="Πόσες δοκιμαστικές παίκτριες" />
            <span className="flex justify-between text-[11px] text-white/45"><span>{lo}</span><span>{hi}</span></span>
          </label>
        )}
        {!run && (
          <div className="grid grid-cols-4 gap-2">
            {[['fast', '⚡ Γρήγορη', 0], ['x4', '⏩ x4', -1], ['x2', '▶▶ x2', -1], ['normal', '🐢 Κανονική', 1]].map(([id, label, i]) => (
              <button key={id} type="button" onClick={() => setSpeed(id)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${speed === id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-[color:var(--pg-1c1820,#1c1820)] text-white'}`}>{label} <span className="opacity-70">{i >= 0 ? (TIME_HINT[mode] || [])[i] : ''}</span></button>
            ))}
          </div>
        )}
        {!run
          ? <button type="button" disabled={starting} onClick={() => {setStarting(true);start().catch((e) => add(`Σφάλμα: ${e.message}`)).finally(()=>setStarting(false))}} className="h-12 w-full rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-[16px] font-bold text-black">{isMovie ? `▶ Έναρξη πρόβας με ${count} Ρομπο-παίκτριες` : `▶ Έναρξη πρόβας με ${count} παίκτριες`}</button>
          : <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold tabular-nums">{mins}:{String(secs).padStart(2, '0')}</span>
                <span className="rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 py-1 text-sm">Κωδικός <b className="tracking-[0.2em]">{run.code}</b></span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <a href={`/tv?code=${run.code}`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold text-[color:var(--pg-f7e3a8,#F7E3A8)]">📺 TV ↗</a>
                {run.movie
                  ? <a href={`/tv?code=${run.code}&view=wall`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold text-[color:var(--pg-f7e3a8,#F7E3A8)]">🪟 Παράθυρα ↗</a>
                  : <a href={`/?code=${run.code}`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold text-[color:var(--pg-f7e3a8,#F7E3A8)]">📟 Tablet ↗</a>}
                <button type="button" onClick={() => stop('Η πρόβα σταμάτησε')} className="h-11 rounded-full bg-[#FF453A] text-sm font-bold text-white">■ Τέλος πρόβας</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={togglePause} className={`h-10 rounded-full text-sm font-semibold ${paused ? 'bg-[#30D158] text-black' : 'bg-[color:var(--pg-1c1820,#1c1820)]'}`}>{paused ? '▶ Συνέχεια' : '⏸ Παύση'}</button>
                <button type="button" onClick={() => setRunSpeed(({ fast: 'x4', x4: 'x2', x2: 'normal', normal: 'fast' })[run.speed] || 'fast')} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold">{({ fast: '⚡ Γρήγορη', x4: '⏩ x4', x2: '▶▶ x2', normal: '🐢 Κανονική' })[run.speed] || '⚡ Γρήγορη'} ⇄</button>
                <button type="button" onClick={unstick} disabled={paused} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold disabled:opacity-40">{run.movie ? '🔄 Ξεκόλλημα' : '⏭ Επόμενο τώρα'}</button>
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
      {finished && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#30D158]/15 p-3 text-sm">
          <span>🏁 <b>Η πρόβα έφτασε στο φινάλε.</b> Όταν τελειώσεις, πάτα «Τέλος πρόβας» και σβήνονται όλα τα δοκιμαστικά (βραδιά, δώρα, φόρμες, LIVE λινκ).</span>
          <button type="button" onClick={() => stop('Η πρόβα τελείωσε')} className="h-9 rounded-full bg-[#FF453A] px-4 font-bold text-white">■ Τέλος πρόβας</button>
        </div>
      )}
      {run?.movie && <RehearsalDeck run={run} live={live} clock={`${mins}:${String(secs).padStart(2, '0')}`} onArm={() => stop('✅ Η πρόβα τελείωσε · έτοιμο για την αληθινή βραδιά')} />}
      {run && <RehearsalReport run={run} live={live} />}
      {run?.movie && <MovieLive run={run} live={live} tabletKey={tabletKey} />}
      {log.length > 0 && <section className="rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4 text-sm text-white/75">{log.map((line) => <div key={line} className="border-b border-white/10 py-1.5 last:border-0">{line}</div>)}</section>}
    </div>
  );
}

// 23.0.0 · Όλη η διαδρομή της πρόβας με ✓/…: φόρμες → έγκριση → Tablet → βραδιά → φινάλε → αρχείο.
function checklistSteps(run, live) {
  const cg = live?.mg?.cg;
  const n = (live?.players || []).length;
  const steps = [
    ['📝 Φόρμες', (run.formIds || []).length > 0],
    ['✅ Έγκριση', (run.approvedN || 0) > 0 && run.approvedN === (run.formIds || []).length],
    ['📱 Tablet & παίκτριες', n > 0],
    ['🎬 Βραδιά (πράξεις)', !!cg && (cg.status === 'finale' || !!live?.mg?.movieWinner)],
    ...(cg ? (() => { const r = coverageReport(cg); return [
      [`🎲 Παιχνίδια & Γεγονότα ${r.xgames.done.length}/${X_GAMES.length}`, r.xgames.missing.length === 0],
      [`✨ Έξτρα δοκιμασίες ${r.extraTrials.done.length}/${EXTRA_TRIALS.length}`, r.extraTrials.missing.length === 0],
      ['🕵️ Μυστικός Στόχος · 📱 3 Μάχες · 👹 Εχθρός', ['tap', 'shake', 'react', 'boss'].every((x) => (cg.rehCov?.px || []).includes(x)) && !!cg.missions], // 27.0.0
    ]; })() : []),
    ...(cg && !cg.bach ? (() => { // 32.9.0 · Release 2.0 & 3.0: ό,τι καινούργιο, στην ίδια πρόβα
      const r2 = cg.r2?.done || []; const r3 = cg.r3 || {}; const r4 = cg.r4 || {}; const multi = isMultiDay(cg);
      return [
        [`🎮 Release 2.0 & 3.0 ${R2_FEATURES.filter((f) => r2.includes(f)).length}/${R2_FEATURES.length}`, R2_FEATURES.every((f) => r2.includes(f))],
        // 34.0.0 · Νέα του PDF: Μυστικό Κουτί (όλα τα είδη), Σκηνοθέτης, Πρωτάθλημα, Ζάρι Απόδρασης, Lounge, Βίλα
        ...(() => { const d6 = r6Done(cg); const miss = R6_FEATURES.filter((f) => !d6.includes(f)); return [[`🆕 Νέα PDF ${R6_FEATURES.length - miss.length}/${R6_FEATURES.length}${miss.length ? ` · λείπουν: ${miss.map(r6Label).join(', ')}` : ''}`, miss.length === 0]]; })(),
        ['🍺 Μπιρ πονγκ · 🙈 Μάντεψε τι είναι', !!cg.rehBpAt && !!cg.rehGuessAt], // 32.9.3
        ['😈 Εκδίκηση', (cg.revengeLog || []).length > 0], // 4.0.0
        ['🗳️ Κοινό ψηφίζει · ποινή & νικήτρια', !!cg.rehAudPenAt && !!cg.rehAudWinAt], // 4.0.0
        ['🏰 Χάρτης βίλας', Object.keys(cg.villaZones || {}).length > 0], // 4.0.0
        ...(multi ? [['🔒 Ήπειρος 6 · Φυλακή Υψίστης Ασφαλείας', ['g61', 'g62', 'g63', 'g64'].every((id) => (cg.cgamesPlayed || []).some((x) => x.id === id))]] : []), // 4.0.0
        ['🚨 Ένταλμα · ⭐ Καταζητούμενη', !!cg.rehWarrantAt && !!cg.rehWantedAt && !!cg.rehMostAt], // 32.9.3
        ['🏠 Μονόπολη (Ήπειρος 2)', !!r4.mono],
        [multi ? '🐍 Φιδάκι (Ήπειρος 4)' : '🐍 Φιδάκι · μόνο 48h/72h (το Απόγευμα δεν έχει Ήπειρο 4)', multi ? !!r4.snake : true],
        ['🤝 Συμμαχίες & 🪤 Ενέδρα', (r4.allyActs || []).length > 0 && !!cg.board?.ambush],
        ...(multi ? [
          ['⏱ Αντοχή · ⚖️ Δίκη · 🛡️ Φρουρός', (r3.endur || []).length > 0 && (r3.court || []).length > 0 && !!cg.guard],
          ['⛓️ Φυλακή · 🔁 Μεταφορά · 🎁 Δώρο μέρας', Object.keys(cg.jail || {}).length > 0 && (r3.tAct ?? -1) >= 0 && Object.keys(cg.dayGiftAt || {}).length > 0],
          ['🏆 Τελικό τουρνουά', !!r3.cup],
        ] : []),
        ['🎰 Slot Arena (φινάλε)', !!cg.r5?.done],
        ['🔒 Lockdown & Heels (παρτίδα με TV & κινητά)', !!cg.r7?.done],
        ['🎞️ Ταινία της βραδιάς (TV)', !!cg.r8?.done], // 33.3.0
        ['🎲 Νέα 18+ παιχνίδια 6–8 (Μπουκάλα · Υποκόπτης · Αλυσίδα)', !!cg.r9?.done], // 6.3.0
        ['📒 Βιβλίο πόντων (γράφει κάθε αλλαγή)', (cg.ledgerN || 0) > 0], // 8.0.1
        ['🔒 Κλείδωμα σκορ στο τέλος', !!cg.finalLock], // 8.0.1
      ];
    })() : []),
    ...(cg ? extrasReport(cg, { bach: !!cg.bach }).map((r) => [r.label, r.ok]) : []),
    ...(cg ? r11Report(cg, live) : []), // 11.2.0 · trailer, είσοδος, Breaking news, Χρυσή ερώτηση, Γεγονός ηπείρου // 29.1.0 · τεστ, φωνή, DJ, κινητό, VIP, μοντάζ, Glam
    ...(cg?.bach ? [['👑 Η νύφη κάνει κουμάντο', (cg.bach.cmdLog || []).length > 0]] : []), // 4.0.0
    ...(cg?.bach ? [['👰 Ξεκίνημα Bachelorette', cg.bach.kick?.stage === 'done'], ['🗝️ Θησαυρός & 🚓 Κλέφτες', ['hunt', 'cops'].every((x) => (cg.bach.reh || []).includes(x))], ['🎴 Τράπουλα & 🎡 Τροχός', ['deck_event', 'deck_twist', 'deck_defense', 'deck_warrant', 'deck_heist', 'wheel_1'].every((x) => (cg.bach.reh || []).includes(x))], ['🎙️ Ανακρίσεις', ['i1', 'i6', 'i11'].every((x) => (cg.bach.reh || []).includes(x))], ['👑 Βασίλισσα & 📖 Βιβλίο', !!cg.bach.finale?.savedAt]] : []),
    ['👑 Φινάλε & στέψη', !!live?.mg?.movieWinner],
    ['🗄️ Αρχείο', run.archived === true],
  ];
  return steps;
}

// 13.4.0 · Όταν τελειώσει η πρόβα: αναφορά (διάρκεια, αποτέλεσμα, media που λείπουν για το mode) με αντιγραφή και λήψη TXT.
function RehearsalReport({ run, live }) {
  const winner = run.movie && live?.mg?.movieWinner && (live.players || []).find((p) => p.id === live.mg.movieWinner);
  const done = run.movie ? !!winner : !!(live?.rehearsalDone || live?.mg?.finishedAll);
  const endRef = useRef(0);
  const [missing, setMissing] = useState(null);
  const [pieces, setPieces] = useState(null); // 33.3.0 · ✅/❌ φωτογραφίες ανά κομμάτι της βραδιάς
  const [copied, setCopied] = useState(false);
  if (done && !endRef.current) endRef.current = Date.now();
  useEffect(() => {
    if (!done) return undefined;
    let alive = true;
    Promise.all([fetchOverrides(), listMedia().catch(() => null)])
      .then(([ov, lib]) => {
        if (!alive) return;
        const entries = buildMediaManifest(ov?.value || {}, lib);
        setMissing(missingForMode(entries, run.mode, needsAttention));
        const all = filmCheck(manifestArt(entries));
        const by = new Map();
        for (const x of all) { const g = FILM_ORDER[filmRank(x.group)] || x.group; if (!by.has(g)) by.set(g, []); by.get(g).push(x); }
        setPieces([...by.entries()].map(([g, list]) => ({ g, list, miss: list.filter((x) => !x.url) })));
      })
      .catch(() => { if (alive) setMissing([]); });
    return () => { alive = false; };
  }, [done, run.mode]);
  if (!done) return null;
  const text = buildRehearsalReport({
    modeName: `${GAME_MODES.find((m) => m.id === run.mode)?.name || run.mode}${run.kind === 'vip' ? ' · 💎 VIP' : run.kind === 'bach' ? ' · 👰 Bachelorette' : run.movie ? ' · Κανονικό' : ''}`, // 29.3.0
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
    <section className="space-y-2 rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4">
      <div className="text-[13px] font-medium text-[#7BE495]">✓ Η πρόβα ολοκληρώθηκε — αναφορά</div>
      <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-[13px] text-white/80">{missing === null ? 'Έλεγχος media…' : text}</pre>
      {pieces && (
        <div className="space-y-1 text-[13px]">
          <b>📸 Φωτογραφίες ανά κομμάτι της βραδιάς</b>
          {pieces.map((p) => (
            <details key={p.g} className={`rounded-xl px-3 py-2 ${p.miss.length ? 'bg-[#FF453A]/10' : 'bg-[#30D158]/10'}`}>
              <summary className="flex cursor-pointer items-center gap-2">
                {p.list.find((x) => x.url) && <img src={p.list.find((x) => x.url).url} alt="" className="h-8 w-14 rounded object-cover" />}
                <span>{p.miss.length ? '❌' : '✅'} {p.g} · {p.list.length - p.miss.length}/{p.list.length}</span>
              </summary>
              {p.miss.length > 0 && <div className="mt-1 text-xs opacity-80">Λείπει: {p.miss.map((x) => x.missing || x.label).join(' · ')}</div>}
            </details>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={copy} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή'}</button>
        <button type="button" onClick={download} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm font-semibold">⬇ Λήψη TXT</button>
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
  const step = !cg ? 'Το Tablet ανοίγει και ξεκινά το παιχνίδι (Γρήγορο σετ)…'
    : winner ? `🏁 Τέλος: στέφθηκε η ${winner.name}. Η πρόβα ολοκληρώθηκε.`
      : `${STATUS_LABEL[status] || status} · Πράξη ${(cg.act || 0) + 1}/${acts.length}${act?.title ? ` — ${act.title}` : ''}`;
  const pct = !cg ? 0 : winner ? 100 : Math.round((((cg.act || 0) + (status === 'finale' ? 1 : (cg.conquered || {})[cg.act || 0] ? 1 : 0.5)) / Math.max(1, acts.length + 1)) * 100);
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4">
        <div className="text-[13px] font-medium text-white/60">Τι γίνεται τώρα</div>
        <div className="text-lg font-bold">{step}</div>
        {live?.rehearsalAuto && live.rehearsalAuto.on === false && !winner && <div className="text-sm text-[#FF9F0A]">⏸ Η αυτόματη πρόβα είναι σε παύση.</div>}
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#30D158] transition-all" style={{ width: `${pct}%` }} /></div>
        {rank.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1 text-sm">
            {rank.map((p, i) => <span key={p.id} className="rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 py-1">{i === 0 ? '👑' : `${i + 1}.`} {p.name} · <b>{p.score}</b></span>)}
          </div>
        )}
      </section>
      {/* 7.1.0 · κάθε οθόνη στο πραγματικό της μέγεθος, μικραμένη για να χωρά (όχι κομμένη / στριμωγμένη) */}
      <section className="overflow-hidden rounded-2xl bg-black">
        <div className="bg-[color:var(--pg-141117,#141117)] px-3 py-1.5 text-[12px] text-white/70">📟 Tablet — τρέχει τη βραδιά (μην το κλείσεις) · 1366×1024</div>
        <ScaledFrame frameKey={tabletKey} title="Tablet πρόβας" src={`/?code=${encodeURIComponent(run.code)}`} w={1366} h={1024} />
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl bg-black">
          <div className="bg-[color:var(--pg-141117,#141117)] px-3 py-1.5 text-[12px] text-white/70">📺 TV — ό,τι βλέπουν οι καλεσμένες · 1920×1080</div>
          <ScaledFrame title="TV πρόβας" src={`/tv?code=${encodeURIComponent(run.code)}&embed=1`} w={1920} h={1080} allow="autoplay; fullscreen" />
        </section>
        <section className="overflow-hidden rounded-2xl bg-black">
          <div className="bg-[color:var(--pg-141117,#141117)] px-3 py-1.5 text-[12px] text-white/70">🖥️ TV 2 — 4 οθόνες · 1920×1080</div>
          <ScaledFrame title="TV 2 πρόβας" src={`/tv2?code=${encodeURIComponent(run.code)}`} w={1920} h={1080} allow="autoplay; fullscreen" />
        </section>
        <section className="overflow-hidden rounded-2xl bg-black">
          <div className="bg-[color:var(--pg-141117,#141117)] px-3 py-1.5 text-[12px] text-white/70">🎥 TV 3 — κάμερες & στιγμές · 1920×1080</div>
          <ScaledFrame title="TV 3 πρόβας" src={`/tv3?code=${encodeURIComponent(run.code)}`} w={1920} h={1080} allow="autoplay; fullscreen" />
        </section>
      </div>
      <section className="overflow-hidden rounded-2xl bg-black">
        <div className="bg-[color:var(--pg-141117,#141117)] px-3 py-1.5 text-[12px] text-white/70">🎛️ Control Panel · 1440×900</div>
        <ScaledFrame title="Control Panel πρόβας" src={`/control?code=${encodeURIComponent(run.code)}`} w={1440} h={900} max={0.75} />
      </section>
      {players.length > 0 && (
        <section className="rounded-2xl bg-[color:var(--pg-141117,#141117)] p-3">
          <div className="mb-2 text-[12px] text-white/70">📱 Τα κινητά όλων των παικτριών ({players.length}) · 390×844</div>
          <div className="dev-phones">
            {players.map((p) => (
              <div key={p.id} className="dev-phone">{/* 8.0.0 · κάθε κινητό μέσα σε σχήμα iPhone */}
                <div className="dev-phone__name">{p.name}</div>
                <div className="dev-phone__body"><span className="dev-phone__notch" aria-hidden="true" />
                <ScaledFrame title={`Κινητό ${p.name}`} src={`/play/preview?code=${encodeURIComponent(run.code)}&player=${encodeURIComponent(p.id)}`} w={390} h={844} max={0.75} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <RehearsalExtras run={run} live={live} />
      {(cg?.log || []).length > 0 && (
        <section className="rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4">
          <div className="mb-2 text-[13px] font-medium text-white/60">Ημερολόγιο βραδιάς (από την αρχή)</div>
          <ol className="max-h-80 space-y-0.5 overflow-auto text-[13px] text-white/80">
            {[...cg.log].reverse().map((l, i) => <li key={`${l.t}-${i}`} className="border-b border-white/5 py-1"><span className="tabular-nums text-white/40">{new Date(l.t).toLocaleTimeString('el-GR')}</span> · {l.text}</li>)}
          </ol>
        </section>
      )}
    </div>
  );
}


// 20.0.2 · Τι δοκιμάζει η πρόβα: LIVE λινκ για το κοινό, φόρμες, ερωτηματολόγια δώρου, δώρα, παπούτσια, ποινές —
// και ένα «✓» για κάθε κομμάτι της βραδιάς μόλις εμφανιστεί στην TV.
function RehearsalExtras({ run, live }) {
  const [copied, setCopied] = useState(false);
  const seen = useRef(new Set());
  const cg = live?.mg?.cg;
  const players = live?.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  if (cg) {
    const mark = (k, ok) => { if (ok) seen.current.add(k); };
    mark('board', cg.board?.rolls > 0);
    mark('wheel4', cg.wheel?.id === 4 || (cg.log || []).some((l) => /4ος Τροχός|Η Σουίτα/.test(l.text || '')));
    mark('wheel', !!cg.wheel);
    mark('trial', !!cg.trial);
    mark('dond', cg.game === 'dond');
    mark('gold', !!cg.gold);
    mark('whoq', !!cg.whoq);
    mark('gift', !!live?.giftPick || (live?.giftAwards || []).length > 0);
    mark('look', !!live?.lookVote);
    mark('duel', !!cg.duel);
    mark('finale', cg.status === 'finale');
    mark('fans', Object.keys(live?.fans || {}).length > 0);
    // 21.1.0 · v21
    mark('kick1', !!cg.kick && (cg.kick.stage >= 1 || cg.kick.stage === 'done') && !cg.kick.skipped);
    mark('kick2', !!cg.kick && (cg.kick.stage >= 2 || (cg.kick.stage === 'done' && !cg.kick.skipped)));
    mark('kick3', !!cg.kick?.s3?.chair);
    mark('kickdone', cg.kick?.stage === 'done' && !!cg.kick.s3?.freed);
    for (const g of cg.cgamesPlayed || []) seen.current.add(`g:${g.id}`);
    for (const c of cg.vcardsPlayed || []) seen.current.add(`c:${c.id}`);
    for (const d of cg.dgamesPlayed || []) seen.current.add(`d:${d.kind}`);
  }
  const v21Count = (prefix, list) => list.filter((id) => seen.current.has(`${prefix}:${id}`)).length;
  const v21 = [
    ['🚪 Το Ξεκίνημα · 3 στάδια', ['kick1', 'kick2', 'kick3', 'kickdone'].filter((k) => seen.current.has(k)).length, 4, ['Στάδιο 1', 'Στάδιο 2', 'Στάδιο 3', 'Λύσιμο'].filter((_, i) => !seen.current.has(['kick1', 'kick2', 'kick3', 'kickdone'][i]))],
    ['🎮 Παιχνίδια · σενάρια · γύροι', v21Count('g', ALL_GAMES.map((g) => g.id)), ALL_GAMES.length, ALL_GAMES.filter((g) => !seen.current.has(`g:${g.id}`)).map((g) => g.no)],
    ['🃏 Κάρτες v21', v21Count('c', BASE_V21.map((c) => c.id)), BASE_V21.length, BASE_V21.filter((c) => !seen.current.has(`c:${c.id}`)).map((c) => c.name)],
    ['📱 Ψηφιακά παιχνίδια', v21Count('d', ['roulette', 'hpanel', 'radar']), 3, [['roulette', 'Ρουλέτα'], ['hpanel', 'Πάνελ Ληστείας'], ['radar', 'Radar']].filter(([k]) => !seen.current.has(`d:${k}`)).map(([, l]) => l)],
  ];
  const items = [
    ['board', '🎲 Ταμπλό & ζάρια'], ['wheel', '🎡 Ταμπλό ποινών (ΣΤΟΠ)'], ['wheel4', '👠 4ος Τροχός — Η Σουίτα'], ['trial', '⛓️ Δοκιμασία'],
    ['dond', '💼 Deal or No Deal & Τραπεζίτης'], ['gold', '💼 Χρυσή Βαλίτσα'], ['whoq', '👠 Γυάλινο γοβάκι / Ποια από εμάς'],
    ['gift', '🎁 Δώρο · 3 κουτιά'], ['look', '👗 Το look της βραδιάς'], ['duel', '⚔️ Τελικός 2 φιναλίστ'], ['finale', '👑 Φινάλε & αφίσα'], ['fans', '❤️ Ψήφος κοινού (LIVE)'],
  ];
  const link = run.liveToken ? `${window.location.origin}/live/${run.liveToken}` : '';
  const answers = prefsSummary(players, live?.giftPrefs || {}, { bots: true });
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4">
        <div className="text-[13px] font-medium text-white/60">🔴 LIVE λινκ για το κοινό (πρόβα)</div>
        {link ? (
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-2 py-1.5 text-xs">{link}</code>
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { window.prompt('Αντέγραψε:', link); } }} className="rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-3 py-1.5 text-xs font-black text-black">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή'}</button>
            <a href={link} target="_blank" rel="noreferrer" className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-black">↗ Άνοιγμα</a>
          </div>
        ) : <p className="text-sm text-white/50">—</p>}
        <p className="text-xs text-white/50">Άνοιξέ το σε άλλο κινητό/υπολογιστή: βλέπεις ό,τι το κοινό και ψηφίζεις «❤️ Η αγαπημένη σου». Σβήνεται στο τέλος της πρόβας.</p>
        <div className="text-[13px] font-medium text-white/60">📝 Φόρμες & ερωτηματολόγια πρόβας</div>
        <p className="text-sm text-white/75">{(run.formIds || []).length} δοκιμαστικές φόρμες συμμετοχής (Admin → Αιτήσεις) · {(run.giftIds || []).length} δοκιμαστικά δώρα στη Ντουλάπα Δώρων</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-white/50"><tr><th className="pr-2">Παίκτρια</th><th className="pr-2">Νο</th><th className="pr-2">Στυλ</th><th>Τακούνι</th></tr></thead>
            <tbody>{answers.map((a) => <tr key={a.pid} className="border-t border-white/10"><td className="py-1 pr-2">{a.name}</td><td className="pr-2 font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{a.size || '—'}</td><td className="pr-2">{a.styles.join(', ') || '—'}</td><td>{a.heel || '—'}</td></tr>)}</tbody>
          </table>
        </div>
        {(live?.giftAwards || []).length > 0 && <p className="text-sm">🎁 Δόθηκαν: {(live.giftAwards || []).map((a) => `${nameOf(a.pid)} → ${a.title}`).join(' · ')}</p>}
      </div>
      <div className="space-y-2 rounded-2xl bg-[color:var(--pg-141117,#141117)] p-4">
        <div className="text-[13px] font-medium text-white/60">✓ Τι έχει ήδη δοκιμαστεί σε αυτή την πρόβα</div>
        <ul className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
          {items.map(([k, label]) => <li key={k} className={`rounded-xl px-3 py-1.5 ${seen.current.has(k) ? 'bg-[#30D158]/15 text-[#7BE495]' : 'bg-white/5 text-white/50'}`}>{seen.current.has(k) ? '✓' : '○'} {label}</li>)}
        </ul>
        <p className="text-xs text-white/45">Οι ποινές του Τροχού κληρώνονται τυχαία· η «❤️ Ψήφος κοινού» γεμίζει όταν ψηφίσεις από το LIVE λινκ.</p>
        <div className="pt-2 text-[13px] font-medium text-white/60">🆕 v21 · τι έχει παιχτεί</div>
        <ul className="space-y-1 text-sm">
          {v21.map(([label, n, total, missing]) => (
            <li key={label} className={`rounded-xl px-3 py-1.5 ${n >= total ? 'bg-[#30D158]/15 text-[#7BE495]' : 'bg-white/5 text-white/70'}`}>
              <div className="flex justify-between gap-2"><span>{n >= total ? '✓' : '○'} {label}</span><b>{n}/{total}</b></div>
              {n < total && missing.length > 0 && <div className="mt-0.5 text-[11px] text-white/45">Μένουν: {missing.slice(0, 12).join(' · ')}{missing.length > 12 ? ` +${missing.length - 12}` : ''}</div>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// 5.0 · Πρόβα = εικόνα 4: εικονικά κινητά, δοκιμή Τροχού, λίστα ετοιμότητας με ποσοστό, κάρτες Lounge «Στην TV», «Έτοιμο για βραδιά».
function RehearsalDeck({ run, live, clock, onArm }) {
  const [msg, setMsg] = useState('');
  const [wheel, setWheel] = useState(2);
  const [force, setForce] = useState('');
  const toggleBot = async (pid) => {
    const list = (live?.players || []).map((p) => (p.id === pid ? { ...p, botOff: !p.botOff } : p));
    try { await appApi.entities.GameSession.update(run.id, { statePatch: { players: list } }); setMsg('✓ Κινητό'); } catch (e) { setMsg(`⚠️ ${e.message || 'Δεν άλλαξε'}`); }
  };
  const cg = live?.mg?.cg;
  const players = live?.players || [];
  const steps = checklistSteps(run, live);
  const ok = steps.filter(([, v]) => v).length;
  const pct = steps.length ? Math.round((100 * ok) / steps.length) : 0;
  const votes = cg?.votes;
  const ballots = votes?.ballots || {};
  const yes = Object.values(ballots).length;
  const host = async (action, arg = {}, label = '') => {
    try { await request('POST', '/api/entities/host-cmd', { sessionCode: run.code, action, arg }); setMsg(`✓ ${label || action}`); } catch (e) { setMsg(`⚠️ ${e.message || 'Δεν στάλθηκε'}`); }
  };
  const box = 'rounded-2xl border border-white/10 bg-[color:var(--a2-panel)] p-3';
  const btn = 'rounded-xl border border-white/15 bg-[color:var(--a2-panel-2)] px-3 py-2 text-sm font-semibold disabled:opacity-40';
  const last = cg?.wheel ? `${cg.wheel.id ? `Τροχός ${cg.wheel.id}` : 'Τροχός'}${cg.wheel.item?.title ? ` · ${cg.wheel.item.title}` : ''}` : '—';
  return (
    <section className="space-y-3 rounded-3xl border border-white/10 bg-[color:var(--a2-panel)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <div className="text-2xl font-black text-[color:var(--pg-f2c14e,#F2C14E)]">DEAL OF TEMPATIONS</div>
          <div className="mt-1 inline-block rounded-md border border-[color:color-mix(in_srgb,var(--pg-f2c14e,#F2C14E)_60%,transparent)] px-2 py-0.5 text-[11px] font-bold tracking-widest text-[color:var(--pg-f2c14e,#F2C14E)]">ΠΡΟΒΑ · ΔΟΚΙΜΑΣΤΙΚΗ ΒΡΑΔΙΑ</div>
        </div>
        <div className="text-center"><div className="text-[11px] tracking-widest text-white/50">ΧΡΟΝΟΣ ΠΡΟΒΑΣ</div><div className="text-2xl font-black tabular-nums">{clock}</div></div>
        <div className="text-center"><div className="text-[11px] tracking-widest text-white/50">ΕΙΚΟΝΙΚΑ ΚΙΝΗΤΑ</div><div className="text-2xl font-black">{players.length}</div></div>
        <div className="text-center"><div className="text-[11px] tracking-widest text-white/50">ΚΩΔΙΚΟΣ</div><div className="text-xl font-black tracking-[0.2em]">{run.code}</div></div>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="space-y-3">
          <div className={box}>
            <div className="text-sm font-black tracking-wide">📱 ΕΙΚΟΝΙΚΑ ΚΙΝΗΤΑ</div>
            <div className="mb-2 text-[11px] text-white/50">{players.length} εικονικές παίκτριες</div>
            <div className="space-y-2">
              {players.map((p) => (
                <div key={p.id} className="rounded-xl border border-white/10 bg-black/20 p-2">
                  <div className="flex items-center justify-between"><b className="text-sm">{p.name}</b><button type="button" onClick={() => toggleBot(p.id)} className={`rounded-full px-2 text-[11px] font-bold ${p.botOff ? 'bg-white/15' : 'bg-[color:var(--pg-7c3aed,#7c3aed)]'}`}>{p.botOff ? 'OFF' : 'ON'}</button></div>
                  <div className={`text-[11px] ${p.botOff ? 'text-[#FF9F0A]' : 'text-[#30D158]'}`}>{p.botOff ? '● Δεν απαντά (δοκιμή)' : '● Συνδεδεμένη'}</div>
                  <div className="mt-1 rounded-lg border border-white/10 bg-[color:var(--a2-panel-2)] py-1 text-center text-[12px]">[ ΨΗΦΟΣ: {ballots[p.id] ? String(players.find((x) => x.id === ballots[p.id])?.name || ballots[p.id]) : '—'} ]</div>
                </div>
              ))}
            </div>
          </div>
          <div className={box}>
            <div className="text-sm font-black tracking-wide">🗳️ ΨΗΦΟΦΟΡΙΑ ΤΩΡΑ</div>
            <div className="text-[11px] text-white/50">{votes?.open ? votes.q : 'Καμία ανοιχτή ψηφοφορία'}</div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gradient-to-r from-[color:var(--pg-7c3aed,#7c3aed)] to-[#30D158]" style={{ width: `${players.length ? Math.round((100 * yes) / players.length) : 0}%` }} /></div>
            <div className="mt-1 text-[12px] text-white/70">Ψήφισαν: {yes}/{players.length}</div>
          </div>
        </div>
        <div className="space-y-3">
          <div className={box}>
            <div className="text-sm font-black tracking-wide">🎡 ΔΟΚΙΜΗ ΤΡΟΧΟΥ</div>
            <div className="mt-2 grid grid-cols-4 gap-1">{[1, 2, 3, 4].map((w) => <button key={w} type="button" className={`${btn} ${wheel === w ? 'border-[color:var(--pg-7c3aed,#7c3aed)] text-white' : ''}`} onClick={() => { setWheel(w); setForce(''); }}>Τροχός {w}</button>)}</div>
            <select aria-label="Πού να πέσει" value={force} onChange={(e) => setForce(e.target.value)} className="mt-2 w-full rounded-xl border border-white/15 bg-[color:var(--a2-panel-2)] px-2 py-2 text-sm">
              <option value="">Πέσε: τυχαία</option>
              {(WHEELS.find((x) => x.id === wheel)?.items || []).map((it) => <option key={it.id} value={it.id}>Πέσε: {it.title || it.label || it.id}</option>)}
            </select>
            <button type="button" className="mt-2 w-full rounded-xl bg-[color:var(--pg-7c3aed,#7c3aed)] px-3 py-2 text-sm font-black disabled:opacity-40" disabled={cg?.status !== 'active'} onClick={() => host('wheel', { opt: wheel, ...(force ? { key: force } : {}) }, `🎡 Τροχός ${wheel}`)}>🎡 ΓΥΡΙΣΕ ΤΟΝ ΤΡΟΧΟ {wheel}</button>
            {cg?.status !== 'active' && <div className="mt-1 text-[11px] text-white/50">Ο Τροχός γυρίζει μόνο σε ενεργή πράξη.</div>}
            <div className="mt-2 rounded-lg border border-[#30D158]/40 bg-[#30D158]/10 px-2 py-1 text-[12px] text-[#7BE495]">ΤΕΛΕΥΤΑΙΟΣ: {last}</div>
          </div>
          <div className={box}>
            <div className="flex items-center justify-between"><span className="text-sm font-black tracking-wide">✅ ΛΙΣΤΑ ΕΤΟΙΜΟΤΗΤΑΣ</span><b className="text-sm text-[#30D158]">{pct}% ({ok}/{steps.length})</b></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[color:var(--pg-7c3aed,#7c3aed)]" style={{ width: `${pct}%` }} /></div>
            <ul className="mt-2 max-h-72 space-y-1 overflow-auto text-[13px]">
              {steps.map(([label, v]) => <li key={label} className={`rounded-lg px-2 py-1 ${v ? 'text-white' : 'text-white/50'}`}>{v ? '☑' : '☐'} {label}</li>)}
            </ul>
          </div>
        </div>
        <div className={box}>
          <div className="text-sm font-black tracking-wide">🛋️ ΚΑΡΤΕΣ LOUNGE (ΔΙΑΛΕΙΜΜΑ)</div>
          <div className="mb-2 text-[11px] text-white/50">Φαίνονται στην TV και στα κινητά στο Διάλειμμα.</div>
          <button type="button" className={`${btn} mb-2 w-full`} onClick={() => host('standby', {}, '⏸ Διάλειμμα')}>{cg?.status === 'standby' ? '▶ Τέλος διαλείμματος' : '⏸ Διάλειμμα'}</button>
          <div className="max-h-[520px] space-y-2 overflow-auto">
            {LOUNGE_CARDS.map((c, i) => (
              <div key={c.text} className={`rounded-xl border p-2 ${cg?.loungePick?.card === i ? 'border-[color:var(--pg-7c3aed,#7c3aed)] bg-[color:color-mix(in_srgb,var(--pg-7c3aed,#7c3aed)_15%,transparent)]' : 'border-white/10 bg-black/20'}`}>
                <div className="text-[13px] font-black">{c.icon} {c.kind.toLocaleUpperCase('el')}</div>
                <div className="text-[13px] text-white/80">{c.text}</div>
                <button type="button" className={`${btn} mt-1 w-full`} disabled={cg?.status !== 'standby'} onClick={() => host('lounge', { opt: i }, `🛋️ ${c.text}`)}>ΣΤΗΝ TV &amp; ΚΙΝΗΤΑ</button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-[12px]">
        <span className="text-white/60">{msg || 'Οι εντολές πάνε στο Tablet της πρόβας όπως από το κινητό της διοργανώτριας.'}</span>
        <button type="button" className="rounded-xl bg-[color:var(--pg-7c3aed,#7c3aed)] px-4 py-2 text-sm font-black" onClick={onArm}>✅ ΕΤΟΙΜΟ ΓΙΑ ΤΗΝ ΑΛΗΘΙΝΗ ΒΡΑΔΙΑ</button>
      </div>
    </section>
  );
}

