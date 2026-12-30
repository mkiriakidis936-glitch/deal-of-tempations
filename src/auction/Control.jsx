import React, { useEffect, useRef, useState } from 'react';
import * as AU from './auction';
import { aucArt, blackArt, holdArt, boardArt } from './art';
import './auction.css';

const useNow = (on, ms = 500) => { const [n, setN] = useState(Date.now()); useEffect(() => { if (!on) return undefined; const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [on, ms]); return n; };

// Κλείνει τη δημοπρασία στην ώρα της, από όποια καρτέλα κι αν είναι το Tablet. Μετά το ΣΤΟΠ περιμένει πρώτα τη νέα προθεσμία.
export function useAuctionTicker({ cg, up, off = false }) {
  const live = useRef(up); live.current = up;
  const until = cg?.auc?.phase === 'bid' ? cg.auc.until : 0;
  const wasOff = useRef(off);
  useEffect(() => {
    if (off) { wasOff.current = true; return undefined; }
    if (!until) { wasOff.current = false; return undefined; }
    const grace = wasOff.current ? 3000 : 0; wasOff.current = false;
    const t = setTimeout(() => live.current((c) => (c?.auc?.phase === 'bid' && Date.now() >= c.auc.until ? AU.closeAuction(c, Date.now()) : c)), Math.max(grace, until - Date.now() + 50));
    return () => clearTimeout(t);
  }, [until, off]);
}

// 27.4.0 · Tablet — 🔨 Δημοπρασία στάσεων
export function AuctionControl({ cg, up, players = [], nameOf, log = () => {}, stopped = false }) {
  const [pose, setPose] = useState(AU.TIE_POSES[0]);
  const a = cg?.auc;
  const now = useNow(a?.phase === 'bid' && !stopped);
  const left = a?.phase === 'bid' ? Math.max(0, Math.ceil((a.until - now) / 1000)) : 0;
  return (
    <div className="auc-ctl">
      <div className="auc-row">
        <select value={pose} onChange={(e) => setPose(e.target.value)}>{AU.TIE_POSES.map((p) => <option key={p} value={p}>{AU.poseName(p)}</option>)}</select>
        <button type="button" disabled={stopped || a?.phase === 'bid' || a?.phase === 'pick'} onClick={() => { up((c) => AU.startAuction(c, pose)); log(`🔨 Δημοπρασία: ${AU.poseName(pose)}`); }}>▶ Δημοπρασία</button>
      </div>
      {a && <div className="auc-row">
        <b>{AU.poseName(a.pose)}</b>
        {a.phase === 'bid' && <span>⏳ {left}″ · {a.top ? `${nameOf(a.top.pid)}: ${a.top.amt} tokens` : 'καμία προσφορά'}</span>}
        {a.phase === 'pick' && <span>🏆 {nameOf(a.top.pid)} ({a.top.amt} tokens) διαλέγει ποια θα δεθεί…</span>}
        {a.phase === 'pick' && !stopped && players.filter((p) => p.id !== a.top.pid).map((p) => <button key={p.id} type="button" onClick={() => { up((c) => AU.pickTarget(c, a.top.pid, p.id)); log(`🔨 Επιλογή από το Tablet: ${p.name} → ${AU.poseName(a.pose)}`); }}>{p.name}</button>)}
        {['bid', 'pick'].includes(a.phase) && <button type="button" onClick={() => { up((c) => AU.cancelAuction(c)); log('🔨 Η δημοπρασία ακυρώθηκε'); }}>✕ Ακύρωση</button>}
        {a.phase === 'done' && <span>👉 Δέσε: <b>{nameOf(a.target)}</b> → {AU.poseName(a.pose)} (διάλεξε η {nameOf(a.top.pid)})</span>}
        {a.phase === 'none' && <span>⚫ Καμία προσφορά: όλες −1 πόντο και στη Μαύρη λίστα</span>}
      </div>}
      {!!cg?.blackList?.length && <div className="auc-row"><b>⚫ Μαύρη λίστα για δοκιμασία:</b>{cg.blackList.map((x) => <span key={x.pid} className="auc-chip">{nameOf(x.pid)} <button type="button" onClick={() => up((c) => AU.offBlack(c, x.pid))}>✓ Έκανε τη δοκιμασία</button></span>)}</div>}
    </div>
  );
}

// 27.4.0 · Tablet — ⏱ Ρεκόρ αντοχής
export function HoldControl({ cg, up, players = [], nameOf, log = () => {}, stopped = false }) {
  const [pid, setPid] = useState(players[0]?.id || '');
  const [pose, setPose] = useState(AU.TIE_POSES[0]);
  const h = cg?.hold;
  const now = useNow(h && !h.done && !stopped);
  const run = h && !h.done;
  return (
    <div className="auc-ctl">
      <div className="auc-row">
        <select value={pid} onChange={(e) => setPid(e.target.value)}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select value={pose} onChange={(e) => setPose(e.target.value)}>{AU.TIE_POSES.map((p) => <option key={p} value={p}>{AU.poseName(p)}</option>)}</select>
        <button type="button" disabled={stopped || run || !pid} onClick={() => { up((c) => AU.startHold(c, pid, pose)); log(`⏱ Αντοχή: ${nameOf(pid)} · ${AU.poseName(pose)}`); }}>▶ Χρονόμετρο</button>
        {run && <button type="button" disabled={stopped} onClick={() => up((c) => AU.stopHold(c))}>■ Σταμάτα</button>}
        {h && h.done && !h.closed && <button type="button" onClick={() => up((c) => AU.closeHold(c))}>✕ Κλείσιμο στην TV</button>}
      </div>
      {h && <div className="auc-row"><b>{nameOf(h.pid)} · {AU.poseName(h.pose)}</b><span>{AU.fmtSecs(run ? Math.round((now - h.at) / 1000) : h.secs)}{h.done && h.isRec ? ` · 🏆 ΡΕΚΟΡ · ${AU.TITLES[h.pose]}` : ''}</span></div>}
      <RecTable cg={cg} nameOf={nameOf} />
    </div>
  );
}

function RecTable({ cg, nameOf }) {
  const rec = Object.entries(cg?.holdRec || {});
  if (!rec.length) return null;
  return <div className="auc-rec">{rec.map(([p, r]) => <div key={p}><span>{AU.poseName(p)}</span><b>{nameOf(r.pid)} · {AU.fmtSecs(r.secs)}</b><small>{AU.TITLES[p]}</small></div>)}</div>;
}

// 27.4.0 · TV
export const auctionTvVisible = (cg, now) => !!cg?.auc && (cg.auc.phase === 'bid' || cg.auc.phase === 'pick' || now - (cg.auc.pickedAt || cg.auc.closedAt || 0) < 10000);
export function AuctionTV({ cg, nameOf, now }) {
  const a = cg.auc;
  const img = a.phase === 'none' ? blackArt() : aucArt(a.phase === 'bid' ? (a.top ? 2 : 1) : 3);
  const left = a.phase === 'bid' ? Math.max(0, Math.ceil((a.until - now) / 1000)) : 0;
  return (
    <div className="auctv">
      {img && <img src={img} alt="" />}
      <div className="auctv-box">
        <small>🔨 ΔΗΜΟΠΡΑΣΙΑ ΣΤΑΣΗΣ</small><h2>{AU.poseName(a.pose)}</h2>
        {a.phase === 'bid' && <><div className="auctv-clock">{left}″</div><p>{a.top ? <>Πάνω: <b>{nameOf(a.top.pid)}</b> · {a.top.amt} tokens</> : 'Καμία προσφορά ακόμα · +2 tokens από το κινητό'}</p></>}
        {a.phase === 'pick' && <p>🏆 <b>{nameOf(a.top.pid)}</b> κέρδισε με {a.top.amt} tokens και διαλέγει ποια θα δεθεί…</p>}
        {a.phase === 'done' && <p>🏆 Η <b>{nameOf(a.top.pid)}</b> διάλεξε: <b>{nameOf(a.target)}</b> → {AU.poseName(a.pose)}</p>}
        {a.phase === 'none' && <p>⚫ Καμία προσφορά · όλες −1 πόντο και στη Μαύρη λίστα για δοκιμασία</p>}
      </div>
    </div>
  );
}
export const holdTvVisible = (cg) => !!cg?.hold && !cg.hold.closed;
export function HoldTV({ cg, nameOf, now }) {
  const h = cg.hold;
  const secs = h.done ? h.secs : Math.round((now - h.at) / 1000);
  const rec = cg.holdRec?.[h.pose];
  const img = holdArt(h.pose); const bg = boardArt();
  return (
    <div className="auctv">
      {(img || bg) && <img src={img || bg} alt="" />}
      <div className="auctv-box">
        <small>⏱ ΡΕΚΟΡ ΑΝΤΟΧΗΣ · {AU.poseName(h.pose)}</small><h2>{nameOf(h.pid)}</h2>
        <div className="auctv-clock">{AU.fmtSecs(secs)}</div>
        <p>{h.done && h.isRec ? <>🏆 ΝΕΟ ΡΕΚΟΡ · <b>{AU.TITLES[h.pose]}</b></> : rec ? <>Ρεκόρ: {nameOf(rec.pid)} · {AU.fmtSecs(rec.secs)} · {AU.TITLES[h.pose]}</> : 'Πρώτη φορά σε αυτή τη στάση απόψε'}</p>
      </div>
      {!!Object.keys(cg.holdRec || {}).length && <div className="auctv-rec" style={bg ? { backgroundImage: `url(${bg})` } : undefined}><RecTable cg={cg} nameOf={nameOf} /></div>}
    </div>
  );
}
