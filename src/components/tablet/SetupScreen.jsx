import {initTower} from '@/tower/core';
import {movieArt} from '@/lib/movieArt';
import '@/tower/tower.css';
import React, { useState, useEffect, useRef } from 'react';
import { VIDEOS_OFF } from '@/data/lightMedia'; // χωρίς βίντεο
import { appApi, request } from '@/api/apiClient';
import { GAME_MODES, PLAYABLE_MODES, FOOTWEAR_LEVELS, TOENAIL_PERKS } from '@/data/gameConfig';
import { createInitialState, generateSessionCode } from '@/lib/gameLogic';
import { isNewMode, modeMeta, MODE_MEDIA_SECTIONS } from '@/data/modes/modeRegistry';
import { eligible, buildRoster, modeCounts, nameKey } from '@/lib/intakeRoster';
import { MODE_COVERS, MODE_MEDIA, videosFor } from '@/data/brandArt';
import { api as bookingApi } from '@/site23/store'; // 26.0.0 · Βραδιά από κράτηση
import { FORMATS } from '@/data/modes/campaignContent';
import { fetchOverrides } from '@/lib/media';
import { seasonOf } from '@/lib/season';
// 15.8.0 · παλιές αιτήσεις με αγγλικό χρώμα νυχιών → ελληνικά στην οθόνη
const NAIL_GR = { Red: 'Κόκκινο', Pink: 'Ροζ', White: 'Λευκό', Black: 'Μαύρο', Nude: 'Nude', French: 'Γαλλικό', Blue: 'Μπλε', Purple: 'Μωβ', Green: 'Πράσινο', Orange: 'Πορτοκαλί', Gold: 'Χρυσό', Silver: 'Ασημί', None: 'Χωρίς' };

const SHOE_TO_LEVEL = { boots: 3, sneakers: 2, sandals: 1, barefoot: 0 };
const SHOE_LABEL = { boots: 'Μπότες', sneakers: 'Αθλητικά', sandals: 'Σανδάλια', barefoot: 'Ξυπόλυτη' };
const playerLimits = (modeId) => {
  const meta = isNewMode(modeId) ? modeMeta(modeId) : null;
  if (meta) return { min: meta.min, max: meta.max };
  return modeId === 'arrest_heist' ? { min: 4, max: 10 } : { min: 2, max: 6 };
};

const ACTIVE_MODE_IDS = new Set(GAME_MODES.map((m) => m.id));

// Στοιχεία από τη φόρμα που χρειάζεται το παιχνίδι.
function playerFromRow(row, index) {
  const i = row.item || {};
  return {
    name: row.name, intakeId: row.source === 'PlayerIntake' ? row.id : null,
    footwearLevel: SHOE_TO_LEVEL[i.shoeType] ?? 2,
    toenailPerk: TOENAIL_PERKS[index % TOENAIL_PERKS.length].id,
    slipperType: i.slipperType || '', nailColor: i.nailColor || 'Pink', pajamaStyle: i.pajamaStyle || '',
    bringsOwnSlippers: i.bringsOwnSlippers ?? true, hasFlipFlops: i.hasFlipFlops ?? true,
    ...(i.footSensitivity ? { footSensitivity: Number(i.footSensitivity) } : {}), ...(i.ticklish ? { ticklish: Number(i.ticklish) } : {}), // 26.0.0 · από τη φόρμα στη βραδιά
    ...(i.vipProfile ? { vipProfile: i.vipProfile } : {}),
    ...(i.movieProfile ? { movieProfile: i.movieProfile } : {}),
    formInfo: [i.shoeType && `👟 ${SHOE_LABEL[i.shoeType] || i.shoeType}`, i.nailColor && `💅 ${NAIL_GR[i.nailColor] || i.nailColor}`, i.slipperType && `🩴 ${i.slipperType}`, i.alcoholFree === true && '🚫🍸 χωρίς αλκοόλ', i.boundaries && `⚠️ ${String(i.boundaries).slice(0, 60)}`].filter(Boolean),
  };
}


