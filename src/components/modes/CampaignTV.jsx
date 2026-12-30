import { Directed } from './PhotoShow';
import { ChallengeArena, ScoreShow } from '@/cinema/Cinema'; // 20.0.0
import { CardPickTV } from '@/components/modes/CardPick'; // 20.1.0
import { WorldTravelTV } from '@/world/World'; // 21.0.0
import EscapeRoomTV from '@/escape/TV'; // 22.0.0
import { WildTV } from '@/night/NightPanel'; // 23.1.0
import V24TV from '@/v24/TV'; // 24.0.0
import '@/night/night.css';
import { on as cinemaOn } from '@/cinema/config';
import { photoShow, phonePhoto } from '@/lib/photoShow';
import { flashFor } from '@/lib/showDesk';
import { sessionNow } from '@/lib/sessionClock';
import { LastRisk, showRisk } from './LastRisk';
import { BoxStage } from './FinalBoxes';
import RankingTV from '@/components/modes/RankingTV'; // 8.1.0
import { NewGamesTV } from '@/components/modes/NewGamesUI'; // 6.3.0
import { ngOn } from '@/lib/newGames';
import { CourtTV } from '@/components/modes/KarmaCourt'; // 34.1.2 · ⚖️ Δικαστήριο
import { DealExtrasTV } from '@/components/modes/DealExtras'; // 34.2.0
import React from 'react';
import GameCard from '@/components/shared/GameCard'; // 27.0.0 · ίδια κάρτα με το Admin
// 13.1.0 · υδρόγειος (με τον 2D χάρτη ως εναλλακτική) και 3D δώρο/στέμμα στο φινάλε
import Globe3D from '@/components/three/Globe3D';
import * as E from '@/lib/campaignEngine';
import { MOVIE_MODE_ID, continentOf, trialOf, cardOf, WANTED_LEVELS, MOVIE_TV } from '@/data/modes/campaignContent';
import { MODE_MEDIA } from '@/data/brandArt';
import { useTick } from '@/lib/modeKit';
import TVTrailer from '@/components/tv/TVTrailer'; // 11.0.0
import { showScreen, warrantLines } from '@/components/modes/MovieShowTV';
import { BoardTrack } from '@/components/modes/MovieBoardTV';
import { isSkipped } from '@/lib/videoSkip';
import { EXTRA_PHOTOS } from '@/lib/extraPhotos'; // 26.1.0
import { movieArt, firstArt, actTvArt, contArt, trialArt, cardArt, nailArt, trialVideo, cardVideo, rotateArt, wheelPhoto } from '@/lib/movieArt';
import { AuctionTV, auctionTvVisible, HoldTV, holdTvVisible } from '@/auction/Control'; // 27.4.0
import { PickRevealTV, pickRevealVisible } from '@/pick/PickControl'; // 27.3.0
import { FilmTV, PhotoMoment, MOMENT_MS } from '@/components/modes/NightFilm'; // 33.3.0 · 🎞️ Ταινία & 📸 φωτογραφία στη στιγμή της
import { MOVIE_CSS, ActTitleCard, useMovieSounds, CastScreen, EndCredits, montagePhotos } from '@/components/modes/MovieFX';
import { MarqueeSign, Ticker } from '@/components/modes/ShowKit';
import { playerBadges } from '@/lib/playerBadges';
import { ContinentBoard, EventTakeover, PlayerAvatar, ArtIcon, colorOf } from '@/components/modes/MovieGameUI';
import { MovieZoneBadge, MOVIE_ZONES_CSS } from '@/components/modes/MovieZones'; // 15.0.0
import { BroadcastLayer, BetsMeter } from '@/components/modes/BroadcastKit'; // 17.0.0
import FinalePoster from '@/components/modes/FinalePoster'; // 17.0.0
import { StudioCanvas, StudioSet, LogoPlate, Face, StudioToneContext } from '@/components/modes/StudioKit'; // 18.0.0
import { KickTV, kickTvVisible } from '@/components/modes/KickoffShows'; // 21.0.0
import { ContGameTV } from '@/components/modes/ContGamesShows'; // 21.0.0
import { cgameVisible } from '@/lib/continentGames'; // 21.0.0
import { V21CardTV } from '@/components/modes/V21CardsShows'; // 21.0.0
import { vcardVisible } from '@/lib/v21Cards'; // 21.0.0
import { DigitalTV } from '@/components/modes/DigitalShows'; // 21.0.0
import { dgameVisible } from '@/lib/digitalGames'; // 21.0.0
import { GoldCaseTV, DuelTV, PresenterLowerThird, GiftPickTV, giftPickVisible, LookVoteTV, lookVoteVisible, WhoQTV, whoVisible } from '@/components/modes/StudioShows'; // 19.0.0 · 20.0.0
import { toneOf, goldVisible, duelVisible, withDuelWinner } from '@/lib/showExtras';
import { useRankMoves, liveMoves, liveLead } from '@/lib/rankMoves'; // 27.0.0
import PartyExtrasTV, { PaparazziTV } from '@/components/modes/PartyExtrasTV'; // 27.0.0
import { studioSfx } from '@/lib/modeKit';
import { selfieById } from '@/lib/selfies';
import { turnPid } from '@/lib/movieBoardEngine';
import { vgSfx } from '@/lib/modeKit'; // 31.0.0
import { MiniTV, SuddenTV, PartyTV } from '@/components/modes/MiniGames'; // 31.0.0 · 31.2.0 · 32.4.0
import { TeamTV } from '@/components/modes/TeamGames'; // 31.3.0
import { LevelUpTV, CommentatorTV, SeriesTV } from '@/components/modes/ArcadeExtras'; // 31.4.0 · 32.4.0
import { classOf } from '@/data/modes/classes'; // 31.5.0
import { NightFlowTV } from '@/components/modes/NightFlowUI'; // 32.1.0
import { MarathonPlusTV } from '@/components/modes/MarathonPlusUI'; // 32.2.0
import { Release4TV } from '@/components/modes/Release4UI'; // 4.0.0
import { ArenaTV } from '@/components/modes/SlotArenaUI'; // 32.8.0
import { LockTV } from '@/components/modes/LockdownUI'; // 33.2.0 · 🔒 Lockdown & Heels
import { BoardGamesTV } from '@/components/modes/BoardGamesUI'; // 32.3.0 // 30.0.0 · HUD: ποια έχει σειρά
import { montageSlides, botPortrait } from '@/lib/nightMontage'; // 28.0.0 · Μοντάζ φινάλε · 29.1.0 πορτρέτα εικονικών
import { actTime, nextActIndex } from '@/lib/marathonDays'; // 22.1.0 · Μαραθώνιος 48h/72h
import { NextActBox } from '@/components/modes/MarathonDaysTV';
import { XGameTV } from '@/components/modes/XGamesShows'; // 24.2.0
import { xVisible, deltaText } from '@/lib/xGames'; // 24.2.0
import { WHEELS } from '@/data/modes/movieGames'; // 34.0.0
import { STORY_SCENE_MS } from '@/lib/storyEngine'; // 34.0.0 · εγκεκριμένη σκηνή του Σκηνοθέτη
import { mboxActive } from '@/lib/mysteryBox'; // 34.0.0 · 📦
import MysteryBoxTV from '@/components/modes/MysteryBoxTV'; // 34.0.0 · 📦
import ScanRevealTV from '@/components/modes/ScanRevealTV'; // 5.0 · 👣
import { scanRevealOn } from '@/lib/scan';
import { tourOn } from '@/lib/tournament'; // 6.0.0 · Δ9: ετικέτα οθόνης στο κοινό ticker
import { EscapeTV } from '@/components/modes/ShowFrames'; // 34.0.0 · εικόνα 10
import TournamentTV from '@/components/modes/TournamentTV'; // 34.0.0 · PDF #5
import VillaTVLayer from '@/components/modes/VillaTVLayer'; // 34.0.0 · PDF #6
import { villaOf, villaTone } from '@/lib/villa';
import { tourVisible } from '@/lib/tournament';
import WorldScene from '@/components/modes/WorldScene'; // 34.0.0 · εικόνες 5 & 11
import { loungeCard, loungeRecap, LOUNGE_CARD_MS } from '@/lib/lounge'; // 34.0.0 · Διάλειμμα / Lounge
import { FinaleCountdownTV, FinaleCrownTV, FinaleChampionTV, FinaleStepTV, FinaleGrandTV, FINALE_COUNT_MS } from '@/components/modes/FinaleCrown'; // 34.0.0 · εικόνες 4 & 13
import { ScreenImg } from '@/components/shared/ScreenArt'; // 23.2.0
const BachTVLayer = React.lazy(() => import('@/components/bachelorette/BachTV')); // 24.0.0 · 25.0.0: φορτώνει μόνο σε Bachelorette

