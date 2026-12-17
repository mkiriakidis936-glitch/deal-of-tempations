import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameSession } from '@/hooks/useGameSession';
import { getActiveSessionCode, subscribeActiveSession } from '@/lib/activeSession';
import { request } from '@/api/apiClient';
import ConnectionBanner from '@/components/shared/ConnectionBanner';
import SoundDeck from '@/components/modes/SoundDeck';
import { PlayerAvatar, colorOf } from '@/components/modes/MovieGameUI';
import { directorNext } from '@/lib/director';
import { hostLive, hostStamp, hostRanking } from '@/lib/hostRemote';
import { keepTrying } from '@/lib/recovery';
import { useTick } from '@/lib/modeKit';
import { currentAct } from '@/lib/campaignEngine';

// 28.0.0 · 📱 Κονσόλα στο κινητό: η διοργανώτρια τρέχει τη βραδιά από το κινητό της.
// Το κινητό ΔΕΝ γράφει την κατάσταση του παιχνιδιού: στέλνει εντολές και το Tablet (ανοιχτό στη βραδιά) τις εκτελεί.
// Εξαίρεση: DJ Κονσόλα & «Πες στην TV», που γράφονται απευθείας (δεν αγγίζουν το σκορ).
const STATUS = { active: 'ΣΤΟΝ ΑΕΡΑ', transition: 'Ανάμεσα σε πράξεις', standby: 'Διάλειμμα', finale: 'Φινάλε' };

function Big({ children, onClick, tone = 'bg-white/10', disabled, className = '' }) {
  return <button type="button" disabled={disabled} onClick={onClick} className={`gx-press min-h-14 rounded-2xl px-4 text-base font-black disabled:opacity-40 ${tone} ${className}`}>{children}</button>;
}

