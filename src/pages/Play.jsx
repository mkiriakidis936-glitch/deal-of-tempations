import {Console365} from '@/experience365/Live';
import {active,Live} from '@/factory/Show';
import { DeskInbox } from '@/desk/cast'; // 19.0.0
import {Tower} from '@/tower/LazyTower'; // 25.0.0 · φορτώνει μόνο όταν παίζεται
import ScreenWallpaper from '@/components/shared/ScreenWallpaper';
import PrefetchBadge from '@/components/shared/PrefetchBadge'; // 26.1.0
import SoundUnlock from '@/components/shared/SoundUnlock';
import ModeMobile from '@/components/modes/ModeMobile';
import PrivacyCover from '@/components/shared/PrivacyCover'; // 34.0.0 · PDF #14
import { MOVIE_MODE_ID } from '@/data/gameConfig';
import { ART } from '@/data/brandArt';
import React, { useRef, useState } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { request, setPlayerPin } from '@/api/apiClient';
import { getActiveSessionCode, subscribeActiveSession, pinnedCode } from '@/lib/activeSession';
import PlayEntry from '@/components/play/PlayEntry'; // 8.1.0
import ConnectionBanner from '@/components/shared/ConnectionBanner';
import { keepTrying } from '@/lib/recovery'; // 28.0.0
import { testFresh } from '@/lib/nightTest'; // 28.0.0
import { phoneArt } from '@/lib/movieArt'; // 23.2.0
import { Page, Header, Card, Button, List, Row, Badge, SafetyBar } from '@/design/ui';
import { useAudioSync } from '@/hooks/useAudioSync';
import { getPlayerColor } from '@/components/shared/BoardView';
import WaitingRoom from '@/components/play/WaitingRoom';
import { Remote3D } from '@/components/three/Scene3D'; // 13.1.0
import { useGameScreen } from '@/lib/gameScreen';

