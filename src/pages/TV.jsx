import {Console365} from '@/experience365/Live';
import {active,Live} from '@/factory/Show';
import CinemaLayer from '@/cinema/Cinema'; // 20.0.0
import {Tower} from '@/tower/LazyTower'; // 25.0.0 · φορτώνει μόνο όταν παίζεται
import { VillaTV } from '@/villa/Stage';
import TVCamera from '@/components/tv/TVCamera';
import PrivacyCover from '@/components/shared/PrivacyCover'; // 34.0.0 · PDF #14
import TVDrama from '@/components/tv/TVDrama';
import ConnectionBanner from '@/components/shared/ConnectionBanner';
import SoundUnlock from '@/components/shared/SoundUnlock';
import ModeTV from '@/components/modes/ModeTV';
import GameIntroTV from '@/components/tv/GameIntroTV';
import TVExperienceLayer from '@/components/tv/TVExperienceLayer';
import TVAutoFX from '@/components/tv/TVAutoFX'; // 10.0.0
import TVTrailer from '@/components/tv/TVTrailer'; // 11.0.0
import { MOVIE_MODE_ID } from '@/data/gameConfig';
import { ART } from '@/data/brandArt';
import { startOutputRouting } from '@/lib/avDevices';
import React, { useMemo, useState } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { followSession } from '@/lib/activeSession';
import SessionJoin from '@/components/shared/SessionJoin';
import TVTicker from '@/components/tv/TVTicker';
import ShowModeTV from '@/components/tv/ShowModeTV';
import GiftCodeTV from '@/components/tv/GiftCodeTV';
import SessionQRCode from '@/components/shared/SessionQRCode';
import { Face } from '@/components/modes/StudioKit'; // 31.0.0
import { QRCodeSVG } from 'qrcode.react'; // 31.0.0
import { selfieById } from '@/lib/selfies'; // 31.0.0
import IntroSequenceTV from '@/components/tv/IntroSequenceTV';
import TVLaunchVideos from '@/components/tv/TVLaunchVideos';
import TVShowVideos from '@/components/tv/TVShowVideos';
import TVSoundscape, { setSoundscapeVolume } from '@/components/tv/TVSoundscape';
import { setModeVolume,setMusicVolume } from '@/lib/modeKit'; // 23.3.0 · 8α
import { setFileVolume } from '@/lib/gameSounds'; // 23.3.0 · 8α
import TVAnnouncer from '@/components/tv/TVAnnouncer';
import PrefetchBadge from '@/components/shared/PrefetchBadge'; // 26.1.0
import TVDJ from '@/components/tv/TVDJ'; // 28.0.0
import TVTestPing from '@/components/tv/TVTestPing'; // 28.0.0
 // 28.0.0
import ShowModeHud, { TV_VIEW_PARAM } from '@/components/tv/ShowModeHud';
// 13.1.0 · Τα «Παράθυρα» (Tablet + κινητά) φορτώνουν μόνο όταν ανοίξει το /tv?view=wall: η κανονική TV δεν κατεβάζει τον κώδικα του Tablet.
const RehearsalWall = React.lazy(() => import('@/components/tv/RehearsalWall'));
import { request } from '@/api/apiClient';
import { isAudioUnlocked, onAudioUnlocked } from '@/lib/audioUnlock';
import { currentAct } from '@/lib/campaignEngine';
import { VideoPolicyProvider, isManualVideo } from '@/lib/videoPolicy';
import TVProductionOutput from '@/components/tv/TVProductionOutput';
import TutorialTV from '@/components/tv/TutorialTV';
import { PHOTO, FILM } from '@/data/brandArt';
import { useRotation } from '@/lib/extraPhotos'; // 25.0.3
import MediaSpot from '@/components/shared/MediaSpot';
import NightTV from '@/components/night/NightTV';
import { useAudioSync } from '@/hooks/useAudioSync';
import { DeskCast } from '@/desk/cast'; // 19.0.0 · Director's Desk
import TVDiceOverlay from '@/components/tv/TVDiceOverlay'; // 13.1.0
import { Remote3D } from '@/components/three/Scene3D';
import { useGameScreen } from '@/lib/gameScreen';
import { movieArt, tvArtOf } from '@/lib/movieArt'; // 6.2.0 · 23.3.5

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
const IS_WATCH = typeof window !== 'undefined' && (window.__sim17?.role === 'live' || new URLSearchParams(window.location.search).get('watch') === '1');

