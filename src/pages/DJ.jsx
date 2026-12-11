import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameSession } from '@/hooks/useGameSession';
import { getActiveSessionCode, subscribeActiveSession } from '@/lib/activeSession';
import { request } from '@/api/apiClient';
import ConnectionBanner from '@/components/shared/ConnectionBanner';
import SoundDeck from '@/components/modes/SoundDeck';
import { PlayerAvatar, colorOf } from '@/components/modes/MovieGameUI';
import { directorNext } from '@/lib/director';
import { hostLive, hostRanking } from '@/lib/hostRemote';
import { keepTrying } from '@/lib/recovery';
import { useTick } from '@/lib/modeKit';
import { currentAct } from '@/lib/campaignEngine';
import { DJ_EVENTS } from '@/lib/release4';
import { useDjMidi } from '@/lib/djMidi';

// 4.0.0 · 🎧 DJ Tablet (/dj): 6 μεγάλα κουμπιά για να τρέχεις τη βραδιά από την κονσόλα.
// Όπως η Κονσόλα στο κινητό: στέλνει εντολές και το Tablet (ανοιχτό στη βραδιά) τις εκτελεί.
// Στο MacBook δίπλα στο Traktor Pro στέλνει και σήματα MIDI σε κάθε γεγονός (Web MIDI, Chrome).
const STATUS = { active: 'ΣΤΟΝ ΑΕΡΑ', transition: 'Ανάμεσα σε πράξεις', standby: 'Διάλειμμα', finale: 'Φινάλε' };

function Tile({ icon, label, sub, onClick, disabled, tone = 'from-[#2a2030] to-[#16101A]', active = false }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className={`gx-press flex min-h-[22vh] flex-col items-center justify-center gap-2 rounded-[28px] border-2 bg-gradient-to-b p-4 text-center disabled:opacity-35 ${tone} ${active ? 'border-[#E8C26B]' : 'border-white/15'}`}>
      <span style={{ fontSize: 'min(9vw, 10vh)' }}>{icon}</span>
      <b style={{ fontSize: 'min(3.4vw, 4vh)' }}>{label}</b>
      {sub && <span className="text-sm text-white/70">{sub}</span>}
    </button>
  );
}

