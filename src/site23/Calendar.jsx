// 23.3.1 · Ημερολόγιο διαθεσιμότητας: ημερήσια / εβδομαδιαία / μηνιαία προβολή, κρατήσεις 48/72 ωρών, αποκλεισμοί.
import React, { useState } from 'react';

export const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const WD = ['Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ', 'Κυρ'];
export const fmtDay = (s) => { if (!s) return ''; const d = new Date(s + 'T12:00:00'); return `${WD[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

export default function Calendar({ data = {}, value = '', days = 1, onPick, admin = false, bookings = [], onBlock }) {
  const today = iso(new Date());
  const [view, setView] = useState('month');
  const [cursor, setCursor] = useState(value || today);
  const booked = new Set(data.booked || []), blocked = new Set(data.blocked || []);
  const sel = new Set(value ? Array.from({ length: days }, (_, i) => addDays(value, i)) : []);
  const stateOf = (d) => (d < today ? 'past' : blocked.has(d) ? 'blocked' : booked.has(d) ? 'booked' : 'free');
  const free = (d) => Array.from({ length: days }, (_, i) => addDays(d, i)).every((x) => stateOf(x) === 'free');
  const whoOn = (d) => bookings.filter((b) => !['cancelled'].includes(b.status) && Array.from({ length: b.days || 1 }, (_, i) => addDays(b.date, i)).includes(d));
  const c = new Date(cursor + 'T12:00:00');
  let list;
  if (view === 'day') list = [cursor];
  else if (view === 'week') { const start = addDays(cursor, -((c.getDay() + 6) % 7)); list = Array.from({ length: 7 }, (_, i) => addDays(start, i)); }
  else { const first = new Date(c.getFullYear(), c.getMonth(), 1); const lead = (first.getDay() + 6) % 7; const n = new Date(c.getFullYear(), c.getMonth() + 1, 0).getDate(); list = [...Array(lead).fill(''), ...Array.from({ length: n }, (_, i) => iso(new Date(c.getFullYear(), c.getMonth(), i + 1)))]; }
  const move = (k) => setCursor(view === 'day' ? addDays(cursor, k) : view === 'week' ? addDays(cursor, 7 * k) : iso(new Date(c.getFullYear(), c.getMonth() + k, 1)));
  return (
    <div className="s23-cal">
      <div className="s23-cal-h">
        <button type="button" onClick={() => move(-1)} aria-label="Προηγούμενο">‹</button>
        <b>{view === 'month' ? `${MONTHS[c.getMonth()]} ${c.getFullYear()}` : view === 'week' ? `${fmtDay(list[0])} – ${fmtDay(list[6])}` : fmtDay(cursor)}</b>
        <button type="button" onClick={() => move(1)} aria-label="Επόμενο">›</button>
        <span>{[['day', 'Ημέρα'], ['week', 'Εβδομάδα'], ['month', 'Μήνας']].map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}</span>
      </div>
      {view === 'month' && <div className="s23-cal-wd">{WD.map((w) => <i key={w}>{w}</i>)}</div>}
      <div className={`s23-cal-g is-${view}`}>
        {list.map((d, i) => !d ? <i key={'e' + i} /> : (
          <button key={d} type="button" className={`s23-day is-${stateOf(d)}${sel.has(d) ? ' is-sel' : ''}${d === today ? ' is-today' : ''}`}
            disabled={!admin && (stateOf(d) === 'past' || !onPick)} onClick={() => (admin ? onBlock?.(d, !blocked.has(d)) : onPick?.(d, free(d)))}>
            <b>{view === 'month' ? Number(d.slice(8)) : fmtDay(d)}</b>
            {stateOf(d) === 'booked' && <small>Δεσμευμένη</small>}{stateOf(d) === 'blocked' && <small>Κλειστή</small>}
            {data.waitlist?.[d] > 0 && <small>Αναμονή {data.waitlist[d]}</small>}
            {admin && whoOn(d).map((b) => <small key={b.id} className={`s23-bk is-${b.status}`}>{b.leader?.name} · {b.experienceName}</small>)}
          </button>
        ))}
      </div>
      <div className="s23-cal-k"><span className="is-free">Διαθέσιμη</span><span className="is-booked">Δεσμευμένη</span><span className="is-blocked">Κλειστή</span>{admin && <span>Πάτα μια μέρα για να την κλείσεις / ανοίξεις</span>}</div>
    </div>
  );
}
