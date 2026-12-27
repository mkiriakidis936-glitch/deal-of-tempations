import { phonePhoto } from '@/lib/photoShow';
import { LastRisk } from './LastRisk';
import { BoxPhone } from './FinalBoxes';
import { NewGamesPhone } from '@/components/modes/NewGamesUI'; // 6.3.0
import React from 'react';
import { MiniPhone, SuddenPhone, PartyPhone } from '@/components/modes/MiniGames'; // 31.0.0 · 31.2.0 · 32.4.0
import { TeamPhone } from '@/components/modes/TeamGames'; // 31.3.0
import { CharacterCard } from '@/components/modes/ArcadeExtras'; // 31.4.0
import { NightFlowPhone } from '@/components/modes/NightFlowUI'; // 32.1.0
import { MarathonPlusPhone } from '@/components/modes/MarathonPlusUI'; // 32.2.0
import { Release4Phone } from '@/components/modes/Release4UI'; // 4.0.0
import { BoardGamesPhone } from '@/components/modes/BoardGamesUI'; // 32.3.0
import { ArenaPhone } from '@/components/modes/SlotArenaUI'; // 32.8.0
import { LockPhone } from '@/components/modes/LockdownUI'; // 33.2.0 · 🔒 Lockdown & Heels
import GameCard from '@/components/shared/GameCard'; // 27.0.0 · ίδια κάρτα με το Admin
import { movieArt } from '@/lib/movieArt'; // 21.0.0
import KickoffPhone from '@/components/play/KickoffPhone'; // 21.0.0 · ΤΟ ΞΕΚΙΝΗΜΑ
import ContGamePhone from '@/components/play/ContGamePhone'; // 21.0.0 · παιχνίδια ηπείρων
import V21CardPhone from '@/components/play/V21CardPhone'; // 21.0.0 · κάρτες v21
import DigitalPhone from '@/components/play/DigitalPhone'; // 21.0.0 · ψηφιακά
import StudioPhone from '@/components/play/StudioPhone'; // 19.0.0
import MarathonPhone from '@/components/modes/MarathonPhone'; // 22.1.0 · Μαραθώνιος 48h/72h
import { withDuelWinner } from '@/lib/showExtras';
import { makePosterBlob, sharePoster } from '@/lib/posterImage';
import { selfieById } from '@/lib/selfies';
import * as E from '@/lib/campaignEngine';
import { CourtPhone } from '@/components/modes/KarmaCourt'; // 34.1.2 · ⚖️ Δικαστήριο
import { DealExtrasPhone, CertificateButton, PlayerDiary } from '@/components/modes/DealExtras'; // 34.2.0
import { MissionCard, BattlePhone, BossPhone, PaparazziButton } from '@/components/modes/PartyExtrasPhone'; // 27.0.0
import { useRankMoves, liveMoves } from '@/lib/rankMoves'; // 27.0.0
import { NAIL_COLORS, TOKEN_USES, STATE_LABELS, VALUE_LABELS, STATUS_LABEL, trialOf, cardOf } from '@/data/modes/campaignContent';
import { useTick } from '@/lib/modeKit';
import MovieShowMobile from '@/components/modes/MovieShowMobile';
import BadgesMobile from '@/components/modes/BadgesMobile';
import { playerBadges } from '@/lib/playerBadges';
import { firstArt, actPhoneArt, contArt, trialArt, cardArt, nailArt, phoneArt, rotateArt, deckPhoto } from '@/lib/movieArt';
import { PlayerAvatar, ArtIcon, WantedStars, ContinentStrip, FlipCard, useDelta, DeltaBurst, colorOf } from '@/components/modes/MovieGameUI';
import { MovieZoneCard, MOVIE_ZONES_CSS } from '@/components/modes/MovieZones'; // 15.0.0
import { xGameOf } from '@/data/modes/xGames'; // 24.2.0
import MysteryBoxPhone, { BoxMissionCard } from '@/components/play/MysteryBoxPhone'; // 34.0.0 · εικόνα 3 του PDF
import { loungeCard } from '@/lib/lounge'; // 34.0.0 · Διάλειμμα / Lounge
import ScanPhone, { savedScan } from '@/components/play/ScanPhone'; // 5.0 · 👣 Scanner
import { scanOf, validScan } from '@/lib/scan';

const Card = ({ title, children, tone, id, art = '' }) => ( // 23.2.0 · art = θέση φωτογραφίας
  <section id={id} className="mvg-glass mvg-3d p-4" style={tone ? { background: `linear-gradient(160deg, ${tone}ee, #0b0b10cc)` } : undefined}>
    {title && <div className="mb-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-white/55">{title}</div>}
    {art && phoneArt(art) && <img src={phoneArt(art)} alt="" className="mb-2 max-h-40 w-full rounded-2xl object-cover" />}
    {children}
  </section>
);
const VOTE_OPTIONS = { truth: ['Ισχύει', 'Μπλόφα'], believe: ['Την πιστεύω', 'Την κρίνω'], verdict: ['Αθώα', 'Ένοχη', 'Ασυλία'], choice: ['Σίγουρα +3', 'Ρίσκο 50/50'] };

