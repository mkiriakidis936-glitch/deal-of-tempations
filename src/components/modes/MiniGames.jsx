import React, { useEffect, useRef, useState } from 'react';
import { MINI_GAMES, miniOf, startMini, closeMini, danceSeq, danceEndAt, DANCE_ARROWS, DANCE_LEAD_MS, DANCE_STEP_MS, DANCE_DIRS, throwFromSwipe, startSudden, closeSudden, SUDDEN_SYMBOLS, SUDDEN_LEAD_MS, SUDDEN_MS,
  BEAT_N, BEAT_MS, beatEndAt, beatScore, TILT_MS, tiltEndAt, MEMORY_COLORS, MEMORY_MAX, memorySeq, reactScore, startParty, finishParty, closeParty, partyRank } from '@/lib/miniGames';
import * as E from '@/lib/campaignEngine';
import { TvBg, PhoneImg } from '@/components/modes/GxArt'; // 32.6.0

// 31.0.0 · Mini-games με το κινητό: 💃 Χορός με βέλη · 🎯 Βελάκια · 🎳 Μπόουλινγκ.

function useNow(ms = 100) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

// ---------- Tablet: εκκίνηση / τέλος ----------
export function MiniTablet({ cg, up, players = [] }) {
  const [pid, setPid] = useState('');
  const [pid2, setPid2] = useState('');
  const m = cg?.mini;
  const g = miniOf(m?.id);
  const real = players.filter((p) => !p.bot);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const rank = cg ? E.ranking(cg, players) : [];
  const tied = rank.length > 1 ? rank.filter((r) => r.score === rank[0].score).map((r) => r.id) : [];
  const sd = cg?.sudden;
  return (
    <div className="ui-card space-y-3">
      <h3 className="text-lg font-bold">🎮 Mini-games με το κινητό</h3>
      {(cg?.plan?.acts?.[cg.act || 0]?.minis || []).length > 0 && <div className="text-sm">📅 Στο πρόγραμμα αυτής της πράξης: {(cg.plan.acts[cg.act || 0].minis).map((id) => `${miniOf(id)?.icon} ${miniOf(id)?.title}`).join(' · ')}</div>}
      {m && g ? (
        <div className="space-y-2">
          <div><b>{g.icon} {g.title}</b> · {nameOf(m.pid)} {m.total || 0}{m.pid2 ? ` ⚔️ ${nameOf(m.pid2)} ${m.total2 || 0}` : ''} · {m.done ? '✓ τέλος' : 'παίζει…'}</div>
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => closeMini(c))}>Τέλος mini-game</button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <select className="ui-input w-full" value={pid} onChange={(e) => setPid(e.target.value)} aria-label="Παίκτρια 1P">
              <option value="">— 1P: διάλεξε παίκτρια —</option>
              {real.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="ui-input w-full" value={pid2} onChange={(e) => setPid2(e.target.value)} aria-label="Παίκτρια 2P (μονομαχία)">
              <option value="">— ⚔️ 2P: μονομαχία (προαιρετικό) —</option>
              {real.filter((p) => p.id !== pid).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {MINI_GAMES.map((x) => (
              <button key={x.id} type="button" disabled={!pid} className="ui-btn ui-btn--primary" onClick={() => up((c) => startMini(c, x.id, pid, Date.now(), pid2))}>{x.icon} {x.title}{pid2 ? ' ⚔️' : ''}</button>
            ))}
          </div>
          {/* 32.4.0 · 🎉 Όλες μαζί */}
          {cg?.party ? (
            <div className="flex flex-wrap items-center gap-2 text-sm"><b>🎉 {miniOf(cg.party.id)?.icon} {miniOf(cg.party.id)?.title} · όλες μαζί</b> · {cg.party.done ? `🏁 1η: ${nameOf(cg.party.winner)}` : 'παίζουν…'}
              {!cg.party.done && <button type="button" className="ui-btn" onClick={() => up((c) => finishParty(c))}>🏁 Τέλος τώρα</button>}
              <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => closeParty(c))}>Κλείσιμο</button></div>
          ) : (
            <div className="space-y-1"><b className="text-sm">🎉 Όλες μαζί (ζωντανή κατάταξη στην TV)</b>
              <div className="grid gap-2 sm:grid-cols-4">{MINI_GAMES.map((x) => <button key={x.id} type="button" className="ui-btn" disabled={real.length < 2} onClick={() => up((c) => startParty(c, x.id, real.map((p) => p.id)))}>🎉 {x.icon} {x.title}</button>)}</div>
            </div>
          )}
        </div>
      )}
      {/* ⚡ Ξαφνικός θάνατος: όταν η 1η θέση είναι ισοπαλία */}
      {sd ? (
        <div className="space-y-2"><b>⚡ Ξαφνικός θάνατος</b> · {sd.winner ? `🏆 ${nameOf(sd.winner)} +1` : sd.pids.map(nameOf).join(' · ')}
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => closeSudden(c))}>Τέλος</button></div>
      ) : (
        <button type="button" className="ui-btn ui-btn--danger w-full" disabled={tied.length < 2} onClick={() => up((c) => startSudden(c, tied))}>⚡ Ξαφνικός θάνατος{tied.length >= 2 ? ` · ${tied.map(nameOf).join(' – ')}` : ' (όταν υπάρχει ισοπαλία στην 1η θέση)'}</button>
      )}
    </div>
  );
}

