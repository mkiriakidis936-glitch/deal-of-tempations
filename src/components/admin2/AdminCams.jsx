import React, { useEffect, useState } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { getActiveSessionCode } from '@/lib/activeSession';
import { request } from '@/api/apiClient';
import { useTick } from '@/lib/modeKit';
import { currentAct } from '@/lib/campaignEngine';
import { totalRemainingSeconds } from '@/components/shared/GameDurationClock';
import ScaledFrame from '@/components/shared/ScaledFrame';
import LiveCameraControl from '@/components/tablet/LiveCameraControl';

// 8.1.0 · Admin → Οθόνες & Φώτα → 🎥 Πολυκάμερα & Σκηνοθέτης (όπως η εικόνα): PROGRAM OUT = η TV ζωντανά,
// από κάτω/δίπλα οι κάμερές σου (ίδιος έλεγχος με το Tablet: ποια κάμερα στην TV, CUT/FADE/AUTO), MUTE ALL και ΣΤΟΠ.
const hms = (s) => (s == null ? '—' : [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':'));
export default function AdminCams() {
  const { session, state, joinByCode, updateState } = useGameSession({ autoLoad: false });
  const [code, setCode] = useState('');
  useTick(true, 1000);
  useEffect(() => { getActiveSessionCode().then((c) => { setCode(c || ''); if (c) joinByCode(c); }).catch(() => {}); }, [joinByCode]);
  if (!code || !session) return <div className="a2-page"><div className="a2-card"><p className="a2-muted">{code ? 'Σύνδεση με την παρτίδα…' : 'Δεν υπάρχει παρτίδα. Άνοιξε το Tablet και ξεκίνα βραδιά.'}</p></div></div>;
  const cg = state?.mg?.cg;
  let act = null; try { act = cg ? currentAct(cg) : null; } catch { /* */ }
  const stopped = !!state?.mg?.stop || !!state?.stopActive;
  const cams = state?.cameras || [];
  return (
    <div className="a2-page a2-cams">
      <header className="a2-live__top">
        <span className="a2-cams__air">● ON AIR</span>
        {state?.rehearsal && <span className="a2-live__badge">● ΠΡΟΒΑ</span>}
        <div className="a2-live__meta"><b>ΠΑΡΤΙΔΑ: {session.sessionCode}</b><small>{act ? `ΠΡΑΞΗ ${String(act.index + 1).padStart(2, '0')}/${String(act.total).padStart(2, '0')}` : 'ΧΩΡΙΣ ΠΑΙΧΝΙΔΙ'} · {cams.length} ΚΑΜΕΡΕΣ</small></div>
        <div className="a2-live__clock">{hms(totalRemainingSeconds(state))}</div>
        <button type="button" className={`a2-live__stop${stopped ? ' is-on' : ''}`} onClick={() => request('POST', '/api/entities/host-cmd', { sessionCode: session.sessionCode, action: 'stop' }).catch(() => {})}>{stopped ? '▶ ΣΥΝΕΧΕΙΑ' : '■ ΣΤΟΠ'}</button>
      </header>
      <div className="a2-cams__cols">
        <section className="a2-cams__pgm">
          <div className="a2-cams__tag">PROGRAM OUT (PGM) — LIVE ON AIR</div>
          <ScaledFrame title="PGM" src={`/tv?code=${encodeURIComponent(session.sessionCode)}&embed=1`} w={1920} h={1080} allow="autoplay; fullscreen" />
        </section>
        <aside className="a2-cams__side">
          <h3>ΣΚΗΝΟΘΕΣΙΑ & SWITCHER</h3>
          <LiveCameraControl sessionCode={session.sessionCode} camera={state?.camera} cameras={cams} updateState={updateState} places={state?.villa?.rooms} />
          <button type="button" className={`a2-cams__mute${state?.muteAll ? ' is-on' : ''}`} onClick={() => updateState({ muteAll: !state?.muteAll })}>{state?.muteAll ? '🔊 ΗΧΟΣ ΞΑΝΑ' : '🔇 MUTE ALL'}<small>{state?.muteAll ? 'όλα σε σίγαση' : 'σίγαση όλων'}</small></button>
        </aside>
      </div>
    </div>
  );
}
