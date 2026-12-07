import ScreenWallpaper from '@/components/shared/ScreenWallpaper';
import TVCamera from '@/components/tv/TVCamera';
import TVDrama from '@/components/tv/TVDrama';
import ConnectionBanner from '@/components/shared/ConnectionBanner';
import SoundUnlock from '@/components/shared/SoundUnlock';
import ModeTV from '@/components/modes/ModeTV';
import { QRCodeSVG } from 'qrcode.react';
import GameIntroTV from '@/components/tv/GameIntroTV';
import { modeArtUrl, artSectionFor } from '@/components/modes/ModeArt';
import { BriefingTV, PhaseTransitionTV, ChampionCeremonyTV, briefingPending } from '@/components/modes/ModeBriefing';
import TVExperienceLayer from '@/components/tv/TVExperienceLayer';
import { isNewMode } from '@/data/modes/modeRegistry';
import { ART } from '@/data/brandArt';
import { startOutputRouting } from '@/lib/avDevices';
import React, { useMemo, useState } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { getActiveSessionCode, subscribeActiveSession } from '@/lib/activeSession';
import WantedStrobePanic from '@/components/shared/WantedStrobePanic';
import SessionJoin from '@/components/shared/SessionJoin';
import TVBoardPanel from '@/components/tv/TVBoardPanel';
import TVTicker from '@/components/tv/TVTicker';
import SpecialEventsTV from '@/components/tv/SpecialEventsTV';
import GrandJuryTV from '@/components/tv/GrandJuryTV';
import ShowModeTV from '@/components/tv/ShowModeTV';
import SealedVoteTV from '@/components/tv/SealedVoteTV';
import BannerOverlay from '@/components/tv/BannerOverlay';
import FinaleTV from '@/components/tv/FinaleTV';
import GiftCodeTV from '@/components/tv/GiftCodeTV';
import BlitzOverlay from '@/components/shared/BlitzOverlay';
import ArrestHeistTV from '@/components/tv/ArrestHeistTV';
import InterrogationTV from '@/components/tv/InterrogationTV';
import SessionQRCode from '@/components/shared/SessionQRCode';
import IntroSequenceTV from '@/components/tv/IntroSequenceTV';
import TVLaunchVideos from '@/components/tv/TVLaunchVideos';
import TVShowVideos from '@/components/tv/TVShowVideos';
import TVSoundscape, { setSoundscapeVolume } from '@/components/tv/TVSoundscape';
import { setModeVolume } from '@/lib/modeKit'; // 23.3.0 · 8α
import { setFileVolume } from '@/lib/gameSounds'; // 23.3.0 · 8α
import TVAnnouncer from '@/components/tv/TVAnnouncer';
import ShowModeHud, { TV_VIEW_PARAM } from '@/components/tv/ShowModeHud';
// 13.1.0 · Τα «Παράθυρα» (Tablet + κινητά) φορτώνουν μόνο όταν ανοίξει το /tv?view=wall: η κανονική TV δεν κατεβάζει τον κώδικα του Tablet.
const RehearsalWall = React.lazy(() => import('@/components/tv/RehearsalWall'));
import { request } from '@/api/apiClient';
import { isAudioUnlocked, onAudioUnlocked } from '@/lib/audioUnlock';
import { currentAct } from '@/lib/campaignEngine';
import { VideoPolicyProvider, isManualVideo } from '@/lib/videoPolicy';
import TVProductionOutput from '@/components/tv/TVProductionOutput';
import TutorialTV from '@/components/tv/TutorialTV';
import GameDurationClock from '@/components/shared/GameDurationClock';
import PajamaRevealOverlay from '@/components/tv/PajamaRevealOverlay';
import PajamaTV from '@/components/tv/PajamaTV';
import SyncTimerDisplay from '@/components/shared/SyncTimerDisplay';
import { PHOTO, FILM } from '@/data/brandArt';
import MediaSpot from '@/components/shared/MediaSpot';
import NightTV from '@/components/night/NightTV';
import { useAudioSync } from '@/hooks/useAudioSync';
import { calculateMostWanted, getWantedLevel } from '@/lib/gameLogic';
import TVDiceOverlay from '@/components/tv/TVDiceOverlay'; // 13.1.0
import { Remote3D } from '@/components/three/Scene3D';