// ---------- Κινητό: το χειριστήριο ----------
export function MiniPhone({ cg, me, sendAction }) {
  const m = cg?.mini;
  const g = miniOf(m?.id);
  const slot = !m ? null : m.pid === me?.id ? '' : m.pid2 && m.pid2 === me?.id ? '2' : null;
  if (!m || !g || slot === null) return null;
  const mine = m[`throws${slot}`] || [];
  const myTotal = m[`total${slot}`] || 0;
  const finished = m.done || mine.length >= g.tries;
  return (
    <div className="ui-card space-y-3 text-center">
      <div className="text-xs font-bold uppercase tracking-widest">🎮 Mini-game{m.pid2 ? ' · ⚔️ Μονομαχία' : ''}</div>
      {(m.pid2 || ['beat', 'tilt', 'memory', 'react'].includes(g.id)) && <PhoneImg slot={m.pid2 ? 'gx_mini_duel' : `gx_mini_${g.id}`} />}
      <div className="text-2xl font-black">{g.icon} {g.title}</div>
      {finished ? <div className="text-3xl font-black">SCORE {myTotal}</div> : (
        <>
          <div className="text-sm opacity-80">{g.how}</div>
          <GamePad g={g} m={m} n={mine.length} total={myTotal} sendAction={sendAction} />
        </>
      )}
    </div>
  );
}

// ⚡ Ξαφνικός θάνατος στο κινητό
export function SuddenPhone({ cg, me, sendAction }) {
  const now = useNow(100);
  const s = cg?.sudden;
  if (!s || !s.pids.includes(me?.id)) return null;
  const live = now >= s.at + SUDDEN_LEAD_MS && now <= s.at + SUDDEN_LEAD_MS + SUDDEN_MS && !s.winner;
  const out = s.out.includes(me.id);
  return (
    <div className="ui-card space-y-3 text-center">
      <PhoneImg slot="gx_sudden" />
      <div className="text-2xl font-black">⚡ ΞΑΦΝΙΚΟΣ ΘΑΝΑΤΟΣ</div>
      {s.winner ? <div className="text-xl font-black">{s.winner === me.id ? '🏆 ΚΕΡΔΙΣΕΣ!' : 'Τέλος'}</div>
        : out ? <div className="text-xl font-black">❌ Λάθος — εκτός</div>
        : now < s.at + SUDDEN_LEAD_MS ? <div className="text-6xl font-black">{Math.ceil((s.at + SUDDEN_LEAD_MS - now) / 1000)}</div>
        : <div className="text-sm">Πάτα αυτό που δείχνει η TV — πρώτη!</div>}
      <div className="grid grid-cols-2 gap-2">
        {SUDDEN_SYMBOLS.map((sym, i) => <button key={sym} type="button" disabled={!live || out} className="ui-btn ui-btn--primary text-4xl" style={{ minHeight: 84 }} onPointerDown={() => sendAction('cg_sudden', { value: i })}>{sym}</button>)}
      </div>
    </div>
  );
}

