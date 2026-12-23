// 23.1.0 · Tablet / Director's Desk: σενάριο βραδιάς με χρόνους, λίστα προετοιμασίας, Wild events.
import React, { useEffect, useState } from 'react';
import { CONTINENTS } from '@/data/modes/campaignContent';
import * as N from './night';
import { art23 } from '@/site23/model'; // 23.1.1

const mm = (ms) => { const m = Math.round(Math.abs(ms) / 60000); return m >= 60 ? `${Math.floor(m / 60)}ω ${m % 60}′` : `${m}′`; };
const hhmm = (t) => (t ? new Date(t).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }) : '—');
const contName = (id) => CONTINENTS.find((c) => c.id === id)?.short || id;

export function useTick(ms = 15000) { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; }

export function Timeline({ cg }) {
  const now = useTick();
  if (!cg) return null;
  const t = N.timeline(cg, N.night(), now);
  return <div className="space-y-2 text-sm">
    <div className="flex flex-wrap gap-3">
      <span>Πράξη <b>{t.idx + 1}/{t.plan.length}</b> · {contName(t.cur?.continent)}{t.cur?.title ? ` · ${t.cur.title}` : ''}</span>
      <span>Φάση: <b>{t.status === 'active' ? 'σε εξέλιξη' : t.status === 'standby' ? 'διάλειμμα' : t.status === 'transition' ? 'μετάβαση' : t.status}</b></span>
      {t.status === 'active' && <span>Απομένουν: <b className={t.left < 0 ? 'text-red-400' : ''}>{t.left < 0 ? `+${mm(t.left)} πάνω από τον χρόνο` : mm(t.left)}</b></span>}
      {t.start && <span>{t.behind > 0 ? <b className="text-red-400">{t.behind}′ πίσω</b> : t.behind < 0 ? <b className="text-emerald-400">{-t.behind}′ μπροστά</b> : <b>στην ώρα σου</b>}</span>}
      {t.next && <span>Μετά: <b>{contName(t.next.continent)}</b> ({t.next.min}′)</span>}
      {t.eta && <span>Εκτιμώμενο τέλος: <b>{hhmm(t.eta)}</b></span>}
    </div>
    <ol className="flex flex-wrap gap-1">{t.plan.map((p) => <li key={p.i} className={`rounded-lg px-2 py-1 ${p.i === t.idx ? 'bg-[#E8C26B] text-black' : p.i < t.idx ? 'bg-white/10 opacity-60' : 'bg-white/5'}`}>{p.i + 1}. {contName(p.continent)} · {p.min}′{p.at ? ` · ${hhmm(p.at)}` : ''}</li>)}</ol>
  </div>;
}

export function Prep({ cg, up }) {
  if (!cg) return null;
  const s = N.prepState(cg, N.night());
  return <div className="space-y-2 text-sm">
    <label className="flex items-center gap-2">Εμπειρία <select className="ui-input" value={s.kind} onChange={(e) => up((c) => N.setPrepKind(c, e.target.value))}>{N.PREP_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><span>{s.items.length - s.missing.length}/{s.items.length}</span></label>
    <div className="flex flex-wrap gap-2">{s.items.map((x) => <button key={x} type="button" className={`rounded-xl px-3 py-2 font-bold ${s.done.includes(x) ? 'bg-emerald-600' : 'bg-white/10'}`} onClick={() => up((c) => N.togglePrep(c, x))}>{s.done.includes(x) ? '✔' : '▫'} {x}</button>)}</div>
  </div>;
}

export function WildCtl({ cg, up, players = [] }) {
  const now = useTick(1000);
  const w = N.night().wild;
  if (!cg) return null;
  const on = N.wildActive(cg, now);
  return <div className="space-y-2 text-sm">
    {on ? <div>⚡ <b>{cg.wild.name}</b> · {Math.ceil((cg.wild.until - now) / 1000)}″ <button type="button" className="ui-btn" onClick={() => up((c) => N.endWild(c))}>■ Τέλος</button></div>
      : <div className="flex flex-wrap gap-2">{(w.events || []).filter((e) => e.name).map((e) => <button key={e.id} type="button" className="ui-btn" onClick={() => up((c) => N.fireWild(c, e, Date.now(), players))}>⚡ {e.name}</button>)}{!(w.events || []).some((e) => e.name) && <span className="opacity-70">Φτιάξε Wild events στο Admin → Παιχνίδι → 🕒 Βραδιά.</span>}</div>}
    {w.enabled && w.auto && !on && cg.n23?.wildPlan?.act === (cg.act || 0) && <div className="opacity-70">Επόμενο αυτόματο: περίπου {hhmm(cg.n23.wildPlan.at)}</div>}
  </div>;
}

// TV: μεγάλη ανακοίνωση με αντίστροφη μέτρηση · Κινητό: μικρή κάρτα
export function WildTV({ cg }) {
  const now = useTick(1000);
  if (!N.wildActive(cg, now)) return null;
  const fresh = now - cg.wild.at < 6000;
  const bg = art23(`s23_wild_${cg.wild.effect}`);
  return <div className={`n23-wild${fresh ? ' is-fresh' : ''}`} role="status" style={bg ? { backgroundImage: `linear-gradient(180deg,rgba(10,6,14,.55),rgba(10,6,14,.85)),url("${bg}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}><small>⚡ WILD EVENT</small><b>{cg.wild.name}</b>{cg.wild.text && <span>{cg.wild.text}</span>}<em>{Math.ceil((cg.wild.until - now) / 1000)}″</em></div>;
}
export function WildPhone({ cg }) {
  const now = useTick(1000);
  if (!N.wildActive(cg, now)) return null;
  const bg = art23(`s23_wild_${cg.wild.effect}`);
  return <div className="n23-wildp">{bg && <img src={bg} alt="" className="n23-wildp-img" />}<b>⚡ {cg.wild.name}</b>{cg.wild.text && <span>{cg.wild.text}</span>}<em>{Math.ceil((cg.wild.until - now) / 1000)}″</em></div>;
}