export default function DJ() {
  const { session, state, joinByCode, updateState, lastJoinOffline } = useGameSession({ autoLoad: false });
  const [note, setNote] = useState(null);
  const [panel, setPanel] = useState(''); // '' | wheel | points | sound | midi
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
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), 1800); return () => clearTimeout(t); }, [note]);

  const mg = state?.mg || {};
  const cg = mg.cg;
  const players = (state?.players || []).filter(Boolean);
  const stopped = !!mg.stop || !!state?.stopActive;
  const midi = useDjMidi({ cg, stop: stopped });

  const send = async (action, arg) => {
    if (!session?.sessionCode) return;
    try { await request('POST', '/api/entities/host-cmd', { sessionCode: session.sessionCode, action, arg }); setNote({ text: '✓ Στάλθηκε στο Tablet', ok: true }); }
    catch (e) { setNote({ text: e?.status === 429 ? 'Μισό λεπτό 🙂' : 'Δεν στάλθηκε — έλεγξε τη σύνδεση.', ok: false }); }
  };

  if (!session) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 p-6 text-center text-white">
        <ConnectionBanner />
        <div className="text-5xl">🎧</div>
        <div className="font-heading text-2xl text-[#F7E3A8]">DJ Tablet</div>
        <p className="text-white/70">Ψάχνω τη βραδιά… Άνοιξε πρώτα το Tablet και ξεκίνα τη βραδιά.</p>
        <Link to="/admin" className="text-sm underline opacity-70">Admin</Link>
      </div>
    );
  }

  let act = null; try { act = cg ? currentAct(cg) : null; } catch { /* */ }
  const next = cg ? directorNext({ cg, players, polls: state?.polls || {} }) : null;
  const live = cg ? hostLive(cg) : null;
  const rank = cg ? hostRanking(cg, players) : [];
  const wheelBusy = !!(cg?.wheel && !cg.wheel.done);

  return (
    <div className="min-h-[100dvh] space-y-3 bg-[#0b0810] p-3 text-white">
      <ConnectionBanner />
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E8C26B]">🎧 DJ Tablet · {session.sessionCode}</div>
          <div className="font-heading text-xl text-[#F7E3A8]">{cg ? `${STATUS[cg.status] || cg.status}${act ? ` · Πράξη ${act.index + 1}/${act.total}` : ''}` : 'Περιμένει το Tablet'}</div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPanel(panel === 'midi' ? '' : 'midi')} className={`rounded-full px-3 py-2 text-sm font-bold ${midi.cfg.enabled && midi.status === 'ready' && midi.cfg.outputId ? 'bg-emerald-600' : 'bg-white/10'}`}>🎹 Traktor MIDI</button>
          <button type="button" disabled={!cg} onClick={() => send('stop')} className={`rounded-full px-4 py-2 text-sm font-black ${stopped ? 'bg-emerald-600' : 'bg-[#FF3B30]'}`}>{stopped ? '▶ ΣΥΝΕΧΕΙΑ' : '🛑 ΣΤΟΠ'}</button>
        </div>
      </header>
      {note && <div className={`rounded-2xl px-4 py-2 text-sm font-bold ${note.ok ? 'bg-emerald-600/25 text-emerald-200' : 'bg-[#FF3B30]/20 text-[#FF9F9A]'}`}>{note.text}</div>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Tile icon="🎡" label="Τροχός" sub={wheelBusy ? 'γυρίζει ήδη' : 'για όποια έχει σειρά'} disabled={!cg || cg.status !== 'active' || wheelBusy || stopped} active={panel === 'wheel'} onClick={() => setPanel(panel === 'wheel' ? '' : 'wheel')} />
        <Tile icon={cg?.status === 'standby' ? '▶' : '⏸'} label={cg?.status === 'standby' ? 'Τέλος παύσης' : 'Παύση'} sub="Διάλειμμα" disabled={!cg || cg.status === 'finale'} onClick={() => send('standby')} />
        <Tile icon="⏭" label="Επόμενο" sub={next?.kind === 'flow' ? next.label : next ? `Περιμένει: ${next.label}` : 'τίποτα τώρα'} disabled={!cg || stopped || next?.kind !== 'flow'} tone="from-[#4a3a10] to-[#1a1408]" onClick={() => send('director', { key: next.key })} />
        <Tile icon="⚖️" label="Ποινή" sub={live ? `${live.title}` : 'όταν τρέχει δοκιμασία/κάρτα'} disabled={!live || stopped || live.kind === 'card'} tone="from-[#5a1020] to-[#1a0608]" onClick={() => send(live.kind, { outcome: 'lose' })} />
        <Tile icon="➕" label="Πόντοι" sub="+1 / −1 σε παίκτρια" disabled={!rank.length} active={panel === 'points'} onClick={() => setPanel(panel === 'points' ? '' : 'points')} />
        <Tile icon="🔊" label="Ήχος" sub="ήχοι DJ & στούντιο" active={panel === 'sound'} onClick={() => setPanel(panel === 'sound' ? '' : 'sound')} />
      </div>

      {panel === 'wheel' && (
        <section className="grid grid-cols-2 gap-2 rounded-3xl bg-white/5 p-3 md:grid-cols-4">
          {[1, 2, 3, 4].map((w) => <button key={w} type="button" disabled={wheelBusy || stopped} className="min-h-16 rounded-2xl bg-[#C2305E] text-lg font-black disabled:opacity-40" onClick={() => { send('wheel', { opt: w }); setPanel(''); }}>🎡 Τροχός {w}</button>)}
        </section>
      )}
      {panel === 'points' && (
        <section className="space-y-1.5 rounded-3xl bg-white/5 p-3">
          {rank.map((p) => (
            <div key={p.id} className="flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5">
              <PlayerAvatar name={p.name} color={colorOf(players, p.id)} size={34} />
              <span className="min-w-0 flex-1 truncate text-lg font-semibold">{p.name}</span>
              <b className="w-12 text-right tabular-nums text-[#E8C26B]">{p.score}</b>
              <button type="button" aria-label={`−1 ${p.name}`} onClick={() => send('points', { pid: p.id, delta: -1 })} className="h-12 w-12 rounded-full bg-white/10 text-xl font-black">−</button>
              <button type="button" aria-label={`+1 ${p.name}`} onClick={() => send('points', { pid: p.id, delta: 1 })} className="h-12 w-12 rounded-full bg-emerald-600 text-xl font-black">+</button>
            </div>
          ))}
        </section>
      )}
      {panel === 'sound' && <SoundDeck state={state} updateState={updateState} />}
      {panel === 'midi' && (
        <section className="space-y-3 rounded-3xl border border-white/15 bg-white/5 p-4 text-sm">
          <b className="text-base">🎹 Σήματα MIDI για το Traktor Pro</b>
          {midi.status === 'unsupported' ? <p className="text-[#FF9F9A]">Ο browser δεν υποστηρίζει MIDI. Άνοιξε το /dj σε Chrome ή Edge στο MacBook.</p> : (
            <>
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!midi.cfg.enabled} onChange={(e) => midi.update({ enabled: e.target.checked })} /> Ενεργά σήματα MIDI από αυτή τη συσκευή</label>
              {midi.status === 'denied' && <p className="text-[#FF9F9A]">Ο browser δεν έδωσε άδεια MIDI. Δώσε άδεια από το λουκέτο της διεύθυνσης και ξαναδοκίμασε.</p>}
              <div className="flex flex-wrap items-center gap-2">
                <select className="ui-input" value={midi.cfg.outputId} onChange={(e) => midi.update({ outputId: e.target.value })} aria-label="Έξοδος MIDI">
                  <option value="">— έξοδος MIDI —</option>
                  {midi.outputs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
                <button type="button" className="ui-btn" onClick={midi.connect}>🔄 Ανανέωση</button>
                <label className="flex items-center gap-1">Κανάλι <input type="number" min="1" max="16" className="ui-input w-16" value={midi.cfg.channel} onChange={(e) => midi.update({ channel: Math.max(1, Math.min(16, Number(e.target.value) || 1)) })} /></label>
              </div>
              <div className="grid gap-1.5 md:grid-cols-2">
                {DJ_EVENTS.map((ev) => (
                  <div key={ev.id} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 ${midi.last?.id === ev.id && Date.now() - midi.last.at < 3000 ? 'bg-emerald-600/40' : 'bg-black/30'}`}>
                    <span>{ev.label} · νότα {ev.note}</span>
                    <button type="button" className="ui-btn" disabled={!midi.cfg.outputId} onClick={() => midi.send(ev.id)}>▶ Τεστ / Learn</button>
                  </div>
                ))}
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-white/75">
                <li>Mac: Audio MIDI Setup → Παράθυρο → MIDI Studio → IAC Driver → «Η συσκευή είναι συνδεδεμένη».</li>
                <li>Εδώ: τσέκαρε «Ενεργά σήματα» και διάλεξε έξοδο «IAC Driver Bus 1».</li>
                <li>Traktor Pro: Preferences → Controller Manager → Add → Generic MIDI · In-Port: IAC Driver Bus 1.</li>
                <li>Add In → διάλεξε την ενέργεια (π.χ. Deck A Play, Hotcue, FX On, Sampler) → Learn → πάτα «▶ Τεστ / Learn» στο γεγονός που θέλεις.</li>
                <li>Από εκεί και πέρα, κάθε γεγονός της βραδιάς στέλνει μόνο του τη νότα του.</li>
              </ol>
            </>
          )}
        </section>
      )}
      <p className="text-center text-xs text-white/40">Οι εντολές εκτελούνται από το Tablet — κράτα το ανοιχτό στη βραδιά. Τα φώτα SmartThings ακολουθούν μόνα τους τη βραδιά (Admin → Φώτα).</p>
    </div>
  );
}