// DEAL OF TEMPATIONS · TV (δημόσια σκηνή): χάρτης 5 ηπείρων και 4 καταστάσεις (Ενεργή, Μετάβαση, Standby, Φινάλε).
// Ποτέ κρυφές πληροφορίες ή μυστικές αποστολές εδώ.
export const artFor = (sectionId, continentId) => {
  const own = MODE_MEDIA[MOVIE_MODE_ID]?.sections?.find((s) => s.id === sectionId)?.image;
  const m = MODE_MEDIA[continentId] || {};
  return own || m.hero || m.cover || '';
};
const movieOpening = () => firstArt('vid_opening');
const two = (n) => String(n).padStart(2, '0');
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`; };

// 17.0.0 · Κάθε οθόνη της TV μέσα σε «τηλεοπτικό» πλαίσιο: LIVE + ώρα + πράξη, ΕΚΤΑΚΤΟ για κάθε γεγονός, χρυσή μετάβαση.
export default function CampaignTV({ state }) {
  const cg = state.mg?.cg;
  const u = (n) => `min(${n}vw, ${n * 1.6}vh)`;
  const act = cg ? E.currentAct(cg) : null;
  // 6.0.0 · Δ9: ΜΙΑ σειρά οθονών — ίδια μπάρα LIVE, ίδιο ticker και ίδια μετάβαση (Stinger) σε ΚΑΘΕ αλλαγή οθόνης
  const tnow = Date.now();
  const screen = !cg ? '' : cg.ng?.id ? ({ spin: '🍾 SPIN & TEMPTATION', mole: '🎭 Ο ΥΠΟΚΟΠΤΗΣ', chain: '🔗 Η ΑΛΥΣΙΔΑ' })[cg.ng.id] : scanRevealOn(cg, tnow) ? '👣 STYLE REVEAL' : mboxActive(cg, tnow) ? '📦 MYSTERY BOX' : tourOn(cg) ? '🏆 ΤΟΥΡΝΟΥΑ'
    : cg.film ? '🎞️ ΤΑΙΝΙΑ ΤΗΣ ΒΡΑΔΙΑΣ' : cg.wheel && !cg.wheel.done ? '🎡 ΤΡΟΧΟΣ' : cg.trial && !cg.trial.done ? '⛓️ ΔΟΚΙΜΑΣΙΑ'
      : cg.dond && cg.dond.status !== 'done' ? '💼 DEAL' : ['finale', 'done'].includes(cg.status) ? '👑 ΦΙΝΑΛΕ' : cg.status === 'standby' ? '⏸ ΔΙΑΛΕΙΜΜΑ' : '🗺️ ΧΑΡΤΗΣ';
  const key = cg ? [cg.status, act.index, screen].join(':') : 'idle';
  // 19.0.0 · χειροκρότημα από την Παρουσιάστρια
  useTick(!!(state.breaking?.at || cg?.desk?.news), 1000);
  const flash = flashFor(state);
  const sounded = React.useRef(0);
  React.useEffect(() => {
    if (!flash?.kind || flash.at === sounded.current) return;
    sounded.current=flash.at;
    if (!state.mg?.tvSfxOff && !state.newsMuted && !state.musicOff && sessionNow()-flash.at<3500 && window.self===window.top) {
      try { studioSfx.hit(); } catch { /* browser waiting for a tap */ }
    }
  },[flash,state.mg?.tvSfxOff,state.newsMuted,state.musicOff]);
  const cheerAt = state.mg?.cheer?.at || 0;
  const cheerRef = React.useRef(cheerAt);
  // 34.0.0 · Σκηνή του Σκηνοθέτη: μουσικό «χτύπημα» στην TV τη στιγμή που εγκρίνεται (τίτλος, αφήγηση, εικόνα, μουσική, γραφικά).
  const sceneAt = cg?.story?.scene?.music ? cg.story.scene.at : 0;
  const sceneRef = React.useRef(sceneAt);
  React.useEffect(() => { if (sceneAt && sceneAt !== sceneRef.current && Date.now() - sceneAt < 8000 && !state.mg?.tvSfxOff) { try { studioSfx.hit(); studioSfx.applause(2); } catch { /* */ } } sceneRef.current = sceneAt; }, [sceneAt]);
  React.useEffect(() => { if (cheerAt && cheerAt !== cheerRef.current && Date.now() - cheerAt < 8000 && !state.mg?.tvSfxOff) { try { studioSfx.applause(4); } catch { /* */ } } cheerRef.current = cheerAt; }, [cheerAt]);
  const nameOf = (id) => (state.players || []).find((p) => p.id === id)?.name || '—';
  // 27.0.0 · ζωντανή κατάταξη με ανατροπές (μόνο όσο παίζεται πράξη)
  const liveRank = cg ? E.ranking(cg, state.players || []) : [];
  const rm = useRankMoves(liveRank, !!cg && cg.status === 'active');
  return (
    <RankMovesContext.Provider value={rm}>
    <StudioToneContext.Provider value={villaTone(villaOf(state), cg, act ? toneOf(act.continent) : 'purple')}>
      <CampaignTVScreen state={state} />
      <PresenterLowerThird spot={state.mg?.spotlight} nameOf={nameOf} />
      {cg && <BroadcastLayer u={u} cg={cg} act={act} screenKey={key} players={state.players || []} bets={state.bets} bug screen={screen} breaking={flash} label={E.isNight(cg) && cg.status === 'active' ? 'ΝΥΧΤΑ · ΖΩΝΤΑΝΑ' : 'ΖΩΝΤΑΝΑ'} />}
      {cg?.bach && <React.Suspense fallback={null}><BachTVLayer state={state} /></React.Suspense>}
      <LeadChangeTV rm={rm} nameOf={nameOf} />
      {cg && <WantedPosterTV cg={cg} players={state.players || []} muted={!!state.mg?.tvSfxOff} />}
      {cg && <PartyExtrasTV cg={cg} players={state.players || []} />}
      <PaparazziTV snaps={state.snaps || []} players={state.players || []} />
      <VillaTVLayer state={state} cg={cg} players={state.players || []} />
    </StudioToneContext.Provider>
    </RankMovesContext.Provider>
  );
}

// 27.0.0 · «ΑΝΑΤΡΟΠΗ!»: νέα πρώτη στην κατάταξη, πάνω από κάθε οθόνη για λίγα δευτερόλεπτα.
const RankMovesContext = React.createContext(null);
function LeadChangeTV({ rm, nameOf }) {
  useTick(!!rm?.lead, 500);
  const lead = liveLead(rm);
  if (!lead) return null;
  return (
    <div className="one-lead pointer-events-none fixed inset-x-0 top-[8vh] z-[80] flex justify-center">
      <div className="one-lead__card">
        <ScreenImg slot="s232_t_lead" tv className="mb-2 max-h-[34vh] w-full rounded-2xl object-cover" />
        <div className="one-lead__k">⚡ ΑΝΑΤΡΟΠΗ!</div>
        <div className="one-lead__t">{nameOf(lead.pid)} περνά στην 1η θέση</div>
        <div className="one-lead__s">Προσπέρασε την {nameOf(lead.prev)}</div>
      </div>
    </div>
  );
}
// 27.0.0 · Αφίσα γουέστερν «ΚΑΤΑΖΗΤΕΙΤΑΙ»: σέλφι, αμοιβή (η Λεία της), επίπεδο και τα πραγματικά της στοιχεία της βραδιάς.
export const POSTER_MS = 9000;
function WantedPosterTV({ cg, players, muted }) {
  const wp = cg.wantedPoster;
  const live = !!wp && Date.now() - wp.at < POSTER_MS;
  useTick(live, 500);
  const played = React.useRef(wp?.at || 0);
  React.useEffect(() => {
    if (wp?.at && wp.at !== played.current && Date.now() - wp.at < 4000 && !muted) { try { studioSfx.hit(); } catch { /* */ } }
    played.current = wp?.at || 0;
  }, [wp?.at, muted]);
  if (!live) return null;
  const p = players.find((x) => x.id === wp.pid);
  if (!p) return null;
  const st = E.statsOf(cg, p.id);
  const photo = selfieById(p.id);
  return (
    <div className="pointer-events-none fixed inset-0 z-[85] flex items-center justify-center bg-black/55">
      <div className="one-poster">
        <div className="one-poster__h">ΚΑΤΑΖΗΤΕΙΤΑΙ</div>
        <div className="one-poster__ph">{photo ? <img src={photo} alt="" /> : <span>{(p.name || '?').slice(0, 1)}</span>}</div>
        <div className="one-poster__n">{p.name}</div>
        <div className="one-poster__row"><span>Επίπεδο</span><b>{'🎯'.repeat(wp.level)}{'·'.repeat(Math.max(0, 3 - wp.level))} {wp.level}/3</b></div>
        <div className="one-poster__row"><span>Αμοιβή</span><b>💰 {st.loot} Λεία</b></div>
        <div className="one-poster__row"><span>Πόντοι</span><b>{st.points}</b></div>
        {(st.passes || 0) > 0 && <div className="one-poster__row"><span>ΠΑΣΟ</span><b>{st.passes}</b></div>}
      </div>
    </div>
  );
}
function MoveArrow({ pid }) {
  const rm = React.useContext(RankMovesContext);
  const d = liveMoves(rm)[pid];
  if (!d) return null;
  return <span className={`one-move ${d > 0 ? 'up' : 'down'}`}>{d > 0 ? `▲${d}` : `▼${-d}`}</span>;
}

function CampaignTVScreen({ state }) {
  useTick(true, 1000);
  const mg = state.mg || {};
  const cg = mg.cg;
  useMovieSounds(cg, { board: state.showPrefs?.penaltyBoard !== false, muted: !!mg.tvSfxOff });
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
  // 14.0.1 · 1.6vh (πριν 1.75): σε TV 16:9 η στήλη (μαρκίζα, χάρτης, κάρτα, βάθρο, ticker) ξεπερνούσε το ύψος της οθόνης
  // και το βάθρο έπεφτε πάνω στην ψηφοφορία / έβγαινε κάτω από την οθόνη.
  // 18.0.0 · όλες οι οθόνες της Ταινίας ζουν μέσα στον καμβά 1920×1080 του στούντιο → σταθερά px
  const vu = (n) => `min(${n}vw, ${n * 1.6}vh)`;
  const u = (n) => `${(n * 15.5).toFixed(1)}px`;
  if (!cg && (state?.players || []).length) return <TVTrailer state={state} showQR={false} />; // 11.0.0 · 🎬 trailer πριν την έναρξη
  if (!cg) {
    return (
      <div className="show-stage flex min-h-screen items-center justify-center p-[4vw] text-white">
        <div className="w-full max-w-[1400px] text-center">
          <div className="show-kicker" style={{ fontSize: vu(1.2) }}>Ζωντανά</div>
          <div className="show-sign show-bulbs mt-3 inline-block" style={{ '--bulb': vu(0.9), padding: `${vu(1)} ${vu(3.4)}` }}><div className="show-title" style={{ fontSize: vu(5) }}>DEAL OF TEMPATIONS</div></div>
          <Globe3D className="mx-auto mt-6 aspect-[2/1] w-full rounded-2xl" />
          <div className="mt-4 text-white/60" style={{ fontSize: vu(1.4) }}>Η διοργανώτρια διαλέγει ροή: Γρήγορο σετ, 48 ή 72 ώρες.</div>
        </div>
      </div>
    );
  }
  const now = Date.now();
  const act = E.currentAct(cg);
  const info = act.info;
  const night = E.isNight(cg) && cg.status === 'active';
  const rank = withDuelWinner(E.ranking(cg, players, { final: cg.status === 'finale' }), cg); // 21.0.0 · κατάταξη μόνο με το Τελικό Σκορ
  const wanted = cg.mostWanted || E.wantedOne(cg, players);
  const status = cg.status || 'transition';
  const actTitle = `ΠΡΑΞΗ ${two(act.index + 1)} · ${info.name}`;
  const elapsed = cg.actStartedAt ? now - cg.actStartedAt : 0;
  const nailOf = (id) => E.statsOf(cg, id).nail;

  if (showRisk(cg, sessionNow())) return <StudioCanvas><LastRisk tv cg={cg} players={players} /></StudioCanvas>;
  if (status === 'finale' && !cg.finalLock && (cg.boxTurn || (cg.boxReveal && now - cg.boxReveal.at < 7500))) {
    return <StudioCanvas><BoxStage key={cg.boxTurn?.at || cg.boxReveal.at} cg={cg} nameOf={nameOf} /></StudioCanvas>;
  }
  // ---------- SHOW: Τροχοί, ανακοινώσεις, υποχρεωτική κλήρωση, παιχνίδια, Καρέκλα ----------
  // 19.0.0 · Χρυσή Βαλίτσα & Τελικός 2 φιναλίστ (πάνω από κάθε άλλη σκηνή όσο διαρκούν)
  if (ngOn(cg)) return <NewGamesTV cg={cg} players={players} now={now} />; // 6.3.0 · 🍾🎭🔗
  if (scanRevealOn(cg, now)) return <ScanRevealTV cg={cg} nameOf={nameOf} />; // 5.0 · 👣 Style & Welcome Reveal
  if (mboxActive(cg, now)) return <MysteryBoxTV mb={cg.mbox} players={players} muted={!!mg.tvSfxOff} cg={cg} nameOf={nameOf} emblems={state.villa?.emblems || {}} />; // 34.0.0 · 📦 Μυστικό Κουτί
  if (kickTvVisible(cg, now)) return <KickTV cg={cg} nameOf={nameOf} players={players} now={now} />; // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ
  if (dgameVisible(cg, now) && cg.dgame.kind !== 'radar') return <DigitalTV cg={cg} players={players} nameOf={nameOf} now={now} />; // 21.0.0 · ψηφιακά
  if (vcardVisible(cg, now)) return <V21CardTV cg={cg} nameOf={nameOf} polls={state.polls || {}} now={now} />; // 21.0.0 · κάρτες v21
  if (cgameVisible(cg, now)) return <ContGameTV cg={cg} nameOf={nameOf} polls={state.polls || {}} now={now} />; // 21.0.0 · παιχνίδια ηπείρων
  if (xVisible(cg, now)) return <XGameTV cg={cg} nameOf={nameOf} now={now} />; // 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα
  if (dgameVisible(cg, now) && cg.dgame.kind === 'radar') return <DigitalTV cg={cg} players={players} nameOf={nameOf} now={now} />; // 21.0.0 · Radar: μόνο χρόνος & Wanted
  if (goldVisible(cg, now)) return <GoldCaseTV g={cg.gold} nameOf={nameOf} now={now} />;
  if (duelVisible(cg, now)) return <>{photoShow().enabled && cg.duel.phase==='bet' && now-cg.duel.at< MOMENT_MS && <Directed scene="duel" result now={now} rank={rank} item={{at:cg.duel.at,pid:cg.duel.pids[0],pid2:cg.duel.pids[1],title:'Μονομαχία'}}/>}<DuelTV du={cg.duel} nameOf={nameOf} polls={state.polls} players={players} now={now} /></>;
  // 20.0.0 · Δώρο (3 κουτιά), «Το look της βραδιάς», «Γυάλινο γοβάκι» / «Ποια από εμάς;»
  if (giftPickVisible(state.giftPick, now)) return <GiftPickTV gp={state.giftPick} nameOf={nameOf} now={now} />;
  if (lookVoteVisible(state.lookVote, now)) return <LookVoteTV lv={state.lookVote} looks={state.looks || {}} polls={state.polls} nameOf={nameOf} now={now} />;
  if (whoVisible(cg.whoq, now)) return <WhoQTV q={cg.whoq} polls={state.polls} nameOf={nameOf} players={players} now={now} />;
  if (E.escapeVisible(cg, now)) return <EscapeTV cg={cg} players={players} nameOf={nameOf} now={now} />; // 34.0.0 · εικόνα 10
  if (tourVisible(cg, now)) return <TournamentTV cg={cg} players={players} nameOf={nameOf} emblems={state.villa?.emblems || {}} now={now} />; // 34.0.0 · PDF #5
  if (holdTvVisible(cg)) return <HoldTV cg={cg} nameOf={nameOf} now={now} />; // 27.4.0 · ⏱ Ρεκόρ αντοχής
  if (auctionTvVisible(cg, now)) return <AuctionTV cg={cg} nameOf={nameOf} now={now} />; // 27.4.0 · 🔨 Δημοπρασία
  if (pickRevealVisible(cg, now)) return <PickRevealTV cg={cg} nameOf={nameOf} now={now} />; // 27.3.0 · 🔐 Κρυφή Στάση
  const show = showScreen({ cg, act, nameOf, artFor, statsOf: E.statsOf, now, players, polls: state.polls || {}, prefs: state.showPrefs || {}, stopped: !!(state.stopActive || state.suiteStop || mg.stop) });
  if (show) return <><style>{MOVIE_CSS}</style>{show}</>;
  const warrants = warrantLines(cg, players, nameOf, act);

  // ---------- ΦΙΝΑΛΕ ----------
  // 34.0.0 · Εικόνες 4 & 13 + PDF #7: αντίστροφη μέτρηση → φιναλίστ → στιγμές → κρυφές αποστολές → τελική ψηφοφορία
  // → ΤΕΛΙΚΗ ΒΑΘΜΟΛΟΓΙΑ (εικ. 13) → ΣΤΕΨΗ & ΤΡΟΠΑΙΟ (εικ. 4) → προσωπική αφίσα νικήτριας → τίτλοι τέλους με το τελικό βίντεο.
  if (status === 'finale') {
    const t = cg.finaleAt ? now - cg.finaleAt : FINALE_COUNT_MS;
    const humans = players.filter((p) => !p.bot);
    const badgeMap = playerBadges(cg, humans.length ? humans : players, { scoreOf: (id) => rank.find((p) => p.id === id)?.score || 0 });
    if (t < FINALE_COUNT_MS) return <StudioCanvas><FinaleCountdownTV at={cg.finaleAt} now={now} /></StudioCanvas>;
    // 34.0.0 · σειρά PDF #7: φιναλίστ → στιγμές → κρυφές αποστολές → ψηφοφορία → τελική βαθμολογία → τρόπαιο → αφίσα → βίντεο
    const step = (kind) => <StudioCanvas><FinaleStepTV kind={kind} cg={cg} rank={rank} players={players} snaps={state?.snaps || []} /></StudioCanvas>;
    if (t < 13000) return step('finalists');
    if (t < 23000) return step('moments');
    if (t < 33000 && (cg.missionReveal || cg.missions)) return step('missions');
    if (t < 41000 && cg.finalTally?.length) return step('vote');
    if (t < 56000) return <StudioCanvas><FinaleChampionTV cg={cg} rank={rank} players={players} /></StudioCanvas>;
    // 34.0.0 · φωτογραφία «GRAND FINALE 3.0»: τελικό σκορ με ανάλυση, κατάταξη, 3D τρόπαιο, PAPARAZZI HIGHLIGHTS
    if (t < 71000) return <StudioCanvas><FinaleGrandTV cg={cg} rank={rank} players={players} snaps={state?.snaps || []} /></StudioCanvas>;
    if (t < 91000) return <StudioCanvas><FinaleCrownTV cg={cg} rank={rank} players={players} snaps={state?.snaps || []} extras={finaleExtras(state)} badges={badgeMap} /></StudioCanvas>;
    if (t < 121000) {
      return (
        <StudioCanvas>
          <StudioSet photo={firstArt('bg_tv_final_recap')} /> {/* 22.4.0 */}
          <FinalePoster rank={rank} players={players} badges={badgeMap} u={u} format={E.formatOf(cg).label} extra={finaleExtras(state)}
            continents={[...new Set(E.actsOf(cg).map((a) => continentOf(a.continent).name))]} />
          <ReplayStrip snaps={state?.snaps || []} players={players} />
        </StudioCanvas>
      );
    }
    return <><style>{MOVIE_CSS}</style><EndCredits cg={cg} players={players} rank={rank} acts={E.actsOf(cg)} nameOf={nameOf} photos={montagePhotos(MOVIE_MODE_ID)}
      slides={montageSlides(cg, players, { snaps: state?.snaps || [], selfieOf: (id) => selfieById(id) || (players.find((p) => p.id === id)?.bot ? botPortrait(players.find((p) => p.id === id).name) : ''), rank })} muted={!!(state?.stopActive || state?.mg?.stop || state?.musicOff)} /></>;
  }

  // ---------- ΜΕΤΑΒΑΣΗ: «Previously On / Επόμενη Ήπειρος» ----------
  if (status === 'transition' && act.index === 0 && !Object.keys(cg.conquered || {}).length && !cg.jump) {
    return <><style>{MOVIE_CSS}</style><CastScreen players={players} cg={cg} statsOf={E.statsOf} /></>;
  }
  if (status === 'transition') {
    // 34.0.0 · Εικόνα 5 του PDF: ΔΙΑΔΡΑΣΤΙΚΟΣ ΚΟΣΜΟΣ 3D με την ενεργή ήπειρο, διαδρομή από την προηγούμενη, παίκτριες πάνω στον χάρτη.
    const prev = cg.previously;
    // 8.1.0 · εναλλάξ ανά 15″: πράξη → χάρτης → ΒΑΘΜΟΛΟΓΙΑ & ΚΑΤΑΤΑΞΗ
    const cyc = Math.floor((now - (cg.lastClosed || 0)) / 15000) % 3;
    if (cyc === 2 && !(cg.mvp?.pid && cg.lastClosed && now - cg.lastClosed < 12000)) return cinemaOn('scoreboard') ? <StudioCanvas><StudioSet /><div className="cx-full is-inline"><ScoreShow cg={cg} players={players} final={cg.status === 'finale' || !!cg.finalLock} /></div></StudioCanvas> : <RankingTV cg={cg} players={players} act={act} />;
    return (
      <StudioCanvas>
        {/* 34.0.0 · εναλλάξ ανά 15″ με τον «3D ΧΑΡΤΗ ΗΠΕΙΡΩΝ» (όλες οι ήπειροι, LIVE - ΠΡΑΞΗ · WANTED · ΣΚΟΡ) */}
        <WorldScene cg={cg} players={players} rank={rank} act={act} variant={cyc === 1 ? 'map' : 'act'} from={prev?.from || null} nextText={act.title} />
        {/* 23.3.0 · Upgrade 2.0 / 2α: στιγμή «🏅 MVP Πράξης» στα πρώτα 12″ μετά το κλείσιμο της πράξης */}
        {cg.mvp?.pid && cg.lastClosed && now - cg.lastClosed < 12000 && (
          <EventTakeover key={`mvp${cg.lastClosed}`} kicker={`Πράξη ${two((cg.mvp.act || 0) + 1)} · MVP`} title={`🏅 ${nameOf(cg.mvp.pid)}`} player={nameOf(cg.mvp.pid)}
            text={cg.mvp.perk ? `Προνόμιο: ${E.MVP_PERKS.find((x) => x.id === cg.mvp.perk)?.label || ''}` : 'Η πιο πολύτιμη της πράξης · διαλέγει προνόμιο για την επόμενη'}
            img={firstArt('v23_mvp_act_16x9', 'v23_mvp_act') || ''} color={colorOf(players, cg.mvp.pid)} u={vu} at={cg.lastClosed} />
        )}
      </StudioCanvas>
    );
  }

  // ---------- STANDBY ----------
  if (status === 'standby') {
    // 34.0.0 · Εικόνα 11 του PDF (ο κόσμος με τις παίκτριες, διαδρομές και ΚΑΤΑΤΑΞΗ) εναλλάξ με το Lounge (PDF #12):
    // ανακεφαλαίωση της πράξης που έκλεισε και κάρτες συζήτησης/σχολιασμού, ώσπου να ξεκινήσει η επόμενη πράξη.
    const nextIdx = nextActIndex(cg); // 22.1.0
    const next = E.actsOf(cg)[nextIdx];
    const lc = loungeCard(cg, now);
    const recap = loungeRecap(cg);
    // 26.1.0 · κάθε τρίτη εναλλαγή: οι φωτογραφίες των ηπείρων της βραδιάς και όσες ανέβηκαν χωρίς θέση, μία κάθε 8″
    const pics = [...new Set([...E.actsOf(cg).map((a) => contArt('hero', a.continent)), ...EXTRA_PHOTOS].filter(Boolean))];
    if (pics.length && lc.index % 3 === 2) {
      const pic = pics[Math.floor(now / 8000) % pics.length];
      return (
        <StudioCanvas>
          <StudioSet photo={pic} />
          <div className="cx-full is-inline" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '6vh' }}>
            <div style={{ padding: '1.2vh 3vw', borderRadius: 999, background: 'rgba(0,0,0,.6)', color: '#F7E3A8', fontWeight: 800, letterSpacing: '.18em', fontSize: '2.2vh' }}>ΔΙΑΛΕΙΜΜΑ · {next ? `ΣΕ ΛΙΓΟ: ${String(continentOf(next.continent).name || '').toLocaleUpperCase('el')}` : 'ΣΕ ΛΙΓΟ ΤΟ ΦΙΝΑΛΕ'}</div>
          </div>
        </StudioCanvas>
      );
    }
    if (lc.index % 2 === 0) {
      return (
        <StudioCanvas>
          <WorldScene cg={cg} players={players} rank={rank} act={act} variant="roam" nextText={next ? `${continentOf(next.continent).name} · ${next.title}` : 'ΦΙΝΑΛΕ'} />
        </StudioCanvas>
      );
    }
    return (
      <StudioCanvas>
        <StudioSet photo={firstArt('bg_tv_standby')} />
        <LogoPlate />
        <div className="absolute grid grid-cols-[1.15fr_1fr] items-center text-white" style={{ left: 300, right: 300, top: 170, bottom: 60, gap: u(2.4) }}>
          <div style={{ display: 'grid', gap: u(1.1) }}>
            <div className="show-kicker" style={{ fontSize: u(1.1) }}>⏸ ΔΙΑΛΕΙΜΜΑ · LOUNGE / AFTER-SCENE</div>
            <div className="gx-glass mv-rise" key={lc.index} style={{ padding: u(1.8) }}>
              {movieArt(`lounge_${lc.card}`) ? <img src={movieArt(`lounge_${lc.card}`)} alt="" className="w-full rounded-2xl object-cover" style={{ aspectRatio: '16 / 9', marginBottom: u(0.8) }} /> : <div style={{ fontSize: u(4.2) }}>{lc.icon}</div>}{/* 6.2.0 · φωτογραφία κάρτας Lounge */}
              <div className="show-kicker" style={{ fontSize: u(0.9) }}>{lc.kind}</div>
              <div className="font-black" style={{ fontSize: u(2.6), lineHeight: 1.15 }}>{lc.text}</div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[color:var(--pg-e8c26b,#E8C26B)]" style={{ width: `${Math.min(100, ((now - (cg.standbyAt || now)) % LOUNGE_CARD_MS) / LOUNGE_CARD_MS * 100)}%`, transition: 'width 1s linear' }} /></div>
            </div>
            {next && actTime(cg, nextIdx) && <NextActBox cg={cg} index={nextIdx} now={now} />}
          </div>
          <div style={{ display: 'grid', gap: u(1) }}>
            <div className="show-kicker" style={{ fontSize: u(1) }}>Στην προηγούμενη πράξη{recap?.winner ? ` · 👑 ${nameOf(recap.winner)}` : ''}</div>
            {(recap?.moments || []).slice(0, 4).map((m, i) => <div key={i} className="gx-glass mv-rise" style={{ padding: u(0.8), fontSize: u(1.25), animationDelay: `${0.3 + i * 0.4}s` }}>★ {m}</div>)}
            <ol className="mvg-glass" style={{ padding: u(1.1) }}>
              {rank.slice(0, 3).map((p, i) => <li key={p.id} className="flex justify-between" style={{ fontSize: u(1.5), padding: `${u(0.3)} 0` }}><span>{['🥇', '🥈', '🥉'][i]} {p.name}</span><b className="tabular-nums text-[color:var(--pg-e8c26b,#E8C26B)]">{p.score}</b></li>)}
            </ol>
            <div className="text-white/70" style={{ fontSize: u(1.2) }}>Επόμενη πράξη: <b className="text-[color:var(--pg-f7e3a8,#F7E3A8)]">{next ? `${continentOf(next.continent).name} · ${next.title}` : 'Φινάλε'}</b></div>
          </div>
        </div>
      </StudioCanvas>
    );
  }

  // ---------- ΕΝΕΡΓΗ ΠΡΑΞΗ ----------
  const trial = cg.trial && !cg.trial.done ? trialOf(cg.trial.id) : null;
  const left = E.trialSecondsLeft(cg, now);
  const card = cg.card ? cardOf(cg.card.id) : null;
  const drawn = cg.drawn && now - cg.drawn.at < 20000 ? cg.drawn.pid : null;
  const votes = cg.votes;
  const tally = votes && !votes.open ? E.tallyVotes(cg) : [];
  // Μεγάλη κάρτα γεγονότος για 5″: το πιο πρόσφατο από δοκιμασία, κάρτα, κλήρωση (όχι πάνω στην κάρτα τίτλου πράξης).
  const TAKE_MS = 5000;
  const titleCard = cg.actStartedAt && now - cg.actStartedAt < 7000;
  // 13.3.0 · αν η δοκιμασία/κάρτα έχει βίντεο, η μεγάλη κάρτα μένει όσο το βίντεο (15″) και το παίζει
  const VIDEO_TAKE_MS = 15500;
  const fresh = (at, ms = TAKE_MS) => at && now - at >= 0 && now - at < ms;
  // 13.4.0 · «⏭ Παράλειψη» από το Tablet: το βίντεο που ξεκίνησε πριν την παράλειψη δεν παίζει άλλο (μένει η κάρτα με φωτογραφία).
  const skipAt = state?.skipVideoAt;
  const tVid = trial && !isSkipped(cg.trial.at, skipAt) ? trialVideo(cg.trial.id, `${cg.trial.id}:${cg.trial.at}`) : '';
  const cVid = card && !isSkipped(cg.card.at, skipAt) ? cardVideo(cg.card.id, `${cg.card.id}:${cg.card.at}`) : '';
  const takes = [];
  if (trial && fresh(cg.trial.at, tVid ? VIDEO_TAKE_MS : phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id, true)) ? TAKE_MS + MOMENT_MS : TAKE_MS)) takes.push({ moment: !tVid, scene:'trial:'+cg.trial.id, pid2:cg.trial.pid2, at: cg.trial.at, kicker: nameOf(cg.trial.pid), player: nameOf(cg.trial.pid), pid: cg.trial.pid, title: trial.title, text: trial.text, img: tVid || phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id, true)), danger: ['hogtie', 'cuffs'].includes(cg.trial.id) });
  if (card && fresh(cg.card.at, cVid ? VIDEO_TAKE_MS : phonePhoto('card:'+cg.card.id,cg.card.at,cardArt(cg.card.id, true)) ? TAKE_MS + MOMENT_MS : TAKE_MS)) takes.push({ moment: !cVid, scene:'card:'+cg.card.id, pid2:cg.card.pid2, at: cg.card.at, kicker: `Κάρτα${cg.card.pid ? ` · ${nameOf(cg.card.pid)}` : ''}`, player: cg.card.pid ? nameOf(cg.card.pid) : '', pid: cg.card.pid, title: card.title, text: cg.card.prompt || card.text, img: cVid || phonePhoto('card:'+cg.card.id,cg.card.at,cardArt(cg.card.id, true)) });
  if (drawn && fresh(cg.drawn.at)) takes.push({ at: cg.drawn.at, kicker: MOVIE_TV.draw, player: nameOf(drawn), pid: drawn, title: nameOf(drawn), text: nailOf(drawn) ? `💅 ${nailOf(drawn)}` : '', img: nailArt(nailOf(drawn)) || '', roulette: players.map((p) => p.name) });
  // 22.4.0 · Πέρασμα στις πιτζάμες · Τρόπαιο κάλτσας (επιτυχημένη Νυχτερινή Ληστεία Καλτσών)
  if (fresh(cg.pajamasAt)) takes.push({ at: cg.pajamasAt, kicker: '👘', title: MOVIE_TV.pajamas.title, text: MOVIE_TV.pajamas.text, img: firstArt('mech_pajamas_tv', 'mech_pajamas') });
  if (cg.lastTrial?.id === 'nightsock' && cg.lastTrial.outcome === 'win' && fresh(cg.lastTrial.at)) takes.push({ at: cg.lastTrial.at, kicker: '🧦', title: 'ΤΡΟΠΑΙΟ ΚΑΛΤΣΑΣ', text: `Η ${nameOf(cg.lastTrial.pid)} έχασε μία κάλτσα στον ύπνο.`, img: firstArt('mech_trophy_tv', 'mech_trophy') });
  // 34.0.0 · Η σκηνή που ενέκρινε η διοργανώτρια στο Tablet (ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ) βγαίνει μεγάλη στην TV.
  if (cg.story?.scene && fresh(cg.story.scene.at, STORY_SCENE_MS)) takes.push({ at: cg.story.scene.at, kicker: `🎬 ΣΚΗΝΗ${cg.story.scene.name ? `: ${cg.story.scene.name}` : ''}`, title: cg.story.scene.title, text: cg.story.scene.text, img: actTvArt(act) || '' });
  const take = !titleCard && takes.sort((a, b) => b.at - a.at)[0];
  // 33.3.0 · 📸 πρώτα 5″ η φωτογραφία σε πλήρη οθόνη (ζουμ & κίνηση), μετά το κείμενο
  const outcome = !titleCard && !take && fresh(cg.lastTrial?.at) && ['win','lose'].includes(cg.lastTrial.outcome) && cg.lastTrial;
  const moment = take && take.moment && take.img && now - take.at < MOMENT_MS ? take : null;
  const wheelAt = cg.wheel && !cg.wheel.done && cg.wheel.itemId ? cg.wheel.at + 4500 : 0;
  const wheelImg = wheelAt ? wheelPhoto(cg.wheel.itemId, true) : '';
  const tickerItems = [
    wanted && `🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ: ${nameOf(wanted)} · ${WANTED_LEVELS[E.statsOf(cg, wanted).wanted].label}`,
    ...warrants.map((w) => `🚨 ${w}`),
    rank[0] && rank[0].score > 0 && `👑 ΣΤΗΝ ΚΟΡΥΦΗ: ${rank[0].name} με ${rank[0].score} πόντους`,
    `${info.motif} · ${info.action}`,
  ];
  // 34.0.0 · Εικόνα 1 του PDF: όσο η πράξη «τρέχει» χωρίς κλήρωση/δοκιμασία/κάρτα/ψηφοφορία/ταμπλό,
  // η TV δείχνει χάρτη κόσμου, ΚΑΤΑΤΑΞΗ δεξιά, τίτλο πράξης κάτω και μπάρα με επόμενο τροχό, Λεία και Token.
  const overlays = (
    <>
      {cg && <BoardGamesTV cg={cg} players={state.players || []} />}
      {cg && <MarathonPlusTV cg={cg} players={state.players || []} />}
      {cg && <Release4TV state={state} />}
      {(cg?.pause || cg?.speed) && <NightFlowTV cg={cg} players={state.players || []} />}
      {cg?.levelUp && <LevelUpTV cg={cg} players={state.players || []} />}
      {cg && <CommentatorTV cg={cg} />}
      {cg?.party && <PartyTV cg={cg} players={state.players || []} />}
      {cg?.seriesDone && <SeriesTV cg={cg} players={state.players || []} />}
      {cg?.mini && <MiniTV cg={cg} players={state.players || []} u={u} />}
      {cg?.sudden && <SuddenTV cg={cg} players={state.players || []} />}
      {(cg?.tt || cg?.tbox || cg?.tbank || cg?.tprize) && <TeamTV cg={cg} players={state.players || []} />}
      {cg?.court && <CourtTV cg={cg} players={state.players || []} />}
      {cg && <DealExtrasTV cg={cg} players={state.players || []} />}
      {cg?.arena && <ArenaTV cg={cg} players={state.players || []} />}
      {cg?.lock?.on && <LockTV cg={cg} />}
    </>
  );
  const idle = !drawn && !trial && !card && !votes && !cg.board?.on;
  if (idle) {
    return (
      <>
        <StudioCanvas>
          <ActLiveTV cg={cg} act={act} rank={rank} players={players} names={names} night={night} now={now} />
          {overlays}
        </StudioCanvas>
        <style>{MOVIE_CSS}</style>
        {moment && <Directed item={moment} now={now} rank={rank} />}
        {outcome && photoShow().enabled && <Directed scene={outcome.outcome} result now={now} rank={rank} item={{...outcome,title:outcome.outcome==='win'?'Επιτυχία':'Αποτυχία',img:trialArt(outcome.id,true)}}/>}
        {!moment && take?.roulette && photoShow().enabled && <Directed scene="draw" result now={now} rank={rank} item={take}/>}{wheelImg && <PhotoMoment src={wheelImg} at={wheelAt} now={now} />}<FilmTV cg={cg} />{take && !moment && <EventTakeover key={take.at} kicker={take.kicker} title={take.title} text={take.text} img={take.img} player={take.player} color={take.pid ? colorOf(players, take.pid) : '#E8C26B'} danger={take.danger} u={vu} roulette={take.roulette || null} at={take.at} />}
        {titleCard && <ActTitleCard act={act} opening={act.index === 0} at={cg.actStartedAt} bg={phonePhoto('act:'+act.title,cg.actStartedAt,'') || (act.index === 0 && movieOpening()) || firstArt('vid_act_title', 'bg_tv_act_title') || actTvArt(act)} />}
      </>
    );
  }
  return (
    <>
    <CardPickTV cg={cg} nameOf={nameOf} />
    <WorldTravelTV cg={cg} players={players} />
    {cg.escRoom && <EscapeRoomTV cg={cg} players={players} screen="tv" />}
    <WildTV cg={cg} />
    <V24TV cg={cg} nameOf={nameOf} />
    <StudioCanvas>
      {/* 22.4.0 · φόντο της ενεργής πράξης: πράξη & ήπειρος εναλλάξ (τη νύχτα και το φόντο νύχτας) */}
      <StudioSet photo={rotateArt([E.isNight(cg) && firstArt('bg_tv_night_mode'), actTvArt(act), contArt('hero', act.continent)], 10000, now)} />
      {/* 30.0.0 · Video game HUD: κάθε παίκτρια σαν 1P/2P… με SCORE, η σειρά της φωτίζεται · δεξιά TIME */}
      {overlays}
      <div className={players.length > 8 ? 'vg-hud vg-hud--ten' : 'vg-hud'}>
        {players.slice(0, 10).map((p, i) => {
          const sc = rank.find((r) => r.id === p.id)?.score ?? 0;
          const top = rank[0]?.id === p.id && sc > 0;
          const on = (cg.board?.on && !cg.board.allDone && turnPid(cg) === p.id) || (cg.trial && !cg.trial.done && cg.trial.pid === p.id);
          return (
            <div key={p.id} className={`vg-p ${on ? 'is-turn' : ''}`} style={{ '--pc': colorOf(players, p.id) }}>
              <span className="vg-tag">{i + 1}P</span>
              <Face photo={selfieById(p.id)} name={p.name} size={46} />
              <span className="vg-name">{top ? '👑 ' : ''}{classOf(E.statsOf(cg, p.id).cls)?.icon || ''}{p.name}{E.isJailed(cg, p.id) ? ' ⛓️' : ''}<span className="vg-lv"> Lv{E.xpBar(cg, p.id).lv}</span>{wanted === p.id ? ' 🎯' : ''}{E.statsOf(cg, p.id).flags?.warrant ? ' 🚨' : ''}{E.statsOf(cg, p.id).double ? <span className="vg-streak"> 🔥x2</span> : (E.statsOf(cg, p.id).streak || 0) >= 2 ? <span className="vg-streak"> 🔥{E.statsOf(cg, p.id).streak}</span> : null}<MoveArrow pid={p.id} /></span>
              <span className="vg-score"><small>SCORE</small><VgScore value={sc} muted={!!(state?.stopActive || state?.mg?.stop || state?.mg?.tvSfxOff)} /></span>
            </div>
          );
        })}
        <div className="vg-time"><small>{night ? '🌙 TIME' : 'TIME'}</small><b>{clock(elapsed)}</b></div>
      </div>
      <div className="mvg mvg-tv vg-stage absolute flex flex-col text-white" style={{ position: 'absolute', left: 24, right: 24, top: 112, bottom: 44 }}>
        <div className="flex min-h-0 flex-1 flex-col" style={{ gap: u(0.9), padding: `${u(1.3)} ${u(2.2)} ${u(0.6)}` }}>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center" style={{ gap: u(1) }}>
            <div className="flex items-center" style={{ gap: u(0.7) }}>
              <ArtIcon id="icon_crown" fallback="👑" size={u(2.8)} />
              <div>
                <div className="show-title" style={{ fontSize: u(1.5) }}>DEAL OF TEMPATIONS</div>
                <div className="show-kicker" style={{ fontSize: u(0.7) }}>{E.formatOf(cg).label}</div>
                {/* 15.0.0 · η υποκατηγορία που παίζεται τώρα */}
                <div style={{ marginTop: u(0.35) }}><style>{MOVIE_ZONES_CSS}</style><MovieZoneBadge cg={cg} u={u} /></div>
              </div>
            </div>
            <MarqueeSign kicker={actTitle} title={act.title} u={u} cool={night} />
            <div className="flex items-center justify-end" style={{ gap: u(0.8) }}>
              <span className="show-lower" style={{ fontSize: u(1.1) }}><span className="flex items-center" style={{ gap: u(0.4) }}><span className="gx-live-dot" />{night ? '🌙 ΝΥΧΤΑ' : 'ΣΤΟΝ ΑΕΡΑ'}</span></span>
              <div className="show-led-window flex-col" style={{ padding: `${u(0.3)} ${u(0.9)}` }}>
                <span className="show-led" style={{ fontSize: u(1.7) }}>{clock(elapsed)}</span>
                {act.day && <span className="font-bold uppercase text-white/60" style={{ fontSize: u(0.65), letterSpacing: '.2em' }}>Ημέρα {act.day}</span>}
              </div>
            </div>
          </div>
          {/* 13.2.0 · στη δοκιμασία ο πίνακας ηπείρων κάνει χώρο για την 3D φιγούρα και το κείμενο */}
          {/* 15.14.0 · και όσο παίζεται το 3D ταμπλό (χωρίς κλήρωση/κάρτα/ψηφοφορία): αλλιώς το ταμπλό γίνεται λωρίδα ~95px σε TV 720p */}
          {!trial && !card && !(cg.board?.on && !drawn && !trial && !card && !votes) && (
          <div className="mx-auto w-full" style={{ maxWidth: u(66), paddingTop: u(1.4) }}>
            <ContinentBoard cg={cg} players={players} active={act.continent} night={night} u={u} />
          </div>
          )}
          <div className="min-h-0 flex-1 gx-glass mx-auto w-full overflow-hidden" style={{ padding: u(1.3), maxWidth: u(110) }}>
            {drawn && !trial && !card && (
              <div className="flex items-center justify-center text-center" style={{ gap: u(1.6) }}>
                <PlayerAvatar name={nameOf(drawn)} color={colorOf(players, drawn)} size={u(6)} />
                <div>
                  <div className="font-semibold uppercase tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(1.1) }}>{MOVIE_TV.draw}</div>
                  <div className="font-black" style={{ fontSize: u(3.6) }}>{nameOf(drawn)}</div>
                  {nailOf(drawn) && <div className="flex items-center justify-center text-white/70" style={{ fontSize: u(1.3), gap: u(0.8) }}>{nailArt(nailOf(drawn)) && <img src={nailArt(nailOf(drawn))} alt="" className="rounded-xl object-cover" style={{ width: u(4), height: u(4) }} />}💅 {nailOf(drawn)}</div>}
                </div>
              </div>
            )}
            {trial && cinemaOn('arena') && <ChallengeArena cg={cg} players={players} />}{/* 20.4 · Challenge Arena */}
            {trial && !cinemaOn('arena') && (() => {
              // 16.1.0 · Η ΦΩΤΟΓΡΑΦΙΑ της δοκιμασίας είναι ο πρωταγωνιστής: μεγάλη, ολόκληρη (τίποτα δεν κόβεται), με θολό φόντο.
              // Χωρίς φωτογραφία → 3D φιγούρα στο χρώμα της παίκτριας. Δεξιά: κείμενο, 3D αντικείμενο ποινής, χρονόμετρο.
              const photo = phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id, true));
              return (
                <div className="grid h-full items-stretch" style={{ gridTemplateColumns: '1.25fr 1fr', gap: u(1.8) }}>
                  {/* 28.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard), σε όλο το ύψος της σκηνής. */}
                  <div className="flex min-h-0 items-center justify-center">
                    <GameCard variant="stage" className="h-full" accent="#E8C26B" kicker={`${trial.icon || '⛓️'} Δοκιμασία · ${nameOf(cg.trial.pid)}`}
                      icon={trial.icon} image={photo || undefined} title={trial.title} text={trial.text}
                      footLeft={trial.secs ? `⏱ ${trial.secs}″` : ''} />
                  </div>
                  <div className="flex min-h-0 flex-col justify-center" style={{ gap: u(0.9) }}>
                    <div className="flex items-center" style={{ gap: u(1) }}>
                      <PlayerAvatar name={nameOf(cg.trial.pid)} color={colorOf(players, cg.trial.pid)} size={u(4.6)} />
                      <div className="font-black leading-none" style={{ fontSize: u(3.4) }}>{nameOf(cg.trial.pid)}</div>
                    </div>
                    {nailOf(cg.trial.pid) && <div className="text-white/60" style={{ fontSize: u(1.2) }}>💅 {nailOf(cg.trial.pid)}</div>}
                    {(cg.trial.executors || []).length > 0 && <div className="text-white/60" style={{ fontSize: u(1.15) }}>Εκτελούν: {cg.trial.executors.map(nameOf).join(', ')}</div>}
                    <BetsMeter bets={state.bets} trial={cg.trial} players={players} u={u} />
                    <div className="flex items-center" style={{ gap: u(1.4), marginTop: u(0.4) }}>
                      {/* 30.0.0 · χρονόμετρο σαν video game: κύκλος που αδειάζει + TIME */}
                      {cg.trial.until && <div className="vg-timer" style={{ '--p': `${Math.max(0, Math.min(100, (Number(left) || 0) / Math.max(1, trial.secs || 60) * 100))}%`, width: u(13), height: u(13) }}><small style={{ fontSize: u(1.1) }}>TIME</small><b style={{ fontSize: u(5.6) }}>{left}</b></div>}
                    </div>
                    {/* 34.4.0 · όπως η εικόνα 7: τι κερδίζει / τι χάνει η παίκτρια */}
                    {(deltaText(trial.win) || deltaText(trial.lose)) && (
                      <div className="flex flex-wrap font-black" style={{ gap: u(0.8), fontSize: u(1.7), marginTop: u(0.4) }}>
                        {deltaText(trial.win) && <span style={{ padding: `${u(0.4)} ${u(1)}`, borderRadius: u(0.6), border: '2px solid #E8C26B', background: 'rgba(48,209,88,.16)', color: '#f6d27a' }}>ΕΠΙΤΥΧΙΑ: {deltaText(trial.win)}</span>}
                        {deltaText(trial.lose) && <span style={{ padding: `${u(0.4)} ${u(1)}`, borderRadius: u(0.6), border: '2px solid #E8C26B', background: 'rgba(255,69,58,.16)', color: '#f6d27a' }}>ΑΡΝΗΣΗ/ΛΑΘΟΣ: {deltaText(trial.lose)}</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
            {!trial && card && (
              // 27.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard), σε όλο το ύψος της σκηνής.
              <div className="flex h-full items-center justify-center">
                <GameCard variant="stage" className="h-full" accent="#E8C26B"
                  kicker={`🎴 Κάρτα${cg.card.pid ? ` · ${nameOf(cg.card.pid)}` : ''}${cg.card.pid2 ? ` & ${nameOf(cg.card.pid2)}` : ''}`}
                  icon={card.icon} image={phonePhoto('card:'+cg.card.id,cg.card.at,cardArt(cg.card.id, true)) || undefined}
                  title={card.title} text={cg.card.prompt || card.text}
                  footLeft={card.secs ? `⏱ ${card.secs}″` : ''} />
              </div>
            )}
            {votes && (() => {
              // 12.0.0 · Ψηφοφορία: όσο είναι ανοιχτή, μόνο πόσες ψήφισαν (μυστικότητα)· μετά, μπάρες αποτελέσματος.
              const voted = E.votedCount(cg, players);
              const total = Math.max(1, E.voteVoters(cg, players).length);
              const max = Math.max(1, ...tally.map(([, n]) => n));
              return (
                <div style={{ marginTop: u(0.6), display: 'grid', gap: u(0.6), position: 'relative', borderRadius: 18, overflow: 'hidden', padding: movieArt('bg_tv_vote') ? u(1) : 0, ...(movieArt('bg_tv_vote') ? { backgroundImage: `linear-gradient(rgba(10,6,18,.72), rgba(10,6,18,.86)), url("${movieArt('bg_tv_vote')}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}) }}>{/* 6.2.0 · φόντο ψηφοφορίας */}
                  <div className="flex items-center" style={{ gap: u(0.8) }}>
                    <span className="show-lower" style={{ fontSize: u(1) }}><span>🗳️ Ψηφοφορία</span></span>
                    <span className="font-black italic" style={{ fontSize: u(1.5) }}>{votes.q}</span>
                    {votes.kind === 'final' && firstArt('v21_fin_party_vote_tv', 'v21_fin_party_vote') && <img src={firstArt('v21_fin_party_vote_tv', 'v21_fin_party_vote')} alt="" className="rounded-xl object-cover" style={{ height: u(3.2) }} />}
                  </div>
                  {votes.open ? (
                    <div className="flex items-center" style={{ gap: u(1) }}>
                      <div className="show-led-window flex-1" style={{ height: u(2.2), justifyContent: 'flex-start', overflow: 'hidden' }}>
                        <div style={{ width: `${(voted / total) * 100}%`, height: '100%', background: 'linear-gradient(90deg,var(--pg-c2305e,#C2305E),var(--pg-e8c26b,#E8C26B))', boxShadow: '0 0 18px #C2305E', transition: 'width .6s' }} />
                      </div>
                      <span className="show-led" style={{ fontSize: u(2) }}>{voted}/{total}</span>
                      <span className="text-white/70" style={{ fontSize: u(1) }}>ψηφίστε στο κινητό</span>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: u(0.4) }}>
                      {tally.length ? tally.slice(0, 6).map(([k, n], i) => (
                        <div key={k} className="grid items-center" style={{ gridTemplateColumns: `${u(12)} 1fr ${u(3)}`, gap: u(0.8) }}>
                          <b className="truncate italic" style={{ fontSize: u(1.3) }}>{i === 0 ? '👑 ' : ''}{names[k] || k}</b>
                          <div className="show-led-window" style={{ height: u(1.8), justifyContent: 'flex-start', overflow: 'hidden' }}>
                            <div className="mv-rise" style={{ width: `${(n / max) * 100}%`, height: '100%', background: i === 0 ? 'linear-gradient(90deg,#b08c3e,var(--pg-e8c26b,#E8C26B))' : 'linear-gradient(90deg,#8a6a2e,var(--pg-f7e3a8,#F7E3A8))', animationDelay: `${i * 0.25}s` }} />
                          </div>
                          <span className="show-led" style={{ fontSize: u(1.6) }}>{n}</span>
                        </div>
                      )) : <div className="text-white/60" style={{ fontSize: u(1.2) }}>Καμία ψήφος.</div>}
                    </div>
                  )}
                </div>
              );
            })()}
            {!drawn && !trial && !card && !votes && cg.board?.on && <BoardTrack cg={cg} players={players} nameOf={nameOf} u={u} />}
            {!drawn && !trial && !card && !votes && !cg.board?.on && (
              <div className="flex items-center" style={{ gap: u(1.2) }}>
                <ArtIcon src={contArt('icon', act.continent)} fallback="🗺️" size={u(4)} />
                <div>
                  <div className="font-semibold uppercase tracking-[0.25em] text-[color:var(--pg-e8c26b,#E8C26B)]" style={{ fontSize: u(0.95) }}>{info.motif}</div>
                  <div className="text-white/80" style={{ fontSize: u(1.35) }}>{info.text}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0"><Ticker items={tickerItems} u={u} tag={night ? 'ΝΥΧΤΑ' : 'ΖΩΝΤΑΝΑ'} /></div>
    </StudioCanvas>
      <style>{MOVIE_CSS}</style>
      {moment && <Directed item={moment} now={now} rank={rank} />}
        {outcome && photoShow().enabled && <Directed scene={outcome.outcome} result now={now} rank={rank} item={{...outcome,title:outcome.outcome==='win'?'Επιτυχία':'Αποτυχία',img:trialArt(outcome.id,true)}}/>}
        {!moment && take?.roulette && photoShow().enabled && <Directed scene="draw" result now={now} rank={rank} item={take}/>}{wheelImg && <PhotoMoment src={wheelImg} at={wheelAt} now={now} />}<FilmTV cg={cg} />{take && !moment && <EventTakeover key={take.at} kicker={take.kicker} title={take.title} text={take.text} img={take.img} player={take.player} color={take.pid ? colorOf(players, take.pid) : '#E8C26B'} danger={take.danger} u={vu} roulette={take.roulette || null} at={take.at} />}
      {titleCard && <ActTitleCard act={act} opening={act.index === 0} at={cg.actStartedAt} bg={phonePhoto('act:'+act.title,cg.actStartedAt,'') || (act.index === 0 && movieOpening()) || firstArt('vid_act_title', 'bg_tv_act_title') || actTvArt(act)} />}
    </>
  );
}

