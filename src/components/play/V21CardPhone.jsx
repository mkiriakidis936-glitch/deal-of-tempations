import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { movieArt, deckPhoto } from '@/lib/movieArt';
import GameCard from '@/components/shared/GameCard'; // 28.0.0
import * as V from '@/lib/v21Cards';
import { v21CardOf, CARD_KINDS } from '@/data/modes/v21Cards';

// 21.0.0 · Κάρτα v21 στο κινητό: κείμενο & ρόλος· μυστική νέα σύμμαχος (Ανατροπή 03), δήλωση συμμετοχής (Ανατροπή 04).
const card = { background: 'linear-gradient(135deg,#241A14,#120F16)', boxShadow: 'inset 0 0 0 2px #E8C26B' };
const kick = 'text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]';
const btn = 'h-14 rounded-full text-[16px] font-black active:scale-[.98] disabled:opacity-50';

export default function V21CardPhone({ state, me, sessionCode }) {
  const [, setT] = useState(0);
  const [sent, setSent] = useState({});
  const [err, setErr] = useState('');
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const cg = state?.mg?.cg;
  const now = Date.now();
  const players = state?.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const myTargets = (cg?.allyTargets || []).filter((x) => x.pid === me?.id && now - x.at < 60 * 60_000);
  const myAllies = (cg?.allies || []).filter((x) => x.why === 'Αντιστροφή Συμμαχιών' && x.a === me?.id && now - x.at < 60 * 60_000);
  if (!cg || !me?.id) return null;
  const secret = (myAllies.length > 0 || myTargets.length > 0) && !(cg.vcard && !cg.vcard.outcome) ? (
    <section className="rounded-3xl p-4 text-white" style={card}>
      <div className={kick}>🤫 Μόνο για σένα</div>
      {myAllies.map((x) => <div key={x.b} className="mt-1 text-[16px] font-bold">🤝 Νέα σύμμαχος: {nameOf(x.b)}</div>)}
      {myTargets.map((x) => <div key={x.target} className="mt-1 text-[16px] font-bold">🎯 Στόχος επόμενης επίθεσης: {nameOf(x.target)} (η παλιά σου σύμμαχος)</div>)}
    </section>
  ) : null;
  if (!V.vcardVisible(cg, now)) return secret;
  const v = cg.vcard;
  const c = v21CardOf(v.id);
  if (!c) return secret;
  const photo = (c.photo && movieArt(c.photo)) || deckPhoto('DYN_EVENT_CARDS', c.id) || deckPhoto('DYN_COMBO_CARDS', c.id) || movieArt(CARD_KINDS[c.kind].photo); // 23.0.0 · δική της, αλλιώς της κατηγορίας
  const myRole = Object.entries(c.roles).find(([k]) => v.roles[k] === me.id);
  const oc = v.outcome ? c.outcomes.find((o) => o.id === v.outcome) : null;
  const left = v.until && !v.outcome ? Math.max(0, Math.ceil((v.until - now) / 1000)) : null;
  const send = async (kind, choice) => {
    setErr(''); setSent((s) => ({ ...s, [kind]: choice }));
    try { navigator.vibrate?.(20); } catch { /* */ }
    try { await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind, at: v.at, choice }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); setSent((s) => ({ ...s, [kind]: undefined })); }
  };
  const mineAlly = (state.polls?.ally && Number(state.polls.ally.at) === Number(v.at) ? state.polls.ally.votes?.[me.id] : null) || sent.ally;
  const mineRisk = (state.polls?.risk2 && Number(state.polls.risk2.at) === Number(v.at) ? state.polls.risk2.votes?.[me.id] : null) || sent.risk2;
  return (
    <section className="rounded-3xl p-3 text-white" style={card}>
      {/* 28.0.0 · Η ίδια κάρτα που βλέπεις στο Admin → Περιεχόμενο (GameCard) */}
      <GameCard accent="#E8C26B" kicker={`${CARD_KINDS[c.kind].icon} ${c.no} · ${c.type || CARD_KINDS[c.kind].label}`} icon={CARD_KINDS[c.kind].icon} image={photo || undefined}
        title={c.name || (c.title || '').split(' | ')[1]} text={c.text} />
      {myRole && <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px] font-bold">Ο ρόλος σου: {myRole[1].label}</div>}
      {left != null && <div className="mt-2 text-[16px] font-black">⏱ {left}″</div>}
      {!oc && c.poll === 'ally' && (mineAlly ? <div className="mt-3 text-[15px] font-bold">🤫 Διάλεξες: {nameOf(mineAlly)} — μπορείς να αλλάξεις.</div> : null)}
      {!oc && c.poll === 'ally' && (
        <div className="mt-2 grid grid-cols-2 gap-2">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => send('ally', p.id)} className={`${btn} ${mineAlly === p.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/15'}`}>{p.name}</button>)}</div>
      )}
      {!oc && c.poll === 'risk2' && (
        <>
          <div className="mt-2 text-[14px] text-white/75">{mineRisk ? `Δήλωσες: ${mineRisk === 'yes' ? 'ΜΠΑΙΝΩ' : 'ΔΕΝ ΜΠΑΙΝΩ'} — μπορείς να αλλάξεις.` : 'Μπαίνεις στο Διπλό Ρίσκο;'}</div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => send('risk2', 'yes')} className={`${btn} ${mineRisk === 'yes' ? 'bg-[#30D158] text-black' : 'bg-white/15'}`}>🎲 ΜΠΑΙΝΩ</button>
            <button type="button" onClick={() => send('risk2', 'no')} className={`${btn} ${mineRisk === 'no' ? 'bg-[#FF453A]' : 'bg-white/15'}`}>ΟΧΙ</button>
          </div>
        </>
      )}
      {oc && <div className={`mt-2 text-[18px] font-black ${oc.tone === 'lose' ? 'text-[color:var(--pg-ff6b7f,#FF6B7F)]' : 'text-[#5CF08F]'}`}>{oc.label}</div>}
      {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
    </section>
  );
}