function SwipePad({ g, n, total, sendAction, act = 'cg_mini' }) {
  const start = useRef(null);
  const sent = useRef(0);
  const onDown = (e) => { start.current = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onUp = (e) => {
    const s = start.current; start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x; const dy = s.y - e.clientY; const dt = performance.now() - s.t;
    if (dy < 40 || sent.current > n) return; // χρειάζεται σύρσιμο προς τα πάνω
    sent.current = n + 1;
    const t = throwFromSwipe(g.id, dx, dy, dt);
    sendAction(act, { n: n + 1, pts: t.pts, x: t.x, y: t.y });
  };
  return (
    <div onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { start.current = null; }} className="vg-swipe" style={{ touchAction: 'none' }}>
      <div className="text-5xl">{g.id === 'darts' ? '🎯' : '🎳'}</div>
      <div className="mt-2 text-lg font-black">⬆️ ΣΥΡΕ ΠΡΟΣ ΤΑ ΠΑΝΩ</div>
      <div className="text-sm opacity-80">Ρίψη {Math.min(n + 1, g.tries)}/{g.tries} · σκορ {total}</div>
    </div>
  );
}

function DancePad({ m, sendAction, act = 'cg_mini' }) {
  const now = useNow(60);
  const seq = danceSeq(m.seed);
  const hits = useRef(new Set());
  const sent = useRef(false);
  const t0 = m.at + DANCE_LEAD_MS;
  const idx = Math.round((now - t0) / DANCE_STEP_MS);
  const cur = idx >= 0 && idx < DANCE_ARROWS ? idx : -1;
  useEffect(() => {
    if (!sent.current && now > danceEndAt(m)) {
      sent.current = true;
      sendAction(act, { n: 1, pts: Math.round((hits.current.size / DANCE_ARROWS) * 100), x: 0, y: 0 });
    }
  }, [now, m, sendAction]);
  const press = (d) => {
    if (cur < 0) return;
    const off = Math.abs(now - (t0 + cur * DANCE_STEP_MS));
    if (off <= 450 && seq[cur] === d) hits.current.add(cur);
  };
  return (
    <div className="space-y-3">
      <div className="text-6xl leading-none">{now < t0 ? Math.ceil((t0 - now) / 1000) : cur >= 0 ? DANCE_DIRS[seq[cur]] : '🏁'}</div>
      <div className="text-sm">✔ {hits.current.size}/{DANCE_ARROWS}</div>
      <div className="grid grid-cols-4 gap-2">
        {DANCE_DIRS.map((a, d) => <button key={a} type="button" className="ui-btn ui-btn--primary text-3xl" style={{ minHeight: 76 }} onPointerDown={() => press(d)}>{a}</button>)}
      </div>
    </div>
  );
}

// ---------- 32.4.0 · Χειριστήρια των νέων mini-games ----------
export function GamePad({ g, m, n, total, sendAction, act = 'cg_mini' }) {
  if (g.id === 'dance') return <DancePad m={m} sendAction={sendAction} act={act} />;
  if (g.id === 'beat') return <BeatPad m={m} sendAction={sendAction} act={act} />;
  if (g.id === 'tilt') return <TiltPad m={m} sendAction={sendAction} act={act} />;
  if (g.id === 'memory') return <MemoryPad m={m} sendAction={sendAction} act={act} />;
  if (g.id === 'react') return <ReactPad m={m} n={n} total={total} sendAction={sendAction} act={act} />;
  return <SwipePad g={g} n={n} total={total} sendAction={sendAction} act={act} />;
}

// 🥁 Ρυθμός: πάτα στον χτύπο
function BeatPad({ m, sendAction, act }) {
  const now = useNow(40);
  const offs = useRef({});
  const sent = useRef(false);
  const t0 = m.at + DANCE_LEAD_MS;
  const i = Math.round((now - t0) / BEAT_MS);
  useEffect(() => {
    if (!sent.current && now > beatEndAt(m)) {
      sent.current = true;
      const list = Array.from({ length: BEAT_N }, (_, k) => offs.current[k] ?? 9999);
      sendAction(act, { n: 1, pts: beatScore(list), x: 0, y: 0 });
    }
  }, [now, m, sendAction, act]);
  const tap = () => {
    const k = Math.round((Date.now() - t0) / BEAT_MS);
    if (k < 0 || k >= BEAT_N) return;
    const off = Math.abs(Date.now() - (t0 + k * BEAT_MS));
    if (offs.current[k] == null || off < offs.current[k]) offs.current[k] = off;
  };
  const pulse = now >= t0 && i >= 0 && i < BEAT_N && Math.abs(now - (t0 + i * BEAT_MS)) < 120;
  return (
    <div className="space-y-3">
      <div className="text-6xl leading-none">{now < t0 ? Math.ceil((t0 - now) / 1000) : i >= BEAT_N ? '🏁' : pulse ? '💥' : '🥁'}</div>
      <div className="text-sm">χτύπος {Math.max(0, Math.min(BEAT_N, i + 1))}/{BEAT_N} · ✔ {Object.values(offs.current).filter((o) => o <= 180).length}</div>
      <button type="button" className={`vg-beatbtn ${pulse ? 'is-on' : ''}`} onPointerDown={tap}>TAP</button>
    </div>
  );
}

