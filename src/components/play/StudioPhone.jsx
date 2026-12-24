import React, { useEffect, useRef, useState } from 'react';
import { request, pinFor } from '@/api/apiClient';
import { boardOn, BOARD_CHASE_MS, presenterScript, pollTally } from '@/lib/showExtras';
import { movieArt } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import { openCameraStream, startCameraSender } from '@/lib/liveCamera';
import { useSelfieUpload } from '@/components/play/SelfieCard'; // 20.0.0 · φωτογραφία με το δώρο

// 19.0.0 · Το κινητό στο «στούντιο»: ΣΤΟΠ στο ταμπλό ποινών, Χρυσή Βαλίτσα, ψήφος για τον Banker,
// στοίχημα/επιλογή στον Τελικό και ο πίνακας της Παρουσιάστριας (τηλεπρομπτέρ + εντολές + κάμερα).
const card = { background: 'linear-gradient(135deg,#241A14,#120F16)', boxShadow: 'inset 0 0 0 1px rgba(232,194,107,.45)' };
const kick = 'text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]';
const btn = 'h-14 rounded-full text-[17px] font-black active:scale-[.98] disabled:opacity-50';

function usePoll(sessionCode, me) {
  const [sent, setSent] = useState({});
  const [err, setErr] = useState('');
  const send = async (kind, at, choice) => {
    const key = `${kind}:${at}`;
    setErr(''); setSent((s) => ({ ...s, [key]: choice || true }));
    try { navigator.vibrate?.(20); } catch { /* */ }
    try { return await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind, at, choice }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); setSent((s) => ({ ...s, [key]: undefined })); return null; }
  };
  return { sent, send, err };
}

