import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useGameSession } from '@/hooks/useGameSession';
import { PICK_N, pickTitle, cardOf } from './pick';
import { pickArt } from './pickArt';
import { setPlayerPin } from '@/api/apiClient';
import './pick.css';

// 27.3.0 · 🔐 Κρυφή Στάση — το ιδιωτικό link της παίκτριας (/pick/ΚΩΔΙΚΟΣ/παίκτρια)
export default function PickPage() {
  const { code = '', pid = '' } = useParams();
  const { state, updateState, joinByCode, lastJoinOffline } = useGameSession({ autoLoad: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(0);
  const [askPin, setAskPin] = useState(false); // η παίκτρια έχει PIN και αυτό το κινητό δεν τον θυμάται
  const [pin, setPin] = useState('');
  const [note, setNote] = useState('');
  const room = code.toUpperCase();
  useEffect(() => {
    let alive = true; let timer = null;
    const go = async () => {
      const ok = await Promise.resolve(joinByCode(room, pid)).catch(() => false);
      if (!alive || ok) return;
      if (lastJoinOffline()) { timer = setTimeout(go, 3000); return; } // χωρίς σύνδεση: ξαναδοκιμάζει μόνο του
      const open = await Promise.resolve(joinByCode(room)).catch(() => false); // υπάρχει η βραδιά; τότε λείπει ο PIN
      if (!alive) return;
      if (open) setAskPin(true); else setErr('Δεν βρέθηκε η βραδιά. Ζήτα νέο link από τη διοργανώτρια.');
    };
    go();
    return () => { alive = false; clearTimeout(timer); };
  }, [room, pid, joinByCode, lastJoinOffline]);
  const sendPin = async (e) => {
    e.preventDefault(); if (pin.length !== 4) return;
    setNote(''); setPlayerPin(room, pin);
    const ok = await Promise.resolve(joinByCode(room, pid)).catch(() => false);
    if (ok) { setAskPin(false); return; }
    setPlayerPin(room, ''); setPin(''); setNote('Λάθος PIN. Ζήτα τον σωστό από τη διοργανώτρια.');
    joinByCode(room);
  };
  const cg = state?.mg?.cg || {};
  const p = cg.pick;
  const me = (state?.players || []).find((x) => x.id === pid);
  const mine = cardOf(p, pid);
  const stopped = !!(state?.mg?.stop || state?.stopActive);
  const choose = async (n) => {
    if (busy || stopped || mine || p?.cards?.[n]) return;
    setBusy(n);
    setNote('');
    try { const ok = await updateState({ mg: { playerAction: { playerId: pid, type: 'cg_pick', value: n, at: Date.now() } } }, { playerId: pid }); if (ok === false) setNote('Δεν στάλθηκε. Ξαναδοκίμασε.'); }
    catch { setNote('Δεν στάλθηκε. Ξαναδοκίμασε.'); }
    setTimeout(() => setBusy(0), 2500);
  };
  if (err) return <div className="pk-root"><p className="pk-msg">{err}</p></div>;
  if (!state) return <div className="pk-root"><p className="pk-msg">Φόρτωση…</p></div>;
  if (!me) return <div className="pk-root"><p className="pk-msg">Το link δεν είναι για αυτή τη βραδιά.</p></div>;
  if (askPin) return (
    <div className="pk-root"><form className="pk-pin" onSubmit={sendPin}>
      <h1 className="pk-h">🔑 {me.name}</h1>
      <p className="pk-sub">Γράψε τον προσωπικό σου PIN.</p>
      <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" aria-label="PIN" />
      {note && <p className="pk-err">{note}</p>}
      <button type="submit" disabled={pin.length !== 4}>ΣΥΝΔΕΣΗ</button>
    </form></div>
  );
  if (mine) return (
    <div className="pk-root">
      <div className="pk-reveal">
        {pickArt(mine, true) && <img src={pickArt(mine, true)} alt="" />}
        <div className="pk-reveal-t"><small>🔓 {me.name} · ΚΑΡΤΑ {mine}</small><b>{pickTitle(mine)}</b><span>Η στάση σου είναι αυτή της κοπέλας στο κέντρο.</span></div>
      </div>
    </div>
  );
  if (!p?.on) return <div className="pk-root"><p className="pk-msg">🔐 Η Κρυφή Στάση δεν έχει ξεκινήσει ακόμα. Περίμενε…</p></div>;
  if (stopped) return <div className="pk-root"><p className="pk-msg">⏸ ΣΤΟΠ. Περίμενε να συνεχιστεί το παιχνίδι.</p></div>;
  return (
    <div className="pk-root">
      <h1 className="pk-h">🔐 ΚΡΥΦΗ ΣΤΑΣΗ</h1>
      <p className="pk-sub">{me.name}, διάλεξε μία κάρτα. Η στάση στο κέντρο της φωτογραφίας θα είναι η δική σου.</p>
      {note && <p className="pk-err">{note}</p>}
      <div className="pk-grid">
        {Array.from({ length: PICK_N }, (_, i) => i + 1).map((n) => {
          const taken = !!p.cards[n];
          return <button key={n} type="button" disabled={taken || !!busy} onClick={() => choose(n)} className={`pk-card${taken ? ' is-taken' : ''}${busy === n ? ' is-open' : ''}`}><span>{taken ? '✖' : '🔒'}</span><b>{n}</b></button>;
        })}
      </div>
    </div>
  );
}