// ⚖️ Ζυγαριά: κλίση του κινητού (ή σύρσιμο με το δάχτυλο όπου δεν υπάρχει αισθητήρας)
function TiltPad({ m, sendAction, act }) {
  const now = useNow(50);
  const [ready, setReady] = useState(false);
  const pos = useRef({ x: 0, y: 0 });
  const inside = useRef(0); const total = useRef(0);
  const sent = useRef(false);
  const t0 = m.at + DANCE_LEAD_MS;
  useEffect(() => {
    const on = (e) => { pos.current = { x: Math.max(-1, Math.min(1, (e.gamma || 0) / 30)), y: Math.max(-1, Math.min(1, ((e.beta || 0) - 20) / 30)) }; };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, []);
  useEffect(() => {
    if (now >= t0 && now <= t0 + TILT_MS) { total.current += 1; if (Math.hypot(pos.current.x, pos.current.y) < 0.35) inside.current += 1; }
    if (!sent.current && now > tiltEndAt(m)) { sent.current = true; sendAction(act, { n: 1, pts: total.current ? Math.round((inside.current / total.current) * 100) : 0, x: 0, y: 0 }); }
  }, [now, m, sendAction, act, t0]);
  const ask = async () => { try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch { /* χωρίς άδεια: παίζει με το δάχτυλο */ } setReady(true); };
  const drag = (e) => { const r = e.currentTarget.getBoundingClientRect(); pos.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 }; };
  return (
    <div className="space-y-3">
      {!ready && <button type="button" className="ui-btn ui-btn--primary w-full" onClick={ask}>📱 Ενεργοποίηση κλίσης</button>}
      <div className="text-4xl">{now < t0 ? Math.ceil((t0 - now) / 1000) : now > t0 + TILT_MS ? '🏁' : `${Math.ceil((t0 + TILT_MS - now) / 1000)}″`}</div>
      <div className="vg-tilt" onPointerMove={drag} style={{ touchAction: 'none' }}>
        <i className="vg-tilt__ring" />
        <b className="vg-tilt__ball" style={{ left: `${50 + pos.current.x * 45}%`, top: `${50 + pos.current.y * 45}%` }} />
      </div>
      <div className="text-sm">στο κέντρο: {total.current ? Math.round((inside.current / total.current) * 100) : 0}%</div>
    </div>
  );
}

// 🧠 Μνήμη χρωμάτων: δες τη σειρά, πάτα την ίδια
function MemoryPad({ m, sendAction, act }) {
  const now = useNow(100);
  const seq = memorySeq(m.seed);
  const [lv, setLv] = useState(1);
  const [inp, setInp] = useState([]);
  const [showAt, setShowAt] = useState(m.at + DANCE_LEAD_MS);
  const sent = useRef(false);
  const SHOW = 700;
  const showing = now >= showAt && now < showAt + lv * SHOW;
  const cur = showing ? seq[Math.floor((now - showAt) / SHOW)] : null;
  const finish = (passed) => { if (sent.current) return; sent.current = true; sendAction(act, { n: 1, pts: passed * 10, x: 0, y: 0 }); };
  const press = (k) => {
    if (sent.current || showing || now < showAt) return;
    const next = [...inp, k];
    if (seq[next.length - 1] !== k) { finish(lv - 1); return; }
    if (next.length === lv) {
      if (lv >= MEMORY_MAX) { finish(MEMORY_MAX); return; }
      setLv(lv + 1); setInp([]); setShowAt(Date.now() + 600); return;
    }
    setInp(next);
  };
  return (
    <div className="space-y-3">
      <div className="text-sm">Γύρος {lv}/{MEMORY_MAX}</div>
      <div className="text-6xl leading-none">{now < m.at + DANCE_LEAD_MS ? Math.ceil((m.at + DANCE_LEAD_MS - now) / 1000) : sent.current ? '🏁' : showing ? MEMORY_COLORS[cur] : '👉'}</div>
      <div className="grid grid-cols-2 gap-2">
        {MEMORY_COLORS.map((c, k) => <button key={c} type="button" className="ui-btn text-4xl" style={{ minHeight: 76 }} disabled={showing || sent.current} onPointerDown={() => press(k)}>{c}</button>)}
      </div>
    </div>
  );
}

