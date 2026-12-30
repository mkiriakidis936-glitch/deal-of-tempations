import { phonePhoto } from '@/lib/photoShow';
import ShowAdvice from './ShowAdvice';
import { StudioStart, StudioAct } from './StudioNight';
import { minutesOf } from '@/lib/studioPlan';
import { sessionNow } from '@/lib/sessionClock';
import { LastRisk } from './LastRisk';
import { BoxesPanel } from './FinalBoxes';
import { request } from '@/api/apiClient'; // 11.2.0
import LedgerPanel from '@/components/modes/LedgerPanel'; // 7.0.0
import { NewGamesControl } from '@/components/modes/NewGamesUI'; // 6.3.0
import * as DX from '@/lib/dealExtras'; // 34.2.0
import MarathonControl from '@/components/modes/MarathonControl'; // 22.1.0 · Μαραθώνιος 48h/72h
import BachSetup from '@/components/bachelorette/BachSetup'; // 24.0.0 · Bachelorette Edition (προσθήκη)
import BachTablet, { BachDirector } from '@/components/bachelorette/BachTablet'; // 24.0.0
import * as BE from '@/lib/bacheloretteEngine'; // 24.0.0
import { BACH_MISSIONS } from '@/data/bachelorette';
import { rehearsalBachCfg } from '@/lib/bachAuto'; // 24.1.0
import React, { useEffect, useMemo, useRef, useState } from 'react';
import SmartImg from '@/components/shared/SmartImg';
import { MovieZonesBar, MOVIE_ZONES_CSS } from '@/components/modes/MovieZones'; // 15.0.0 · 5 υποκατηγορίες
import { movieGuideStep, actChecklist, pendingAlerts } from '@/lib/movieGuide';
import { botAction, makeBots, hasBots } from '@/lib/rehearsalBots';
import ReadinessCheck from '@/components/tablet/ReadinessCheck';
import ModeRecap from '@/components/modes/ModeRecap'; // 23.2.0 · Σύνοψη βραδιάς
import { autoSnapshot } from '@/lib/sessionSnapshots'; // 23.3.0 · αντίγραφο στον server ανά πράξη
import { autopilotPlan, autopilotDueAt } from '@/lib/movieAutopilot';
import { fullAutoStep, isFullAutoAllowed } from '@/lib/movieFullAuto';
import { useTabLeader } from '@/lib/useTabLeader';
import { applyMovieAction } from '@/lib/movieActions'; // 16.0.0
import { cardPickOn, cardPickCfg, offerCards, cancelPick } from '@/lib/cardPick'; // 20.1.0
import WorldView from '@/world/World'; // 21.0.0
import EscapeControl from '@/escape/Control'; // 22.0.0
import * as N23 from '@/night/night'; // 23.1.0
import { Timeline as NightTimeline, Prep as NightPrep, WildCtl } from '@/night/NightPanel';
import { V24Panel, V24Alerts } from '@/v24/Tablet'; // 24.0.0
import { setErrorContext } from '@/lib/reportError'; // 25.0.0
import { applyLinks } from '@/escape/links'; // 22.1.0
import { escapeLinks, escapeRooms } from '@/escape/store';
import { loadEscapeSecrets } from '@/escape/secret'; // 23.1.0
import { world } from '@/world/config';
import { Panel, Btn } from '@/components/modes/ModeShell';
import MissionPanel from '@/components/modes/MissionPanel';
import ExtraTrialWidget from '@/components/modes/ExtraTrialWidget'; // 24.2.0 · Έξτρα δοκιμασίες
import XGamesControl from '@/components/modes/XGamesControl'; // 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα
import { xActive } from '@/lib/xGames';
import WorldMap from '@/components/modes/WorldMap';
import MovieGamesTablet, { MandatoryPanel } from '@/components/modes/MovieGamesTablet';
import * as G from '@/lib/movieGamesEngine';
import * as BD from '@/lib/movieBoardEngine';
const MovieBoardTablet = React.lazy(() => import('@/components/modes/MovieBoardTablet')); // 26.1.0 · φορτώνει όταν χρειαστεί
const DigitalTable = React.lazy(() => import('@/components/modes/DigitalTable')); // 25.1.0 · 26.1.0 lazy
import { firstArt, contArt, trialArt, phoneArt } from '@/lib/movieArt';
import { PlayerAvatar, WantedStars, colorOf, onAirLabel } from '@/components/modes/MovieGameUI';
import { sfx, useTick } from '@/lib/modeKit';
import StudioControl, { useStudioDirector } from '@/components/modes/StudioControl'; // 19.0.0
import KickoffControl, { useKickDirector } from '@/components/modes/KickoffControl'; // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ
import { kickActive, startKick } from '@/lib/kickoff';
import ContGamesControl from '@/components/modes/ContGamesControl'; // 21.0.0 · παιχνίδια ηπείρων 2–5
import V21CardsControl from '@/components/modes/V21CardsControl'; // 21.0.0 · κάρτες v21
import { TOKEN_EARN } from '@/data/modes/dynamicEvents'; // Upgrade 2.0 §4 · 8 κανόνες +1 Token
import DigitalControl, { useDigitalDirector } from '@/components/modes/DigitalControl'; // 21.0.0 · ψηφιακά
import * as E from '@/lib/campaignEngine';
import { downloadNightBookPdf } from '@/lib/nightBook'; // 27.0.0
import { directorNext } from '@/lib/director'; // 27.0.0 · Αυτόματος Σκηνοθέτης
import * as X11 from '@/lib/showExtras11'; // 11.0.0 · ⭐ 🎲
import { planHostCmd } from '@/lib/hostRemote'; // 28.0.0 · Κονσόλα στο κινητό
import PartyExtrasControl, { usePartyExtrasTicker } from '@/components/modes/PartyExtrasControl'; // 27.0.0
import SoundDeck from '@/components/modes/SoundDeck'; // 28.0.0 · DJ Κονσόλα & Φωνή
import StoryConsole from '@/components/tablet/StoryConsole'; // 34.0.0 · Εικόνα 2 του PDF
import TournamentControl from '@/components/tablet/TournamentControl'; // 34.0.0 · PDF #5
import VillaControl from '@/components/tablet/VillaControl'; // 34.0.0 · PDF #6
import { loungeCard, loungePick, LOUNGE_CARDS } from '@/lib/lounge'; // 34.0.0 · Lounge κάρτες
import MysteryBoxControl from '@/components/tablet/MysteryBoxControl'; // 34.0.0 · 📦
import PrefetchPanel from '@/components/tablet/PrefetchPanel'; // 26.1.0
import { ownWall } from '@/lib/wall'; // 26.1.1
import { FilmControl } from '@/components/modes/NightFilm'; // 33.3.0 · 🎞️ Ταινία της βραδιάς
import VipPanel from '@/components/modes/VipPanel'; // 29.0.0 · 💎 VIP βραδιά
import { useRehearsalExtras } from '@/lib/useRehearsalExtras'; // 29.1.0 · νέα 28/29 στην πρόβα
import { hostMark } from '@/lib/rehearsalExtras';
import { VIP_INTENSE_TRIALS } from '@/data/vipContent'; // 29.0.0
const MiniTablet = React.lazy(() => import('@/components/modes/MiniGames').then((m) => ({ default: m.MiniTablet }))); // 31.0.0 · 26.1.0 lazy
const TeamTablet = React.lazy(() => import('@/components/modes/TeamGames').then((m) => ({ default: m.TeamTablet }))); // 31.3.0 · 26.1.0 lazy
import NightPlanner from '@/components/modes/NightPlanner'; // 31.1.0
import { autoPlan } from '@/lib/nightFlow'; // 32.1.0
import { teamsFromNames } from '@/lib/nightTemplates'; // 32.5.0
import * as TG from '@/lib/teamGames'; // 32.5.0
import { NightFlowTablet } from '@/components/modes/NightFlowUI'; // 32.1.0
import { MarathonPlusTablet } from '@/components/modes/MarathonPlusUI'; // 32.2.0
import { Release4Tablet } from '@/components/modes/Release4UI'; // 4.0.0
import { packOf } from '@/lib/release4'; // 4.0.0 · 📦 πακέτα βραδιάς
import * as IN from '@/lib/intrigue'; // 32.3.0
import { BoardGamesTablet } from '@/components/modes/BoardGamesUI'; // 32.3.0
const ArenaTablet = React.lazy(() => import('@/components/modes/SlotArenaUI').then((m) => ({ default: m.ArenaTablet }))); // 32.8.0 · 🎰 Slot Arena · 26.1.0 lazy
import { LockTablet, LockDirector } from '@/components/modes/LockdownUI'; // 33.2.0 · 🔒 Lockdown & Heels
import { startMini, closeMini } from '@/lib/miniGames'; // 31.1.0
import * as X from '@/lib/showExtras'; // 27.0.0 · Μονομαχία ισοβαθμίας
import PickControl from '@/pick/PickControl'; // 27.3.0
import { AuctionControl, HoldControl, useAuctionTicker } from '@/auction/Control'; // 27.4.0
import {
  CONTINENTS, FORMATS, STATUS_LABEL, TRIALS, MOVIE_CARDS, PHASES, MOVIE_MISSIONS, NAIL_COLORS, WANTED_LEVELS, FINAL_BOXES_PHOTO,
  STATE_LABELS, VALUE_LABELS, MOVIE_TV, continentOf, trialOf, cardOf,
} from '@/data/modes/campaignContent';

// 10.5.0: μπροστά μόνο ό,τι χρησιμοποιείται σε κάθε βραδιά· τα υπόλοιπα στο «⋯ Περισσότερα» (δεν σβήστηκε τίποτα).
const SCREENS = [
  { id: 8, icon: '🎲', label: 'Ταμπλό & Ζάρι' },
  { id: 9, icon: '🆕', label: 'Ξεκίνημα, Παιχνίδια & Κάρτες' }, // 21.1.0
  { id: 1, icon: '🗺️', label: 'Πράξεις & ΣΤΟΠ' },
  { id: 7, icon: '🎡', label: 'Τροχοί, Deal & Παιχνίδια' },
  { id: 2, icon: '🎰', label: 'Κλήρωση & Νύχια' },
  { id: 5, icon: '👑', label: 'Πόντοι & Κατάταξη' },
  { id: 3, icon: '⛓️', label: 'Δράση, Χοροί & Δεσίματα', more: true },
  { id: 4, icon: '🌙', label: 'Βράδυ στον Ύπνο', more: true },
  { id: 6, icon: '🗄️', label: 'Admin & Αρχείο', more: true },
];
// 30.6.0 · Tablet: κατηγορίες μέσα σε μια οθόνη — φαίνεται μία κάθε φορά, ώστε η οθόνη να χωράει χωρίς κύλισμα.
function SubTabs({ value, onChange, tabs }) {
  return (
    <div className="mvg-subtabs" role="tablist">
      {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)} className="mvg-tab">{label}</button>)}
    </div>
  );
}
const STATE_OPTIONS = {
  shoeL: ['on', 'off'], shoeR: ['on', 'off'], sockL: ['on', 'off', 'sleep'], sockR: ['on', 'off', 'sleep'], flipflops: ['no', 'on', 'tied'], outfit: ['normal', 'pajamas'],
  hands: ['free', 'cuffs_front', 'cuffs_back', 'tied_front', 'tied_back', 'tied_up', 'hogtie', 'chair', 'sofa', 'bed'], feet: ['free', 'tied', 'toes', 'tiptoe', 'hogtie', 'chair', 'sofa', 'bed'],
};
const fmt = (d = {}) => [d.points ? `${d.points > 0 ? '+' : ''}${d.points} πόντοι` : '', d.loot ? `${d.loot > 0 ? '+' : ''}${d.loot} λεία` : '', d.tokens ? `${d.tokens > 0 ? '+' : ''}${d.tokens} token` : '', d.wanted ? `${d.wanted > 0 ? '+' : ''}${d.wanted} Καταζητούμενη` : '', d.zones ? `+${d.zones} ζώνη` : ''].filter(Boolean).join(' · ');

// DEAL OF TEMPATIONS · Tablet (κονσόλα σκηνοθεσίας): 6 οθόνες εργασίας + σταθερή μπάρα.
// 29.0.0 · 💎 VIP: οι πιο έντονες δοκιμασίες πρώτες στη λίστα (προτεραιότητα)
const vipSort = (list, cg) => (cg?.vip ? [...list].sort((a, b) => Number(VIP_INTENSE_TRIALS.includes(b.id)) - Number(VIP_INTENSE_TRIALS.includes(a.id))) : list);