export default function Host() {
  useEffect(() => { document.body.classList.add('dot-mobile-experience'); return () => document.body.classList.remove('dot-mobile-experience'); }, []);
  const { session, state, joinByCode, updateState, lastJoinOffline } = useGameSession({ autoLoad: false });
  const [note, setNote] = useState(null); // { text, tone }
  const sentRef = useRef(null); // { stamp, at }
  useTick(true, 1000);

  useEffect(() => {
    const stop = keepTrying(async () => {
      const code = await getActiveSessionCode({ strict: true });
      if (!code) return true;
      return (await joinByCode(code)) || !lastJoinOffline();
    });
    const unsub = subscribeActiveSession((code) => code && joinByCode(code));
    return () => { stop(); unsub(); };
  }, [joinByCode, lastJoinOffline]);

  const mg = state?.mg || {};
  const cg = mg.cg;
  const players = (state?.players || []).filter(Boolean);
  const stamp = hostStamp(mg);

  // Αν μετά από 5″ δεν άλλαξε τίποτα, το Tablet μάλλον δεν είναι ανοιχτό στη βραδιά.
  useEffect(() => {
    const s = sentRef.current;
    if (!s) return;
    if (stamp !== s.stamp) { sentRef.current = null; setNote({ text: '✓ Έγινε', tone: 'ok' }); return; }
    if (Date.now() - s.at > 5000) { sentRef.current = null; setNote({ text: 'Το Tablet δεν απάντησε. Είναι ανοιχτό στη βραδιά;', tone: 'bad' }); }
  });
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), note.tone === 'bad' ? 6000 : 1600); return () => clearTimeout(t); }, [note]);

  const send = async (action, arg) => {
    if (!session?.sessionCode) return;
    sentRef.current = { stamp, at: Date.now() };
    try { await request('POST', '/api/entities/host-cmd', { sessionCode: session.sessionCode, action, arg }); }
    catch (e) { sentRef.current = null; setNote({ text: e?.status === 429 ? 'Μισό λεπτό 🙂' : 'Δεν στάλθηκε — έλεγξε τη σύνδεση.', tone: 'bad' }); }
  };

  if (!session) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 p-6 text-center text-white">
        <ConnectionBanner />
        <div className="text-5xl">📱</div>
        <div className="font-heading text-2xl text-[color:var(--pg-f7e3a8,#F7E3A8)]">Κονσόλα στο κινητό</div>
        <p className="text-white/70">Ψάχνω τη βραδιά… Άνοιξε πρώτα το Tablet και ξεκίνα τη βραδιά.</p>
        <Link to="/admin" className="text-sm underline opacity-70">Admin</Link>
      </div>
    );
  }

  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  let act = null; try { act = cg ? currentAct(cg) : null; } catch { /* */ }
  const next = cg ? directorNext({ cg, players, polls: state?.polls || {} }) : null;
  const live = cg ? hostLive(cg) : null;
  const rank = cg ? hostRanking(cg, players) : [];
  const stopped = !!mg.stop || !!state?.stopActive;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-[560px] space-y-3 p-3 pb-24 text-white">
      <ConnectionBanner />
      <header className="flex items-center justify-between gap-2 pt-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">📱 Κονσόλα · {session.sessionCode}</div>
          <div className="font-heading text-xl text-[color:var(--pg-f7e3a8,#F7E3A8)]">{cg ? `${STATUS[cg.status] || cg.status}${act ? ` · Πράξη ${act.index + 1}/${act.total}` : ''}` : 'Περιμένει το Tablet'}</div>
        </div>
        <Big tone={stopped ? 'bg-emerald-600' : 'bg-[#FF3B30]'} disabled={!cg} onClick={() => send('stop')}>{stopped ? '▶ ΣΥΝΕΧΕΙΑ' : '🛑 ΣΤΟΠ'}</Big>
      </header>

      {note && <div className={`rounded-2xl px-4 py-2 text-sm font-bold ${note.tone === 'bad' ? 'bg-[#FF3B30]/20 text-[#FF9F9A]' : 'bg-emerald-600/25 text-emerald-200'}`}>{note.text}</div>}

      {!cg && <p className="rounded-2xl bg-white/5 p-4 text-white/70">Η βραδιά δεν έχει ξεκινήσει ακόμα στο Tablet. Μόλις ξεκινήσει, εδώ βλέπεις το επόμενο βήμα και τα κουμπιά.</p>}

      {cg && (
        <section className="rounded-[22px] border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_50%,transparent)] bg-[#1A1410] p-4">
          <div className="text-[11px] font-bold tracking-[0.18em] text-[color:var(--pg-e8c26b,#E8C26B)]">🎬 ΕΠΟΜΕΝΟ</div>
          {!next ? <p className="mt-1 text-white/70">Οι παίκτριες παίζουν… Δεν χρειάζεται κάτι από εσένα τώρα.</p>
            : next.kind === 'flow' ? (
              <>
                <div className="mt-1 text-lg font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">{next.label}</div>
                <Big tone="bg-gradient-to-b from-[color:var(--pg-fff1c4,#FFF1C4)] via-[color:var(--pg-e8c26b,#E8C26B)] to-[color:var(--pg-b8892b,#B8892B)] text-black" className="mt-3 w-full text-lg" disabled={stopped} onClick={() => send('director', { key: next.key })}>▶ Κάνε το</Big>
              </>
            ) : <p className="mt-1"><b className="text-[color:var(--pg-f7e3a8,#F7E3A8)]">⏳ Περιμένει εσένα:</b> {next.label}</p>}
        </section>
      )}

      {live && (
        <section className="rounded-[22px] bg-[#3A0A12] p-4">
          <div className="text-[11px] font-bold tracking-[0.18em] text-[#FF9F9A]">🔴 ΤΩΡΑ · {nameOf(live.pid)}</div>
          <div className="mt-1 text-lg font-bold">{live.title}{live.left != null ? <span className="ml-2 tabular-nums text-[color:var(--pg-e8c26b,#E8C26B)]">⏱ {live.left}″</span> : null}</div>
          {live.kind === 'card' && live.opts.length ? (
            <div className="mt-3 grid gap-2">
              {live.opts.map((label, i) => <Big key={label} tone={i === 0 ? 'bg-emerald-600' : i === live.opts.length - 1 ? 'bg-red-600' : 'bg-amber-600'} disabled={stopped} onClick={() => send('card', { opt: i })}>{label}</Big>)}
            </div>
          ) : (
            <div className={`mt-3 grid gap-2 ${live.kind === 'trial' ? 'grid-cols-3' : 'grid-cols-2'}`}>
              <Big tone="bg-emerald-600" disabled={stopped} onClick={() => send(live.kind, { outcome: 'win' })}>✅ {live.kind === 'trial' ? 'Επιτυχία' : 'Κέρδος'}</Big>
              <Big tone="bg-red-600" disabled={stopped} onClick={() => send(live.kind, { outcome: 'lose' })}>❌ Ποινή</Big>
              {live.kind === 'trial' && <Big disabled={stopped} onClick={() => send('trial', { outcome: 'pass' })}>⏭ ΠΑΣΟ</Big>}
            </div>
          )}
        </section>
      )}

      {cg && (
        <div className="grid grid-cols-2 gap-2">
          <Big disabled={cg.status === 'finale'} onClick={() => send('standby')}>{cg.status === 'standby' ? '▶ Τέλος διαλείμματος' : '⏸ Διάλειμμα'}</Big>
          <Big disabled={!(cg.undo || []).length} onClick={() => send('undo')}>↶ Αναίρεση</Big>
        </div>
      )}

      {rank.length > 0 && (
        <section className="rounded-[22px] bg-white/5 p-3">
          <div className="mb-2 text-[11px] font-bold tracking-[0.18em] text-[color:var(--pg-e8c26b,#E8C26B)]">👑 ΚΑΤΑΤΑΞΗ · ΠΟΝΤΟΙ</div>
          <div className="space-y-1.5">
            {rank.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5">
                <span className="w-5 text-center text-sm opacity-60">{i + 1}</span>
                <PlayerAvatar name={p.name} color={colorOf(players, p.id)} size={30} />
                <span className="min-w-0 flex-1 truncate font-semibold">{i === 0 ? '👑 ' : ''}{p.name}</span>
                <b className="w-10 text-right tabular-nums text-[color:var(--pg-e8c26b,#E8C26B)]">{p.score}</b>
                <button type="button" aria-label={`−1 ${p.name}`} onClick={() => send('points', { pid: p.id, delta: -1 })} className="h-10 w-10 rounded-full bg-white/10 text-lg font-black">−</button>
                <button type="button" aria-label={`+1 ${p.name}`} onClick={() => send('points', { pid: p.id, delta: 1 })} className="h-10 w-10 rounded-full bg-white/10 text-lg font-black">+</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <SoundDeck state={state} updateState={updateState} />
      <p className="text-center text-xs text-white/40">Οι εντολές εκτελούνται από το Tablet — κράτα το ανοιχτό στη βραδιά.</p>
    </div>
  );
}
