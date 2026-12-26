// 24.0.0 · TV: ⚖️ ετυμηγορία με σφυρί και ήχο · 🎡 περιστροφή Τροχού ομάδων · 🙋 πρόσωπο εθελόντριας.
import React, { useEffect, useRef } from 'react';
import * as V from './engine';
import { sfx } from '@/lib/modeKit';
import { selfieById } from '@/lib/selfies';
import { useTick } from '@/night/NightPanel';
import { TvBackdrop } from '@/components/shared/ScreenArt'; // 23.2.0
import './v24.css';

const SHOW_MS = 9000;
const Face = ({ pid, name }) => { const url = selfieById(pid); return url ? <img src={url} alt="" className="v24-face" /> : <span className="v24-face">{(name || '?').slice(0, 1)}</span>; };

export default function V24TV({ cg, nameOf = (x) => x }) {
  const now = useTick(500);
  const a = cg?.judge24?.ask;
  const w = cg?.twheel24;
  const v = cg?.vol24;
  const rule = a?.verdict ? (a.hostAt || a.objAt || a.ruledAt) : 0;
  const played = useRef('');
  useEffect(() => { const k = rule ? `${a.id}:${a.final}:${rule}` : ''; if (k && k !== played.current) { if (a.final === 'pass') sfx.ok?.(); else sfx.horn?.(); played.current = k; } }, [rule, a?.final]); // eslint-disable-line react-hooks/exhaustive-deps
  const out = [];
  if (a && (!a.verdict || (a.objected && !a.hostAt) || now - rule < SHOW_MS)) {
    out.push(<div key="j" className={`v24-tv v24-judge${a.verdict ? ' is-ruled' : ''}`} role="status">
      <TvBackdrop slot="s232_t_judge" round={26} />
      <small>⚖️ Ο ΔΙΚΑΣΤΗΣ · {nameOf(cg.judge24.pid)}</small>
      <div className="v24-gavel" aria-hidden="true">🔨</div>
      <Face pid={a.target} name={nameOf(a.target)} /><b>{nameOf(a.target)}</b>
      {a.text && <span>{a.text}</span>}
      <em>{a.objected && !a.hostAt ? 'ΕΝΣΤΑΣΗ!' : a.final === 'pass' ? 'ΠΕΡΑΣΕ' : a.final === 'again' ? 'ΞΑΝΑ' : 'Η ετυμηγορία έρχεται…'}</em>
    </div>);
  }
  if (w && now - w.at < SHOW_MS) {
    const spinning = now - w.at < 3500;
    const list = w.sectors?.length ? w.sectors : [w.sector];
    out.push(<div key="w" className="v24-tv v24-wheel" role="status">
      <TvBackdrop slot="s232_t_twheel" round={26} />
      <small>🎡 ΤΡΟΧΟΣ ΤΗΣ ΜΟΙΡΑΣ · ΟΜΑΔΕΣ</small>
      <div className={`v24-disc${spinning ? ' is-spin' : ''}`} style={{ '--n': list.length }}>{list.map((k, i) => <span key={k} style={{ '--i': i }}>{V.sectorName(k).split(' ')[0]}</span>)}</div>
      {!spinning && <><b>{V.sectorName(w.sector)}</b>{w.text && <span>{w.text}</span>}</>}
    </div>);
  }
  if (v && (!v.pid || now - v.claimedAt < SHOW_MS)) {
    out.push(<div key="v" className="v24-tv v24-vol" role="status">
      <TvBackdrop slot="s232_t_vol" round={26} />
      <small>🙋 ΘΕΛΩ ΕΓΩ!</small>
      {v.pid ? <><Face pid={v.pid} name={nameOf(v.pid)} /><b>{nameOf(v.pid)}</b><span>Η εθελόντρια!</span></> : <><b>Ζητείται εθελόντρια</b>{v.text && <span>{v.text}</span>}<span>Πάτα «Θέλω εγώ!» στο κινητό — η πρώτη την παίρνει!</span></>}
    </div>);
  }
  return out.length ? <>{out}</> : null;
}