function formatEvent(event) {
  if (!event) return '';
  switch (event.type) {
    case 'move':
      return `🎲 ${event.player} έριξε ${event.dice} → κουτί ${event.position + 1} (${event.squareType})`;
    case 'trapped':
      return `🔒 ${event.player} παγιδευμένη — έριξε ${event.dice}, χρειάζεται 6άρι`;
    case 'skip':
      return `⏭️ ${event.player} παραλείπει τη σειρά`;
    case 'command':
      return `📋 ${event.player} — Εντολή: ${event.square}`;
    case 'challenge_success':
      return `🎯 ${event.player} — Challenge Επιτυχία +$5.000`;
    case 'challenge_fail':
      return `🎯 ${event.player} — Challenge Αποτυχία +1⭐`;
    case 'trap':
      return `🪤 ${event.player} — Παγίδα: ${event.square}`;
    case 'penalty':
      // Arrest Heist: στάδιο ποινής ομάδας· ταμπλό: τετράγωνο ποινής.
      if (event.step != null) return `⚠️ ${event.player}${event.team ? ` (Team ${event.team})` : ''} — Ποινή στάδιο ${event.step}/6`;
      return `⚠️ ${event.player} — Ποινή: ${event.square || 'τετράγωνο ποινής'}`;
    case 'duel_win':
      return `⚔️ ${event.player} — Κόντρα ΝΙΚΗ +$5.000`;
    case 'duel_lose':
      return `⚔️ ${event.player} — Κόντρα ΗΤΤΑ +1⭐`;
    case 'success':
      return `✅ ${event.player} ολοκλήρωσε "${event.card}"`;
    case 'fail':
      return `❌ ${event.player} απέτυχε "${event.card}" — ${event.penalty || '+1 ποινή'}`;
    case 'glitch':
      return `⚡ ΔΥΣΛΕΙΤΟΥΡΓΙΑ: ${event.card} (${event.player})`;
    case 'warrant':
      return `📜 ${event.player} → ένταλμα σε ${event.target}`;
    case 'blackmarket':
      return `🛍️ ${event.player} αγόρασε ${event.option}`;
    case 'bomb_defused':
      return `💣 Η ΒΟΜΒΑ ΑΠΕΝΕΡΓΟΠΟΙΗΘΗΚΕ! ${event.player} +$2.000`;
    case 'bomb_exploded':
      return `💥 Η ΒΟΜΒΑ ΕΣΚΑΣΕ! ${event.player} συνελήφθη`;
    case 'bomb_timeout':
      return `💥 ΤΕΛΟΣ ΧΡΟΝΟΥ ΓΙΑ ΤΗ ΒΟΜΒΑ! ${event.player} συνελήφθη`;
    case 'bomb_paso':
      return `🔥 P.A.S.O. ${event.paso} — ${event.success ? 'Επιτυχία' : 'Αποτυχία'} (${event.player})`;
    case 'bomb_typing':
      return `🪢 ${event.player} → ${event.typing}`;
    case 'dare_success':
      return `🔥 ${event.player} (Team ${event.team}) — Θάρρος επιτυχία`;
    case 'dare_fail':
      return `🔥 ${event.player} (Team ${event.team}) — Θάρρος αποτυχία`;
    case 'truth_answered':
      return `💬 ${event.player} (Team ${event.team}) — Αλήθεια απαντήθηκε`;
    case 'truth_refused':
      return `💬 ${event.player} (Team ${event.team}) — Αλήθεια άρνηση`;
    case 'vault_unlocked':
      return `🔓 ΘΗΣΑΥΡΟΦΥΛΑΚΙΟ ΞΕΚΛΕΙΔΩΘΗΚΕ — Η Ομάδα ${event.team} ΝΙΚΗΣΕ!`;
    case 'vault_timeout':
      return `⏱ ΕΛΗΞΕ Ο ΧΡΟΝΟΣ ΤΟΥ ΘΗΣΑΥΡΟΦΥΛΑΚΙΟΥ — Νικήτρια: Ομάδα ${event.winner}`;
    case 'trial_success':
      return `🦶 ${event.trial} — Team ${event.team} (${event.player}) Επιτυχία +$10.000`;
    case 'trial_fail':
      return `🦶 ${event.trial} — Team ${event.team} (${event.player}) Αποτυχία +1⭐`;
    case 'group_penalty':
      return `🚨 Ομαδική Ποινή ${event.index}/3: ${event.penalty}`;
    case 'release':
      return `🔓 ${event.player} απελευθερώθηκε!`;
    case 'finale_complete':
      return `🏆 Φινάλε! ${event.player}: Η Πιο Καταζητούμενη`;
    case 'trial_verdict':
      return `⚖️ ΔΙΚΗ: ${event.player} — ${event.verdict === 'guilty' ? 'ΕΝΟΧΗ' : 'ΑΘΩΗ'} (${event.guilty}/${event.innocent})`;
    case 'shoe_roulette':
      return `👟 ΡΟΥΛΕΤΑ: ${event.player} ⇄ ${event.target}`;
    case 'breaking_news':
      return `📡 ΕΚΤΑΚΤΟ: ${event.detail}`;
    case 'penalty_slots':
      return `🎰 ΚΟΥΛΟΧΕΡΗΣ: ${event.player} — ${event.detail}`;
    case 'karma_slots':
      return `🍒 ΦΡΟΥΤΑΚΙΑ: ${event.player} — ${event.detail}`;
    case 'last_wish':
      return `🕯️ ${event.player}: "${event.wish}" — ${event.accepted ? 'Εγκρίθηκε' : 'Απορρίφθηκε'}`;
    case 'capsule_reveal':
      return `⏳ Χρονοκάψουλα: Αποκάλυψη προβλέψεων!`;
    case 'blind_oracle':
      return `🔮 Μαντείο: ${event.detail}`;
    case 'crypt_solved':
      return `🗝️ ${event.detail}`;
    case 'crypt_failed':
      return `💥 ${event.detail}`;
    case 'midnight_pact':
      return `🌙 Συμβόλαιο: ${event.detail}`;
    case 'grand_jury_verdict':
      return `⚖️ ΜΕΓΑΛΟ ΔΙΚΑΣΤΗΡΙΟ: Βασίλισσα=${event.queen} · Πρωταθλήτρια=${event.champion}`;
    case 'liars_poker':
      return `🃏 ΠΟΚΕΡ ΨΕΜΑΤΩΝ: ${event.detail}`;
    case 'trivia':
      return `🧠 ΕΡΩΤΗΣΕΙΣ ΓΝΩΣΕΩΝ: ${event.detail}`;
    case 'turn_order':
      return `🔀 ΝΕΑ ΣΕΙΡΑ: ${event.detail}`;
    case 'karma_faucet':
      return `🎁 ΚΑΡΜΑ: ${event.detail}`;
    case 'timer_expired':
      return `⏱ ΧΡΟΝΟΜΕΤΡΟ: ${event.detail}`;
    case 'final_deal':
      return `🎲 ΤΕΛΙΚΗ ΣΥΜΦΩΝΙΑ: ${event.detail}`;
    case 'blackmail_buy':
      return `🪙 ΕΚΒΙΑΣΜΟΣ: ${event.detail}`;
    default:
      return JSON.stringify(event);
  }
}

