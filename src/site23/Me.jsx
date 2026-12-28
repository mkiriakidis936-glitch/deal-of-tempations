// 23.5 · ΠΡΟΣΩΠΙΚΗ ΣΕΛΙΔΑ ΣΥΜΜΕΤΟΧΗΣ (/me/:token) · αντίστροφη μέτρηση, πρόσκληση, εισιτήριο, φόρμα, προετοιμασία, πρόγραμμα, άφιξη, επικοινωνία.
// Αξιοποιεί τις υπάρχουσες λειτουργίες της Villa (Digital VIP Pass, Welcome Package, Packing List, Room Assignment, ενημερώσεις).
import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { request } from '@/api/apiClient';
import { api, loadLive } from './store';
import { enableMePush } from '@/lib/push'; // 23.1.0
import Calendar from './Calendar';
import { isVideoUrl } from '@/lib/mediaKind';
import Invitation from './Invitation';
import { fmtDay } from './Calendar';
import { newTemplate, art23 } from './model';
import './site23.css';

export const DEMO_ME = { name: 'Μαρία', experience: 'Κλασικό Deal', duration: '', date: new Date(Date.now() + 5.5 * 864e5).toISOString().slice(0, 10), days: 1, arrival: '21:00', code: 'DEMO42', qr: 'dot23:demo', location: '', instructions: '', template: 'classic', arrived: false, sessionCode: '', villa: null, form: '/forms', group: 'DOT-DEMO00', program: '', contact: {} };

function Count({ date, arrival }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const at = new Date(`${date}T${/^\d{2}:\d{2}$/.test(arrival || '') ? arrival : '00:00'}:00`).getTime();
  const left = Math.max(0, at - now);
  const d = Math.floor(left / 864e5), h = Math.floor((left % 864e5) / 36e5);
  return <div className="s23-count"><b>{String(d).padStart(2, '0')}</b><small>ΗΜΕΡΕΣ</small><b>{String(h).padStart(2, '0')}</b><small>ΩΡΕΣ</small></div>;
}