// 34.0.0 · Εικόνα 1 του PDF «DEAL OF TEMPATIONS»: η TV της πράξης.
// Πάνω αριστερά μένει χώρος για την κάμερα (MULTI-CAMERA), πάνω δεξιά το λογότυπο, δεξιά η ΚΑΤΑΤΑΞΗ με ΑΝΑΤΡΟΠΗ!,
// κάτω ο τίτλος της πράξης με LIVE · ώρα · 18+ REALITY GAME SHOW και η μπάρα «ΕΠΟΜΕΝΟΣ ΤΡΟΧΟΣ · ΛΕΙΑ · TOKEN».
function ActLiveTV({ cg, act, rank, players, names, night, now }) {
  const rm = React.useContext(RankMovesContext);
  const lead = liveLead(rm);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const d = new Date(now);
  const hhmm = `${two(d.getHours())}:${two(d.getMinutes())}`;
  const wheel = WHEELS[Math.min(act.index, WHEELS.length - 1)];
  const totals = players.reduce((t, p) => { const st = E.statsOf(cg, p.id); return { loot: t.loot + (st.loot || 0), tokens: t.tokens + (st.tokens || 0) }; }, { loot: 0, tokens: 0 });
  const rows = rank.slice(0, 6);
  return (
    <div className="al-root">
      <div className="al-map">
        <Globe3D ring={!!cg.bach} active={act.continent} conquered={cg.conquered} names={names} night={night} pawns={players.map((p) => ({ id: p.id, name: p.name, color: colorOf(players, p.id) }))} className="h-full w-full" />
      </div>
      <div className="al-logo"><span>DEAL <small>OF</small></span><span>TEMPATIONS</span></div>
      <div className="al-rank">
        <div className="al-rank__h">ΚΑΤΑΤΑΞΗ</div>
        {rows.map((p, i) => {
          const st = E.statsOf(cg, p.id);
          const stars = Math.max(0, Math.min(5, st.loot || 0));
          const tok = Math.max(0, Math.min(3, st.tokens || 0));
          return (
            <div key={p.id} className={`al-row ${i % 2 ? 'is-alt' : ''}`}>
              <span className="al-row__n">{i + 1}</span>
              <Face photo={selfieById(p.id)} name={p.name} size={58} />
              <span className="al-row__mid">
                <b>{p.name}</b>
                <span className="al-row__ic">{'◎'.repeat(tok)}<i>{'★'.repeat(stars)}</i><em>{'★'.repeat(5 - stars)}</em></span>
              </span>
              <span className="al-row__s">{p.score > 0 ? `+${p.score}` : p.score}</span>
            </div>
          );
        })}
        {lead && <div className="al-flip">ΑΝΑΤΡΟΠΗ!<small>{nameOf(lead.pid)} περνά 1η</small></div>}
      </div>
      <div className="al-lower">
        <div className="al-lower__t">ΠΡΑΞΗ {act.index + 1}: {act.info.name}</div>
        <div className="al-lower__s"><b>LIVE</b> · {hhmm} · 18+ REALITY GAME SHOW</div>
      </div>
      <div className="al-bar">
        <span>ΕΠΟΜΕΝΟΣ ΤΡΟΧΟΣ: <b>{wheel.subtitle.toLocaleUpperCase('el').normalize('NFD').replace(/[̀-ͯ]/g, '')}</b></span>
        <span> · ΛΕΙΑ: {totals.loot} · TOKEN: {totals.tokens}</span>
      </div>
    </div>
  );
}