// ⚡ Αντίδραση: περίμενε το ΠΡΑΣΙΝΟ και πάτα
function ReactPad({ n, total, sendAction, act }) {
  const [phase, setPhase] = useState('idle'); // idle → wait → go → done
  const goAt = useRef(0); const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => { setPhase('wait'); timer.current = setTimeout(() => { goAt.current = Date.now(); setPhase('go'); }, 1200 + Math.random() * 2500); };
  const tap = () => {
    if (phase === 'idle' || phase === 'done') { start(); return; }
    if (phase === 'wait') { clearTimeout(timer.current); sendAction(act, { n: n + 1, pts: 0, x: 0, y: 0 }); setPhase('done'); return; } // νωρίς = 0
    sendAction(act, { n: n + 1, pts: reactScore(Date.now() - goAt.current), x: 0, y: 0 }); setPhase('done');
  };
  return (
    <div className="space-y-2">
      <button type="button" className={`vg-react is-${phase}`} onPointerDown={tap}>{phase === 'wait' ? 'ΠΕΡΙΜΕΝΕ…' : phase === 'go' ? 'ΠΑΤΑ!' : `▶ ΠΡΟΣΠΑΘΕΙΑ ${Math.min(n + 1, 5)}/5`}</button>
      <div className="text-sm">σκορ {total}</div>
    </div>
  );
}

// ---------- 32.4.0 · 🎉 Όλες μαζί: κινητό ----------
export function PartyPhone({ cg, me, sendAction }) {
  const p = cg?.party; const g = miniOf(p?.id);
  if (!p || !g || !p.pids.includes(me?.id)) return null;
  const mine = p.res[me.id]?.throws || [];
  const total = p.res[me.id]?.total || 0;
  const pos = partyRank(p).indexOf(me.id) + 1;
  const m = { id: p.id, at: p.at, seed: p.seed };
  return (
    <div className="ui-card space-y-3 text-center">
      <div className="text-xs font-bold uppercase tracking-widest">🎉 ΟΛΕΣ ΜΑΖΙ · θέση {pos}/{p.pids.length}</div>
      <PhoneImg slot="gx_party" />
      <div className="text-2xl font-black">{g.icon} {g.title}</div>
      {p.done || mine.length >= g.tries ? <div className="text-3xl font-black">SCORE {total}</div> : <><div className="text-sm opacity-80">{g.how}</div><GamePad g={g} m={m} n={mine.length} total={total} sendAction={sendAction} act="cg_party" /></>}
    </div>
  );
}

// ---------- 32.4.0 · 🎉 Όλες μαζί: TV με ζωντανή κατάταξη ----------
export function PartyTV({ cg, players = [] }) {
  const now = useNow(200);
  const p = cg?.party; const g = miniOf(p?.id);
  if (!p || !g || (p.done && now - (p.doneAt || 0) > 12000)) return null;
  const nameOf = (id) => players.find((x) => x.id === id)?.name || '—';
  const rank = partyRank(p);
  const best = Math.max(1, ...rank.map((id) => p.res[id]?.total || 0));
  return (
    <div className="vg-mini"><div className="vg-mini__card">
      <TvBg slot="gx_party" />
      <div className="vg-mini__top"><span className="vg-mini__title" style={{ marginLeft: 0 }}>🎉 {g.icon} {g.title} · ΟΛΕΣ ΜΑΖΙ</span></div>
      {g.id === 'beat' && <BeatStage m={p} now={now} />}
      <div className="vg-party">
        {rank.map((id, k) => (
          <div key={id} className={`vg-party__row ${p.done && k === 0 ? 'is-win' : ''}`}>
            <b>{k + 1}</b><span>{nameOf(id)}</span>
            <i><em style={{ width: `${((p.res[id]?.total || 0) / best) * 100}%` }} /></i>
            <strong>{p.res[id]?.total || 0}</strong>
          </div>
        ))}
      </div>
      <div className="vg-mini__foot">{p.done ? `🏁 ΤΕΛΟΣ · 1η: ${nameOf(p.winner)}` : g.how}</div>
    </div></div>
  );
}
function BeatStage({ m, now }) {
  const t0 = m.at + DANCE_LEAD_MS;
  const i = Math.round((now - t0) / BEAT_MS);
  const on = now >= t0 && i >= 0 && i < BEAT_N && Math.abs(now - (t0 + i * BEAT_MS)) < 120;
  return <div className={`vg-beat ${on ? 'is-on' : ''}`}>{now < t0 ? Math.ceil((t0 - now) / 1000) : i >= BEAT_N ? '🏁' : '🥁'}</div>;
}
function GenericStage({ g, sd, m, now }) {
  if (g.id === 'beat') return <BeatStage m={m} now={now} />;
  const last = sd.throws[sd.throws.length - 1];
  return <div className="vg-beat">{g.icon}<small>{last ? `+${last.pts}` : ''}</small></div>;
}

