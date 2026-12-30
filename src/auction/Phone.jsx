import React, { useEffect, useState } from 'react';
import * as AU from './auction';
import { aucArt, blackArt } from './art';
import { statsOf } from '@/lib/campaignEngine';
import './auction.css';

// 27.4.0 · Κινητό — 🔨 Δημοπρασία (προσφορά +2 · η νικήτρια διαλέγει) · ⏱ «Παραδόθηκα»
export function AuctionPhone({ cg, me, players = [], nameOf, sendAction }) {
  const a = cg.auc; const now = Date.now();
  const [, tick] = useState(0);
  useEffect(() => { if (a.phase !== 'bid') return undefined; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [a.phase]);
  const img = a.phase === 'none' ? blackArt(true) : aucArt(a.phase === 'bid' ? (a.top ? 2 : 1) : 3, true);
  const mine = statsOf(cg, me.id).tokens || 0; const need = AU.nextBid(a);
  return (
    <div className="aucph">
      {img && <img src={img} alt="" />}
      <b>{AU.poseName(a.pose)}</b>
      {a.phase === 'bid' && <>
        <span>⏳ {Math.max(0, Math.ceil((a.until - now) / 1000))}″ · {a.top ? `πάνω: ${nameOf(a.top.pid)} · ${a.top.amt} tokens` : 'καμία προσφορά'}</span>
        {a.top?.pid === me.id ? <span>🏆 Είσαι πρώτη!</span>
          : <button type="button" disabled={mine < need} onClick={() => sendAction('cg_auc_bid')}>🔨 +2 → {need} tokens {mine < need ? `(έχεις ${mine})` : ''}</button>}
      </>}
      {a.phase === 'pick' && (a.top.pid === me.id
        ? <><span>🏆 Κέρδισες! Διάλεξε ποια θα δεθεί:</span><div className="aucph-pl">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => sendAction('cg_auc_pick', { target: p.id })}>{p.name}</button>)}</div></>
        : <span>🏆 Η {nameOf(a.top.pid)} διαλέγει ποια θα δεθεί…</span>)}
      {a.phase === 'done' && <span>👉 {nameOf(a.target)} → {AU.poseName(a.pose)}</span>}
      {a.phase === 'none' && <span>⚫ Καμία προσφορά · −1 πόντο και Μαύρη λίστα για δοκιμασία</span>}
    </div>
  );
}
export function HoldPhone({ cg, sendAction }) {
  return <div className="aucph"><b>⏱ {AU.poseName(cg.hold.pose)}</b><button type="button" onClick={() => sendAction('cg_hold_quit')}>🏳️ Παραδόθηκα</button></div>;
}
