// 28.1.0 · Tablet / TV / κινητό για: 🕵️ Προδότης · 🎰 Καζίνο · 📺 Σκάλα των ποινών · 🎤 Δικαστήριο της παρέας · 🖼️ Αίθουσα των Δεμένων
import React, { useEffect, useRef, useState } from 'react';
import * as V from './engine.js';
import { poseName } from '@/auction/auction';
import { holdArt } from '@/auction/art';
import { statsOf } from '@/lib/campaignEngine';
import { selfieById } from '@/lib/selfies';
import { ARENA_QUESTIONS } from '@/data/modes/slotArena';
import './v281.css';

const useNow = (ms = 500) => { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; };
const B = ({ children, ...p }) => <button type="button" className="ui-btn" {...p}>{children}</button>;
const BET_LABEL = { red: '🔴 Κόκκινο', black: '⚫ Μαύρο', odd: 'Μονά', even: 'Ζυγά', low: '1–18', high: '19–36' };
const betText = (b) => (b.t === 'n' ? `Νο ${b.v}` : b.t === 'dozen' ? `${b.v}η δωδεκάδα` : b.t === 'column' ? `${b.v}η στήλη` : BET_LABEL[b.t]);

// ======================= TABLET =======================
// Η ρουλέτα πληρώνει μόνη της όποια καρτέλα κι αν είναι ανοιχτή (μόνο το Tablet που οδηγεί, όχι με ΣΤΟΠ).
export function useCasinoTicker({ cg, up, off = false }) {
  const live = useRef(up); live.current = up;
  const spinAt = cg?.cas?.phase === 'spin' ? cg.cas.spinAt : 0;
  const wasOff = useRef(off);
  useEffect(() => {
    if (off) { wasOff.current = true; return undefined; }
    if (!spinAt) { wasOff.current = false; return undefined; }
    const grace = wasOff.current ? 3000 : 0; wasOff.current = false; // μετά το ΣΤΟΠ περιμένει τη νέα ώρα από τον server
    const t = setTimeout(() => live.current((c) => V.casResolve(c)), Math.max(grace, spinAt + V.SPIN_MS_CAS - Date.now() + 50));
    return () => clearTimeout(t);
  }, [spinAt, off]);
}
export function V281Tablet({ cg, up, players, nameOf, mirror, stopped = false }) {
  const now = useNow(1000);
  const [chosen, setPid] = useState('');
  const pid = players.some((p) => p.id === chosen) ? chosen : players[0]?.id || '';
  if (!cg) return null;
  const busy = V.wheelBusy(cg);
  const wait = busy ? <small>🎡 Ολοκλήρωσε πρώτα τον Τροχό που τρέχει.</small> : null;
  const sel = <select className="ui-input" value={pid} onChange={(e) => setPid(e.target.value)}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;
  const t = cg.tr, c = cg.cas, l = cg.lad, g = cg.gc;
  return (
    <fieldset disabled={stopped} className="v281-tab space-y-3" style={{ minWidth: 0 }}>
      <section><b>🕵️ Ο Προδότης</b>
        {!t && <B disabled={mirror || players.length < 3} onClick={() => up((x) => V.trStart(x))}>▶ Κλήρωση Προδότριας (κρυφά)</B>}
        {t?.phase === 'play' && <><small>Η Προδότρια το ξέρει μόνο στο κινητό της.</small><B onClick={() => up((x) => V.trOpenVote(x))}>🗳️ Ψηφοφορία</B></>}
        {t?.phase === 'vote' && <><small>Ψήφισαν {Object.keys(t.votes).length}/{players.length}</small><B onClick={() => up((x) => V.trClose(x))}>■ Κλείσιμο & αποκάλυψη</B></>}
        {t?.phase === 'reveal' && <><small>Προδότρια: <b>{nameOf(t.traitor)}</b> · {t.result.outcome === 'found' ? 'βρέθηκε' : t.result.outcome === 'missed' ? 'δεν βρέθηκε' : 'ισοψηφία · καμία στον Τροχό'}</small>
          {t.queue?.length > 0 && <>{wait}<B disabled={busy} onClick={() => up((x) => V.trNextWheel(x))}>🎡 2ος Τροχός · {nameOf(t.queue[0])}</B></>}<B disabled={t.queue?.length > 0} onClick={() => up((x) => V.trEnd(x))}>✕ Τέλος</B></>}
      </section>
      <section><b>🎰 Καζίνο · Ρουλέτα</b>
        {!c && <B disabled={mirror} onClick={() => up((x) => V.casOpen(x))}>▶ Άνοιγμα τραπεζιού</B>}
        {c?.phase === 'bets' && <><small>{players.map((p) => `${p.name}: ${V.staked(cg, p.id)}`).join(' · ')}</small><B onClick={() => up((x) => V.casSpin(x))}>🎡 Γύρισμα — τέλος στοιχημάτων</B></>}
        {c?.phase === 'spin' && <small>Γυρίζει…</small>}
        {c?.phase === 'done' && <><small>Νούμερο <b>{c.num}</b> · {Object.entries(c.results || {}).map(([p, n]) => `${nameOf(p)} ${n > 0 ? '+' : ''}${n}`).join(' · ')}</small>
          {c.queue.length > 0 && <>{wait}<B disabled={busy} onClick={() => up((x) => V.casNextWheel(x))}>🎡 1ος Τροχός · {nameOf(c.queue[0])}</B></>}
          <B disabled={c.queue.length > 0} onClick={() => up((x) => V.casOpen(x))}>↺ Νέος γύρος</B><B disabled={c.queue.length > 0} onClick={() => up((x) => V.casEnd(x))}>✕ Κλείσιμο</B></>}
      </section>
      <section><b>📺 Σκάλα των ποινών</b>
        {!l && <>{sel}<B disabled={mirror || !pid} onClick={() => up((x) => V.ladStart(x, pid, ARENA_QUESTIONS))}>▶ Έναρξη</B></>}
        {l?.phase === 'play' && <><small>{nameOf(l.pid)} · σκαλί {l.step}/10 · σωστές {l.right}</small><p className="v281-q">{l.qs[l.qi]}</p>{wait}
          <B disabled={busy} onClick={() => up((x) => V.ladAnswer(x, true))}>✓ Σωστή</B><B disabled={busy} onClick={() => up((x) => V.ladAnswer(x, false))}>✗ Λάθος</B></>}
        {l?.phase === 'done' && <><small>{nameOf(l.pid)}: {l.right} σωστές · {l.pose ? poseName(l.pose) : 'καμία ποινή'}</small><B onClick={() => up((x) => V.ladEnd(x))}>✕ Κλείσιμο</B></>}
      </section>
      <section><b>🎤 Δικαστήριο της παρέας</b>
        {!g && <>{sel}<B disabled={mirror || !pid} onClick={() => up((x) => V.gcStart(x, pid))}>▶ Απολογία (1′)</B></>}
        {g?.phase === 'apology' && <><small>{nameOf(g.pid)} · {stopped ? '⏸' : `${Math.max(0, Math.ceil((V.APOLOGY_MS - (now - g.at)) / 1000))}″`}</small><B onClick={() => up((x) => V.gcOpenVote(x))}>🗳️ Ψηφοφορία</B></>}
        {g?.phase === 'vote' && <><small>Ψήφισαν {Object.keys(g.votes).length}/{players.length - 1}</small>{wait}<B disabled={busy} onClick={() => up((x) => V.gcClose(x))}>■ Κλείσιμο</B></>}
        {g?.phase === 'tie' && <><small>Ισοπαλία · διάλεξε:</small>{wait}{g.tie.map((p) => <B key={p} disabled={busy} onClick={() => up((x) => V.gcTieChoose(x, p))}>{poseName(p)}</B>)}</>}
        {g?.phase === 'done' && <><small>{nameOf(g.pid)} → {poseName(g.winner)}</small><B onClick={() => up((x) => V.gcEnd(x))}>✕ Κλείσιμο</B></>}
      </section>
    </fieldset>
  );
}

