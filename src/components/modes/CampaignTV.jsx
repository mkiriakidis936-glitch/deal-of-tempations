import React from 'react';
import SmartImg from '@/components/shared/SmartImg';
import GameCard from '@/components/shared/GameCard'; // 27.0.0 · ίδια κάρτα με το Admin
// 13.1.0 · υδρόγειος (με τον 2D χάρτη ως εναλλακτική) και 3D δώρο/στέμμα στο φινάλε
import Globe3D from '@/components/three/Globe3D';
import GiftCrown3D from '@/components/three/GiftCrown3D';
import * as E from '@/lib/campaignEngine';
import * as MD from '@/lib/marathonDays'; // 23.3.0 · 6β
import { MOVIE_MODE_ID, continentOf, trialOf, cardOf, WANTED_LEVELS, MOVIE_TV } from '@/data/modes/campaignContent';
import { MODE_MEDIA } from '@/data/brandArt';
import { useTick } from '@/lib/modeKit';
import { showScreen, warrantLines } from '@/components/modes/MovieShowTV';
import { BoardTrack } from '@/components/modes/MovieBoardTV';
import { isSkipped } from '@/lib/videoSkip';
import { firstArt, actTvArt, contArt, trialArt, cardArt, nailArt, trialVideo, cardVideo, rotateArt } from '@/lib/movieArt';
import { MOVIE_CSS, ActTitleCard, useMovieSounds, CastScreen, EndCredits, montagePhotos } from '@/components/modes/MovieFX';
import { MarqueeSign, Ticker } from '@/components/modes/ShowKit';
import { actRecap } from '@/lib/actRecap';
import { playerBadges } from '@/lib/playerBadges';
import { ContinentBoard, Confetti, EventTakeover, PlayerAvatar, ArtIcon, colorOf } from '@/components/modes/MovieGameUI';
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
import { dayScreen, actTime, countdownText, dayAndTime, nextActIndex } from '@/lib/marathonDays'; // 22.1.0 · Μαραθώνιος 48h/72h
import { DayEndTV, MorningTV, NextActBox } from '@/components/modes/MarathonDaysTV';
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
export default function CampaignTV({ state }) {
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
  if (show) return <><style>{MOVIE_CSS}</style>{show}</>;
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
          continents={[...new Set(E.actsOf(cg).map((a) => continentOf(a.continent).name))]} />
      </StudioCanvas>
    );
  }
  if (status === 'finale' && cg.finaleAt && now - cg.finaleAt > 42000) {
    return <><style>{MOVIE_CSS}</style><EndCredits cg={cg} players={players} rank={rank} acts={E.actsOf(cg)} nameOf={nameOf} photos={montagePhotos(MOVIE_MODE_ID)} /></>;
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
              <div className="rounded-[2rem] bg-gradient-to-b from-[#2A2112] to-[#17140C] text-center ring-1 ring-[#E8C26B]/60" style={{ padding: u(2) }}>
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

  // ---------- 22.1.0 · ΜΑΡΑΘΩΝΙΟΣ: «Τέλος Ημέρας» και «Καλημέρα · Ημέρα N» ----------
  const ds = dayScreen(cg);
  if (ds?.kind === 'dayEnd') return <><style>{MOVIE_CSS}</style><DayEndTV cg={cg} players={players} rank={rank} nameOf={nameOf} now={now} day={ds.day} nextIndex={ds.nextIndex} /></>;
  if (ds?.kind === 'morning') return <><style>{MOVIE_CSS}</style><MorningTV cg={cg} players={players} rank={rank} nameOf={nameOf} now={now} day={ds.day} nextIndex={ds.nextIndex} /></>;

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
          <Globe3D ring={!!cg.bach} active={act.continent} conquered={cg.conquered} names={names} focus zoom={act.continent} route={prev?.from && prev.from !== act.continent ? [prev.from, act.continent] : null} className="aspect-[2/1] w-full rounded-3xl" />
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
  return (
    <>
    <StudioCanvas>
      {/* 22.4.0 · φόντο της ενεργής πράξης: πράξη & ήπειρος εναλλάξ (τη νύχτα και το φόντο νύχτας) */}
      <StudioSet photo={rotateArt([E.isNight(cg) && firstArt('bg_tv_night_mode'), actTvArt(act), contArt('hero', act.continent)], 10000, now)} />
      {/* 18.0.0 · αριστερά: ΚΑΤΑΤΑΞΗ σαν πίνακας τηλεπαιχνιδιού (με τα πρόσωπα) · δεξιά: ΣΤΟ ΣΤΟΥΝΤΙΟ (καταζητούμενη, εντάλματα) */}
      <div className="st-board l" style={{ top: 40 }}>
        <h3>ΚΑΤΑΤΑΞΗ</h3>
        {rank.slice(0, 10).map((p, i) => (
          <div key={p.id} className={`st-bar ${cg.trial && !cg.trial.done && cg.trial.pid === p.id ? 'trap' : ''}`} style={{ justifyContent: 'space-between', gap: 8, height: rank.length > 7 ? 44 : 54 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Face photo={selfieById(p.id)} name={p.name} size={rank.length > 7 ? 30 : 38} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 17 }}>{i === 0 && p.score > 0 ? '👑 ' : `${i + 1}. `}{p.name}</span>
              <MoveArrow pid={p.id} />
              {/* 22.4.0 · εικονίδια στη βαθμολογία: Ένταλμα (ενεργό) και Δώρο (κέρδισε τη Χρυσή Βαλίτσα με δώρο) */}
              {E.statsOf(cg, p.id).flags?.warrant && <ArtIcon id="icon_warrant" fallback="🚨" size={22} />}
              {cg.gold?.prize === 'gift' && cg.gold?.result?.pid === p.id && <ArtIcon id="icon_gift" fallback="🎁" size={22} />}
            </span>
            <b style={{ fontSize: 22 }}>{p.score}</b>
          </div>
        ))}
      </div>
      <div className="st-board r" style={{ top: 40 }}>
        <h3>ΣΤΟ ΣΤΟΥΝΤΙΟ</h3>
        <div className="st-bar" style={{ height: 'auto', padding: '10px', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}><span style={{ fontSize: 12, letterSpacing: 2 }}>⏱ ΧΡΟΝΟΣ ΠΡΑΞΗΣ</span><b style={{ fontSize: 30 }}>{clock(elapsed)}</b></div>
        {wanted && <div className="st-bar trap" style={{ height: 'auto', padding: '10px', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}><span style={{ fontSize: 12, letterSpacing: 2 }}>🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ</span><span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 22 }}><Face photo={selfieById(wanted)} name={nameOf(wanted)} size={40} />{nameOf(wanted)}</span></div>}
        {warrants.slice(0, 4).map((w, i) => <div key={i} className="st-bar trap" style={{ height: 'auto', minHeight: 48, padding: '8px 10px', fontSize: 14 }}>🚨 {w}</div>)}
        {night && <div className="st-bar" style={{ background: 'linear-gradient(180deg,#6b5cff,#2a1f8a)', color: '#fff' }}>🌙 ΝΥΧΤΑ</div>}
      </div>
      <div className="mvg mvg-tv absolute flex flex-col text-white" style={{ position: 'absolute', left: 330, right: 330, top: 0, bottom: 44 }}>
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
                  <div className="relative min-h-0 overflow-hidden rounded-3xl" style={{ boxShadow: '0 0 0 2px rgba(232,194,107,.55), 0 30px 80px rgba(0,0,0,.55)' }}>
                    {photo
                      ? <SmartImg src={photo} hint={`mech_${cg.trial.id}`} whole className="h-full w-full" />
                      : <div className="flex h-full w-full flex-col items-center justify-center bg-black/30" style={{ gap: u(1) }}><span style={{ fontSize: u(9) }} aria-hidden="true">{trial.icon}</span><span className="gx-gold font-black uppercase" style={{ fontSize: u(1.6) }}>{trial.title}</span></div>}
                    <div className="absolute left-0 top-0 rounded-br-2xl bg-black/70 font-black uppercase tracking-[0.25em] text-[#FF6B85]" style={{ fontSize: u(1), padding: `${u(0.5)} ${u(1)}` }}>{trial.icon} {trial.title}</div>
                  </div>
                  <div className="flex min-h-0 flex-col justify-center" style={{ gap: u(0.9) }}>
                    <div className="flex items-center" style={{ gap: u(1) }}>
                      <PlayerAvatar name={nameOf(cg.trial.pid)} color={colorOf(players, cg.trial.pid)} size={u(4.6)} />
                      <div className="font-black leading-none" style={{ fontSize: u(3.4) }}>{nameOf(cg.trial.pid)}</div>
                    </div>
                    {nailOf(cg.trial.pid) && <div className="text-white/60" style={{ fontSize: u(1.2) }}>💅 {nailOf(cg.trial.pid)}</div>}
                    <div className="text-white/85" style={{ fontSize: u(1.45), lineHeight: 1.35 }}>{trial.text}</div>
                    {(cg.trial.executors || []).length > 0 && <div className="text-white/60" style={{ fontSize: u(1.15) }}>Εκτελούν: {cg.trial.executors.map(nameOf).join(', ')}</div>}
                    <BetsMeter bets={state.bets} trial={cg.trial} players={players} u={u} />
                    <div className="flex items-center" style={{ gap: u(1.4), marginTop: u(0.4) }}>
                      {cg.trial.until && <div className="gx-gold font-black tabular-nums" style={{ fontSize: u(photo ? 7 : 5.2) }}>⏱ {left}</div>}
                    </div>
                  </div>
                </div>
              );
            })()}
            {!trial && card && (
              // 27.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard), σε όλο το ύψος της σκηνής.
              <div className="flex h-full items-center justify-center">
                <GameCard variant="stage" accent="#E8C26B"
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
            {!drawn && !trial && !card && !votes && !cg.board?.on && (
              <div className="flex items-center" style={{ gap: u(1.2) }}>
                <ArtIcon src={contArt('icon', act.continent)} fallback="🗺️" size={u(4)} />
                <div>
                  <div className="font-semibold uppercase tracking-[0.25em] text-[#E8C26B]" style={{ fontSize: u(0.95) }}>{info.motif}</div>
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
      {take && <EventTakeover key={take.at} kicker={take.kicker} title={take.title} text={take.text} img={take.img} player={take.player} color={take.pid ? colorOf(players, take.pid) : '#E8C26B'} danger={take.danger} u={vu} roulette={take.roulette || null} at={take.at} />}
      {titleCard && <ActTitleCard act={act} opening={act.index === 0} at={cg.actStartedAt} bg={(act.index === 0 && movieOpening()) || firstArt('vid_act_title', 'bg_tv_act_title') || actTvArt(act)} />}
    </>
  );
}

// 20.0.0 · Επιπλέον βραβεία στην αφίσα: «Το look της βραδιάς» και «Η αγαπημένη του κοινού» (ψήφοι του LIVE).
function finaleExtras(state) {
  const out = [];
  const lv = state.lookVote;
  if (lv && !lv.open && lv.winner) out.push({ id: 'look', icon: '👗', title: 'Το look της βραδιάς', text: `${lv.counts?.[lv.winner] || 0} ψήφοι`, pid: lv.winner });
  const fans = Object.entries(state.fans || {}).sort((a, b) => b[1] - a[1]);
  if (fans.length && fans[0][1] > 0) out.push({ id: 'fans', icon: '❤️', title: 'Η αγαπημένη του κοινού', text: `${fans[0][1]} ψήφοι από το LIVE`, pid: fans[0][0] });
  return out;
}
