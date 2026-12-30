// 28.0.0 · 💼 ΚΛΑΣΙΚΟ DEAL — Tablet / TV / κινητό για: 8 υποθετική συνέχεια · 9 απόφαση της παρέας · 10 φωτογραφίες βαλιτσών
import React from 'react';
import { Btn } from '@/components/modes/ModeShell';
import { movieArt } from '@/lib/movieArt';
import * as D from './deal28.js';
import './deal28.css';

// ---------- 10 · Φωτογραφία περιεχομένου ----------
export const casePhoto = (box) => { const k = D.contentOf(box); return k ? movieArt(D.caseSlot(k)) || '' : ''; };
export function CasePhoto({ box, at, now = Date.now(), wait = 2600, className = 'd28-photo' }) {
  const src = casePhoto(box);
  if (!src || (at && now - at < wait)) return null;
  return <img className={className} src={src} alt={box?.label || ''} />;
}

// ---------- 8 · Υποθετική συνέχεια · Tablet ----------
export function HypoTablet({ d, up, log }) {
  if (!d) return null;
  const h = d.hypo;
  if (D.canHypo(d)) return <Btn color="bg-indigo-600" onClick={() => { up((c) => D.hypoStart(c)); log?.('🔮 Υποθετική συνέχεια'); }}>🔮 ΥΠΟΘΕΤΙΚΗ ΣΥΝΕΧΕΙΑ</Btn>;
  if (!h || h.status === 'closed') return null;
  const cmp = D.hypoCompare(d);
  return (
    <div className="d28-box space-y-2">
      <b>🔮 Υποθετική συνέχεια</b>
      <p className="text-xs opacity-70">Δεν επηρεάζει βαθμολογία, αντικείμενα, Τροχούς ή ανταμοιβές.</p>
      {h.status === 'open' && <div className="d28-grid">{h.boxes.map((b) => (
        <button key={b.no} type="button" disabled={b.open || b.no === d.myBox} className={`d28-case${b.open ? ' is-open' : ''}${b.no === d.myBox ? ' is-mine' : ''}`} onClick={() => up((c) => D.hypoOpen(c, b.no))}>{b.open ? b.label : b.no}</button>
      ))}</div>}
      {h.offers.length > 0 && <ol className="text-xs">{h.offers.map((o) => <li key={o.at}>☎️ Υποθετική προσφορά γύρου {o.round}: {o.text}</li>)}</ol>}
      {h.status === 'final' && <Btn color="bg-amber-500" onClick={() => up((c) => D.hypoReveal(c))}>🎁 ΑΠΟΚΑΛΥΨΗ ΤΗΣ ΠΡΟΣΩΠΙΚΗΣ ΒΑΛΙΤΣΑΣ</Btn>}
      {h.status === 'revealed' && cmp && <Compare cmp={cmp} />}
      <Btn onClick={() => up((c) => D.hypoClose(c))}>✕ Κλείσιμο υποθετικής συνέχειας</Btn>
    </div>
  );
}
function Compare({ cmp, tv = false }) {
  return (
    <table className={tv ? 'd28-cmp is-tv' : 'd28-cmp'}>
      <thead><tr><th>Πραγματική απόφαση</th><th>Υποθετική εξέλιξη</th></tr></thead>
      <tbody>
        <tr><td>Αποδεκτή προσφορά: <b>{cmp.real.offer}</b></td><td>Προσωπική βαλίτσα: <b>{cmp.hypo.box}</b></td></tr>
        <tr><td>Πραγματική ανταμοιβή: <b>{cmp.real.offer}</b></td><td>Εναλλακτικό αποτέλεσμα: <b>{cmp.hypo.box}</b></td></tr>
        <tr><td>Γύρος συμφωνίας: <b>{cmp.real.round}</b></td><td>Υπόλοιποι γύροι: <b>{cmp.hypo.rounds}</b></td></tr>
      </tbody>
    </table>
  );
}

// ---------- 8 · Υποθετική συνέχεια · TV ----------
export function HypoTV({ d, now = Date.now() }) {
  const h = d?.hypo;
  if (!D.hypoOnTv(d)) return null;
  const recent = h.lastOpened && now - h.lastOpened.at < 6000 ? h.boxes.find((b) => b.no === h.lastOpened.no) : null;
  const last = h.offers.at(-1);
  const cmp = h.status === 'revealed' ? D.hypoCompare(d) : null;
  const mine = h.boxes.find((b) => b.no === d.myBox);
  return (
    <div className="d28-tv">
      <div className="d28-tv__k">🔮 ΤΙ ΘΑ ΓΙΝΟΤΑΝ ΑΝ ΣΥΝΕΧΙΖΕ;</div>
      {h.status === 'open' && <div className="d28-tv__t">{recent ? `Βαλίτσα ${recent.no}: ${recent.label}` : 'Ανοίγουν οι υπόλοιπες βαλίτσες'}</div>}
      {recent && <CasePhoto box={recent} at={h.lastOpened.at} now={now} wait={0} className="d28-tv__img" />}
      {h.status === 'open' && last && now - last.at < 8000 && <div className="d28-tv__o">☎️ Υποθετική προσφορά: {last.text}</div>}
      {h.status === 'final' && <div className="d28-tv__t">Απομένει η προσωπική της βαλίτσα</div>}
      {h.status === 'revealed' && <>
        <div className="d28-tv__t">Η βαλίτσα της: {mine?.label}</div>
        <CasePhoto box={mine} now={now} wait={0} className="d28-tv__img" />
        {cmp && <Compare cmp={cmp} tv />}
      </>}
    </div>
  );
}

// ---------- 9 · Η απόφαση της παρέας · TV ----------
export function CrowdTV({ d, polls, nameOf, now = Date.now() }) {
  if (!D.crowdVisible(d, polls, now)) return null;
  const r = D.crowdResult(d, polls);
  const word = (v) => (v === 'deal' ? '🟢 DEAL' : v === 'nodeal' ? '🔴 NO DEAL' : '⚖️ ΙΣΟΠΑΛΙΑ');
  return (
    <div className="d28-crowd">
      <div className="d28-crowd__row"><span>Η απόφασή της</span><b>{word(r.decision)}</b></div>
      <div className="d28-crowd__row"><span>Η παρέα</span><b>{word(r.crowd)}</b></div>
      <div className="d28-bar"><i style={{ width: `${r.pctDeal}%` }} /><em style={{ width: `${r.pctNo}%` }} /></div>
      <div className="d28-crowd__row"><span>🟢 DEAL {r.pctDeal}%</span><span>🔴 NO DEAL {r.pctNo}%</span></div>
      <div className="d28-crowd__names">{Object.entries(r.votes).map(([pid, v]) => <span key={pid} className={v === 'deal' ? 'is-deal' : 'is-no'}>{nameOf(pid)} · {v === 'deal' ? 'DEAL' : 'NO DEAL'}</span>)}</div>
    </div>
  );
}
