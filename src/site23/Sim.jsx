// 23.6 · Προεπισκόπηση ολόκληρης της διαδρομής στον Simulator Pro: Site → Explorer → Αίτηση → Κοινός σύνδεσμος → Φόρμα →
// Πρόσκληση → Προσωπική σελίδα → Check-in → Παιχνίδι. Οι σελίδες ανοίγουν σε πλαίσιο κινητού (το πρόχειρο του Site, παράδειγμα «Μαρία»).
import React, { useState } from 'react';

const STEPS = [
  ['Αρχική του Site', '/site?draft=1'], ['Experience Explorer', '/site?draft=1&p=experiences'], ['Διαθεσιμότητα', '/site?draft=1&p=availability'],
  ['Αίτηση συμμετοχής', '/site?draft=1&p=apply'], ['Φόρμα μέλους (με κωδικό παρέας)', '/forms?mode=deal_movie&group=DOT-DEMO00'],
  ['Πρόσκληση (φάκελος)', '/me/demo?invite=1'], ['Προσωπική σελίδα', '/me/demo'], ['Η πρόσκλησή μου (κωδικός)', '/site?draft=1&p=invite'], ['Σύνδεση στο παιχνίδι', '/play'],
];
export default function FirstImpressionSim() {
  const [i, setI] = useState(0), [k, setK] = useState(0);
  return <div className="s19-page">
    <div className="ca-row" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{STEPS.map(([l], j) => <button key={l} type="button" aria-pressed={i === j} onClick={() => setI(j)}>{j + 1}. {l}</button>)}<button type="button" onClick={() => setK(k + 1)}>↻</button></div>
    <p>Βήμα {i + 1}/{STEPS.length} · {STEPS[i][1]} · Το check-in γίνεται από Admin → Site & Φόρμες → ✅ Check-in (σάρωση του QR από τη σελίδα της παίκτριας).</p>
    <div style={{ width: 390, height: 780, borderRadius: 28, overflow: 'hidden', boxShadow: '0 0 0 6px #222' }}><iframe key={i + ':' + k} title={STEPS[i][0]} src={STEPS[i][1]} style={{ width: 390, height: 780, border: 0 }} /></div>
    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button type="button" disabled={!i} onClick={() => setI(i - 1)}>← Προηγούμενο</button><button type="button" disabled={i === STEPS.length - 1} onClick={() => setI(i + 1)}>Επόμενο →</button></div>
  </div>;
}
