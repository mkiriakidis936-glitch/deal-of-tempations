// 23.3.2 · Κοινός σύνδεσμος συμμετοχής της παρέας (/join/:code): κάθε μέλος συμπληρώνει τη δική του υπάρχουσα φόρμα.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from './store';
import { fmtDay, addDays } from './Calendar';
import { art23 } from './model';
import './site23.css';

export default function Join() {
  const { code } = useParams();
  const [g, setG] = useState(null), [err, setErr] = useState('');
  useEffect(() => { document.title = 'DEAL OF TEMPATIONS — Συμμετοχή'; api.group(code).then(setG).catch((e) => setErr(e?.message || 'Ο σύνδεσμος δεν ισχύει.')); }, [code]);
  if (err) return <div className="s23-me"><p>{err}</p></div>;
  if (!g) return <div className="s23-me"><p>…</p></div>;
  const form = `${g.form}${g.form.includes('?') ? '&' : '?'}group=${encodeURIComponent(g.code)}${g.edition === 'summer' ? '&edition=summer' : ''}`; // 25.0.0
  return (
    <div className="s23-me">
      {art23('s23_join') && <img className="s23-me-head" src={art23('s23_join')} alt="" />}
      <div className="s23-me-logo">DEAL OF TEMPATIONS</div>
      <h1>{g.experience}{g.edition === 'summer' ? ' · ☀️ Summer Edition' : ''}</h1>
      <p>{fmtDay(g.date)}{g.days > 1 ? ` – ${fmtDay(addDays(g.date, g.days - 1))}` : ''}</p>
      <p>Η {g.leader} σε προσκαλεί στην παρέα της.</p>
      <p>Φόρμες που έχουν σταλεί: <b>{g.done}</b>{g.size ? ` / ${g.size}` : ''}</p>
      {g.status === 'waitlist' && <p className="s23-msg">Η κράτηση είναι σε λίστα αναμονής.</p>}
      {g.status === 'cancelled' ? <p className="s23-msg">Η κράτηση ακυρώθηκε.</p> : <a className="s23-btn s23-btn--gold" href={form}>Συμπλήρωσε τη φόρμα σου</a>}
    </div>
  );
}