export default function SetupScreen({ onStart }) {
  const [tower,setTower]=useState(new URLSearchParams(location.search).get('new')==='tower');
  const [rides,setRides]=useState(6), [extras,setExtras]=useState(true);
  const [mode, setMode] = useState('deal_movie'); // 15.0.0 · ξεκινά πάντα η Ταινία
  const scopeRef = useRef(0);
  const [rosterReady,setRosterReady] = useState(false);
  const [starting,setStarting] = useState(false);
  const busy = useRef(false);
  const bookingRef = useRef(''); // 26.0.0
  const groupSeen = useRef(new Set()); // όσες της παρέας έχουν ήδη μπει μία φορά (όποια έβγαλες με το χέρι δεν ξαναμπαίνει)
  const modeRef = useRef(mode);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  const [safeWord, setSafeWord] = useState('');
  const [safeWordConfirmed, setSafeWordConfirmed] = useState(false);
  const [players, setPlayers] = useState([
    { name: '', footwearLevel: 2, toenailPerk: 'red' },
    { name: '', footwearLevel: 2, toenailPerk: 'pink' },
  ]);
  const [pendingIntakes, setPendingIntakes] = useState([]);
  const [approvalMessage, setApprovalMessage] = useState('');
  const [roster, setRoster] = useState([]);
  // 26.0.0 · Βραδιά από κράτηση: μόνο οι φόρμες της παρέας, προεπιλεγμένες· διάρκεια από την κράτηση (αλλάζει με το χέρι).
  const [bookings, setBookings] = useState([]);
  const [booking, setBooking] = useState('');
  const [fmt, setFmt] = useState('');
  const [season, setSeason] = useState('winter');
  const loadBookings = () => bookingApi.bookings().then((r) => setBookings((r?.bookings || []).filter((b) => !['cancelled', 'done'].includes(b.status)).sort((a, b) => String(a.date).localeCompare(String(b.date))))).catch(() => {});
  useEffect(() => {
    fetchOverrides().then((r) => setSeason(seasonOf(r?.value || {}))).catch(() => {});
  }, []);
  const bk = bookings.find((b) => b.id === booking) || null;
  const formatOfBooking = (b) => (['h48', 'h72'].includes(b?.kind) ? b.kind : b?.days >= 3 ? 'h72' : b?.days === 2 ? 'h48' : 'quick');
  const labelOfBooking = (b) => ((b?.kind || b?.experience) === 'tower' ? 'The Black Tower' : FORMATS[formatOfBooking(b)]?.label || '');
  const inGroup = (row) => !booking || row.item?.groupCode === booking;

  const loadIntakes = async () => {
    loadBookings(); // «Χ από Υ φόρμες» και ✓/⏳ μένουν ενημερωμένα
    const turn=++scopeRef.current;
    const scope={};
    try {
      const [classicRes, pajamaRes, vipRes] = await Promise.all([
        appApi.entities.PlayerIntake.filter(scope, { sort: '-created_date', limit: 1000 }),
        appApi.entities.PajamaIntake.filter(scope, { sort: '-created_date', limit: 1000 }),
        appApi.entities.VIPInvitationSubmission.filter(scope, { sort: '-created_date', limit: 1000 }),
      ]);
      if(turn!==scopeRef.current)return;
      const allPajama=eligible(pajamaRes.items);
      const classic=eligible(classicRes.items).filter(i=>!i.sourceIntakeId || i.approved);
      const pending = [
        ...classic.filter((item) => item.approved !== true).map((item) => ({ ...item, sourceEntity: 'PlayerIntake', modeIds: item.preferredModes?.length ? item.preferredModes : [item.vipGameMode || item.gameMode || 'classic'] })),
        ...allPajama.filter((item) => item.approved !== true).map((item) => ({ ...item, sourceEntity: 'PajamaIntake', modeIds: item.preferredModes?.length ? item.preferredModes : ['pajama'] })),
        ...eligible(vipRes.items).filter((item) => item.approved !== true && item.approvalStatus !== 'rejected').map((item) => ({ ...item, sourceEntity: 'VIPInvitationSubmission', modeIds: [item.gameMode || 'classic'] })),
      ].sort((a, b) => new Date(b.created_date || b.submittedAt || 0) - new Date(a.created_date || a.submittedAt || 0));
      setPendingIntakes(pending);
      const builtRoster = buildRoster({ player: classic, pajama: allPajama.filter(i=>!i.approved), vip: eligible(vipRes.items).filter((item) => item.approved !== true) });
      const usedNames=new Set();
      for(const row of builtRoster.filter(r=>r.approved)){
        const original=row.name;
        let n=1;
        while(usedNames.has(nameKey(row.name))) row.name=original+' ('+(++n)+')';
        usedNames.add(nameKey(row.name));
      }
      setRoster(builtRoster);
      setRosterReady(true);

      seedPlayers(modeRef.current, builtRoster, { keepTyped: true });
      if (bookingRef.current) addGroup(bookingRef.current, builtRoster);
    } catch (e) {
      if(turn!==scopeRef.current)return;
      setRosterReady(false); setApprovalMessage('Δεν φορτώθηκαν οι συμμετοχές. Πάτησε Ανανέωση φορμών.');
      console.error('Intake load error', e);
    }
  };

  useEffect(() => {
    loadIntakes();
    return ()=>{++scopeRef.current;};
  }, []);

  useEffect(() => {
    const refresh = () => loadIntakes();
    const offPlayers = appApi.entities.PlayerIntake.subscribe(refresh);
    const offPajama = appApi.entities.PajamaIntake.subscribe(refresh);
    const offVip = appApi.entities.VIPInvitationSubmission.subscribe(refresh);
    return () => { offPlayers?.(); offPajama?.();  offVip?.(); };
  }, []);



  const selectedMode = tower ? {...GAME_MODES.find(m=>m.id===mode),name:'THE BLACK TOWER',icon:'◆',desc:'4 όροφοι · 120 κάρτες · '+rides+' διαδρομές · Reception'} : GAME_MODES.find((m) => m.id === mode) || GAME_MODES[0];
  const newMode = isNewMode(mode) ? modeMeta(mode) : null;
  const { min: minPlayers, max: maxPlayers } = playerLimits(mode);
  const counts = modeCounts(roster);
  const countFor = (id) => counts.find((row) => row.id === id) || { approved: [], pending: [] };
  const totalFilled = new Set(roster.map((row) => nameKey(row.name))).size;
  const totalApproved = new Set(roster.filter((row) => row.approved).map((row) => nameKey(row.name))).size;
  const isEngine = selectedMode.kind === 'engine';

  // Γεμίζει τις παίκτριες με τις εγκεκριμένες του mode, μαζί με τα στοιχεία της φόρμας τους.
  function seedPlayers(modeId, rows = roster, { keepTyped = false } = {}) {
    const { min, max } = playerLimits(modeId);
    setPlayers((previous) => {
      const next = keepTyped ? previous.filter(p=>!p.intakeId || rows.some(r=>r.approved && r.modes.includes(modeId) && playerFromRow(r,0).intakeId===p.intakeId)).slice(0,max) : [];
      while (next.length < min) next.push({ name: '', footwearLevel: 2, toenailPerk: TOENAIL_PERKS[next.length % TOENAIL_PERKS.length].id });
      return next;
    });
  }

  // 26.0.0 · Διάλεξε κράτηση → οι εγκεκριμένες φόρμες της παρέας μπαίνουν μόνες τους ως παίκτριες.
  function groupRows(code, rows) {
    const seen = new Set();
    return rows.filter((r) => { const k = nameKey(r.name); if (!r.approved || r.item?.groupCode !== code || !r.modes.includes(modeRef.current) || seen.has(k)) return false; seen.add(k); return true; });
  }
  function pickGroup(code, rows = roster) {
    const { min, max } = playerLimits(modeRef.current);
    const own = groupRows(code, rows);
    groupSeen.current = new Set(own.map((r) => r.id));
    const list = own.slice(0, max).map((r, i) => playerFromRow(r, i));
    while (list.length < min) list.push({ name: '', footwearLevel: 2, toenailPerk: TOENAIL_PERKS[list.length % TOENAIL_PERKS.length].id });
    setPlayers(list);
  }
  // Νέα έγκριση / ανανέωση: προστίθενται μόνο οι καινούργιες της παρέας, ό,τι άλλαξες με το χέρι μένει.
  function addGroup(code, rows) {
    const { max } = playerLimits(modeRef.current);
    const fresh = groupRows(code, rows).filter((r) => !groupSeen.current.has(r.id));
    fresh.forEach((r) => groupSeen.current.add(r.id));
    if (!fresh.length) return;
    setPlayers((previous) => {
      const next = [...previous];
      for (const r of fresh) {
        if (next.some((p) => nameKey(p.name) === nameKey(r.name))) continue;
        const empty = next.findIndex((p) => !p.name.trim());
        if (empty >= 0) next[empty] = playerFromRow(r, empty); else if (next.length < max) next.push(playerFromRow(r, next.length));
      }
      return next;
    });
  }
  function chooseBooking(code) {
    bookingRef.current = code; setBooking(code);
    const b = bookings.find((x) => x.id === code);
    setFmt(b ? formatOfBooking(b) : '');
    if (code) pickGroup(code); else seedPlayers(modeRef.current);
  }

  function handleModeChange(m) {
    modeRef.current = m.id;
    setMode(m.id);
    if (bookingRef.current) pickGroup(bookingRef.current); else seedPlayers(m.id);
  }

  function addPlayer(name = '') {
    if (players.length >= maxPlayers && (!name || players.every(p=>p.name.trim()))) return;
    const emptyIndex = players.findIndex((p) => !p.name.trim());
    const row = name ? roster.find((r) => r.approved && inGroup(r) && nameKey(r.name) === nameKey(name) && r.modes.includes(mode)) || roster.find((r) => r.approved && nameKey(r.name) === nameKey(name) && r.modes.includes(mode)) : null;
    const entry = row ? playerFromRow(row, players.length) : { name, footwearLevel: 2, toenailPerk: TOENAIL_PERKS[players.length % TOENAIL_PERKS.length].id };
    if (name && emptyIndex >= 0) setPlayers(players.map((p, i) => (i === emptyIndex ? entry : p)));
    else setPlayers([...players, entry]);
  }

  function removePlayer(idx) {
    if (players.length > minPlayers) setPlayers(players.filter((_, i) => i !== idx));
    else setPlayers(players.map((p, i) => (i === idx ? { name: '', footwearLevel: 2, toenailPerk: p.toenailPerk } : p)));
  }

  function updatePlayer(idx, field, value) {
    setPlayers(players.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  }

  async function approveIntake(item) {
    setApprovalMessage('');
    try {
      await request('POST', `/api/entities/intake-approvals/${item.sourceEntity}/${encodeURIComponent(item.id)}`, {});
      setApprovalMessage(`Η συμμετοχή της ${item.name || 'παίκτριας'} εγκρίθηκε.`);
      await loadIntakes();
    } catch (error) {
      setApprovalMessage(error.message || 'Η έγκριση απέτυχε.');
    }
  }

  const named = players.filter((p) => p.name.trim());
  const uniqueNames = new Set(named.map(p=>nameKey(p.name))).size===named.length;
  const canStart = !starting && uniqueNames && rosterReady && named.length >= minPlayers && safeWord.trim().length >= 2 && safeWordConfirmed;

  async function handleStart() {
    if (!canStart || busy.current) return;
    busy.current=true;setStarting(true);setApprovalMessage('');
    try {
    // Η διάρκεια ακολουθεί το mode (ψηφιακά) — δεν εμφανίζεται πλέον στο Setup.
    const durationMinutes=newMode?.minutes || 300;
    const valid = named.map(({ formInfo: _formInfo, ...player }) => player);
    const state = { ...createInitialState(mode, 'standard', valid), ...(booking && !tower && fmt && FORMATS[fmt] ? { eventFormat: fmt, booking } : {}), gameDurationMinutes: durationMinutes, /* 26.0.0 · από την κράτηση */ gameStartedAt: Date.now(), gamePausedMs: 0, gamePausedAt: null, safetyProfile: { safeWord: safeWord.trim(), confirmedAt: Date.now() } };
    if(tower){
      state.tower=initTower(state.players,rides,extras);
      state.stage=1;state.gameDurationMinutes=0;
      state.mg={scores:state.tower.chips};
    }
    const participantRefs=Object.fromEntries(state.players.map((p,i)=>[p.id,named[i].intakeId||null]));
    await onStart({ participantRefs, sessionCode: generateSessionCode(), mode, duration: String(durationMinutes), intensity: 'standard', stage: state.stage, state });
    } catch(err) {
      setApprovalMessage(err.message || 'Δεν ξεκίνησε η παρτίδα.');
      window.scrollTo({top:0,behavior:'smooth'});
    } finally {busy.current=false;setStarting(false);}
  }

  const media = MODE_MEDIA[mode] || {};
  const heroSrc = tower ? movieArt('bt_lift_tv') : media.hero || media.cover || MODE_COVERS[`modeCover_${mode}`] || '';
  // Λωρίδα «Ενότητες»: μόνο όσες έχουν φωτογραφία (έως 12, χωρίς διπλές). Πριν έδειχνε και τις 324 θέσεις της Ταινίας
  // ως σκέτους αριθμούς (94, 95 … 163) όταν έλειπε η φωτογραφία.
  const sections = (media.sections?.length ? media.sections : (MODE_MEDIA_SECTIONS[mode] || []))
    .filter((item, i, all) => item?.image && !/\.(mp4|mov|m4v|webm)(\?|#|$)/i.test(item.image) && all.findIndex((x) => x?.image === item.image) === i)
    .slice(0, 12);
  const modeVideos = tower ? [] : [media.trailer, ...videosFor(mode)].filter(Boolean);
  const current = countFor(mode);
  const groupApproved = [...new Map(roster.filter((r) => r.approved && booking && r.item?.groupCode === booking && r.modes.includes(mode)).map((r) => [nameKey(r.name), r.name])).values()]; // 26.0.0
  const notInGame = (booking ? groupApproved : current.approved).filter((name) => !named.some((p) => nameKey(p.name) === nameKey(name)));
  const shownPending = booking ? pendingIntakes.filter((i) => i.groupCode === booking) : pendingIntakes;
  const step = !named.length || named.length < minPlayers ? 2 : !canStart ? 3 : 4;

  const ModeCard = ({ m }) => {
    const c = countFor(m.id);
    const on = !tower && mode === m.id;
    const cover = MODE_MEDIA[m.id]?.cover || MODE_COVERS[`modeCover_${m.id}`];
    return (
      <button type="button" onClick={() => {setTower(false);handleModeChange(m)}} aria-pressed={on}
        className={`dot-lobby-card group relative overflow-hidden text-left ${on ? 'is-on' : ''}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-[#2a2112] to-black" />
        {cover && <img src={cover} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-4">
          <div className="text-2xl">{m.icon}</div>
          <div className="mt-1 text-lg font-bold leading-tight text-white">{m.name}</div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full bg-[#30D158]/20 px-2 py-0.5 text-[#7BE495]">✓ {c.approved.length}</span>
            {c.pending.length > 0 && <span className="rounded-full bg-white/10 px-2 py-0.5 text-white/70">⏳ {c.pending.length}</span>}
          </div>
        </div>
        {on && <div className="absolute right-3 top-3 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-2.5 py-1 text-[11px] font-black text-black">ΕΠΙΛΟΓΗ</div>}
      </button>
    );
  };

  const StepTitle = ({ n, title, done }) => (
    <div className="mb-3 flex items-center gap-3">
      <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${done ? 'bg-[#30D158] text-black' : 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black'}`}>{done ? '✓' : n}</span>
      <h2 className="text-xl font-bold tracking-tight text-white">{title}</h2>
    </div>
  );

  return (
    <div className="dot-lobby min-h-screen bg-black pb-36 text-[#F5F1E8]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black px-4 py-3"> {/* 24.0.1 · συμπαγής: δεν φαίνονται γράμματα από πίσω */}
        <div className="mx-auto flex max-w-6xl items-center gap-2 sm:gap-3">
          <div className="mr-auto min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]">DEAL OF TEMPATIONS</div>
            <div className="text-lg font-bold">Νέα βραδιά</div>
          </div>
          <button type="button" onClick={loadIntakes} className="h-11 shrink-0 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-sm font-semibold sm:px-4" aria-label="Ανανέωση φορμών">↻<span className="hidden sm:inline"> Φόρμες</span></button>
        </div>
        <ol className="mx-auto mt-3 grid max-w-6xl grid-cols-4 gap-2 text-[11px] font-semibold" aria-label="Βήματα">
          {['Παιχνίδι', 'Παίκτριες', 'Ασφάλεια', 'Έναρξη'].map((label, i) => (
            <li key={label} className={`truncate rounded-full px-2 py-1.5 text-center sm:px-3 ${i + 1 < step ? 'bg-[#30D158]/20 text-[#7BE495]' : i + 1 === step ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/5 text-white/45'}`}><span className="hidden sm:inline">{i + 1}. </span>{label}</li>
          ))}
        </ol>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-5">
        <section className="grid grid-cols-3 gap-3" aria-label="Σύνοψη φορμών">
          {[{ label: 'Συμπλήρωσαν φόρμα', value: totalFilled }, { label: 'Εγκεκριμένες', value: totalApproved }, { label: 'Σε αναμονή', value: pendingIntakes.length }].map((item) => (
            <div key={item.label} className="rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4"><div className="text-3xl font-bold tabular-nums text-white">{item.value}</div><div className="text-xs text-white/55">{item.label}</div></div>
          ))}
        </section>

        {shownPending.length > 0 && (
          <section className="rounded-3xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[color:var(--pg-17140c,#17140C)] p-4">
            <div className="mb-2 flex items-center justify-between"><h2 className="text-base font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">Αιτήσεις για έγκριση{booking ? ' · της παρέας' : ''}</h2><span className="text-xs text-white/55">{shownPending.length}</span></div>
            <div className="grid gap-2 sm:grid-cols-2">
              {shownPending.map((item) => (
                <div key={`${item.sourceEntity}-${item.id}`} className="flex items-center justify-between gap-2 rounded-2xl bg-black/40 p-3">
                  <div className="min-w-0"><div className="truncate font-semibold">{item.name || item.displayName || 'Χωρίς όνομα'}</div><div className="truncate text-[11px] text-white/55">{item.modeIds.some((id) => ACTIVE_MODE_IDS.has(id)) ? '🎬 DEAL OF TEMPATIONS' : 'Χωρίς επιλογή'}</div></div>
                  <button type="button" onClick={() => approveIntake(item)} className="h-10 shrink-0 rounded-full bg-[#30D158] px-4 text-sm font-bold text-black">Έγκριση</button>
                </div>
              ))}
            </div>
          </section>
        )}
        {approvalMessage && <p className="rounded-2xl bg-[color:var(--pg-141117,#141117)] p-3 text-sm" role="status">{approvalMessage}</p>}

        {/* 26.0.0 · Βραδιά από κράτηση */}
        {!tower && bookings.length > 0 && (
          <section className="rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4 space-y-3" aria-label="Κράτηση">
            <div className="flex items-center justify-between gap-2"><h2 className="text-base font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">📅 Βραδιά από κράτηση</h2>{booking && <button type="button" className="h-9 rounded-full bg-white/10 px-3 text-xs font-semibold" onClick={() => chooseBooking('')}>Χωρίς κράτηση</button>}</div>
            <select className="h-12 w-full rounded-2xl bg-black/50 px-3 text-sm" value={booking} onChange={(e) => chooseBooking(e.target.value)} aria-label="Κράτηση">
              <option value="">— Χωρίς κράτηση (όλες οι φόρμες) —</option>
              {bookings.map((b) => <option key={b.id} value={b.id}>{b.id} · {b.date} · {b.leader?.name || ''} · {labelOfBooking(b)}{b.edition === 'summer' ? ' · ☀️' : ''} · {(b.intakes || []).length}/{b.size}</option>)}
            </select>
            {bk && <>
              <p className="text-sm text-white/75"><b>{bk.experienceName || bk.experience}</b> · {bk.date}{bk.days > 1 ? ` · ${bk.days} μέρες` : ''} · φόρμες <b className={(bk.intakes || []).length >= bk.size ? 'text-[#7BE495]' : 'text-[#FF9F0A]'}>{(bk.intakes || []).length} από {bk.size}</b>{(bk.intakes || []).length < bk.size ? ` · λείπουν ${bk.size - (bk.intakes || []).length}` : ''}</p>
              {(bk.intakes || []).length > 0 && <div className="flex flex-wrap gap-1.5 text-xs">{bk.intakes.map((x) => <span key={x.id} className={`rounded-full px-2 py-1 ${x.approved ? 'bg-[#30D158]/15 text-[#7BE495]' : 'bg-white/10 text-white/70'}`}>{x.approved ? '✓' : '⏳'} {x.name}</span>)}</div>}
              <div className="flex flex-wrap items-center gap-2 text-sm"><span className="text-white/60">Διάρκεια:</span>{['quick', 'h48', 'h72'].filter((id) => FORMATS[id]).map((id) => <button key={id} type="button" aria-pressed={fmt === id} onClick={() => setFmt(id)} className={`h-9 rounded-full px-3 text-xs font-bold ${fmt === id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{FORMATS[id].label}{id === formatOfBooking(bk) ? ' · κράτηση' : ''}</button>)}</div>
              {groupApproved.length > maxPlayers && <p className="rounded-2xl bg-[#FF9F0A]/15 px-3 py-2 text-sm text-[#FFD08A]">Η παρέα έχει {groupApproved.length} εγκεκριμένες φόρμες, το παιχνίδι παίρνει έως {maxPlayers}. Μπήκαν οι πρώτες {maxPlayers}· άλλαξέ τες από τη λίστα παρακάτω.</p>}
              {(bk.edition === 'summer') !== (season === 'summer') && <p className="rounded-2xl bg-[#FF9F0A]/15 px-3 py-2 text-sm text-[#FFD08A]">{bk.edition === 'summer' ? '☀️ Η κράτηση είναι Summer Edition, η εφαρμογή είναι σε ❄️.' : '❄️ Η κράτηση είναι κανονική, η εφαρμογή είναι σε ☀️.'} Η εποχή αλλάζει μόνο με το χέρι: Admin → Φωτογραφίες → ☀️ Καλοκαιρινές → «☀️ Εποχή».</p>}
            </>}
          </section>
        )}

        <section>
          <StepTitle n={1} title="Διάλεξε παιχνίδι" done />
          {/* 15.0.0 · Μία κεντρική εμπειρία: η Ταινία. Τα πρώην modes είναι οι 5 ήπειροί της (ίδιοι κανόνες, κάρτες, media). */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{PLAYABLE_MODES.map((m) => <ModeCard key={m.id} m={m} />)}
          <button type="button" className="bt-choice" aria-pressed={tower} onClick={()=>setTower(true)}><small>−1　 0　 1　 R</small><strong>THE BLACK TOWER</strong><span>4 όροφοι · 120 κάρτες · Black Chips</span></button></div>
          {tower&&<div className="bt bt-tools"><label>Διαδρομές <select value={rides} onChange={e=>setRides(+e.target.value)}>{[6,7,8].map(x=><option key={x}>{x}</option>)}</select></label><label><input type="checkbox" checked={extras} onChange={e=>setExtras(e.target.checked)}/> Μυστικές ανατροπές</label></div>}
          <p hidden={tower} className="mt-2 rounded-2xl bg-white/5 px-3 py-2 text-sm text-white/65">🗺️ Μέσα στο παιχνίδι: <b>Κλασική · Σύλληψη & Ληστεία · Κλείδωμα με Πιτζάμες 18+ · Ληστεία με Πιτζάμες & Σύλληψη · Κατάληψη της Βίλας · Φυλακή Υψίστης Ασφαλείας (48h/72h)</b> ως ήπειροι, με τις 5 υποκατηγορίες (Αρχή & Υποδήματα, Ανάκριση & Εντάλματα, Δεσίματα & Πράξεις, Νύχτα/Μάσκα/Ύπνος, Κρίση & Τελικό Έπαθλο).</p>
        </section>

        <section className="overflow-hidden rounded-[32px] bg-[color:var(--pg-141117,#141117)]">
          {/* 24.0.1 · κινητό: φωτογραφία πάνω, τίτλος και κείμενο από κάτω (πριν έβγαιναν έξω από την κάρτα) · Tablet/υπολογιστής όπως πριν */}
          <div className="relative sm:aspect-[21/8] sm:min-h-[180px]">
            <div className="relative aspect-video sm:absolute sm:inset-0 sm:aspect-auto">
              <div className="absolute inset-0 bg-gradient-to-br from-[#3a2c10] to-black" />
              {heroSrc && <img src={heroSrc} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 h-full w-full object-cover" />}
            </div>
            <div className="absolute inset-0 hidden bg-gradient-to-t from-[color:var(--pg-141117,#141117)] via-black/40 to-transparent sm:block" />
            <div className="relative min-w-0 break-words p-5 sm:absolute sm:inset-x-0 sm:bottom-0">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-[color:var(--pg-e8c26b,#E8C26B)]">{isEngine ? 'Μηχανή παιχνιδιού' : 'Ψηφιακό mode'} · {minPlayers}–{maxPlayers} παίκτριες</div>
              <div className="mt-1 text-2xl font-bold text-white sm:text-3xl">{selectedMode.icon} {selectedMode.name}</div>
              <p className="mt-1 max-w-2xl text-sm text-white/70">{selectedMode.desc}</p>
            </div>
          </div>
          {!tower && sections.length > 0 && (
            <div className="flex gap-3 overflow-x-auto p-4" aria-label="Ενότητες">
              {sections.map((item, index) => (
                <div key={item.id} className="w-44 shrink-0 overflow-hidden rounded-2xl bg-black/40">
                  {item.image ? <img src={item.image} alt="" className="aspect-video w-full object-cover" /> : <div className="flex aspect-video w-full items-center justify-center bg-white/5 text-2xl font-bold text-white/25">{index + 1}</div>}
                  <div className="p-2 text-xs font-semibold leading-tight text-white">{item.label}</div>
                </div>
              ))}
            </div>
          )}
          {!VIDEOS_OFF && modeVideos.length > 0 && (
            <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
              {modeVideos.map((src) => <video key={src} src={`${src}#t=0.1`} controls playsInline preload="metadata" className="aspect-video w-full rounded-2xl bg-black" />)}
            </div>
          )}
        </section>

        <section>
          <StepTitle n={2} title={`Παίκτριες · ${named.length}/${maxPlayers}`} done={named.length >= minPlayers} />
          <p className="mb-3 text-sm text-white/60">
            {current.approved.length} εγκεκριμένες για {selectedMode.name}{current.pending.length ? ` · ${current.pending.length} περιμένουν έγκριση` : ''}. Χρειάζονται τουλάχιστον {minPlayers}.
          </p>
          {notInGame.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {notInGame.map((name) => <button key={name} type="button" onClick={() => addPlayer(name)} disabled={named.length >= maxPlayers} className="h-9 rounded-full bg-[#30D158]/15 px-3 text-sm font-semibold text-[#7BE495]">+ {name}</button>)}
            </div>
          )}
          {current.pending.length > 0 && <div className="mb-3 text-xs text-white/45">⏳ Σε αναμονή: {current.pending.join(', ')}</div>}
          <div className="grid gap-3 md:grid-cols-2">
            {players.map((p, idx) => (
              <div key={idx} className="flex items-start gap-3 rounded-3xl bg-[color:var(--pg-141117,#141117)] p-3">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold ${p.name.trim() ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10 text-white/40'}`}>{p.name.trim() ? p.name.trim()[0].toUpperCase() : idx + 1}</div>
                <div className="min-w-0 flex-1 space-y-2">
                  <input type="text" value={p.name} onChange={(e) => updatePlayer(idx, 'name', e.target.value)} placeholder={`Παίκτρια ${idx + 1}`} aria-label={`Όνομα παίκτριας ${idx + 1}`}
                    className="ui-input w-full focus:border-[color:var(--pg-e8c26b,#E8C26B)] focus:outline-none" />
                  {p.formInfo?.length > 0 && <div className="flex flex-wrap gap-1">{p.formInfo.map((info) => <span key={info} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/65">{info}</span>)}</div>}
                  {isEngine && (
                    <div className="grid grid-cols-2 gap-2">
                      <select value={p.footwearLevel} onChange={(e) => updatePlayer(idx, 'footwearLevel', parseInt(e.target.value, 10))} aria-label="Παπούτσι" className="ui-input !w-auto">
                        {FOOTWEAR_LEVELS.map((f) => <option key={f.level} value={f.level}>{f.icon} {f.label}</option>)}
                      </select>
                      <select value={p.toenailPerk} onChange={(e) => updatePlayer(idx, 'toenailPerk', e.target.value)} aria-label="Δύναμη" className="ui-input !w-auto">
                        {TOENAIL_PERKS.map((perk) => <option key={perk.id} value={perk.id}>{perk.icon} {perk.name}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <button type="button" onClick={() => removePlayer(idx)} aria-label={`Αφαίρεση παίκτριας ${idx + 1}`} className="h-9 w-9 shrink-0 rounded-full bg-white/5 text-white/60">✕</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => addPlayer()} disabled={players.length >= maxPlayers} className="mt-3 h-12 w-full rounded-full border border-dashed border-white/20 text-sm font-semibold text-white/70 disabled:opacity-30">+ Προσθήκη παίκτριας</button>
        </section>

        <section className="rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4">
          {!uniqueNames && <p role="alert">Χρησιμοποίησε διαφορετικά εμφανιζόμενα ονόματα.</p>}
          <StepTitle n={3} title="Λέξη ασφαλείας" done={safeWord.trim().length >= 2 && safeWordConfirmed} />
          <p className="mb-3 text-sm text-white/60">Μία λέξη που σταματά αμέσως το παιχνίδι για όλες. Το κουμπί ΣΤΟΠ υπάρχει πάντα σε όλες τις οθόνες.</p>
          <input type="text" value={safeWord} onChange={(event) => { setSafeWord(event.target.value); setSafeWordConfirmed(false); }} maxLength={32} placeholder="Κοινή λέξη ασφαλείας" aria-label="Λέξη ασφαλείας"
            className="ui-input w-full focus:border-[color:var(--pg-e8c26b,#E8C26B)] focus:outline-none" />
          <label className="mt-3 flex items-start gap-3 text-sm text-white/75">
            <input type="checkbox" checked={safeWordConfirmed} onChange={(event) => setSafeWordConfirmed(event.target.checked)} className="mt-0.5 h-5 w-5 accent-[color:var(--pg-e8c26b,#E8C26B)]" />
            <span>Η παρέα συμφώνησε στη λέξη και ξέρει ότι οποιαδήποτε μπορεί να σταματήσει το παιχνίδι οποιαδήποτε στιγμή.</span>
          </label>
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3"> {/* 24.0.1 · συμπαγής */}
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1 text-sm">
            <div className="truncate font-bold">{selectedMode.icon} {selectedMode.name}</div>
            <div className="truncate text-xs text-white/55">{canStart ? named.map((p) => p.name).join(' · ') : named.length < minPlayers ? `Χρειάζονται ${minPlayers - named.length} ακόμα παίκτριες` : 'Όρισε και επιβεβαίωσε τη λέξη ασφαλείας'}</div>
          </div>
          <button type="button" onClick={handleStart} disabled={!canStart} className="h-14 shrink-0 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-8 text-base font-black text-black disabled:opacity-30">▶ ΕΝΑΡΞΗ</button>
        </div>
      </div>
    </div>
  );
}
