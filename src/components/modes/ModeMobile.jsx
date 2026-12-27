import { sessionNow } from '@/lib/sessionClock';
import NotifyOnboarding from '@/components/play/NotifyOnboarding';
import { turnPid as turnPidMB } from '@/lib/movieBoardEngine'; // 31.0.0
import SelfieCard, { useSelfieUpload } from '@/components/play/SelfieCard';
import ReactionBar from '@/components/play/ReactionBar';
import { PauseButton } from '@/v24/Phone'; // 24.0.0
import { setErrorContext } from '@/lib/reportError'; // 25.0.0
import BetCard from '@/components/play/BetCard';
import GiftPrefsCard from '@/components/play/GiftPrefsCard'; // 20.0.0
import { selfieById } from '@/lib/selfies';
import { movieArt } from '@/lib/movieArt'; // 23.0.0 · φωτογραφία αποστολής
import { useModesContentRev } from '@/lib/modesContentStore';
import React, { useEffect, useRef, useState } from 'react';
import GameCard from '@/components/shared/GameCard';
import CampaignMobile from '@/components/modes/CampaignMobile';
import KickoffPhone from '@/components/play/KickoffPhone'; // 21.1.0 · τα v21 στην κορυφή του κινητού
import ContGamePhone from '@/components/play/ContGamePhone';
import V21CardPhone from '@/components/play/V21CardPhone';
import DigitalPhone from '@/components/play/DigitalPhone';
import { kickTvVisible } from '@/components/modes/KickoffShows';
import { cgameVisible } from '@/lib/continentGames';
import { vcardVisible } from '@/lib/v21Cards';
import { dgameVisible } from '@/lib/digitalGames';
import { ranking as cgRanking, statsOf as cgStatsOf } from '@/lib/campaignEngine';
import { wearText } from '@/components/tablet/StoryConsole'; // 34.0.0 · ίδια φράση κατάστασης με το Tablet
import { modeMeta } from '@/data/modes/modeRegistry';
import { consentPending } from '@/lib/consent';
import { ConsentMobile } from '@/components/modes/ConsentCheckIn';
import ModeArt from '@/components/modes/ModeArt';
import { IntroPhoneArt } from '@/components/shared/ScreenArt'; // 23.3.5
import { BriefingMobile, PlayerDashboard, briefingPending } from '@/components/modes/ModeBriefing';
import { fmt, sfx, timerLeft, useTick, setGameStopActive } from '@/lib/modeKit';
import { enablePlayerPush } from '@/lib/push';
import GameDurationClock, { sameAsTotal } from '@/components/shared/GameDurationClock';
import { Header, Button, List, Row, SafetyBar } from '@/design/ui';