// ======================= TV =======================
export const v281TvVisible = (cg) => !!(cg?.cas || cg?.lad || (cg?.gc && cg.gc.phase !== 'done') || (cg?.tr && cg.tr.phase !== 'play'));
function RouletteWheel({ num, spinAt }) {
  const now = useNow(40);
  const seg = 360 / 37;
  const idx = num == null ? 0 : V.WHEEL_ORDER.indexOf(num);
  const t = spinAt ? Math.min(1, (now - spinAt) / (V.SPIN_MS_CAS - 1000)) : 0;
  const ease = 1 - Math.pow(1 - t, 3);
  const rot = spinAt ? ease * (360 * 8 - idx * seg) : 0;
  return (
    <svg viewBox="0 0 400 400" className="v281-rw">
      <g style={{ transform: `rotate(${rot}deg)`, transformOrigin: '200px 200px' }}>
        {V.WHEEL_ORDER.map((n, i) => { const a0 = ((i * seg - seg / 2 - 90) * Math.PI) / 180, a1 = (((i + 1) * seg - seg / 2 - 90) * Math.PI) / 180; const m = ((i * seg - 90) * Math.PI) / 180;
          return <g key={n}><path d={`M200,200 L${200 + 180 * Math.cos(a0)},${200 + 180 * Math.sin(a0)} A180,180 0 0 1 ${200 + 180 * Math.cos(a1)},${200 + 180 * Math.sin(a1)} Z`} fill={V.colorOf(n) === 'red' ? '#B3122E' : V.colorOf(n) === 'black' ? '#111' : '#0C7A3E'} stroke="#E8C26B" strokeWidth="1" />
            <text x={200 + 158 * Math.cos(m)} y={200 + 158 * Math.sin(m)} fill="#fff" fontSize="13" fontWeight="800" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${i * seg} ${200 + 158 * Math.cos(m)} ${200 + 158 * Math.sin(m)})`}>{n}</text></g>; })}
        <circle cx="200" cy="200" r="120" fill="#5A3616" stroke="#E8C26B" strokeWidth="6" /><circle cx="200" cy="200" r="30" fill="#E8C26B" />
      </g>
      <circle cx="200" cy="200" r="186" fill="none" stroke="#E8C26B" strokeWidth="8" />
      <path d="M200,6 L212,30 L188,30 Z" fill="#fff" />
    </svg>
  );
}
export function V281TV({ cg, nameOf }) {
  const now = useNow(500);
  const c = cg.cas, l = cg.lad, g = cg.gc, t = cg.tr;
  if (c) return (
    <div className="v281-tv"><div className="v281-k">🎰 ΚΑΖΙΝΟ ΤΩΝ ΠΕΙΡΑΣΜΩΝ</div>
      <div className="v281-row"><RouletteWheel num={c.num} spinAt={c.phase === 'bets' ? null : c.spinAt} />
        <div className="v281-side">
          {c.phase === 'bets' && <div className="v281-t">Ποντάρετε από το κινητό</div>}
          {c.phase === 'done' && <div className={`v281-num is-${V.colorOf(c.num)}`}>{c.num}</div>}
          {c.phase === 'done' && <div className="v281-list">{Object.entries(c.results || {}).map(([p, n]) => <span key={p} className={n > 0 ? 'is-win' : 'is-lose'}>{nameOf(p)} {n > 0 ? `+${n}` : n}</span>)}</div>}
          {c.phase !== 'done' && <div className="v281-list">{Object.entries(c.bets).filter(([, b]) => b.length).map(([p, b]) => <span key={p}>{nameOf(p)} · {b.map((x) => `${betText(x)} ×${x.amt}`).join(', ')}</span>)}</div>}
          <div className="v281-hist">{(c.history || []).map((n, i) => <i key={i} className={`is-${V.colorOf(n)}`}>{n}</i>)}</div>
        </div></div></div>);
  if (l) return (
    <div className="v281-tv"><div className="v281-k">📺 Η ΣΚΑΛΑ ΤΩΝ ΠΟΙΝΩΝ · {nameOf(l.pid)}</div>
      <div className="v281-row"><ol className="v281-ladder">{[...V.LADDER].reverse().map((p, i) => { const n = 10 - i; return <li key={p} className={n === l.step ? 'is-now' : n < l.step ? 'is-past' : ''}><b>{n}</b>{poseName(p)}</li>; })}</ol>
        <div className="v281-side">{l.phase === 'play' ? <><div className="v281-t">{l.qs[l.qi]}</div><div className="v281-list"><span>✓ {l.right} σωστές</span></div></>
          : <><div className="v281-t">{l.pose ? poseName(l.pose) : 'Καμία ποινή'}</div>{l.pose && holdArt(l.pose) && <img className="v281-img" src={holdArt(l.pose)} alt="" />}</>}</div></div></div>);
  if (g && g.phase !== 'done') {
    const tally = V.gcTally(g);
    return (
      <div className="v281-tv"><div className="v281-k">🎤 ΔΙΚΑΣΤΗΡΙΟ ΤΗΣ ΠΑΡΕΑΣ · {nameOf(g.pid)}</div>
        {g.phase === 'apology' && <div className="v281-t">Απολογία · {Math.max(0, Math.ceil((V.APOLOGY_MS - (now - g.at)) / 1000))}″</div>}
        <div className="v281-poses">{g.poses.map((p) => <figure key={p}>{holdArt(p) && <img src={holdArt(p)} alt="" />}<figcaption>{poseName(p)}{g.phase === 'tie' ? ` · ${tally[p]}` : ''}</figcaption></figure>)}</div>
        {g.phase === 'vote' && <div className="v281-t">🤫 Ψηφίζουν κρυφά · {Object.keys(g.votes).length}</div>}
        {g.phase === 'tie' && <div className="v281-t">Ισοπαλία · αποφασίζει η διοργανώτρια</div>}
      </div>);
  }
  if (t && t.phase !== 'play') return (
    <div className="v281-tv"><div className="v281-k">🕵️ Ο ΠΡΟΔΟΤΗΣ</div>
      {t.phase === 'vote' && <div className="v281-t">Ποια είναι η Προδότρια; · ψήφισαν {Object.keys(t.votes).length}</div>}
      {t.phase === 'reveal' && <>{selfieById(t.traitor) && <img className="v281-face" src={selfieById(t.traitor)} alt="" />}<div className="v281-t">Η Προδότρια ήταν: {nameOf(t.traitor)}</div>
        <div className="v281-list">{t.result.outcome === 'found' ? <span className="is-lose">Βρέθηκε → 2ος Τροχός</span> : t.result.outcome === 'missed' ? <span className="is-lose">Δεν βρέθηκε → 2ος Τροχός: {t.result.wheel.map(nameOf).join(', ')}</span> : <span>Ισοψηφία · καμία στον Τροχό</span>}</div></>}
    </div>);
  return null;
}

// ======================= ΚΙΝΗΤΟ =======================
// Φάκελος στο κινητό μόνο όταν η παίκτρια έχει κάτι να δει ή να κάνει.
export function v281PhoneOn(cg, me) {
  const id = me?.id;
  if (!id || !cg?.players?.[id]) return false;
  const { tr: t, cas: c, lad: l, gc: g } = cg;
  return !!((t?.phase === 'play' && t.traitor === id) || t?.phase === 'vote' || c?.phase === 'bets' || (c?.phase === 'done' && c.results?.[id] != null)
    || (l?.phase === 'play' && l.pid === id) || (g?.phase === 'vote' && g.pid !== id));
}
export function V281Phone({ cg, me, players, nameOf, sendAction }) {
  const [amt, setAmt] = useState(1);
  const out = [];
  const t = cg.tr, c = cg.cas, l = cg.lad, g = cg.gc;
  if (t && t.traitor === me.id && t.phase === 'play') out.push(<div key="tr" className="v281-ph is-secret">🕵️ <b>Είσαι η Προδότρια.</b> Μην το πεις σε καμία.</div>);
  if (t?.phase === 'vote') out.push(<div key="trv" className="v281-ph"><b>🕵️ Ποια είναι η Προδότρια;</b>{t.votes[me.id] ? <small>Ψήφισες: {nameOf(t.votes[me.id])}</small> : <div className="v281-btns">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => sendAction('cg_tr_vote', { target: p.id })}>{p.name}</button>)}</div>}</div>);
  if (c?.phase === 'bets') {
    const tokens = statsOf(cg, me.id).tokens; const st = V.staked(cg, me.id);
    const bet = (tt, v = null) => sendAction('cg_cas_bet', { bet: tt, value: v, amt });
    out.push(<div key="cas" className="v281-ph"><b>🎰 Ρουλέτα · μάρκες {tokens - st}/{tokens}</b>
      <div className="v281-btns">{[1, 2, 3, 5].map((a) => <button key={a} type="button" aria-pressed={amt === a} onClick={() => setAmt(a)}>×{a}</button>)}</div>
      <div className="v281-table"><button type="button" className="is-green" onClick={() => bet('n', 0)}>0</button>
        {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => <button key={n} type="button" className={`is-${V.colorOf(n)}`} onClick={() => bet('n', n)}>{n}</button>)}</div>
      <div className="v281-btns">{[1, 2, 3].map((d) => <button key={'d' + d} type="button" onClick={() => bet('dozen', d)}>{d}η 12άδα</button>)}{[1, 2, 3].map((d) => <button key={'c' + d} type="button" onClick={() => bet('column', d)}>{d}η στήλη</button>)}</div>
      <div className="v281-btns">{Object.keys(BET_LABEL).map((k) => <button key={k} type="button" onClick={() => bet(k)}>{BET_LABEL[k]}</button>)}</div>
      {(c.bets[me.id] || []).length > 0 && <small>{c.bets[me.id].map((b) => `${betText(b)} ×${b.amt}`).join(' · ')} <button type="button" onClick={() => sendAction('cg_cas_clear', {})}>✕ Καθάρισμα</button></small>}
    </div>);
  }
  if (c?.phase === 'done' && c.results?.[me.id] != null) out.push(<div key="casr" className="v281-ph"><b>🎰 {c.num} · {c.results[me.id] > 0 ? `+${c.results[me.id]} μάρκες` : c.results[me.id] < 0 ? `${c.results[me.id]} μάρκες → 1ος Τροχός` : 'ήρθες στα ίσα'}</b>
    {c.results[me.id] > 0 && !c.picks[me.id] && <div className="v281-btns">{players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" onClick={() => sendAction('cg_cas_pick', { target: p.id })}>🎡 {p.name}</button>)}</div>}</div>);
  if (l?.phase === 'play' && l.pid === me.id) out.push(<div key="lad" className="v281-ph"><b>📺 Σκαλί {l.step}/10 · {l.right} σωστές</b><small>Αν σταματήσεις: +{l.right} πόντοι · {l.step ? poseName(V.LADDER[l.step - 1]) : 'καμία ποινή'}</small>{V.wheelBusy(cg) && <small>🎡 Περίμενε να τελειώσει ο Τροχός.</small>}<button type="button" className="v281-big" disabled={V.wheelBusy(cg)} onClick={() => sendAction('cg_lad_stop', {})}>✋ ΣΤΑΜΑΤΑΩ</button></div>);
  if (g?.phase === 'vote' && g.pid !== me.id) out.push(<div key="gc" className="v281-ph"><b>🎤 Ποια ποινή για την {nameOf(g.pid)};</b>{g.votes[me.id] ? <small>Ψήφισες κρυφά: {poseName(g.votes[me.id])}</small> : <div className="v281-btns">{g.poses.map((p) => <button key={p} type="button" onClick={() => sendAction('cg_gc_vote', { value: p })}>{poseName(p)}</button>)}</div>}</div>);
  return out.length ? <>{out}</> : null;
}

// ======================= 🖼️ Αίθουσα των Δεμένων (Digital Table) =======================
const tiedNow = (st) => ['hands', 'feet'].some((k) => st?.[k] && st[k] !== 'free') || !!st?.mask;
export function HallOfTied({ cg, players }) {
  return (
    <div className="v281-hall">{players.map((p) => { const tied = tiedNow(statsOf(cg, p.id).state); return (
      <figure key={p.id} className={tied ? 'is-tied' : ''}>
        <div className="v281-frame">{selfieById(p.id) ? <img src={selfieById(p.id)} alt="" /> : <span>{p.name[0]}</span>}{tied && <><i className="v281-rope" /><i className="v281-lock">🔒</i></>}</div>
        <figcaption>{p.name}{tied ? ' · δεμένη' : ''}</figcaption>
      </figure>); })}</div>
  );
}