// DEAL OF TEMPATIONS · κινητό (/play): προσωπική κάρτα ηπείρου, σκορ, κατάσταση, νύχια, tokens, ψήφοι.
// 29.4.0 · part: 'stage' = ό,τι κάνεις τώρα (σκηνή του χειριστηρίου) · 'me' = «☰ Εγώ» (κατάσταση, σακίδιο, αποστολή, βραβεία…) · 'all' = όπως πριν
import { GoldenPhone, TwistPhone, IntroPhone } from '@/components/modes/Show11UI'; // 11.0.0 · 11.1.0
const BachPhone = React.lazy(() => import('@/components/bachelorette/BachPhone')); // 24.0.0 · 25.0.0: φορτώνει μόνο σε Bachelorette
export default function CampaignMobile({ state, me, sendAction, sessionCode = '', v21Top = false, part = 'all' }) {
  const S = part !== 'me';
  const M = part !== 'stage';
  // 5.0 · εικόνα 3: διακόπτης απορρήτου (κρύβει μυστικό στόχο) — μένει σε αυτό το κινητό
  const [shield, setShield] = React.useState(() => { try { return localStorage.getItem('dot_shield') !== '0'; } catch { return true; } });
  const [tab, setTab] = React.useState('play');
  // 6.0.0 · σαν app: δόνηση όταν έρχεται κάρτα/δοκιμασία για μένα
  const myTrialAt = state?.mg?.cg?.trial?.pid === me?.id ? state.mg.cg.trial.at : null;
  React.useEffect(() => { if (myTrialAt) { try { navigator.vibrate?.([120, 60, 120]); } catch { /* */ } } }, [myTrialAt]);
  // 5.0 · 👣 Scanner πριν τη βραδιά (/scan): στέλνεται μία φορά μόλις υπάρξει βραδιά
  const scanSent = React.useRef(false);
  React.useEffect(() => {
    const c = state?.mg?.cg; const v = savedScan();
    if (scanSent.current || !c || !me?.id || !v || !validScan(v) || scanOf(c, me.id)) return;
    scanSent.current = true; sendAction('cg_scan', v);
  }, [state?.mg?.cg, me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useTick(true, 1000);
  const mg = state.mg || {};
  const cg = mg.cg;
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const myPoints = cg ? E.statsOf(cg, me.id).points : null;
  const pointsDelta = useDelta(myPoints);
  // 23.3.0 · Upgrade 2.0 / 5β: «🔔 Νέο για σένα» (+ δόνηση) όταν έρχεται κάτι για ΜΕΝΑ: αποστολή, κάρτα με ρόλο, δοκιμασία, ψηφοφορία.
  const myNews = [
    mg.missions?.[me.id]?.status === 'active' && { at: mg.missions[me.id].sentAt || 0, text: '📲 Νέα μυστική αποστολή' },
    cg?.vcard && !cg.vcard.outcome && Object.values(cg.vcard.roles || {}).includes(me.id) && { at: cg.vcard.at || 0, text: '🃏 Κάρτα με ρόλο για σένα' },
    cg?.trial && !cg.trial.done && cg.trial.pid === me.id && { at: cg.trial.at || 0, text: '⛓️ Δοκιμασία για σένα' },
    cg?.votes?.open && cg.votes.ballots?.[me.id] == null && { at: cg.votes.at || 0, text: '🗳️ Ψηφοφορία: ψήφισε' },
    cg?.xgame && !cg.xgame.doneAt && (cg.xgame.pid === me.id || (cg.xgame.pids || []).includes(me.id)) && { at: cg.xgame.at || 0, text: '🎲 Παιχνίδι για σένα · κοίτα την TV' }, // 24.2.0
  ].filter(Boolean);
  const newsTop = myNews.reduce((a, b) => (b.at > (a?.at || 0) ? b : a), null);
  const seenNews = React.useRef(null);
  const [news, setNews] = React.useState(null);
  const [flash, setFlash] = React.useState(false);
  React.useEffect(() => {
    const at = newsTop?.at || 0;
    if (seenNews.current === null) { seenNews.current = at; return; } // πρώτο άνοιγμα: όχι ειδοποίηση για τα παλιά
    if (at > seenNews.current) {
      seenNews.current = at;
      setNews({ text: newsTop.text, until: Date.now() + 6000 });
      let buzzed = false;
      try { buzzed = !!navigator.vibrate?.([120, 60, 120]); } catch { /* χωρίς δόνηση */ }
      if (!buzzed) { setFlash(true); setTimeout(() => setFlash(false), 1400); } // iPhone: χωρίς δόνηση → αναλαμπή οθόνης
    }
  }, [newsTop?.at]);  
  // 22.4.0 · ανανέωση κάθε 10″ για τις φωτογραφίες που εναλλάσσονται
  const [, setTick] = React.useState(0);
  React.useEffect(() => { const i = setInterval(() => setTick((x) => x + 1), 10000); return () => clearInterval(i); }, []);
  // 27.0.0 · ζωντανή κατάταξη: «Ανέβηκες / Έπεσες θέσεις» στο κινητό
  const rmState = useRankMoves(cg ? E.ranking(cg, state.players || []) : [], !!cg && cg.status === 'active');
  if (!cg) return <Card><div className="text-white/70">Το παιχνίδι ετοιμάζεται… Ο χάρτης των ηπείρων ανοίγει σε λίγο.</div></Card>;
  const act = E.currentAct(cg);
  const s = E.statsOf(cg, me.id);
  const status = cg.status || 'transition';
  const rank = withDuelWinner(E.ranking(cg, players, { final: status === 'finale' }), cg);
  const myPos = rank.findIndex((p) => p.id === me.id) + 1;
  const trial = cg.trial && !cg.trial.done ? trialOf(cg.trial.id) : null;
  const myTrial = trial && cg.trial.pid === me.id;
  const left = E.trialSecondsLeft(cg);
  const card = cg.card ? cardOf(cg.card.id) : null;
  const votes = cg.votes;
  const myBallot = votes?.kind === 'final' ? (cg.finalVotes?.[me.id] || votes?.ballots?.[me.id]) : votes?.kind === 'risk' ? null : votes?.ballots?.[me.id];

  const drawnMe = cg.drawn?.pid === me.id && Date.now() - cg.drawn.at < 20000;
  const changed = cg.previously && Date.now() - cg.previously.at < 60000;

  const toggleShield = () => setShield((v) => { try { localStorage.setItem('dot_shield', v ? '0' : '1'); } catch { /* */ } return !v; });
  const scanOn = state.scanCfg?.on !== false;
  const TABS = [['play', '▶', 'Παίζω'], ...(scanOn ? [['scan', '👣', 'Scanner']] : []), ['pack', '🎒', 'Σακίδιο'], ['rank', '🏆', 'Κατάταξη']];
  const openTab = (id) => { setTab(id); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* */ } };
  const navBar = (
    <>
      <div style={{ height: 64 }} aria-hidden="true" />
      <nav className="ch-nav" aria-label="Μενού κινητού">
        {TABS.map(([id, icon, l]) => <button key={id} type="button" className={tab === id ? 'is-on' : ''} onClick={() => openTab(id)}>{icon}<small>{l}</small></button>)}
      </nav>
    </>
  );
  const topBar = (
        <div className="ch-top" id="dot-top">
          <span className="ch-top__av">{selfieById(me.id) ? <img src={selfieById(me.id)} alt="" /> : String(me.name || '?')[0]}</span>
          <div className="ch-top__n"><small>{me.name}</small><b>{rank.find((r) => r.id === me.id)?.score ?? s.points} · {status === 'finale' ? 'ΤΕΛΙΚΟ' : 'ΣΚΟΡ'}</b></div>
          <div className="ch-top__t"><small>Tokens</small><b>🪙 {s.tokens}</b></div>
          <button type="button" className={`ch-sw${shield ? ' is-on' : ''}`} onClick={toggleShield} aria-pressed={shield}><span>Απόρρητο</span><i /></button>
        </div>
  );
  const packEl = status !== 'finale' ? (
        <Card title="🎒 Το σακίδιό μου · tokens" art="s232_m_backpack">
          <div className="mb-3 text-sm">Διαθέσιμα για χρήση <b>{E.availableTokens(cg, me.id)} από {s.tokens}</b> · {cg.actRule?.id === 'notokens' && cg.actRule.act === cg.act ? 'Χωρίς Tokens σε αυτή την πράξη' : '1 μένει σε απόθεμα. Κάθε επιπλέον Token πάνω από τα 5 δίνει 2 βασικούς πόντους.'}</div>
          <div className="gx-pack">{TOKEN_USES.map((t) => (
            <button key={t.id} type="button" disabled={!E.canPayTokens(cg, me.id, t.cost) || E.tokenUsedThisRound(cg, me.id)} onClick={() => sendAction('cg_token', { use: t.id })} className="gx-pack-item gx-press" style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.10)' }}>
              <span className="text-3xl" aria-hidden="true">{t.icon}</span>
              <span className="min-w-0"><span className="block text-sm font-bold">{t.label}</span><span className="block text-[11px] leading-snug text-white/60">{t.text}</span></span>
              <span className="gx-cost" aria-label={`Κόστος ${t.cost}`}>{t.cost}</span>
            </button>
          ))}</div>
          {E.tokenUsedThisRound(cg, me.id) && <div className="mt-2 text-xs text-white/60">Χρησιμοποίησες ήδη Token σε αυτόν τον γύρο (μέγιστο 1).</div>}
          {s.flags?.cancel && E.tokenUsedThisRound(cg, me.id) && <div className="mt-2 text-xs text-[#7BE495]">🛡️ Η επόμενη ποινή σου (σφηνάκι/δέσιμο) ακυρώνεται.</div>}
        </Card>
  ) : <Card title="🎒 Το σακίδιό μου" art="s232_m_backpack">Στο φινάλε τα tokens δεν χρησιμοποιούνται πια.</Card>;
  // 5.0 · εικόνα 3: η κάτω μπάρα ανοίγει ξεχωριστές σελίδες (Παίζω / Scanner / Σακίδιο / Κατάταξη)
  if (M && part !== 'stage' && tab !== 'play') {
    return (
      <div className="mvg space-y-3 text-white">
        {topBar}
        {tab === 'scan' && <ScanPhone cg={cg} me={me} sendAction={sendAction} cfg={state.scanCfg || {}} />}
        {tab === 'pack' && packEl}
        {tab === 'pack' && <NewGamesPhone cg={{ ...cg, ng: null }} me={me} players={players} sendAction={sendAction} />}{/* 6.3.0 · «Δέχομαι κάρτες με ρούχα» */}
        {tab === 'rank' && (
          <Card title="🏆 Κατάταξη" art="s232_m_rank">
            <ol className="space-y-1">{rank.map((p, i) => <li key={p.id} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${p.id === me.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black font-black' : 'bg-white/5'}`}><b className="w-6">{i + 1}.</b><span className="flex-1">{p.name}</span></li>)}</ol>
          </Card>
        )}
        {navBar}
      </div>
    );
  }
  const Wrap = part === 'stage' ? React.Fragment : 'div';
  const wrapProps = part === 'stage' ? {} : { className: 'mvg space-y-3 text-white' };
  return (
    <Wrap {...wrapProps}>
      {S && flash && <div aria-hidden className="pointer-events-none fixed inset-0 z-50 animate-pulse bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_45%,transparent)]" />}
      {S && news && Date.now() < news.until && <div role="status" className="sticky top-2 z-30 rounded-2xl bg-[color:var(--pg-e8c26b,#E8C26B)] px-3 py-2 text-center text-sm font-black text-black shadow-lg">🔔 Νέο για σένα · {news.text}</div>} {/* 23.3.0 · 5β */}
      {(() => {
        // 22.4.0 · όλες οι φωτογραφίες της οθόνης εναλλάξ (νύχτα, πράξη, ήπειρος / αναμονή, ήπειρος)
        const bg = status === 'active' ? rotateArt([E.isNight(cg) && firstArt('bg_phone_night'), actPhoneArt(act), contArt('phone', act.continent)], 10000)
          : rotateArt([firstArt('bg_phone_waiting'), contArt('phone', act.continent)], 10000);
        return S && bg ? <div aria-hidden="true" className="mvg-bgimg pc-meta" style={{ backgroundImage: `linear-gradient(180deg, rgba(15,13,19,.55), rgba(20, 12, 9,.94) 55%), url("${bg}")` }} /> : null;
      })()}
      {M && topBar}
      {S && <LastRisk cg={cg} players={players} me={me} sendAction={sendAction} />}
      {S && status === 'finale' && <BoxPhone key={cg.boxTurn?.at || 'idle'} cg={cg} me={me} sendAction={sendAction} />}
      {M && cg.ng?.id && <NewGamesPhone cg={cg} me={me} players={players} sendAction={sendAction} />}{/* 6.3.0 · 🍾🎭🔗 */}
      {S && cg.bach && <React.Suspense fallback={null}><BachPhone state={state} me={me} sessionCode={sessionCode} /></React.Suspense>}
      {/* 19.0.0 · Στούντιο: ΣΤΟΠ ταμπλό, Χρυσή Βαλίτσα, ψήφος για τον Banker, Τελικός, Παρουσιάστρια */}
      {S && !v21Top && !(mg.stop || state.stopActive) && <KickoffPhone state={state} me={me} sessionCode={sessionCode} />}
      {S && !v21Top && !(mg.stop || state.stopActive) && <ContGamePhone state={state} me={me} sessionCode={sessionCode} />}
      {S && !v21Top && !(mg.stop || state.stopActive) && <V21CardPhone state={state} me={me} sessionCode={sessionCode} />}
      {S && !v21Top && !(mg.stop || state.stopActive) && <DigitalPhone state={state} me={me} sessionCode={sessionCode} />}
      {S && !(mg.stop || state.stopActive) && <StudioPhone state={state} me={me} sessionCode={sessionCode} />}
      {S && <MovieShowMobile cg={cg} me={me} players={players} nameOf={nameOf} sendAction={sendAction} stopped={!!mg.stop || !!state.stopActive} polls={state.polls} prefs={state.showPrefs} />}
      {/* 34.0.0 · Lounge: η ίδια κάρτα συζήτησης με την TV, όσο κρατά το Διάλειμμα */}
      {S && status === 'standby' && (() => { const lc = loungeCard(cg); return <Card title={`🥂 Lounge · ${lc.kind}`} tone="#1C1424">{phoneArt(`lounge_${lc.card}`) && <img src={phoneArt(`lounge_${lc.card}`)} alt="" className="mb-2 w-full rounded-xl object-cover" style={{ aspectRatio: '16 / 9' }} />}<div className="text-lg font-bold">{lc.icon} {lc.text}</div></Card>; })()}
      {/* 22.1.0 · Διάλειμμα & Μαραθώνιος ψηλά στο κινητό: ώρα επόμενης πράξης, Τέλος Ημέρας / Καλημέρα, πρόγραμμα */}
      {S && status === 'standby' && <Card tone="#14141C"><div className="text-lg font-bold">⏸ Η επόμενη πράξη δεν έχει ξεκινήσει ακόμη</div><div className="text-sm text-white/60">Κράτα το κινητό φορτισμένο — η ειδοποίηση έρχεται εδώ.</div></Card>}
      {M && <MarathonPhone cg={cg} players={players} me={me} rank={rank} />}
      {/* 15.0.0 · σε ποια υποκατηγορία είναι τώρα η Ταινία και τι κάνει η παίκτρια */}
      {M && <style>{MOVIE_ZONES_CSS}</style>}
      {M && <MovieZoneCard cg={cg} />}

      {M && <header id="dot-rank" className="gx-glass overflow-hidden p-0">
        {/* 11.0.0 · Κάρτα διαγωνιζόμενης: πινακίδα ονόματος, σκορ LED, θέση */}
        <div className="show-podium-plate flex w-full items-center gap-3 px-3.5 py-2.5 text-left" style={{ '--pc': colorOf(players, me.id), width: '100%', borderRadius: 0 }}>
          <PlayerAvatar name={me.name} color="#fff" size={44} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[21px] leading-tight">{me.name}{cg.vip ? <span className="ml-2 rounded-full bg-gradient-to-r from-[color:var(--pg-f7e3a8,#F7E3A8)] to-[color:var(--pg-b8892b,#B8892B)] px-2 py-0.5 align-middle text-[11px] font-black text-black">💎 VIP</span> : null}</div>
            <div className="truncate text-[11px] font-bold tracking-[0.14em] text-white/75">{cg.kick && cg.kick.stage !== 'done' ? 'ΤΟ ΞΕΚΙΝΗΜΑ' : STATUS_LABEL[status]} · Πράξη {act.index + 1}/{act.total} · {act.info.name}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] tracking-[0.2em] text-white/75">ΘΕΣΗ</div>
            <div className="show-title text-[34px]">#{myPos || '—'}</div>
            {(() => { const d = liveMoves(rmState)[me.id]; return d ? <div className={`one-move ${d > 0 ? 'up' : 'down'}`}>{d > 0 ? `▲ ${d} ${d === 1 ? 'θέση' : 'θέσεις'}` : `▼ ${-d} ${d === -1 ? 'θέση' : 'θέσεις'}`}</div> : null; })()}
          </div>
        </div>
        <div className="flex items-center justify-center gap-3 px-3.5 pt-3">
          <div className="show-led-window relative flex-1 flex-col py-1.5">
            <span className="show-led text-[44px] leading-none">{s.points}</span>
            <span className="text-[10px] font-bold tracking-[0.3em] text-white/55">ΠΟΝΤΟΙ</span>
            <DeltaBurst delta={pointsDelta} />
          </div>
        </div>
        <div className="px-3.5 pb-3.5">
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="gx-stat" style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(232, 194, 107,.35)' }}>
            <ArtIcon id="icon_loot" fallback="💰" size={28} />
            <div><b>{s.loot}</b><small>λεία</small></div>
          </div>
          <div className="gx-stat" style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(232, 194, 107,.35)' }}>
            <ArtIcon id="icon_token" fallback="🪙" size={26} />
            <div><b>{s.tokens}</b><small>tokens</small></div>
          </div>
          <div className="gx-stat" style={{ background: s.wanted ? 'rgba(255,45,85,.16)' : 'rgba(255,255,255,.06)', border: `1px solid ${s.wanted ? 'rgba(255,45,85,.55)' : 'rgba(232, 194, 107,.35)'}` }}>
            {s.flags?.warrant && <ArtIcon id="icon_warrant" fallback="🚨" size={24} />}
            {cg.gold?.prize === 'gift' && cg.gold?.result?.pid === me.id && <ArtIcon id="icon_gift" fallback="🎁" size={24} />}
            <div className="min-w-0"><WantedStars n={s.wanted} size={12} /><small>wanted {s.wanted}/3</small></div>
          </div>
        </div>
        <div className="mt-3"><ContinentStrip cg={cg} active={status === 'active' || status === 'transition' ? act.continent : null} /></div>
        {/* 28.0.0 · έφυγαν «Το προφίλ μου τώρα» και η γραμμή Καταζητούμενης: ήταν ίδια με τα πλακίδια και με «Η κατάστασή μου» */}
        {/* 10.0.0 · 📜 Ιστορικό συμμετοχών: προηγούμενες βραδιές και νίκες (από το Αρχείο, όταν ξεκίνησε η παρτίδα) */}
        {(() => { const past = (state?.players || []).find((p) => p.id === me?.id)?.past; return past ? (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white/5 px-3 py-2 text-[13px] text-white/85">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">📜 Συμμετοχές</span>
            <span>{past.nights ? `${past.nights + 1}η βραδιά σου · ${past.wins} ${past.wins === 1 ? 'νίκη' : 'νίκες'} πριν` : 'Η πρώτη σου βραδιά ✨'}</span>
          </div>
        ) : null; })()}
        {/* 23.3.0 · Upgrade 2.0 / 5α: προσωπικό ιστορικό της βραδιάς (μόνο τα δικά της) */}
        {(s.hist || []).length > 0 && (
          <details className="mt-2 rounded-2xl bg-white/5 p-2.5 text-[13px] text-white/85">
            <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">Το ιστορικό μου ({s.hist.length})</summary>
            <div className="mt-1 space-y-0.5">
              {s.hist.map((h, i) => {
                const parts = [['p', 'πόντοι'], ['l', 'λεία'], ['k', 'tokens'], ['w', '★'], ['z', 'ζώνες']].filter(([k]) => h[k]).map(([k, lbl]) => `${h[k] > 0 ? '+' : ''}${h[k]} ${lbl}`);
                const good = (h.p || 0) + (h.l || 0) + (h.k || 0) + (h.z || 0) - (h.w || 0) >= 0;
                return <div key={i} className="flex justify-between gap-2"><span className="opacity-60 tabular-nums">Πράξη {(h.act || 0) + 1} · {new Date(h.t).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })}</span><b className={good ? 'text-emerald-300' : 'text-[#FF8A9C]'}>{parts.join(' · ')}</b></div>;
              })}
            </div>
          </details>
        )}
        </div>
      </header>}
      {/* 27.0.0 · Μάχη Κινητών / Τελικός Εχθρός (πάνω απ' όλα όσο παίζονται) · η μυστική μου αποστολή */}
      {S && cg.golden && <GoldenPhone cg={cg} me={me} sendAction={sendAction} />}{/* 11.0.0 · ⭐ */}
      {S && cg.twist && <TwistPhone cg={cg} players={state?.players || []} />}{/* 11.1.0 · 🎲 */}
      {S && (() => { let a = null; try { a = E.currentAct(cg); } catch { /* */ } return a ? <IntroPhone cg={cg} autoDir={state?.autoDir || {}} info={{ continent: a.continent, no: a.index + 1, total: a.total, name: a.info?.name }} /> : null; })()}
      {S && cg.mini && <MiniPhone cg={cg} me={me} sendAction={sendAction} />}
      {S && cg.party && <PartyPhone cg={cg} me={me} sendAction={sendAction} />}
      {S && cg.sudden && <SuddenPhone cg={cg} me={me} sendAction={sendAction} />}
      {S && (cg.pause || cg.speed) && <NightFlowPhone cg={cg} me={me} sendAction={sendAction} />}
      {S && cg.arena && <ArenaPhone cg={cg} me={me} />}
      {S && cg.lock?.on && <LockPhone cg={cg} me={me} sessionCode={sessionCode} />}
      {S && <BoardGamesPhone cg={cg} me={me} sendAction={sendAction} />}
      {S && <MarathonPlusPhone cg={cg} me={me} players={players} sendAction={sendAction} />}
      {S && <Release4Phone cg={cg} me={me} players={players} sendAction={sendAction} />}
      {S && <CharacterCard cg={cg} me={me} players={players} sendAction={sendAction} />}
      {S && (cg.tt || cg.tbox || cg.tbank || cg.tprize) && <TeamPhone cg={cg} me={me} sendAction={sendAction} players={players} />}
      {S && cg.battle && (!cg.battle.doneAt || Date.now() - cg.battle.doneAt < 15000) && <BattlePhone cg={cg} me={me} sendAction={sendAction} />}
      {S && cg.boss && (!cg.boss.doneAt || Date.now() - cg.boss.doneAt < 15000) && <BossPhone cg={cg} sendAction={sendAction} />}
      {M && <MissionCard cg={cg} me={me} players={players} shield={shield} />}
      {S && <PaparazziButton cg={cg} me={me} sessionCode={sessionCode} />}

      {/* 22.4.0 · Ένταλμα / Επίπεδο Καταδίωξης / Καταζητούμενη για ΜΕΝΑ: η αφίσα και στο κινητό */}
      {S && cg.announce && cg.announce.pid === me.id && Date.now() - cg.announce.at < 12000 && cg.announce.kind !== 'arrestwheel' && (
        <Card title={cg.announce.kind === 'warrant' ? '🚨 ΕΝΤΑΛΜΑ' : cg.announce.kind === 'wanted' ? '⭐ ΕΠΙΠΕΔΟ ΚΑΤΑΔΙΩΞΗΣ' : '🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ'} tone="#2A1220">
          {firstArt('wanted_poster_bg') && <img src={firstArt('wanted_poster_bg')} alt="" className="max-h-48 w-full rounded-2xl object-cover" />}
        </Card>
      )}
      {S && cg.pajamasAt && Date.now() - cg.pajamasAt < 20000 && (
        <Card title="👘 Πέρασμα στις πιτζάμες" tone="#241A14">{phoneArt('mech_pajamas') && <img src={phoneArt('mech_pajamas')} alt="" className="max-h-48 w-full rounded-2xl object-cover" />}</Card>
      )}
      {S && cg.lastTrial?.id === 'nightsock' && cg.lastTrial.outcome === 'win' && Date.now() - cg.lastTrial.at < 20000 && (
        <Card title="🧦 Τρόπαιο κάλτσας" tone="#241A14">{phoneArt('mech_trophy') && <img src={phoneArt('mech_trophy')} alt="" className="max-h-48 w-full rounded-2xl object-cover" />}</Card>
      )}
      {S && changed && status !== 'finale' && (
        <div className="gx-glass gx-pop flex items-center gap-3 p-3.5" style={{ border: '1px solid rgba(255,69,58,.45)', background: 'rgba(58,10,18,.75)' }}>
          <ArtIcon src={contArt('icon', act.continent)} fallback="🗺️" size={40} />
          <div><div className="font-bold">Νέα ήπειρος: {act.info.name}</div><div className="text-sm text-white/75">Πράξη {act.index + 1}: {act.title}</div></div>
        </div>
      )}
      {S && drawnMe && (
        <div className="gx-glass gx-pop flex items-center gap-3 p-4" style={{ border: '1.5px solid rgba(232,194,107,.7)', boxShadow: '0 0 40px rgba(232,194,107,.35)' }}>
          <span className="text-4xl" aria-hidden="true">🎲</span>
          <div><div className="show-title text-[30px]">Κληρώθηκες!</div><div className="text-sm text-white/80">Μπαίνεις στη σκηνή · κοίτα την TV.</div></div>
        </div>
      )}

      {/* 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα: τι παίζεται τώρα (τα κρυφά δεν φαίνονται εδώ) */}
      {S && cg?.xgame && !cg.xgame.doneAt && xGameOf(cg.xgame.id) && (
        <div className="gx-glass flex flex-wrap items-center gap-3 p-4" style={{ border: '1.5px solid rgba(232,194,107,.5)' }}>
          {cg.xgame.id === 'vault' && deckPhoto('MARATHON_TRIALS', xGameOf('vault').trials?.[cg.xgame.data?.trial]?.id) && <img src={deckPhoto('MARATHON_TRIALS', xGameOf('vault').trials[cg.xgame.data.trial].id)} alt="" className="w-full rounded-2xl object-cover" style={{ aspectRatio: '16 / 9' }} />}
          <span className="text-4xl" aria-hidden="true">{xGameOf(cg.xgame.id).icon}</span>
          <div><div className="font-bold">{xGameOf(cg.xgame.id).title}</div><div className="text-sm text-white/80">{cg.xgame.pid === me.id || (cg.xgame.pids || []).includes(me.id) ? 'Είσαι μέσα! ' : ''}{cg.xgame.id === 'trial' && cg.votes?.open ? 'Ψήφισε πιο κάτω · ' : ''}Κοίτα την TV.</div></div>
        </div>
      )}

      {S && <MysteryBoxPhone cg={cg} me={me} players={players} sendAction={sendAction} stopped={!!mg.stop || !!state.stopActive} />}
      {S && <BoxMissionCard cg={cg} me={me} />}
      {S && myTrial && (
        <FlipCard
          id={cg.trial.at}
          front={(
            <div className="relative min-h-[300px]" style={{ border: '1.5px solid rgba(232,194,107,.6)', borderRadius: 30, boxShadow: '0 0 40px rgba(232,194,107,.25)', background: '#120a0e' }}>
              {phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id)) && <img src={phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id))} alt="" className="absolute inset-0 h-full w-full rounded-[30px] object-cover" style={{ filter: 'brightness(.45)' }} />}
              <div className="relative flex min-h-[300px] flex-col items-center justify-center gap-2 p-5 text-center">
                <span className="text-6xl" aria-hidden="true">{trial.icon}</span>
                <div className="show-title text-[44px]">ΣΕΙΡΑ ΣΟΥ</div>
                <div className="text-sm text-white/80">{trial.title} · άγγιξε την κάρτα</div>
                {cg.trial.until && <div className="text-3xl font-black tabular-nums text-[color:var(--pg-e8c26b,#E8C26B)]">{left}″</div>}
              </div>
            </div>
          )}
          back={(
            // 28.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard).
            // 5.0 · εικόνα 3: κάρτα πρόκλησης με φωτεινό πλαίσιο, ΠΟΙΝΗ, χρόνος και τρία κουμπιά (ΔΟΚΙΜΑΖΩ / ΠΑΣΟ / TOKEN)
            <div className="ch-wrap">
              <div className="ch-card">
                {phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id)) && <img src={phonePhoto('trial:'+cg.trial.id,cg.trial.at,trialArt(cg.trial.id))} alt="" className="ch-card__img" />}
                <div className="ch-card__k">{trial.icon || '⛓️'} ΔΟΚΙΜΑΣΙΑ ΠΕΙΡΑΣΜΟΥ</div>
                <div className="ch-card__t">{trial.title}</div>
                <div className="ch-card__x"><b>ΔΟΚΙΜΑΣΙΑ:</b> {trial.text}</div>
                <div className="ch-card__p"><b>ΠΑΣΟ:</b> {E.passCost(cg, me.id) ? '−' + E.passCost(cg, me.id) : '0'} Πόντοι{trial.lose?.points ? ` · Αποτυχία: ${trial.lose.points} Πόντοι` : ''}</div>
                <div className="ch-card__s">{trial.secs ? `Χρόνος: ${trial.secs}″` : 'Χωρίς χρόνο'}{cg.trial.until ? ` · Μένουν ${left}″` : ''}</div>
              </div>
              {cg.trial.choice ? (
                <div className="text-center font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{cg.trial.choice === 'try' ? '👉 Δοκιμάζεις! Η διοργανώτρια γράφει το αποτέλεσμα.' : cg.trial.choice === 'token' ? '🛡️ Token: η ποινή σου ακυρώνεται.' : '🙅‍♀️ ΠΑΣΟ'}</div>
              ) : (
                <div className="ch-acts" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="ch-play" disabled={!!mg.stop || !!state.stopActive} onClick={() => sendAction('cg_trial_choice', { value: 'try' })}>ΔΟΚΙΜΑΖΩ<small>ΑΠΟΔΟΧΗ{trial.win?.points ? ` · +${trial.win.points} Πόντοι` : ''}{trial.win?.loot ? ` · +${trial.win.loot} Λεία` : ''}</small></button>
                  <div className="ch-row">
                    <button type="button" className="ch-pass" disabled={!!mg.stop || !!state.stopActive} onClick={() => sendAction('cg_trial_choice', { value: 'pass' })}>ΠΑΣΟ ({E.passCost(cg, me.id) ? '−' + E.passCost(cg, me.id) : '0'})<small>{E.passCost(cg, me.id) ? 'Κοστίζει πόντους' : 'Δωρεάν'}</small></button>
                    <button type="button" className="ch-token" disabled={!!mg.stop || !!state.stopActive || !E.canPayTokens(cg, me.id, 1) || E.tokenUsedThisRound(cg, me.id)} onClick={() => sendAction('cg_trial_choice', { value: 'token' })}>🪙 TOKEN<small>Έχεις {s.tokens}</small></button>
                  </div>
                </div>
              )}
              <p className="text-center text-xs text-white/50">ΠΑΣΟ και ΣΤΟΠ ισχύουν πάντα.</p>
            </div>
          )}
        />
      )}
      {S && trial && !myTrial && (cg.trial.executors || []).includes(me.id) && <Card title="Αποστολή" tone="#2A2112"><div className="font-semibold">{trial.icon} Είσαι εκτελέστρια: {trial.title} · {nameOf(cg.trial.pid)}</div>{cg.trial.until && <div className="text-3xl font-black tabular-nums text-[color:var(--pg-e8c26b,#E8C26B)]">{left}″</div>}</Card>}
      {S && card && cg.card.pid === me.id && (
        <FlipCard
          id={cg.card.at}
          front={(
            <div className="relative min-h-[300px]" style={{ border: '1.5px solid rgba(232,194,107,.6)', borderRadius: 30, boxShadow: '0 0 40px rgba(232,194,107,.25)', background: '#120e08' }}>
              {phonePhoto('card:'+cg.card.id,cg.card.at,cardArt(cg.card.id)) && <img src={phonePhoto('card:'+cg.card.id,cg.card.at,cardArt(cg.card.id))} alt="" className="absolute inset-0 h-full w-full rounded-[30px] object-cover" style={{ filter: 'brightness(.5)' }} />}
              <div className="relative flex min-h-[300px] flex-col items-center justify-center gap-2 p-5 text-center">
                <span className="text-6xl" aria-hidden="true">🎴</span>
                <div className="gx-gold text-[34px] font-black leading-none">ΚΑΡΤΑ ΓΙΑ ΣΕΝΑ</div>
                <div className="text-sm text-white/80">Άγγιξε για να την ανοίξεις</div>
              </div>
            </div>
          )}
          back={(
            // 27.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard).
            <GameCard accent="#E8C26B" kicker="🎴 Κάρτα για σένα" icon={card.icon} image={phonePhoto('card:'+cg.card.id,cg.card.at,cardArt(cg.card.id)) || undefined}
              title={card.title} text={cg.card.prompt || card.text} footLeft={card.secs ? `⏱ ${card.secs}″` : ''} />
          )}
        />
      )}

      {S && <CourtPhone cg={cg} me={me} players={players} sendAction={sendAction} />}
      {S && <DealExtrasPhone cg={cg} me={me} players={players} sendAction={sendAction} />}
      {S && votes?.open && votes.kind !== 'risk' && E.voteVoters(cg, players).includes(me.id) && (
        <Card title={`🗳️ ${votes.q}`}>
          {votes.kind === 'final' && movieArt('v21_fin_party_vote') && <img src={movieArt('v21_fin_party_vote')} alt="" className="mb-2 max-h-40 w-full rounded-2xl object-cover" />}
          {typeof myBallot === 'string' && <div className="mb-2 text-sm text-white/60">Ψήφισες: {players.find((p) => p.id === myBallot)?.name || myBallot}</div>}
          {['player', 'final'].includes(votes.kind) && <div className="grid grid-cols-2 gap-2">{players.filter((p) => p.id !== me.id).map((p) => (
            <button key={p.id} type="button" onClick={() => sendAction(votes.kind === 'final' ? 'cg_final' : 'cg_vote', votes.kind === 'final' ? { target: p.id } : { value: p.id })} className={`gx-press flex h-12 items-center gap-2 rounded-full px-2 text-sm font-semibold ${myBallot === p.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black shadow-[0_0_24px_rgba(232,194,107,.45)]' : 'bg-[color:var(--pg-1c1820,#1c1820)]'}`}><PlayerAvatar name={p.name} color={colorOf(players, p.id)} size={32} /><span className="truncate">{p.name}</span></button>
          ))}</div>}
          {VOTE_OPTIONS[votes.kind] && (votes.kind !== 'choice' || votes.pid === me.id) && <div className="grid grid-cols-2 gap-2">{VOTE_OPTIONS[votes.kind].map((o) => (
            <button key={o} type="button" onClick={() => sendAction('cg_vote', { value: o })} className={`gx-press h-12 rounded-full text-sm font-semibold ${myBallot === o ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black shadow-[0_0_24px_rgba(232,194,107,.45)]' : 'bg-[color:var(--pg-1c1820,#1c1820)]'}`}>{o}</button>
          ))}</div>}
        </Card>
      )}

      {S && cg.nailsOpen && !s.nailLocked && (
        <Card title="💅 Δήλωση χρώματος νυχιών" tone="#2A1220">
          {firstArt('nails_palette') && <img src={firstArt('nails_palette')} alt="" className="mb-2 max-h-40 w-full rounded-2xl object-cover" />}
          <div className="grid grid-cols-2 gap-2">{NAIL_COLORS.map((c) => (
            <button key={c} type="button" onClick={() => sendAction('cg_nail', { nail: c })} className="mvg-btn relative h-20 overflow-hidden rounded-2xl bg-[color:var(--pg-1c1820,#1c1820)] font-bold">
              {nailArt(c) && <img src={nailArt(c)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />}
              <span className="relative drop-shadow-[0_2px_4px_rgba(0,0,0,.9)]">{c}</span>
            </button>
          ))}</div>
          <p className="mt-1 text-xs text-white/50">Στην ώρα της: +2 πόντοι & +1 Token. Μένει σε όλο το παιχνίδι.</p>
        </Card>
      )}
      {M && s.nail && <div className="px-1 text-sm text-white/60">💅 Τα νύχια σου: <b className="text-white">{s.nail}</b></div>}


      {/* 28.0.0 · κλειστό: ανοίγει με ένα πάτημα (λιγότερο scroll) */}
      {M && <details className="gx-glass rounded-[22px] p-3.5">
        <summary className="cursor-pointer text-[15px] font-bold">🧾 Η κατάστασή μου</summary>
        <div className="mt-2">
        <div className="grid grid-cols-2 gap-1 text-sm">{Object.keys(STATE_LABELS).map((k) => <div key={k} className="flex justify-between gap-2 border-b border-white/5 py-1"><span className="text-white/55">{STATE_LABELS[k]}</span><span>{k === 'mask' ? (s.state.mask ? 'Ενεργή' : 'Ανενεργή') : VALUE_LABELS[s.state[k]] || s.state[k]}</span></div>)}</div>
        </div>
      </details>}

      {M && sessionCode && !me.bot && <PlayerDiary me={me} sessionCode={sessionCode} />} {/* 34.2.0 · 📖 Ημερολόγιο */}
      {M && (() => {
        const scoreOf = (id) => rank.find((p) => p.id === id)?.score || 0;
        const mine = playerBadges(cg, players.filter((p) => !p.bot), { scoreOf })[me.id] || [];
        return <BadgesMobile badges={mine} finale={status === 'finale'} card={{ name: me.name, position: myPos || '—', total: players.length, points: status === 'finale' ? E.finalScore(cg, me.id) : s.points, color: colorOf(players, me.id) }} />;
      })()}
      {S && status === 'finale' && (
        <Card title="🎬 Η τελική σου κάρτα" tone="#2A2112">
          {phoneArt('ola5_demenes_3') && <img src={phoneArt('ola5_demenes_3')} alt="" className="mb-2 max-h-56 w-full rounded-2xl object-cover" />} {/* 23.3.5 */}
          {phoneArt('v21_fin_crowning') && <img src={phoneArt('v21_fin_crowning')} alt="" className="mb-2 max-h-44 w-full rounded-2xl object-cover" />}
          {Object.keys(cg.villaZones || {}).length > 0 && phoneArt('v21_fin_villa_zones') && <img src={phoneArt('v21_fin_villa_zones')} alt="" className="mb-2 max-h-40 w-full rounded-2xl object-cover" />}
          <div className="text-3xl font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">#{myPos} · {E.finalScore(cg, me.id)} πόντοι</div>
          <div className="text-sm text-white/70">Λεία {s.loot} · Μάρκες {s.tokens} · Ζώνες {s.zones} · Κατακτήσεις {rank.find((p) => p.id === me.id)?.conquests || 0}</div>
          {E.finalWinner(cg, players)?.id === me.id && <div className="mt-2 text-lg font-bold text-[color:var(--pg-e8c26b,#E8C26B)]">👑 Η μεγάλη νικήτρια!</div>}
          <Memento cg={cg} me={me} players={players} snaps={state.snaps || []} /> {/* 34.1.2 · Αναμνηστικό */}
          {/* 17.0.0 · αφίσα ταινίας με τις selfie — για Instagram / WhatsApp */}
          <PosterButton rank={rank} players={players} me={me} subtitle={E.formatOf(cg).label} />
          {(E.finalWinner(cg, players)?.id === me.id) && <CertificateButton me={me} score={E.finalScore(cg, me.id)} subtitle={E.formatOf(cg).label} />}
        </Card>
      )}

      {M && navBar}
    </Wrap>
  );
}