export default function StudioPhone({ state, me, sessionCode }) {
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 500); return () => clearInterval(i); }, []);
  const { sent, send, err } = usePoll(sessionCode, me);
  const lookUp = useSelfieUpload(sessionCode, me?.id, 'look');
  const cg = state?.mg?.cg;
  if (!cg || !me?.id) return null;
  const polls = state.polls || {};
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const now = Date.now();
  const out = [];

  // ✋ ΣΤΟΠ στο ταμπλό ποινών
  const wl = cg.wheel;
  if (wl && !wl.done && wl.pid === me.id && boardOn(state.showPrefs) && now < wl.at + BOARD_CHASE_MS + 1500) {
    const done = (polls.stop && Number(polls.stop.at) === Number(wl.at)) || sent[`stop:${wl.at}`];
    out.push(
      <section key="stop" className="vg-panel rounded-3xl p-4 text-center text-white" style={card}>
        <div className={kick}>🎡 Ταμπλό ποινών</div>
        {done ? <div className="mt-2 text-[19px] font-bold">Σταμάτησες! Κοίτα την TV 👀</div> : (
          <>
            <div className="mt-1 text-[15px] text-white/75">Το φως τρέχει στις ποινές… πάτα όποτε θες!</div>
            <button type="button" onClick={() => send('stop', wl.at)} className="mx-auto mt-3 grid h-36 w-36 place-items-center rounded-full text-[34px] font-black text-white"
              style={{ background: 'radial-gradient(circle at 35% 30%,#ff8a9e,#ff2d55 55%,#8a0f2a)', boxShadow: '0 0 0 6px rgba(255,255,255,.15), 0 12px 40px rgba(255,45,85,.6)' }}>✋ ΣΤΟΠ</button>
          </>
        )}
      </section>,
    );
  }

  // 💼 Χρυσή Βαλίτσα
  const g = cg.gold;
  if (g && (!g.result || now - g.result.at < 9000)) {
    const winner = g.result?.pid || (polls.gold && Number(polls.gold.at) === Number(g.at) ? polls.gold.winner : null);
    const mine = sent[`gold:${g.at}`];
    out.push(
      <section key="gold" className="vg-panel rounded-3xl p-4 text-center text-white" style={{ ...card, boxShadow: 'inset 0 0 0 2px #F3CF6B, 0 0 30px rgba(243,207,107,.35)' }}>
        <div className={kick}>💼 Χρυσή Βαλίτσα</div>
        {movieArt('gold_case') && !winner && <img src={movieArt('gold_case')} alt="" className="mx-auto mt-2 max-h-40 rounded-2xl" />}
        {!winner && !g.result && now < g.until ? (
          <button type="button" disabled={!!mine} onClick={() => send('gold', g.at)} className={`${btn} mt-3 w-full text-black`} style={{ background: 'linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 55%,var(--pg-b8892b,#B8892B))' }}>{mine ? 'Στάλθηκε…' : "💼 ΠΑΡ' ΤΗΝ!"}</button>
        ) : winner ? (
          <div className="mt-2 text-[19px] font-black">{winner === me.id ? (g.result ? (g.prize === 'gift' ? `🎁 Δώρο! +${g.amount} πόντοι` : `😈 Παγίδα! −${g.amount} πόντοι`) : '🏆 Την πήρες ΠΡΩΤΗ!') : `Την άρπαξε η ${nameOf(winner)}`}</div>
        ) : <div className="mt-2 text-[17px] text-white/70">Η βαλίτσα χάθηκε…</div>}
      </section>,
    );
  }

  // 📞 Banker: το κοινό ψηφίζει
  const d = cg.dond;
  if (cg.game === 'dond' && d?.status === 'offer') {
    const tally = pollTally(polls.banker, d.offerAt);
    const myVote = (polls.banker && Number(polls.banker.at) === Number(d.offerAt) ? polls.banker.votes?.[me.id] : null) || sent[`banker:${d.offerAt}`];
    out.push(
      <section key="banker" className="vg-panel rounded-3xl p-4 text-white" style={card}>
        <div className={kick}>📞 Η προσφορά του Τραπεζίτη</div>
        <div className="mt-1 text-[18px] font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{d.dp?.type === 'secret' && d.pid !== me.id ? '🤫 ΜΥΣΤΙΚΗ ΠΡΟΣΦΟΡΑ' : `«${d.offer}»`}</div>
        {d.pid === me.id ? (
          <div className="mt-2 text-[15px]">👥 Το κοινό λέει: <b className="text-[#5CF08F]">ΣΥΜΦΩΝΙΑ {tally.deal || 0}</b> · <b className="text-[color:var(--pg-ff6b7f,#FF6B7F)]">ΟΧΙ {tally.nodeal || 0}</b></div>
        ) : myVote ? (
          <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px] font-bold">Είπες: {myVote === 'deal' ? '✅ ΣΥΜΦΩΝΙΑ' : '❌ ΟΧΙ ΣΥΜΦΩΝΙΑ'} · Σύνολο: {tally.deal || 0}–{tally.nodeal || 0}</div>
        ) : (
          <>
            <div className="mt-1 text-[15px] text-white/75">Τι να κάνει η {nameOf(d.pid)};</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => send('banker', d.offerAt, 'deal')} className={`${btn} bg-[#30D158] text-black`}>✅ ΣΥΜΦΩΝΙΑ</button>
              <button type="button" onClick={() => send('banker', d.offerAt, 'nodeal')} className={`${btn} bg-[#FF453A] text-white`}>❌ ΟΧΙ</button>
            </div>
          </>
        )}
      </section>,
    );
  }

  // ⚔️ Τελικός 2 φιναλίστ
  const du = cg.duel;
  if (du && cg.status !== 'finale' && (du.phase !== 'reveal' || now - du.revealAt < 25000)) {
    const [a, b] = du.pids;
    const finalist = du.pids.includes(me.id);
    const myBet = (polls.duel && Number(polls.duel.at) === Number(du.at) ? polls.duel.votes?.[me.id] : null) || sent[`duel:${du.at}`];
    const myPick = (polls.duelpick && Number(polls.duelpick.at) === Number(du.at) ? polls.duelpick.choice : null) || sent[`duelpick:${du.at}`];
    out.push(
      <section key="duel" className="vg-panel rounded-3xl p-4 text-white" style={card}>
        <div className={kick}>⚔️ Ο Μεγάλος Τελικός</div>
        <div className="mt-1 text-[18px] font-black">{nameOf(a)} <span className="text-white/50">εναντίον</span> {nameOf(b)}</div>
        {du.phase === 'bet' && (finalist ? <div className="mt-2 text-[15px] text-[color:var(--pg-f7e3a8,#F7E3A8)]">Είσαι στον Τελικό! Οι άλλες ποντάρουν τώρα…</div>
          : myBet ? <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px] font-bold">Πόνταρες στην {nameOf(myBet)} 🎟️</div>
            : <div className="mt-3 grid grid-cols-2 gap-2">{du.pids.map((pid) => <button key={pid} type="button" onClick={() => send('duel', du.at, pid)} className={`${btn} bg-[color:var(--pg-e8c26b,#E8C26B)] text-black`}>🎟️ {nameOf(pid)}</button>)}</div>)}
        {du.phase === 'pick' && (me.id === a
          ? (myPick ? <div className="mt-2 text-[17px] font-bold">Διάλεξες τη βαλίτσα {myPick === 'A' ? 'Α' : 'Β'} — κοίτα την TV!</div>
            : <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => send('duelpick', du.at, 'A')} className={`${btn} bg-white text-black`}>💼 ΒΑΛΙΤΣΑ Α</button><button type="button" onClick={() => send('duelpick', du.at, 'B')} className={`${btn} bg-white text-black`}>💼 ΒΑΛΙΤΣΑ Β</button></div>)
          : <div className="mt-2 text-[15px] text-white/75">Η {nameOf(a)} διαλέγει βαλίτσα…</div>)}
        {du.phase === 'reveal' && <div className="mt-2 text-[19px] font-black text-[#5CF08F]">🏆 Νικήτρια: {nameOf(du.winner)}{myBet ? (myBet === du.winner ? ' · Το βρήκες! 🎉' : ' · Δεν το βρήκες') : ''}</div>}
      </section>,
    );
  }

  // 🎁 Δώρο: 3 κλειστά κουτιά (η νικήτρια διαλέγει) · οι υπόλοιπες βλέπουν ότι διαλέγει
  const gp = state.giftPick;
  if (gp && gp.chosen == null && (gp.options || []).length) {
    const mine = sent[`giftpick:${gp.at}`] !== undefined || (polls.giftpick && Number(polls.giftpick.at) === Number(gp.at));
    out.unshift(
      <section key="gift" className="vg-panel rounded-3xl p-4 text-center text-white" style={{ ...card, boxShadow: 'inset 0 0 0 2px #E0577F, 0 0 30px rgba(224, 87, 127,.3)' }}>
        <div className={kick}>🎁 {gp.reason || 'Δώρο'}</div>
        {gp.pid === me.id ? (mine ? <div className="mt-2 text-[18px] font-black">Κοίτα την TV — ανοίγει το κουτί σου! 🥁</div> : (
          <>
            <div className="mt-1 text-[17px] font-black">Διάλεξε 1 από τα {gp.options.length} κουτιά!</div>
            <div className="mt-3 flex justify-center gap-2">{gp.options.map((_, i) => <button key={i} type="button" onClick={() => send('giftpick', gp.at, String(i))} className="grid h-24 w-24 place-items-center rounded-2xl text-[40px] font-black text-[#5a3a06]" style={{ background: 'linear-gradient(180deg,#fff6cf,var(--pg-f3cf6b,#f3cf6b) 45%,#b98618)', boxShadow: '0 0 24px rgba(243,207,107,.6)' }}>{i + 1}</button>)}</div>
          </>
        )) : <div className="mt-2 text-[16px]">Η {nameOf(gp.pid)} διαλέγει το δώρο της… 👀</div>}
      </section>,
    );
  }
  // 👠 Στιγμή Σταχτοπούτας: όποια πήρε δώρο το φοράει και βγάζει φωτογραφία
  const myAward = [...(state.giftAwards || [])].reverse().find((a) => a.pid === me.id);
  if (myAward && now - myAward.at < 30 * 60_000 && !state.looks?.[me.id]) {
    out.push(
      <section key="look" className="vg-panel rounded-3xl p-4 text-white" style={card}>
        {lookUp.field}
        <div className={kick}>👠 Στιγμή Σταχτοπούτας</div>
        <div className="mt-1 text-[17px] font-black">Φόρεσε το δώρο σου ({myAward.title || 'δώρο'}) και βγάλε φωτογραφία!</div>
        <div className="text-[13px] text-white/60">Μπαίνει στην ψηφοφορία «Το look της βραδιάς» και στην αφίσα του φινάλε.</div>
        <button type="button" disabled={lookUp.busy} onClick={lookUp.pick} className={`${btn} mt-3 w-full text-black`} style={{ background: 'linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 55%,var(--pg-b8892b,#B8892B))' }}>{lookUp.busy ? 'Ανεβαίνει…' : '📸 Φωτογραφία με το δώρο'}</button>
        {lookUp.err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{lookUp.err}</div>}
      </section>,
    );
  }
  // 👗 Ψηφοφορία «Το look της βραδιάς»
  const lv = state.lookVote;
  if (lv?.open) {
    const myVote = (polls.look && Number(polls.look.at) === Number(lv.at) ? polls.look.votes?.[me.id] : null) || sent[`look:${lv.at}`];
    const ids = Object.keys(state.looks || {}).filter((pid) => pid !== me.id);
    out.push(
      <section key="lookvote" className="vg-panel rounded-3xl p-4 text-white" style={card}>
        <div className={kick}>👗 Το look της βραδιάς</div>
        <div className="mt-1 text-[15px] text-white/75">{myVote ? `Ψήφισες: ${nameOf(myVote)} — μπορείς να αλλάξεις.` : 'Ψήφισε το αγαπημένο σου (όχι τον εαυτό σου).'}</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {ids.map((pid) => (
            <button key={pid} type="button" onClick={() => send('look', lv.at, pid)} className={`overflow-hidden rounded-2xl text-left ${myVote === pid ? 'ring-2 ring-[color:var(--pg-e8c26b,#E8C26B)]' : 'ring-1 ring-white/15'}`}>
              <img src={state.looks[pid]} alt="" className="aspect-square w-full object-cover" />
              <div className={`px-2 py-1.5 text-[14px] font-bold ${myVote === pid ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-black/40'}`}>{myVote === pid ? '❤️ ' : ''}{nameOf(pid)}</div>
            </button>
          ))}
        </div>
      </section>,
    );
  }
  // 👠 Γυάλινο γοβάκι / ❓ Ποια από εμάς;
  const wq = cg.whoq;
  if (wq && !wq.revealed && now < wq.until + 1500) {
    const myAns = (polls.whoq && Number(polls.whoq.at) === Number(wq.at) ? polls.whoq.votes?.[me.id]?.c : null) || sent[`whoq:${wq.at}`];
    out.unshift(
      <section key="whoq" className="vg-panel rounded-3xl p-4 text-white" style={{ ...card, boxShadow: 'inset 0 0 0 2px #E0577F' }}>
        <div className={kick}>{wq.kind === 'shoe' ? '👠 Γυάλινο γοβάκι' : '❓ Ποια από εμάς;'} · {Math.max(0, Math.ceil((wq.until - now) / 1000))}″</div>
        <div className="mt-1 text-[18px] font-black leading-snug">{wq.q}</div>
        {myAns ? <div className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[15px] font-bold">Απάντησες: {nameOf(myAns)} — κοίτα την TV!</div> : (
          <div className="mt-3 grid grid-cols-2 gap-2">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => send('whoq', wq.at, p.id)} className={`${btn} bg-white/15`}>{p.name}</button>)}</div>
        )}
      </section>,
    );
  }

  return (
    <>
      {out}
      {err && out.length > 0 && <div role="alert" className="text-center text-[13px] text-[#FF6961]">{err}</div>}
      {state.presenter?.pid === me.id && <PresenterPanel state={state} me={me} sessionCode={sessionCode} />}
    </>
  );
}

