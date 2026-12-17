import ScreenWallpaper from '@/components/shared/ScreenWallpaper';
import { startOutputRouting } from '@/lib/avDevices';
import React from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { getActiveSessionCode, setActiveSessionCode, subscribeActiveSession } from '@/lib/activeSession';
import ComicButton from '@/components/comic/ComicButton';
import SetupScreen from '@/components/tablet/SetupScreen';
const ModeGame = React.lazy(() => import('@/components/modes/ModeGame'));
import { isNewMode } from '@/data/modes/modeRegistry';
import { MOVIE_MODE_ID } from '@/data/gameConfig';
import { ART } from '@/data/brandArt';
const SessionQRCode = React.lazy(() => import('@/components/shared/SessionQRCode'));
import SplashScreen from '@/components/shared/SplashScreen';
const ControlRoom = React.lazy(() => import('@/components/tablet/ControlRoom'));
const NightDirectorHost = React.lazy(() => import('@/components/night/NightDirectorHost'));
import { DockItem } from '@/design/ui';
import LiveCameraControl from '@/components/tablet/LiveCameraControl';
import PrivacyCover from '@/components/shared/PrivacyCover'; // 34.0.0 · PDF #14
import ConnectionHealth from '@/components/tablet/ConnectionHealth';
import VideoControl from '@/components/tablet/VideoControl';
import { VIDEOS_OFF } from '@/data/lightMedia'; // κανένα βίντεο
import RewindControl from '@/components/tablet/RewindControl';
import SafetyLogControl from '@/components/tablet/SafetyLogControl';
import LightsControl from '@/components/tablet/LightsControl';
import ConnectionBanner from '@/components/shared/ConnectionBanner';
import { useSyncTimerAutoFire } from '@/hooks/useSyncTimerAutoFire';
import { assignPins, calculateMostWanted } from '@/lib/gameLogic';
import { championOf } from '@/lib/modeRanking';
import * as CE from '@/lib/campaignEngine'; // 23.3.0 · 9α: σωστά στατιστικά Ταινίας στο αρχείο
import { canAssignVipActivity } from '@/lib/playerIntelligence';
import { appApi, request } from '@/api/apiClient';
import { awardAchievements } from '@/lib/achievements';
import { setGameStopActive } from '@/lib/modeKit';
import { useGameScreen } from '@/lib/gameScreen';