const IS_PREVIEW = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') === '1';
// 19.0.1 · TV μέσα στην Πρόβα / στα Παράθυρα (embed=1): χωρίς μαύρη οθόνη «Πάτα για ήχο» που κρύβει όλη τη βραδιά.
const IS_EMBED = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1';
// 19.0.0 · Θεατές του δημόσιου LIVE λινκ: βλέπουν την TV χωρίς QR/κωδικό εισόδου στο παιχνίδι.
const IS_WATCH = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('watch') === '1';

export default function TVScreen() {
  // Έξοδος ήχου της συσκευής (κάρτα ήχου USB-C / ακουστικά) από τη σελίδα /av-setup.
  React.useEffect(() => startOutputRouting(), []);
  const { session, state, loading, joinByCode } = useGameSession({ autoLoad: false });
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [joinRetry, setJoinRetry] = useState(0); // 15.12.0 · επαναλήψεις σύνδεσης (χωρίς να αναβοσβήνει η οθόνη)
  const [networkOnline, setNetworkOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  // 23.3.0 · Upgrade 2.0 / 8α: η ένταση που ορίζει το Tablet (mg.tvVolume) σε εφέ, αρχεία ήχου και μουσική ηπείρου.
  const tvVolume = state?.mg?.tvVolume ?? 1;
  React.useEffect(() => { setModeVolume(tvVolume); setFileVolume(tvVolume); setSoundscapeVolume(tvVolume); }, [tvVolume]);

  // Sync με Admin & links: κωδικός στο URL ή η ενεργή συνεδρία του Admin ανοίγει πάντα εδώ.
  React.useEffect(() => {
    const codeParam = new URLSearchParams(window.location.search).get('code');
    let alive = true;
    if (codeParam) {
      // 15.12.0 · Αν ο server δεν απαντήσει (deploy/στιγμιαίο σφάλμα), η TV ΔΕΝ μένει στη «Σύνδεση TV»:
      // ξαναδοκιμάζει μόνη της κάθε 4″ μέχρι να μπει στη βραδιά.
      let timer = null;
      const tryJoin = async () => {
        const ok = await joinByCode(codeParam.trim().toUpperCase());
        if (!ok && alive) { setJoinRetry((n) => n + 1); timer = setTimeout(tryJoin, 4000); }
      };
      tryJoin();
      return () => { alive = false; clearTimeout(timer); };
    }
    getActiveSessionCode().then((code) => { if (alive && code) joinByCode(code); });
    const unsub = subscribeActiveSession((code) => joinByCode(code));
    return () => { alive = false; unsub(); };
  }, [joinByCode]);

  useAudioSync(TV_VIEW_PARAM === 'wall' ? null : state); // στα παράθυρα ο ήχος παίζει μόνο μέσα στο παράθυρο της TV

  // 12.0.0 · Σήμα «η TV είναι ανοιχτή» για τον έλεγχο «Έτοιμοι για βραδιά;» (κάθε 15″, όχι σε προεπισκόπηση).
  const tvCode = session?.sessionCode;
  React.useEffect(() => {
    if (!tvCode || IS_PREVIEW) return undefined;
    const ping = () => request('POST', '/api/entities/tv-presence', { sessionCode: tvCode, sound: isAudioUnlocked(), w: window.innerWidth, h: window.innerHeight }).catch(() => {});
    ping();
    const t = setInterval(ping, 15000);
    const unsub = onAudioUnlocked(ping);
    return () => { clearInterval(t); unsub(); };
  }, [tvCode]);

  React.useEffect(() => {
    const updateNetwork = () => setNetworkOnline(navigator.onLine);
    const updateFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('online', updateNetwork);
    window.addEventListener('offline', updateNetwork);
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => {
      window.removeEventListener('online', updateNetwork);
      window.removeEventListener('offline', updateNetwork);
      document.removeEventListener('fullscreenchange', updateFullscreen);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setFullscreen((value) => !value);
    } catch (error) {
      console.warn('Η πλήρης οθόνη δεν υποστηρίζεται σε αυτόν τον φυλλομετρητή', error);
      setFullscreen((value) => !value);
    }
  };

  const formattedHistory = useMemo(() => (state?.history || []).map(formatEvent), [state?.history]);

  if (loading && !joinRetry) {
    return (
      <div className="ui-tv min-h-screen flex flex-col items-center justify-center gap-6" style={{ background: 'var(--ui-bg)' }}>
        <img src={ART.emblem || '/icons/icon-192.png'} alt="" className="h-28 w-28 rounded-[30px]" />
        <div className="ui-tv-muted">Σύνδεση…</div>
      </div>
    );
  }

  if (!session || !state) {
    return (
      <>
        <PajamaRevealOverlay />
        <SessionJoin onJoin={joinByCode} loading={loading} title="Σύνδεση TV" />
      </>
    );
  }

  const mostWanted = calculateMostWanted(state.players);
  const wantedLevel = mostWanted ? getWantedLevel(mostWanted) : 0;
  const manualVideo = isManualVideo(state);
  const currentEvent = state.history?.[0];
  const isMarathon = state.mode === 'marathon';
  const isArrestHeist = state.mode === 'arrest_heist';
  const isPajama = state.mode === 'pajama';
  const isNew = isNewMode(state.mode);
  // Classic & Arrest Heist: ίδια εισαγωγή, κάρτες φάσεων και τελετή με τα ψηφιακά modes.
  const isEngine = state.mode === 'classic' || state.mode === 'arrest_heist';
  const engineBriefing = isEngine && state.stage === 0 && briefingPending(state.mg, state.mode);
  const engineCeremony = isEngine && state.stage === 3;
  // Classic/Arrest Heist: η φωτογραφία της στιγμής (κάρτα, ποινή, φάση) από το MODE MEDIA CENTER, ως φόντο.
  const engineArt = isEngine && state.stage > 0 ? modeArtUrl(state.mode, artSectionFor(state), state) : '';
  // Αναμονή έναρξης: φωτογραφία της ενότητας «Προετοιμασία» (Classic) / «Alpha vs Beta» (Arrest Heist).
  const waitingArt = (isEngine ? modeArtUrl(state.mode, artSectionFor(state), state) : '') || PHOTO.tv || ART.heist5;

  // 12.1.0 · Παράθυρα (πρόβα): TV + Tablet + κινητά σε μία οθόνη.
  if (TV_VIEW_PARAM === 'wall') return <React.Suspense fallback={null}><RehearsalWall session={session} state={state} /></React.Suspense>;

  return (
    <VideoPolicyProvider manual={manualVideo}>
    <div className={`dot-tv-shell ui-tv show-stage min-h-screen text-foreground flex flex-col ${fullscreen ? 'dot-tv-fullscreen' : ''} ${isNew && state.stage !== 0 ? 'dot-tv-fullbleed' : ''}`}>
      <ScreenWallpaper src={ART.wallpaperTv} />
      {!IS_PREVIEW && <SoundUnlock variant={IS_EMBED ? 'corner' : 'screen'} />}
      <div className="fixed inset-0 -z-10 pointer-events-none" style={{ opacity: engineArt ? 0.3 : 0.2 }}>
        {engineArt
          ? <img key={engineArt} src={engineArt} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="h-full w-full object-cover" />
          : <MediaSpot src={PHOTO.tv || FILM.tv} slot="tv" className="w-full h-full object-cover" />}
      </div>
      {state.stopActive && <div className="fixed inset-0 z-[100] bg-destructive/90 flex items-center justify-center text-center pointer-events-auto"><div className="font-heading text-7xl text-white">⏸ ΣΤΟΠ</div></div>}
      <TVExperienceLayer sessionCode={session.sessionCode} mode={state.mode} playerCount={state.players?.length || 0} stage={state.stage} online={networkOnline} fullscreen={fullscreen} onToggleFullscreen={toggleFullscreen} event={currentEvent} />
      {(state.absoluteInterrogation?.active || state.interrogationVerdict || state.bailoutAuction?.active || state.blackBribe || state.sacrificeWheel || state.bailoutOutcome) && (
        <div className="ui-card ui-card--gold fixed bottom-16 left-4 z-50 max-w-md w-[min(92vw,28rem)] space-y-2">
          {state.absoluteInterrogation?.active && <div><b style={{ color: 'var(--ui-gold)' }}>⚖️ ΑΠΟΛΥΤΗ ΑΝΑΚΡΙΣΗ · {state.absoluteInterrogation.step + 1}/3</b><div className="text-sm">{state.absoluteInterrogation.questions?.[state.absoluteInterrogation.step]}</div></div>}
          {state.interrogationVerdict && <div><b style={{ color: 'var(--ui-gold)' }}>{state.interrogationVerdict.label}</b><div className="text-xs">{state.interrogationVerdict.release ? '+5.000€ · 1 Κάρτα Πάσο' : 'Ποινή ×' + state.interrogationVerdict.penaltyMultiplier + ' · Αισθητηριακό Κλείδωμα'}</div></div>}
          {state.bailoutAuction?.active && <div><b style={{ color: 'var(--ui-gold)' }}>🔨 ΖΩΝΤΑΝΗ ΔΗΜΟΠΡΑΣΙΑ ΕΓΓΥΗΣΗΣ</b><div className="text-xs">Μυστικές προσφορές: {Object.keys(state.bailoutAuction.bids || {}).length}</div></div>}
          {state.blackBribe && <div className="text-xs">💰 ΜΑΥΡΗ ΔΩΡΟΔΟΚΙΑ: {state.players?.find((p) => p.id === state.blackBribe.playerId)?.name} → {state.players?.find((p) => p.id === state.blackBribe.targetId)?.name} · 20′</div>}
          {state.sacrificeWheel && <div className="text-xs">🎡 ΤΡΟΧΟΣ ΤΗΣ ΘΥΣΙΑΣ: {state.sacrificeWheel.choice === 'sacrifice' ? 'Θυσία · 15′ · Top 3 ×2' : 'Άρνηση · αφαίρεση μεγαλύτερου ποσού'}</div>}
          {state.bailoutOutcome && <div className="text-xs">🔓 ΕΓΓΥΗΣΗ: {state.bailoutOutcome.released ? 'Άμεση απελευθέρωση' : 'Επιπλέον 15′ · Αισθητηριακό Κλείδωμα'}</div>}
        </div>
      )}
      <PajamaRevealOverlay />
      {/* 13.1.0 · 3D ζάρι για Classic/Marathon όταν ρίχνει το Tablet */}
      {!IS_PREVIEW && <TVDiceOverlay roll={state.diceRoll} />}
      <Remote3D value={state.fx3d} />
      <TutorialTV tutorial={state.tutorialDemo} />
      {!isNewMode(state.mode) && <GameDurationClock state={state} corner />}
      <TVProductionOutput sessionCode={session.sessionCode} />
      <ConnectionBanner />
      <TVDrama drama={state.mg?.drama} muted={IS_PREVIEW || !!state.mg?.tvSfxOff} />
      {!IS_PREVIEW && <TVCamera sessionCode={session.sessionCode} camera={state.camera} hidden={!!(state.stopActive || state.mg?.stop)} />}
      <TVLaunchVideos
        sessionCode={session.sessionCode}
        welcomeSrc={IS_PREVIEW || manualVideo ? '' : FILM.welcomeVideo}
        openingSrcs={IS_PREVIEW || manualVideo ? [] : [FILM.showOpenVideo, FILM.meetCastVideo]}
        countdownSrc={IS_PREVIEW || manualVideo ? '' : FILM.countdownVideo}
        countdownStartedAt={state.countdownStartedAt}
      />
      <ShowModeHud state={state} events={formattedHistory} />
      {state.mg?.cg && <TVAnnouncer cg={state.mg.cg} players={state.players || []} enabled={!!state.announcer} muted={IS_PREVIEW || !!state.stopActive || !!state.mg.stop} />}
      {state.mg?.cg && <TVSoundscape cg={state.mg.cg} continent={(() => { try { return currentAct(state.mg.cg).continent; } catch { return 'classic'; } })()} muted={IS_PREVIEW || !!state.stopActive || !!state.mg.stop || !!state.musicOff} />}
      <TVShowVideos disabled={IS_PREVIEW} cue={state.showCue} manual={manualVideo} mode={state.mode} />
      <GameIntroTV state={state} sessionCode={session.sessionCode} disabled={IS_PREVIEW || manualVideo} />
      <IntroSequenceTV state={state} />
      <NightTV state={state} />
      <WantedStrobePanic wantedLevel={wantedLevel} playerName={mostWanted?.name} />
      <ShowModeTV state={state} />
      <SpecialEventsTV state={state} />
      <SealedVoteTV state={state} />
      <BannerOverlay state={state} />
      <GrandJuryTV state={state} />
      <FinaleTV state={state} />
      {!IS_WATCH && <GiftCodeTV state={state} />}
      <BlitzOverlay blitz={state.blitz} />
      {isEngine && <PhaseTransitionTV state={state} />}
      {engineBriefing && (
        <div className="fixed inset-0 z-[55]">
          <BriefingTV state={state} />
          {!IS_WATCH && <div className="absolute bottom-[3vh] right-[2vw] flex items-center gap-[1vw] rounded-3xl border border-[#E8C26B]/40 bg-black/80 p-[0.8vw] text-left text-white backdrop-blur">
            <div className="rounded-2xl bg-white p-[0.5vw]"><QRCodeSVG value={`${window.location.origin}/play?code=${encodeURIComponent(session.sessionCode)}`} size={128} level="M" style={{ width: 'min(9vw,16vh)', height: 'min(9vw,16vh)' }} /></div>
            <div>
              <div className="text-[min(1vw,1.8vh)] font-semibold uppercase tracking-[0.25em] text-[#E8C26B]">Σκάναρε για είσοδο</div>
              <div className="font-bold tabular-nums tracking-[0.2em] text-[min(2.6vw,4.5vh)] text-[#F7E3A8]">{session.sessionCode}</div>
              <div className="text-[min(0.9vw,1.6vh)] text-white/60">ή /play + κωδικός</div>
            </div>
          </div>}
        </div>
      )}
      {engineCeremony && <div className="fixed inset-0 z-[55]"><ChampionCeremonyTV state={state} /></div>}

      {state.syncTimer && (
        <div className="fixed bottom-16 right-4 z-40 w-44">
          <SyncTimerDisplay state={state} />
        </div>
      )}

      {/* 14.0.1 · Τα νέα modes (Ταινία κ.λπ.) είναι σχεδιασμένα για πλήρη οθόνη (h-screen): με το pt-16/pb-16 η σελίδα
          γινόταν ψηλότερη από την TV, το βάθρο έπεφτε πάνω στην ψηφοφορία και το ticker έβγαινε έξω. */}
      <div className={`dot-tv-stage flex-1 flex flex-col ${isNew && state.stage !== 0 ? 'p-0' : fullscreen ? 'p-2' : 'p-4 pt-16 pb-16'}`}>
        <div className="mx-auto w-full max-w-[min(96vw,2600px)] flex-1 flex flex-col gap-3">


          {state.bombEvent && (
            <div className="ui-card ui-card--danger text-center">
              <div className="text-6xl mb-1">💣</div>
              <div className="ui-tv-title ui-tv-title--red">Βόμβα σε εξέλιξη</div>
              <div className="ui-tv-text">
                Στόχος: {state.players.find((p) => p.id === state.bombEvent.targetId)?.name || '—'}
              </div>
            </div>
          )}


          {engineArt && !engineBriefing && state.stage !== 3 && !state.bombEvent && (
            <img key={engineArt} src={engineArt} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="h-[16vh] w-full shrink-0 rounded-3xl object-cover" />
          )}
          <div className="flex-1 flex items-center justify-center">
            {state.stage === 0 && !isPajama ? (
              <div className="ui-card relative flex w-full max-w-[min(88vw,1700px)] items-center gap-12 overflow-hidden p-12">
                {waitingArt && <img src={waitingArt} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35" />}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/20" />
                <div className="relative flex-1 space-y-4 text-left">
                  <div className="ui-tv-eyebrow ui-tv-eyebrow--gold">Deal of Temptation</div>
                  <div className="ui-tv-title ui-tv-title--xl">Αναμονή έναρξης</div>
                  <div className="ui-tv-text">{IS_WATCH ? 'Η βραδιά ξεκινά σε λίγο — μείνετε συντονισμένοι!' : 'Σκανάρετε το QR με το κινητό σας για να μπείτε στο παιχνίδι.'}</div>
                  {!IS_WATCH && <div className="ui-tv-muted">Κωδικός: <b className="ui-tv-num" style={{ color: 'var(--ui-gold)' }}>{session.sessionCode}</b> · Η διοργανώτρια ετοιμάζει το παιχνίδι στο Tablet.</div>}
                </div>
                {!IS_WATCH && <div className="relative shrink-0">
                  <SessionQRCode sessionCode={session.sessionCode} size={300} />
                </div>}
              </div>
            ) : isNew ? (
              <ModeTV state={state} />
            ) : isPajama ? (
              <PajamaTV players={state.players || []} pj={state.pajama || {}} />
            ) : isArrestHeist ? (
              <ArrestHeistTV state={state} />
            ) : isMarathon ? (
              <TVBoardPanel mode="marathon" players={state.players || []} large={fullscreen} />
            ) : state.stage === 2 ? (
              <InterrogationTV state={state} />
            ) : (
              <TVBoardPanel mode="classic" players={state.players || []} large={fullscreen} />
            )}
          </div>

        </div>
      </div>

      {/* 14.0.1 · Στη διάρκεια της παρτίδας η ταινία ειδήσεων είναι ΜΙΑ (του game show, ή του ίδιου του mode)· πριν έμπαινε και δεύτερη από κάτω. */}
      {state.stage === 0 && <TVTicker items={formattedHistory.slice(0, 4)} />}
    </div>
    </VideoPolicyProvider>
  );
}