// 23.1–23.3 · THE EXPERIENCE WEBSITE · αρχική, μενού από το Admin, σελίδες εμπειριών, Experience Explorer, σύγκριση, ημερολόγιο και αίτηση παρέας.
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { contArt } from '@/lib/movieArt';
import { escapeRooms } from '@/escape/store';
import { activePlan, world } from '@/world/config';
import VillaPlan from '@/world/Villa';
import Calendar, { addDays, fmtDay } from './Calendar';
import { api } from './store';
import { EXPERIENCE_KINDS, art23 } from './model';
import { S23_PHOTOS } from '@/data/modes/s23Media'; // 24.0.1
import { summerArt } from '@/lib/season'; // 24.0.1
import { getSiteContent } from '@/data/siteContent';
import { sitePhotoPool, MYSTERY } from '@/components/site/SiteV2';
import BachSiteCard from '@/components/bachelorette/BachSiteCard'; // 25.0.0
import { PHOTO, FILM } from '@/data/brandArt';
import { isVideoUrl } from '@/lib/mediaKind';
import { VaultGate, PhotoTrailer, TrialsPage } from './Extras28'; // 28.1.0
import { movieArt } from '@/lib/movieArt';
import './site23.css';

// Όπου το νέο Site δεν έχει ακόμα δικό του περιεχόμενο, δείχνει το υπάρχον υλικό του σημερινού Site (κείμενα, φωτογραφίες, FAQ).
const OLD = () => ({ home: getSiteContent('home'), movie: getSiteContent('movie') });
const villaPhotos = () => Array.from({ length: 12 }, (_, i) => movieArt('exp_map_' + String(i + 1).padStart(2, '0'))).filter(Boolean);
const photosOf = (s, skip = []) => (s.photos?.length ? s.photos : sitePhotoPool()).filter((u) => !skip.includes(u));
const trailerOf = (s) => s.video || FILM.siteTrailer || '';
const gameText = (s) => s.text || (OLD().movie.scenario || []).join('\n\n');
const faqOf = (c) => (c.faq?.length ? c.faq : OLD().home.faq || []);
// Ενότητα που δεν έχει τίποτα να δείξει δεν αφήνει κενό (και η σελίδα χωρίς τίποτα κρύβεται από το μενού).
export function hasBody(s, c) {
  if (s.visible === false) return false;
  switch (s.type) {
    case 'photos': return photosOf(s, [heroOf(null, c)]).length > 0;
    case 'logo': return !!c.brand.logo;
    case 'trailer': return !!trailerOf(s);
    case 'text': return !!(s.title === 'ΤΟ ΠΑΙΧΝΙΔΙ' ? gameText(s) : s.text);
    case 'experiences': case 'explorer': case 'compare': return exps(c).length > 0;
    case 'faq': return faqOf(c).length > 0;
    case 'buttons': return (s.buttons || []).length > 0;
    case 'world': return false; // 28.0.0 · ο κόσμος (3D) αφαιρέθηκε
    case 'villa': return !!activePlan(world()) || villaPhotos().length > 0;
    case 'escape': return escapeRooms().length > 0;
    case 'story': return highlightsOf().length > 0; // 25.0.0
    case 'info': return infoOf().length > 0;
    default: return true;
  }
}

const BANNER = { trials: 's23_game', game: 's23_game', experiences: 's23_experiences', world: 's23_world', villa: 's23_villa', escape: 's23_escape', photos: 's23_photos', availability: 's23_availability', apply: 's23_apply', contact: 's23_contact', invite: 's23_invite' };
const visibleMenu = (c) => [...c.menu].filter((m) => m.visible !== false).sort((a, b) => a.order - b.order);
const exps = (c) => (c.experiences || []).filter((e) => e.visible !== false);
const freeFor = (cal, d, days) => Array.from({ length: days }, (_, i) => addDays(d, i)).every((x) => !(cal.booked || []).includes(x) && !(cal.blocked || []).includes(x));
function nextFree(cal, days, from = new Date().toISOString().slice(0, 10)) { for (let i = 0; i < 365; i++) { const d = addDays(from, i); if (freeFor(cal, d, days)) return d; } return ''; }