// ---------- 🎤 Παρουσιάστρια ----------
function PresenterPanel({ state, me, sessionCode }) {
  const [msg, setMsg] = useState('');
  const [cam, setCam] = useState(null); // { sender, stream }
  const [busy, setBusy] = useState(false);
  const video = useRef(null);
  useEffect(() => () => { cam?.sender?.stop(); }, [cam]);
  const script = presenterScript({ cg: state.mg?.cg, players: state.players || [], polls: state.polls || {}, giftPick: state.giftPick });
  const cmd = async (action, extra = {}) => {
    setMsg('');
    try { navigator.vibrate?.(15); } catch { /* */ }
    try {
      const r = await request('POST', '/api/entities/presenter', { sessionCode, playerId: me.id, action, ...extra });
      if (!r?.screens) setMsg('Το Tablet δεν είναι ανοιχτό — η εντολή δεν εκτελέστηκε.');
      else if (!['camon', 'camoff'].includes(action)) setMsg('✓ Στάλθηκε');
    } catch (e) { setMsg(e?.message || 'Δεν στάλθηκε.'); }
  };
  const camOn = async () => {
    setBusy(true); setMsg('');
    try {
      const stream = await openCameraStream('user');
      const sender = await startCameraSender({ sessionCode, stream, label: `🎤 ${me.name || 'Παρουσιάστρια'}`, presenter: { playerId: me.id, pin: pinFor(sessionCode) } });
      setCam({ sender, stream });
      if (video.current) { video.current.srcObject = stream; video.current.play().catch(() => {}); }
      await cmd('camon', { camId: sender.camId });
    } catch (e) { setMsg(e?.message || 'Η κάμερα δεν άνοιξε.'); }
    setBusy(false);
  };
  const camOff = async () => { await cam?.sender?.stop(); setCam(null); await cmd('camoff'); };
  useEffect(() => { if (cam && video.current && !video.current.srcObject) { video.current.srcObject = cam.stream; video.current.play().catch(() => {}); } }, [cam]);
  const photo = selfieById(me.id) || movieArt('presenter');
  return (
    <section className="vg-panel rounded-3xl p-4 text-white" style={{ background: 'linear-gradient(160deg,#3a2a08,#1a1206 60%,#0f0b06)', boxShadow: 'inset 0 0 0 2px #E8C26B, 0 0 30px rgba(232,194,107,.25)' }}>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 shrink-0 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] bg-cover bg-center" style={photo ? { backgroundImage: `url(${photo})` } : undefined} />
        <div className="min-w-0">
          <div className={kick}>🎤 Είσαι η Παρουσιάστρια</div>
          <div className="text-[18px] font-black">{script.title}</div>
        </div>
      </div>
      <div className="mt-3 space-y-2 rounded-2xl bg-black/50 p-3" aria-live="polite">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">📜 Διάβασε δυνατά</div>
        {script.lines.map((l, i) => <p key={i} className="text-[21px] font-bold leading-snug">{l}</p>)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => cmd('next')} className={`${btn} col-span-2 text-black`} style={{ background: 'linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 55%,var(--pg-b8892b,#B8892B))' }}>➡️ Επόμενο βήμα</button>
        <button type="button" onClick={() => cmd('spotlight')} className={`${btn} bg-white/15`}>🎤 Στον αέρα</button>
        <button type="button" onClick={() => cmd('cheer')} className={`${btn} bg-white/15`}>👏 Χειροκρότημα</button>
        <button type="button" onClick={() => cmd('gold')} className={`${btn} bg-white/15`}>💼 Χρυσή Βαλίτσα</button>
        <button type="button" onClick={() => cmd('standby')} className={`${btn} bg-white/15`}>⏸ Διάλειμμα</button>
      </div>
      <div className="mt-3 rounded-2xl bg-black/40 p-3">
        {cam ? (
          <>
            <video ref={video} muted playsInline autoPlay className="w-full rounded-xl" style={{ aspectRatio: '16/9', objectFit: 'cover', transform: 'scaleX(-1)' }} />
            <button type="button" onClick={camOff} className={`${btn} mt-2 w-full bg-[#FF453A] text-white`}>■ Σταμάτα την κάμερα</button>
          </>
        ) : <button type="button" disabled={busy} onClick={camOn} className={`${btn} w-full bg-white/15`}>{busy ? 'Ανοίγει…' : '📷 Κάμερα ΖΩΝΤΑΝΑ από το κινητό μου'}</button>}
        <div className="mt-1 text-center text-[12px] text-white/55">Η εικόνα πάει στην TV και στο ΖΩΝΤΑΝΑ λινκ. Χωρίς ήχο.</div>
      </div>
      {msg && <div role="status" className="mt-2 text-center text-[13px] text-white/80">{msg}</div>}
    </section>
  );
}