// ---------- TV: η σκηνή του mini-game ----------
export function MiniTV({ cg, players = [], u = (n) => `${n}vw` }) {
  const now = useNow(100);
  const m = cg?.mini;
  const g = miniOf(m?.id);
  if (!m || !g || (m.done && now - (m.doneAt || 0) > 12000)) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const sides = [{ tag: '1P', pid: m.pid, throws: m.throws || [], total: m.total || 0 }, ...(m.pid2 ? [{ tag: '2P', pid: m.pid2, throws: m.throws2 || [], total: m.total2 || 0 }] : [])];
  const winners = m.winners || [];
  return (
    <div className="vg-mini">
      <div className="vg-mini__card">
        <TvBg slot={m.pid2 ? 'gx_mini_duel' : ['beat', 'tilt', 'memory', 'react'].includes(g.id) ? `gx_mini_${g.id}` : null} />
        <div className="vg-mini__top">
          <span className="vg-mini__title" style={{ marginLeft: 0 }}>{g.icon} {g.title}{m.pid2 ? ' · ⚔️ ΜΟΝΟΜΑΧΙΑ' : ''}</span>
        </div>
        <div className="vg-mini__split">
          {sides.map((sd) => {
            const last = sd.throws[sd.throws.length - 1];
            const replay = last && ['darts', 'bowling'].includes(g.id) && last.pts >= g.max && now - last.at < 4500; // ⏪ INSTANT REPLAY στις μεγάλες στιγμές
            return (
              <div key={sd.tag} className="vg-mini__side">
                <div className="vg-mini__top">
                  <span className="vg-mini__tag">{sd.tag}</span><b>{nameOf(sd.pid)}</b>
                  {m.done && winners.includes(sd.pid) && m.pid2 && <span className="vg-streak">🏆 WIN</span>}
                  <span className="vg-mini__score"><small>SCORE</small><b>{sd.total}</b></span>
                </div>
                <div className={`vg-mini__stage ${replay ? 'is-replay' : ''}`}>
                  {g.id === 'darts' && <Dartboard throws={sd.throws} replay={replay} />}
                  {g.id === 'bowling' && <Lane throws={sd.throws} replay={replay} />}
                  {g.id === 'dance' && <DanceLane m={m} now={now} />}
                  {['beat', 'tilt', 'memory', 'react'].includes(g.id) && <GenericStage g={g} sd={sd} m={m} now={now} />}
                  {replay && <div className="vg-replay-badge">⏪ INSTANT REPLAY · {g.id === 'darts' ? 'BULLSEYE 50!' : 'STRIKE!'}</div>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="vg-mini__foot" style={{ fontSize: u(1.2) }}>{m.done ? `🏁 ΤΕΛΟΣ${m.pid2 ? ` · ${sides[0].total} – ${sides[1].total}` : ` · SCORE ${m.total}`}` : g.how}</div>
      </div>
    </div>
  );
}

// ⚡ Ξαφνικός θάνατος στην TV
export function SuddenTV({ cg, players = [] }) {
  const now = useNow(100);
  const s = cg?.sudden;
  if (!s || (s.winner && now - (s.wonAt || 0) > 10000) || (!s.winner && now > s.at + SUDDEN_LEAD_MS + SUDDEN_MS + 8000)) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const live = now >= s.at + SUDDEN_LEAD_MS && !s.winner && now <= s.at + SUDDEN_LEAD_MS + SUDDEN_MS;
  return (
    <div className="vg-mini">
      <div className="vg-mini__card" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <TvBg slot="gx_sudden" />
        <div className="vg-mini__title" style={{ marginLeft: 0, fontSize: 64 }}>⚡ ΞΑΦΝΙΚΟΣ ΘΑΝΑΤΟΣ</div>
        <div style={{ fontSize: 28 }}>{s.pids.map(nameOf).join(' ⚔️ ')}</div>
        {s.winner ? <div className="vg-dance__count" style={{ position: 'static', fontSize: 120 }}>🏆 {nameOf(s.winner)}</div>
          : now < s.at + SUDDEN_LEAD_MS ? <div className="vg-dance__count" style={{ position: 'static' }}>{Math.ceil((s.at + SUDDEN_LEAD_MS - now) / 1000)}</div>
          : live ? <div style={{ fontSize: 260, lineHeight: 1 }}>{SUDDEN_SYMBOLS[s.target]}</div>
          : <div style={{ fontSize: 48 }}>⏱ Κανείς δεν το βρήκε</div>}
        {live && <div style={{ fontSize: 36 }}>TIME {Math.ceil((s.at + SUDDEN_LEAD_MS + SUDDEN_MS - now) / 1000)}</div>}
      </div>
    </div>
  );
}

function Dartboard({ throws = [], replay = false }) {
  const rings = [1, 0.8, 0.6, 0.4, 0.2, 0.08];
  const cols = ['#1b1440', '#ff3b5c', '#fff3c4', '#22c25e', '#ff3b5c', '#ffe14d'];
  return (
    <svg viewBox="-1.25 -1.25 2.5 2.5" className="h-full w-full">
      {rings.map((r, i) => <circle key={r} r={r} fill={cols[i]} stroke="#fff" strokeWidth="0.02" />)}
      {throws.map((t, i) => <g key={i} className={replay && i === throws.length - 1 ? 'vg-fly' : ''}><circle cx={t.x} cy={t.y} r="0.06" fill="#00e5ff" stroke="#000" strokeWidth="0.02" /><text x={t.x + 0.08} y={t.y - 0.08} fontSize="0.14" fill="#fff" fontWeight="900">{t.pts}</text></g>)}
    </svg>
  );
}

function Lane({ throws = [], replay = false }) {
  const last = throws[throws.length - 1];
  const down = last ? last.pts : 0;
  const pins = [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2], [-3, 3], [-1, 3], [1, 3], [3, 3]];
  return (
    <svg viewBox="-5 -1 10 16" className="h-full w-full">
      <rect x="-4" y="-1" width="8" height="16" rx="0.4" fill="#d9a066" />
      <rect x="-4.6" y="-1" width="0.6" height="16" fill="#2a1a10" /><rect x="4" y="-1" width="0.6" height="16" fill="#2a1a10" />
      {pins.map(([x, y], i) => <ellipse key={i} cx={x * 0.8} cy={y * 0.9} rx="0.32" ry="0.42" fill={i < down ? '#777' : '#fff'} stroke="#c00" strokeWidth="0.12" opacity={i < down ? 0.35 : 1} />)}
      {last && <circle className={replay ? 'vg-roll' : ''} cx={(last.x || 0) * 3} cy={12} r="0.7" fill="#2b3cff" stroke="#fff" strokeWidth="0.12" />}
      {throws.map((t, i) => <text key={i} x={-3.6} y={14.5 - i * 1.2} fontSize="1" fill="#fff" fontWeight="900">{i + 1}η: {t.pts} κορίνες</text>)}
    </svg>
  );
}

function DanceLane({ m, now }) {
  const seq = danceSeq(m.seed);
  const t0 = m.at + DANCE_LEAD_MS;
  return (
    <div className="vg-dance">
      {now < t0 ? <div className="vg-dance__count">{Math.ceil((t0 - now) / 1000)}</div> : seq.map((d, i) => {
        const dt = (t0 + i * DANCE_STEP_MS - now) / DANCE_STEP_MS; // 0 = στον κύκλο
        if (dt < -0.6 || dt > 4) return null;
        return <span key={i} className="vg-dance__a" style={{ left: `${12 + d * 25}%`, bottom: `${12 + dt * 20}%` }}>{DANCE_DIRS[d]}</span>;
      })}
      {DANCE_DIRS.map((a, d) => <span key={a} className="vg-dance__ring" style={{ left: `${12 + d * 25}%` }} />)}
    </div>
  );
}