// 23.1.0 · Teaser countdown: ένα μυστικό ξεκλειδώνει κάθε μέρα μέχρι τη βραδιά.
function Teasers({ me }) {
  // 23.1.1 · χωρίς δικά σου teasers: οι 3 φωτογραφίες της εμπειρίας (7, 3, 1 μέρα πριν)
  const at0 = new Date(`${me.date}T12:00:00`).getTime();
  const list = me.teasers?.length ? me.teasers : [7, 3, 1].map((d) => ({ days: d, media: art23(`s23_teaser_${me.kind}_${d}`), text: '' })).filter((t) => t.media).map((t) => (Date.now() >= at0 - t.days * 864e5 ? { ...t, open: true } : { days: t.days, open: false }));
  if (!list.length) return null;
  const at = new Date(`${me.date}T12:00:00`).getTime();
  return <div className="s23-teasers"><h3>ΤΑ ΜΥΣΤΙΚΑ ΤΗΣ ΒΡΑΔΙΑΣ</h3>{list.map((t, i) => t.open
    ? <div key={i} className="s23-teaser is-open">{t.media && (isVideoUrl(t.media) ? <video src={t.media} controls playsInline /> : <img src={t.media} alt="" />)}{t.text && <p>{t.text}</p>}</div>
    : <div key={i} className="s23-teaser"><b>🔒</b><span>Ξεκλειδώνει σε {Math.max(1, Math.ceil((at - t.days * 864e5 - Date.now()) / 864e5))} {Math.ceil((at - t.days * 864e5 - Date.now()) / 864e5) > 1 ? 'μέρες' : 'μέρα'}</span></div>)}</div>;
}
// 23.1.0 · «Ξανά μαζί»: η παρέα ξανακλείνει με ένα κλικ (ίδια εμπειρία, ίδιο μέγεθος, ίδια αρχηγός).
function Again({ me, onDone }) {
  const [open, setOpen] = useState(false), [cal, setCal] = useState(null), [date, setDate] = useState(''), [free, setFree] = useState(true), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const [edition, setEdition] = useState(me.edition === 'summer' ? 'summer' : 'winter'); // 25.1.0
  const head = art23('s23_again') ? <img className="s23-secimg" src={art23('s23_again')} alt="" /> : null;
  if (me.again) { const form = `${me.again.form}${me.again.form.includes('?') ? '&' : '?'}group=${encodeURIComponent(me.again.code)}&prefill=${encodeURIComponent(me.token)}${me.again.edition === 'summer' ? '&edition=summer' : ''}`; return <div className="s23-me-box">{head}<p>🔁 Νέα βραδιά: <b>{fmtDay(me.again.date)}</b>{me.again.status === 'waitlist' ? ' · λίστα αναμονής' : ''}</p><a className="s23-btn s23-btn--gold" href={form}>Συμπλήρωσε τη φόρμα σου (με τις απαντήσεις της προηγούμενης φοράς)</a></div>; }
  if (!open) return <div className="s23-again">{head}<button type="button" className="s23-btn s23-btn--gold" onClick={() => { setOpen(true); api.calendar().then(setCal).catch(() => setCal({})); }}>🔁 ΞΑΝΑ ΜΑΖΙ</button></div>;
  const go = async (waitlist) => { setBusy(true); setMsg(''); try { await api.again(me.token, date, waitlist, edition); onDone(); } catch (e) { setMsg(e?.message || 'Δεν στάλθηκε.'); } finally { setBusy(false); } };
  return <div className="s23-me-box">{head}<p>Ίδια εμπειρία ({me.experience}), ίδια παρέα.</p><div className="s23-row">{[['winter', '❄️ Κανονική'], ['summer', '☀️ Summer Edition']].map(([id, l]) => <button key={id} type="button" className={`s23-btn${edition === id ? ' s23-btn--gold' : ''}`} onClick={() => setEdition(id)}>{l}</button>)}</div><p>Διάλεξε ημερομηνία:</p>{cal && <Calendar data={cal} value={date} days={me.days || 1} onPick={(d, f) => { setDate(d); setFree(f); }} />}{msg && <p className="s23-msg">{msg}</p>}<div className="s23-row"><button type="button" className="s23-btn s23-btn--gold" disabled={!date || busy || !free} onClick={() => go(false)}>Αίτηση</button>{date && !free && <button type="button" className="s23-btn" disabled={busy} onClick={() => go(true)}>Λίστα αναμονής</button>}</div></div>;
}
function Remind({ me }) {
  const [on, setOn] = useState(!!me.remind), [msg, setMsg] = useState('');
  if (on) return <p className="s23-ok">🔔 Οι υπενθυμίσεις είναι ενεργές (7 μέρες, 1 μέρα και 3 ώρες πριν).</p>;
  return <div><button type="button" className="s23-btn" onClick={async () => { setMsg(''); try { await enableMePush(me.token); setOn(true); } catch (e) { setMsg(e?.message || 'Δεν ενεργοποιήθηκαν.'); } }}>🔔 Θέλω υπενθυμίσεις</button>{msg && <p className="s23-msg">{msg}</p>}</div>;
}