// 20.0.0 · Επιπλέον βραβεία στην αφίσα: «Το look της βραδιάς» και «Η αγαπημένη του κοινού» (ψήφοι του LIVE).
function finaleExtras(state) {
  const out = [];
  const lv = state.lookVote;
  if (lv && !lv.open && lv.winner) out.push({ id: 'look', icon: '👗', title: 'Το look της βραδιάς', text: `${lv.counts?.[lv.winner] || 0} ψήφοι`, pid: lv.winner });
  const fans = Object.entries(state.fans || {}).sort((a, b) => b[1] - a[1]);
  if (fans.length && fans[0][1] > 0) out.push({ id: 'fans', icon: '❤️', title: 'Η αγαπημένη του κοινού', text: `${fans[0][1]} ψήφοι από το LIVE`, pid: fans[0][0] });
  // 31.0.0 · Τρόπαια: Η Πιο Δεμένη · Η Πιο Γαργαλημένη · Βασίλισσα του Ζαριού
  const pl = state.players || [];
  E.movieRecap(state.mg?.cg || {}, pl).awards.filter((a) => ['Η Πιο Δεμένη', 'Η Πιο Γαργαλημένη', 'Βασίλισσα του Ζαριού'].includes(a.title))
    .forEach((a) => out.push({ id: a.title, icon: a.icon, title: a.title, text: a.note, pid: pl.find((p) => p.name === a.who)?.id }));
  return out;
}