export default function ActCampaign({ ctx, state, sessionCode = '', updateState, onFinish, mirror = false, hold = false }) {
  const { players, mg, setMg, log, nameOf, stopped } = ctx;
  const cg = mg.cg;
  // 13.0.1 · Μετά από ανανέωση του Tablet ανοίγει στην ίδια οθόνη εργασίας (ανά βραδιά).
  const screenKey = `dot_movie_screen_${sessionCode || 'x'}`;
  useEffect(() => { setErrorContext({ device: mirror ? 'Tablet (καθρέφτης)' : 'Tablet', session: sessionCode, act: cg ? `Πράξη ${(cg.act || 0) + 1} · ${cg.status || ''}` : '' }); }, [mirror, sessionCode, cg?.act, cg?.status]); // 25.0.0
  const driveLeader = useTabLeader(mirror ? '' : sessionCode);
  const [screenLocal, setScreenLocalRaw] = useState(() => {
    try { const v = Number(localStorage.getItem(screenKey)); if (v > 0 && !mirror) return v; } catch { /* χωρίς storage */ }
    return mg.cg?.boardMode ? 8 : 1;
  });
  const setScreenLocal = (id) => { setScreenLocalRaw(id); try { localStorage.setItem(screenKey, String(id)); } catch { /* χωρίς storage */ } };
  // 12.1.0 · Στην πρόβα, η καρτέλα του Tablet φαίνεται και στα παράθυρα της TV (mirror).
  const screen = mirror ? (state?.rehearsalTab || screenLocal) : screenLocal;
  const setScreen = (id) => { setScreenLocal(id); if (!mirror && hasBots(players)) updateState?.({ rehearsalTab: id }); };
  const [moreTabs, setMoreTabs] = useState(false);
  const [skipPid, setSkipPid] = useState('');
  const [earnPid, setEarnPid] = useState(''); // Upgrade 2.0 §4
  const [readyBad, setReadyBad] = useState(0); // 23.2.0 · Έλεγχος πριν την έναρξη
  const [offerTo, setOfferTo] = useState(''); // 23.1.0 · Προσφορά Λείας
  const [deckOpen, setDeckOpen] = useState(0); // 34.0.0 · SOUNDDECK / LIVE COMMENTS από την κάτω μπάρα
  const [filmOpen, setFilmOpen] = useState(false); // 33.3.0 · 🎞️ από την κάτω μπάρα
  const [ngOpen, setNgOpen] = useState(false); // 6.3.0 · 🎲 Νέα 18+ παιχνίδια
  // 10.5.2 · Οδηγός πρώτης βραδιάς: ανοιχτός από προεπιλογή, θυμάται αν τον έκλεισες σε αυτό το Tablet.
  const [guideOn, setGuideOn] = useState(() => { try { return localStorage.getItem('dot_movie_guide') !== 'off'; } catch { return true; } });
  // 12.0.0 · Αυτόματος πιλότος (μόνο ακίνδυνα βήματα· βλ. lib/movieAutopilot.js).
  const [autoOn, setAutoOn] = useState(() => { try { return localStorage.getItem('dot_autopilot') === 'on'; } catch { return false; } });
  const [autoSince, setAutoSince] = useState({ key: '', at: 0 });
  const [autoCancel, setAutoCancel] = useState('');
  const toggleAuto = (on) => {
    setAutoOn(on); setAutoCancel('');
    try { localStorage.setItem('dot_autopilot', on ? 'on' : 'off'); } catch { /* χωρίς storage */ }
    updateState?.({ videoMode: on ? 'auto' : 'manual' }); // με τον πιλότο, τα βίντεο παίζουν μόνα τους στις στιγμές τους
    log(on ? '🤖 Αυτόματος πιλότος: ON' : '🤖 Αυτόματος πιλότος: ΚΛΕΙΣΤΟΣ');
  };
  const toggleGuide = (on) => { setGuideOn(on); try { localStorage.setItem('dot_movie_guide', on ? 'on' : 'off'); } catch { /* χωρίς storage */ } };
  // Απλή προβολή: μόνο ο Οδηγός με το μεγάλο κουμπί· το Tablet πηγαίνει μόνο του στην οθόνη που χρειάζεται το βήμα.
  const [simple, setSimple] = useState(() => { try { return localStorage.getItem('dot_tablet_simple') !== 'off'; } catch { return true; } });
  const toggleSimple = (on) => { setSimple(on); if (on) toggleGuide(true); try { localStorage.setItem('dot_tablet_simple', on ? 'on' : 'off'); } catch { /* χωρίς storage */ } };
  // Οδηγός πρώτης φοράς (μία φορά ανά συσκευή).
  const [introStep, setIntroStep] = useState(() => { try { return localStorage.getItem('dot_tablet_intro') === 'seen' ? -1 : 0; } catch { return -1; } });
  const closeIntro = (simpleOn) => { setIntroStep(-1); if (simpleOn !== undefined) toggleSimple(simpleOn); try { localStorage.setItem('dot_tablet_intro', 'seen'); } catch { /* χωρίς storage */ } };
  const [target, setTarget] = useState('');
  const [executors, setExecutors] = useState([]);
  const [recipient, setRecipient] = useState('');
  const [previewCard, setPreviewCard] = useState('');
  const [prompt, setPrompt] = useState('');
  const [phase, setPhase] = useState('intro');
  const [table, setTable] = useState(false); // 25.1.0 · 🃏 Digital Table
  const [sub3, setSub3] = useState('trials'); // 30.6.0 · Tablet: κατηγορίες μέσα στη «Δράση, Χοροί & Δεσίματα»
  const [sub5, setSub5] = useState('score'); // 30.6.0 · Tablet: κατηγορίες στο «Πόντοι & Κατάταξη»
  const [specialColor, setSpecialColor] = useState(NAIL_COLORS[0]);
  const [nightTarget, setNightTarget] = useState('');
  const [nightExec, setNightExec] = useState('');
  // 7.0.0 · διπλό πάτημα: ίδια αλλαγή πόντων στις ίδιες παίκτριες μέσα σε 0,7″ → μετράει μία φορά.
  const tapRef = useRef({ sig: '', t: 0 });
  const up = (fn) => setMg((cur) => {
    const next = fn(cur.cg);
    if (cur.cg?.finalLock && next?.finalLock) return {};
    if (cur.cg?.finalLock && !next?.finalLock) return { cg: next, movieWinner: null, villaQueen: null };
    const sig = E.scoreSig(cur.cg, next);
    if (sig && tapRef.current.sig === sig && Date.now() - tapRef.current.t < 700) return {};
    if (sig) tapRef.current = { sig, t: Date.now() };
    return { cg: next };
  });
  usePartyExtrasTicker({ cg, up, players, mirror: mirror || !driveLeader, stopped }); // 27.0.0
  useAuctionTicker({ cg, up, off: mirror || !driveLeader || stopped }); // 27.4.0
  useEffect(() => { loadEscapeSecrets().catch(() => {}); }, []); // 23.1.0 · απαντήσεις Escape μόνο στο Tablet
  // 23.1.0 · Ψηφοφορία κοινού «Ποια πάει στη δοκιμασία»: μόλις εφαρμοστεί, η επιλεγμένη γίνεται ο στόχος της επόμενης δοκιμασίας
  useEffect(() => { if (cg?.audNext?.kind === 'trial' && cg.audNext.applied && cg.players?.[cg.audNext.pid]) setTarget(cg.audNext.pid); }, [cg?.audNext?.at, cg?.audNext?.applied]); // eslint-disable-line react-hooks/exhaustive-deps
  const cg23Ref = useRef(cg); cg23Ref.current = cg;
  // 23.1.0 · Σενάριο βραδιάς (καταγραφή ωρών πράξεων) + αυτόματα Wild events · μόνο το Tablet που οδηγεί
  useEffect(() => {
    if (mirror || hold || !driveLeader || stopped) return undefined;
    const tick = () => { const c0 = cg23Ref.current; if (!c0) return; const n = N23.driveWild(N23.recordActs(c0), players); if (n !== c0) up((c) => N23.driveWild(N23.recordActs(c), players)); };
    tick(); const t = setInterval(tick, 15000); return () => clearInterval(t);
  }, [mirror, hold, driveLeader, stopped, cg?.act, cg?.status, cg?.actStartedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  // 22.1.0 · Σύνδεση Escape με το DEAL: έναρξη/παύση/στοιχεία στις συνδεδεμένες εμπειρίες (μόνο το Tablet που οδηγεί).
  const escSig = cg ? `${cg.status}:${cg.act}:${cg.game}:${cg.dond?.at}:${(cg.dond?.boxes || []).filter((b) => b.open).length}:${Object.keys(cg.villaZones || {}).length}:${cg.escRoom?.status || ''}` : '';
  useEffect(() => {
    if (!cg || mirror || !driveLeader || stopped) return;
    const next = applyLinks(cg, players, escapeLinks(), escapeRooms());
    if (next !== cg) up((c) => applyLinks(c, players, escapeLinks(), escapeRooms()));
  }, [escSig]); // eslint-disable-line react-hooks/exhaustive-deps
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));

  function start(format, { vip = false, plan: given = null } = {}) {
    const fm = FORMATS[format];
    const init = E.initCampaign(players, { format });
    // 32.1.0 · ⚙️ Χωρίς πρόγραμμα → αυτόματο πρόγραμμα για τη διάρκεια (40) · 🔥 ένταση που ανεβαίνει (41) · 🏁 Mini φινάλε στο απόγευμα (25)
    const plan = given || autoPlan(format);
    const duration = plan.studio && format === 'quick' ? minutesOf(plan) : fm.minutes;
    const planned = { ...init, ramp: plan.ramp ?? true, pace: plan.pace || 'normal', pack: plan.pack || null, /* 4.0.0 · 📦 πακέτα βραδιάς */ miniFinale: plan.miniFinale ?? fm.id === 'quick', plan: { studio: !!plan.studio, acts: plan.acts.map((a) => ({ games: a.games || [], trials: a.trials || [], events: a.events || [], actKey: a.actKey, continent: a.continent, minutes: a.minutes, minis: a.minis || [], teams: a.teams || [], boxes: a.boxes || [], offers: a.offers || [], speed: a.speed !== false, mono: a.continent === 'arrest_heist', snake: a.continent === 'marathon_4h' })) } }; // 31.1.0 · 32.3.0
    // 32.5.0 · 💾 πρότυπο με ομάδες: οι ομάδες στήνονται με τα ονόματα των παικτριών
    const teamsGiven = teamsFromNames(plan.teamsByName || [], players);
    const withTeams = teamsGiven.length ? TG.setTeams(planned, teamsGiven) : planned;
    const vipOn = vip || !!plan.vip; // 4.0.0 · 📦 το πακέτο «Hardcore 72h · VIP»
    const base = E.logLine(withTeams, `🎬 Το παιχνίδι ξεκίνησε · ${fm.label}${plan.pack ? ` · 📦 ${packOf(plan.pack)?.name || ''}` : given ? ' · 📅 με πρόγραμμα' : ' · ⚙️ αυτόματο πρόγραμμα'}${vipOn ? ' · 💎 VIP' : ''}`);
    setMg({ cg: vipOn ? E.setVip(base, true) : base, timer: duration ? { total: duration * 60, endsAt: sessionNow() + duration * 60000, remaining: duration * 60 } : undefined });
    updateState?.({ gameDurationMinutes: duration, ...(plan.studio ? {gameStartedAt: Date.now(), gamePausedMs: 0, gamePausedAt: null} : {}) });
    log(`🎬 DEAL OF TEMPATIONS · ${fm.label}`);
  }
  // 24.0.0 · Bachelorette Edition: ίδιο παιχνίδι (ίδια ροή/πράξεις) + cg.bach από πάνω.
  function startBach(_format, cfg) {
    // 32.1.0 · Η Bachelorette Edition παίζεται ΜΟΝΟ σε 1 βράδυ (Γρήγορο σετ)
    const fm = FORMATS.quick;
    const plan = autoPlan('quick');
    const init = { ...E.initCampaign(players, { format: fm.id }), ramp: true, plan: { acts: plan.acts } };
    const base = E.logLine(init, `🎬 Το παιχνίδι ξεκίνησε · ${fm.label} · 👰 Bachelorette`);
    setMg({ cg: BE.initBach(base, players, cfg), timer: fm.minutes ? { total: fm.minutes * 60, endsAt: Date.now() + fm.minutes * 60000, remaining: fm.minutes * 60 } : undefined });
    updateState?.({ gameDurationMinutes: fm.minutes });
    log(`👰 DEAL OF TEMPATIONS — Bachelorette Edition · ${fm.label}`);
    setScreen(10);
  }

  // 32.1.0 · ⏸ Αυτόματη επιστροφή από την παύση (φαγητό/μπάνιο/καφές)· ο χρόνος της παύσης προστίθεται στο ρολόι της βραδιάς.
  const pauseUntil = mg.cg?.pause?.until;
  useEffect(() => {
    if (mirror || !pauseUntil) return undefined;
    const t = setInterval(() => {
      if (Date.now() < pauseUntil) return; // γράφει στον server μόνο τη στιγμή της επιστροφής
      setMg((cur) => {
        if (!cur.cg || !E.pauseDue(cur.cg)) return {};
        const dur = Math.max(0, Date.now() - (cur.cg.pause?.at || Date.now()));
        return { cg: E.setStandby(cur.cg, false), ...(cur.timer?.endsAt ? { timer: { ...cur.timer, endsAt: cur.timer.endsAt + dur } } : {}) };
      });
    }, 2000);
    return () => clearInterval(t);
  }, [mirror, pauseUntil]);
  // 23.3.0 · Upgrade 2.0 / 1δ: σε κάθε κλείσιμο πράξης, αντίγραφο της παρτίδας στον server (όχι στην πρόβα).
  const closedAt = mg.cg?.lastClosed;
  useEffect(() => {
    if (mirror || !closedAt || !sessionCode || state?.rehearsal || mg.rehearsal || players.some((p) => p.bot)) return;
    autoSnapshot(sessionCode, closedAt, `Αυτόματο · Κλείσιμο πράξης ${(mg.cg?.act || 0) + 1}`).catch(() => { /* χωρίς δικαίωμα/δίκτυο: η βραδιά συνεχίζει */ });
  }, [closedAt]);  
  // Ενέργειες από τα κινητά: νύχια, ψήφοι, tokens, ρίσκο, εξαγορά.
  useEffect(() => {
    const a = mg.playerAction;
    if (mirror || !a || !mg.cg) return;
    // 16.0.0 · Η ίδια συνάρτηση τρέχει και στα τεστ (e2e-movie), ώστε να ελέγχεται ο κώδικας της βραδιάς.
    const { cg: c, lines, rolled } = applyMovieAction(mg.cg, a, { mg, players, now: a.type === 'cg_golden' ? sessionNow() : Date.now() });
    lines.forEach((line) => log(line));
    if (rolled) sfx.click?.();
    setMg({ cg: c, playerAction: null });
  }, [mg.playerAction?.at]);

  // 15.8.0 · Η πρόβα ΔΕΝ κολλάει: (α) ενέργεια κινητού που «έμεινε» εκκρεμής > 6″ καθαρίζει,
  // (β) αν τίποτα δεν προχωρά για ~20″ (κανονική) / ~8″ (γρήγορη), η εικονική κάνει αμέσως την κίνησή της.
  const progressRef = useRef({ key: '', at: Date.now() });
  const cgKey = mg.cg ? `${mg.cg.status}:${mg.cg.act}:${mg.cg.board?.rolls || 0}:${mg.cg.board?.pending?.index ?? ''}:${mg.cg.game || ''}:${mg.cg.gg?.phase || ''}:${mg.cg.gg?.card ?? ''}:${mg.cg.dond?.status || ''}:${(mg.cg.dond?.boxes || []).filter((x) => x.open).length}:${mg.cg.tod?.choice || ''}:${mg.cg.wheel?.at || ''}:${mg.cg.votes?.at || ''}:${mg.cg.trial?.at || ''}:${mg.cg.card?.at || ''}` : '';
  if (progressRef.current.key !== cgKey) progressRef.current = { key: cgKey, at: Date.now() };
  useEffect(() => {
    if (mirror || !mg.playerAction) return undefined;
    const t = setTimeout(() => { if (mg.playerAction && Date.now() - (mg.playerAction.at || 0) > 6000) setMg({ playerAction: null }); }, 6500);
    return () => clearTimeout(t);
  }, [mirror, mg.playerAction?.at]);
  useEffect(() => {
    const raOn = state?.rehearsalAuto?.on;
    if (mirror || hold || !raOn || stopped) return undefined;
    const limit = (state?.rehearsalAuto?.speed === 'fast' ? 8000 : 20000);
    const t = setInterval(() => {
      if (mg.playerAction || Date.now() - progressRef.current.at < limit) return;
      const a = botAction({ cg: mg.cg, players, think: 0 });
      if (a) { setMg({ playerAction: { ...a, at: Date.now() } }); log('🛟 Πρόβα: συνέχεια (η εικονική έπαιξε αμέσως)'); }
      progressRef.current = { key: progressRef.current.key, at: Date.now() };
    }, 2000);
    return () => clearInterval(t);
  }, [mirror, hold, state?.rehearsalAuto?.on, state?.rehearsalAuto?.speed, stopped, mg.cg, mg.playerAction, players]);

  // 12.0.0 · Πρόβα: οι εικονικές παίκτριες «παίζουν» από εδώ, σαν να ήταν κινητά. Ποτέ σε ΣΤΟΠ.
  const botsOn = hasBots(players);
  useEffect(() => {
    if (mirror || hold || !botsOn) return undefined;
    const t = setInterval(() => {
      if (stopped || mg.playerAction) return;
      // 19.0.1 · Γρήγορη πρόβα: οι εικονικές «σκέφτονται» 1″ αντί για 2,5″
      const a = botAction({ cg: mg.cg, players, ...(state?.rehearsalAuto?.on && state.rehearsalAuto.speed === 'fast' ? { think: 1000 } : {}) });
      if (a) setMg({ playerAction: { ...a, at: Date.now() } });
    }, 1500);
    return () => clearInterval(t);
  }, [hold, botsOn, stopped, mg.cg, mg.playerAction, players, state?.rehearsalAuto?.on, state?.rehearsalAuto?.speed]);
  // 34.2.0 · 💣 Βόμβα που σκάει και ⚔️ Μάχη ζωής που λήγει όταν τελειώσει ο χρόνος (μόνο το κύριο Tablet).
  const dxBomb = mg.cg?.bomb?.state === 'run' ? mg.cg.bomb.until : 0;
  const dxHp = mg.cg?.hpDuel && !mg.cg.hpDuel.done ? mg.cg.hpDuel.until : 0;
  useEffect(() => {
    if (mirror || stopped || (!dxBomb && !dxHp)) return undefined;
    const t = setInterval(() => {
      const now = Date.now();
      if (dxBomb && now >= dxBomb) { up((c) => DX.explodeBomb(c, now)); log('💥 Η βόμβα έσκασε'); }
      if (dxHp && now >= dxHp) { up((c) => DX.finishHpDuel(c, now)); log('⚔️ Τέλος μάχης ζωής'); }
    }, 500);
    return () => clearInterval(t);
  }, [mirror, stopped, dxBomb, dxHp]);
  // 12.0.0 · Εκτέλεση βήματος πιλότου (ίδιες ενέργειες με τα κουμπιά της διοργανώτριας).
  const runPlan = (plan) => {
    if (!plan || stopped) return;
    if (plan.action === 'startAct' && kickActive(mg.cg)) return; // 21.0.0 · πρώτα τελειώνει το Ξεκίνημα
    if (plan.action === 'rollFor' && mg.cg?.cgame && !mg.cg.cgame.outcome) return; // 21.0.0 · όχι ζαριά όσο παίζεται παιχνίδι ηπείρου
    if (plan.action === 'startKick') { up((c) => (c.kick ? c : startKick(c, players))); log('🚪 Το Ξεκίνημα'); return; } // 21.1.0
    if (plan.action === 'startAct') { up((c) => { const o = E.startAct(c, players); return o.boardMode ? BD.boardStart(o, players) : o; }); log('▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ'); }
    else if (plan.action === 'goNext') { up((c) => E.goNext(c)); log('➡️ Μετάβαση στην επόμενη ήπειρο'); }
    else if (plan.action === 'rollFor' && plan.pid) {
      const v = BD.rollDie();
      up((c) => (BD.turnPid(c) === plan.pid && !c.board?.pending ? (() => { const r = BD.boardRoll(c, plan.pid, v); return r.ok ? IN.checkAmbush(r.cg) : r.cg; })() : c)); // 🪤 και στη ζαριά του πιλότου
      log(`🎲 Ο πιλότος έριξε για ${nameOf(plan.pid)}: ${v}`);
    } else if (plan.action === 'finale' && window.confirm('Πέρασμα στο Μεγάλο Φινάλε;')) up((c) => E.toFinale(c));
  };
  // 19.0.0 · Σκηνοθέτης στούντιο: αποτελέσματα κινητών (Χρυσή Βαλίτσα, Τελικός), εντολές Παρουσιάστριας.
  const runNext = () => {
    const g = movieGuideStep({ mg, players, stopped, nameOf });
    const plan = mg.cg ? autopilotPlan(g, mg.cg, { stopped, players }) : null;
    if (plan) runPlan(plan);
    return !!plan;
  };
  const passive = mirror || !driveLeader || hold; // δεύτερο Tablet στην ίδια βραδιά: βλέπει, δεν οδηγεί τα αυτόματα
  // 11.2.0 · «Το Tablet είναι ανοιχτό»: ο server εκτελεί εντολές (Control Room, κινητό διοργανώτριας) μόνο όταν το ξέρει.
  useEffect(() => {
    if (mirror || !driveLeader || !sessionCode) return undefined;
    const beat = () => request('POST', '/api/entities/tablet-beat', { sessionCode }).catch(() => {});
    beat(); const t = setInterval(beat, 8000);
    return () => clearInterval(t);
  }, [mirror, driveLeader, sessionCode]);
  const simpleTab = simple && !mirror && mg.cg ? movieGuideStep({ mg, players, stopped, nameOf })?.tab : null;
  useEffect(() => { if (simpleTab && simpleTab !== screen) setScreen(simpleTab); }, [simpleTab]);  
  useStudioDirector({ cg: mg.cg, up, players, state, updateState, setMg, log, sessionCode, mirror: passive, stopped, runNext });
  useKickDirector({ cg: mg.cg, up, players, state, sessionCode, mirror: passive, stopped });
  useDigitalDirector({ cg: mg.cg, up, players, state, mirror: passive, stopped }); // 21.1.0
  const [, setAutoTick] = useState(0);
  useEffect(() => {
    if (passive || !autoOn || !mg.cg) return undefined;
    const t = setInterval(() => {
      const g = movieGuideStep({ mg, players, stopped, nameOf });
      const plan = autopilotPlan(g, mg.cg, { stopped, players });
      const key = plan ? `${g.id}:${plan.action}:${plan.pid || ''}:${mg.cg.act}:${mg.cg.status}:${mg.cg.board?.rolls || 0}` : '';
      if (key !== autoSince.key) { setAutoSince({ key, at: Date.now() }); return; }
      if (plan?.auto && autoCancel !== key && Date.now() >= autopilotDueAt(plan, autoSince.at)) { runPlan(plan); setAutoSince({ key: '', at: 0 }); return; }
      setAutoTick((x) => x + 1);
    }, 500);
    return () => clearInterval(t);
  }, [passive, autoOn, mg, players, stopped, autoSince, autoCancel]);

  // 12.1.0 · Πλήρης αυτόματη πρόβα (μόνο όταν ΟΛΕΣ είναι εικονικές· βλ. lib/movieFullAuto.js).
  const ra = state?.rehearsalAuto || {};
  const fullAllowed = isFullAutoAllowed(players);
  const [fullShown, setFullShown] = useState({ key: '', at: 0, label: '', wait: 0 });
  const { sendHost } = useRehearsalExtras({ on: !passive && !!ra.on && fullAllowed, state, players, sessionCode, up, log }); // 29.1.0
  useEffect(() => {
    if (passive || !ra.on) return undefined;
    if (!fullAllowed) { updateState?.({ rehearsalAuto: { ...ra, on: false } }); log('⛔ Αυτόματη πρόβα: σταμάτησε (μπήκε αληθινή παίκτρια)'); return undefined; }
    const t = setInterval(() => {
      if (stopped || mg.playerAction) return;
      const st = fullAutoStep({ cg: mg.cg, players, speed: ra.speed || 'normal', stopped, giftPrefs: state?.giftPrefs || null, polls: state?.polls || {} });
      if (!st) { if (fullShown.key) setFullShown({ key: '', at: 0, label: '', wait: 0 }); return; }
      if (st.key !== fullShown.key) { setFullShown({ key: st.key, at: Date.now(), label: st.label, wait: st.wait }); return; }
      if (Date.now() - fullShown.at >= st.wait) {
        up(st.run); log(`🎬 ${st.label}`); setFullShown({ key: '', at: 0, label: '', wait: 0 });
        if (st.side) { const patch = st.side(Date.now()); if (Object.keys(patch).length) updateState?.(patch); } // 29.1.0 · TV (τεστ, φωνή, DJ, «Πες στην TV»)
        if (st.host) sendHost(st.host); // 29.1.0 · εντολή «κινητού» μέσω server
      }
    }, 500);
    return () => clearInterval(t);
  }, [passive, ra.on, ra.speed, fullAllowed, stopped, mg, players, fullShown]);
  // 13.3.0 · Πρόβα από το Admin: η βραδιά ανοίγει με rehearsalAuto.on και χωρίς ταινία → ξεκινά μόνη της (Γρήγορο σετ),
  // και στο φινάλε στέφεται μόνη της η νικήτρια, ώστε να φαίνεται όλη η βραδιά από την αρχή ως το τέλος.
  const autoStartRef = useRef(false);
  // 30.7.0 · Tablet: κάθε οθόνη χωράει ΟΛΟΚΛΗΡΗ στη σκηνή χωρίς κύλισμα — το περιεχόμενο προσαρμόζεται στο ύψος της.
  const stageRef = useRef(null);
  const fitRef = useRef(null);
  useEffect(() => {
    const stage = stageRef.current; const inner = fitRef.current;
    if (!stage || !inner || typeof window === 'undefined') return undefined;
    let raf = 0;
    const fit = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!document.documentElement.classList.contains('dot-game--tablet')) { inner.style.zoom = ''; return; }
        inner.style.zoom = '1';
        const avail = stage.clientHeight; const need = inner.scrollHeight;
        const z = need > avail && avail > 0 ? Math.max(0.5, Math.floor((avail / need) * 100) / 100) : 1;
        inner.style.zoom = z < 1 ? String(z) : '';
      });
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(stage); ro?.observe(inner);
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(fit) : null;
    mo?.observe(inner, { childList: true, subtree: true });
    window.addEventListener('resize', fit);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); mo?.disconnect(); window.removeEventListener('resize', fit); };
  }, [cg?.status, screen]); // ξανά όταν αλλάζει οθόνη ή όταν ξεκινά η βραδιά (τότε εμφανίζεται η σκηνή)
  useEffect(() => {
    if (passive || !ra.on || !fullAllowed || stopped || cg || autoStartRef.current) return undefined;
    const go = () => {
      autoStartRef.current = true;
      if (state?.rehearsalBach && players.length >= 3) startBach('quick', rehearsalBachCfg(players)); else start(['h48', 'h72'].includes(state?.rehearsalFormat) ? state.rehearsalFormat : 'quick', { vip: !!state?.rehearsalVip }); // 32.2.0 · πρόβα και σε 48h / 72h // 29.3.0 · Κανονικό / 💎 VIP
    };
    // 11.2.0 · 🎬 πρώτα το trailer στην TV (όσο ορίζει η πρόβα), μετά ξεκινά η βραδιά
    const wait = Math.max(0, (Number(state?.rehTrailerUntil) || 0) - Date.now());
    if (!wait) { go(); return undefined; }
    const t = setTimeout(go, wait);
    return () => clearTimeout(t);
  }, [passive, ra.on, fullAllowed, stopped, !!cg]);
  useEffect(() => {
    if (passive || !ra.on || !fullAllowed || stopped || cg?.status !== 'finale' || mg.movieWinner || (cg.bach && !cg.bach.finale?.savedAt) || !cg.rehX?.montageAt) return undefined; // 29.1.0 · πρώτα το μοντάζ στην TV
    const t = setTimeout(() => {
      const w = E.finalWinner(cg, players);
      if (w) { up((c) => E.lockFinal(c, players)); setMg({ movieWinner: w.id, villaQueen: w.id }); log(`👑 Πρόβα: στέψη της ${w.name} · 🔒 σκορ κλειδωμένο`); } 
      else if (!(cg.duel?.tie && cg.duel.phase !== 'reveal')) up((c) => X.startTieDuel(c, players)); // 27.0.0 · ισοβαθμία → Μονομαχία
    }, Math.round(15000 * (ra.speed === 'fast' ? 0.5 : 1)));
    return () => clearTimeout(t);
  }, [passive, ra.on, fullAllowed, stopped, cg?.status, mg.movieWinner, cg?.bach?.finale?.savedAt, cg?.duel?.phase, cg?.rehX?.montageAt]);
  const setFullAuto = (on, speed = ra.speed || 'normal') => { updateState?.({ rehearsalAuto: { on, speed } }); log(on ? `🎬 Αυτόματη πρόβα: ON (${speed === 'fast' ? 'γρήγορη' : 'κανονική'})` : '🎬 Αυτόματη πρόβα: ΚΛΕΙΣΤΗ'); };
  const FullAutoBar = botsOn && !mirror ? (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[color:color-mix(in_srgb,var(--pg-f7e3a8,#F7E3A8)_15%,transparent)] px-3 py-2 text-sm" style={{ boxShadow: '0 0 0 1.5px rgba(247,227,168,.6)' }}>
      <b>🎬 Αυτόματη πρόβα</b>
      {!fullAllowed && <span className="text-xs opacity-75">(μόνο όταν παίζουν ΜΟΝΟ εικονικές)</span>}
      {fullAllowed && (ra.on ? (
        <>
          <span className="text-xs opacity-80">{fullShown.label ? `${fullShown.label} σε ${Math.max(0, Math.ceil((fullShown.at + fullShown.wait - Date.now()) / 1000))}″` : 'περιμένει τις εικονικές…'}</span>
          <Btn onClick={() => setFullAuto(true, ra.speed === 'fast' ? 'normal' : 'fast')}>{ra.speed === 'fast' ? '🐢 Κανονική' : '⚡ Γρήγορη'}</Btn>
          <Btn color="bg-red-600" onClick={() => setFullAuto(false)}>■ Σταμάτα</Btn>
        </>
      ) : (
        <>
          <Btn color="bg-emerald-600" onClick={() => setFullAuto(true, 'normal')}>▶ Κανονική</Btn>
          <Btn color="bg-amber-500" onClick={() => setFullAuto(true, 'fast')}>⚡ Γρήγορη (~10–15′)</Btn>
        </>
      ))}
      {sessionCode && <a className="ml-auto text-xs underline" href={`/tv?code=${encodeURIComponent(sessionCode)}&view=wall`} target="_blank" rel="noreferrer">🪟 Παράθυρα στην TV ↗</a>}
    </div>
  ) : null;

  const addBots = () => {
    const bots = makeBots(players, Math.max(1, 4 - players.filter((p) => !p.bot).length));
    if (!bots.length) return;
    updateState?.({ players: [...players, ...bots] });
    const at = Date.now();
    setMg({ consent: { ...(mg.consent || {}), players: { ...((mg.consent || {}).players || {}), ...Object.fromEntries(bots.map((b) => [b.id, { confirmed: true, at, optOuts: [] }])) } } });
    log(`🤖 Πρόβα: μπήκαν ${bots.length} εικονικές παίκτριες`);
  };
  const removeBots = () => { updateState?.({ players: players.filter((p) => !p.bot) }); log('🤖 Οι εικονικές παίκτριες βγήκαν'); };

  const rank = useMemo(() => (cg ? E.ranking(cg, players, { final: cg.status === 'finale' }) : []), [cg, players]);

  // 28.0.0 · 📱 Κονσόλα στο κινητό: εντολές της διοργανώτριας από το κινητό της (/host) → εκτελούνται εδώ.
  const hostLatest = React.useRef({});
  const [picked365,setPicked365]=useState(null);
  useEffect(()=>{
    if (passive || stopped) return;
    const jump = ({detail:m})=>{
      if(m.code!==sessionCode)return;
      if(!cg){
        if(m.format && FORMATS[m.format] && (!state?.eventFormat || state.eventFormat===m.format) && players.length){start(m.format);m.ok=true}
        return;
      }
      const [kind,key]=m.ref.split(':');
      if(!players.some(p=>p.id===m.player))return;
      if(kind==='main'){setPicked365({key,player:m.player});setScreen(7)}
      else if(kind==='card' && cardOf(key)){
        const card=cardOf(key);
        if(card.continent&&card.continent!==E.currentAct(cg)?.continent)return;
        setTarget(m.player);setScreen(3);setSub3('cards');setPhase(card.phase);setPreviewCard(key);
      }else if(kind==='trial' && trialOf(key)){
        const t=trialOf(key);
        if(cg.card||cg.trial&&!cg.trial.done||t.pair)return;
        setTarget(m.player);setScreen(t.screen===2?2:3);setSub3(t.extra?'extra':'trials');
        hostLatest.current.startTrial365?.(key,m.player,[]);
      }else return;
      m.ok=true
    };
    window.addEventListener('experience365',jump);
    return ()=>window.removeEventListener('experience365',jump)
  });
  React.useEffect(() => {
    if (passive) return undefined;
    const onHost = (ev) => {
      const m = ev.detail || {};
      if (String(m.sessionCode || '').toUpperCase() !== String(sessionCode || '').toUpperCase()) return;
      const L = hostLatest.current;
      if (!L.cg || !L.up) return;
      const next = directorNext({ cg: L.cg, players: L.players, polls: L.polls });
      const plan = planHostCmd(m, { cg: L.cg, players: L.players, directorKey: next?.kind === 'flow' ? next.key : null });
      if (L.reh) L.up((c) => hostMark(c, plan, m.action)); // 29.1.0 · η πρόβα γράφει τι έγινε με κάθε εντολή
      if (plan.skip) { L.log(`📱 Κινητό: ${plan.skip}`); return; }
      if (plan.do === 'director') { L.up((c) => next.run(c)); L.log(`📱🎬 ${next.label}`); }
      else if (plan.do === 'stop') L.toggleStop?.();
      else if (plan.do === 'standby') L.up((c) => E.setStandby(c, c.status !== 'standby'));
      else if (plan.do === 'undo') { L.up((c) => E.undo(c)); L.log('📱 ↶ Αναίρεση τελευταίας κίνησης'); }
      else if (plan.do === 'trial') L.resolve(plan.outcome);
      else if (plan.do === 'card') L.cardResult(plan.outcome);
      else if (plan.do === 'cardOpt') { const o = cardOf(L.cg.card?.id)?.opts?.[plan.opt]; if (o) L.cardOpt(o); }
      else if (plan.do === 'mini') { L.up((c) => startMini(c, plan.key, plan.pid)); L.log(`🖥️ Control Panel: mini-game ${plan.key} · ${L.nameOf(plan.pid)}`); }
      else if (plan.do === 'miniEnd') L.up((c) => closeMini(c));
      else if (plan.do === 'golden') { L.up((c) => X11.startGolden(c)); L.log('⭐ Χρυσή ερώτηση στην TV & στα κινητά'); } // 11.0.0
      else if (plan.do === 'goldenEnd') L.up((c) => X11.endGolden(c));
      else if (plan.do === 'twist') { L.up((c) => X11.startTwist(c, L.players)); L.log('🎲 Γεγονός ηπείρου'); }
      else if (plan.do === 'lounge') { L.up((c) => loungePick(c, plan.card)); L.log(`🛋️ Κάρτα Lounge στην TV: ${LOUNGE_CARDS[plan.card]?.text || ''}`); } // 5.0
      else if (plan.do === 'wheel') { L.up((c) => G.spinWheel(c, plan.wheelId, plan.pid, plan.force ? { allowedIds: [plan.force] } : {}).cg); L.log(`🎡 Τροχός ${plan.wheelId} · ${L.nameOf(plan.pid)}`); } // 4.0.0
      else if (plan.do === 'points') L.up((c) => E.logLine(E.applyDelta(c, plan.pid, { points: plan.delta }), `📱 ✎ ${L.nameOf(plan.pid)}: ${plan.delta > 0 ? '+1' : '−1'} πόντος`));
    };
    window.addEventListener('dot-host', onHost);
    return () => window.removeEventListener('dot-host', onHost);
  }, [passive, sessionCode]);

  if (!cg) {
    return (
      <div className="mvg"><Panel title="🎬 DEAL OF TEMPATIONS · διάλεξε ροή" accent="gold">
        <p className="text-sm opacity-80">Ο χάρτης των ηπείρων γίνεται μία ενιαία ιστορία. Πόντοι, Λεία, Tokens, Καταζητούμενη και συμμαχίες περνούν από πράξη σε πράξη χωρίς να μηδενίζουν.</p>
        {!mirror && <StudioStart players={players} code={sessionCode} format={state?.eventFormat} disabled={!players.length || stopped} onStart={(plan)=>start(plan.format,{plan})} />}
        <WorldMap className="aspect-[2/1] w-full rounded-2xl" />
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.values(FORMATS).map((f) => (
            <div key={f.id} className="mvg-glass mvg-3d space-y-2 p-4">
              <div className="text-lg font-bold">{f.label}{state?.eventFormat===f.id && <small className="block text-amber-300">✓ Ροή βραδιάς</small>}</div>
              <p className="text-sm opacity-75">{f.text}</p>
              <ol className="space-y-0.5 text-xs opacity-70">{f.acts.map((a, i) => <li key={i}>{i + 1}. {continentOf(a.continent).name} — {a.title}</li>)}</ol>
              <Btn color="bg-amber-500" disabled={!players.length || stopped || (!!state?.eventFormat && state.eventFormat!==f.id)} onClick={() => start(f.id)}>▶ Ξεκίνα</Btn>
            </div>
          ))}
        </div>
        {!mirror && !state?.eventFormat && <NightPlanner disabled={!players.length || stopped} onStart={(plan) => start(plan.format, { plan })} />}
        {!mirror && (!state?.eventFormat || !!state?.booking) && <BachSetup players={players} stopped={stopped} onStart={startBach} />}
        {sessionCode && !mirror && <ReadinessCheck state={state} sessionCode={sessionCode} updateState={updateState} />}
        {/* 12.0.0 · Πρόβα χωρίς κόσμο */}
        <div className="mvg-glass flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="font-bold">🤖 Πρόβα με εικονικές παίκτριες</div>
            <p className="text-sm opacity-75">Μπαίνουν «Ρομπο-» παίκτριες που ρίχνουν ζάρι, ανοίγουν κουτιά, ψηφίζουν και επιβεβαιώνουν ποινές μόνες τους. Δοκιμάζεις όλη τη βραδιά, TV και φώτα, χωρίς κόσμο.</p>
          </div>
          {botsOn ? <Btn onClick={removeBots}>Βγάλε τις εικονικές</Btn> : <Btn color="bg-amber-500" disabled={stopped} onClick={addBots}>🤖 Βάλε εικονικές</Btn>}
        </div>
        {botsOn && isFullAutoAllowed(players) && (
          <div className="mvg-glass flex flex-wrap items-center gap-2 p-4">
            <div className="min-w-0 flex-1"><div className="font-bold">🎬 Πλήρης αυτόματη πρόβα</div><p className="text-sm opacity-75">Όλο το παιχνίδι τρέχει μόνο του (Γρήγορο σετ) και τη βλέπεις στην TV.</p></div>
            <Btn color="bg-emerald-600" disabled={stopped} onClick={() => { start('quick'); setFullAuto(true, 'normal'); }}>▶ Κανονική</Btn>
            <Btn color="bg-amber-500" disabled={stopped} onClick={() => { start('quick'); setFullAuto(true, 'fast'); }}>⚡ Γρήγορη</Btn>
            <Btn color="bg-yellow-600" disabled={stopped} onClick={() => { start('quick', { vip: true }); setFullAuto(true, 'fast'); }}>💎 Πρόβα VIP</Btn>
            {players.length >= 3 && <Btn color="bg-[color:var(--pg-c2305e,#C2305E)]" disabled={stopped} onClick={() => { startBach('quick', rehearsalBachCfg(players)); setFullAuto(true, 'fast'); }}>👰 Πρόβα Bachelorette</Btn>}
            {sessionCode && <a className="text-sm underline" href={`/tv?code=${encodeURIComponent(sessionCode)}&view=wall`} target="_blank" rel="noreferrer">🪟 Παράθυρα στην TV ↗</a>}
          </div>
        )}
      </Panel></div>
    );
  }

  const act = E.currentAct(cg);
  const status = cg.status || 'transition';
  const now = Date.now();
  const pace = E.actPace(cg, now); // 23.2.0
  const checklist = actChecklist(mg, now); // 23.3.0
  const alerts = pendingAlerts(mg, now, nameOf); // 23.3.0
  const allowed = () => true; // 22.2.0 · χωρίς όρια: κάθε ποινή/δοκιμασία ισχύει για όλες
  const pickTarget = target || cg.drawn?.pid || '';
  const nightOk = players; // 22.2.0 · χωρίς όρια
  const PlayerSelect = ({ value, onChange, list = players, label = 'Παίκτρια' }) => (
    <select className="ui-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">— {label} —</option>{list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );

  const draw = (list) => {
    const { cg: next, pid } = E.drawPlayer(cg, players, { eligible: list });
    if (!pid) { log('⏭ Καμία διαθέσιμη παίκτρια για κλήρωση'); return; }
    setMg({ cg: E.logLine(next, `🎲 Κλήρωση: ${nameOf(pid)}`) });
    setTarget(pid);
    sfx.click?.();
  };
  const startTrial = (id, pid = pickTarget, execs = executors) => {
    const t = trialOf(id);
    if (!pid) return;
    if (t.needsBare && !E.isBareFoot(E.statsOf(cg, pid).state)) { if (!window.confirm(`Η ${nameOf(pid)} δεν έχει ακόμα γυμνό πέλμα. Να ξεκινήσει το γαργάλημα;`)) return; }
    up((c) => E.logLine(E.startTrial({ ...c, card: null }, id, pid, { executors: execs }), `${t.icon} ${t.title}: ${nameOf(pid)}`));
  };
  const resolve = (outcome) => {
    const t = cg.trial && trialOf(cg.trial.id);
    if (!t) return;
    up((c) => E.logLine(outcome === 'pass' ? E.passTrial(c, cg.trial.pid) : E.resolveTrial(c, outcome), `${outcome === 'win' ? '✅' : outcome === 'lose' ? '❌' : '⏭'} ${t.title} · ${nameOf(cg.trial.pid)}${outcome === 'win' ? ` · ${fmt(t.win)}` : outcome === 'lose' ? ` · ${fmt(t.lose)}` : ' · ΠΑΣΟ'}`));
    if (outcome === 'lose' && t.lose.next) setTimeout(() => startTrial(t.lose.next, cg.trial.pid), 0);
    sfx[outcome === 'lose' ? 'fail' : 'ok']?.();
  };
  const piece = (pid, p, outcome = 'win') => {
    if (!pid) return;
    if (outcome === 'lose') { up((c) => E.logLine(E.applyDelta(c, pid, trialOf('shoe').lose, { penalty: true }), `❌ ${nameOf(pid)} αρνήθηκε/καθυστέρησε (−2, +1 Καταζητούμενη)`)); return; }
    const res = E.removePiece(cg, pid, p);
    if (!res.ok) { log('Αυτό το κομμάτι δεν μπορεί να βγει ακόμα (πρώτα το παπούτσι του ίδιου ποδιού).'); return; }
    const t = trialOf(p.startsWith('shoe') ? 'shoe' : 'sock');
    setMg({ cg: E.logLine({ ...E.applyDelta(res.cg, pid, t.win), trial: { id: t.id, pid, at: Date.now(), done: true, side: p, executors: [], until: null, secs: 0, outcome: 'win' }, card: null }, `${t.icon} ${nameOf(pid)}: ${STATE_LABELS[p]} βγήκε (${fmt(t.win)})`) });
  };
  const sendCard = (id, pidOverride = '') => {
    const card = cardOf(id);
    if (!card) return;
    let pid = pidOverride || pickTarget;
    if (card.target === 'wanted') pid = E.wantedOne(cg, players) || rank[0]?.id || pid;
    let pid2 = '';
    if (card.pair) { const others = players.filter((p) => p.id !== pid); pid2 = (id === 'blackmarket' && others.find(p => p.id === recipient)?.id) || others[Math.floor(Math.random() * others.length)]?.id || ''; }
    up((c) => {
      let out = { ...c, trial: null, card: { id, pid, pid2, prompt: prompt.trim(), at: Date.now() } };
      if (card.vote && card.vote !== 'final' && card.vote !== 'risk') out = E.openVote(out, { kind: card.vote, q: card.title, cardId: id, pid });
      if (card.vote === 'final') out = E.openVote(out, { kind: 'final', q: card.title, cardId: id });
      if (card.vote === 'risk') out = E.openVote(out, { kind: 'risk', roster: players, q: card.title, cardId: id });
      return E.logLine(out, `🎴 ${card.title}${pid ? ` → ${nameOf(pid)}` : ''}${pid2 ? ` & ${nameOf(pid2)}` : ''}`);
    });
    setPreviewCard(''); setPrompt('');
  };
  const cardResult = (outcome) => {
    const card = cg.card && cardOf(cg.card.id);
    if (!card || !cg.card.pid) return;
    const d = outcome === 'win' ? card.win : card.lose;
    up((c) => E.logLine(E.applyDelta(c, c.card.pid, d, { penalty: outcome === 'lose' }), `${outcome === 'win' ? '✅' : '❌'} ${card.title} · ${nameOf(cg.card.pid)} · ${fmt(d)}`));
  };

  // 23.1.0 · κουμπί αποτελέσματος της κάρτας (Ενότητα 15): both → και στις δύο, other → στη δεύτερη παίκτρια.
  const cardOpt = (o) => {
    const card = cg.card && cardOf(cg.card.id);
    if (!card || !cg.card.pid) return;
    up((c) => {
      const out = E.applyCardOpt(c, o);
      if (out === c) return c;
      return E.logLine(out, `🎴 ${card.title} · ${nameOf(c.card.pid)}${(o.both || o.other) && c.card.pid2 ? ` & ${nameOf(c.card.pid2)}` : ''} · ${o.label}`);
    });
  };

  // 28.0.0 · τα τελευταία εργαλεία για τις εντολές του κινητού (/host)
  hostLatest.current = { startTrial365:startTrial, cg, players, polls: state?.polls || {}, resolve, cardResult, cardOpt, up, log, nameOf, toggleStop: ctx.toggleStop, reh: !!state?.rehearsalAuto?.on && isFullAutoAllowed(players) };
  const onAir = onAirLabel(cg, nameOf, now);
  const Bar = (
    <div className="mvg-glass mvg-hud cx-head -mx-1 space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {/* 11.0.0 · Κονσόλα σκηνοθέτη */}
        <span className="show-title text-[20px]">Κονσόλα</span>
        {botsOn && <span className="rounded-full bg-[color:var(--pg-f7e3a8,#F7E3A8)] px-2.5 py-0.5 text-xs font-black text-black" title="Παίζουν εικονικές παίκτριες">🤖 ΠΡΟΒΑ</span>}
        {/* 29.0.0 · 💎 VIP βραδιά (παρέες χωρίς όρια) */}
        {!mirror && <button type="button" onClick={() => { if (cg.vip || window.confirm('💎 VIP βραδιά (παρέα χωρίς όρια): η Εναλλακτική κοστίζει −4 και οι πιο έντονες ποινές έχουν προτεραιότητα. Το ΣΤΟΠ μένει πάντα. Ενεργοποίηση;')) up((c) => E.setVip(c, !c.vip)); }} className={`rounded-full px-2.5 py-0.5 text-xs font-black ${cg.vip ? 'bg-gradient-to-r from-[color:var(--pg-f7e3a8,#F7E3A8)] to-[color:var(--pg-b8892b,#B8892B)] text-black' : 'bg-white/10'}`}>{cg.vip ? '💎 VIP' : '💎 VIP: off'}</button>}
        <span className="show-lower text-[13px]"><span className="flex items-center gap-1.5"><span className="gx-live-dot" />{status === 'active' ? 'ΣΤΟΝ ΑΕΡΑ' : STATUS_LABEL[status]}</span></span>
        <span className="font-semibold">Πράξη {String(act.index + 1).padStart(2, '0')} / {String(act.total).padStart(2, '0')} · {act.info.name}</span>
        {act.day && <span className="opacity-60">Ημέρα {act.day}</span>}
        <span className="flex gap-1">{E.actsOf(cg).map((_, i) => <span key={i} title={`Πράξη ${i + 1}`} className={`h-2 w-5 rounded-full ${(cg.conquered || {})[i] ? 'bg-emerald-500' : i === act.index ? 'bg-amber-400' : 'bg-white/15'}`} />)}</span>
        {cg.actStartedAt && status === 'active' && <span className={`tabular-nums ${pace.level === 'over' ? 'font-bold text-[var(--dot-red,#FF3B5C)]' : pace.level === 'warn' ? 'font-bold text-[#FF9F0A]' : 'opacity-70'}`}>⏱ {pace.mins}′ / ~{pace.target}′</span>}
        {/* 23.2.0 · Ρυθμός ανά πράξη */}
        {status === 'active' && pace.level !== 'ok' && (
          <span className="flex w-full flex-wrap items-center gap-2 rounded-xl bg-[#FF9F0A]/15 px-2 py-1 text-xs">
            <b>{pace.level === 'over' ? '⏰ Η πράξη έχει ξεφύγει' : '⏰ Η πράξη έφτασε τον στόχο'} ({pace.mins}′ / ~{pace.target}′)</b>
            <span>Παράλειψε ένα προαιρετικό (κάρτα, αποστολή ή 2ο παιχνίδι) και πήγαινε προς το κλείσιμο.</span>
            {(cg.pace || 'normal') !== 'relaxed' && cg.format !== 'quick' && <Btn color="bg-amber-600" onClick={() => { up((c) => ({ ...c, pace: 'relaxed' })); log('🎚️ Ρυθμός: Χαλαρός (η πράξη αργούσε)'); }}>🎚️ Χαλαρός ρυθμός</Btn>}
          </span>
        )}
        {/* 23.3.0 · Upgrade 2.0 / 3α: λίστα πράξης (✅ έγινε / ⬜ μένει) */}
        {!simple && checklist.length > 0 && <span className="flex w-full flex-wrap gap-1.5 text-xs">{checklist.map((c) => <span key={c.id} className={`rounded-full px-2 py-0.5 ${c.done ? 'bg-emerald-600/25 text-emerald-200' : c.optional ? 'bg-white/10 opacity-70' : 'bg-[#FF9F0A]/20 font-bold text-[#FFD08A]'}`}>{c.done ? '✅' : '⬜'} {c.icon} {c.label}</span>)}</span>}
        {/* 23.3.0 · Upgrade 2.0 / 3β: υπενθυμίσεις για ό,τι έμεινε ανοιχτό */}
        {alerts.map((a) => <span key={a.id} className="w-full rounded-xl bg-[color:color-mix(in_srgb,var(--pg-ff3b5c,#FF3B5C)_15%,transparent)] px-2 py-1 text-xs font-bold text-[#FF8FA3]">{a.text}</span>)}
        <span className="ml-auto flex gap-2">
          <Btn disabled={!(cg.undo || []).length} onClick={() => { up((c) => E.undo(c)); log('↶ Αναίρεση τελευταίας κίνησης'); }}>↶ Αναίρεση</Btn>
          {/* 23.0.0 · Skip / Εναλλακτική Ποινή: αρνείται 18+ ή σφηνάκι → −2 πόντοι, κλείνει η ατομική σκηνή της */}
          <select aria-label="Ποια αρνείται" value={skipPid || cg.trial?.pid || cg.wheel?.pid || cg.tod?.pid || ''} onChange={(e) => setSkipPid(e.target.value)} className="ui-input !w-auto">
            <option value="">Ποια αρνείται;</option>
            {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <Btn disabled={!(skipPid || cg.trial?.pid || cg.wheel?.pid || cg.tod?.pid)} onClick={() => { const pid = skipPid || cg.trial?.pid || cg.wheel?.pid || cg.tod?.pid; up((c) => E.skipPenalty(c, pid)); log(`⏭ Skip · ${nameOf(pid)}: εναλλακτική ποινή −${E.refusePenaltyOf(cg)}`); setSkipPid(''); }}>⏭ Skip / Εναλλακτική</Btn>
        </span>
      </div>
      {simple ? (
        <div className="flex justify-end gap-2">{cg.bach && <button type="button" onClick={() => setScreen(screen === 10 ? 1 : 10)} className="mvg-tab">{screen === 10 ? '🗺️ Πίσω στο παιχνίδι' : '👰 Bachelorette'}</button>}<button type="button" onClick={() => toggleSimple(false)} className="mvg-tab">☰ Πλήρης προβολή (όλες οι οθόνες)</button></div>
      ) : (
      <div className="mvg-tabs" role="tablist">
        {SCREENS.filter((s) => !s.more || moreTabs || screen === s.id).map((s) => <button key={s.id} type="button" role="tab" aria-selected={screen === s.id} onClick={() => setScreen(s.id)} className="mvg-tab">{s.icon} {s.label}</button>)}
        {cg.bach && <button type="button" role="tab" aria-selected={screen === 10} onClick={() => setScreen(10)} className="mvg-tab">👰 Bachelorette</button>}
        <button type="button" onClick={() => setMoreTabs((v) => !v)} className="mvg-tab" aria-expanded={moreTabs}>{moreTabs ? '✕ Λιγότερα' : '⋯ Περισσότερα'}</button>
        {!mirror && <button type="button" onClick={() => toggleSimple(true)} className="mvg-tab">✨ Απλή προβολή</button>}
      </div>
      )}
    </div>
  );
  const OnAir = (
    <div className="gx-onair" aria-live="polite">
        <span className="gx-live-dot" style={{ fontSize: 14 }} />
        <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF6961]">Στον αέρα</span>
        <span className="min-w-0 truncate text-sm font-semibold">{onAir.icon} {onAir.text}</span>
      </div>
  );
  const Strip = (
    <div className="gx-strip" role="list" aria-label="Παίκτριες και σκορ">
        {rank.map((p, i) => (
          <div key={p.id} role="listitem" className="gx-strip-item" style={i === 0 ? { borderColor: 'rgba(232,194,107,.55)', background: 'rgba(232,194,107,.10)' } : undefined}>
            <PlayerAvatar name={p.name} color={colorOf(players, p.id)} size={30} />
            <span className="font-semibold">{i === 0 ? '👑 ' : ''}{p.name}{E.isResting(cg, p.id) ? ' 😮‍💨' : ''}{E.isJailed(cg, p.id) ? ' ⛓️' : ''}{cg.bach?.brideId === p.id && <span className="ml-1" style={{ color: '#F3DFAE' }} title="Η Νύφη">👰👑</span>}</span>
            <b className="show-led tabular-nums">{p.score}</b>
            {p.stats.wanted > 0 && <WantedStars n={p.stats.wanted} size={11} />}
          </div>
        ))}
      </div>
  );

  const trialLive = cg.trial && !cg.trial.done ? trialOf(cg.trial.id) : null;
  const TrialBox = trialLive && (
    <div className="space-y-2 rounded-2xl bg-[#3A0A12] p-3">
      {phonePhoto('trial:'+trialLive.id,cg.trial.at,trialArt(trialLive.id)) && <SmartImg src={phonePhoto('trial:'+trialLive.id,cg.trial.at,trialArt(trialLive.id))} hint={`mech_${trialLive.id}`} className="h-40 w-full rounded-xl" />}
      <div className="font-bold">{trialLive.icon} {trialLive.title} · {nameOf(cg.trial.pid)}{cg.trial.until ? ` · ⏱ ${E.trialSecondsLeft(cg, now)}″` : ''}</div>
      <div className="text-xs opacity-75">Επιτυχία: {fmt(trialLive.win)} · Ποινή: {fmt(trialLive.lose)}{trialLive.lose.warrant ? ' + Κάρτα Εντάλματος' : ''}</div>
      {trialLive.comp && <ExtraTrialWidget key={cg.trial.at} trial={trialLive} live={cg.trial} nameOf={nameOf} frozen={stopped} onAuto={(o) => resolve(o)} />}
      <div className="grid grid-cols-3 gap-2">
        <Btn color="bg-emerald-600" onClick={() => resolve('win')}>✅ Επιτυχία</Btn>
        <Btn color="bg-red-600" onClick={() => resolve('lose')}>❌ Ποινή</Btn>
        <Btn onClick={() => resolve('pass')}>⏭ ΠΑΣΟ · {E.passCost(cg, cg.trial.pid) ? '−' + E.passCost(cg, cg.trial.pid) : 'Δωρεάν'}</Btn>
      </div>
      {/* 23.1.0 · Βέτο & Προσφορά Λείας πριν κλειδώσει η κίνηση */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-black/30 p-2 text-sm">
        {phoneArt('v23_loot_offer') && <img src={phoneArt('v23_loot_offer')} alt="" className="max-h-40 w-full rounded-xl object-cover" />}
        <span>🤝 Προσφορά Λείας ({E.statsOf(cg, cg.trial.pid).loot} διαθέσιμη) προς</span>
        <select className="ui-input !w-auto" value={offerTo} onChange={(e) => setOfferTo(e.target.value)}>
          <option value="">— αντίπαλη —</option>
          {players.filter((p) => p.id !== cg.trial.pid).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {[1, 2].map((n) => <Btn key={n} color="bg-emerald-700" disabled={!offerTo || E.statsOf(cg, cg.trial.pid).loot < n} onClick={() => { const pid = cg.trial.pid; up((c) => E.logLine(E.lootOffer(c, pid, offerTo, n), `🤝 ΑΠΟΔΕΚΤΗ ΠΡΟΣΦΟΡΑ · ${nameOf(pid)} → ${nameOf(offerTo)} · ${n} Λεία`)); resolve('pass'); setOfferTo(''); }}>ΑΠΟΔΕΚΤΗ ΠΡΟΣΦΟΡΑ ({n} ΛΕΙΑ)</Btn>)}
        <Btn disabled={!offerTo} onClick={() => { log(`✋ ΑΠΟΡΡΙΨΗ ΠΡΟΣΦΟΡΑΣ · ${nameOf(cg.trial.pid)}`); setOfferTo(''); }}>ΑΠΟΡΡΙΨΗ ΠΡΟΣΦΟΡΑΣ</Btn>
      </div>
    </div>
  );

  return (
    <div className="mvg mvg-console space-y-4">
      {cg.bach && <style>{`.mvg{--ui-gold:${cg.bach.color || '#F4A7B9'};--ui-gold-soft:color-mix(in srgb,${cg.bach.color || '#F4A7B9'} 18%,transparent)}`}</style>}
      {(ownWall('tablet') || firstArt('bg_tablet_console')) && <div aria-hidden="true" className="mvg-bgimg" style={{ backgroundImage: `linear-gradient(180deg, rgba(5,5,8,.45), rgba(5,5,8,.68)), url("${ownWall('tablet') || firstArt('bg_tablet_console')}")` }} /> /* 26.1.1 · η ταπετσαρία Tablet και πίσω από την κονσόλα, πιο φωτεινά (όπως στο Admin) */}
      <div className="cx-top">{Bar}</div>
      {!mirror && <PrefetchPanel prefetch={state?.prefetch} updateState={updateState} disabled={stopped} />}
      {!mirror && <button type="button" onClick={() => setTable(true)} className="w-full rounded-[22px] border border-[color:var(--ui-gold,#E8C26B)] bg-black/40 px-4 py-2.5 text-left font-bold">🃏 Digital Table · το Tablet σαν τραπέζι</button>}
      {table && <React.Suspense fallback={null}><DigitalTable cg={cg} players={players} rank={rank} phase={phase} sendCard={sendCard} cardOpt={cardOpt} cardBlock={(o) => E.cardBlock(cg, o)} resolve={resolve} polls={state?.polls || {}} onStop={() => ctx.toggleStop?.()} disabled={stopped} close={() => setTable(false)} /></React.Suspense>}
      <aside className="cx-side">
        {OnAir}
        {Strip}
      {guideOn || simple ? (() => {
          const g = movieGuideStep({ mg, players, stopped, nameOf });
          return (
            <div className="gx-guide show-panel--gold flex items-start gap-3 rounded-[22px] p-3" role="status" aria-live="polite">
              <span className="text-3xl leading-none" aria-hidden="true">{g.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="show-kicker text-[11px]">🧭 Τώρα</div>
                <div className="show-title text-[22px]">{g.title}</div>
                <div className="text-sm opacity-80">{g.text}</div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {(() => {
                  const plan = autopilotPlan(g, cg, { stopped, players });
                  const key = plan ? `${g.id}:${plan.action}:${plan.pid || ''}:${cg.act}:${cg.status}:${cg.board?.rolls || 0}` : '';
                  const due = autoOn && plan?.auto && autoCancel !== key && autoSince.key === key ? autopilotDueAt(plan, autoSince.at) : null;
                  return (
                    <>
                      {plan && <button type="button" onClick={() => runPlan(plan)} className="h-14 min-w-[220px] rounded-full px-6 text-lg font-black text-black" style={{ background: 'linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 55%,var(--pg-b8892b,#B8892B))', boxShadow: '0 10px 30px rgba(232,194,107,.35)' }}>{plan.label} ➜</button>}
                      {due && <div className="text-right text-xs"><b className="show-led text-base">{Math.max(0, Math.ceil((due - Date.now()) / 1000))}″</b> αυτόματα · <button type="button" className="underline" onClick={() => setAutoCancel(key)}>Άκυρο</button></div>}
                    </>
                  );
                })()}
                {g.tab && g.tab !== screen && <Btn color="bg-amber-500" onClick={() => setScreen(g.tab)}>Πήγαινε εκεί →</Btn>}
                {/* 17.2.0 · Αυτόματος πιλότος σε πρώτο πλάνο: μεγάλος διακόπτης + Παύση (η βραδιά τρέχει μόνη της, εσύ μόνο επιβλέπεις) */}
                <div className="flex gap-2">
                  <button type="button" role="switch" aria-checked={autoOn} onClick={() => toggleAuto(!autoOn)}
                    className="flex h-12 items-center gap-2 rounded-full px-4 text-sm font-black"
                    style={{ background: autoOn ? 'linear-gradient(180deg,#30D158,#1f9a40)' : 'rgba(255,255,255,.1)', color: autoOn ? '#04140a' : '#fff', boxShadow: autoOn ? '0 0 24px rgba(48,209,88,.45)' : 'none' }}>
                    <span className="relative inline-block h-6 w-11 rounded-full" style={{ background: autoOn ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.2)' }}>
                      <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all" style={{ left: autoOn ? 22 : 2 }} />
                    </span>
                    🤖 ΠΙΛΟΤΟΣ {autoOn ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" disabled={status === 'finale'} onClick={() => up((c) => E.setStandby(c, c.status !== 'standby'))}
                    className="h-12 rounded-full bg-white/10 px-4 text-sm font-black disabled:opacity-40">{status === 'standby' ? '▶ Συνέχεια' : '⏸ Παύση'}</button>
                </div>
                {!simple && <button type="button" className="text-xs opacity-60 underline" onClick={() => toggleGuide(false)}>Κρύψε τον οδηγό</button>}
              </div>
            </div>
          );
        })() : (
          <div className="text-right"><button type="button" className="text-xs opacity-60 underline" onClick={() => toggleGuide(true)}>🧭 Δείξε τον οδηγό</button></div>
        )}
      </aside>
      <main className="cx-stage" ref={stageRef}><div className="cx-fit space-y-4" ref={fitRef}>
        {/* 34.0.0 · Εικόνα 2 του PDF: Πρόταση Σκηνής, Κατάσταση Παικτριών, ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ και κάτω μπάρα */}
        {(() => {
          // 33.3.0 · το σωστό επόμενο βήμα της βραδιάς μέσα στην κεντρική κάρτα (ένα κουμπί για όλη τη βραδιά)
          const g = movieGuideStep({ mg, players, stopped, nameOf });
          const plan = autopilotPlan(g, cg, { stopped, players });
          return (
        <StoryConsole cg={cg} up={up} players={players} sessionCode={sessionCode} log={log} stopped={stopped} toggleStop={ctx.toggleStop} mirror={passive}
          guide={g} plan={plan} runPlan={runPlan} more={!simple} camera={state?.camera || null} cameras={state?.cameras || []} updateState={passive ? null : updateState} scanCfg={state?.scanCfg || {}} muted={!!state?.muteAll} onMute={!passive && updateState ? () => updateState({ muteAll: !state?.muteAll }) : null}
          onNav={(id) => {
            if (id === 'film') { setFilmOpen(true); setTimeout(() => document.getElementById('dot-film')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); return; }
            if (id === 'more') { toggleSimple(!simple); return; }
            if (id === 'newgames') { setNgOpen(true); setTimeout(() => document.getElementById('dot-newgames')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); return; }
            if (id === 'games') setScreen(9);
            else if (id === 'wheels') setScreen(7);
            else if (id === 'mystery') { setScreen(7); setTimeout(() => document.getElementById('dot-mbox')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
            else { setDeckOpen(Date.now()); setTimeout(() => document.getElementById('dot-sounddeck')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
          }} />
          );
        })()}
        {!mirror && (filmOpen || cg.film) && <FilmControl cg={cg} up={up} mirror={passive} />}
        {!mirror && !passive && <LedgerPanel cg={cg} up={up} players={players} />}
        {!mirror && !passive && (ngOpen || cg.ng) && <NewGamesControl cg={cg} up={up} players={players} onClose={() => setNgOpen(false)} />}
        <LockDirector cg={cg} up={up} players={players} polls={state?.polls || {}} mirror={passive} stopped={stopped} />
        {cg.bach && <BachDirector cg={cg} up={up} players={players} polls={state?.polls || {}} log={log} mirror={passive} stopped={stopped} sessionCode={sessionCode} />}
      <style>{MOVIE_ZONES_CSS}</style>
      {!simple && <MovieZonesBar cg={cg} screen={screen} setScreen={setScreen} />}
      {FullAutoBar}
      {!mirror && !state?.rehearsal && introStep >= 0 && <TabletIntro step={introStep} setStep={setIntroStep} onClose={closeIntro} />}
      {!mirror && updateState && <div id="dot-sounddeck"><SoundDeck state={state} updateState={updateState} openSignal={deckOpen} /></div>}
      {!mirror && (cg.vip || players.some((p) => p.vipProfile?.vip29)) && <VipPanel cg={cg} players={players} up={up} onPrompt={(text) => { setPreviewCard('who'); setPrompt(text); setScreen(3); }} />}
      {sessionCode && !mirror && status === 'transition' && act.index === 0 && !cg.lastClosed && <ReadinessCheck state={state} sessionCode={sessionCode} compact onResult={setReadyBad} updateState={updateState} />}
      {/* 21.1.0 · v21: δική της καρτέλα + ό,τι τρέχει τώρα φαίνεται πάνω-πάνω σε ΚΑΘΕ καρτέλα */}
      {!mirror && screen === 9 && (
        <div className="space-y-4">
          <KickoffControl cg={cg} up={up} players={players} log={log} />
          <ContGamesControl cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} rehearsal={!!state?.rehearsal} />
          <V21CardsControl cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} rehearsal={!!state?.rehearsal} />
          <DigitalControl cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} rehearsal={!!state?.rehearsal} />
          <XGamesControl cg={cg} up={up} players={players} log={log} stopped={stopped} />
          <PartyExtrasControl cg={cg} up={up} players={players} log={log} />
          <TournamentControl cg={cg} up={up} players={players} log={log} emblems={state?.villa?.emblems || {}} />
          {updateState && <VillaControl state={state} updateState={updateState} cg={cg} />}
        </div>
      )}
      {/* 34.0.0 · PDF #6: η Βίλα στήνεται από την αρχή, πριν την Πράξη 1 */}
      {!mirror && updateState && screen !== 9 && status === 'transition' && act.index === 0 && !cg.lastClosed && <VillaControl state={state} updateState={updateState} cg={cg} />}
      {!mirror && screen !== 9 && (kickActive(cg) || cg.cgame || cg.vcard || cg.dgame || xActive(cg) || cg.battle || cg.boss || (cg.tour && cg.tour.phase !== 'done')) && (
        <div className="space-y-3 rounded-[22px] p-2" style={{ boxShadow: '0 0 0 2px #FF3B5C, 0 0 30px rgba(255,59,92,.25)' }}>
          <div className="px-2 pt-1 text-xs font-black uppercase tracking-[0.2em] text-[#FF6961]">🔴 Τώρα στον αέρα</div>
          {kickActive(cg) && <KickoffControl cg={cg} up={up} players={players} log={log} />}
          {cg.cgame && <ContGamesControl cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} rehearsal={!!state?.rehearsal} />}
          {cg.vcard && <V21CardsControl cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} rehearsal={!!state?.rehearsal} />}
          {cg.dgame && <DigitalControl cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} rehearsal={!!state?.rehearsal} />}
          {xActive(cg) && <XGamesControl cg={cg} up={up} players={players} log={log} stopped={stopped} />}
          {(cg.battle || cg.boss) && <PartyExtrasControl cg={cg} up={up} players={players} log={log} finale={status === 'finale'} />}
          {cg.tour && cg.tour.phase !== 'done' && <TournamentControl cg={cg} up={up} players={players} log={log} emblems={state?.villa?.emblems || {}} />}
        </div>
      )}

      <V24Alerts cg={cg} up={up} players={players} mirror={mirror} />{/* 24.0.0 · ⏸ Παύση & 🪑 Θέσεις πράξης */}
      {screen === 1 && <Panel title="⚖️ Δικαστής · 🎡 Τροχός ομάδων · 🙋 Εθελόντρια · 🪑 Θέσεις" accent="gold"><V24Panel cg={cg} up={up} players={players} /></Panel>}{/* 24.0.0 */}
      {screen === 1 && <Panel title="🕒 Σενάριο βραδιάς"><NightTimeline cg={cg} /><div className="mt-3"><b className="text-sm">⚡ Wild events</b><WildCtl cg={cg} up={up} players={players} /></div></Panel>}{/* 23.1.0 */}
      {screen === 1 && <Panel title="✅ Λίστα προετοιμασίας"><NightPrep cg={cg} up={up} /></Panel>}{/* 23.1.0 */}
      {screen === 1 && <Panel title="🔨 Δημοπρασία στάσεων" accent="gold"><AuctionControl cg={cg} up={up} players={players} stopped={stopped} nameOf={nameOf} log={log} /></Panel>}{/* 27.4.0 */}
      {screen === 1 && <Panel title="⏱ Ρεκόρ αντοχής" accent="gold"><HoldControl cg={cg} up={up} stopped={stopped} players={players} nameOf={nameOf} log={log} /></Panel>}{/* 27.4.0 */}
      {screen === 1 && <Panel title="🔐 Κρυφή Στάση" accent="gold"><PickControl cg={cg} players={players} up={up} sessionCode={sessionCode} log={log} /></Panel>}{/* 27.3.0 */}
      {screen === 1 && <Panel title="🔐 Escape Control Room" accent="gold"><EscapeControl cg={cg} players={players} up={up} log={log} /></Panel>}{/* 22.0.0 */}
      {screen === 1 && (
        <Panel title="🗺️ Χάρτης των ηπείρων & Πράξεις" accent="gold">
          {world().enabled ? <WorldView cg={cg} players={players} controls nameOf={nameOf} /> : <WorldMap ring={!!cg.bach} active={status === 'active' || status === 'transition' ? act.continent : null} conquered={cg.conquered} names={names} className="aspect-[2/1] w-full rounded-2xl" />}{/* 21.0.0 · The World of Tempations */}
          <div className="mvg-glass mvg-3d flex gap-3 p-3 text-sm">
            {contArt('card', act.continent) && <img src={contArt('card', act.continent)} alt="" className="w-28 shrink-0 rounded-2xl object-cover shadow-xl" style={{ aspectRatio: '4/5' }} />}
            <div>
            <div className="font-bold">ΠΡΑΞΗ {String(act.index + 1).padStart(2, '0')}: {act.title} · {act.info.name}{act.when ? ` · ${act.when}` : ''}</div>
            <p className="opacity-80">{act.text}</p>
            <p className="mt-1 text-xs opacity-60">Γύροι ηπείρου: {act.info.rounds}</p>
            </div>
          </div>
          {cg.mvp?.pid && status !== 'active' && (
            <div className="rounded-xl bg-[color:var(--pg-1c1820,#1c1820)] p-3 text-sm">
              {phoneArt('v23_mvp_act') && <img src={phoneArt('v23_mvp_act')} alt="" className="mb-2 max-h-40 w-full rounded-xl object-cover" />}
              <div className="font-bold">🏅 MVP Πράξης: {nameOf(cg.mvp.pid)}{cg.mvp.perk ? ` · ${E.MVP_PERKS.find((x) => x.id === cg.mvp.perk)?.label}` : ' · διαλέγει ένα προνόμιο για την επόμενη πράξη'}</div>
              {!cg.mvp.perk && <div className="mt-2 flex flex-wrap gap-2">{E.MVP_PERKS.map((p) => <Btn key={p.id} color="bg-amber-600" onClick={() => up((c) => E.setMvpPerk(c, p.id, players))}>{p.label}</Btn>)}</div>}
              {cg.mvp.perk && <div className="mt-1 opacity-70">{E.MVP_PERKS.find((x) => x.id === cg.mvp.perk)?.text}</div>}
            </div>
          )}
          {!mirror && <ResumeCard cg={cg} up={up} />}
          {!mirror && !ra.on && <DirectorCard timer={mg.timer} cg={cg} up={up} players={players} polls={state?.polls || {}} off={!!mg.directorOff} setOff={(v) => setMg({ directorOff: v })} log={log} />}
          <MandatoryPanel ctx={ctx} cg={cg} up={up} players={players} allowed={allowed} />
          <div className="grid gap-2 sm:grid-cols-3">
            <Btn color="bg-emerald-600" disabled={!!cg.conquered?.[act.index] || status === 'active' || status === 'finale' || G.mandatoryPending(cg) || kickActive(cg)} onClick={() => { if (act.index === 0 && !cg.lastClosed && readyBad > 0 && !window.confirm(`«Πριν ξεκινήσεις»: ${readyBad} ⛔ δεν έχουν φτιαχτεί. Ξεκινάς την Πράξη 1 παρόλα αυτά;`)) return; const prepMiss = N23.prepState(cg, N23.night()).missing; if (act.index === 0 && !cg.lastClosed && prepMiss.length && !window.confirm(`Λίστα προετοιμασίας · λείπουν: ${prepMiss.join(', ')}. Ξεκινάς παρόλα αυτά;`)) return; up((c) => { const o = E.startAct(c, players); return o.boardMode ? BD.boardStart(o, players) : o; }); log(`▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ ${act.index + 1}`); }}>▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ</Btn>
            <Btn color="bg-red-600" disabled={status !== 'active'} onClick={() => { if (window.confirm('Κλείσιμο πράξης: κλειδώνουν τα αποτελέσματα. Συνέχεια;')) up((c) => E.closeAct(IN.revealAlliances(c, players), players)); }}>■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ</Btn>
            <Btn color="bg-amber-500" disabled={status === 'active' || !cg.lastClosed || act.index >= act.total - 1 || (cg.conquered || {})[act.index + 1] || G.mandatoryPending(cg)} onClick={() => up((c) => E.goNext(c))}>➡️ ΜΕΤΑΒΑΣΗ ΣΕ ΕΠΟΜΕΝΗ ΗΠΕΙΡΟ</Btn>
            <Btn onClick={() => up((c) => E.setStandby(c, c.status !== 'standby'))}>{status === 'standby' ? '▶ ΤΕΛΟΣ ΔΙΑΛΕΙΜΜΑΤΟΣ' : '⏸ ΕΝΑΡΞΗ ΔΙΑΛΕΙΜΜΑΤΟΣ'}</Btn>
            <Btn color="bg-amber-500" disabled={status === 'finale'} onClick={() => { if (window.confirm('Πέρασμα στο Μεγάλο Φινάλε;')) up((c) => E.toFinale(c)); }}>👑 ΦΙΝΑΛΕ</Btn>
          </div>
          {/* 34.0.0 · Lounge: εναλλαγή ή επιλογή κάρτας συζήτησης όσο κρατά το διάλειμμα */}
          {status === 'standby' && (() => {
            const lc = loungeCard(cg, Date.now());
            return (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 p-2 text-sm">
                <b>🥂 Lounge:</b><span className="min-w-0 flex-1 opacity-85">{lc.icon} {lc.text}</span>
                <Btn onClick={() => up((c) => loungePick(c, (loungeCard(c, Date.now()).card || 0) + 1))}>⏭ Επόμενη κάρτα</Btn>
                <select aria-label="Διάλεξε κάρτα" className="ui-input" value="" onChange={(e) => e.target.value !== '' && up((c) => loungePick(c, Number(e.target.value)))}>
                  <option value="">Διάλεξε κάρτα…</option>
                  {LOUNGE_CARDS.map((k, i) => <option key={k.text} value={i}>{k.icon} {k.text}</option>)}
                </select>
              </div>
            );
          })()}
          {!mirror && <StudioAct key={cg.act} cg={cg} up={up} players={players} stopped={stopped} setScreen={setScreen}/>}
          <NightFlowTablet cg={cg} up={up} players={players} />
          <MarathonPlusTablet cg={cg} up={up} players={players} />
          <Release4Tablet cg={cg} up={up} players={players} state={state} updateState={updateState} log={log} />
          <BoardGamesTablet cg={cg} up={up} players={players} />
          <MarathonControl cg={cg} up={up} players={players} log={log} />
          {!mirror && <StudioControl cg={cg} up={up} players={players} state={state} updateState={updateState} log={log} />}
          <div className="space-y-1">
            <div className="text-sm font-semibold">⚡ Έκτακτο άλμα ηπείρου</div>
            <div className="flex flex-wrap gap-2">{CONTINENTS.map((c) => <Btn key={c.id} disabled={c.id === act.continent || G.mandatoryPending(cg)} onClick={() => { if (window.confirm(`Έκτακτο άλμα στο ${c.name};`)) up((x) => E.jumpTo(x, c.id)); }}>{c.no}. {c.name}</Btn>)}</div>
          </div>
          <MissionPanel ctx={ctx} pool={cg.bach ? BACH_MISSIONS : MOVIE_MISSIONS} title="📲 Μυστικές αποστολές (και σε Διάλειμμα)" onSuccess={(m, pid) => up((c) => E.applyDelta(c, pid, { points: m?.reward || 2 }))} onFail={(_m, pid) => up((c) => E.applyDelta(c, pid, { points: -1 }, { penalty: true }))} />
        </Panel>
      )}

      {screen === 2 && (
        <Panel title="🎲 Κλήρωση, Νύχια & Παπούτσια / Κάλτσες (ένα-ένα)" accent="gold">
          <div className="flex flex-wrap gap-2">
            <Btn color="bg-amber-500" onClick={() => draw(players)}>🎲 ΚΛΗΡΩΣΗ ΠΑΙΚΤΡΙΑΣ</Btn>
            <Btn onClick={() => { up((c) => ({ ...E.logLine(c, '💅 Άνοιξε η δήλωση νυχιών'), nailsOpen: !c.nailsOpen, card: c.nailsOpen ? c.card : null })); }}>{cg.nailsOpen ? '🔒 Κλείσιμο δήλωσης νυχιών' : '💅 ΑΝΟΙΓΜΑ ΔΗΛΩΣΗΣ ΝΥΧΙΩΝ'}</Btn>
            <PlayerSelect value={pickTarget} onChange={setTarget} label="Κληρωμένη" />
          </div>
          {cg.nailsOpen && <p className="text-xs opacity-70">{MOVIE_TV.nails.text}</p>}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>Κάρτα Ειδικού Χρώματος:</span>
            <select className="ui-input" value={specialColor} onChange={(e) => setSpecialColor(e.target.value)} aria-label="Χρώμα">{NAIL_COLORS.map((c) => <option key={c}>{c}</option>)}</select>
            <Btn onClick={() => { const hit = players.filter((p) => E.statsOf(cg, p.id).nail === specialColor); if (!hit.length) { log(`Καμία με ${specialColor}`); return; } up((c) => hit.reduce((acc, p) => E.applyDelta(acc, p.id, { points: 3 }, { undoable: false }), E.withUndo(E.logLine(c, `🎨 Ειδικό Χρώμα ${specialColor}: ${hit.map((p) => p.name).join(', ')} (+3)`)))); }}>🎨 ΚΑΡΤΑ ΕΙΔΙΚΟΥ ΧΡΩΜΑΤΟΣ</Btn>
          </div>
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="text-xs opacity-60"><th>Παίκτρια</th><th>Νύχια</th><th>Αρ. παπ.</th><th>Δεξ. παπ.</th><th>Αρ. κάλτσα</th><th>Δεξ. κάλτσα</th><th /></tr></thead>
            <tbody>{players.map((p) => {
              const s = E.statsOf(cg, p.id).state;
              const btn = (k) => <td key={k}><button type="button" disabled={!E.canRemove(s, k)} onClick={() => piece(p.id, k)} className={`rounded-lg px-2 py-1 text-xs ${s[k] === 'on' ? 'bg-white/10' : 'bg-[#45D98A]/20 text-[#7BE495]'} disabled:opacity-60`}>{VALUE_LABELS[s[k]]}</button></td>;
              return <tr key={p.id} className={`border-t border-white/10 ${pickTarget === p.id ? 'bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_10%,transparent)]' : ''}`}><td className="py-1.5 pr-2 font-semibold">{p.name}</td><td className="pr-2">{E.statsOf(cg, p.id).nail || '—'}</td>{['shoeL', 'shoeR', 'sockL', 'sockR'].map(btn)}<td><button type="button" onClick={() => piece(p.id, null, 'lose')} className="rounded-lg bg-red-600/30 px-2 py-1 text-xs">Άρνηση</button></td></tr>;
            })}</tbody></table></div>
          <p className="text-xs opacity-60">Κανόνας: 1 κομμάτι ανά γύρο· η κάλτσα βγαίνει μόνο από πόδι χωρίς παπούτσι. Βγάλσιμο: +2 πόντοι & +1 Λεία · άρνηση: −2 & +1 Καταζητούμενη. Με γυμνό πέλμα ξεκλειδώνει το «Γαργάλημα στα πόδια».</p>
        </Panel>
      )}

      {screen === 3 && (
        <Panel title="⛓️ Δράση, Χοροί & Δεσίματα" accent="gold">
          <div className="flex flex-wrap gap-2">
            <Btn color="bg-amber-500" onClick={() => draw(players)}>🎲 Κλήρωση</Btn>
            <PlayerSelect value={pickTarget} onChange={setTarget} label="Στόχος" />
            <select multiple className="ui-input h-20" value={executors} onChange={(e) => setExecutors([...e.target.selectedOptions].map((o) => o.value))} aria-label="Εκτελέστριες">
              {players.filter((p) => p.id !== pickTarget).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          {TrialBox}
          <SubTabs value={sub3} onChange={setSub3} tabs={[['trials', `⛓️ Δοκιμασίες (${TRIALS.filter((t) => t.screen === 3 && !t.extra).length})`], ['extra', `🎪 Έξτρα (${TRIALS.filter((t) => t.extra).length})`], ['cards', '🎴 Κάρτες']]} />
          {sub3 === 'trials' && <div className="grid gap-2 sm:grid-cols-2">
            {vipSort(TRIALS.filter((t) => t.screen === 3 && !t.extra), cg).map((t) => {
              return (
                <button key={t.id} type="button" disabled={!pickTarget || !!trialLive} onClick={() => startTrial(t.id)} className="rounded-2xl bg-[color:var(--pg-1c1820,#1c1820)] p-3 text-left disabled:opacity-40">
                  <div className="font-bold">{cg.vip && VIP_INTENSE_TRIALS.includes(t.id) ? '🔥 ' : ''}{t.icon} {t.title}{t.secs ? ` · ${t.secs}″` : ''}</div>
                  <div className="text-xs opacity-70">Επιτυχία {fmt(t.win)} · Ποινή {fmt(t.lose)}</div>
                </button>
              );
            })}
          </div>}
          {/* 24.2.0 · Έξτρα δοκιμασίες: τα διαδραστικά εργαλεία των παλιών μηχανών, με το ίδιο σκορ, TV και κινητά */}
          {sub3 === 'extra' && <div className="space-y-2 rounded-2xl bg-[#1A1410] p-3">
            <div className="font-semibold">🎪 Έξτρα δοκιμασίες ({TRIALS.filter((t) => t.extra).length})</div>
            <div className="text-xs opacity-70">Διάλεξε «Στόχο» (και για το Διπλό δέσιμο μία 2η στις εκτελέστριες). Στο Tablet ανοίγει το εργαλείο της δοκιμασίας· TV και κινητό τη δείχνουν όπως κάθε δοκιμασία.</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {vipSort(TRIALS.filter((t) => t.extra), cg).map((t) => (
                <button key={t.id} type="button" disabled={!pickTarget || !!trialLive || stopped || (t.pair && !executors.length)} onClick={() => startTrial(t.id)} className="rounded-2xl bg-[#2A2112] p-3 text-left disabled:opacity-40">
                  <div className="font-bold">{t.icon} {t.title}{t.secs ? ` · ${t.secs}″` : ''}</div>
                  <div className="text-xs opacity-70">Επιτυχία {fmt(t.win)} · Ποινή {fmt(t.lose)}{t.pair ? ' · 2 παίκτριες' : ''}</div>
                </button>
              ))}
            </div>
          </div>}
          {pickTarget && E.statsOf(cg, pickTarget).state.hands !== 'free' && <Btn onClick={() => { up((c) => E.logLine(E.releaseAll(c, pickTarget), `🔓 Απελευθέρωση / λήξη σκηνής: ${nameOf(pickTarget)}`)); }}>🔓 Απελευθέρωση / Λήξη σκηνής</Btn>}
          {sub3 === 'cards' && <div className="space-y-2 rounded-2xl bg-white/5 p-3">
            <div className="font-semibold">🎴 Τράπεζα καρτών — προεπισκόπηση πριν σταλεί</div>
            <div className="flex flex-wrap gap-1.5">{PHASES.map((p) => <button key={p.id} type="button" onClick={() => setPhase(p.id)} className={`rounded-full px-3 py-1 text-xs ${phase === p.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{p.title}</button>)}</div>
            <div className="flex flex-wrap gap-2">{MOVIE_CARDS.filter((c) => c.phase === phase && (!c.continent || c.continent === act.continent)).map((c) => <Btn key={c.id} onClick={() => setPreviewCard(c.id)}>{c.title}{cg.desk?.history?.[pickTarget]?.['card/'+c.id] && ' · ↻ '+cg.desk.history[pickTarget]['card/'+c.id].n}</Btn>)}</div>
            {cardPickOn() && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-black/30 p-2">
                {cg.cardPick
                  ? <><span className="text-sm">📱 {nameOf(cg.cardPick.pid)} διαλέγει κάρτα ({cg.cardPick.options.length} κλειστές)…</span><Btn onClick={() => up((c) => cancelPick(c))}>Άκυρο</Btn></>
                  : <Btn color="bg-[#8E6B1F]" onClick={() => { const pool = MOVIE_CARDS.filter((c) => c.phase === phase && (!c.continent || c.continent === act.continent) && !['final', 'risk'].includes(c.vote) && !c.pair); if (pickTarget && pool.length) up((c) => E.logLine(offerCards(c, pickTarget, pool, { prompt: prompt.trim() }), `🎴 ${nameOf(pickTarget)} διαλέγει κάρτα από το κινητό`)); }}>📱 Να διαλέξει από το κινητό ({cardPickCfg().count} κλειστές)</Btn>}
              </div>
            )}
            {previewCard && (
              <div className="space-y-2 rounded-xl bg-black/40 p-3">
                <div className="text-xs opacity-60">Προεπισκόπηση TV</div>
                <div className="font-bold">{cardOf(previewCard).title}</div>
                {players.map(p=>{
                  const h=cg.desk?.history?.[p.id]?.['card/'+previewCard];
                  return h && <div key={p.id} className="text-sm text-amber-300">↻ {p.name} · {h.n} εμφανίσεις · τελευταία στην πράξη {h.act+1} ({new Date(h.at).toLocaleTimeString('el-GR')})</div>;
                })}
                <div className="text-sm opacity-85">{cardOf(previewCard).text}</div>
                {previewCard === 'blackmarket' && <select className="ui-input" aria-label="Παραλήπτρια Token" value={recipient} onChange={e=>setRecipient(e.target.value)}><option value="">Τυχαία παραλήπτρια</option>{players.filter(p=>p.id!==pickTarget).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}
                <input className="ui-input w-full" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Δήλωση / θέμα για την TV (προαιρετικό)…" />
                <div className="flex gap-2"><Btn color="bg-amber-500" onClick={() => sendCard(previewCard)}>📺 Αποστολή σε TV & κινητά</Btn><Btn onClick={() => setPreviewCard('')}>Άκυρο</Btn></div>
              </div>
            )}
            {cg.card && (
              <div className="space-y-2 rounded-xl bg-[color:var(--pg-1c1820,#1c1820)] p-3 text-sm">
                <div className="font-semibold">Στην TV: {cardOf(cg.card.id)?.title}{cg.card.pid ? ` · ${nameOf(cg.card.pid)}` : ''}{cg.card.pid2 && ' → '+nameOf(cg.card.pid2)}</div>
                {cg.votes && <div>🗳️ {cg.votes.open ? `Ψήφοι ${E.votedCount(cg, players)}/${E.voteVoters(cg, players).length}` : 'Κλειστή'} · {E.tallyVotes(cg).map(([k, n]) => `${names[k] || k} ${n}`).join(' · ') || '—'}</div>}
                <div className="flex flex-wrap gap-2">
                  {cg.votes?.open && <Btn onClick={() => up((c) => E.closeVote(c))}>🔒 Κλείσιμο ψηφοφορίας</Btn>}
                  {cardOf(cg.card.id)?.opts
                    ? cardOf(cg.card.id).opts.map((o, i, arr) => <Btn key={o.label} color={i === 0 ? 'bg-emerald-600' : i === arr.length - 1 ? 'bg-red-600' : 'bg-amber-600'} disabled={!cg.card.pid || !!cg.card.done || !!E.cardBlock(cg,o)} onClick={() => cardOpt(o)}>{o.label}{!cg.card.done && E.cardBlock(cg,o) && ' · '+E.cardBlock(cg,o)}</Btn>)
                    : <>
                      <Btn color="bg-emerald-600" disabled={!cg.card.pid} onClick={() => cardResult('win')}>✅ Κέρδος</Btn>
                      <Btn color="bg-red-600" disabled={!cg.card.pid} onClick={() => cardResult('lose')}>❌ Ποινή</Btn>
                    </>}
                  {cg.card.done && <span className="self-center text-xs opacity-70">✓ {cg.card.done}</span>}
                  <Btn onClick={() => up((c) => ({ ...c, card: null, votes: null }))}>Τέλος κάρτας</Btn>
                </div>
              </div>
            )}
          </div>}
        </Panel>
      )}

      {screen === 4 && (
        <Panel title="🌙 Βράδυ στον Ύπνο" accent="gold">
          <div className="flex flex-wrap gap-2">
            <Btn color="bg-[#7a1f3d]" onClick={() => up((c) => E.logLine({ ...c, night: !E.isNight(c) }, E.isNight(c) ? '☀️ Τέλος νυχτερινής λειτουργίας' : '🌙 Νυχτερινή λειτουργία (σιωπηλή TV)'))}>{E.isNight(cg) ? '☀️ Κλείσιμο νύχτας / πρωινή ανασκόπηση' : '🌙 Νυχτερινή λειτουργία'}</Btn>
            <Btn onClick={() => up((c) => players.reduce((acc, p) => E.setState(acc, p.id, { outfit: 'pajamas' }), E.logLine({ ...c, pajamasAt: Date.now() }, `👘 ${MOVIE_TV.pajamas.title}`)))}>👘 Πέρασμα στις πιτζάμες</Btn>
          </div>
          <div className="flex flex-wrap gap-2">
            <PlayerSelect value={nightTarget} onChange={setNightTarget} list={nightOk.filter((p) => E.canRemove(E.statsOf(cg, p.id).state, 'sockL') || E.canRemove(E.statsOf(cg, p.id).state, 'sockR') || E.statsOf(cg, p.id).state.sockL === 'on')} label="Στόχος (έχει κάλτσα)" />
            <PlayerSelect value={nightExec} onChange={setNightExec} list={nightOk.filter((p) => p.id !== nightTarget)} label="Εκτελέστρια" />
            <Btn color="bg-amber-500" onClick={() => { const pool = nightOk.filter((p) => E.statsOf(cg, p.id).state.sockL === 'on' || E.statsOf(cg, p.id).state.sockR === 'on'); const pick = pool[Math.floor(Math.random() * pool.length)]; if (pick) setNightTarget(pick.id); }}>🎲 Κλήρωση στόχου</Btn>
            <Btn color="bg-[#7a1f3d]" disabled={!nightTarget || !nightExec || !!trialLive} onClick={() => startTrial('nightsock', nightTarget, [nightExec])}>🧦 Έναρξη νυχτερινού γύρου</Btn>
          </div>
          {TrialBox}
          <p className="text-xs opacity-60">Επιτυχία: εκτελέστρια +4 & +2 Λεία · στόχος −2 & +1 Καταζητούμενη · η κάλτσα σημειώνεται «Βγαλμένη στον ύπνο». Μία κάλτσα ανά απόπειρα.</p>
        </Panel>
      )}

      {screen === 5 && !mirror && <SubTabs value={sub5} onChange={setSub5} tabs={[['score', '👑 Σκορ & Κατάταξη'], ['extras', '🕵️ Μυστικός Στόχος · Μάχη · Εχθρός']]} />}
      {screen === 5 && !mirror && sub5 === 'extras' && <PartyExtrasControl cg={cg} up={up} players={players} log={log} finale={status === 'finale'} />}
      {screen === 5 && (mirror || sub5 === 'score') && (
        <Panel title="👑 Σκορ, Λεία, Μάρκες, Καταζητούμενη & Μεγάλο Δώρο" accent="gold">
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="text-xs opacity-60"><th>#</th><th>Παίκτρια</th><th>Σκορ</th><th>Πόντοι</th><th>Λεία</th><th>Μάρκες</th><th>Καταζητούμενη</th><th>Ζώνες</th></tr></thead>
            <tbody>{rank.map((p, i) => {
              const s = p.stats;
              const b = (delta, label) => <button type="button" onClick={() => up((c) => E.logLine(E.applyDelta(c, p.id, delta), `✎ ${p.name}: ${fmt(delta) || label}`))} className="rounded-md bg-white/10 px-1.5 text-xs">{label}</button>;
              return (
                <tr key={p.id} className="border-t border-white/10">
                  <td className="py-1.5 pr-2">{i + 1}</td><td className="pr-2 font-semibold">{p.name}</td><td className="pr-2 font-bold text-[color:var(--pg-e8c26b,#E8C26B)]">{p.score}</td>
                  <td className="pr-2 whitespace-nowrap">{b({ points: -1 }, '−')} {s.points} {b({ points: 1 }, '+')}</td>
                  <td className="pr-2 whitespace-nowrap">{b({ loot: -1 }, '−')} {s.loot} {b({ loot: 1 }, '+')}</td>
                  <td className="pr-2 whitespace-nowrap">{b({ tokens: -1 }, '−')} {s.tokens} {b({ tokens: 1 }, '+')}</td>
                  <td className="pr-2 whitespace-nowrap">{b({ wanted: -1 }, '−')} <span title={WANTED_LEVELS[s.wanted].label}>{s.wanted}</span> {b({ wanted: 1 }, '+')}</td>
                  <td className="whitespace-nowrap">{b({ zones: -1 }, '−')} {s.zones} {b({ zones: 1 }, '+')}</td>
                </tr>
              );
            })}</tbody></table></div>
          {/* Upgrade 2.0 §4 · κανόνες +1 Token (πάνω από 5 → +2 πόντοι, όπως παντού) */}
          <div className="rounded-2xl bg-white/5 p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <b>🪙 +1 Token για:</b>
              <select aria-label="Ποια κερδίζει Token" value={earnPid} onChange={(e) => setEarnPid(e.target.value)} className="ui-input !w-auto">
                <option value="">Ποια παίκτρια;</option>
                {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {TOKEN_EARN.map((t) => <button key={t.id} type="button" title={t.text} disabled={!earnPid} onClick={() => { up((c) => E.logLine(E.applyDelta(c, earnPid, { tokens: 1 }), `🪙 ${nameOf(earnPid)}: +1 Token · ${t.label}`)); setEarnPid(''); }} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs disabled:opacity-40">{t.icon} {t.label}</button>)}
            </div>
          </div>
          <p className="text-xs opacity-60">Τελικό Σκορ = Πόντοι + Λεία + Ζώνες Βίλας×3 + Ήπειροι×5 + μπόνους φινάλε · Καταζητούμενη 3 στο κλείσιμο πράξης: −2.</p>
          <details className="rounded-2xl bg-white/5 p-3 text-sm"><summary className="cursor-pointer font-semibold">🧾 Μητρώο κατάστασης παίκτριας (live)</summary>
            <div className="mt-2 space-y-2">{players.map((p) => {
              const s = E.statsOf(cg, p.id).state;
              return (
                <div key={p.id} className="space-y-1 rounded-xl bg-black/30 p-2">
                  <div className="font-semibold">{p.name}{s.hands === 'hogtie' ? ' · 🔒 Συνδυαστικό Δέσιμο' : ''}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.keys(STATE_OPTIONS).map((k) => (
                      <label key={k} className="text-xs">{STATE_LABELS[k]}<select className="ui-input ml-1 text-xs" value={s[k]} onChange={(e) => up((c) => E.setState(c, p.id, { [k]: e.target.value }))}>{STATE_OPTIONS[k].map((v) => <option key={v} value={v}>{VALUE_LABELS[v]}</option>)}</select></label>
                    ))}
                    <label className="text-xs"><input type="checkbox" checked={!!s.mask} onChange={(e) => up((c) => E.setState(c, p.id, { mask: e.target.checked }))} /> Μάσκα ύπνου</label>
                  </div>
                </div>
              );
            })}</div>
          </details>
          <div className="space-y-2 rounded-2xl bg-[#2A2112] p-3">
            <div className="font-semibold">🎁 Τελική κρίση & Μεγάλο Δώρο</div>
            {/* 22.4.0 · Tablet: Ζώνες Βίλας στην απονομή, Στέψη στην τελική κατάταξη */}
            {Object.keys(cg.villaZones || {}).length > 0 && phoneArt('v21_fin_villa_zones') && <img src={phoneArt('v21_fin_villa_zones')} alt="" className="max-h-40 w-full rounded-xl object-cover" />}
            {status === 'finale' && phoneArt('v21_fin_crowning') && <img src={phoneArt('v21_fin_crowning')} alt="" className="max-h-40 w-full rounded-xl object-cover" />}
            <div className="flex flex-wrap gap-2">
              <Btn disabled={!!(cg.finalApplied || E.pendingRisk(cg) || cg.boxTurn || cg.finalLock || cg.votes?.open)} onClick={() => up((c) => E.openVote({ ...c, card: { id: 'partyvote', at: Date.now() } }, { kind: 'final', q: 'Η Ψήφος της Παρέας', cardId: 'partyvote' }))}>🗳️ Ψήφος της Παρέας (+5/+3)</Btn>
              <Btn disabled={!!(cg.riskAsked || E.pendingRisk(cg) || cg.boxTurn || cg.finalLock || cg.votes?.open)} onClick={() => up((c) => E.openVote({ ...c, card: { id: 'lastrisk', at: Date.now() } }, { kind: 'risk', roster: players, q: 'Τελευταίο Ρίσκο', cardId: 'lastrisk' }))}>🎲 Τελευταίο Ρίσκο (Top 3)</Btn>
              <Btn color="bg-amber-500" disabled={!!(cg.finalApplied || cg.finalLock || cg.votes?.kind !== 'final' || !Object.keys(cg.finalVotes || {}).length)} onClick={() => up((c) => E.logLine(E.applyFinalVotes(c), '🗳️ Εφαρμόστηκε η Ψήφος της Παρέας'))}>✓ Εφαρμογή ψήφου παρέας</Btn>
            </div>
            <div className="text-xs opacity-70">Ψήφοι παρέας: {Object.keys(cg.finalVotes || {}).length}/{players.length}{cg.finalTally ? ` · ${cg.finalTally.map(([k, n]) => `${names[k]} ${n} (+${cg.voteBonuses?.[k] ?? 0})`).join(' · ')}` : ''}</div>
            <LastRisk cg={cg} players={players} up={up} />
            {/* 34.1.2 · 🎁 Μεγάλο Δώρο: το ορίζει η διοργανώτρια· η TV το δείχνει στη στέψη */}
            <label className="mvg-glass mvg-3d block space-y-2 p-3 text-sm font-semibold">
              <span className="flex items-center gap-3"><span className="dx-badge3d"><span className="dx-ph">🎁</span>ΜΕΓΑΛΟ ΔΩΡΟ</span>{cg.bigPrize ? <b className="gx-pop text-[color:var(--pg-f7e3a8,#F7E3A8)]">✓ στη στέψη: {cg.bigPrize}</b> : <span className="opacity-60">η TV το δείχνει στη στέψη</span>}</span>
              <input key={cg.bigPrize || ''} defaultValue={cg.bigPrize || ''} placeholder="π.χ. τρόπαιο/στέμμα, προσωπική αφίσα, συμβολικό δώρο"
                onBlur={(e) => { const v = e.target.value.trim(); if (v !== (cg.bigPrize || '')) { up((c) => ({ ...c, bigPrize: v })); log(`🎁 Μεγάλο Δώρο: ${v || '—'}`); } }}
                className="ui-input mt-1 font-normal" />
            </label>
            {phoneArt(FINAL_BOXES_PHOTO) && <img src={phoneArt(FINAL_BOXES_PHOTO)} alt="" className="max-h-40 w-full rounded-xl object-cover" />}
            <BoxesPanel cg={cg} players={players} up={up} />
            <div className="flex flex-wrap gap-2">
              {/* 23.2.0 · Σύνοψη βραδιάς (εικόνα / PDF) */}
              {status === 'finale' && (() => { const R = E.movieRecap(cg, players); return <div className="w-full"><ModeRecap state={{ sessionCode }} players={players} mg={mg} ranking={R.rank} awards={R.awards} scoreOf={(p) => p.score} acts={R.acts} highlights={R.highlights} startedAt={cg.startedAt} /></div>; })()}
              {/* 27.0.0 · Βιβλίο της Βραδιάς (PDF) για την κανονική βραδιά */}
              {status === 'finale' && !cg.bach && <Btn color="bg-amber-600" onClick={() => downloadNightBookPdf(cg, players, { winnerId: mg.movieWinner, code: sessionCode, snaps: state?.snaps || [] }).catch((e) => log(`⚠️ PDF: ${e?.message || e}`))}>📕 Βιβλίο της Βραδιάς (PDF)</Btn>}
              <Btn color="bg-emerald-600" disabled={status !== 'finale' || E.pendingRisk(cg) || !!cg.boxTurn || !!cg.votes?.open} onClick={() => { const w = E.finalWinner(cg, players); if (!w) { up((c) => X.startTieDuel(c, players)); log('⚖️ Ισοβαθμία στην κορυφή → Μονομαχία'); return; } up((c) => E.lockFinal(c, players)); setMg({ movieWinner: w?.id, villaQueen: w?.id }); log(`👑 Μεγάλη νικήτρια: ${w?.name || '—'} · 🔒 σκορ κλειδωμένο`); onFinish(); }}>■ Τέλος & αρχειοθέτηση</Btn>
            </div>
          </div>
        </Panel>
      )}

      {/* 24.0.0 · Bachelorette Edition: δική του καρτέλα + ό,τι τρέχει φαίνεται σε κάθε καρτέλα */}
      {!mirror && screen !== 10 && cg.bach?.live && !cg.bach.live.outcome && (
        <button type="button" onClick={() => setScreen(10)} className="w-full rounded-[22px] px-4 py-3 text-left font-bold" style={{ boxShadow: `0 0 0 2px ${cg.bach.color || '#F4A7B9'}`, background: 'rgba(58,21,48,.85)' }}>🔴 👰 Bachelorette στον αέρα: {cg.bach.live.icon} {cg.bach.live.title}{cg.bach.live.pid ? ` · ${nameOf(cg.bach.live.pid)}` : ''} → άνοιξε</button>
      )}
      {screen === 10 && cg.bach && <BachTablet cg={cg} up={up} players={players} log={log} polls={state?.polls || {}} snaps={state?.snaps || []} sessionCode={sessionCode} stopped={stopped} rehearsal={!!state?.rehearsal || players.some((p) => p.bot)} setScreen={setScreen} />}
      {(screen === 7 || cg.mbox) && <MysteryBoxControl cg={cg} up={up} players={players} log={log} stopped={stopped} mirror={passive} />}
      {screen === 7 && !mirror && <React.Suspense fallback={null}><MiniTablet cg={cg} up={up} players={players} /></React.Suspense>}
      {screen === 7 && !mirror && <React.Suspense fallback={null}><ArenaTablet cg={cg} up={up} players={players} /></React.Suspense>}
      {screen === 7 && !mirror && <LockTablet cg={cg} up={up} players={players} />}
      {screen === 7 && !mirror && <React.Suspense fallback={null}><TeamTablet cg={cg} up={up} players={players} /></React.Suspense>}
      {screen === 7 && <MovieGamesTablet selected365={picked365} ctx={ctx} cg={cg} up={up} players={players} allowed={allowed} />}
      {screen === 8 && <React.Suspense fallback={null}><MovieBoardTablet ctx={ctx} cg={cg} up={up} players={players} allowed={allowed} startTrial={startTrial} sendCard={sendCard} setScreen={setScreen} /></React.Suspense>}

      {screen === 6 && (
        <Panel title="🗄️ Admin & Αρχείο Στατιστικών" accent="gold">
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => up((c) => E.checkpoint(c, players, 'Χειροκίνητο σημείο'))}>📌 Σημείο επαναφοράς τώρα</Btn>
          </div>
          <div className="space-y-1 text-sm">
            <div className="font-semibold">Σημεία επαναφοράς (αυτόματα σε κάθε Έναρξη/Κλείσιμο πράξης)</div>
            {(cg.checkpoints || []).length === 0 && <div className="opacity-60">Κανένα ακόμα.</div>}
            {(cg.checkpoints || []).map((cp) => (
              <div key={cp.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
                <span>{new Date(cp.at).toLocaleString('el-GR')} · Πράξη {cp.act + 1} · {cp.label} · {cp.top.map((t) => `${t.name} ${t.score}`).join(', ')}</span>
                <Btn onClick={() => { if (window.confirm('ΕΠΑΝΑΦΟΡΑ σε αυτό το σημείο; Οι μεταγενέστερες αλλαγές χάνονται.')) up((c) => E.restoreCheckpoint(c, cp.id)); }}>↩ Επαναφορά</Btn>
              </div>
            ))}
          </div>
          <details className="text-sm"><summary className="cursor-pointer font-semibold">Χρονολόγιο ({(cg.log || []).length})</summary>
            <div className="mt-2 max-h-72 space-y-0.5 overflow-auto text-xs opacity-80">{(cg.log || []).map((l) => <div key={l.t + l.text}>{new Date(l.t).toLocaleTimeString('el-GR')} · {l.text}</div>)}</div>
          </details>
        </Panel>
      )}
      </div></main>
    </div>
  );
}

// Οδηγός πρώτης φοράς στο Tablet: 4 σύντομα βήματα, μία φορά ανά συσκευή.
const INTRO = [
  ['🧭', 'Ένα κουμπί', 'Πάνω-πάνω ο Οδηγός γράφει τι γίνεται τώρα. Πατάς το μεγάλο χρυσό κουμπί και η βραδιά προχωράει.'],
  ['📺', 'TV και κινητά', 'Ό,τι ξεκινάς εδώ φαίνεται αμέσως στην TV και στα κινητά. Οι πόντοι γράφονται μόνοι τους.'],
  ['↶', 'Λάθος ή άρνηση', '«Αναίρεση» γυρίζει πίσω την τελευταία κίνηση. «Skip / Εναλλακτική» όταν κάποια αρνείται (−2).'],
  ['🤖', 'Πιλότος', 'Με τον ΠΙΛΟΤΟ ON η βραδιά προχωράει μόνη της· εσύ μόνο επιβλέπεις. Το ΣΤΟΠ σταματά τα πάντα.'],
];
function TabletIntro({ step, setStep, onClose }) {
  const [icon, title, text] = INTRO[step];
  const last = step === INTRO.length - 1;
  return (
    <div role="dialog" aria-modal="true" aria-label="Οδηγός πρώτης φοράς" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-5">
      <div className="w-full max-w-md rounded-3xl bg-[color:var(--pg-141117,#141117)] p-6 text-center text-white shadow-2xl" style={{ boxShadow: '0 0 0 1.5px rgba(232,194,107,.5)' }}>
        <div className="text-5xl">{icon}</div>
        <div className="mt-3 text-xs tracking-[0.2em] text-[color:var(--pg-f7e3a8,#F7E3A8)]">ΒΗΜΑ {step + 1} / {INTRO.length}</div>
        <h2 className="mt-1 text-2xl font-black">{title}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-white/75">{text}</p>
        {last ? (
          <div className="mt-6 space-y-2">
            <button type="button" onClick={() => onClose(true)} className="h-14 w-full rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-lg font-black text-black">✨ Ξεκίνα με Απλή προβολή</button>
            <button type="button" onClick={() => onClose(false)} className="w-full rounded-full border border-white/20 py-3 text-sm text-white/75">Θέλω όλες τις οθόνες</button>
          </div>
        ) : (
          <div className="mt-6 flex gap-2">
            <button type="button" onClick={() => onClose()} className="flex-1 rounded-full border border-white/20 py-3 text-sm text-white/70">Παράλειψη</button>
            <button type="button" onClick={() => setStep(step + 1)} className="flex-1 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] py-3 text-base font-black text-black">Επόμενο ➜</button>
          </div>
        )}
      </div>
    </div>
  );
}

// 27.0.0 · «↩ Συνέχεια βραδιάς»: όταν το Tablet ξανανοίγει (ανανέωση, κλείσιμο, πτώση δικτύου) σε βραδιά που τρέχει,
// δείχνει πού είχε μείνει. Η βραδιά, οι χρόνοι και οι κινήσεις σε αναμονή συνεχίζουν μόνα τους — η κάρτα μόνο ενημερώνει.
export function resumeInfo(cg, now = Date.now()) {
  if (!cg || cg.status === 'finale') return null;
  const last = cg.log?.[0];
  if (!last?.t || now - last.t < 60000) return null;
  const act = E.currentAct(cg);
  const running = [
    cg.trial && !cg.trial.done && '⛓️ δοκιμασία σε εξέλιξη',
    cg.xgame && !cg.xgame.doneAt && '🎲 Παιχνίδι/Γεγονός σε εξέλιξη',
    cg.vcard && !cg.vcard.outcome && '🃏 κάρτα σε εξέλιξη',
    cg.cgame && '🎮 παιχνίδι σε εξέλιξη',
    cg.wheel && !cg.wheel.done && '🎡 Τροχός σε εξέλιξη',
    cg.votes?.open && '🗳️ ψηφοφορία ανοιχτή',
    cg.status === 'standby' && '⏸ διάλειμμα',
  ].filter(Boolean);
  return { act: `Πράξη ${act.index + 1} · ${act.info?.name || act.title || ''}`, mins: Math.max(1, Math.round((now - last.t) / 60000)), last: last.text, running, standby: cg.status === 'standby' };
}
function ResumeCard({ cg, up }) {
  const [info, setInfo] = React.useState(() => resumeInfo(cg));
  if (!info) return null;
  return (
    <div className="rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_50%,transparent)] bg-[#2A2018] p-3 text-sm">
      <div className="font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">↩ Η βραδιά συνεχίζει από εκεί που είχε μείνει</div>
      <div className="mt-1">{info.act} · τελευταία κίνηση πριν από {info.mins}′: <span className="text-white/80">{info.last}</span></div>
      {info.running.length > 0 && <div className="mt-1 text-white/80">Ανοιχτά τώρα: {info.running.join(' · ')}</div>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn color="bg-emerald-600" onClick={() => setInfo(null)}>↩ Συνέχεια</Btn>
        {info.standby && <Btn color="bg-amber-500" onClick={() => { up((c) => E.setStandby(c, false)); setInfo(null); }}>▶ Τέλος διαλείμματος</Btn>}
      </div>
    </div>
  );
}

// 27.0.0 · «🎬 Αυτόματος Σκηνοθέτης»: προτείνει το επόμενο βήμα της βραδιάς (ίδια σειρά με την Πρόβα).
// Βήματα ροής → «▶ Κάνε το». Αποτελέσματα (κέρδισε/έχασε, επιλογές) → «⏳ Περιμένει εσένα», ποτέ αυτόματα.
function DirectorCard({ timer, cg, up, players, polls, off, setOff, log }) {
  useTick(!off, 2000);
  const [later, setLater] = React.useState(null); // «Όχι τώρα»: κρύβει την πρόταση μέχρι να αλλάξει κάτι στη βραδιά
  if (!cg) return null;
  if (off) return <div className="text-right"><Btn onClick={() => setOff(false)}>🎬 Άνοιγμα Σκηνοθέτη</Btn></div>;
  const next = directorNext({ cg, players, polls });
  const stamp = `${cg.log?.[0]?.t || 0}:${next?.key || ''}`;
  const hidden = later === stamp;
  return (
    <div className="sticky top-2 z-30 rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_60%,transparent)] bg-[#1A1410]/95 p-3 shadow-xl backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold tracking-[0.18em] text-[color:var(--pg-e8c26b,#E8C26B)]">🎬 ΣΚΗΝΟΘΕΤΗΣ · ΕΠΟΜΕΝΟ</div>
        <button type="button" className="text-xs text-white/60 underline" onClick={() => setOff(true)}>Κλείσιμο</button>
      </div>
      <ShowAdvice cg={cg} players={players} timer={timer} />
      {!next || hidden ? (
        <div className="mt-1 text-sm text-white/70">{hidden ? 'Εντάξει — θα προτείνω ξανά μόλις αλλάξει κάτι.' : 'Οι παίκτριες παίζουν… Δεν χρειάζεται κάτι από εσένα τώρα.'}</div>
      ) : next.kind === 'flow' ? (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 text-lg font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">{next.label}</div>
          <Btn color="bg-emerald-600" onClick={() => { up((c) => next.run(c)); log(`🎬 ${next.label}`); }}>▶ Κάνε το</Btn>
          <Btn onClick={() => setLater(stamp)}>⏭ Όχι τώρα</Btn>
        </div>
      ) : (
        <div className="mt-1 text-sm"><b className="text-[color:var(--pg-f7e3a8,#F7E3A8)]">⏳ Περιμένει εσένα:</b> {next.label} <span className="text-white/60">— από τα κουμπιά πιο κάτω.</span></div>
      )}
    </div>
  );
}