export function MeView({ me, templates = [], contact = {}, reload = () => {} }) {
  const [tab, setTab] = useState('');
  const [villa, setVilla] = useState(null);
  const t = templates.find((x) => x.id === me.template) || templates[0] || newTemplate('classic');
  useEffect(() => { if (!me.villa) return; request('POST', `/api/villa/visit/${encodeURIComponent(me.villa.id)}`, { token: me.villa.token, type: 'view' }).then((x) => setVilla(x)).catch(() => setVilla(null)); }, [me.villa?.id, me.villa?.token]); // eslint-disable-line react-hooks/exhaustive-deps
  const c = { ...contact, ...(me.contact || {}) };
  const B = (k, l) => <button type="button" className="s23-me-btn" aria-pressed={tab === k} onClick={() => setTab(tab === k ? '' : k)}>{l}</button>;
  return (
    <div className="s23-me">
      {art23('s23_me') && <img className="s23-me-head" src={art23('s23_me')} alt="" />}
      <div className="s23-me-logo">DEAL OF TEMPATIONS</div>
      <h1>Καλώς ήρθες, {me.name}</h1>
      {me.arrived ? <p className="s23-ok">✔ Η άφιξή σου καταχωρίστηκε.</p> : <Count date={me.date} arrival={me.arrival} />}
      {me.past ? <Again me={me} onDone={reload} /> : !me.arrived && me.token && <Remind me={me} />}{/* 23.1.0 */}
      {!me.past && !me.arrived && <Teasers me={me} />}
      {me.arrived && me.sessionCode && <a className="s23-btn s23-btn--gold" href={`/play?code=${encodeURIComponent(me.sessionCode)}`}>▶ ΜΠΕΣ ΣΤΟ ΠΑΙΧΝΙΔΙ</a>}
      <div className="s23-me-list">
        {B('invite', 'Η ΠΡΟΣΚΛΗΣΗ ΜΟΥ')}
        {tab === 'invite' && <Invitation t={t} v={me} />}
        {B('ticket', 'ΤΟ ΕΙΣΙΤΗΡΙΟ ΜΟΥ')}
        {tab === 'ticket' && <div className="s23-ticket"><b>{me.experience}</b><span>{fmtDay(me.date)}{me.arrival ? ` · ${me.arrival}` : ''}</span><div className="s23-qr"><QRCodeSVG value={me.qr} size={180} includeMargin /></div><span className="s23-code">{me.code}</span><small>Δείξε το QR στην άφιξη.</small>
          {me.villa && <a className="s23-btn" href={`/villa#${me.villa.id}/guest/${me.villa.token}`}>Digital VIP Pass</a>}</div>}
        {B('form', 'Η ΦΟΡΜΑ ΜΟΥ')}
        {tab === 'form' && <div className="s23-me-box"><p>Η φόρμα συμμετοχής σου.</p><a className="s23-btn" href={`${me.form}${me.form.includes('?') ? '&' : '?'}group=${encodeURIComponent(me.group)}${me.edition === 'summer' ? '&edition=summer' : ''}`} /* 26.0.0 · κρατά το Summer */>Άνοιγμα φόρμας</a></div>}
        {B('prep', 'ΠΡΟΕΤΟΙΜΑΣΙΑ')}
        {tab === 'prep' && <div className="s23-me-box">{villa?.welcome && <><h3>Welcome Package</h3><p>{villa.welcome}</p></>}{villa?.packing?.length > 0 && <><h3>Packing List</h3><ul>{villa.packing.map((x) => <li key={x}>{(villa.packed || []).includes(x) ? '✔' : '▫'} {x}</li>)}</ul></>}{villa?.room && <><h3>Room Assignment</h3><p>{villa.room}{villa.roomText ? ` · ${villa.roomText}` : ''}</p></>}{(villa?.items || []).length > 0 && <><h3>Προσωπικές ενημερώσεις</h3><ul>{villa.items.map((x) => <li key={x.id}>{x.text}</li>)}</ul></>}{!villa && <p>Οι πληροφορίες προετοιμασίας θα εμφανιστούν εδώ όταν τις ορίσει η διοργανώτρια.</p>}</div>}
        {B('program', 'ΠΡΟΓΡΑΜΜΑ')}
        {tab === 'program' && <div className="s23-me-box"><p style={{ whiteSpace: 'pre-line' }}>{me.program || 'Το πρόγραμμα θα ανακοινωθεί.'}</p></div>}
        {B('arrival', 'ΟΔΗΓΙΕΣ ΑΦΙΞΗΣ')}
        {tab === 'arrival' && <div className="s23-me-box"><p>{fmtDay(me.date)}{me.arrival ? ` · ${me.arrival}` : ''}</p>{me.location && <p>📍 {me.location}</p>}<p style={{ whiteSpace: 'pre-line' }}>{me.instructions || 'Οι οδηγίες άφιξης θα εμφανιστούν εδώ.'}</p></div>}
        {B('contact', 'ΕΠΙΚΟΙΝΩΝΙΑ')}
        {tab === 'contact' && <div className="s23-me-box">{c.phone && <p><a href={`tel:${c.phone}`}>📞 {c.phone}</a></p>}{c.email && <p><a href={`mailto:${c.email}`}>✉ {c.email}</a></p>}{c.instagram && <p>📷 {c.instagram}</p>}{c.text && <p>{c.text}</p>}</div>}
      </div>
    </div>
  );
}

export default function Me() {
  const { token } = useParams();
  const [params] = useSearchParams();
  const [me, setMe] = useState(null), [err, setErr] = useState(''), [site, setSite] = useState(null);
  const demo = token === 'demo';
  useEffect(() => { document.title = 'DEAL OF TEMPATIONS — Η συμμετοχή μου'; loadLive().then(setSite); if (demo) { setMe(DEMO_ME); return; } api.me(token).then(setMe).catch((e) => setErr(e?.message || 'Ο σύνδεσμος δεν ισχύει.')); }, [token, demo]);
  const reload = () => { if (!demo) api.me(token).then(setMe).catch(() => {}); };
  if (err) return <div className="s23-me"><p>{err}</p></div>;
  if (!me || !site) return <div className="s23-me"><p>…</p></div>;
  const t = site.templates.find((x) => x.id === me.template) || site.templates[0];
  if (params.get('invite') === '1') return <div className="s23-full"><Invitation t={t} v={me} /></div>;
  return <MeView me={me} templates={site.templates} contact={site.contact} reload={reload} />;
}
