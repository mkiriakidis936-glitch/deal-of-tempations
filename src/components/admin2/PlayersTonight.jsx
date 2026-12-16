import React, { useEffect, useState } from 'react';
import { appApi, request } from '@/api/apiClient';
import { FORMATS } from '@/data/modes/campaignContent';
import { squareJpeg } from '@/lib/selfies'; // 6.2.0 · 📷 φωτογραφία ανά παίκτρια

// 22.0.0 · Νέο Admin → ΠΑΙΚΤΡΙΕΣ → Απόψε: ό,τι δήλωσε κάθε παίκτρια της παρτίδας στη φόρμα (νύχια, παπούτσια, κάλτσες, διάρκεια, υγεία).

const SHOES = { sneakers: '👟 Αθλητικά', heels: '👠 Τακούνια', boots: '🥾 Μποτάκια', flats: '🥿 Μπαλαρίνες', flipflops: '🩴 Σαγιονάρες' };
const SOCKS = { short: '🧦 Κοντές', long: '🧦 Ψηλές', fluffy: '☁️ Χνουδωτές', none: '⭕ Χωρίς' };

const ONLINE_MS = 45000;
// 24.2.0 · Ποιες είναι συνδεδεμένες τώρα (heartbeat κινητού) — μεταφέρθηκε από το παλιό «Παίκτριες & ρόλοι».
function usePresence(sessionCode) {
  const [presence, setPresence] = useState({});
  useEffect(() => {
    if (!sessionCode) { setPresence({}); return undefined; }
    let alive = true;
    request('GET', `/api/entities/player-presence/${encodeURIComponent(sessionCode)}`)
      .then((data) => { if (alive) setPresence(Object.fromEntries((data.players || []).map((item) => [item.playerId, item.lastSeenAt]))); })
      .catch(() => {});
    const unsubscribe = appApi.entities.PlayerPresence.subscribe((event) => {
      if (!alive || event?.data?.sessionCode !== sessionCode || !event.data.playerId) return;
      setPresence((current) => ({ ...current, [event.data.playerId]: Number(event.data.lastSeenAt) || Date.now() }));
    });
    const expiry = window.setInterval(() => {
      setPresence((current) => Object.fromEntries(Object.entries(current).filter(([, t]) => Date.now() - Number(t) <= ONLINE_MS)));
    }, 5000);
    return () => { alive = false; unsubscribe?.(); window.clearInterval(expiry); };
  }, [sessionCode]);
  return presence;
}

// 6.2.0 · Φωτογραφία ανά παίκτρια από το Admin: ίδιος δρόμος με το selfie του κινητού (state.selfies) →
// φαίνεται αμέσως σε Tablet, TV και κινητό αντί για το αρχικό του ονόματος.
function PlayerPhoto({ session, p }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const url = done || session?.state?.selfies?.[p.id] || '';
  const onFile = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setBusy(true); setErr('');
    try { const image = await squareJpeg(f); const r = await request('POST', '/api/entities/selfie', { sessionCode: session.sessionCode, playerId: p.id, image }); if (r?.url) setDone(r.url); } catch (x) { setErr(x.message || 'Δεν ανέβηκε'); }
    setBusy(false);
  };
  return (
    <label className="flex cursor-pointer items-center gap-2" title="Ανέβασε φωτογραφία">
      <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-xl bg-white/10 text-lg">{url ? <img src={url} alt="" className="h-full w-full object-cover" /> : '📷'}</span>
      <span className="text-xs">{busy ? 'Ανεβαίνει…' : err || (url ? 'Αλλαγή' : 'Ανέβασμα')}</span>
      <input type="file" accept="image/*" hidden onChange={onFile} disabled={busy} />
    </label>
  );
}

export default function PlayersTonight({ activeSession, onNavigate }) {
  const players = Array.isArray(activeSession?.state?.players) ? activeSession.state.players : [];
  const presence = usePresence(activeSession?.sessionCode);
  const online = (id) => !!(presence[id] && Date.now() - Number(presence[id]) <= ONLINE_MS);
  if (!activeSession) return <div className="a2-page"><div className="a2-card"><p className="a2-muted">Δεν υπάρχει παρτίδα. Οι παίκτριες εμφανίζονται εδώ μόλις μπουν από το κινητό.</p></div></div>;
  return (
    <div className="a2-page">
      <div className="a2-intro"><p>Οι {players.length} παίκτριες της παρτίδας <b>{activeSession.sessionCode}</b> και ό,τι δήλωσαν στη φόρμα · <b>{players.filter((p) => online(p.id)).length}</b> συνδεδεμένες τώρα. Το πλήρες ιστορικό της καθεμιάς είναι στις «Κάρτες παικτριών».</p></div>
      {players.length === 0 ? <div className="a2-card"><p className="a2-muted">Καμία ακόμα.</p></div> : (
        <div className="a2-table-wrap">
          <table className="a2-table">
            <thead><tr><th>Φωτογραφία</th><th>Παίκτρια</th><th>Κινητό</th><th>Νύχια ποδιών</th><th>Παπούτσια</th><th>Νούμερο</th><th>Κάλτσες</th><th>Διάρκεια</th><th>Υγεία / σημειώσεις</th></tr></thead>
            <tbody>
              {players.map((p) => {
                const m = p.movieProfile || {};
                return (
                  <tr key={p.id}>
                    <td data-label="Φωτογραφία"><PlayerPhoto session={activeSession} p={p} /></td>
                    <td className="a2-table__name">{p.name || '—'}</td>
                    <td data-label="Κινητό">{online(p.id) ? '● Συνδεδεμένη' : '○ Εκτός σύνδεσης'}</td>
                    <td data-label="Νύχια ποδιών">{p.nailColor || '—'}</td>
                    <td data-label="Παπούτσια">{SHOES[m.shoeType] || m.shoeType || '—'}</td>
                    <td data-label="Νούμερο">{m.shoeSize || '—'}</td>
                    <td data-label="Κάλτσες">{SOCKS[m.sockType] || m.sockType || '—'}</td>
                    <td data-label="Διάρκεια">{FORMATS[m.format]?.label || '—'}</td>
                    <td data-label="Υγεία / σημειώσεις">{m.health || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <button type="button" className="a2-btn" onClick={() => onNavigate('history')}>Κάρτες παικτριών (ιστορικό) ›</button>
    </div>
  );
}