function Logo({ c }) { return <div className="s23-logo">{c.brand.logo ? <img src={c.brand.logo} alt="DEAL OF TEMPATIONS" /> : <b>{c.brand.title || 'DEAL OF TEMPATIONS'}</b>}</div>; }
// 23.0.3 · Ολόκληρη η φωτογραφία, σε όλο το πλάτος: η εικόνα δεν κόβεται, το περιθώριο γεμίζει με θολωμένη την ίδια.
export function Banner({ src, children, tall = false }) {
  if (!src) return null;
  return <div className={`s23-bn${tall ? ' is-tall' : ''}`}>
    <i className="s23-bn-blur" data-fit="cover" style={{ backgroundImage: `url("${src}")` }} aria-hidden="true" />
    <img className="s23-bn-img" src={src} alt="" />
    {children && <div className="s23-bn-txt">{children}</div>}
  </div>;
}
export const heroOf = (s, c) => s?.photos?.[0] || c.brand.hero || art23('s23_hero') || [PHOTO.siteHero, PHOTO.siteHero2].find((u) => u && !isVideoUrl(u)) || '';
function Hero({ c, s, go }) {
  const h = OLD().home;
  const bg = heroOf(s, c);
  const over = c.brand.overline || h.overline, tag = s.text || c.brand.tagline || h.tagline;
  const body = <>
    {over && <small>{over}</small>}<h1>{s.title || c.brand.title || (h.titleLines || []).join(' ')}</h1>{tag && <p>{tag}</p>}
    <div className="s23-row"><button type="button" className="s23-btn s23-btn--gold" onClick={() => go('apply')}>Αίτηση συμμετοχής</button><button type="button" className="s23-btn" onClick={() => go('experiences')}>Οι εμπειρίες</button></div>
  </>;
  return bg ? <Banner src={bg} tall>{body}</Banner> : <header className="s23-hero">{body}</header>;
}
// 25.0.0 · ☀️ Summer Edition: κάρτα στην αρχική + δική της σελίδα. Μόνο αληθινές καλοκαιρινές φωτογραφίες (όσες ανέβηκαν «…_summer»).
const sArt = (slot) => { const wide = typeof window !== 'undefined' && window.innerWidth > 900; return wide ? summerArt(`${slot}_tv`) || summerArt(slot) : summerArt(slot) || summerArt(`${slot}_tv`); };
const summerList = () => [...new Set(S23_PHOTOS.map(([, slot]) => sArt(slot)).filter(Boolean))];
const summerHero = () => sArt('s23_hero') || summerList()[0] || '';
const SUMMER_POINTS = [
  ['🏝️', 'Πέντε καλοκαιρινοί κόσμοι', 'Πισίνα, παραλία, beach bar, σκάφος και ταράτσα: κάθε πράξη της βραδιάς σε άλλο σκηνικό.'],
  ['👙', 'Καλοκαιρινό ντύσιμο', 'Μαγιό και σαγιονάρες στη θέση των πιτζαμών, στα χρώματα κάθε παίκτριας.'],
  ['🎬', 'Καλοκαιρινές οθόνες', 'Φωτογραφίες, κάρτες και βίντεο της βραδιάς αλλάζουν όλα σε καλοκαιρινά.'],
];
function SummerTeaser({ go }) {
  const img = summerHero();
  return <div className="s23-summer">
    {img && <img className="s23-summer__img" src={img} alt="" loading="lazy" />}
    <div className="s23-summer__txt">
      <small>ΝΕΟ · ΚΑΛΟΚΑΙΡΙ</small>
      <h2>☀️ SUMMER EDITION</h2>
      <p>Το ίδιο παιχνίδι, με τους ίδιους κανόνες και τις ίδιες κάρτες, μεταφέρεται στον ήλιο και τη θάλασσα.</p>
      <div className="s23-row"><button type="button" className="s23-btn s23-btn--gold" onClick={() => go('summer')}>Δες το Summer Edition</button><button type="button" className="s23-btn" onClick={() => go('apply', { edition: 'summer' })}>Κράτησε Summer Edition</button></div>
    </div>
  </div>;
}
function SummerPage({ go }) {
  const img = summerHero(); const list = summerList();
  const head = <><small>ΝΕΟ · ΚΑΛΟΚΑΙΡΙ</small><h1>SUMMER EDITION</h1><p>Το DEAL OF TEMPATIONS μεταφέρεται στον ήλιο και τη θάλασσα.</p><div className="s23-row"><button type="button" className="s23-btn s23-btn--gold" onClick={() => go('apply', { edition: 'summer' })}>Κράτησε Summer Edition</button></div></>;
  return <>
    {img ? <Banner src={img} tall>{head}</Banner> : <header className="s23-hero">{head}</header>}
    <div className="s23-points">{SUMMER_POINTS.map(([i, t, x]) => <div key={t} className="s23-point"><span>{i}</span><b>{t}</b><p>{x}</p></div>)}</div>
    {list.length > 0 && <><h2 className="s23-h2" style={{ marginTop: 40 }}>ΦΩΤΟΓΡΑΦΙΕΣ</h2><Photos s={{ photos: list }} /></>}
  </>;
}
function Mystery() {
  const pool = sitePhotoPool(); const pics = pool.slice(1, 4).length === 3 ? pool.slice(1, 4) : pool.slice(0, 3);
  return <div className="s23-points s23-points--photo">{MYSTERY.map(([t, x], i) => <div key={t} className="s23-point">{pics[i] && <img src={pics[i]} alt="" loading="lazy" />}<b>{t}</b><p>{x}</p></div>)}</div>;
}
const highlightsOf = () => OLD().movie.highlights || [];
const infoOf = () => OLD().movie.info || [];
function Photos({ s, skip = [] }) { const [z, setZ] = useState(''); const list = photosOf(s, skip); return list.length ? <div className="s23-photos">{list.map((p) => <button key={p} type="button" onClick={() => setZ(p)}><img src={p} alt="" loading="lazy" /></button>)}{z && <button type="button" className="s23-zoom" onClick={() => setZ('')}><img src={z} alt="" /></button>}</div> : null; }
function Continents() {
  const [o, setO] = useState('');
  return <div className="s23-conts">{CONTINENTS.map((k) => <button key={k.id} type="button" aria-pressed={o === k.id} className="s23-cont" onClick={() => setO(o === k.id ? '' : k.id)}>{contArt('icon', k.id) && <img src={contArt('icon', k.id)} alt="" />}<b>{k.no}. {k.short}</b>{o === k.id && <>{art23(`s23_cont_${k.id}`) && <img className="s23-cont-photo" src={art23(`s23_cont_${k.id}`)} alt="" />}<span>{k.text}</span></>}</button>)}</div>;
}
const coverOf = (e) => e.cover || art23('s23_exp_' + e.kind) || '';
function ExpCard({ e, open }) { return <button type="button" className="s23-exp" onClick={() => open(e.id)}>{coverOf(e) ? <img src={coverOf(e)} alt="" loading="lazy" /> : <span className="s23-exp-ph">{e.name}</span>}<b>{e.name}</b><small>{[e.duration, e.players && `${e.players} συμμετέχουσες`].filter(Boolean).join(' · ')}</small>{e.showPrice && e.price && <em>{e.price}</em>}</button>; }
function ExpPage({ e, cal, apply, back }) {
  const nf = nextFree(cal, e.days || 1);
  return <article className="s23-exp-page">
    <button type="button" className="s23-link" onClick={back}>← Όλες οι εμπειρίες</button>
    <Banner src={coverOf(e)} />
    <h2>{e.name}</h2>
    <p className="s23-desc">{e.desc || (['classic', 'h48', 'h72'].includes(e.kind) ? (OLD().movie.scenario || []).join('\n\n') : '')}</p>
    <dl className="s23-facts">{e.duration && <><dt>Διάρκεια</dt><dd>{e.duration}</dd></>}{e.players && <><dt>Συμμετέχουσες</dt><dd>{e.players}</dd></>}{e.services && <><dt>Παρεχόμενες υπηρεσίες</dt><dd>{e.services}</dd></>}{e.games && <><dt>Παιχνίδια</dt><dd>{e.games}</dd></>}{e.stay && <><dt>Διαμονή</dt><dd>{e.stay}</dd></>}<dt>Διαθεσιμότητα</dt><dd>{nf ? `Επόμενη διαθέσιμη: ${fmtDay(nf)}` : 'Δεν υπάρχει διαθέσιμη ημερομηνία'}</dd>{e.showPrice && e.price && <><dt>Τιμή</dt><dd>{e.price}</dd></>}</dl>
    {(() => { const g = e.photos?.length ? e.photos : [1, 2, 3].map((n) => art23(`s23_exp_${e.kind}_g${n}`)).filter(Boolean); return g.length > 0 && <Photos s={{ photos: g }} />; })()}
    <button type="button" className="s23-btn s23-btn--gold" onClick={() => apply(e.id)}>Αίτηση για {e.name}</button>
  </article>;
}
// 23.2 · EXPERIENCE EXPLORER
function Explorer({ c, cal, open, compare }) {
  const [f, setF] = useState({ size: '', date: '', hours: '', kind: '', theme: '', multi: '' });
  const themes = [...new Set(exps(c).flatMap((e) => e.themes || []))];
  const list = exps(c).filter((e) => (!f.size || ((!e.minPlayers || +f.size >= e.minPlayers) && (!e.maxPlayers || +f.size <= e.maxPlayers))) && (!f.kind || e.kind === f.kind) && (!f.theme || (e.themes || []).includes(f.theme)) && (!f.multi || (f.multi === 'multi' ? (e.days || 1) > 1 : (e.days || 1) === 1)) && (!f.hours || !e.hours || +e.hours <= +f.hours) && (!f.date || freeFor(cal, f.date, e.days || 1)));
  const set = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  return <div className="s23-explorer">
    <div className="s23-filters">
      <label>Μέγεθος παρέας <input type="number" min={1} max={40} value={f.size} onChange={set('size')} /></label>
      <label>Ημερομηνία <input type="date" value={f.date} onChange={set('date')} /></label>
      <label>Διαθέσιμος χρόνος (ώρες) <input type="number" min={1} max={96} value={f.hours} onChange={set('hours')} /></label>
      <label>Είδος <select value={f.kind} onChange={set('kind')}><option value="">Όλα</option>{EXPERIENCE_KINDS.filter(([k]) => exps(c).some((e) => e.kind === k)).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      {themes.length > 0 && <label>Θεματική <select value={f.theme} onChange={set('theme')}><option value="">Όλες</option>{themes.map((t) => <option key={t}>{t}</option>)}</select></label>}
      <label>Συμμετοχή <select value={f.multi} onChange={set('multi')}><option value="">Όλες</option><option value="single">Μονοήμερη</option><option value="multi">Πολυήμερη</option></select></label>
    </div>
    <div className="s23-exps">{list.map((e) => <div key={e.id} className="s23-exp-wrap"><ExpCard e={e} open={open} /><label className="s23-cmp"><input type="checkbox" checked={compare.ids.includes(e.id)} onChange={() => compare.toggle(e.id)} /> Σύγκριση</label></div>)}{!list.length && <p>Καμία εμπειρία δεν ταιριάζει με αυτές τις επιλογές.</p>}</div>
  </div>;
}
function Compare({ c, cal, ids }) {
  const list = (ids.length ? ids.map((id) => exps(c).find((e) => e.id === id)) : exps(c).slice(0, 3)).filter(Boolean).slice(0, 3);
  if (!list.length) return null;
  const rows = [['Διάρκεια', (e) => e.duration], ['Συμμετέχουσες', (e) => e.players], ['Περιλαμβανόμενα παιχνίδια', (e) => e.games], ['Διαμονή', (e) => e.stay], ['Διαθεσιμότητα', (e) => { const d = nextFree(cal, e.days || 1); return d ? fmtDay(d) : '—'; }], ...(list.some((e) => e.showPrice && e.price) ? [['Τιμή', (e) => (e.showPrice ? e.price : '')]] : [])];
  return <div className="s23-tablewrap"><table className="s23-compare"><thead><tr><th>Χαρακτηριστικό</th>{list.map((e) => <th key={e.id}>{e.name}</th>)}</tr></thead><tbody>{rows.map(([l, fn]) => <tr key={l}><th>{l}</th>{list.map((e) => <td key={e.id}>{fn(e) || '—'}</td>)}</tr>)}</tbody></table></div>;
}
// 23.3.2 · Αίτηση αρχηγού παρέας
// 25.0.0 · Αίτηση συμμετοχής σε 6 βήματα: εμπειρία & έκδοση → ημερομηνία → αρχηγός → παρέα → προτιμήσεις & όρια → επιβεβαίωση.
// Κάθε παίκτρια συμπληρώνει μετά τη δική της φόρμα από τον κοινό σύνδεσμο της παρέας (όλα τα πεδία της παλιάς φόρμας).
const STEPS = ['Εμπειρία', 'Ημερομηνία', 'Αρχηγός', 'Παρέα', 'Προτιμήσεις', 'Επιβεβαίωση'];
const OCCASIONS = ['Γενέθλια', 'Bachelorette', 'Παρέα φιλενάδων', 'Γιορτή', 'Άλλο'];
function Apply({ c, cal, reload, initial }) {
  const [params] = useSearchParams();
  const [f, setF] = useState({ experience: initial || exps(c)[0]?.id || '', edition: params.get('edition') === 'summer' ? 'summer' : 'winter', date: '', size: '', occasion: '', name: '', email: '', phone: '', prefs: '', notes: '', adult: false, terms: false });
  const [step, setStep] = useState(0);
  const [msg, setMsg] = useState(''), [wait, setWait] = useState(false), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { if (initial) setF((x) => ({ ...x, experience: initial })); }, [initial]);
  useEffect(() => { if (params.get('edition') === 'summer') setF((x) => ({ ...x, edition: 'summer' })); }, [params]); // eslint-disable-line react-hooks/exhaustive-deps
  const e = exps(c).find((x) => x.id === f.experience);
  const days = Math.min(3, e?.days || 1);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const send = async (waitlist = false) => {
    setBusy(true); setMsg('');
    try { const r = await api.book({ ...f, days, size: +f.size || 1, waitlist }); setDone(r); reload(); }
    catch (err) { setMsg(err?.message || 'Δεν στάλθηκε.'); setWait(/αναμονής/.test(err?.message || '')); } finally { setBusy(false); }
  };
  if (done) { const link = `${location.origin}/join/${done.code}`; return <div className="s23-done"><h3>{done.status === 'waitlist' ? 'Μπήκατε στη λίστα αναμονής' : 'Η αίτηση στάλθηκε'}</h3><p>Κοινός σύνδεσμος συμμετοχής για την παρέα:</p><div className="s23-copy"><code>{link}</code><button type="button" className="s23-btn" onClick={() => navigator.clipboard?.writeText(link)}>Αντιγραφή</button></div><p>Κάθε μέλος της παρέας ανοίγει τον σύνδεσμο και συμπληρώνει τη δική του φόρμα.</p><a className="s23-btn s23-btn--gold" href={`/join/${done.code}`}>Συμπλήρωσε τη δική σου φόρμα</a></div>; }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email);
  const okStep = [!!f.experience, !!f.date, !!(f.name.trim() && emailOk), (+f.size || 0) >= 1, true, f.adult && f.terms][step];
  const next = () => { setMsg(''); setStep((n) => Math.min(STEPS.length - 1, n + 1)); };
  return <div className="s23-apply">
    <ol className="s23-steps" aria-label="Βήματα">{STEPS.map((t, i) => <li key={t} aria-current={i === step ? 'step' : undefined} className={i < step ? 'is-done' : ''}><button type="button" disabled={i > step} onClick={() => setStep(i)}><span>{i + 1}</span>{t}</button></li>)}</ol>
    {step === 0 && <>
      <label>Εμπειρία <select value={f.experience} onChange={(ev) => setF({ ...f, experience: ev.target.value, date: '' })}>{exps(c).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <div className="s23-choice" role="radiogroup" aria-label="Έκδοση">{[['winter', '❄️ Κανονική', 'Πιτζάμες, penthouse, χειμερινές οθόνες'], ['summer', '☀️ Summer Edition', 'Μαγιό, σαγιονάρες, καλοκαιρινοί κόσμοι']].map(([id, t, x]) => <button key={id} type="button" role="radio" aria-checked={f.edition === id} onClick={() => set('edition', id)}><b>{t}</b><small>{x}</small></button>)}</div>
    </>}
    {step === 1 && <>
      <Calendar data={cal} value={f.date} days={days} onPick={(d, free) => { setF({ ...f, date: d }); setMsg(free ? '' : 'Η ημερομηνία δεν είναι διαθέσιμη — μπορείς να μπεις σε λίστα αναμονής.'); setWait(!free); }} />
      {f.date && <p>Επιλογή: <b>{fmtDay(f.date)}</b>{days > 1 ? ` έως ${fmtDay(addDays(f.date, days - 1))}` : ''}</p>}
    </>}
    {step === 2 && <div className="s23-grid2">
      <label>Όνομα αρχηγού <input value={f.name} autoComplete="name" onChange={(ev) => set('name', ev.target.value)} placeholder="π.χ. Μαρία" /></label>
      <label>Email (εδώ έρχεται η επιβεβαίωση) <input type="email" autoComplete="email" value={f.email} onChange={(ev) => set('email', ev.target.value)} placeholder="π.χ. maria@gmail.com" /></label>
      <label>Κινητό <input inputMode="tel" autoComplete="tel" value={f.phone} onChange={(ev) => set('phone', ev.target.value)} placeholder="π.χ. 69xxxxxxxx" /></label>
    </div>}
    {step === 3 && <div className="s23-grid2">
      <label>Πόσες θα είστε; <input type="number" min={1} max={40} value={f.size} onChange={(ev) => set('size', ev.target.value)} placeholder={e?.players ? `${e.players} παίκτριες` : 'π.χ. 6'} /></label>
      <label>Περίσταση <select value={f.occasion} onChange={(ev) => set('occasion', ev.target.value)}><option value="">—</option>{OCCASIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>
    </div>}
    {step === 4 && <>
      <label>Προτιμήσεις & όρια της παρέας <textarea rows={4} value={f.prefs} onChange={(ev) => set('prefs', ev.target.value)} placeholder="Τι σας αρέσει, τι δεν θέλετε στο παιχνίδι, υγεία ή αλλεργίες που πρέπει να ξέρουμε." /></label>
      <label>Σημειώσεις <textarea rows={3} value={f.notes} onChange={(ev) => set('notes', ev.target.value)} /></label>
      <p className="s23-hint">Κάθε παίκτρια συμπληρώνει μετά τη δική της φόρμα (στοιχεία, εμφάνιση, παπούτσια, νύχια, προτιμήσεις, υγεία) από τον κοινό σύνδεσμο της παρέας.</p>
    </>}
    {step === 5 && <>
      <dl className="s23-facts"><dt>Εμπειρία</dt><dd>{e?.name}{f.edition === 'summer' ? ' · ☀️ Summer Edition' : ''}</dd><dt>Ημερομηνία</dt><dd>{f.date ? fmtDay(f.date) : '—'}{days > 1 && f.date ? ` – ${fmtDay(addDays(f.date, days - 1))}` : ''}</dd><dt>Αρχηγός</dt><dd>{f.name} · {f.email}{f.phone ? ` · ${f.phone}` : ''}</dd><dt>Παρέα</dt><dd>{f.size || 1}{f.occasion ? ` · ${f.occasion}` : ''}</dd></dl>
      <label className="s23-check"><input type="checkbox" checked={f.adult} onChange={(ev) => set('adult', ev.target.checked)} /> Όλες οι συμμετέχουσες είναι 18+</label>
      <label className="s23-check"><input type="checkbox" checked={f.terms} onChange={(ev) => set('terms', ev.target.checked)} /> Διάβασα τους <a href="/terms" target="_blank" rel="noreferrer">όρους</a> και το <a href="/privacy" target="_blank" rel="noreferrer">απόρρητο</a></label>
    </>}
    {msg && <p className="s23-msg">{msg}</p>}
    <div className="s23-row">
      {step > 0 && <button type="button" className="s23-btn" onClick={() => setStep(step - 1)}>← Πίσω</button>}
      {step < STEPS.length - 1 ? <button type="button" className="s23-btn s23-btn--gold" disabled={!okStep} onClick={next}>Συνέχεια →</button>
        : <><button type="button" className="s23-btn s23-btn--gold" disabled={!okStep || busy || wait} onClick={() => send(false)}>Αποστολή αίτησης</button>{wait && <button type="button" className="s23-btn" disabled={!okStep || busy} onClick={() => send(true)}>Λίστα αναμονής</button>}</>}
    </div>
  </div>;
}
function InviteByCode() {
  const nav = useNavigate(); const [v, setV] = useState(''), [err, setErr] = useState('');
  return <form className="s23-row" onSubmit={async (e) => { e.preventDefault(); setErr(''); try { const r = await api.byCode(v); nav(`/me/${r.token}`); } catch (x) { setErr(x?.message || 'Ο κωδικός δεν βρέθηκε.'); } }}><input value={v} onChange={(e) => setV(e.target.value.toUpperCase())} placeholder="Προσωπικός κωδικός" aria-label="Προσωπικός κωδικός" /><button type="submit" className="s23-btn s23-btn--gold">Η πρόσκλησή μου</button>{err && <p className="s23-msg">{err}</p>}</form>;
}

export function Section({ s, c, cal, ctx }) {
  if (!hasBody(s, c)) return null;
  const T = s.title ? <h2 className="s23-h2">{s.title}</h2> : null;
  const body = (() => {
    switch (s.type) {
      case 'logo': return <Logo c={c} />;
      case 'hero': return <Hero c={c} s={s} go={ctx.go} />;
      case 'summer': return <SummerTeaser go={ctx.go} />; // 25.0.0
      case 'summerpage': return <SummerPage go={ctx.go} />;
      case 'mystery': return <Mystery />;
      case 'story': return <ol className="s23-high">{highlightsOf().map((h, i) => <li key={h}><span>{i + 1}</span>{h}</li>)}</ol>;
      case 'info': return <div className="s23-points">{infoOf().map((x, i) => <div key={x.title} className="s23-point"><span>{['📅', '📍', '👗', '🎒'][i] || '✦'}</span><b>{x.title}</b><p>{String(x.text || '').replace('{date}', 'Ανακοινώνεται με την πρόσκληση')}</p></div>)}</div>;
      case 'bachelorette': return <BachSiteCard />;
      case 'photos': return <Photos s={s} skip={[heroOf(null, c)]} />;
      case 'trailer': return <video className="s23-trailer" src={trailerOf(s)} controls playsInline preload="metadata" poster={s.photos?.[0]} />;
      case 'text': return <p className="s23-text">{s.title === 'ΤΟ ΠΑΙΧΝΙΔΙ' ? gameText(s) : s.text}</p>;
      case 'continents': return <Continents />;
      case 'experiences': return <div className="s23-exps">{exps(c).map((e) => <ExpCard key={e.id} e={e} open={ctx.openExp} />)}</div>;
      case 'explorer': return <Explorer c={c} cal={cal} open={ctx.openExp} compare={ctx.compare} />;
      case 'compare': return <Compare c={c} cal={cal} ids={ctx.compare.ids} />;
      case 'how': return <ol className="s23-how">{['Διάλεξε εμπειρία και ημερομηνία.', 'Η αρχηγός στέλνει την αίτηση και παίρνει τον κοινό σύνδεσμο.', 'Κάθε μέλος συμπληρώνει τη δική του φόρμα.', 'Μετά την έγκριση, η καθεμία λαμβάνει την προσωπική της πρόσκληση.'].map((t, i) => <li key={i}>{art23(`s23_how_${i + 1}`) && <img src={art23(`s23_how_${i + 1}`)} alt="" loading="lazy" />}<span>{t}</span></li>)}</ol>;
      case 'calendar': return <>{art23('s23_calendar') && <img className="s23-secimg" src={art23('s23_calendar')} alt="" />}<Calendar data={cal} /></>;
      case 'apply': return <Apply c={c} cal={cal} reload={ctx.reload} initial={ctx.applyFor} />;
      case 'faq': return <div className="s23-faq">{art23('s23_faq') && <img className="s23-secimg" src={art23('s23_faq')} alt="" />}{faqOf(c).map((q, i) => <details key={i}><summary>{q.q}</summary><p>{q.a}</p></details>)}</div>;
      case 'contact': return <div className="s23-contact">{!c.contact.text && !c.contact.phone && !c.contact.email && !c.contact.instagram && <><p>{OLD().home.finalText}</p><button type="button" className="s23-btn s23-btn--gold" onClick={() => ctx.go('apply')}>Αίτηση συμμετοχής</button></>}{c.contact.text && <p>{c.contact.text}</p>}{c.contact.phone && <a href={`tel:${c.contact.phone}`}>📞 {c.contact.phone}</a>}{c.contact.email && <a href={`mailto:${c.contact.email}`}>✉ {c.contact.email}</a>}{c.contact.instagram && <a href={c.contact.instagram.startsWith('http') ? c.contact.instagram : `https://instagram.com/${c.contact.instagram.replace('@', '')}`} target="_blank" rel="noreferrer">📷 {c.contact.instagram}</a>}</div>;
      case 'buttons': return <div className="s23-row">{(s.buttons || []).map((b, i) => <a key={i} className="s23-btn" href={b.href}>{b.label}</a>)}</div>;
      case 'villa': return activePlan(world()) ? <VillaPlan initialMode="3d" /> : <Photos s={{ photos: villaPhotos() }} />;
      case 'escape': return <div className="s23-exps">{escapeRooms().map((r) => <div key={r.id} className="s23-exp">{r.cover && <img src={r.cover} alt="" />}<b>{r.name}</b><small>{r.desc}</small></div>)}</div>;
      case 'invite': return <div className="s23-invite"><h2 className="s23-h2">{s.title || 'Η ΠΡΟΣΚΛΗΣΗ ΜΟΥ'}</h2><p>{s.text || 'Γράψε τον προσωπικό κωδικό που υπάρχει στην πρόσκλησή σου για να ανοίξεις τη σελίδα της συμμετοχής σου.'}</p><InviteByCode /></div>;
      default: return null;
    }
  })();
  if (!body) return null;
  return <section id={s.id} className={`s23-sec s23-sec--${s.type}`}>{T}{body}</section>;
}

export default function Site23({ content: c }) {
  const [params, setParams] = useSearchParams();
  const page = params.get('p') || 'home';
  const expId = params.get('exp') || '';
  const [cal, setCal] = useState({ booked: [], blocked: [], waitlist: {} });
  const [cmp, setCmp] = useState([]);
  const [applyFor, setApplyFor] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const reload = () => api.calendar().then(setCal).catch(() => {});
  useEffect(() => { reload(); document.title = c.brand.title || 'DEAL OF TEMPATIONS'; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (p, extra = {}) => { const next = new URLSearchParams(params); next.set('p', p); next.delete('exp'); Object.entries(extra).forEach(([k, v]) => next.set(k, v)); setParams(next); setMenuOpen(false); window.scrollTo({ top: 0 }); };
  const ctx = useMemo(() => ({ go, reload, applyFor, openExp: (id) => go('experiences', { exp: id }), compare: { ids: cmp, toggle: (id) => setCmp((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id].slice(-3))) } }), [cmp, applyFor, params]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageOk = (id) => id === 'home' || (c.pages[id] || []).some((x) => hasBody(x, c));
  // 28.1.0 · 🃏 «Οι Δοκιμασίες»: νέα σελίδα στο μενού, αμέσως μετά το «ΤΟ ΠΑΙΧΝΙΔΙ»
  const menu0 = visibleMenu(c).filter((m) => pageOk(m.id));
  const gi = menu0.findIndex((m) => m.id === 'game');
  const menu = menu0.some((m) => m.id === 'trials') ? menu0 : [...menu0.slice(0, gi + 1), { id: 'trials', label: 'ΟΙ ΔΟΚΙΜΑΣΙΕΣ' }, ...menu0.slice(gi + 1)];
  const custom = (c.custom || []).find((x) => x.id === page);
  const sections = custom ? custom.sections : c.pages[page] || c.pages.home;
  const exp = expId && exps(c).find((e) => e.id === expId);
  return (
    <VaultGate>{/* 28.1.0 · 🔐 είσοδος με πόρτα θησαυροφυλακίου */}
    <div className="s23">
      <nav className="s23-nav">
        <button type="button" className="s23-brand" onClick={() => go('home')}>{c.brand.title || 'DEAL OF TEMPATIONS'}</button>
        <button type="button" className="s23-burger" aria-label="Μενού" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        <div className={`s23-menu${menuOpen ? ' is-open' : ''}`}>{menu.map((m) => <button key={m.id} type="button" aria-current={page === m.id} onClick={() => go(m.id)}>{m.label}</button>)}{(c.custom || []).filter((x) => x.visible !== false && x.menu).map((x) => <button key={x.id} type="button" aria-current={page === x.id} onClick={() => go(x.id)}>{x.label}</button>)}</div>
      </nav>
      <main>
        {!exp && page !== 'home' && <Banner src={art23(BANNER[page] || '')}><h1 className="s23-bn-h1">{menu.find((m) => m.id === page)?.label || custom?.label || ''}</h1></Banner>}{/* 23.0.3 */}
        {!exp && page === 'home' && <PhotoTrailer photos={sitePhotoPool()} />}{/* 28.1.0 · 🎬 Trailer της βραδιάς */}
        {exp ? <ExpPage e={exp} cal={cal} back={() => go('experiences')} apply={(id) => { setApplyFor(id); go('apply'); }} /> : page === 'trials' ? <TrialsPage /> : sections.map((s) => <Section key={s.id} s={s} c={c} cal={cal} ctx={ctx} />)}
      </main>
      <footer className="s23-foot"><span>{c.brand.title || 'DEAL OF TEMPATIONS'}</span><a href="/terms">Όροι</a><a href="/privacy">Απόρρητο</a></footer>
    </div>
    </VaultGate>
  );
}