function PlayInner() {
  const { session, state, loading, updateState: saveState, refresh, joinByCode, lastJoinOffline } = useGameSession({ autoLoad: false });
  const [identity,setIdentity] = useState(null);
  const selectedPlayerId=identity?.code===session?.sessionCode ? identity?.id||null : null;
  const setSelectedPlayerId=id=>setIdentity(id ? {code:session?.sessionCode,id}:null);
  const pinned=useRef(pinnedCode());
  const [pinFor, setPinFor] = useState(null); // παίκτρια που περιμένει PIN
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);
  const updateState = React.useCallback((patch) => saveState(patch, { playerId: selectedPlayerId }), [saveState, selectedPlayerId]);
  const [autoJoinTried, setAutoJoinTried] = useState(false);

  useAudioSync(state);

  React.useEffect(() => {
    const body = document.body;
    body.classList.add('dot-mobile-experience');
    return () => {
      body.classList.remove('dot-mobile-experience');
    };
  }, []);

  const restoredRef = useRef(false);
  const prevTurnRef = useRef(false);
  const currentCodeRef = useRef(null);

  const [endedCode, setEndedCode] = useState('');
  React.useEffect(()=>{
    restoredRef.current = false;
    setPinFor(null); setPin(''); setPinError(''); setPinBusy(false);
    setIdentity(null);
  },[session?.sessionCode]);
  React.useEffect(() => {
    if (!session?.sessionCode && currentCodeRef.current && !loading) setEndedCode(currentCodeRef.current);
    if (session?.sessionCode) setEndedCode('');
    currentCodeRef.current = session?.sessionCode || null;
  }, [session?.sessionCode, loading]);

  // Κάθε επιλεγμένη παίκτρια στέλνει heartbeat· η παρουσία λήγει αυτόματα 45″ μετά την τελευταία επαφή.
  React.useEffect(() => {
    if (!session?.sessionCode || !selectedPlayerId) return undefined;
    const heartbeat = () => {
      request('POST', '/api/entities/player-presence', {
        sessionCode: session.sessionCode,
        playerId: selectedPlayerId,
      }).catch(() => {});
    };
    heartbeat();
    window.addEventListener('online',heartbeat);
    window.addEventListener('pageshow',heartbeat);
    const timer = window.setInterval(heartbeat, 15000);
    return () => {window.clearInterval(timer);window.removeEventListener('online',heartbeat);window.removeEventListener('pageshow',heartbeat);};
  }, [session?.sessionCode, selectedPlayerId]);

  // 28.0.0 · ✅ Τεστ πριν τη βραδιά: δόνηση, σύντομο μήνυμα και απάντηση στο Tablet.
  const testSeenRef = useRef(state?.testPing?.at || 0);
  React.useEffect(() => {
    const ping = state?.testPing;
    if (!ping?.at || ping.at === testSeenRef.current) return;
    testSeenRef.current = ping.at;
    if (!session?.sessionCode || !selectedPlayerId || !testFresh(ping)) return;
    try { navigator.vibrate?.([80, 60, 80]); } catch { /* */ }
    request('POST', '/api/entities/test-ack', { sessionCode: session.sessionCode, at: ping.at, who: selectedPlayerId }).catch(() => {});
    try {
      const el = document.createElement('div');
      el.setAttribute('role', 'status');
      el.textContent = '✅ Τεστ: το κινητό σου είναι συνδεδεμένο!';
      el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 14px);transform:translateX(-50%);z-index:300;background:#0B1A10;color:#7CF29C;border:2px solid #30D158;border-radius:999px;padding:10px 18px;font-weight:800;font-size:15px;box-shadow:0 10px 30px rgba(0,0,0,.5)';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3500);
    } catch { /* */ }
  }, [state?.testPing?.at, session?.sessionCode, selectedPlayerId]);

  // Επανασύνδεση: θυμάται την παίκτρια μετά από refresh/κλείσιμο του κινητού.
  React.useEffect(() => {
    if (restoredRef.current || !session?.sessionCode || !state?.players?.length) return;
    restoredRef.current = true;
    const saved = localStorage.getItem(`dot_player_${session.sessionCode}`);
    const savedPlayer = state.players.find((p) => p.id === saved);
    const hasStoredPin = (() => { try { return !!localStorage.getItem(`dot_pin_${session.sessionCode.toUpperCase()}`); } catch { return false; } })();
    if (savedPlayer && (!savedPlayer.hasPin || hasStoredPin)) {
      setSelectedPlayerId(saved);
      joinByCode(session.sessionCode, saved);
    }
  }, [session?.sessionCode, state?.players]);

  // Δόνηση όταν έρχεται η σειρά της.
  React.useEffect(() => {
    const turnId = state?.tower?.player ?? state?.players?.[state?.currentPlayerIndex ?? 0]?.id;
    const mine = !!selectedPlayerId && turnId === selectedPlayerId;
    if (mine && !prevTurnRef.current && navigator.vibrate) navigator.vibrate([150, 80, 150]);
    prevTurnRef.current = mine;
  }, [selectedPlayerId, state?.players, state?.currentPlayerIndex, state?.tower?.player]);

  function selectPlayer(id) {
    const player = state?.players?.find((p) => p.id === id);
    // Με PIN: πρώτα ο προσωπικός κωδικός (τον δίνει η διοργανώτρια από το Tablet).
    if (player?.hasPin) { setPinFor(player); setPin(''); setPinError(''); return; }
    setSelectedPlayerId(id);
    if (session?.sessionCode) {
      localStorage.setItem(`dot_player_${session.sessionCode}`, id);
      joinByCode(session.sessionCode, id);
    }
  }

  async function submitPin() {
    if (!pinFor || !session?.sessionCode || pin.length !== 4) return;
    setPinBusy(true);
    setPinError('');
    setPlayerPin(session.sessionCode, pin);
    const ok = await joinByCode(session.sessionCode, pinFor.id);
    setPinBusy(false);
    if (!ok) { setPlayerPin(session.sessionCode, ''); setPinError('Λάθος PIN. Ζήτα τον σωστό από τη διοργανώτρια.'); return; }
    localStorage.setItem(`dot_player_${session.sessionCode}`, pinFor.id);
    setSelectedPlayerId(pinFor.id);
    setPinFor(null);
  }

  // Επανασύνδεση μετά από refresh/crash: URL κωδικός ή η ενεργή συνεδρία του Admin/Tablet.
  const joinStopRef = React.useRef(null);
  React.useEffect(() => () => joinStopRef.current?.(), []); // σταματά τις επαναλήψεις μόνο όταν κλείσει η σελίδα
  React.useEffect(() => {
    if (autoJoinTried || session) return;
    setAutoJoinTried(true);
    const code = new URLSearchParams(window.location.search).get('code');
    // 28.0.0 · Αν ο server δεν απαντά (επανεκκίνηση/κομμένο WiFi), ξαναδοκιμάζει μόνο του μέχρι να μπει.
    joinStopRef.current = keepTrying(async () => {
      if (currentCodeRef.current) return true;
      const target = code ? code.toUpperCase() : await getActiveSessionCode({ strict: true, real: true }); // 11.2.0 · τα κινητά δεν μπαίνουν ποτέ μόνα τους στην πρόβα
      if (!target) return true; // δεν παίζεται βραδιά: μένει στη φόρμα κωδικού
      if (currentCodeRef.current) return true;
      const ok = await joinByCode(target);
      return ok || !lastJoinOffline(); // ξαναδοκιμάζει ΜΟΝΟ όταν δεν απάντησε ο server
    });
  }, [autoJoinTried, session, joinByCode, lastJoinOffline]);

  // Αν ο Game Master αλλάξει συνεδρία, ακολουθεί και το κινητό.
  React.useEffect(() => subscribeActiveSession((code) => {
    if (pinned.current) return;
    if (code !== (currentCodeRef.current || '')) {
      joinStopRef.current?.();
      setAutoJoinTried(true);
      joinByCode(code);
    }
  }, { real: true }), [joinByCode]);

  if (loading) {
    return (
      <Page center>
        <div className="flex flex-col items-center gap-4">
          <img src={ART.emblem || '/icons/icon-192.png'} alt="" className="h-20 w-20 rounded-[22px]" />
          <div className="ui-subtitle">Σύνδεση…</div>
        </div>
      </Page>
    );
  }

  if ((!session || !state) && endedCode) {
    return (
      <Page center>
        <div className="flex justify-center"><img src={ART.emblem || '/icons/icon-192.png'} alt="" className="h-20 w-20 rounded-[22px]" /></div>
        <Header eyebrow="Τέλος βραδιάς" title="Το παιχνίδι ολοκληρώθηκε" gold subtitle="Ευχαριστούμε που έπαιξες! Τα αποτελέσματα φαίνονται στην κεντρική οθόνη." />
        <Button variant="primary" block onClick={() => window.location.assign('/play')}>Σύνδεση σε νέο παιχνίδι</Button>
      </Page>
    );
  }

  if (!session || !state) {
    return <PlayEntry onJoin={async (code) => {
      const ok = await joinByCode(code);
      if(ok){ pinned.current = code; window.history.replaceState(null,'','/play?code='+encodeURIComponent(code)); }
      return ok;
    }} loading={loading} />; // 8.1.0
  }

  if (state.stage === 0) {
    return <><PrivacyCover on={!!state.privacy} /><WaitingRoom sessionCode={session.sessionCode} state={state} /></>;
  }

  const myPlayer = state.players?.find((p) => p.id === selectedPlayerId);
  const inbox = myPlayer ? <><Console365 screen="phone" update={updateState} code={session.sessionCode} playerId={myPlayer.id} sessionState={state}/><DeskInbox state={state} sessionCode={session.sessionCode} pid={myPlayer.id} /></> : null; // 19.0.0 · Director's Desk

  if(myPlayer&&active(state,'phone'))return <>{inbox}<ConnectionBanner/><Live state={state} screen="phone" me={myPlayer.id} update={updateState}/>
    <SafetyBar safeWord={state.safetyProfile?.safeWord} onStop={()=>updateState({mg:{stop:true,stopAt:Date.now(),stopBy:myPlayer.id}})}/></>;
  if(state.tower&&myPlayer)return <>{inbox}<ConnectionBanner/><PrivacyCover on={!!state.privacy}/><Tower screen="phone" state={state} me={myPlayer.id} update={updateState} change={()=>{localStorage.removeItem('dot_player_'+session.sessionCode);setSelectedPlayerId(null);joinByCode(session.sessionCode)}}/></>;
  if (state.mode === MOVIE_MODE_ID && myPlayer) { // 24.2.0 · παίζεται μόνο το DEAL OF TEMPATIONS
    return (
      <>
      {inbox}
      <ConnectionBanner />
      <PrivacyCover on={!!state.privacy} />
      <Remote3D value={state.fx3d} />
      <PrefetchBadge prefetch={state.prefetch} screen="play" /> {/* 26.1.0 */}
      <ModeMobile key={session.id+myPlayer.id} refresh={refresh}
        state={state}
        me={myPlayer}
        updateState={updateState}
        sessionCode={session.sessionCode}
        onChangePlayer={() => {
          setSelectedPlayerId(null);
          if (session?.sessionCode) {
            localStorage.removeItem(`dot_player_${session.sessionCode}`);
            joinByCode(session.sessionCode);
          }
        }}
      />
      </>
    );
  }


  if (!selectedPlayerId && pinFor) {
    return (
      <Page center>
        {phoneArt('s232_m_pin') && <img src={phoneArt('s232_m_pin')} alt="" className="mx-auto mb-3 max-h-56 w-full max-w-md rounded-3xl object-cover" />}{/* 23.2.0 */}
        <Header eyebrow="DEAL OF TEMPATIONS" title={`Γεια σου, ${pinFor.name}`} subtitle="Γράψε τον προσωπικό σου PIN (4 ψηφία). Τον δίνει η διοργανώτρια — έτσι κανείς άλλος δεν βλέπει τις μυστικές σου αποστολές." right={<Badge tone="gold">{session.sessionCode}</Badge>} />
        <Card>
          <input inputMode="numeric" autoFocus maxLength={4} value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setPinError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') submitPin(); }} aria-label="PIN" placeholder="••••"
            className="ui-input ui-input--code w-full text-center" />
          {pinError && <div role="alert" className="mt-2 text-center text-sm text-[#FF6961]">{pinError}</div>}
          <div className="mt-3 grid gap-2">
            <Button variant="primary" block disabled={pin.length !== 4 || pinBusy} onClick={submitPin}>{pinBusy ? 'Έλεγχος…' : 'Είσοδος'}</Button>
            <Button block onClick={() => setPinFor(null)}>← Άλλο όνομα</Button>
          </div>
        </Card>
      </Page>
    );
  }

  if (!selectedPlayerId) {
    return (
      <Page>
        <Header eyebrow="DEAL OF TEMPATIONS" title="Ποια είσαι;" subtitle="Διάλεξε το όνομά σου για να μπεις στο παιχνίδι." right={<Badge tone="gold">{session.sessionCode}</Badge>} />
        <List>
          {state.players?.map((p) => (
            <Row
              key={p.id}
              onClick={() => selectPlayer(p.id)}
              left={<span className="ui-avatar" style={{ width: 40, height: 40, fontSize: 17, background: getPlayerColor(p.id), color: '#fff' }}>{p.name?.charAt(0)?.toUpperCase()}</span>}
              title={p.name}
              value="›"
            />
          ))}
        </List>
        {!state.players?.length && <Card>{phoneArt('s232_m_noplayers') && <img src={phoneArt('s232_m_noplayers')} alt="" className="mb-3 max-h-56 w-full rounded-2xl object-cover" />}<div className="ui-subtitle text-center">Δεν έχουν προστεθεί ακόμα παίκτριες.</div></Card>}
      </Page>
    );
  }

  // 24.2.0 · Οι παλιές μηχανές σβήστηκαν: σε παλιά παρτίδα το κινητό δείχνει μόνο μήνυμα.
  return (
    <Page center>
      <ConnectionBanner />
      <Header eyebrow="DEAL OF TEMPATIONS" title="📦 Παλιά παρτίδα" subtitle="Αυτή η παρτίδα είναι από παλιό παιχνίδι. Περίμενε τη διοργανώτρια να ανοίξει νέα βραδιά και σκάναρε ξανά το QR." right={<Badge tone="gold">{session.sessionCode}</Badge>} />
    </Page>
  );
}


// Wallpaper κινητού (Admin → Βιβλιοθήκη πολυμέσων): ξεχωριστό στρώμα πίσω από όλες τις οθόνες του /play.
export default function Play() {
  useGameScreen('phone'); // 29.4.0 · εφαρμογή, όχι σελίδα
  return (
    <>
      <ScreenWallpaper src={ART.wallpaperPhone} />
      <SoundUnlock />
      <PlayInner />
    </>
  );
}