function PosterButton({ rank, players, me, subtitle }) {
  const [busy, setBusy] = React.useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const blob = await makePosterBlob({ rank, photoOf: selfieById, colorOf: (id) => colorOf(players, id), subtitle, me: me.id });
      if (blob) await sharePoster(blob);
    } finally { setBusy(false); }
  };
  return (
    <button type="button" onClick={go} disabled={busy} className="mt-3 h-12 w-full rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-[15px] font-black text-black disabled:opacity-60">
      {busy ? 'Φτιάχνεται…' : '🎬 Η αφίσα της βραδιάς — αποθήκευση / Instagram'}
    </button>
  );
}

// 34.1.2 · Αναμνηστικό: κάρτα που γυρίζει (πάτημα) — μπροστά τα βραβεία της, πίσω οι φωτογραφίες Paparazzi της· κάθε φωτογραφία μεγαλώνει.
function Memento({ cg, me, players, snaps }) {
  const [flip, setFlip] = React.useState(false);
  const [zoom, setZoom] = React.useState('');
  const aw = E.movieRecap(cg, players).awards.filter((x) => x.who === me.name);
  const shots = snaps.filter((x) => x?.url && (x.trial?.pid === me.id || x.by === me.id)).slice(-6);
  if (!aw.length && !shots.length) return null;
  return (
    <div className="mt-3">
      <div className={`gx-flip dx-tap ${flip ? 'is-flipped' : ''}`} onClick={() => setFlip((v) => !v)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setFlip((v) => !v); }}>
        <div className="gx-flip-inner">
          <div className="gx-face mvg-glass mvg-3d space-y-2 p-4 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-white/60">🏅 Τα βραβεία σου</div>
            {aw.length ? <div className="flex flex-wrap justify-center gap-2">{aw.map((x) => <span key={x.title} className="dx-badge3d gx-pop text-sm"><span className="dx-ph">{x.icon}</span>{x.title}{x.note ? ` · ${x.note}` : ''}</span>)}</div> : <div className="text-sm text-white/60">—</div>}
            {shots.length > 0 && <div className="text-xs text-white/50">πάτα για τις στιγμές σου 📸</div>}
          </div>
          <div className="gx-face gx-face-back mvg-glass space-y-2 p-3 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-white/60">📸 Οι στιγμές σου</div>
            {shots.length ? <div className="grid grid-cols-3 gap-1.5">{shots.map((x) => <img key={x.url + x.at} src={x.url} alt="" className="dx-shot aspect-square w-full rounded-xl object-cover" onClick={(e) => { e.stopPropagation(); setZoom(x.url); }} />)}</div> : <div className="text-sm text-white/60">—</div>}
          </div>
        </div>
      </div>
      {zoom && <div className="dx-zoom" onClick={() => setZoom('')} role="button" tabIndex={0} onKeyDown={() => setZoom('')}><img src={zoom} alt="" /></div>}
    </div>
  );
}
