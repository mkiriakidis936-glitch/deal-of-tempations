// 23.6 · CHECK-IN EXPERIENCE · σάρωση προσωπικού QR (υπάρχων Scanner) ή κωδικού → επαλήθευση → άφιξη → οθόνη καλωσορίσματος →
// Villa Pass (είσοδος) → παρουσίαση στην TV → σύνδεση στην παρτίδα.
import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { useGameSession } from '@/hooks/useGameSession';
import QRScanner from '@/components/play/QRScanner';
import { api } from '../store';
import { art23 } from '../model';
import { movieArt } from '@/lib/movieArt';
import '../site23.css';

const uid = () => Math.random().toString(36).slice(2, 10);

function Live({ code, who }) {
  const { state, joinByCode, updateState } = useGameSession({ autoLoad: false });
  const [msg, setMsg] = useState('');
  useEffect(() => { if (code) joinByCode(code); }, [code, joinByCode]);
  if (!code) return <p className="ca-note">Δεν υπάρχει ενεργή παρτίδα: όρισε κωδικό παρτίδας στην κράτηση ή άνοιξε το Tablet.</p>;
  const player = (state?.players || []).find((p) => p?.name?.trim().toLowerCase() === who.name.trim().toLowerCase());
  const tv = async () => {
    try {
      const at = Date.now();
      await updateState({ desk: { ...(state?.desk || {}), cast: { id: uid(), kind: 'announce', kicker: 'ΚΑΛΩΣ ΗΡΘΕΣ', title: who.name, text: who.experience || '', image: movieArt('s23_tvwelcome_tv') || movieArt('s23_tvwelcome') || '', pos: '', targets: ['tv'], secs: 15, at } }, ...(player ? { cinema: { ...(state?.cinema || {}), intro: { pid: player.id, at } } } : {}) });
      setMsg('📺 Στάλθηκε στην TV.');
    } catch (e) { setMsg(e?.message || 'Δεν στάλθηκε.'); }
  };
  return <div className="ca-row"><button onClick={tv}>📺 Παρουσίαση στην TV</button><span>Παρτίδα {code}{player ? ` · ήδη συνδεδεμένη ως ${player.name}` : ' · θα συνδεθεί από τη σελίδα της με «Μπες στο παιχνίδι»'}</span>{msg && <span className="ca-note">{msg}</span>}</div>;
}

export default function CheckIn({ activeSession }) {
  const [v, setV] = useState(''), [res, setRes] = useState(null), [err, setErr] = useState(''), [villaMsg, setVillaMsg] = useState(''), [busy, setBusy] = useState(false);
  const check = async (value) => {
    setErr(''); setRes(null); setVillaMsg(''); setBusy(true);
    try {
      const r = await api.checkin(value);
      setRes(r);
      // Villa Pass: καταχώριση εισόδου στην υπάρχουσα λειτουργία της Villa, όταν η συμμετοχή είναι συνδεδεμένη.
      const { bookings } = await api.bookings();
      const m = bookings.flatMap((b) => b.members || []).find((x) => x.token === r.token);
      if (m?.villaId && m.villaToken) {
        try {
          const adm = await request('GET', `/api/villa/${encodeURIComponent(m.villaId)}`);
          const g = adm.doc.guests.find((x) => x.token === m.villaToken);
          if (g && !g.arrived) { await request('POST', `/api/villa/${encodeURIComponent(m.villaId)}`, { type: 'admit', pass: g.pass, version: adm.version }); setVillaMsg('🏠 Villa Pass: η είσοδος καταχωρίστηκε.'); }
          else setVillaMsg(g ? '🏠 Villa Pass: είχε ήδη καταχωριστεί.' : '🏠 Villa Pass: η καλεσμένη δεν βρέθηκε στη Villa.');
        } catch (e) { setVillaMsg('🏠 Villa Pass: ' + (e?.message || 'σφάλμα')); }
      }
      const b = bookings.find((x) => x.id === r.booking);
      // Σύνδεση στην αντίστοιχη παρτίδα: αν η κράτηση δεν έχει κωδικό, παίρνει της τρέχουσας βραδιάς.
      if (b && !b.sessionCode && activeSession?.sessionCode) await api.patch(b.id, { sessionCode: activeSession.sessionCode });
      setRes({ ...r, sessionCode: b?.sessionCode || activeSession?.sessionCode || r.sessionCode });
    } catch (e) { setErr(e?.message || 'Η καταχώριση δεν βρέθηκε.'); } finally { setBusy(false); }
  };
  const code = res?.sessionCode || activeSession?.sessionCode || '';
  return <div className="ca-pane s23a">
    <h2>✅ CHECK-IN</h2>
    <div className="s23a-split">
      <div>
        <QRScanner onScan={(t) => check(t)} label="📷 Σάρωση προσωπικού QR" />
        <form className="ca-row" onSubmit={(e) => { e.preventDefault(); if (v.trim()) check(v.trim()); }}><input value={v} onChange={(e) => setV(e.target.value.toUpperCase())} placeholder="ή προσωπικός κωδικός" aria-label="Προσωπικός κωδικός" /><button type="submit" disabled={busy}>Έλεγχος</button></form>
        {err && <p className="s23-msg">✕ {err}</p>}
      </div>
      {res && <div className="s23a-welcome" style={art23('s23_checkin') ? { backgroundImage: `linear-gradient(180deg,rgba(11,8,20,.35),#0b0814),url("${art23('s23_checkin')}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        <small>{res.already ? 'ΕΧΕΙ ΗΔΗ ΚΑΤΑΧΩΡΙΣΤΕΙ' : 'ΕΠΑΛΗΘΕΥΤΗΚΕ · ΑΦΙΞΗ ΚΑΤΑΧΩΡΙΣΤΗΚΕ'}</small>
        <h1>Καλώς ήρθες, {res.name}</h1>
        <p>{res.experience} · άφιξη {res.arrivedCount}/{res.total}</p>
        <p>{res.approved ? '✔ Η φόρμα της είναι εγκεκριμένη.' : '⚠ Η φόρμα της δεν έχει εγκριθεί ακόμα.'}</p>
        <p>Στη σελίδα της ενεργοποιήθηκαν οι λειτουργίες της συμμετοχής{code ? ' και το «Μπες στο παιχνίδι»' : ''}.</p>
        {villaMsg && <p>{villaMsg}</p>}
        <Live key={code + res.token} code={code} who={res} />
      </div>}
    </div>
  </div>;
}