// 31.0.0 · SCORE σαν video game: ο αριθμός «μετράει» μέχρι τη νέα τιμή, πετάγεται «+N» και ακούγεται fanfare.
function VgScore({ value = 0, muted = false }) {
  const [shown, setShown] = React.useState(value);
  const [pop, setPop] = React.useState(null);
  const prev = React.useRef(value);
  React.useEffect(() => {
    const from = prev.current; prev.current = value;
    if (value === from) return undefined;
    if (value > from) { setPop({ n: value - from, k: Date.now() }); if (!muted) { try { vgSfx.score(); } catch { /* */ } } }
    const t0 = performance.now(); let raf = 0;
    const tick = (t) => { const k = Math.min(1, (t - t0) / 650); setShown(Math.round(from + (value - from) * k)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const off = setTimeout(() => setPop(null), 1700);
    return () => { cancelAnimationFrame(raf); clearTimeout(off); };
  }, [value, muted]);
  return <b className="vg-score__n">{shown}{pop && <i key={pop.k} className="vg-pop">+{pop.n}</i>}</b>;
}

// 31.0.0 · 🎬 REPLAY στο φινάλε: 5 στιγμές από τις φωτογραφίες Paparazzi (πρώτα όσες τραβήχτηκαν σε δοκιμασία, οι πιο πρόσφατες).
function ReplayStrip({ snaps = [], players = [] }) {
  const name = (id) => players.find((p) => p.id === id)?.name || '';
  const list = [...snaps].filter((s) => s?.url).sort((a, b) => (b.trial ? 1 : 0) - (a.trial ? 1 : 0) || (b.at || 0) - (a.at || 0)).slice(0, 5);
  if (!list.length) return null;
  return (
    <div className="vg-replay">
      <span className="vg-replay__k">🎬 REPLAY</span>
      {list.map((s, i) => (
        <figure key={s.url + i} className="vg-replay__f"><img src={s.url} alt="" /><figcaption>{name(s.trial?.pid) || 'Paparazzi'}</figcaption></figure>
      ))}
    </div>
  );
}