// Οθόνη κινητού (/play) για τα ψηφιακά modes.
export default function ModeMobile({ state, me, refresh, updateState, onChangePlayer, sessionCode }) {
  useEffect(() => { setErrorContext({ device: `Κινητό · ${me?.name || ''}`, session: sessionCode, act: state?.mg?.cg ? `Πράξη ${(state.mg.cg.act || 0) + 1}` : '' }); }, [me?.name, sessionCode, state?.mg?.cg?.act]); // 25.0.0
  useModesContentRev();
  const mg = state.mg || {};
  const meta = modeMeta(state.mode);
  const { pick: pickSelfie, busy: selfieBusy, field: selfieField } = useSelfieUpload(sessionCode, me?.id);
  const players = state.players || [];
  useTick(true, 1000);

  const mission = (mg.missions || {})[me.id];
  const missionKey = mission ? `${mission.sentAt}` : null;
  const seen = useRef(null);
  const [alert, setAlert] = useState(false);
  const [pushStatus, setPushStatus] = useState('');
  const [inbox,saveInbox]=useState([]),[unread,flag]=useState(false),[syncing,sync]=useState(false);
  useEffect(()=>{
    if(!refresh||!navigator.serviceWorker)return;
    const receive=({data})=>{
      if(data?.type!=='playerNotice'||data.sessionCode!==sessionCode||data.playerId!==me.id)return;
      saveInbox(old=>[{...data,time:new Date().toLocaleTimeString('el-GR')},...old].slice(0,30));
      flag(true);
    };
    navigator.serviceWorker.addEventListener('message',receive);
    return ()=>navigator.serviceWorker.removeEventListener('message',receive);
  },[refresh,sessionCode,me.id]);
  const [sheet, setSheet] = useState(false); // 29.4.0 · «☰ Εγώ»

  useEffect(() => { setGameStopActive(!!(mg.stop || state.stopActive)); }, [mg.stop, state.stopActive]);

  useEffect(() => {
    if (!mission || mission.status !== 'active' || seen.current === missionKey) return;
    seen.current = missionKey;
    setAlert(true);
    sfx.buzz(400);
  }, [missionKey]);

  async function askNotif() {
    setPushStatus('Σύνδεση ειδοποιήσεων…');
    try {
      await enablePlayerPush(sessionCode, me.id);
      setPushStatus('Οι ειδοποιήσεις αποστολών είναι ενεργές.');
    } catch (error) {
      setPushStatus(error?.message || 'Δεν ήταν δυνατή η ενεργοποίηση ειδοποιήσεων.');
    }
  }

  function sendAction(type, payload = {}) {
    if (mg.stop || state.stopActive) return;
    updateState({ mg: { playerAction: { playerId: me.id, type, at: Date.now(), ...payload } } });
  }

  function panic() {
    if (mg.stop || state.stopActive) return;
    const stopAt = Date.now();
    updateState({
      mg: { stop: true, stopAt, stopBy: me.id },
    });
  }

  const act = meta.acts[Math.min(mg.actIndex || 0, meta.acts.length - 1)];
  const left = timerLeft(mg.timer);
  // Στο Heist η κατάταξη είναι με τη λεία· στα άλλα modes με πόντους + tokens.
  // 15.12.0 · Στην Ταινία η βαθμολογία = ίδια με την κάρτα διαγωνιζόμενης και την TV (campaignEngine.ranking)·
  // πριν έδειχνε mg.scores (πάντα 0) και άλλη σειρά από τη «ΘΕΣΗ» της κάρτας.
  const cgRank = mg.cg ? cgRanking(mg.cg, players, { final: mg.cg.status === 'finale' }) : null;
  const scoreOf = (id) => (cgRank ? (cgRank.find((p) => p.id === id)?.score || 0) : ((mg.scores || {})[id] || 0) + ((mg.tokens || {})[id] || 0));
  const scoreLabel = scoreOf;
  const ranking = cgRank || [...players].sort((a, b) => scoreOf(b.id) - scoreOf(a.id));

  // Consent check-in (παλιά modes· η Ταινία δεν έχει όρια — 22.2.0): πριν ξεκινήσει το παιχνίδι κάθε παίκτρια δηλώνει τα όριά της.
  if (consentPending(mg)) {
    return (
      <div className="ui-page" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 11rem)' }}>
        <div className="ui-stack">
          <Header eyebrow={me.name} title={`${meta.icon} ${meta.name}`} gold />
          <ConsentMobile mg={mg} me={me} updateState={updateState} />
          <IntroPhoneArt state={state} />
          <SafetyBar safeWord={state.safetyProfile?.safeWord} onStop={panic} stopped={!!(mg.stop || state.stopActive)} />
        </div>
      </div>
    );
  }

  if (briefingPending(mg, state.mode)) {
    return (
      <div className="ui-page" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 11rem)' }}>
        <div className="ui-stack">
          <Header eyebrow={me.name} title={`${meta.icon} ${meta.name}`} gold />
          <ModeArt state={state} alt={meta.name} className="aspect-[16/9] rounded-2xl" />
          <BriefingMobile state={state} />
          <IntroPhoneArt state={state} />
          <SafetyBar safeWord={state.safetyProfile?.safeWord} onStop={panic} stopped={!!(mg.stop || state.stopActive)} />
        </div>
      </div>
    );
  }

  const v21cg = act === 'campaign' ? mg.cg : null;
  const v21Live = !!v21cg && !(mg.stop || state.stopActive) && (kickTvVisible(v21cg) || cgameVisible(v21cg) || vcardVisible(v21cg) || dgameVisible(v21cg));
  // 29.4.0 · Ομάδα Β — κινητό σαν χειριστήριο: πάνω όνομα/θέση/πόντοι · στη μέση ΜΟΝΟ ό,τι κάνεις τώρα · κάτω αντιδράσεις & ΣΤΟΠ.
  // Όλα τα υπόλοιπα (selfie, δώρο, στοιχήματα, ειδοποιήσεις, σακίδιο, κατάσταση, βαθμολογία) → «☰ Εγώ».
  const myPos = ranking.findIndex((p) => p.id === me.id) + 1;
  const myPoints = mg.cg ? (cgRank.find((p) => p.id === me.id)?.points ?? scoreOf(me.id)) : scoreOf(me.id);
  const needsMe = unread || !selfieById(me.id);
  return (
    <div className="pc-shell">
      {unread&&!sheet&&<button type="button" className="fixed z-50 left-1/2 -translate-x-1/2 rounded-full bg-amber-200 text-black px-4 py-3 shadow-xl" style={{top:'calc(4rem + env(safe-area-inset-top))'}} onClick={()=>{flag(false);setSheet(true);}}>🔔 Νέα ειδοποίηση</button>}
      <TurnBuzz cg={v21cg} me={me} />
      {/* 34.0.0 · Εικόνα 3 του PDF: στην Ταινία, πάνω γραμμή «DEAL OF TEMPATIONS · ΠΑΙΚΤΡΙΑ · ΠΟΝΤΟΙ · 🎒 ΣΑΚΙΔΙΟ» και γραμμή κατάστασης */}
      {act === 'campaign' && mg.cg ? (
        <>
          <header className="pc-dot-top">
            <div className="v8-player-identity"><small>DEAL OF TEMPATIONS</small><strong>{me.name}</strong></div>
            <div className="v8-player-score"><small>ΠΟΝΤΟΙ</small><strong>{myPoints > 0 ? `+${myPoints}` : myPoints}</strong></div>
            <button type="button" className="relative v8-player-bag" onClick={() => {flag(false);setSheet(true);}} aria-label="Σακίδιο: selfie, δώρο, tokens, κατάσταση, βαθμολογία">
              ΣΑΚΙΔΙΟ{needsMe && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[color:var(--pg-ff3b5c,#FF3B5C)]" aria-hidden="true" />}
            </button>
          </header>
          {(() => { const st = cgStatsOf(mg.cg, me.id); return (
            <div className="pc-dot-status">⚠️ ΚΑΤΑΣΤΑΣΗ: [{wearText(st).toLocaleUpperCase('el')}] · WANTED: ⭐ {st.wanted || 0}</div>
          ); })()}
        </>
      ) : (
      <header className="pc-top">
        {/* 17.0.0 · η selfie της (πάτημα = αλλαγή) */}
        {selfieField}
        <button type="button" onClick={pickSelfie} aria-label="Αλλαγή selfie" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] bg-cover bg-center text-[18px] font-black text-black"
          style={selfieById(me.id) ? { backgroundImage: `url(${selfieById(me.id)})`, boxShadow: '0 0 0 2px #E8C26B' } : undefined}>{selfieBusy ? '…' : selfieById(me.id) ? '' : (me.name || '?').slice(0, 1).toUpperCase()}</button>
        <div className="pc-top__name"><b>{me.name}</b><small>{meta.icon} {mg.cg?.vip ? '💎 VIP · ' : ''}{meta.name}</small></div>
        <div className="pc-top__score"><b>{myPoints}</b><small>{myPos ? `#${myPos} · ` : ''}ΠΟΝΤΟΙ</small></div>
        <button type="button" className="pc-me-btn relative" onClick={() => {flag(false);setSheet(true);}} aria-label="Εγώ: selfie, δώρο, σακίδιο, κατάσταση, βαθμολογία">
          ☰ Εγώ{needsMe && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-[color:var(--pg-ff3b5c,#FF3B5C)]" aria-hidden="true" />}
        </button>
      </header>
      )}

      <main className="pc-stage">
        {/* 21.1.0 · Ξεκίνημα / παιχνίδι / κάρτα / ψηφιακό πρώτα */}
        {v21Live && (
          <>
            <KickoffPhone state={state} me={me} sessionCode={sessionCode} />
            <ContGamePhone state={state} me={me} sessionCode={sessionCode} />
            <V21CardPhone state={state} me={me} sessionCode={sessionCode} />
            <DigitalPhone state={state} me={me} sessionCode={sessionCode} />
          </>
        )}
        {state.mg?.vipUnrated?.active && state.mg.vipUnrated.currentCard && (
          <div className="ui-card ui-card--gold space-y-2">
            <div className="text-xs tracking-widest text-amber-300">VIP ΧΩΡΙΣ ΛΟΓΟΚΡΙΣΙΑ · ΚΑΡΤΑ {(state.mg.vipUnrated.cardIndex||0)+1}/{state.mg.vipUnrated.cardCount||12}</div>
            <div className="text-[19px] font-semibold">{state.mg.vipUnrated.currentCard[0]}</div>
            <p className="text-sm">{state.mg.vipUnrated.currentCard[1]}</p>
            <div className="text-xs opacity-70">Η επιλογή και η ολοκλήρωση ελέγχονται από το Tablet. Μπορείς πάντα να ζητήσεις ΠΑΣΟ ή ΣΤΟΠ.</div>
          </div>
        )}
        {act === 'campaign' && <CampaignMobile state={state} me={me} sendAction={sendAction} sessionCode={sessionCode} v21Top={v21Live} part="stage" />}
        {mission && mission.status === 'active' && (
          <GameCard
            variant="compact"
            kicker="Μυστική αποστολή"
            corner="Μόνο για σένα"
            icon="🕵️"
            image={mission.image || (mission.photo ? movieArt(mission.photo) : undefined)}
            title={mission.title}
            text={mission.text}
            footLeft={`Λήγει σε ${fmt((mission.expiresAt - sessionNow()) / 1000)}`}
            footRight={mission.reward ? `+${mission.reward} 🪙` : null}
          />
        )}
        {mg.timer && !sameAsTotal(state, left) && (
          <div className={`ui-timer text-center text-5xl ${left < 60 ? 'ui-timer--danger' : ''}`}>{fmt(left)}</div>
        )}
        {/* Όταν δεν έχεις τίποτα να κάνεις: η θέση και οι πόντοι σου, μεγάλα */}
        <div className="pc-idle pc-meta">
          <div className="pc-idle__pos">#{myPos || '—'}</div>
          <div className="pc-idle__pts">{myPoints} πόντοι</div>
          <div className="pc-idle__hint">📺 Κοίτα την TV — όταν είναι η σειρά σου, εμφανίζεται εδώ.</div>
        </div>
      </main>

      {mg.stop && (
        <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center gap-4 p-6 text-center" style={{ background: 'rgba(120,0,20,.96)' }}>
          <div className="font-display text-5xl text-white">⏸ ΣΤΟΠ</div>
          <div className="max-w-sm text-base text-white/95">Όλα σταμάτησαν. Λύστε αμέσως κάθε δέσιμο και ελέγξτε ότι όλες είναι καλά. Η συνέχεια γίνεται από το tablet.</div>
        </div>
      )}

      {sheet && (
        <div className="pc-sheet" role="dialog" aria-label="Εγώ">
          <div className="pc-sheet__bar">
            <b>☰ {me.name}</b>
            <button type="button" className="pc-me-btn" onClick={() => setSheet(false)}>✕ Πίσω στο παιχνίδι</button>
          </div>
          <div className="pc-sheet__body">
            {refresh && <section className="rounded-2xl border border-amber-200/30 p-4 bg-black/40 text-white">
              {savedVilla() && <a className="block p-3" href={savedVilla()}>Βίλα · VIP Pass ↗</a>}<div className="flex items-center justify-between gap-2"><strong>Ειδοποιήσεις · {me.name}</strong>
              <button type="button" className="pc-me-btn" disabled={syncing} onClick={async()=>{sync(true);try{await refresh();}finally{sync(false);}}}>{syncing?'Σύνδεση…':'↻ Συγχρονισμός'}</button></div>
              {inbox.length===0&&<p className="text-sm opacity-70">Εδώ εμφανίζονται όσα push λαμβάνεις με ανοιχτό το παιχνίδι.</p>}
              {inbox.map((n,i)=><article key={i} className="py-2 border-t border-white/10"><small>{n.time} · {n.title}</small><p className="break-words">{n.body}</p></article>)}
            </section>}
            <SelfieCard sessionCode={sessionCode} me={me} />
            <GiftPrefsCard state={state} me={me} sessionCode={sessionCode} />
            <BetCard state={state} me={me} sessionCode={sessionCode} />
            <NotifyOnboarding sessionCode={sessionCode} playerId={me?.id} />
            <PlayerDashboard state={state} me={me} />
            {act === 'campaign' && <CampaignMobile state={state} me={me} sendAction={sendAction} sessionCode={sessionCode} v21Top={v21Live} part="me" />}
            <div className="flex justify-center"><GameDurationClock state={state} inline /></div>
            <div className="ui-section-title">Βαθμολογία</div>
            <List>
              {ranking.map((p, i) => (
                <Row key={p.id} left={<span className="w-5 text-center ui-subtitle">{i + 1}</span>} title={p.id === me.id ? <b>{p.name} (εσύ)</b> : p.name} value={scoreLabel(p.id)} />
              ))}
            </List>
            <List>
              <Row onClick={askNotif} left="🔔" title="Ενεργοποίηση ειδοποιήσεων" value="›" />
              <Row onClick={onChangePlayer} left="🔄" title="Αλλαγή παίκτριας" value="›" />
            </List>
            {pushStatus && <div className="text-center text-xs opacity-80">{pushStatus}</div>}
          </div>
        </div>
      )}

      <IntroPhoneArt state={state} />{/* 23.3.5 · δίπλα στην μπάρα: ίδιο επίπεδο, άρα το ΣΤΟΠ μένει μπροστά */}
      {act === 'campaign' && mg.cg ? (
        // 34.0.0 · Εικόνα 3 του PDF: κάτω «🚨 ΣΤΟΠ (ΛΥΣΙΜΟ ΟΛΩΝ)» και δίπλα 👍 😂 🔥 😮
        <SafetyBar safeWord={state.safetyProfile?.safeWord} onStop={panic} stopped={!!(mg.stop || state.stopActive)} row stopLabel="🚨 ΣΤΟΠ (ΛΥΣΙΜΟ ΟΛΩΝ)">
          {!(mg.stop || state.stopActive) && <PauseButton cg={mg.cg} me={me} sendAction={sendAction} />}{/* 24.0.0 · ⏸ Παύση μόνο για μένα */}
          {!(mg.stop || state.stopActive) && <ReactionBar sessionCode={sessionCode} me={me} set={['👍', '😂', '🔥', '😮']} compact />}
        </SafetyBar>
      ) : (
      <SafetyBar safeWord={state.safetyProfile?.safeWord} onStop={panic} stopped={!!(mg.stop || state.stopActive)}>
        {!(mg.stop || state.stopActive) && <ReactionBar sessionCode={sessionCode} me={me} />}
      </SafetyBar>
      )}

      {alert && mission && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-5" style={{ background: 'rgba(0,0,0,.94)' }}>
          <div className="ui-card ui-card--gold max-w-sm w-full text-center space-y-3">
            <div className="text-4xl">🕵️</div>
            <div className="ui-title ui-title--gold" style={{ fontSize: 24 }}>Μυστική αποστολή</div>
            <div className="text-[19px] font-semibold">{mission.title}</div>
            <p className="text-sm">{mission.text}</p>
            <Button variant="primary" block onClick={() => setAlert(false)}>Το κατάλαβα — κρύψε την οθόνη</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// 31.0.0 · Δόνηση στο κινητό: όταν έρχεται η σειρά της, δοκιμασία ή κάρτα για εκείνη.
const turnPidBuzz = (cg) => turnPidMB(cg);
function TurnBuzz({ cg, me }) {
  const key = !cg || !me ? '' : [
    cg.board?.on && !cg.board.allDone && turnPidBuzz(cg) === me.id ? `T${cg.board.roll?.at || 0}` : '',
    cg.trial && !cg.trial.done && cg.trial.pid === me.id ? `R${cg.trial.at || ''}` : '',
    cg.card && cg.card.pid === me.id ? `C${cg.card.at || ''}` : '',
  ].join('|');
  const prev = React.useRef(key);
  React.useEffect(() => {
    const was = prev.current.split('|'); prev.current = key;
    const now = key.split('|');
    if (now.some((k, i) => k && k !== was[i])) { try { navigator.vibrate?.([140, 70, 140]); } catch { /* */ } }
  }, [key]);
  return null;
}

function savedVilla(){
 try{
  const id=localStorage.getItem('villa-last')
  const token=localStorage.getItem('villa-pass:'+id)
  return id&&token?'/villa#'+id+'/guest/'+token:''
 }catch{return ''}
}
