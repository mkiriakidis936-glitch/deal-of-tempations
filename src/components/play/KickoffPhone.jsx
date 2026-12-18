import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { movieArt , phoneArt, kickStage3Slot, deckPhoto } from '@/lib/movieArt';
import * as K from '@/lib/kickoff';
import { STAGES, CAPTURE_CARDS, FREE_CARD, TRANSITION_CARD } from '@/data/modes/kickoffContent';

// 21.0.0 · «ΤΟ ΞΕΚΙΝΗΜΑ» στο κινητό: Σωστό/Λάθος (παπούτσια/κάλτσες), Στάδιο 3 (στόχος γαργαλήματος, ποια λύνεις).
const card = { background: 'linear-gradient(135deg,#241A14,#120F16)', boxShadow: 'inset 0 0 0 1px rgba(232,194,107,.45)' };
const kick = 'text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]';
const btn = 'h-14 rounded-full text-[17px] font-black active:scale-[.98] disabled:opacity-50';

export default function KickoffPhone({ state, me, sessionCode }) {
  const [, setT] = useState(0);
  const [sent, setSent] = useState({});
  const [err, setErr] = useState('');
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 500); return () => clearInterval(i); }, []);
  const cg = state?.mg?.cg;
  const k = cg?.kick;
  if (!k || !me?.id) return null;
  const now = Date.now();
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const send = async (kind, at, choice) => {
    const key = `${kind}:${at}`;
    setErr(''); setSent((s) => ({ ...s, [key]: choice }));
    try { navigator.vibrate?.(20); } catch { /* */ }
    try { await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind, at, choice }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); setSent((s) => ({ ...s, [key]: undefined })); }
  };
  if (k.stage === 'done') {
    if (!(k.doneAt && now - k.doneAt < 12_000 && k.s3?.freed)) return null;
    return (
      <section className="rounded-3xl p-4 text-white" style={card}>
        <div className={kick}>➡️ Μετάβαση</div>
        <div className="mt-1 text-[18px] font-black">{TRANSITION_CARD.title}</div>
        <div className="mt-1 text-[15px] text-white/80">{TRANSITION_CARD.text}</div>
      </section>
    );
  }
  const stage = k.stage;
  const mine = (
    <div className="mt-3 flex items-center gap-2 text-[13px] text-white/65">{phoneArt('mech_counter') && <img src={phoneArt('mech_counter')} alt="" className="h-10 w-10 rounded-lg object-cover" />}Σου μένουν: 👟 {K.piecesLeft(cg, me.id, 1)} · 🧦 {K.piecesLeft(cg, me.id, 2)}</div>
  );
  if (stage === 1 || stage === 2) {
    const q = k.q;
    const photo = movieArt(STAGES[stage].photo);
    const myAns = q ? sent[`kick:${q.at}`] : undefined;
    return (
      <section className="rounded-3xl p-4 text-white" style={{ ...card, boxShadow: 'inset 0 0 0 2px #E8C26B' }}>
        <div className={kick}>🚪 {STAGES[stage].title}</div>
        {photo && <img src={photo} alt="" className="mt-2 max-h-44 w-full rounded-2xl object-cover" />}
        {!q ? <div className="mt-2 text-[15px] text-white/80">{k.ready2 ? '👟 Βγήκαν όλα τα παπούτσια! Σε λίγο οι κάλτσες…' : STAGES[stage].rule}</div> : (
          <>
            <div className="mt-2 text-[13px] text-white/60">{q.pid === me.id ? 'Ερώτηση για ΣΕΝΑ' : `Απαντά η ${nameOf(q.pid)}`} · 18+ Σωστό ή Λάθος</div>
            <div className="mt-1 text-[19px] font-black leading-snug">«{q.text}»</div>
            {!q.done ? (q.pid === me.id ? (myAns ? <div className="mt-3 rounded-2xl bg-white/10 px-3 py-2 text-[16px] font-bold">Απάντησες: {myAns === 'T' ? 'ΣΩΣΤΟ' : 'ΛΑΘΟΣ'} — κοίτα την TV!</div> : (
              <>
                <div className="mt-1 text-[14px] text-[color:var(--pg-f7e3a8,#F7E3A8)]">⏱ {Math.max(0, Math.ceil((q.until - now) / 1000))}″ · {STAGES[stage].rule}</div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => send('kick', q.at, 'T')} className={`${btn} bg-[#30D158] text-black`}>✅ ΣΩΣΤΟ</button>
                  <button type="button" onClick={() => send('kick', q.at, 'F')} className={`${btn} bg-[#FF453A] text-white`}>❌ ΛΑΘΟΣ</button>
                </div>
              </>
            )) : <div className="mt-2 text-[15px] text-white/75">{q.opp === me.id ? `Αν απαντήσει λάθος, ${stage === 1 ? 'της βγάζεις εσύ το ένα παπούτσι' : 'της βγάζεις εσύ τη μία κάλτσα'}!` : 'Περιμένουμε την απάντηση…'}</div>) : (
              <div className={`mt-3 text-[18px] font-black ${q.ok ? 'text-[#5CF08F]' : 'text-[color:var(--pg-ff6b7f,#FF6B7F)]'}`}>
                {q.ok ? '✅ Σωστά!' : `❌ ${q.choice ? 'Λάθος' : 'Τέλος χρόνου'} — σωστό ήταν το ${q.ans === 'T' ? 'ΣΩΣΤΟ' : 'ΛΑΘΟΣ'}`}
                {!q.ok && q.piece && <div className="mt-1 text-[15px] text-white/85">{q.pid === me.id ? (stage === 1 ? 'Βγάζεις το ένα παπούτσι 👟' : 'Βγάζεις τη μία κάλτσα 🧦') : q.opp === me.id ? (stage === 1 ? 'Βγάλε της το ένα παπούτσι 👟' : 'Βγάλε της τη μία κάλτσα 🧦') : `Η ${nameOf(q.pid)} χάνει ${stage === 1 ? 'ένα παπούτσι' : 'μία κάλτσα'}`}</div>}
              </div>
            )}
          </>
        )}
        {mine}
        {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
      </section>
    );
  }
  // ---------- Στάδιο 3 ----------
  const s3 = k.s3 || {};
  const cur = K.currentCard(s3);
  const amBound = [s3.chair, s3.hog].includes(me.id) && s3[s3.freed] !== me.id;
  const amDuel = [s3.a, s3.b].includes(me.id);
  const tl = K.tickleLeft(s3, now);
  const BIND = { chair: 'δεμένη σε καρέκλα', hogtie: 'σε πλήρες hogtie (χέρια δεμένα πίσω, πόδια ενωμένα δεμένα)' };
  return (
    <section className="rounded-3xl p-4 text-white" style={{ ...card, boxShadow: 'inset 0 0 0 2px #FF3B5C' }}>
      <div className={kick}>⛓️ {STAGES[3].title}</div>
      {(deckPhoto('DUEL_CARDS', cur?.id) || phoneArt(kickStage3Slot(s3))) && <img src={deckPhoto('DUEL_CARDS', cur?.id) || phoneArt(kickStage3Slot(s3))} alt="" className="mt-2 max-h-44 w-full rounded-2xl object-cover" />}
      {!s3.chair ? <div className="mt-2 text-[15px] text-white/80">{STAGES[3].rule}</div> : (
        <>
          <div className="mt-2 text-[15px]">🪑 <b>{nameOf(s3.chair)}</b> · ⛓️ <b>{nameOf(s3.hog)}</b> · 1v1: <b>{nameOf(s3.a)}</b> {(s3.score || {})[s3.a] || 0}–{(s3.score || {})[s3.b] || 0} <b>{nameOf(s3.b)}</b></div>
          {amBound && K.bindingOf(s3, s3.chair === me.id ? 'chair' : 'hog') && <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px]">Είσαι {BIND[K.bindingOf(s3, s3.chair === me.id ? 'chair' : 'hog')]}{s3.mask ? ' με μάσκα ύπνου' : ''}. Το ΣΤΟΠ ισχύει πάντα.</div>}
          {s3.nails === 'same' && <div className="mt-2 text-[13px] text-white/70">{CAPTURE_CARDS.same.title}</div>}
          {tl > 0 && s3.tickle && <div className="mt-2 text-[16px] font-black text-[color:var(--pg-e0577f,#E0577F)]">🪶 {s3.tickle.pid === me.id ? `Γαργάλα την ${nameOf(s3[s3.tickle.target])}` : `Η ${nameOf(s3.tickle.pid)} γαργαλάει την ${nameOf(s3[s3.tickle.target])}`} · {tl}″</div>}
          {s3.pick && !s3.pick.target && (s3.pick.pid === me.id ? (sent[`kicktgt:${s3.pick.at}`] ? <div className="mt-3 text-[16px] font-bold">Διάλεξες — κοίτα την TV!</div> : (
            <>
              <div className="mt-3 text-[17px] font-black">Κέρδισες τον γύρο! Ποια δεμένη θα γαργαλήσει η {nameOf(s3.pick.loser)};</div>
              <div className="mt-2 grid grid-cols-2 gap-2">{['chair', 'hog'].map((w) => <button key={w} type="button" onClick={() => send('kicktgt', s3.pick.at, w)} className={`${btn} bg-[color:var(--pg-e8c26b,#E8C26B)] text-black`}>{nameOf(s3[w])}</button>)}</div>
            </>
          )) : <div className="mt-2 text-[15px] text-white/75">Η {nameOf(s3.pick.pid)} διαλέγει στόχο…</div>)}
          {s3.free && !s3.freed && (s3.finalWinner === me.id ? (sent[`kickfree:${s3.free.at}`] ? <div className="mt-3 text-[16px] font-bold">Διάλεξες — κοίτα την TV!</div> : (
            <>
              <div className="mt-3 text-[18px] font-black">{FREE_CARD.title}</div>
              <div className="mt-1 text-[14px] text-white/80">{FREE_CARD.text}</div>
              <div className="mt-2 grid grid-cols-2 gap-2">{['chair', 'hog'].map((w) => <button key={w} type="button" onClick={() => send('kickfree', s3.free.at, w)} className={`${btn} bg-[#30D158] text-black`}>🔓 {nameOf(s3[w])} (+{FREE_CARD.bonus})</button>)}</div>
            </>
          )) : <div className="mt-2 text-[15px] text-white/75">Η {nameOf(s3.finalWinner)} διαλέγει ποια θα λύσει…</div>)}
          {s3.freed && <div className="mt-2 text-[16px] font-black text-[#5CF08F]">🔓 Λύθηκε η {nameOf(s3[s3.freed])}</div>}
          {amDuel && !s3.pick && !s3.free && K.stage3Ready(s3) && cur && (
            <div className="mt-3 rounded-2xl bg-black/40 p-3">
              <div className="text-[15px] font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{cur.title}</div>
              <div className="mt-1 text-[14px] text-white/85">{cur.text}</div>
            </div>
          )}
        </>
      )}
      {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
    </section>
  );
}
