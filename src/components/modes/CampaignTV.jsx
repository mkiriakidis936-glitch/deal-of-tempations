import React from 'react';
import { WorldTV } from '@/components/modes/World3D';
import { CupTV } from '@/components/modes/Cup';
import { VillaTV } from '@/components/modes/VillaTheme';
import { ShowTV } from '@/components/modes/FinaleShow';
import { BoxTV } from '@/components/modes/SurpriseBox';
import Lounge from '@/components/modes/Lounge';
import StoryTV from '@/components/modes/StoryTV';
import GameCard from '@/components/shared/GameCard'; // 27.0.0 · ίδια κάρτα με το Admin
// 13.1.0 · υδρόγειος (με τον 2D χάρτη ως εναλλακτική) και 3D δώρο/στέμμα στο φινάλε
import Globe3D from '@/components/three/Globe3D';
import GiftCrown3D from '@/components/three/GiftCrown3D';
import * as E from '@/lib/campaignEngine';
import * as MD from '@/lib/marathonDays'; // 23.3.0 · 6β
import { MOVIE_MODE_ID, continentOf, trialOf, cardOf, WANTED_LEVELS, WANTED_MAX, MOVIE_TV } from '@/data/modes/campaignContent';
import { MODE_MEDIA } from '@/data/brandArt';
import { useTick } from '@/lib/modeKit';
import { showScreen, warrantLines } from '@/components/modes/MovieShowTV';
import { BoardTrack } from '@/components/modes/MovieBoardTV';
import { isSkipped } from '@/lib/videoSkip';
import { firstArt, actTvArt, contArt, trialArt, cardArt, nailArt, trialVideo, cardVideo, rotateArt } from '@/lib/movieArt';
import { MOVIE_CSS, ActTitleCard, useMovieSounds, CastScreen, EndCredits, montagePhotos } from '@/components/modes/MovieFX';
import { actRecap } from '@/lib/actRecap';
import { playerBadges } from '@/lib/playerBadges';
import { Confetti, EventTakeover, PlayerAvatar, ArtIcon, colorOf } from '@/components/modes/MovieGameUI';
import { MovieZoneBadge, MOVIE_ZONES_CSS } from '@/components/modes/MovieZones'; // 15.0.0
import { BroadcastLayer, BetsMeter } from '@/components/modes/BroadcastKit'; // 17.0.0
import FinalePoster from '@/components/modes/FinalePoster'; // 17.0.0
import { WHEEL_LABEL } from '@/data/modes/movieGames'; // 36.0.0 · πλαίσιο οθονών show
import * as PX from '@/lib/partyExtras'; // 36.0.0 · αποκάλυψη μυστικών στόχων στο φινάλε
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
import { Release4TV, VillaMap, Release4Video } from '@/components/modes/Release4UI'; // 4.0.0
import { ArenaTV } from '@/components/modes/SlotArenaUI'; // 32.8.0
import { BoardGamesTV } from '@/components/modes/BoardGamesUI'; // 32.3.0 // 30.0.0 · HUD: ποια έχει σειρά
import { montageSlides, botPortrait } from '@/lib/nightMontage'; // 28.0.0 · Μοντάζ φινάλε · 29.1.0 πορτρέτα εικονικών
import { actTime, countdownText, dayAndTime, nextActIndex } from '@/lib/marathonDays'; // 22.1.0 · Μαραθώνιος 48h/72h
import { NextActBox } from '@/components/modes/MarathonDaysTV';
import BachTVLayer from '@/components/bachelorette/BachTV'; // 24.0.0 · Bachelorette Edition (προσθήκη)
import { XGameTV } from '@/components/modes/XGamesShows'; // 24.2.0
import { xVisible } from '@/lib/xGames'; // 24.2.0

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
function CampaignTVStage({ state }) {
  const cg = state.mg?.cg;
  const u = (n) => `min(${n}vw, ${n * 1.6}vh)`;
  const act = cg ? E.currentAct(cg) : null;
  const key = cg ? [cg.status, act.index, cg.wheel && !cg.wheel.done ? 'w' : '', cg.dond && cg.dond.status !== 'done' ? 'd' : ''].join(':') : 'idle';
  // 19.0.0 · χειροκρότημα από την Παρουσιάστρια
  const cheerAt = state.mg?.cheer?.at || 0;
  const cheerRef = React.useRef(cheerAt);
  React.useEffect(() => { if (cheerAt && cheerAt !== cheerRef.current && Date.now() - cheerAt < 8000 && !state.mg?.tvSfxOff) { try { studioSfx.applause(4); } catch { /* */ } } cheerRef.current = cheerAt; }, [cheerAt]);
  const nameOf = (id) => (state.players || []).find((p) => p.id === id)?.name || '—';
  // 27.0.0 · ζωντανή κατάταξη με ανατροπές (μόνο όσο παίζεται πράξη)
  const liveRank = cg ? E.ranking(cg, state.players || []) : [];
  const rm = useRankMoves(liveRank, !!cg && cg.status === 'active');
  return (
    <RankMovesContext.Provider value={rm}>
    <StudioToneContext.Provider value={act ? toneOf(act.continent) : 'purple'}>
      <CampaignTVScreen state={state} />
      <PresenterLowerThird spot={state.mg?.spotlight} nameOf={nameOf} />
      {cg && <BroadcastLayer u={u} cg={cg} act={act} screenKey={key} players={state.players || []} bets={state.bets} bug={cg.status !== 'active'} label={E.isNight(cg) && cg.status === 'active' ? 'ΝΥΧΤΑ · ΖΩΝΤΑΝΑ' : 'ΖΩΝΤΑΝΑ'} />}
      {cg?.bach && <BachTVLayer state={state} />}
      <LeadChangeTV rm={rm} nameOf={nameOf} />
      {cg && <WantedPosterTV cg={cg} players={state.players || []} muted={!!state.mg?.tvSfxOff} />}
      {cg && <PartyExtrasTV cg={cg} players={state.players || []} />}
      {cg && <Lounge cg={cg} players={state.players || []} tv />}
      <BoxTV muted={!!state.mg?.tvSfxOff} box={cg?.sbox} players={state.players || []} stopped={!!(state.mg?.stop || state.stopActive)} />
      <StoryTV scene={cg?.story?.live} muted={!!state.mg?.tvSfxOff} stopped={!!(state.mg?.stop || state.stopActive)} />
      <PaparazziTV snaps={state.snaps || []} players={state.players || []} />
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

  // ---------- SHOW: Τροχοί, ανακοινώσεις, υποχρεωτική κλήρωση, παιχνίδια, Καρέκλα ----------
  // 19.0.0 · Χρυσή Βαλίτσα & Τελικός 2 φιναλίστ (πάνω από κάθε άλλη σκηνή όσο διαρκούν)
  if (kickTvVisible(cg, now)) return <KickTV cg={cg} nameOf={nameOf} players={players} now={now} />; // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ
  if (dgameVisible(cg, now) && cg.dgame.kind !== 'radar') return <DigitalTV cg={cg} players={players} nameOf={nameOf} now={now} />; // 21.0.0 · ψηφιακά
  if (vcardVisible(cg, now)) return <V21CardTV cg={cg} nameOf={nameOf} polls={state.polls || {}} now={now} />; // 21.0.0 · κάρτες v21
  if (cgameVisible(cg, now)) return <ContGameTV cg={cg} nameOf={nameOf} polls={state.polls || {}} now={now} />; // 21.0.0 · παιχνίδια ηπείρων
  if (xVisible(cg, now)) return <XGameTV cg={cg} nameOf={nameOf} now={now} />; // 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα
  if (dgameVisible(cg, now) && cg.dgame.kind === 'radar') return <DigitalTV cg={cg} players={players} nameOf={nameOf} now={now} />; // 21.0.0 · Radar: μόνο χρόνος & Wanted
  if (goldVisible(cg, now)) return <GoldCaseTV g={cg.gold} nameOf={nameOf} now={now} />;
  if (duelVisible(cg, now)) return <DuelTV du={cg.duel} nameOf={nameOf} polls={state.polls} players={players} now={now} />;
  // 20.0.0 · Δώρο (3 κουτιά), «Το look της βραδιάς», «Γυάλινο γοβάκι» / «Ποια από εμάς;»
  if (giftPickVisible(state.giftPick, now)) return <GiftPickTV gp={state.giftPick} nameOf={nameOf} now={now} />;
  if (lookVoteVisible(state.lookVote, now)) return <LookVoteTV lv={state.lookVote} looks={state.looks || {}} polls={state.polls} nameOf={nameOf} now={now} />;
  if (whoVisible(cg.whoq, now)) return <WhoQTV q={cg.whoq} polls={state.polls} nameOf={nameOf} players={players} now={now} />;
  const show = showScreen({ cg, act, nameOf, artFor, statsOf: E.statsOf, now, players, polls: state.polls || {}, prefs: state.showPrefs || {} });
  if (show) return <><style>{MOVIE_CSS}</style>{show}<ShowFrame cg={cg} act={act} rank={rank} players={players} nameOf={nameOf} /></>;
  const warrants = warrantLines(cg, players, nameOf, act);

  // ---------- ΦΙΝΑΛΕ ----------
  // 17.0.0 · 12″–42″: Αφίσα ταινίας + τελετή βραβείων (με τις selfie) · μετά οι τίτλοι τέλους
  if (status === 'finale' && cg.finaleAt && now - cg.finaleAt > 12000 && now - cg.finaleAt <= 42000) {
    const humans = players.filter((p) => !p.bot);
    const badgeMap = playerBadges(cg, humans.length ? humans : players, { scoreOf: (id) => rank.find((p) => p.id === id)?.score || 0 });
    return (
      <StudioCanvas>
        <StudioSet photo={firstArt('bg_tv_final_recap')} /> {/* 22.4.0 */}
        <FinalePoster rank={rank} players={players} badges={badgeMap} u={u} format={E.formatOf(cg).label} extra={finaleExtras(state)}
          continents={[...new Set(E.actsOf(cg).map((a) => continentOf(a.continent).name))]}
          goals={players.filter((p) => cg.missions?.[p.id]).map((p) => ({ pid: p.id, text: PX.missionText(cg.missions[p.id], nameOf), ok: cg.missions[p.id].done === true || (cg.missions[p.id].done !== false && PX.missionDone(cg, p.id, players)) }))}
          replay={(state?.snaps || []).some((x) => x?.url)} />
        <ReplayStrip snaps={state?.snaps || []} players={players} />
      </StudioCanvas>
    );
  }
  if (status === 'finale' && cg.finaleAt && now - cg.finaleAt > 42000) {
    return <><style>{MOVIE_CSS}</style><EndCredits cg={cg} players={players} rank={rank} acts={E.actsOf(cg)} nameOf={nameOf} photos={montagePhotos(MOVIE_MODE_ID)}
      slides={montageSlides(cg, players, { snaps: state?.snaps || [], selfieOf: (id) => selfieById(id) || (players.find((p) => p.id === id)?.bot ? botPortrait(players.find((p) => p.id === id).name) : ''), rank })} muted={!!(state?.stopActive || state?.mg?.stop || state?.musicOff)} /></>;
  }
  if (status === 'finale') {
    const top = rank[0];
    const badgeMap = playerBadges(cg, players.filter((p) => !p.bot), { scoreOf: (id) => rank.find((p) => p.id === id)?.score || 0 });
    return (
      <StudioCanvas>
        <StudioSet photo={firstArt('v21_fin_crowning_tv', 'v21_fin_crowning')} />
        <Confetti />
        <div className="absolute grid grid-cols-[1.25fr_1fr] text-white" style={{ left: 340, right: 340, top: 40, bottom: 40, gap: u(2) }}>
          <div className="flex min-h-0 flex-col" style={{ gap: u(1.2) }}>
            <div className="font-semibold uppercase tracking-[0.3em] text-[#E8C26B]" style={{ fontSize: u(1.1) }}>{MOVIE_TV.finale.title} · {E.formatOf(cg).label}</div>
            <Globe3D active={null} conquered={cg.conquered} names={names} className="aspect-[2/1] w-full rounded-3xl" />
            <div className="grid grid-cols-3" style={{ gap: u(0.6) }}>
              {E.actsOf(cg).map((a, i) => {
                const c = (cg.conquered || {})[i];
                return <div key={i} className="rounded-2xl bg-white/5" style={{ padding: u(0.7), fontSize: u(0.95) }}><b className="text-[#E8C26B]">Πράξη {two(i + 1)}</b> · {continentOf(c?.continent || a.continent).name}<div className="text-white/70">{c?.winner ? `👑 ${nameOf(c.winner)}` : '—'}</div>{(cg.mvps || {})[i] && <div className="text-[#F7E3A8]">🏅 MVP {nameOf(cg.mvps[i])}</div>}</div>; // 23.2.0 · MVP ανά πράξη
              })}
            </div>
            {/* 21.0.0 · Ζώνες Βίλας (+3 η καθεμία στο Τελικό Σκορ) */}
            {Object.keys(cg.villaZones || {}).length > 0 && (
              <div className="rounded-2xl bg-white/5" style={{ padding: u(0.7), fontSize: u(0.95) }}>
                {firstArt('v21_fin_villa_zones_tv', 'v21_fin_villa_zones') && <img src={firstArt('v21_fin_villa_zones_tv', 'v21_fin_villa_zones')} alt="" className="mb-1 w-full rounded-xl object-cover" style={{ maxHeight: u(7) }} />}
                <b className="text-[#E8C26B]">🏰 Ζώνες Βίλας (+3 η καθεμία)</b>
                <div style={{ maxWidth: u(28) }}><VillaMap cg={cg} players={players} /></div>{/* 4.0.0 · 🏰 Χάρτης βίλας */}
                <div className="text-white/80">{Object.entries(cg.villaZones).map(([z, pid]) => `${z}: ${nameOf(pid)}`).join(' · ')}</div>
              </div>
            )}
            {/* 23.3.0 · Upgrade 2.0 / 6β: ανασκόπηση μαραθωνίου ανά μέρα (48h / 72h) */}
            {MD.isMultiDay(cg) && (
              <div className="rounded-2xl bg-white/5" style={{ padding: u(0.7), fontSize: u(0.95) }}>
                <b className="text-[#E8C26B]">🗓️ Ανασκόπηση {E.formatOf(cg).label}</b>
                {MD.daysOf(cg).map((d) => { const sm = MD.daySummary(cg, players, d); return <div key={d} className="text-white/80">Ημέρα {d} · {sm.queen ? `👑 ${nameOf(sm.queen)} (+${sm.gains[0].gain})` : '—'} · {sm.acts.length} πράξεις · {sm.games} παιχνίδια · {sm.cards} κάρτες</div>; })}
              </div>
            )}
          </div>
          <div className="flex min-h-0 flex-col justify-center" style={{ gap: u(1.2) }}>
            {top && (
              <div className="vg-win rounded-[2rem] bg-gradient-to-b from-[#2A2112] to-[#17140C] text-center ring-1 ring-[#E8C26B]/60" style={{ padding: u(2) }}>
                {/* 13.1.0 · το Μεγάλο Δώρο ανοίγει και βγαίνει το στέμμα (3D)· αλλιώς το 👑 */}
                <GiftCrown3D at={cg.finaleAt} size={u(12)} fallback={<div style={{ fontSize: u(4) }}>👑</div>} />
                <div className="font-semibold uppercase tracking-[0.25em] text-[#E8C26B]" style={{ fontSize: u(1) }}>Η μεγάλη νικήτρια</div>
                <div className="gx-winner-glow gx-pop font-black text-[#F7E3A8]" style={{ fontSize: u(4) }}>{top.name}</div>
                <div className="text-white/70" style={{ fontSize: u(1.3) }}>{top.score} τελικοί πόντοι · {top.conquests} {top.conquests === 1 ? 'ήπειρος' : 'ήπειροι'}</div>
                <div className="font-semibold text-[#E8C26B]" style={{ fontSize: u(1.2), marginTop: u(0.6) }}>🎁 Το Μεγάλο Δώρο</div>
              </div>
            )}
            <ol className="mvg-glass" style={{ padding: u(1.2) }}>
              {rank.map((p, i) => (
                <li key={p.id} className="flex items-center justify-between gap-3 border-b border-white/10 last:border-0" style={{ fontSize: u(1.3), padding: `${u(0.4)} 0` }}>
                  <span className="min-w-0 truncate italic font-bold">{i + 1}. {p.name} <span style={{ fontSize: u(1.2) }}>{(badgeMap[p.id] || []).map((b) => b.icon).join(' ')}</span></span><span className="show-led" style={{ fontSize: u(1.6) }}>{p.score}</span>
                </li>
              ))}
            </ol>
            {/* 12.0.0 · Παράσημα της βραδιάς */}
            <div className="grid grid-cols-2" style={{ gap: u(0.5) }}>
              {Object.entries(badgeMap).flatMap(([pid, list]) => list.filter((b) => b.id !== 'queen').map((b) => ({ ...b, pid }))).slice(0, 8).map((b, i) => (
                <div key={`${b.id}${b.pid}`} className="gx-glass mv-rise flex items-center" style={{ gap: u(0.6), padding: `${u(0.45)} ${u(0.7)}`, animationDelay: `${0.3 + i * 0.25}s` }}>
                  <span style={{ fontSize: u(1.8) }} aria-hidden="true">{b.icon}</span>
                  <span className="min-w-0"><b className="block truncate italic" style={{ fontSize: u(1) }}>{b.title}</b><span className="block truncate text-white/70" style={{ fontSize: u(0.9) }}>{nameOf(b.pid)}</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </StudioCanvas>
    );
  }

  // ---------- ΜΕΤΑΒΑΣΗ: «Previously On / Επόμενη Ήπειρος» ----------
  if (status === 'transition' && act.index === 0 && !Object.keys(cg.conquered || {}).length && !cg.jump) {
    return <><style>{MOVIE_CSS}</style><CastScreen players={players} cg={cg} statsOf={E.statsOf} /></>;
  }
  if (status === 'transition') {
    const prev = cg.previously;
    const leader = rank[0];
    const recap = prev?.from ? actRecap(cg) : null;
    return (
      <StudioCanvas>
        {/* 18.0.0 · αρχή ηπείρου: η φωτογραφία της ηπείρου στο «παράθυρο» του στούντιο */}
        <StudioSet photo={rotateArt([firstArt('bg_tv_previously_on'), actTvArt(act), contArt('hero', act.continent)], 8000, now)} /> {/* 22.4.0 · Στα Προηγούμενα, πράξη, ήπειρος εναλλάξ */}
        <LogoPlate />
        {/* 23.3.0 · Upgrade 2.0 / 2α: στιγμή «🏅 MVP Πράξης» στα πρώτα 12″ μετά το κλείσιμο της πράξης */}
        {cg.mvp?.pid && cg.lastClosed && now - cg.lastClosed < 12000 && (
          <EventTakeover key={`mvp${cg.lastClosed}`} kicker={`Πράξη ${two((cg.mvp.act || 0) + 1)} · MVP`} title={`🏅 ${nameOf(cg.mvp.pid)}`} player={nameOf(cg.mvp.pid)}
            text={cg.mvp.perk ? `Προνόμιο: ${E.MVP_PERKS.find((x) => x.id === cg.mvp.perk)?.label || ''}` : 'Η πιο πολύτιμη της πράξης · διαλέγει προνόμιο για την επόμενη'}
            img={firstArt('v23_mvp_act_16x9', 'v23_mvp_act') || ''} color={colorOf(players, cg.mvp.pid)} u={vu} at={cg.lastClosed} />
        )}
        <div className="absolute grid grid-cols-[1.3fr_1fr] items-center text-white" style={{ left: 350, right: 350, top: 150, bottom: 40, gap: u(2.4) }}>
          <Globe3D ring={!!cg.bach} active={act.continent} conquered={cg.conquered} names={names} focus zoom={act.continent} route={prev?.from && prev.from !== act.continent ? [prev.from, act.continent] : null} pawns={players.map((p) => ({ id: p.id, name: p.name, color: colorOf(players, p.id) }))} className="aspect-[2/1] w-full rounded-3xl" />
          <div style={{ display: 'grid', gap: u(1.1) }}>
            <div className="show-lower" style={{ fontSize: u(1.3), justifySelf: 'start' }}><span>{prev?.from ? '⏪ Στα Προηγούμενα…' : 'Το παιχνίδι ξεκινά'}</span></div>
            {prev?.from && <div className="text-white/70" style={{ fontSize: u(1.3) }}>Από {continentOf(prev.from).name} → {info.name}{prev.jump ? ' · ⚡ Έκτακτο άλμα' : ''}</div>}
            {/* 23.1.0 · 3 κάρτες-στιγμιότυπα: κορυφή πράξης · ποινή/ανατροπή που ξεχώρισε · ποια ανεβαίνει/πέφτει */}
            {recap && (() => {
              const cp = (cg.checkpoints || []).find((c) => c.label === 'Έναρξη πράξης' && c.act === (prev?.fromAct ?? Math.max(0, (cg.act || 0) - 1))) || (cg.checkpoints || []).find((c) => c.label === 'Έναρξη πράξης');
              const before = (cp?.top || []).map((t) => t.id);
              const now3 = rank.slice(0, 3).map((p) => p.id);
              const upId = now3.find((id) => !before.includes(id)) || now3.find((id, i) => before.indexOf(id) > i);
              const downId = before.find((id) => !now3.includes(id));
              const hot = recap.moments.find((m) => /❌|🎡|🌀|ποιν|Ανατροπ|Ένταλμ/i.test(m)) || recap.moments[0];
              const cards = [
                ['👑 Κορυφή πράξης', recap.winner ? nameOf(recap.winner) : '—'],
                ['⚡ Ξεχώρισε', hot || '—'],
                ['📈 Κατάταξη', upId ? `${nameOf(upId)} ανεβαίνει` : downId ? `${nameOf(downId)} πέφτει` : 'Καμία αλλαγή στην τριάδα'],
              ];
              return (
                <div className="grid grid-cols-3" style={{ gap: u(0.6) }}>
                  {cards.map(([k, v], i) => <div key={k} className="gx-glass mv-rise" style={{ padding: u(0.7), animationDelay: `${0.3 + i * 0.4}s` }}><div className="show-kicker" style={{ fontSize: u(0.7) }}>{k}</div><div style={{ fontSize: u(1.05), fontWeight: 800 }}>{v}</div></div>)}
                </div>
              );
            })()}
            {recap && recap.moments.length > 0 && (
              <div className="gx-glass" style={{ padding: u(1), display: 'grid', gap: u(0.45) }}>
                <div className="show-kicker" style={{ fontSize: u(0.8) }}>Στην προηγούμενη πράξη{recap.winner ? ` · 👑 ${nameOf(recap.winner)}` : ''}</div>
                {recap.moments.map((m, i) => <div key={i} className="mv-rise" style={{ fontSize: u(1.25), animationDelay: `${0.4 + i * 0.5}s` }}>★ {m}</div>)}
              </div>
            )}
            <div className="show-sign show-bulbs" style={{ '--bulb': u(0.7), padding: `${u(0.7)} ${u(1.6)}`, justifySelf: 'start' }}>
              <div className="show-kicker" style={{ fontSize: u(0.8) }}>{actTitle}</div>
              <div className="show-title" style={{ fontSize: u(2.6) }}>{act.title}</div>
            </div>
            <div className="text-white/80" style={{ fontSize: u(1.3) }}>{act.text}</div>
            {actTime(cg, act.index) && !(cg.conquered || {})[act.index] && <div className="show-led tabular-nums" style={{ fontSize: u(1.6) }}>⏰ {actTime(cg, act.index) > now ? `${countdownText(actTime(cg, act.index), now)} · ξεκινάμε ${dayAndTime(actTime(cg, act.index), now)}` : 'Ξεκινάμε τώρα'}</div>}
            <div className="grid grid-cols-2" style={{ gap: u(0.8) }}>
              <div className="gx-glass" style={{ padding: u(0.9) }}><div className="show-kicker" style={{ fontSize: u(0.75) }}>Προηγείται</div><div className="show-led" style={{ fontSize: u(1.6) }}>{leader && leader.score ? `${leader.name} · ${leader.score}` : '—'}</div></div>
              <div className="gx-glass" style={{ padding: u(0.9) }}><div className="show-kicker" style={{ fontSize: u(0.75) }}>Καταζητούμενη</div><div className="font-black italic text-[#FF6B85]" style={{ fontSize: u(1.6) }}>{wanted ? `🎯 ${nameOf(wanted)}` : '—'}</div></div>
            </div>
            <div className="text-white/55" style={{ fontSize: u(1) }}>Μεταφέρονται: πόντοι, λεία, tokens, εντάλματα, συμμαχίες και Καταζητούμενη.</div>
          </div>
        </div>
      </StudioCanvas>
    );
  }

  // ---------- STANDBY ----------
  if (status === 'standby') {
    const nextIdx = nextActIndex(cg); // 22.1.0
    const next = E.actsOf(cg)[nextIdx];
    return (
      <StudioCanvas>
        <StudioSet />
        <LogoPlate />
        <div className="absolute grid grid-cols-[1.4fr_1fr] items-center text-white" style={{ left: 350, right: 350, top: 150, bottom: 40, gap: u(2.4) }}>
          <Globe3D active={null} conquered={cg.conquered} names={names} night className="aspect-[2/1] w-full rounded-3xl" />
          <div style={{ display: 'grid', gap: u(1.2) }}>
            <div className="show-kicker" style={{ fontSize: u(1.1) }}>⏸ Διάλειμμα · επόμενη πράξη</div>
            <div className="show-title" style={{ fontSize: u(3.4) }}>{next ? `${continentOf(next.continent).name}` : 'Φινάλε'}</div>
            <div className="text-white/70" style={{ fontSize: u(1.4) }}>{next?.title}</div>
            <ol className="mvg-glass" style={{ padding: u(1.1) }}>
              {rank.slice(0, 3).map((p, i) => <li key={p.id} className="flex justify-between" style={{ fontSize: u(1.6), padding: `${u(0.3)} 0` }}><span>{['🥇', '🥈', '🥉'][i]} {p.name}</span><b className="tabular-nums text-[#E8C26B]">{p.score}</b></li>)}
            </ol>
            {wanted && <div className="font-semibold text-[#FF6B85]" style={{ fontSize: u(1.4) }}>🎯 Καταζητούμενη: {nameOf(wanted)}</div>}
            {next && actTime(cg, nextIdx) && <NextActBox cg={cg} index={nextIdx} now={now} />}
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
  if (trial && fresh(cg.trial.at, tVid ? VIDEO_TAKE_MS : TAKE_MS)) takes.push({ at: cg.trial.at, kicker: nameOf(cg.trial.pid), player: nameOf(cg.trial.pid), pid: cg.trial.pid, title: trial.title, text: trial.text, img: tVid || trialArt(cg.trial.id, true), danger: ['hogtie', 'cuffs'].includes(cg.trial.id) });
  if (card && fresh(cg.card.at, cVid ? VIDEO_TAKE_MS : TAKE_MS)) takes.push({ at: cg.card.at, kicker: `Κάρτα${cg.card.pid ? ` · ${nameOf(cg.card.pid)}` : ''}`, player: cg.card.pid ? nameOf(cg.card.pid) : '', pid: cg.card.pid, title: card.title, text: cg.card.prompt || card.text, img: cVid || cardArt(cg.card.id, true) });
  if (drawn && fresh(cg.drawn.at)) takes.push({ at: cg.drawn.at, kicker: MOVIE_TV.draw, player: nameOf(drawn), pid: drawn, title: nameOf(drawn), text: nailOf(drawn) ? `💅 ${nailOf(drawn)}` : '', img: nailArt(nailOf(drawn)) || '', roulette: players.map((p) => p.name) });
  // 22.4.0 · Πέρασμα στις πιτζάμες · Τρόπαιο κάλτσας (επιτυχημένη Νυχτερινή Ληστεία Καλτσών)
  if (fresh(cg.pajamasAt)) takes.push({ at: cg.pajamasAt, kicker: '👘', title: MOVIE_TV.pajamas.title, text: MOVIE_TV.pajamas.text, img: firstArt('mech_pajamas_tv', 'mech_pajamas') });
  if (cg.lastTrial?.id === 'nightsock' && cg.lastTrial.outcome === 'win' && fresh(cg.lastTrial.at)) takes.push({ at: cg.lastTrial.at, kicker: '🧦', title: 'ΤΡΟΠΑΙΟ ΚΑΛΤΣΑΣ', text: `Η ${nameOf(cg.lastTrial.pid)} έχασε μία κάλτσα στον ύπνο.`, img: firstArt('mech_trophy_tv', 'mech_trophy') });
  const take = !titleCard && takes.sort((a, b) => b.at - a.at)[0];
  const tickerItems = [
    wanted && `🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ: ${nameOf(wanted)} · ${WANTED_LEVELS[E.statsOf(cg, wanted).wanted].label}`,
    ...warrants.map((w) => `🚨 ${w}`),
    rank[0] && rank[0].score > 0 && `👑 ΣΤΗΝ ΚΟΡΥΦΗ: ${rank[0].name} με ${rank[0].score} πόντους`,
    `${info.motif} · ${info.action}`,
  ];
  // 36.0.0 · κάτω λωρίδα: επόμενη πράξη, Λεία & Token όλης της παρέας, και ένα μήνυμα του ticker κάθε 6″
  const nextAct = E.actsOf(cg)[act.index + 1];
  const lootAll = players.reduce((n, p) => n + (E.statsOf(cg, p.id).loot || 0), 0);
  const tokensAll = players.reduce((n, p) => n + (E.statsOf(cg, p.id).tokens || 0), 0);
  const tickList = tickerItems.filter(Boolean);
  const tick = tickList.length ? tickList[Math.floor(now / 6000) % tickList.length] : '';
  const dayClock = new Date(now).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' });
  const idle = !drawn && !trial && !card && !votes && !cg.board?.on;
  const prison = trial && cg.trial?.id === 'x_prison';
  const escaped = Object.entries(cg.jail || {}).filter(([, j]) => j?.out === 'escape').map(([id]) => id);
  const jailed = players.filter((p) => E.isJailed(cg, p.id)).map((p) => p.id);
  return (
    <>
    <StudioCanvas>
      <style>{DT_CSS}</style>
      {/* 22.4.0 · φόντο της ενεργής πράξης: πράξη & ήπειρος εναλλάξ (τη νύχτα και το φόντο νύχτας) */}
      <StudioSet photo={rotateArt([E.isNight(cg) && firstArt('bg_tv_night_mode'), actTvArt(act), contArt('hero', act.continent)], 10000, now)} />
      {/* 36.0.0 · Όπως η φωτογραφία της TV: χάρτης στο κέντρο (η κάμερα μπαίνει πάνω αριστερά), λογότυπο & ΚΑΤΑΤΑΞΗ δεξιά,
          τίτλος πράξης με LIVE κάτω και λωρίδα ΕΠΟΜΕΝΗ ΠΡΑΞΗ · ΛΕΙΑ · TOKEN. Η σειρά της παίκτριας φωτίζεται στην κατάταξη. */}
      <div className="dt-shade" />
      <div className="dt-stage">
        {idle ? (
          <div className="dt-map">
            <Globe3D ring={!!cg.bach} active={act.continent} conquered={cg.conquered} names={names} night={night} focus zoom={act.continent}
              pawns={players.map((p) => ({ id: p.id, name: p.name, color: colorOf(players, p.id) }))} className="h-full w-full" />
            <div className="dt-map__cap">
              <ArtIcon src={contArt('icon', act.continent)} fallback="🗺️" size={u(3)} />
              <div><b>{info.motif}</b><span>{info.text}</span></div>
            </div>
          </div>
        ) : (
          <div className={`dt-panel mvg mvg-tv gx-glass ${prison ? 'dt-prison' : ''}`} style={{ padding: u(1.3) }}>
            {/* 36.0.0 · Φυλακή (φωτογραφία): ταινία ασφαλείας & ποιες δραπέτευσαν / ποιες είναι στο κελί */}
            {prison && (
              <div className="dt-prison__line">ΟΣΕΣ ΔΡΑΠΕΤΕΥΣΑΝ: <b>{escaped.map(nameOf).join(', ') || '—'}</b> · ΣΤΟ ΚΕΛΙ: <b>{jailed.map(nameOf).join(', ') || '—'}</b></div>
            )}
            {drawn && !trial && !card && (
              <div className="flex items-center justify-center text-center" style={{ gap: u(1.6) }}>
                <PlayerAvatar name={nameOf(drawn)} color={colorOf(players, drawn)} size={u(6)} />
                <div>
                  <div className="font-semibold uppercase tracking-[0.3em] text-[#E8C26B]" style={{ fontSize: u(1.1) }}>{MOVIE_TV.draw}</div>
                  <div className="font-black" style={{ fontSize: u(3.6) }}>{nameOf(drawn)}</div>
                  {nailOf(drawn) && <div className="flex items-center justify-center text-white/70" style={{ fontSize: u(1.3), gap: u(0.8) }}>{nailArt(nailOf(drawn)) && <img src={nailArt(nailOf(drawn))} alt="" className="rounded-xl object-cover" style={{ width: u(4), height: u(4) }} />}💅 {nailOf(drawn)}</div>}
                </div>
              </div>
            )}
            {trial && (() => {
              // 16.1.0 · Η ΦΩΤΟΓΡΑΦΙΑ της δοκιμασίας είναι ο πρωταγωνιστής: μεγάλη, ολόκληρη (τίποτα δεν κόβεται), με θολό φόντο.
              // Χωρίς φωτογραφία → 3D φιγούρα στο χρώμα της παίκτριας. Δεξιά: κείμενο, 3D αντικείμενο ποινής, χρονόμετρο.
              const photo = trialArt(cg.trial.id, true);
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
                      {cg.trial.until && <div className="vg-timer" style={{ '--p': `${Math.max(0, Math.min(100, (Number(left) || 0) / Math.max(1, trial.secs || 60) * 100))}%`, width: u(photo ? 10 : 8.5), height: u(photo ? 10 : 8.5) }}><small style={{ fontSize: u(0.9) }}>TIME</small><b style={{ fontSize: u(photo ? 4.2 : 3.6) }}>{left}</b></div>}
                    </div>
                  </div>
                </div>
              );
            })()}
            {!trial && card && (
              // 27.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard), σε όλο το ύψος της σκηνής.
              <div className="flex h-full items-center justify-center">
                <GameCard variant="stage" className="h-full" accent="#E8C26B"
                  kicker={`🎴 Κάρτα${cg.card.pid ? ` · ${nameOf(cg.card.pid)}` : ''}${cg.card.pid2 ? ` & ${nameOf(cg.card.pid2)}` : ''}`}
                  icon={card.icon} image={cardArt(cg.card.id, true) || undefined}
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
                <div style={{ marginTop: u(0.6), display: 'grid', gap: u(0.6) }}>
                  <div className="flex items-center" style={{ gap: u(0.8) }}>
                    <span className="show-lower" style={{ fontSize: u(1) }}><span>🗳️ Ψηφοφορία</span></span>
                    <span className="font-black italic" style={{ fontSize: u(1.5) }}>{votes.q}</span>
                    {votes.kind === 'final' && firstArt('v21_fin_party_vote_tv', 'v21_fin_party_vote') && <img src={firstArt('v21_fin_party_vote_tv', 'v21_fin_party_vote')} alt="" className="rounded-xl object-cover" style={{ height: u(3.2) }} />}
                  </div>
                  {votes.open ? (
                    <div className="flex items-center" style={{ gap: u(1) }}>
                      <div className="show-led-window flex-1" style={{ height: u(2.2), justifyContent: 'flex-start', overflow: 'hidden' }}>
                        <div style={{ width: `${(voted / total) * 100}%`, height: '100%', background: 'linear-gradient(90deg,#C2305E,#E8C26B)', boxShadow: '0 0 18px #C2305E', transition: 'width .6s' }} />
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
                            <div className="mv-rise" style={{ width: `${(n / max) * 100}%`, height: '100%', background: i === 0 ? 'linear-gradient(90deg,#b08c3e,#E8C26B)' : 'linear-gradient(90deg,#8a6a2e,#F7E3A8)', animationDelay: `${i * 0.25}s` }} />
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
          </div>
        )}
      </div>
      <div className="dt-side">
        <div className="dt-logo">
          <div className="dt-logo__a">DEAL <small>OF</small></div>
          <div className="dt-logo__b">TEMPATIONS</div>
          <div className="dt-logo__z"><style>{MOVIE_ZONES_CSS}</style><MovieZoneBadge cg={cg} u={u} /></div>
        </div>
        <div className="dt-rank">
          <div className="dt-rank__h">ΚΑΤΑΤΑΞΗ</div>
          {rank.slice(0, 8).map((p, i) => {
            const st = E.statsOf(cg, p.id);
            const on = (cg.board?.on && !cg.board.allDone && turnPid(cg) === p.id) || (cg.trial && !cg.trial.done && cg.trial.pid === p.id);
            const w = Math.min(WANTED_MAX, st.wanted || 0);
            return (
              <div key={p.id} className={`dt-row ${on ? 'is-turn' : ''} ${players.length > 6 ? 'sm' : ''}`} style={{ '--pc': colorOf(players, p.id) }}>
                <span className="dt-row__n">{i + 1}</span>
                <Face photo={selfieById(p.id)} name={p.name} size={players.length > 6 ? 44 : 54} />
                <span className="dt-row__m">
                  <b>{i === 0 && p.score > 0 ? '👑 ' : ''}{classOf(st.cls)?.icon || ''}{p.name}{E.isJailed(cg, p.id) ? ' ⛓️' : ''}{wanted === p.id ? ' 🎯' : ''}{st.flags?.warrant ? ' 🚨' : ''}{st.double ? ' 🔥x2' : (st.streak || 0) >= 2 ? ` 🔥${st.streak}` : ''}<MoveArrow pid={p.id} /></b>
                  <span className="dt-stars" aria-label={`Wanted ${w}/${WANTED_MAX}`}>{'★'.repeat(w)}<i>{'★'.repeat(WANTED_MAX - w)}</i><em>Lv{E.xpBar(cg, p.id).lv}</em></span>
                </span>
                <span className="dt-row__s">{p.score > 0 ? '+' : ''}<VgScore value={p.score} muted={!!(state?.stopActive || state?.mg?.stop || state?.mg?.tvSfxOff)} /></span>
              </div>
            );
          })}
        </div>
        <LeadBadge />
      </div>
      <div className="dt-lower">
        <div className="dt-lower__t">ΠΡΑΞΗ {act.index + 1}: {prison ? 'ΦΥΛΑΚΗ ΥΨΙΣΤΗΣ ΑΣΦΑΛΕΙΑΣ' : info.name}</div>
        <div className="dt-lower__s"><span className="dt-live">LIVE</span> · {dayClock} · 18+ REALITY GAME SHOW · ⏱ {clock(elapsed)}{act.day ? ` · Ημέρα ${act.day}` : ''}{night ? ' · 🌙 ΝΥΧΤΑ' : ''}</div>
      </div>
      <div className="dt-bar">
        <span>ΕΠΟΜΕΝΗ ΠΡΑΞΗ: <b>{nextAct ? continentOf(nextAct.continent).name : 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ'}</b></span>
        <span>ΛΕΙΑ: <b>{lootAll}</b></span>
        <span>TOKEN: <b>{tokensAll}</b></span>
        {tick && <span className="dt-bar__tick" key={tick}>{tick}</span>}
      </div>
      {/* τα επιπλέον παιχνίδια/εφέ πάνω από τη διάταξη */}
      {cg && <BoardGamesTV cg={cg} players={state.players || []} />}
      {cg && <MarathonPlusTV cg={cg} players={state.players || []} />}
      {cg && <Release4TV state={state} />}
      {cg && <Release4Video state={state} />}{/* 4.0.0 · 🎬 Βίντεο 4.0 */}
      {(cg?.pause || cg?.speed) && <NightFlowTV cg={cg} players={state.players || []} />}
      {cg?.levelUp && <LevelUpTV cg={cg} players={state.players || []} />}
      {cg && <CommentatorTV cg={cg} />}
      {cg?.party && <PartyTV cg={cg} players={state.players || []} />}
      {cg?.seriesDone && <SeriesTV cg={cg} players={state.players || []} />}
      {cg?.mini && <MiniTV cg={cg} players={state.players || []} u={u} />}
      {cg?.sudden && <SuddenTV cg={cg} players={state.players || []} />}
      {(cg?.tt || cg?.tbox || cg?.tbank || cg?.tprize) && <TeamTV cg={cg} players={state.players || []} />}
      {cg?.arena && <ArenaTV cg={cg} players={state.players || []} />}
    </StudioCanvas>
      <style>{MOVIE_CSS}</style>
      {take && <EventTakeover key={take.at} kicker={take.kicker} title={take.title} text={take.text} img={take.img} player={take.player} color={take.pid ? colorOf(players, take.pid) : '#E8C26B'} danger={take.danger} u={vu} roulette={take.roulette || null} at={take.at} />}
      {titleCard && <ActTitleCard act={act} opening={act.index === 0} at={cg.actStartedAt} bg={(act.index === 0 && movieOpening()) || firstArt('vid_act_title', 'bg_tv_act_title') || actTvArt(act)} />}
    </>
  );
}

// 36.0.0 · Κοινό πλαίσιο των οθονών του show (Τροχός, Καρέκλα, Deal, παιχνίδια), όπως στις φωτογραφίες:
// πάνω «DEAL OF TEMPATIONS · <οθόνη>» + παίκτρια, δεξιά μικρή κατάταξη, κάτω επόμενη σκηνή · ΛΕΙΑ · TOKEN.
function ShowFrame({ cg, act, rank, players, nameOf }) {
  const wl = cg.wheel && !cg.wheel.done ? cg.wheel : null;
  const dond = cg.game === 'dond' && cg.dond && !['won', 'lost'].includes(cg.dond.status) ? cg.dond : null;
  const tod = cg.game === 'tod' && cg.tod && !cg.tod.result ? cg.tod : null;
  const chair = cg.chair?.active ? cg.chair : null;
  let title = `ΠΡΑΞΗ ${act.index + 1}: ${act.info.name}`; let sub = ''; let note = '';
  if (wl) { title = WHEEL_LABEL[wl.id] || 'ΤΡΟΧΟΣ ΠΟΙΝΩΝ'; sub = `🎯 ΚΛΗΡΩΣΗ ΓΙΑ: ${nameOf(wl.pid)}`; note = 'ΣΤΟΠ & ΠΑΣΟ ΛΥΝΟΥΝ ΑΜΕΣΩΣ'; }
  else if (dond) { title = 'ΠΑΙΧΝΙΔΙ: DEAL OR NO DEAL'; sub = `ΠΑΙΚΤΡΙΑ: ${nameOf(dond.pid)} · ${dond.status === 'pick' ? 'ΕΠΙΛΟΓΗ ΚΟΥΤΙΟΥ' : dond.status === 'offer' ? 'ΠΡΟΣΦΟΡΑ ΤΡΑΠΕΖΙΤΗ' : 'ΑΝΟΙΓΜΑ ΚΟΥΤΙΩΝ'}`; }
  else if (tod || chair) { title = chair ? 'ΚΑΡΕΚΛΑ ΑΝΑΚΡΙΣΗΣ' : 'ΘΑΡΡΟΣ Ή ΑΛΗΘΕΙΑ'; sub = `ΠΑΙΚΤΡΙΑ: ${nameOf((tod || chair).pid)} · ΘΑΡΡΟΣ Ή ΑΛΗΘΕΙΑ 18+`; }
  const next = E.actsOf(cg)[act.index + 1];
  const loot = players.reduce((n, p) => n + (E.statsOf(cg, p.id).loot || 0), 0);
  const tokens = players.reduce((n, p) => n + (E.statsOf(cg, p.id).tokens || 0), 0);
  const turn = (wl || dond || tod || chair)?.pid;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45] text-white">
      <style>{'.st-logo{display:none!important}'}</style>
      <div className="absolute left-1/2 top-[1.6vh] -translate-x-1/2 rounded-[1vw] border-2 px-[2.4vw] py-[0.7vh] text-center" style={{ borderColor: 'rgba(232,194,107,.8)', background: 'linear-gradient(180deg,rgba(40,14,40,.95),rgba(14,8,24,.95))', boxShadow: '0 0 30px rgba(232,194,107,.3)' }}>
        <div className="whitespace-nowrap font-black uppercase text-[#F3CF6B]" style={{ fontSize: '1.9vw' }}>DEAL OF TEMPATIONS · {title}</div>
        {sub && <div className="whitespace-nowrap font-black uppercase" style={{ fontSize: '1.15vw' }}>{sub}</div>}
      </div>
      {!dond && (
        <div className="absolute right-[1.2vw] top-1/2 w-[15vw] -translate-y-1/2 space-y-[0.4vh] rounded-[0.8vw] border-2 p-[0.6vw]" style={{ borderColor: 'rgba(232,194,107,.6)', background: 'rgba(16,10,30,.88)' }}>
          {rank.slice(0, 6).map((p, i) => (
            <div key={p.id} className="flex items-center justify-between rounded-[0.4vw] px-[0.6vw] py-[0.3vh] font-black uppercase" style={{ fontSize: '1.1vw', color: p.id === turn ? '#F3CF6B' : '#fff', background: p.id === turn ? 'rgba(232,194,107,.18)' : 'transparent' }}>
              <span className="truncate">{i + 1}. {p.name}</span><span className="text-[#F3CF6B]">{p.score}π</span>
            </div>
          ))}
        </div>
      )}
      {!dond && <div className="absolute bottom-[1.4vh] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[0.8vw] border-2 px-[2vw] py-[0.6vh] font-black uppercase" style={{ fontSize: '1.15vw', borderColor: 'rgba(232,194,107,.6)', background: 'rgba(16,10,30,.9)', color: '#F3CF6B' }}>
        {note && <>{note} · </>}ΕΠΟΜΕΝΗ ΣΚΗΝΗ: {next ? continentOf(next.continent).name : 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ'} · ΛΕΙΑ: <span className="text-white">{loot}</span> · TOKEN: <span className="text-white">{tokens}</span>
      </div>}
    </div>
  );
}

// 36.0.0 · «ΑΝΑΤΡΟΠΗ!» κάτω από την κατάταξη όσο ισχύει μια αλλαγή πρώτης θέσης (όπως στη φωτογραφία της TV).
function LeadBadge() {
  const rm = React.useContext(RankMovesContext);
  return liveLead(rm) ? <div className="dt-flip">ΑΝΑΤΡΟΠΗ!</div> : null;
}
const DT_CSS = `
.dt-shade{position:absolute;inset:0;z-index:1;background:radial-gradient(ellipse 60% 55% at 38% 42%,rgba(18,30,78,.55),rgba(8,10,32,.9) 70%),linear-gradient(180deg,rgba(10,12,40,.55),rgba(6,6,20,.92))}
.dt-stage{position:absolute;z-index:2;left:30px;top:30px;width:1380px;height:770px}
.dt-map{position:relative;width:100%;height:100%;border-radius:28px;overflow:hidden}
.dt-map__cap{position:absolute;left:24px;bottom:20px;display:flex;align-items:center;gap:14px;max-width:70%;padding:10px 18px;border-radius:18px;background:rgba(8,8,24,.78);border:1px solid rgba(232,194,107,.4)}
.dt-map__cap b{display:block;color:#E8C26B;font:800 18px/1.2 Arial;letter-spacing:.2em;text-transform:uppercase}
.dt-map__cap span{display:block;color:rgba(255,255,255,.82);font:600 20px/1.3 Arial}
.dt-panel{width:100%;height:100%;overflow:hidden}
.dt-prison{border:14px solid transparent;border-image:repeating-linear-gradient(45deg,#f3cf2b 0 22px,#111 22px 44px) 14}
.dt-prison__line{margin-bottom:12px;padding:8px 16px;border-radius:12px;background:rgba(0,0,0,.7);border:1px solid rgba(243,207,43,.6);color:#f3cf2b;font:800 22px/1.3 Arial;text-align:center;text-transform:uppercase}
.dt-prison__line b{color:#fff}
.dt-side{position:absolute;z-index:3;left:1440px;right:30px;top:30px;bottom:270px;display:flex;flex-direction:column;gap:14px}
.dt-logo{text-align:center;line-height:.92;font-family:"Arial Black",Impact,Arial,sans-serif;background:linear-gradient(180deg,#fff1c4,#e8c26b 45%,#9a6d1c);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 rgba(0,0,0,.6))}
.dt-logo__a{font-size:62px}.dt-logo__a small{font-size:34px}.dt-logo__b{font-size:66px;letter-spacing:-.01em}
.dt-logo__z{margin-top:8px;filter:none;color:#fff;-webkit-text-fill-color:initial}
.dt-rank{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:18px;background:rgba(40,16,48,.82);border:2px solid rgba(232,194,107,.5)}
.dt-rank__h{text-align:center;color:#E8C26B;font:900 30px/1.2 Arial;letter-spacing:.06em}
.dt-row{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:12px;background:linear-gradient(90deg,rgba(120,30,80,.55),rgba(40,20,70,.7));border-left:5px solid var(--pc)}
.dt-row.sm{padding:5px 10px;gap:8px}
.dt-row.is-turn{box-shadow:0 0 0 3px #f3d49b,0 0 26px #f3d49b}
.dt-row__n{flex:none;width:26px;color:#fff;font:900 30px/1 Arial;text-align:center}
.dt-row__m{flex:1;min-width:0;display:flex;flex-direction:column}
.dt-row__m b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#fff;font:900 24px/1.15 Arial;text-transform:uppercase}
.dt-stars{color:#f3cf6b;font-size:20px;letter-spacing:2px}.dt-stars i{font-style:normal;color:rgba(255,255,255,.25)}.dt-stars em{margin-left:8px;font:700 14px Arial;font-style:normal;color:rgba(255,255,255,.6);letter-spacing:0}
.dt-row__s{flex:none;display:flex;align-items:baseline;color:#f3cf6b;font:900 34px/1 Arial}
.dt-row__s .vg-score__n{font-size:34px;color:#f3cf6b}
.dt-flip{flex:none;text-align:center;padding:12px;border-radius:12px;background:linear-gradient(180deg,#fff1c4,#e8c26b 50%,#b98618);color:#3a1a06;font:900 30px/1 Arial;letter-spacing:.04em;box-shadow:0 0 0 3px #3a2507,0 0 40px rgba(232,194,107,.7)}
.dt-lower{position:absolute;z-index:3;left:30px;right:30px;top:830px;height:120px;padding:16px 40px;border-top:3px solid #ff4fa3;background:linear-gradient(90deg,rgba(90,20,60,.92),rgba(40,14,50,.8) 60%,rgba(20,10,40,.4));box-shadow:0 -10px 40px rgba(255,79,163,.25)}
.dt-lower__t{color:#F3CF6B;font:900 54px/1.05 "Arial Black",Arial,sans-serif;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dt-lower__s{margin-top:8px;color:#fff;font:700 28px/1.1 Arial;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dt-live{color:#ff3b5c;font-weight:900}
.dt-bar{position:absolute;z-index:3;left:30px;right:30px;top:975px;height:66px;display:flex;align-items:center;justify-content:center;gap:34px;padding:0 30px;border-top:2px solid rgba(255,79,163,.7);border-bottom:2px solid rgba(255,79,163,.7);background:rgba(30,12,44,.92);color:#F3CF6B;font:800 26px/1 Arial;white-space:nowrap;overflow:hidden}
.dt-bar b{color:#fff}
.dt-bar__tick{min-width:0;overflow:hidden;text-overflow:ellipsis;color:#fff;font-weight:700}
`;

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
      <span className="vg-replay__k">🎬 REPLAY {list.length} ΣΤΙΓΜΩΝ<br />PAPARAZZI</span>
      {list.map((s, i) => (
        <figure key={s.url + i} className="vg-replay__f"><img src={s.url} alt="" /><figcaption>{name(s.trial?.pid) || 'Paparazzi'}</figcaption></figure>
      ))}
    </div>
  );
}

export default function CampaignTV(props) {
  const { state } = props;
  const cg = state.mg?.cg;
  return (
    <>
      <CampaignTVStage {...props} />
      <VillaTV cg={cg} totalActs={cg ? E.actsOf(cg).length : 0} />
      <WorldTV cg={cg} players={state.players || []} stopped={!!(state.mg?.stop || state.stopActive)} />
      <CupTV cup={cg?.champ} stopped={!!(state.mg?.stop || state.stopActive)} />
      <ShowTV cg={cg} players={state.players || []} stopped={!!(state.mg?.stop || state.stopActive)} />
    </>
  );
}
