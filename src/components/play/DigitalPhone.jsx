import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import * as E from '@/lib/campaignEngine';
import * as D from '@/lib/digitalGames';
import { phoneArt, DG_PHOTO } from '@/lib/movieArt'; // 22.4.0

// 21.0.0 · Ψηφιακά παιχνίδια στο κινητό: απόφαση στόχου (Ρουλέτα), απόφαση αμυνόμενης (Ληστεία),
// κρυφή αποστολή & κρυφές ψήφοι (Radar).
const card = { background: 'linear-gradient(135deg,#241A14,#120F16)', boxShadow: 'inset 0 0 0 2px #E8C26B' };
const kick = 'text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]';
const btn = 'h-14 rounded-full text-[16px] font-black active:scale-[.98] disabled:opacity-50';

export default function DigitalPhone({ state, me, sessionCode }) {
  const [, setT] = useState(0);
  const [sent, setSent] = useState({});
  const [err, setErr] = useState('');
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const cg = state?.mg?.cg;
  const now = Date.now();
  if (!cg || !me?.id || !D.dgameVisible(cg, now)) return null;
  const d = cg.dgame;
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const mine = (state.polls?.dg && Number(state.polls.dg.at) === Number(d.at) ? state.polls.dg.votes?.[me.id] : null) || sent;
  const send = async (choice) => {
    setErr('');
    const k = choice.includes(':') ? choice[0] : 'c';
    setSent((s) => ({ ...s, [k]: choice.includes(':') ? choice.slice(2) : choice }));
    try { navigator.vibrate?.(20); } catch { /* */ }
    try { await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind: 'dg', at: d.at, choice }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); }
  };
  if (d.kind === 'radar') {
    const m = d.missions?.[me.id];
    return (
      <section className="rounded-3xl p-4 text-white" style={{ ...card, boxShadow: 'inset 0 0 0 2px #3CF08F' }}>
        <div className={kick}>📡 Νυχτερινό Radar · μόνο για σένα</div>
        {phoneArt(DG_PHOTO.radar) && <img src={phoneArt(DG_PHOTO.radar)} alt="" className="mt-2 max-h-44 w-full rounded-2xl object-cover" />}
        {m != null && <div className="mt-2 text-[17px] font-black">🤫 Κρυφή αποστολή: {D.RADAR_MISSIONS[m]}</div>}
        {!d.done ? (
          <>
            <div className="mt-3 text-[14px] text-white/75">Κρυφή ψήφος: ποια πρέπει να μπει σε Ένταλμα για την επόμενη ήπειρο;</div>
            <div className="mt-2 grid grid-cols-2 gap-2">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => send(`w:${p.id}`)} className={`${btn} ${mine?.w === p.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/15'}`}>{p.name}</button>)}</div>
            <div className="mt-3 text-[14px] text-white/75">Κρυφά: ποια θέλεις να πάρει μπόνους +2 Λεία στο τέλος της πράξης;</div>
            <div className="mt-2 grid grid-cols-2 gap-2">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => send(`b:${p.id}`)} className={`${btn} ${mine?.b === p.id ? 'bg-[#30D158] text-black' : 'bg-white/15'}`}>{p.name}</button>)}</div>
          </>
        ) : <div className="mt-2 text-[16px] font-bold">Το Radar έκλεισε.</div>}
        {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
      </section>
    );
  }
  if (d.kind === 'roulette') {
    const ready = now >= d.at + D.SPIN_MS;
    return (
      <section className="rounded-3xl p-4 text-white" style={card}>
        <div className={kick}>🎡 Ρουλέτα Εντολών</div>
        {phoneArt(DG_PHOTO.roulette) && <img src={phoneArt(DG_PHOTO.roulette)} alt="" className="mt-2 max-h-44 w-full rounded-2xl object-cover" />}
        {!ready ? <div className="mt-2 text-[17px] font-bold">Ο τροχός γυρίζει… κοίτα την TV!</div> : (
          <>
            <div className="mt-2 text-[15px]">Εκτελέστρια: <b>{nameOf(d.exec)}</b> · Στόχος: <b>{nameOf(d.target)}</b></div>
            <div className="text-[15px]">Δοκιμασία: <b>{D.ROULETTE_TESTS.find((t) => t.id === d.test)?.label}</b></div>
            {d.target === me.id && !d.done && (mine?.c ? <div className="mt-3 text-[16px] font-bold">Στάλθηκε — κοίτα την TV!</div> : (
              <>
                <div className="mt-2 text-[14px] text-[color:var(--pg-f7e3a8,#F7E3A8)]">Έχεις {E.statsOf(cg, me.id).tokens} Token. {E.canPayTokens(cg, me.id) ? 'Μπορείς να γλιτώσεις με Token Ασυλίας.' : 'Χρειάζεσαι 2 Tokens (το 1 μένει πάντα) — μπαίνεις στη δοκιμασία.'}</div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" disabled={!E.canPayTokens(cg, me.id)} onClick={() => send('immune')} className={`${btn} bg-[#30D158] text-black`}>🛡️ TOKEN ΑΣΥΛΙΑΣ</button>
                  <button type="button" onClick={() => send('go')} className={`${btn} bg-white/15`}>⛓️ ΜΠΑΙΝΩ</button>
                </div>
              </>
            ))}
            {d.done && <div className="mt-2 text-[16px] font-black">{d.choice === 'immune' ? '🛡️ Γλίτωσε με Token' : '⛓️ Μπαίνει στη δοκιμασία'}</div>}
          </>
        )}
        {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
      </section>
    );
  }
  return (
    <section className="rounded-3xl p-4 text-white" style={card}>
      <div className={kick}>🦹 Πάνελ Ληστείας</div>
      {phoneArt(DG_PHOTO.hpanel) && <img src={phoneArt(DG_PHOTO.hpanel)} alt="" className="mt-2 max-h-44 w-full rounded-2xl object-cover" />}
      <div className="mt-2 text-[15px]"><b>{nameOf(d.att)}</b> επιχειρεί κλοπή {d.amount} {d.loot === 'loot' ? 'Λείας' : 'πόντων'} από την <b>{nameOf(d.def)}</b>.</div>
      {d.def === me.id && !d.done && (mine?.c ? <div className="mt-3 text-[16px] font-bold">Στάλθηκε — κοίτα την TV!</div> : (
        <>
          <div className="mt-2 text-[14px] text-[color:var(--pg-f7e3a8,#F7E3A8)]">Δέξου φυσική μονομαχία (02:00, hogtie & γαργάλημα): αν αντέξεις, μπλοκάρεις την κλοπή και κερδίζεις εσύ το ποσό.</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => send('duel')} className={`${btn} bg-[color:var(--pg-e8c26b,#E8C26B)] text-black`}>⚔️ ΜΟΝΟΜΑΧΙΑ</button>
            <button type="button" onClick={() => send('give')} className={`${btn} bg-white/15`}>🤲 ΠΑΡΑΔΙΔΩ</button>
          </div>
        </>
      ))}
      {d.done && <div className="mt-2 text-[16px] font-black">{d.choice === 'duel' ? '⚔️ Μονομαχία!' : '🦹 Η κλοπή πέρασε'}</div>}
      {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
    </section>
  );
}
