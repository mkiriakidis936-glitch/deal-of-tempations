import React from 'react';
import { startPick, stopPick, cardOf, pickTitle, markTied } from './pick';
import { pickArt } from './pickArt';
import './pick.css';

// 27.3.0 · 🔐 Κρυφή Στάση — Tablet: έναρξη, link για κάθε παίκτρια, ποια πήρε ποια στάση, «✓ Δέθηκε»
export default function PickControl({ cg, players = [], up, sessionCode = '', log = () => {} }) {
  const p = cg?.pick;
  const link = (pid) => `${window.location.origin}/pick/${sessionCode}/${pid}`;
  const copy = (pid, name) => { try { navigator.clipboard?.writeText(link(pid)); log(`🔗 Link Κρυφής Στάσης για ${name}`); } catch { /* */ } };
  return (
    <div className="pkctl">
      <div className="pkctl-row">
        {!p?.on ? <button type="button" onClick={() => { up((c) => startPick(c)); log('🔐 Κρυφή Στάση: ξεκίνησε'); }}>▶ Ξεκίνα την Κρυφή Στάση</button>
          : <button type="button" onClick={() => up((c) => stopPick(c))}>■ Τέλος</button>}
        {p && <button type="button" onClick={() => up((c) => ({ ...c, pick: null }))}>↺ Καθάρισμα</button>}
      </div>
      {players.map((pl) => {
        const n = cardOf(p, pl.id);
        return (
          <div key={pl.id} className="pkctl-row">
            <b>{pl.name}</b>
            <button type="button" onClick={() => copy(pl.id, pl.name)}>🔗 Αντιγραφή link</button>
            {n ? <>{pickArt(n) && <img src={pickArt(n)} alt="" />}<span>Κάρτα {n}: <b>{pickTitle(n)}</b></span>
              {p.tied?.[pl.id] ? <small>✓ Δέθηκε</small> : <button type="button" onClick={() => up((c) => markTied(c, pl.id))}>✓ Δέθηκε</button>}</>
              : <small>{p?.on ? '⏳ δεν έχει διαλέξει' : ''}</small>}
          </div>
        );
      })}
    </div>
  );
}

export function PickRevealTV({ cg, nameOf, now }) {
  const l = cg?.pick?.last;
  if (!l || now - l.at > 8000) return null;
  return (
    <div className="pktv" key={l.at}>
      {pickArt(l.n) && <img src={pickArt(l.n)} alt="" />}
      <div className="pktv-t"><small>🔓 {nameOf(l.pid)} · ΚΑΡΤΑ {l.n}</small><b>{pickTitle(l.n)}</b></div>
    </div>
  );
}
export const pickRevealVisible = (cg, now) => !!cg?.pick?.last && now - cg.pick.last.at <= 8000;
