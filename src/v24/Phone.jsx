// 24.0.0 · Κινητό: ⚖️ Δικαστής (Πέρασε / Ξανά) και ένσταση · 🙋 «Θέλω εγώ!» · ⏸ Παύση μόνο για μένα.
import React from 'react';
import * as V from './engine';
import './v24.css';

const big = 'mvg-btn h-14 rounded-2xl text-base font-black';

export function JudgePhone({ cg, me, nameOf = (x) => x, sendAction }) {
  const j = cg.judge24; const a = j?.ask;
  if (!a) return null;
  if (j.pid === me.id) {
    return <div className="v24-ph">
      <b>Είσαι ο Δικαστής</b>
      <span>Κρίνεις: <b>{nameOf(a.target)}</b>{a.text ? ` · ${a.text}` : ''}</span>
      {a.verdict ? <em>Έκρινες: {a.verdict === 'pass' ? 'ΠΕΡΑΣΕ' : 'ΞΑΝΑ'}</em> : <div className="v24-ph-row">
        <button type="button" className={big} onClick={() => sendAction('cg_judge', { value: 'pass' })}>✅ Πέρασε</button>
        <button type="button" className={big} onClick={() => sendAction('cg_judge', { value: 'again' })}>🔁 Ξανά</button>
      </div>}
    </div>;
  }
  if (a.target === me.id) {
    const left = V.objectionsLeft(cg, me.id);
    return <div className="v24-ph">
      <b>Ο Δικαστής ({nameOf(j.pid)}) σε κρίνει</b>
      <em>{a.final === 'pass' ? 'ΠΕΡΑΣΕ' : a.final === 'again' ? 'ΞΑΝΑ' : a.objected ? 'Ένσταση — αποφασίζει η διοργανώτρια' : 'Περιμένεις την ετυμηγορία…'}</em>
      {a.verdict === 'again' && !a.objected && !a.hostAt && left > 0 && <button type="button" className={big} onClick={() => sendAction('cg_judge_obj')}>⚖️ Ένσταση ({left})</button>}
    </div>;
  }
  return <div className="v24-ph"><span>⚖️ Ο Δικαστής ({nameOf(j.pid)}) κρίνει: <b>{nameOf(a.target)}</b></span>{a.final && <em>{a.final === 'pass' ? 'ΠΕΡΑΣΕ' : 'ΞΑΝΑ'}</em>}</div>;
}

export function VolPhone({ cg, me, nameOf = (x) => x, sendAction }) {
  const v = cg.vol24;
  if (!v) return null;
  if (v.pid) return <div className="v24-ph"><b>{v.pid === me.id ? 'Είσαι η εθελόντρια!' : `Εθελόντρια: ${nameOf(v.pid)}`}</b></div>;
  if (V.isPaused(cg, me.id)) return null;
  return <div className="v24-ph">{v.text && <span>{v.text}</span>}<button type="button" className={`${big} v24-vol-btn`} onClick={() => sendAction('cg_vol')}>🙋 Θέλω εγώ!</button></div>;
}

// Μπαίνει στη μπάρα ασφαλείας, δίπλα στο ΣΤΟΠ: δεν σταματάει όλη τη βραδιά, ειδοποιεί μόνο το Tablet.
export function PauseButton({ cg, me, sendAction, disabled = false }) {
  if (!cg || !V.v24().pause.enabled || !cg.players?.[me?.id]) return null;
  const on = V.isPaused(cg, me.id);
  return <button type="button" className={`v24-pause${on ? ' is-on' : ''}`} disabled={disabled} onClick={() => sendAction('cg_pause', { value: on ? 'off' : 'on' })}>{on ? '▶ Συνέχεια' : '⏸ Παύση για μένα'}</button>;
}