export default function TVScreen() {
  useGameScreen('tv'); // 29.4.0 · εφαρμογή, όχι σελίδα
  // Έξοδος ήχου της συσκευής (κάρτα ήχου USB-C / ακουστικά) από τη σελίδα /av-setup.
  React.useEffect(() => startOutputRouting(), []);
  React.useEffect(() => { document.body.classList.add('dot-tv-experience'); return () => document.body.classList.remove('dot-tv-experience'); }, []); // 26.0.0 · ενιαίο στυλ TV
  const { session, state, loading, joinByCode, lastJoinOffline } = useGameSession({ autoLoad: false });
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [joinRetry, setJoinRetry] = useState(0); // 15.12.0 · επαναλήψεις σύνδεσης (χωρίς να αναβοσβήνει η οθόνη)
  const [networkOnline, setNetworkOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  // 23.3.0 · Upgrade 2.0 / 8α: η ένταση που ορίζει το Tablet (mg.tvVolume) σε εφέ, αρχεία ήχου και μουσική ηπείρου.
  const tvVolume = (state?.mg?.tvVolume ?? 1) * (state?.desk?.mute?.tv ? 0 : state?.desk?.vol?.tv ?? 1); // 19.0.0 · ένταση/σίγαση TV 1 από το Desk
  const mix=state?.mg?.audioMix;
  const effects=tvVolume*(mix?.effects??1),music=tvVolume*(mix?.music??1);
  React.useEffect(()=>{setModeVolume(effects);setFileVolume(effects);setSoundscapeVolume(music);setMusicVolume(music);},[effects,music]);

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
    return followSession(joinByCode,lastJoinOffline);
  }, [joinByCode, lastJoinOffline]);

  const autoWall = !!(state?.rehearsal && !IS_EMBED && !IS_PREVIEW && !TV_VIEW_PARAM && (state?.players || []).some((p) => p.bot)); // 11.7.2
  useAudioSync(TV_VIEW_PARAM === 'wall' || autoWall || state?.desk?.mute?.tv ? null : state); // στα παράθυρα ο ήχος παίζει μόνο μέσα στο παράθυρο της TV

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
  const tvWaitBg = useRotation([tvArtOf('ola5_demenes_2') || movieArt('bg_tv_waiting') || PHOTO.tv || ART.heist5], 8000, state?.stage === 0); // 25.0.3 · + φωτογραφίες χωρίς θέση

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
        <SessionJoin onJoin={joinByCode} loading={loading} title="Σύνδεση TV" />
      </>
    );
  }

  const manualVideo = isManualVideo(state);
  const currentEvent = state.history?.[0];
  const isNew = state.mode === MOVIE_MODE_ID; // 24.2.0 · παίζεται μόνο το DEAL OF TEMPATIONS

  // 12.1.0 · Παράθυρα (πρόβα): TV + Tablet + κινητά σε μία οθόνη.
  // 11.7.2 · στην πρόβα η TV ανοίγει μόνη της με όλες τις οθόνες (TV + Tablet + όλα τα κινητά)· ?view=tv = μόνο η TV
  if (TV_VIEW_PARAM === 'wall' || autoWall) return <React.Suspense fallback={null}><RehearsalWall session={session} state={state} /></React.Suspense>;

  if(active(state,'tv'))return <>
    <Live state={state} screen="tv" silent={IS_PREVIEW||IS_EMBED}/>
    <VillaTV id={session.id} mute={IS_PREVIEW||IS_EMBED||state.musicOff||state.mg?.tvSfxOff}/>
    <Console365 code={IS_PREVIEW?null:session.sessionCode} sessionState={state} screen="tv"/><DeskCast state={state} sessionCode={session.sessionCode} screen="tv" disabled={IS_PREVIEW}/>
  </>;
  if(state.tower)return <div className="dot-tv-shell bt-broadcast" onDoubleClick={toggleFullscreen}>
    {!IS_PREVIEW&&<SoundUnlock variant={IS_EMBED?'corner':'screen'}/>}
    <PrivacyCover on={!!state.privacy}/>
    <ConnectionBanner/>
    <Tower screen="tv" state={{...state,sessionCode:session.sessionCode}} silent={IS_PREVIEW||IS_EMBED||IS_WATCH}/>
    <VillaTV id={session.id} mute={IS_PREVIEW||IS_EMBED||state.musicOff||state.mg?.tvSfxOff} hide={state.stopActive||state.privacy||state.mg?.stop}/>
    <TVTestPing ping={state.testPing} sessionCode={session.sessionCode} disabled={IS_PREVIEW||IS_WATCH}/>
    {!IS_PREVIEW && !IS_WATCH && <PrefetchBadge prefetch={state.prefetch} screen="tv" />}
    <Console365 code={IS_PREVIEW?null:session.sessionCode} sessionState={state} screen="tv"/><DeskCast state={state} sessionCode={session.sessionCode} screen="tv" disabled={IS_PREVIEW}/>
  </div>;

  return (
    <VideoPolicyProvider manual={manualVideo}>
    <div className={`dot-tv-shell ui-tv show-stage min-h-screen text-foreground flex flex-col ${fullscreen ? 'dot-tv-fullscreen' : ''} ${isNew && state.stage !== 0 ? 'dot-tv-fullbleed' : ''}`}>
      {!IS_PREVIEW && <SoundUnlock variant={IS_EMBED ? 'corner' : 'screen'} />}
      <div className="fixed inset-0 -z-10 pointer-events-none" style={{ opacity: 0.2 }}>
        <MediaSpot src={PHOTO.tv || FILM.tv} slot="tv" className="w-full h-full object-cover" />
      </div>
      <PrivacyCover on={!!state.privacy} />
      {state.stopActive && <div className="fixed inset-0 z-[100] bg-destructive/90 flex items-center justify-center text-center pointer-events-auto">{movieArt('bg_tv_stop') && <img src={movieArt('bg_tv_stop')} alt="" className="absolute inset-0 h-full w-full object-cover" />}<div className="relative rounded-3xl bg-black/55 px-16 py-8 font-heading text-7xl text-white">⏸ ΣΤΟΠ</div></div>}{/* 6.2.0 · φωτογραφία ΣΤΟΠ */}
      <TVExperienceLayer sessionCode={session.sessionCode} mode={state.mode} playerCount={state.players?.length || 0} stage={state.stage} online={networkOnline} fullscreen={fullscreen} onToggleFullscreen={toggleFullscreen} event={currentEvent} />
      {/* 13.1.0 · 3D ζάρι για Classic/Marathon όταν ρίχνει το Tablet */}
      {!IS_PREVIEW && <TVDiceOverlay roll={state.diceRoll} />}
      <Remote3D value={state.fx3d} />
      <TutorialTV tutorial={state.tutorialDemo} />
      <TVProductionOutput sessionCode={session.sessionCode} />
      <VillaTV id={session.id} mute={IS_PREVIEW || IS_EMBED || state.musicOff || state.mg?.tvSfxOff} hide={state.stopActive || state.privacy || state.mg?.stop} />
      <ConnectionBanner />
      <TVDrama drama={state.mg?.drama} muted={IS_PREVIEW || !!state.mg?.tvSfxOff} />
      {!IS_PREVIEW && <TVCamera sessionCode={session.sessionCode} camera={state.camera} cameras={state.cameras || []} cg={state.mg?.cg || null} players={state.players || []} hidden={!!(state.stopActive || state.mg?.stop || state.privacy)} />}
      <TVLaunchVideos
        sessionCode={session.sessionCode}
        welcomeSrc={IS_PREVIEW || manualVideo ? '' : FILM.welcomeVideo}
        openingSrcs={IS_PREVIEW || manualVideo ? [] : [FILM.showOpenVideo, FILM.meetCastVideo]}
        countdownSrc={IS_PREVIEW || manualVideo ? '' : FILM.countdownVideo}
        countdownStartedAt={state.countdownStartedAt}
      />
      <ShowModeHud state={state} events={formattedHistory} />
      {state.mg?.cg && <TVAnnouncer volume={tvVolume*(mix?.voice??1)} cg={state.mg.cg} players={state.players || []} enabled={!!state.announcer} say={state.say} muted={IS_PREVIEW || !!state.stopActive || !!state.mg.stop || !!state.privacy} />}
      <TVDJ dj={state.dj} muted={IS_PREVIEW || !!state.stopActive || !!state.mg?.stop} />
      <TVAutoFX state={state} sessionCode={session.sessionCode} muted={IS_PREVIEW || !!state.stopActive || !!state.mg?.stop || !!state.muteAll || !!state.desk?.mute?.tv} />{/* 10.0.0 · 🤖 */}
      {state.mg?.cg?.vip && <div className="pointer-events-none fixed right-4 top-4 z-[70] rounded-full px-4 py-1.5 font-black text-black" style={{ background: 'linear-gradient(90deg,var(--pg-f7e3a8,#F7E3A8),var(--pg-b8892b,#B8892B))', fontSize: 'min(1.6vw, 2.6vh)', boxShadow: '0 0 30px rgba(232,194,107,.45)' }}>💎 VIP</div>} {/* 29.0.0 */}
      <TVTestPing ping={state.testPing} sessionCode={session.sessionCode} disabled={IS_PREVIEW || IS_WATCH} />
      {!IS_PREVIEW && !IS_WATCH && <PrefetchBadge prefetch={state.prefetch} screen="tv" />}
      <Console365 code={IS_PREVIEW?null:session.sessionCode} sessionState={state} screen="tv"/><DeskCast state={state} sessionCode={session.sessionCode} screen="tv" disabled={IS_PREVIEW} />
      <CinemaLayer state={state} sessionCode={session.sessionCode} />{/* 20.0.0 · Cinematic */}
      {state.mg?.cg && <TVSoundscape cg={state.mg.cg} continent={(() => { try { return currentAct(state.mg.cg).continent; } catch { return 'classic'; } })()} muted={IS_PREVIEW || !!state.stopActive || !!state.mg.stop || !!state.musicOff || !!state.muteAll} />}
      <TVShowVideos disabled={IS_PREVIEW} cue={state.showCue} manual={manualVideo} mode={state.mode} />
      <GameIntroTV state={state} sessionCode={session.sessionCode} disabled={IS_PREVIEW || manualVideo} />
      <IntroSequenceTV state={state} />
      <NightTV state={state} />
      <ShowModeTV state={state} />
      {!IS_WATCH && <GiftCodeTV state={state} />}
      {/* 31.0.0 · 👥 QR για το κοινό: οι θεατές μπαίνουν στο LIVE λινκ και ψηφίζουν «❤️ Η αγαπημένη του κοινού» */}
      {!IS_WATCH && !IS_PREVIEW && state.live?.on && state.live?.token && (
        <div className="vg-crowd"><QRCodeSVG value={`${window.location.origin}/live/${state.live.token}`} size={110} includeMargin /><span>👥 ΚΟΙΝΟ<br />Σκανάρετε &amp; ψηφίστε ❤️</span></div>
      )}


      {/* 14.0.1 · Τα νέα modes (Ταινία κ.λπ.) είναι σχεδιασμένα για πλήρη οθόνη (h-screen): με το pt-16/pb-16 η σελίδα
          γινόταν ψηλότερη από την TV, το βάθρο έπεφτε πάνω στην ψηφοφορία και το ticker έβγαινε έξω. */}
      <div className={`dot-tv-stage flex-1 flex flex-col ${isNew && state.stage !== 0 ? 'p-0' : fullscreen ? 'p-2' : 'p-4 pt-16 pb-16'}`}>
        <div className="mx-auto w-full max-w-[min(96vw,2600px)] flex-1 flex flex-col gap-3">


          <div className="flex-1 flex items-center justify-center">
            {state.stage === 0 && isNew && state.mode === 'deal_movie' ? (
              <TVTrailer state={state} sessionCode={session.sessionCode} showQR={!IS_WATCH} />
            ) : state.stage === 0 && isNew ? (
              <div className="ui-card relative flex w-full max-w-[min(88vw,1700px)] items-center gap-12 overflow-hidden p-12">
                {tvWaitBg && <img key={tvWaitBg} src={tvWaitBg} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35" />}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/20" />
                <div className="relative flex-1 space-y-4 text-left">
                  <div className="ui-tv-eyebrow ui-tv-eyebrow--gold">DEAL OF TEMPATIONS</div>
                  <div className="ui-tv-title ui-tv-title--xl">Αναμονή έναρξης</div>
                  <div className="ui-tv-text">{IS_WATCH ? 'Η βραδιά ξεκινά σε λίγο — μείνετε συντονισμένοι!' : 'Σκανάρετε το QR με το κινητό σας για να μπείτε στο παιχνίδι.'}</div>
                  {/* 31.0.0 · PRESS START: όποια μπαίνει εμφανίζεται σαν 1P/2P… με τη selfie της */}
                  <div className="vg-start">PRESS START</div>
                  {(state.players || []).length > 0 && (
                    <div className="vg-join">
                      {(state.players || []).slice(0, 12).map((p, i) => (
                        <span key={p.id} className="vg-join__p"><b>{i + 1}P</b><Face photo={selfieById(p.id)} name={p.name} size={44} /><span>{p.name}</span></span>
                      ))}
                    </div>
                  )}
                  <HallOfFame code={session.sessionCode} />
                  {!IS_WATCH && <div className="ui-tv-muted">Κωδικός: <b className="ui-tv-num" style={{ color: 'var(--ui-gold)' }}>{session.sessionCode}</b> · Η διοργανώτρια ετοιμάζει το παιχνίδι στο Tablet.</div>}
                </div>
                {!IS_WATCH && <div className="relative shrink-0">
                  <SessionQRCode sessionCode={session.sessionCode} size={300} />
                </div>}
              </div>
            ) : isNew ? (
              <ModeTV state={state} />
            ) : (
              // 24.2.0 · Παλιά παρτίδα (σβησμένη μηχανή): μόνο μήνυμα, το Tablet την αρχειοθετεί.
              <div className="ui-card text-center"><div className="ui-tv-title">📦 Παλιά παρτίδα</div><div className="ui-tv-text">Η διοργανώτρια ετοιμάζει νέα βραδιά DEAL OF TEMPATIONS.</div></div>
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

// 34.1.2 · 🏆 Hall of Fame: οι νικήτριες των προηγούμενων βραδιών, όσο η TV περιμένει την έναρξη.
function HallOfFame({ code }) {
  const [list, setList] = React.useState([]);
  React.useEffect(() => {
    if (!code) return undefined;
    let off = false;
    request('GET', `/api/entities/hall-of-fame/${encodeURIComponent(code)}`).then((r) => { if (!off) setList(r?.list || []); }).catch(() => {});
    return () => { off = true; };
  }, [code]);
  if (!list.length) return null;
  const d = (v) => { const t = new Date(v); return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('el-GR', { day: 'numeric', month: 'short', year: 'numeric' }); };
  return (
    <div className="mvg-tv space-y-3">
      <div className="ui-tv-eyebrow ui-tv-eyebrow--gold mvg-title3d">🏆 HALL OF FAME</div>
      <div className="dx-hof">{list.map((w, i) => (
        <div key={`${w.name}${i}`} className="dx-hof-card mvg-glass" style={{ animationDelay: `${-i * 0.9}s` }}>
          <div style={{ fontSize: 34 }}>👑</div><b className="gx-gold">{w.name}</b>{d(w.date) && <small>{d(w.date)}</small>}
        </div>
      ))}</div>
    </div>
  );
}
