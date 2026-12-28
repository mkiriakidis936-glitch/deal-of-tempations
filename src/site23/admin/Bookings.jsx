// 23.3 · BOOKING SYSTEM (Admin): ημερολόγιο, αιτήσεις παρέας, κατάσταση συμμετοχών, λίστα αναμονής, αποκλεισμοί και προσωπικές προσκλήσεις.
import React, { useEffect, useState } from 'react';
import { api, loadLive } from '../store';
import Calendar, { fmtDay, addDays, iso } from '../Calendar';
import '../site23.css';

const ST = { pending: 'Εκκρεμεί', approved: 'Εγκρίθηκε', waitlist: 'Λίστα αναμονής', cancelled: 'Ακυρώθηκε', done: 'Ολοκληρώθηκε' };
const parseVilla = (u) => { const m = String(u || '').match(/villa#([^/]+)\/guest\/([^/?#\s]+)/); return m ? { villaId: m[1], villaToken: m[2] } : null; };

function Booking({ b, reload, templates, setNote }) {
  const [open, setOpen] = useState(false);
  const [again, setAgain] = useState('');
  const [day, setDay] = useState('');
  const run = async (fn) => { try { await fn(); await reload(); } catch (e) { setNote(e?.message || 'Σφάλμα'); } };
  const done = b.intakes.length, approved = b.intakes.filter((x) => x.approved).length, missing = b.intakes.filter((x) => x.missing.length);
  const join = `${location.origin}/join/${b.id}`;
  return <div className={`s23a-bk is-${b.status}`}>
    <button type="button" className="s23a-bk-h" onClick={() => setOpen(!open)}>
      <b>{b.leader?.name}</b><span>{b.experienceName}</span><span>{fmtDay(b.date)}{b.days > 1 ? ` – ${fmtDay(addDays(b.date, b.days - 1))}` : ''}</span>
      <span>👥 {done}/{b.size || '?'} φόρμες · ✔ {approved}</span><em>{ST[b.status]}</em>
    </button>
    {open && <div className="s23a-bk-b">
      <p>Κωδικός {b.id} · {b.leader?.email}{b.leader?.phone ? ` · ${b.leader.phone}` : ''}</p>
      {b.edition === 'summer' && <p>☀️ Summer Edition</p>}{/* 25.0.0 */}
      {b.occasion && <p>🎉 {b.occasion}</p>}
      {b.prefs && <p>🎚️ {b.prefs}</p>}
      {b.notes && <p>📝 {b.notes}</p>}
      <div className="s23-copy"><code>{join}</code><button type="button" onClick={() => navigator.clipboard?.writeText(join)}>Αντιγραφή κοινού συνδέσμου</button></div>
      <div className="ca-row">Κατάσταση: {Object.entries(ST).map(([k, l]) => <button key={k} aria-pressed={b.status === k} onClick={() => run(() => api.patch(b.id, { status: k }))}>{l}</button>)}</div>
      <div className="ca-row">📅 Αλλαγή ημερομηνίας: <input type="date" min={iso(new Date())} value={day || b.date} onChange={(e) => setDay(e.target.value)} aria-label="Νέα ημερομηνία κράτησης" /><button disabled={!day || day === b.date} onClick={() => run(async () => { await api.patch(b.id, { date: day }); setNote(`Η κράτηση ${b.id} πήγε στις ${fmtDay(day)}.`); setDay(''); })}>Αλλαγή</button></div>
      <h4>Συμμετοχές</h4>
      <table className="ca-table"><thead><tr><th>Όνομα</th><th>Έγκριση</th><th>Στοιχεία που λείπουν</th></tr></thead><tbody>{b.intakes.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.approved ? '✔ Εγκρίθηκε' : '… Εκκρεμεί (έγκριση από Φόρμες)'}</td><td>{x.missing.length ? x.missing.join(', ') : '—'}</td></tr>)}</tbody></table>
      <p>Ολοκληρωμένες {done} · εκκρεμούν {Math.max(0, (b.size || 0) - done)} · εγκεκριμένες {approved} · με ελλείψεις {missing.length}</p>
      <h4>Πρόσκληση & άφιξη</h4>
      <div className="ca-grid">
        <label>Ώρα άφιξης <input type="time" defaultValue={b.arrival} onBlur={(e) => run(() => api.patch(b.id, { arrival: e.target.value }))} /></label>
        <label>Πρότυπο πρόσκλησης <select defaultValue={b.template} onChange={(e) => run(() => api.patch(b.id, { template: e.target.value }))}>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label>Τοποθεσία <input defaultValue={b.location} onBlur={(e) => run(() => api.patch(b.id, { location: e.target.value }))} /></label>
        <label><input type="checkbox" checked={!!b.locationOn} onChange={(e) => run(() => api.patch(b.id, { locationOn: e.target.checked }))} /> Εμφάνιση τοποθεσίας στις προσκλήσεις</label>
        <label>Οδηγίες για όλη την παρέα<textarea rows={3} defaultValue={b.instructions} onBlur={(e) => run(() => api.patch(b.id, { instructions: e.target.value }))} /></label>
        <label>Κωδικός παρτίδας (σύνδεση μετά το check-in) <input defaultValue={b.sessionCode} onBlur={(e) => run(() => api.patch(b.id, { sessionCode: e.target.value.toUpperCase() }))} /></label>
      </div>
      <div className="ca-row"><button onClick={() => run(() => api.invite(b.id, true))}>✉ Προσκλήσεις για τις εγκεκριμένες</button><button onClick={() => run(() => api.invite(b.id, false))}>✉ Προσκλήσεις για όλες τις φόρμες</button></div>
      {(b.members || []).length > 0 && <table className="ca-table"><thead><tr><th>Όνομα</th><th>Κωδικός</th><th>Προσωπικός σύνδεσμος</th><th>Ώρα</th><th>Οδηγίες</th><th>Villa Pass (σύνδεσμος καλεσμένης)</th><th>Άφιξη</th></tr></thead><tbody>{b.members.map((m) => { const link = `${location.origin}/me/${m.token}`; return <tr key={m.token}>
        <td>{m.name}</td><td><code>{m.code}</code></td>
        <td><button onClick={() => navigator.clipboard?.writeText(link)}>Αντιγραφή</button> <a href={`/me/${m.token}?invite=1`} target="_blank" rel="noreferrer">Πρόσκληση</a></td>
        <td><input type="time" defaultValue={m.arrival} onBlur={(e) => run(() => api.member(m.token, { arrival: e.target.value }))} /></td>
        <td><input defaultValue={m.instructions} onBlur={(e) => run(() => api.member(m.token, { instructions: e.target.value }))} /></td>
        <td><input placeholder="…/villa#…/guest/…" defaultValue={m.villaId ? `/villa#${m.villaId}/guest/${m.villaToken}` : ''} onBlur={(e) => { const v = parseVilla(e.target.value); if (v || !e.target.value) run(() => api.member(m.token, v || { villaId: '', villaToken: '' })); else setNote('Επικόλλησε τον σύνδεσμο καλωσορίσματος της καλεσμένης από το Villa Studio.'); }} /></td>
        <td>{m.arrived ? '✔' : '—'}</td></tr>; })}</tbody></table>}
      <div className="ca-row">🔁 Ξανά μαζί (ίδια εμπειρία, μέγεθος, αρχηγός): <input type="date" value={again} onChange={(e) => setAgain(e.target.value)} aria-label="Νέα ημερομηνία" /><button disabled={!again || !(b.members || []).length} onClick={() => run(() => api.again(b.members[0].token, again))}>Νέα κράτηση</button>{!(b.members || []).length && <small>χρειάζεται πρώτα προσκλήσεις</small>}{b.next && <span>→ {b.next}</span>}{b.again && <span>← από {b.again}</span>}</div>
      <div className="ca-row"><button onClick={() => { if (window.confirm('Διαγραφή κράτησης;')) run(() => api.remove(b.id)); }}>🗑 Διαγραφή κράτησης</button></div>
    </div>}
  </div>;
}

