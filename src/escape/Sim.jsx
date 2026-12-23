// 22.0.0 · ESCAPE SIMULATOR μέσα στον Simulator Pro: έλεγχος σχεδίου και δοκιμαστική εκτέλεση κάθε αποθηκευμένου Escape Room.
import React, { useEffect, useState } from 'react';
import { fetchOverrides } from '@/lib/media';
import { validate, simulate } from './engine';

export default function EscapeSim() {
  const [list, setList] = useState([]); const [res, setRes] = useState({}); const [err, setErr] = useState('');
  useEffect(() => { let alive = true; fetchOverrides().then((a) => alive && setList(a?.value?.escapeRooms || [])).catch((e) => setErr(e.message)); return () => { alive = false; }; }, []);
  const run = (d) => setRes((r) => ({ ...r, [d.id]: { v: validate(d), s: simulate(d) } }));
  return <div className="s19-page">
    {err && <p>{err}</p>}
    {!list.length && <p>Δεν υπάρχουν αποθηκευμένα Escape Rooms (Admin → Παιχνίδι → 🔐 Escape Designer).</p>}
    {list.length > 0 && <button type="button" onClick={() => list.forEach(run)}>▶ Έλεγχος όλων</button>}
    {list.map((d) => { const r = res[d.id]; return <section key={d.id} className="s19-card">
      <h3>{d.name} <button type="button" onClick={() => run(d)}>▶ Έλεγχος</button></h3>
      {r && <>
        <p>{r.v.ok ? '✔ Έγκυρο' : '✕ Σφάλματα'} · προσβάσιμοι γρίφοι {r.v.reachable}/{r.v.total} · εκτέλεση: {r.s.outcome || 'δεν ολοκληρώθηκε'} ({r.s.solved}/{r.s.total}) · επαναφορά μετά από αποσύνδεση {r.s.restoreOk ? '✔' : '✕'}</p>
        <ul>{r.v.issues.map((x, i) => <li key={i}>{x.level === 'error' ? '✕' : '⚠'} {x.text}</li>)}</ul>
      </>}
    </section>; })}
  </div>;
}
