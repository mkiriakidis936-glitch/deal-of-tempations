import React, { useState } from 'react';
import * as E from '@/lib/campaignEngine';

// 7.0.0 · 📒 Βιβλίο πόντων στο Tablet: κάθε αλλαγή με κωδικό, ώρα και αιτιολογία· «↩ Αντιλογισμός» = ακριβώς η αντίστροφη εγγραφή.
const LBL = { p: 'πόντοι', l: 'Λεία', k: 'Token', w: 'Wanted', z: 'Ζώνες', b: 'μπόνους' };
const fmt = (d = {}) => Object.entries(d).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${LBL[k] || k}`).join(' · ');
const hhmm = (t) => new Date(t).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export default function LedgerPanel({ cg, up, players }) {
  const [who, setWho] = useState('');
  const [open, setOpen] = useState(null);
  const [why, setWhy] = useState('');
  const rows = E.ledgerOf(cg, who || null).slice(0, 40);
  const nm = (id) => players.find((p) => p.id === id)?.name || '—';
  return (
    <details className="dc-panel" id="dot-ledger">
      <summary className="dc-panel__h" style={{ cursor: 'pointer' }}>📒 ΒΙΒΛΙΟ ΠΟΝΤΩΝ {cg.finalLock ? '· 🔒 ΚΛΕΙΔΩΜΕΝΟ ΦΙΝΑΛΕ' : ''}</summary>
      <div className="dc-approve__k" style={{ margin: '8px 0' }}>
        <button type="button" className={`dc-btn dc-btn--s${!who ? ' is-on' : ''}`} onClick={() => setWho('')}>Όλες</button>
        {players.map((p) => <button key={p.id} type="button" className={`dc-btn dc-btn--s${who === p.id ? ' is-on' : ''}`} onClick={() => setWho(p.id)}>{p.name}</button>)}
      </div>
      {cg.finalLock && <div className="dc-sub" style={{ marginBottom: 8 }}>Το φινάλε είναι κλειδωμένο: καμία αλλαγή στους πόντους. <button type="button" className="dc-btn dc-btn--s" onClick={() => up((c) => E.unlockFinal(c))}>🔓 Ξεκλείδωμα</button></div>}
      {!rows.length && <div className="dc-sub">Καμία αλλαγή ακόμα.</div>}
      {rows.map((e) => {
        const done = e.rev || E.isReversed(cg, e.no);
        return (
          <div key={e.no} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0', borderTop: '1px solid rgba(255,255,255,.08)', fontSize: 13 }}>
            <b style={{ minWidth: 44, opacity: 0.6 }}>{e.no}</b>
            <span style={{ minWidth: 64, opacity: 0.6 }}>{hhmm(e.t)}</span>
            <span style={{ minWidth: 90 }}>{nm(e.pid)}</span>
            <span style={{ flex: 1 }}>{fmt(e.d)}{e.why ? ` · ${e.why}` : ''}{e.rev ? ` (αντιλογισμός ${e.rev})` : ''}{done && !e.rev ? ' · ↩ αντιλογίστηκε' : ''}</span>
            {!done && !cg.finalLock && (open === e.no ? (
              <span style={{ display: 'flex', gap: 4 }}>
                <input value={why} maxLength={80} onChange={(ev) => setWhy(ev.target.value)} placeholder="Αιτιολογία" style={{ width: 130, padding: 4, borderRadius: 6, background: '#0f0b18', color: '#fff', border: '1px solid rgba(255,255,255,.2)' }} />
                <button type="button" className="dc-btn dc-btn--no dc-btn--s" disabled={!why.trim()} onClick={() => { up((c) => E.reverseEvent(c, e.no, why.trim())); setOpen(null); setWhy(''); }}>OK</button>
                <button type="button" className="dc-btn dc-btn--s" onClick={() => setOpen(null)}>✕</button>
              </span>
            ) : <button type="button" className="dc-btn dc-btn--s" onClick={() => { setOpen(e.no); setWhy(''); }}>↩ Αντιλογισμός</button>)}
          </div>
        );
      })}
    </details>
  );
}