export default function Bookings() {
  const [d, setD] = useState(null), [note, setNote] = useState(''), [filter, setFilter] = useState(''), [templates, setTemplates] = useState([]);
  const reload = () => api.bookings().then(setD).catch((e) => setNote(e?.message || 'Σφάλμα'));
  useEffect(() => { reload(); loadLive().then((c) => setTemplates(c.templates)); }, []);
  if (!d) return <div className="ca-pane"><p>{note || '…'}</p></div>;
  const cal = { booked: [], blocked: d.blocks.map((x) => x.date), waitlist: {} };
  d.bookings.forEach((b) => { if (['pending', 'approved'].includes(b.status)) for (let i = 0; i < (b.days || 1); i++) cal.booked.push(addDays(b.date, i)); if (b.status === 'waitlist') cal.waitlist[b.date] = (cal.waitlist[b.date] || 0) + 1; });
  const list = d.bookings.filter((b) => !filter || b.status === filter);
  return <div className="ca-pane s23a">
    {note && <p className="ca-note">{note}</p>}
    <Calendar data={cal} admin bookings={d.bookings} onBlock={(date, on) => api.block(date, on).then(reload).catch((e) => setNote(e.message))} />
    <div className="ca-row"><b>Κρατήσεις ({d.bookings.length})</b><button aria-pressed={!filter} onClick={() => setFilter('')}>Όλες</button>{Object.entries(ST).map(([k, l]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l} ({d.bookings.filter((b) => b.status === k).length})</button>)}<button onClick={reload}>↻</button></div>
    {list.map((b) => <Booking key={b.id} b={b} reload={reload} templates={templates} setNote={setNote} />)}
    {!list.length && <p>Καμία κράτηση.</p>}
  </div>;
}
