import React from 'react';
import { FORMATS } from '@/data/modes/campaignContent';

// 22.0.0 · Νέο Admin → ΠΑΙΚΤΡΙΕΣ → Απόψε: ό,τι δήλωσε κάθε παίκτρια της παρτίδας στη φόρμα (νύχια, παπούτσια, κάλτσες, διάρκεια, υγεία).

const SHOES = { sneakers: '👟 Αθλητικά', heels: '👠 Τακούνια', boots: '🥾 Μποτάκια', flats: '🥿 Μπαλαρίνες', flipflops: '🩴 Σαγιονάρες' };
const SOCKS = { short: '🧦 Κοντές', long: '🧦 Ψηλές', fluffy: '☁️ Χνουδωτές', none: '⭕ Χωρίς' };

export default function PlayersTonight({ activeSession, onNavigate }) {
  const players = Array.isArray(activeSession?.state?.players) ? activeSession.state.players : [];
  if (!activeSession) return <div className="a2-page"><div className="a2-card"><p className="a2-muted">Δεν υπάρχει παρτίδα. Οι παίκτριες εμφανίζονται εδώ μόλις μπουν από το κινητό.</p></div></div>;
  return (
    <div className="a2-page">
      <div className="a2-intro"><p>Οι {players.length} παίκτριες της παρτίδας <b>{activeSession.sessionCode}</b> και ό,τι δήλωσαν στη φόρμα. Το πλήρες ιστορικό της καθεμιάς είναι στις «Κάρτες παικτριών».</p></div>
      {players.length === 0 ? <div className="a2-card"><p className="a2-muted">Καμία ακόμα.</p></div> : (
        <div className="a2-table-wrap">
          <table className="a2-table">
            <thead><tr><th>Παίκτρια</th><th>Νύχια ποδιών</th><th>Παπούτσια</th><th>Νούμερο</th><th>Κάλτσες</th><th>Διάρκεια</th><th>Υγεία / σημειώσεις</th></tr></thead>
            <tbody>
              {players.map((p) => {
                const m = p.movieProfile || {};
                return (
                  <tr key={p.id}>
                    <td className="a2-table__name">{p.name || '—'}</td>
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
