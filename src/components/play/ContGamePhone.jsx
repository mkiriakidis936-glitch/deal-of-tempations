import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { movieArt } from '@/lib/movieArt';
import * as CG from '@/lib/continentGames';
import { contGameOf } from '@/data/modes/continentGames';

// 21.0.0 · Παιχνίδι ηπείρου στο κινητό: κάρτα, ρόλος, χρόνος· στο 3B η κρυφή εντολή της γαργαλήτριας,
// στο 2.3 οι κάρτες παρεμβολής για όσες δεν τρέχουν.
const card = { background: 'linear-gradient(135deg,#241A14,#120F16)', boxShadow: 'inset 0 0 0 2px #E8C26B' };
const kick = 'text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]';
const btn = 'h-14 rounded-full text-[16px] font-black active:scale-[.98] disabled:opacity-50';
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function ContGamePhone({ state, me, sessionCode }) {
  const [, setT] = useState(0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 500); return () => clearInterval(i); }, []);
  const cg = state?.mg?.cg;
  const now = Date.now();
  if (!cg || !me?.id || !CG.cgameVisible(cg, now)) return null;
  const g = cg.cgame;
  const def = contGameOf(g.id);
  if (!def) return null; // 22.7.0
  if (!def) return null;
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const myRole = Object.entries(def.roles).find(([k]) => g.roles[k] === me.id);
  const round = CG.roundOf(g, def, now);
  const myTurn = def.rounds && (g.rounds || [])[round]?.tickler === me.id && (g.rounds || [])[round]?.ok == null;
  const photo = movieArt(def.photo);
  const oc = g.outcome ? def.outcomes.find((o) => o.id === g.outcome) : null;
  const interfere = async (kind) => {
    setBusy(true); setMsg('');
    try { navigator.vibrate?.(20); } catch { /* */ }
    try { await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind: 'tgint', at: g.at, choice: kind }); setMsg('✓ Στάλθηκε — κοίτα την TV!'); }
    catch (e) { setMsg(e?.message || 'Δεν στάλθηκε.'); }
    setBusy(false);
  };
  return (
    <section className="rounded-3xl p-4 text-white" style={card}>
      <div className={kick}>🎮 {def.no} · {def.title}</div>
      {photo && <img src={photo} alt="" className="mt-2 max-h-44 w-full rounded-2xl object-cover" />}
      <div className="mt-2 text-[16px] font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{def.card.title}</div>
      <div className="mt-1 text-[14px] text-white/85">{def.card.text}</div>
      {g.zone && <div className="mt-1 text-[14px] font-bold">🏰 {g.zone} · +3 στο φινάλε</div>}
      {myRole && <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px] font-bold">Ο ρόλος σου: {myRole[1].label}{myRole[1].bind ? ' · το ΣΤΟΠ ισχύει πάντα' : ''}</div>}
      {def.choice && myRole?.[0] === 'b' && !g.outcome && <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px]">❓ {def.choice} <b>Πες την απάντησή σου φωναχτά.</b></div>}
      {myTurn && <div className="mt-2 rounded-2xl bg-[color:color-mix(in_srgb,var(--pg-e0577f,#E0577F)_25%,transparent)] px-3 py-2 text-[16px] font-black">🤫 Σειρά σου να γαργαλήσεις την {nameOf(g.roles.b)} — χωρίς να μιλήσεις!</div>}
      {!oc ? (
        <div className="mt-2 text-[15px]">⏱ <b className="tabular-nums">{fmt(CG.secsLeft(g, now))}</b>{def.counter ? ` · ${def.counter.label}: ${g.count}${def.counter.max ? `/${def.counter.max}` : ''}` : ''}{def.rounds ? ` · ${def.rounds.label} ${round + 1}/${def.rounds.n}` : ''}</div>
      ) : <div className={`mt-2 text-[18px] font-black ${oc.tone === 'lose' ? 'text-[color:var(--pg-ff6b7f,#FF6B7F)]' : 'text-[#5CF08F]'}`}>{oc.label}</div>}
      {!oc && def.interfere && !myRole && (
        <div className="mt-3">
          <div className="text-[13px] text-white/65">Κάρτα παρεμβολής (μία κάθε 10″):</div>
          <div className="mt-2 grid grid-cols-2 gap-2">{def.interfere.map(([k, label]) => <button key={k} type="button" disabled={busy} onClick={() => interfere(k)} className={`${btn} bg-white/15`}>{label}</button>)}</div>
          {msg && <div role="status" className="mt-2 text-center text-[13px] text-white/80">{msg}</div>}
        </div>
      )}
    </section>
  );
}