export default function Tablet() {
  useGameScreen('tablet'); // 29.4.0 · εφαρμογή, όχι σελίδα
  React.useEffect(() => { document.body.classList.add('dot-tablet-experience'); return () => document.body.classList.remove('dot-tablet-experience'); }, []); // 26.0.0 · ενιαίο στυλ Tablet
  // Έξοδος ήχου της συσκευής (κάρτα ήχου USB-C / ακουστικά) από τη σελίδα /av-setup.
  React.useEffect(() => startOutputRouting(), []);
  const { session, state, loading, updateState, createSession, deleteSession, refresh, joinByCode } = useGameSession();
  React.useEffect(() => {
    setGameStopActive(!!(state?.stopActive || state?.mg?.stop));
  }, [state?.stopActive, state?.mg?.stop]);

  // Sync με Admin & links: κωδικός στο URL ή η ενεργή συνεδρία του Admin ανοίγει πάντα εδώ.
  const [activeSynced, setActiveSynced] = React.useState(false);
  React.useEffect(() => {
    const codeParam = new URLSearchParams(window.location.search).get('code');
    if (codeParam) {
      Promise.resolve(joinByCode(codeParam.trim().toUpperCase())).finally(() => setActiveSynced(true));
      return undefined;
    }
    let alive = true;
    getActiveSessionCode()
      .then((code) => (alive && code ? joinByCode(code) : null))
      .catch(() => null)
      .finally(() => { if (alive) setActiveSynced(true); });
    const unsub = subscribeActiveSession((code) => joinByCode(code));
    return () => { alive = false; unsub(); };
  }, [joinByCode]);

  // Η βραδιά που δείχνει το Tablet είναι ΠΑΝΤΑ η «ενεργή» για τα κινητά και την TV.
  // (Χωρίς αυτό: αν το Tablet άνοιγε βραδιά από τη μνήμη του ή η ενεργή είχε σβηστεί, τα κινητά πήγαιναν
  // σε άλλη/ανύπαρκτη βραδιά και το Tablet έδειχνε «Δεν είναι συνδεδεμένη».)
  React.useEffect(() => {
    if (!activeSynced || !session?.sessionCode) return;
    setActiveSessionCode(session.sessionCode);
  }, [activeSynced, session?.sessionCode]);

  async function startNewSession(data) {
    const linkedEvent = data.dotEventId
      ? (await appApi.entities.DotEvent.filter({ id: data.dotEventId }, { limit: 1 })).items?.[0]
      : null;
    const created = await createSession({
      ...data,
      event: {
        title: linkedEvent?.title || String(data.mode || 'Game').replace(/_/g, ' ').toUpperCase(),
        sessionCode: data.sessionCode,
        dotEventId: linkedEvent?.id || '',
        createdFrom: 'game-setup',
        guests: [],
      },
    });
    if (linkedEvent) {
      await appApi.entities.DotEvent.update(linkedEvent.id, { gameSessionId: created.id, gameSessionCode: data.sessionCode, status: 'active' });
      const { items: profiles } = await appApi.entities.PlayerIntake.filter({ dotEventId: linkedEvent.id }, { limit: 500 });
      await Promise.all((profiles || []).filter((profile) => profile.approved === true).map((profile) =>
        appApi.entities.PlayerIntake.update(profile.id, { sessionCode: data.sessionCode })
      ));
    }
    setActiveSessionCode(data.sessionCode);
    return created;
  }

  const [showQR, setShowQR] = React.useState(false);
  const [pushPlayers, setPushPlayers] = React.useState([]);
  // Όταν ανοίγει το QR: ποιες παίκτριες έχουν ενεργές ειδοποιήσεις στο κινητό τους.
  React.useEffect(() => {
    if (!showQR || !session?.sessionCode) return;
    request('GET', `/api/push/session/${encodeURIComponent(session.sessionCode)}`).then((r) => setPushPlayers(r?.players || [])).catch(() => {});
  }, [showQR, session?.sessionCode]);
  const [intakeProfiles, setIntakeProfiles] = React.useState([]);
  const [intakeProfilesReady, setIntakeProfilesReady] = React.useState(false);
  const [, setIntakeProfilesError] = React.useState('');
  const [showSplash, setShowSplash] = React.useState(() => !sessionStorage.getItem('dotSplash'));
  const [overlay, setOverlay] = React.useState(null);
  const [moreDock, setMoreDock] = React.useState(false);
  const endingRef = React.useRef(false);

  // Αναίρεση: κρατάμε τα 10 τελευταία snapshots του state.
  const historyRef = React.useRef([]);
  const liveRef = React.useRef(state);

  React.useEffect(() => { liveRef.current = state; }, [state]);

  // Personal answers stay local to the authenticated Tablet; they are never copied into the public session state.
  React.useEffect(() => {
    let active = true;
    if (!session?.id) {
      setIntakeProfiles([]);
      setIntakeProfilesError('');
      setIntakeProfilesReady(true);
      return undefined;
    }
    setIntakeProfilesReady(false);
    setIntakeProfilesError('');
    appApi.entities.PlayerIntake.filter({}, { sort: '-created_date', limit: 500 })
      .then((result) => {
        if (active) {
          setIntakeProfiles(result.items || []);
          setIntakeProfilesError('');
          setIntakeProfilesReady(true);
        }
      })
      .catch((error) => {
        console.error('Private player profile load failed', error);
        if (active) setIntakeProfilesError('Δεν φορτώθηκαν οι ιδιωτικές VIP προτιμήσεις. Ανανεώστε το Tablet πριν ξεκινήσει το παιχνίδι.');
      });
    return () => { active = false; };
  }, [session?.id]);

  const playerProfiles = React.useMemo(() => {
    const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('el-GR');
    return (state?.players || []).map((player) => {
      const intake = intakeProfiles.find((item) =>
        normalize(item.name) === normalize(player.name) ||
        normalize(item.legalName) === normalize(player.name) ||
        normalize(item.displayName) === normalize(player.name) ||
        normalize(item.vipProfile?.displayName) === normalize(player.name)
      );
      return {
        playerId: player.id,
        name: player.name,
        vipProfile: intake?.vipProfile || null,
      };
    }).filter((profile) => profile.vipProfile?.answers);
  }, [state?.players, intakeProfiles]);


  const trackedUpdate = React.useCallback(async (patch) => {
    if (liveRef.current) historyRef.current = [...historyRef.current.slice(-9), liveRef.current];
    await updateState(patch);
  }, [updateState]);

  useSyncTimerAutoFire(state, updateState);

  function collectAwards() {
    const awards = [];
    const roster = state.players || [];
    if (state.mode === 'pajama') {
      const scores = state.pajama?.scores || {};
      const top = [...roster].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))[0];
      if (top) awards.push({ conditionId: 'pajama_top_score', playerName: top.name });
      const saboteur = roster.find((p) => p.id === state.pajama?.saboteurId);
      if (saboteur) awards.push({ conditionId: 'pajama_saboteur', playerName: saboteur.name });
    } else if (state.mode === 'classic') {
      const top = [...roster].sort((a, b) => (b.bounty || 0) - (a.bounty || 0))[0];
      if (top) awards.push({ conditionId: 'classic_highest_bounty', playerName: top.name });
    } else {
      const winningTeam = state.mode === 'marathon'
        ? ((state.teamAlpha?.loot || 0) >= (state.teamBeta?.loot || 0) ? 'alpha' : 'beta')
        : ((state.teamA?.points || 0) >= (state.teamB?.points || 0) ? 'A' : 'B');
      roster.filter((p) => p.team === winningTeam)
        .forEach((p) => awards.push({ conditionId: 'winning_team', playerName: p.name }));
    }
    return awards;
  }

  async function archiveAndDelete() {
    if (!session || !state) {
      try { await deleteSession(); }
      catch (error) {
        console.error('Session deletion failed', error);
        window.alert('Η διαγραφή της συνεδρίας απέτυχε. Η συνεδρία παραμένει αποθηκευμένη.');
      }
      return;
    }
    if (endingRef.current) return;
    endingRef.current = true;
    try {
      const playerNames = (state.players || []).map((p) => p.name);
      let winner = '';
      if (state.mode === 'marathon') {
        winner = (state.teamAlpha?.loot || 0) >= (state.teamBeta?.loot || 0) ? 'Team Alpha' : 'Team Beta';
      } else if (state.mode === 'arrest_heist') {
        // Ίδια νικήτρια με τη στέψη της TV: όποια ομάδα άνοιξε το χρηματοκιβώτιο, αλλιώς οι πόντοι.
        const team = state.grandHeist?.winner || ((state.teamA?.points || 0) >= (state.teamB?.points || 0) ? 'A' : 'B');
        winner = team === 'A' ? 'Team Alpha' : 'Team Beta';
      } else if (isNewMode(state.mode)) {
        winner = championOf(state.players || [], state.mg || {})?.player?.name || '';
      } else if (state.mode === 'pajama') {
        const scores = state.pajama?.scores || {};
        winner = [...(state.players || [])].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0))[0]?.name || '';
      } else {
        // Classic: η πιο καταζητούμενη (αυτή στέφεται στο Φινάλε).
        winner = calculateMostWanted(state.players || [])?.name || '';
      }
      const stats = {};
      (state.players || []).forEach((p) => {
        const mcg = state.mg?.cg; // 23.3.0 · Upgrade 2.0 / 9α: η Ταινία κρατά τα στατιστικά της στο mg.cg
        stats[p.name] = isNewMode(state.mode) && mcg
          ? { points: CE.finalScore(mcg, p.id), loot: CE.statsOf(mcg, p.id).loot, tokens: CE.statsOf(mcg, p.id).tokens, zones: CE.statsOf(mcg, p.id).zones, penalties: 0, team: '',
            mvp: Object.values(mcg.mvps || {}).filter((id) => id === p.id).length, actWins: Object.values(mcg.conquered || {}).filter((c) => c?.winner === p.id).length }
          : isNewMode(state.mode)
          ? { points: (state.mg?.scores || {})[p.id] || 0, penalties: 0, tokens: (state.mg?.tokens || {})[p.id] || 0, team: '' }
          : state.mode === 'pajama'
          ? {
            points: state.pajama?.scores?.[p.id] || 0,
            penalties: state.pajama?.fails?.[p.id] || 0,
            tokens: 0,
            team: state.pajama?.teams?.[p.id] || '',
          }
          : { bounty: p.bounty || 0, penalties: p.penaltyStep || 0, tokens: p.tokens || 0, team: p.team || '' };
      });
      const confessions = (state.history || [])
        .filter((e) => ['truth', 'dare', 'confession'].includes(e.type))
        .map((e) => ({ playerName: e.playerName || e.player || 'Unknown', text: e.text || e.description || e.message || '', type: e.type === 'dare' ? 'dare' : 'truth' }))
        .filter((c) => c.text);
      const highlights = (state.history || [])
        .filter((e) => ['bomb_exploded', 'bomb_timeout', 'midnight_pact', 'warrant', 'trial_verdict', 'plot_twist', 'arrest', 'heist', 'glitch'].includes(e.type))
        .map((e) => e.description || e.message || e.text || e.type)
        .slice(0, 10);
      if (state.mg?.cg) highlights.push(...CE.movieRecap(state.mg.cg, state.players || []).highlights); // 23.3.0 · 9β: στιγμές της Ταινίας στο αρχείο
      await appApi.functions.invoke('archiveSession', {
        sessionCode: session.sessionCode,
        mode: state.mode,
        winner,
        playerNames,
        stats,
        confessions,
        highlights,
        showScenes: state.showMode?.sceneHistory || [],
        episodeSchedule: state.night?.program || [],
        eventHistory: state.history || [],
      });
    } catch (e) {
      console.error('Archive failed', e);
      window.alert('Η αρχειοθέτηση απέτυχε. Η συνεδρία διατηρήθηκε και δεν διαγράφηκε. Έλεγξε τη σύνδεση και δοκίμασε ξανά.');
      endingRef.current = false;
      return;
    }
    try {
      await awardAchievements(session.sessionCode, collectAwards());
    } catch (e) {
      console.error('Achievement save failed', e);
    }
    try {
      await deleteSession();
    } catch (e) {
      console.error('Session deletion failed after archive', e);
      window.alert('Η αρχειοθέτηση ολοκληρώθηκε, αλλά η διαγραφή της ενεργής συνεδρίας απέτυχε. Η συνεδρία παραμένει διαθέσιμη.');
      endingRef.current = false;
      return;
    }
    endingRef.current = false;
  }


  React.useEffect(() => {
    if (!session || !state?.gameStartedAt || state.gameTimeExpired) return undefined;
    const checkDuration = () => {
      const pausedMs = Math.max(0, Number(state.gamePausedMs || 0));
      const pausedNow = state.gamePausedAt ? Date.now() - state.gamePausedAt : 0;
      const elapsed = Date.now() - state.gameStartedAt - pausedMs - pausedNow;
      const durationMs = Math.max(1, Number(state.gameDurationMinutes) || 300) * 60000;
      if (elapsed >= durationMs) {
        trackedUpdate({ gameTimeExpired: true, stopActive: true, gamePausedAt: state.gamePausedAt || Date.now() });
      }
    };
    checkDuration();
    const timerId = setInterval(checkDuration, 1000);
    return () => clearInterval(timerId);
  }, [session?.id, state?.gameStartedAt, state?.gameDurationMinutes, state?.gamePausedMs, state?.gamePausedAt, state?.gameTimeExpired, trackedUpdate]);

  if (showSplash) {
    return <SplashScreen onComplete={() => { setShowSplash(false); sessionStorage.setItem('dotSplash', '1'); }} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen comic-dots flex items-center justify-center">
        <div className="font-heading text-4xl comic-pulse text-primary">ΦΟΡΤΩΣΗ...</div>
      </div>
    );
  }

  if (!session || !state) {
    return <SetupScreen onStart={startNewSession} />;
  }

  const displayState = { ...state, sessionCode: session.sessionCode };

  async function startPersonalizedSurprise(profile) {
    const answers = profile.vipProfile?.answers || {};
    if (answers.activeParticipation === 'no' || answers.activityPreferences?.surprises !== 'yes' || answers.unexpectedChallenge === 'no') return;
    if (!canAssignVipActivity({ playerProfiles, playerProfilesReady: intakeProfilesReady }, profile, { activityType: 'surprises', activityLabel: 'προσωπικές εκπλήξεις' })) return;
    const sceneId = Date.now();
    const showMode = state.showMode || {};
    await trackedUpdate({
      showMode: {
        ...showMode,
        reveal: { active: true, title: `ΜΥΣΤΙΚΗ ΕΚΠΛΗΞΗ · ${profile.name}`, content: '', phase: 'buildup', timestamp: sceneId },
        sceneHistory: [...(showMode.sceneHistory || []), { id: sceneId, type: 'personalized_surprise', title: `ΜΥΣΤΙΚΗ ΕΚΠΛΗΞΗ · ${profile.name}`, phase: 'buildup', timestamp: sceneId }].slice(-100),
      },
    });
  }

  async function cancelPersonalizedSurprise() {
    const showMode = state.showMode || {};
    const sceneId = showMode.reveal?.timestamp;
    await trackedUpdate({
      showMode: {
        ...showMode,
        reveal: null,
        sceneHistory: (showMode.sceneHistory || []).filter((scene) => !(scene.id === sceneId && scene.type === 'personalized_surprise' && scene.phase === 'buildup')),
      },
    });
  }

  async function revealPersonalizedSurprise(profile) {
    const answers = profile.vipProfile?.answers || {};
    const wish = String(answers.surpriseWish || '').trim();
    if (!wish || answers.activeParticipation === 'no' || answers.activityPreferences?.surprises !== 'yes' || answers.unexpectedChallenge === 'no') return;
    const showMode = state.showMode || {};
    const sceneId = showMode.reveal?.timestamp;
    const revealedAt = Date.now();
    const sceneHistory = [...(showMode.sceneHistory || [])];
    const sceneIndex = sceneHistory.findIndex((scene) => scene.id === sceneId);
    if (sceneIndex >= 0) sceneHistory[sceneIndex] = { ...sceneHistory[sceneIndex], content: wish, phase: 'reveal', revealedAt };
    await trackedUpdate({
      showMode: {
        ...showMode,
        reveal: { active: true, title: `ΜΥΣΤΙΚΗ ΕΚΠΛΗΞΗ · ${profile.name}`, content: wish, phase: 'reveal', timestamp: revealedAt },
        sceneHistory,
      },
      history: [
        { type: 'personalized_surprise', player: profile.name, detail: 'Αποκαλύφθηκε προσωπική έκπληξη από τη VIP φόρμα', timestamp: Date.now() },
        ...(state.history || []),
      ],
    });
  }

  function renderProductionControls() {
    return (
      <>
        {/* 10.5.0: μπροστά TV, Συνδέσεις, Βίντεο. 2η οθόνη, Κάμερα και Κέντρο ελέγχου στο «⋯ Περισσότερα». */}
        <DockItem order={0} fallbackClassName="fixed bottom-36 left-3 z-[65]">
          <a href={`/tv?code=${encodeURIComponent(session.sessionCode)}`} target="_blank" rel="noreferrer" className="ui-btn">📺 TV ↗</a>
          {/* 34.0.0 · PDF #14: ένα πάτημα, πάντα ορατό — κρύβει αμέσως ονόματα, σκορ, μυστικά και κάμερες σε όλες τις οθόνες */}
          <button type="button" className="ui-btn" onClick={() => trackedUpdate({ privacy: !state?.privacy })}>🔒 Απόρρητο</button>
        </DockItem>
        <PrivacyCover on={!!state?.privacy} onOff={() => trackedUpdate({ privacy: false })} />
        <DockItem order={0} fallbackClassName="fixed bottom-36 left-3 z-[65]">
          {moreDock && <a href={`/tv?code=${encodeURIComponent(session.sessionCode)}&view=scores`} target="_blank" rel="noreferrer" className="ui-btn" title="Δεύτερη οθόνη: μεγάλη κατάταξη">🖥️ 2η οθόνη ↗</a>}
        </DockItem>
        {(moreDock || state?.camera?.live || state?.cameras?.length > 0) && <LiveCameraControl sessionCode={session.sessionCode} camera={state?.camera} cameras={state?.cameras || []} updateState={trackedUpdate} places={state?.villa?.rooms?.length ? state.villa.rooms : undefined} />}
        <ConnectionHealth sessionCode={session.sessionCode} players={state?.players || []} />
        {/* 16.1.1 · Βίντεο & Φώτα στο «⋯ Περισσότερα» (η κάτω μπάρα δεν χωρούσε στο Tablet) */}
        {!VIDEOS_OFF && (moreDock || (state?.showCue && !state.showCue.stop)) && <VideoControl state={displayState} updateState={trackedUpdate} />}
        {moreDock && <LightsControl state={displayState} updateState={trackedUpdate} sessionCode={session.sessionCode} />}
        {moreDock && <RewindControl sessionCode={session.sessionCode} />}
        {moreDock && <SafetyLogControl sessionCode={session.sessionCode} />}
        <ConnectionBanner />
        <DockItem order={5} fallbackClassName="fixed bottom-24 right-3 z-[65]">
          {moreDock && <button type="button" onClick={() => setOverlay('controlroom')} className="ui-btn ui-btn--primary">🎛️ Κέντρο ελέγχου</button>}
          <button type="button" onClick={() => setMoreDock((v) => !v)} className="ui-btn" aria-expanded={moreDock}>{moreDock ? '✕ Λιγότερα' : '⋯ Περισσότερα'}</button>
        </DockItem>
        {overlay === 'controlroom' && (
          <ControlRoom
            state={displayState}
            updateState={trackedUpdate}
            playerProfiles={playerProfiles}
            playerProfilesReady={intakeProfilesReady}
            onStartSurprise={startPersonalizedSurprise}
            onRevealSurprise={revealPersonalizedSurprise}
            onCancelSurprise={cancelPersonalizedSurprise}
            onOpen={(key) => key === 'intro' ? handleIntro() : setOverlay(key)}
            onRefresh={refresh}
            onEndGame={() => { setOverlay(null); archiveAndDelete(); }}
            onClose={() => setOverlay(null)}
          />
        )}
      </>
    );
  }

  if (state.mode === MOVIE_MODE_ID) { // 24.2.0 · παίζεται μόνο το DEAL OF TEMPATIONS
    return (
      <>
        <ModeGame state={displayState} sessionCode={session.sessionCode} updateState={trackedUpdate} onEnd={archiveAndDelete} onQR={() => setShowQR(true)} playerProfiles={playerProfiles} playerProfilesReady={intakeProfilesReady} />
        <NightDirectorHost state={displayState} updateState={trackedUpdate} />
        {renderProductionControls()}
        {renderQR()}
      </>
    );
  }

  // Παύση βασικού παιχνιδιού.



  // Διακόπτης «Χωρίς PIN»: σβήνει τους PIN (pin: null) ή δίνει καινούργιους. Ο server ήδη δέχεται παίκτριες χωρίς PIN.
  async function setPinsEnabled(enabled) {
    const players = state?.players || [];
    if (!players.length) return;
    if (!enabled && !window.confirm('Χωρίς PIN: όποια σκανάρει το QR μπορεί να πατήσει οποιοδήποτε όνομα και να δει τις κρυφές αποστολές του. Να συνεχίσω;')) return;
    await trackedUpdate({ players: enabled ? assignPins(players) : players.map((p) => ({ ...p, pin: null })) });
  }

  function renderQR() {
    if (!showQR) return null;
    const pushOn = new Set(pushPlayers);
    const pinsOn = (state?.players || []).some((p) => p.pin);
    return (
      <div className="fixed inset-0 z-[100] bg-background/70 flex items-center justify-center p-4" onClick={() => setShowQR(false)}>
        <div onClick={(e) => e.stopPropagation()} className="max-w-sm w-full">
          <SessionQRCode sessionCode={session.sessionCode} size={240} />
          {(state?.players || []).some((p) => p.pin) && (
            <div className="mt-3 rounded-2xl bg-[color:var(--pg-141117,#141117)] p-3 text-white">
              <div className="mb-1 text-[13px] font-semibold text-white/60">🔑 Προσωπικοί PIN — δώσε σε κάθε παίκτρια τον δικό της</div>
              {(state.players || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between border-b border-white/10 py-1.5 text-[15px] last:border-0">
                  <span>{p.name} <span title={pushOn.has(p.id) ? 'Ειδοποιήσεις ενεργές' : 'Χωρίς ειδοποιήσεις'}>{pushOn.has(p.id) ? '🔔' : '🔕'}</span></span><b className="tabular-nums tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]">{p.pin || '—'}</b>
                </div>
              ))}
            </div>
          )}
          {(state?.players || []).length > 0 && (
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[color:var(--pg-141117,#141117)] px-4 py-3 text-white">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold">Χωρίς PIN</span>
                <span className="block text-[12px] text-white/55">{pinsOn ? 'Οι παίκτριες μπαίνουν με όνομα + PIN.' : 'Μπαίνουν μόνο με το όνομα. Τα μυστικά δεν είναι προστατευμένα.'}</span>
              </span>
              <input type="checkbox" role="switch" className="h-6 w-11 shrink-0 accent-[color:var(--pg-e8c26b,#E8C26B)]" checked={!pinsOn} onChange={(e) => setPinsEnabled(!e.target.checked)} aria-label="Χωρίς PIN" />
            </label>
          )}
          <ComicButton variant="red" size="md" onClick={() => setShowQR(false)} className="w-full mt-3">
            ✕ ΚΛΕΙΣΙΜΟ
          </ComicButton>
        </div>
      </div>
    );
  }

  async function handleIntro() {
    await trackedUpdate({ intro: { active: true, startedAt: Date.now() } });
  }

  // 24.2.0 · Οι παλιές μηχανές (Κλασική, Σύλληψη & Ληστεία, Μαραθώνιος, Πιτζάμες) σβήστηκαν: μια παλιά παρτίδα
  // δεν παίζεται πια, μόνο αρχειοθετείται (τα στατιστικά της μένουν στις «Παρτίδες» του Admin).
  return (
    <div className="ui-page ui-page--center">
      <ScreenWallpaper src={ART.wallpaperTablet} />
      <div className="ui-stack max-w-lg text-center">
        <div className="ui-title">📦 Παλιά παρτίδα</div>
        <p className="ui-subtitle">Η παρτίδα <b>{session.sessionCode}</b> είναι από παλιό παιχνίδι που δεν υπάρχει πια. Αρχειοθέτησέ τη για να ξεκινήσεις νέα βραδιά DEAL OF TEMPATIONS.</p>
        <ComicButton variant="yellow" size="lg" onClick={() => archiveAndDelete()}>ΑΡΧΕΙΟΘΕΤΗΣΗ & ΝΕΑ ΒΡΑΔΙΑ</ComicButton>
      </div>
    </div>
  );
}