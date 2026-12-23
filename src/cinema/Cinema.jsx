// 20.0.0 · THE CINEMATIC EXPERIENCE · TV: Grand Opening, μεταβάσεις, παρουσίαση παικτριών, βαθμολογία,
// Challenge Arena (στάδια & χρονόμετρα) και Deal Experience (ιστορικό προσφορών, τελική σύγκριση).
// Όλα είναι ενσωματωμένα γραφικά (χωρίς εξωτερικούς φωτισμούς) και διαβάζουν μόνο την κατάσταση του παιχνιδιού.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as E from '@/lib/campaignEngine';
import { trialOf } from '@/data/modes/campaignContent';
import { selfieById } from '@/lib/selfies';
import { trialArt } from '@/lib/movieArt';
import { cinema, on, light, dur, lookOf, TRANSITIONS, OPENING_STAGES, TIMER_STYLES, transitionFor } from './config';
import Card3D from './Card3D';
import './cx.css';

const useNow = (ms = 250) => { const [n, set] = useState(Date.now()); useEffect(() => { const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; };
const ord = (i) => (i + 1) + 'η';

// ---------- 20.1.3 · Μεταβάσεις ----------
export function Transition({ kind = 'curtain', at, label = '', sub = '', look }) {
  const now = useNow(100);
  const total = dur(2.6) * 1000;
  if (!at || now - at > total || !TRANSITIONS[kind]) return null;
  const p = (now - at) / total;
  const L = look || lookOf();
  return <div className={`cx-tr cx-tr-${kind}${light() ? ' is-light' : ''}`} style={{ '--p': p, '--a': L.a, '--b': L.b, '--c': L.c, '--t': total + 'ms' }} aria-hidden="true">
    <i className="cx-l" /><i className="cx-r" />
    {kind === 'coin' && <b className="cx-coin">◈</b>}
    {kind === 'vault' && <b className="cx-wheel">✺</b>}
    {kind === 'decode' && <b className="cx-code">{label.replace(/./g, (ch, i) => (p * 1.6 > i / Math.max(1, label.length) ? ch : String.fromCharCode(0x2591 + (i % 3))))}</b>}
    {kind === 'elevator' && <b className="cx-floor">▲</b>}
    {kind !== 'decode' && label && <div className="cx-label"><b>{label}</b>{sub && <small>{sub}</small>}</div>}
  </div>;
}

// Παρακολουθεί την κατάσταση και δίνει μετάβαση όταν αλλάζει πράξη, ημέρα, κάρτα ή αποτέλεσμα.
function useAutoTransition(state) {
  const cg = state?.mg?.cg;
  const [tr, set] = useState(null);
  const last = useRef(null);
  const sig = cg ? [cg.act, cg.status, cg.card?.id, cg.trial?.done ? 'done:' + cg.trial.id : ''].join('|') : '';
  useEffect(() => {
    if (!cg || !on('transitions')) { last.current = sig; return; }
    const prev = last.current; last.current = sig;
    if (prev == null) return;
    const [pa] = String(prev).split('|');
    const act = (() => { try { return E.currentAct(cg); } catch { return null; } })();
    const L = lookOf(act?.continent);
    if (String(cg.act) !== pa) set({ kind: transitionFor(act?.continent), at: Date.now(), label: L.name.toLocaleUpperCase('el'), sub: 'ΠΡΑΞΗ ' + ((cg.act || 0) + 1), look: L });
    else if (cg.card?.id && !String(prev).includes(cg.card.id)) set({ kind: 'flip', at: Date.now(), look: L });
    else if (cg.trial?.done && !String(prev).includes('done:' + cg.trial.id)) set({ kind: 'reveal', at: Date.now(), label: 'ΑΠΟΤΕΛΕΣΜΑ', look: L });
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return tr;
}

// ---------- 20.1.2 · Grand Opening ----------
export function GrandOpening({ state, at, stages }) {
  const now = useNow(100);
  const players = (state?.players || []).filter((p) => p && !p.hidden);
  const cg = state?.mg?.cg;
  const list = OPENING_STAGES.filter(([k]) => (stages || cinema().opening || []).includes(k)).map(([k, l, s]) => [k, l, k === 'cast' ? Math.max(4, players.length * 2.5) : s]);
  const durs = list.map(([, , s]) => dur(s) * 1000);
  let t = now - at, i = 0;
  while (i < list.length && t > durs[i]) { t -= durs[i]; i += 1; }
  if (!at || i >= list.length) return null;
  const [k] = list[i];
  const p = t / durs[i];
  const acts = (() => { try { return E.actsOf(cg).map((a, n) => ({ n: n + 1, ...a, look: lookOf(a.continent) })); } catch { return []; } })();
  const fmt = (() => { try { return E.formatOf(cg).label; } catch { return 'DEAL OF TEMPATIONS'; } })();
  const L = lookOf(cg?.vip ? 'vip' : state?.mg?.cg?.bach ? 'bach' : state?.tower ? 'tower' : 'classic');
  return <div className={`cx-open cx-open-${k}`} style={{ '--p': p, '--a': L.a, '--b': L.b, '--c': L.c }}>
    {k === 'logo' && <div className="cx-logo"><b>DEAL OF</b><b>TEMPATIONS</b></div>}
    {k === 'set' && <div className="cx-set"><div className="cx-stage3d"><i /><i /><i /><i /></div><b>ΤΟ ΣΤΟΥΝΤΙΟ ΑΝΟΙΓΕΙ</b></div>}
    {k === 'experience' && <div className="cx-exp"><small>ΑΠΟΨΕ</small><b>{fmt}</b><span>{L.mood}</span></div>}
    {k === 'cast' && (() => { const per = 1 / Math.max(1, players.length); const j = Math.min(players.length - 1, Math.floor(p / per)); const pl = players[j]; return pl ? <div className="cx-cast" key={pl.id}>{selfieById(pl.id) && <img src={selfieById(pl.id)} alt="" />}<b>{pl.name}</b><small>ΠΑΙΚΤΡΙΑ {j + 1} / {players.length}</small></div> : null; })()}
    {k === 'map' && <div className="cx-map">{acts.map((a) => <div key={a.n} style={{ '--k': a.n, '--a': a.look.a }}><b>{a.n}</b><span>{a.look.name}</span></div>)}{!acts.length && <b>Ο ΧΑΡΤΗΣ ΤΗΣ ΒΡΑΔΙΑΣ</b>}</div>}
    {k === 'acts' && <div className="cx-acts">{acts.map((a) => <p key={a.n}><b>ΠΡΑΞΗ {a.n}</b> {a.title || a.look.name}</p>)}{!acts.length && <p>Οι πράξεις της βραδιάς</p>}</div>}
    {k === 'countdown' && <div className="cx-count"><b>{Math.max(1, Math.ceil((durs[i] - t) / 1000))}</b></div>}
    {k === 'start' && <div className="cx-logo"><b>ΠΑΜΕ!</b></div>}
    <div className="cx-progress">{list.map(([key, l], n) => <i key={key} className={n < i ? 'is-done' : n === i ? 'is-now' : ''} title={l} />)}</div>
  </div>;
}

// ---------- 20.1.4 · Τηλεοπτική παρουσίαση παίκτριας ----------
export function PlayerIntro({ state, pid, at }) {
  const now = useNow(250);
  if (!pid || !at || now - at > dur(9) * 1000) return null;
  const players = (state?.players || []).filter(Boolean);
  const p = players.find((x) => x.id === pid); if (!p) return null;
  const cg = state?.mg?.cg;
  const rank = cg ? E.ranking(cg, players) : [];
  const i = rank.findIndex((r) => r.id === pid);
  const role = state?.tower?.roles?.[state.tower.floor]?.[pid] || (state?.presenter?.pid === pid ? 'Παρουσιάστρια' : '');
  const team = cg?.teams ? Object.entries(cg.teams).find(([, ids]) => (ids || []).includes(pid))?.[0] : '';
  const st = cg ? E.statsOf(cg, pid) : null;
  return <div className="cx-intro">
    <div className="cx-intro-photo">{selfieById(pid) ? <img src={selfieById(pid)} alt="" /> : <b>{p.name?.[0]}</b>}</div>
    <div className="cx-intro-copy"><small>ΣΥΜΜΕΤΟΧΗ #{players.indexOf(p) + 1}</small><h2>{p.name}</h2>
      <p>{[team && 'Ομάδα ' + team, role && 'Ρόλος · ' + role, i >= 0 && ord(i) + ' θέση', i >= 0 && rank[i].score + ' πόντοι'].filter(Boolean).join(' · ')}</p>
      {st && <p className="cx-dim">💰 {st.loot} · 🪙 {st.tokens} · ★ {st.wanted}</p>}</div>
  </div>;
}

// ---------- 20.1.5 · Τηλεοπτική βαθμολογία ----------
const histKey = (code) => 'dot.cinema.scores.' + (code || 'local');
export function useScoreHistory(code, cg, players) {
  return useMemo(() => {
    if (!cg) return [];
    let hist = [];
    try { hist = JSON.parse(localStorage.getItem(histKey(code)) || '[]'); } catch { /* */ }
    const row = { act: cg.act || 0, at: Date.now(), s: Object.fromEntries(players.map((p) => [p.id, E.liveScore(cg, p.id)])) };
    const last = hist.at(-1);
    if (!last || last.act !== row.act || JSON.stringify(last.s) !== JSON.stringify(row.s)) {
      hist = [...hist.filter((h) => h.act !== row.act || h.at > row.at - 1), row].slice(-60);
      try { localStorage.setItem(histKey(code), JSON.stringify(hist)); } catch { /* */ }
    }
    return hist;
  }, [code, cg, players]);
}
export function ScoreShow({ cg, players = [], code = '', final = false }) {
  const hist = useScoreHistory(code || String(cg.startedAt || ''), cg, players);
  const rank = E.ranking(cg, players, { final }).slice(0, 8);
  const prevRow = [...hist].reverse().find((h) => h.act < (cg.act || 0)) || hist[0];
  const prevRank = prevRow ? [...players].sort((a, b) => (prevRow.s[b.id] || 0) - (prevRow.s[a.id] || 0)).map((p) => p.id) : [];
  const ties = new Set(rank.filter((r, i) => rank.some((o, j) => j !== i && o.score === r.score)).map((r) => r.id));
  const cause = (cg.log || [])[0]?.text || '';
  const max = Math.max(1, ...hist.flatMap((h) => Object.values(h.s)));
  const acts = [...new Set(hist.map((h) => h.act))];
  const perAct = acts.map((a) => hist.filter((h) => h.act === a).at(-1));
  const winner = final && rank[0];
  return <div className="cx-score">
    <h1>{final ? 'ΤΕΛΙΚΗ ΚΑΤΑΤΑΞΗ' : 'ΒΑΘΜΟΛΟΓΙΑ'}</h1>
    {cause && !final && <p className="cx-cause">Τελευταία μεταβολή · {cause}</p>}
    <div className="cx-rows">{rank.map((r, i) => {
      const before = prevRank.indexOf(r.id);
      const move = before < 0 ? 0 : before - i;
      const d = prevRow ? r.score - (prevRow.s[r.id] || 0) : 0;
      return <div key={r.id} className={'cx-row' + (i === 0 ? ' is-top' : '')} style={{ '--i': i }}>
        <b className="cx-pos">{i + 1}</b>
        <span className="cx-face">{selfieById(r.id) ? <img src={selfieById(r.id)} alt="" /> : r.name?.[0]}</span>
        <span className="cx-name">{r.name}{ties.has(r.id) && <em>ΙΣΟΠΑΛΙΑ</em>}</span>
        <span className={'cx-move' + (move > 0 ? ' up' : move < 0 ? ' down' : '')}>{move > 0 ? '▲' + move : move < 0 ? '▼' + -move : '•'}</span>
        <span className={'cx-delta' + (d < 0 ? ' neg' : '')}>{d ? (d > 0 ? '+' : '') + d : ''}</span>
        <b className="cx-pts">{r.score}</b>
        <svg className="cx-spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" strokeWidth="2" points={perAct.map((h, n) => `${(n / Math.max(1, perAct.length - 1)) * 100},${30 - ((h.s[r.id] || 0) / max) * 28}`).join(' ')} /></svg>
      </div>;
    })}</div>
    {perAct.length > 1 && <div className="cx-acts-table">{perAct.map((h) => { const top = [...players].sort((a, b) => (h.s[b.id] || 0) - (h.s[a.id] || 0))[0]; return <span key={h.act}>Πράξη {h.act + 1} · {top?.name} {h.s[top?.id] || 0}</span>; })}</div>}
    {winner && <div className="cx-winner"><small>Η ΝΙΚΗΤΡΙΑ ΤΗΣ ΒΡΑΔΙΑΣ</small>{selfieById(winner.id) && <img src={selfieById(winner.id)} alt="" />}<b>{winner.name}</b><span>{winner.score} πόντοι</span></div>}
  </div>;
}

// ---------- 20.4.4 · Χρονόμετρα ----------
export function Timer({ until, total, style, compact = false }) {
  const now = useNow(200);
  if (!until) return null;
  const left = Math.max(0, until - now), secs = Math.ceil(left / 1000);
  const f = total ? Math.min(1, left / (total * 1000)) : 0;
  const s = style || cinema().timers?.default || 'ring';
  const last = secs <= 5 && secs > 0;
  return <div className={`cx-timer cx-timer-${s}${last ? ' is-last' : ''}${compact ? ' is-compact' : ''}`} style={{ '--f': f }}>
    {s === 'ring' && <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" className="bg" /><circle cx="50" cy="50" r="44" className="fg" style={{ strokeDashoffset: 276.5 * (1 - f) }} /></svg>}
    {s === 'bar' && <i className="cx-bar"><i style={{ width: f * 100 + '%' }} /></i>}
    <b>{s === 'digital' ? String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0') : secs + '″'}</b>
  </div>;
}

// ---------- 20.4 · Challenge Arena ----------
export const ARENA_STAGES = [['pick', 'Επιλογή'], ['who', 'Συμμετέχουσες'], ['roles', 'Ρόλοι'], ['prep', 'Προετοιμασία'], ['start', 'Έναρξη'], ['run', 'Εκτέλεση'], ['end', 'Ολοκλήρωση'], ['result', 'Αποτέλεσμα']];
export function arenaStage(tr, now = Date.now(), t) {
  if (!tr) return null;
  if (tr.done) return 'result';
  if (tr.until && now > tr.until) return 'end';
  if (tr.until && tr.secs && now < tr.until - tr.secs * 1000 + 3000) return 'start';
  if (tr.until) return 'run';
  if (now - (tr.at || 0) < 2500) return 'pick';
  if (now - (tr.at || 0) < 5000) return 'who';
  if (t?.roles && now - (tr.at || 0) < 8000) return 'roles';
  return 'prep';
}
export function ChallengeArena({ cg, players = [] }) {
  const now = useNow(250);
  const tr = cg?.trial; if (!tr) return null;
  const t = trialOf(tr.id) || {};
  const stage = arenaStage(tr, now, t);
  const stages = ARENA_STAGES.filter(([k]) => k !== 'roles' || t.roles);
  const idx = stages.findIndex(([k]) => k === stage);
  const who = [tr.pid, ...(tr.with || []), tr.executor].filter(Boolean).map((id) => players.find((p) => p.id === id)?.name).filter(Boolean);
  const secs = tr.secs || t.secs || 0;
  return <div className="cx-arena">
    <div className="cx-stages">{stages.map(([k, l], i) => <span key={k} className={i < idx ? 'is-done' : i === idx ? 'is-now' : ''}>{l}</span>)}</div>
    <div className="cx-arena-main">
      {on('cards3d') ? <Card3D category={t.cat || 'Δοκιμασίες'} kicker={(t.icon || '⛓️') + ' ΔΟΚΙΜΑΣΙΑ'} title={t.title} text={t.text} photo={cinema().usePhotos ? trialArt(tr.id, true) : ''} seconds={secs} roles={who.join(' · ')} points={t.win != null ? '+' + t.win + ' / ' + t.lose : ''} width={520} at={tr.at} />
        : <div className="cx-plain"><b>{t.title}</b><p>{t.text}</p></div>}
      <div className="cx-arena-side">
        {tr.until ? <Timer until={tr.until} total={secs} style={cinema().timers?.[tr.id]} /> : <b className="cx-stage-name">{stages[idx]?.[1]}</b>}
        {who.length > 0 && <p>{who.join(' · ')}</p>}
        {t.needs?.length > 0 && <p className="cx-dim">Υλικό · {t.needs.join(', ')}</p>}
        {tr.done && <b className={'cx-out ' + (tr.outcome === 'win' ? 'win' : tr.outcome === 'lose' ? 'lose' : '')}>{({ win: 'ΕΠΙΤΥΧΙΑ', lose: 'ΑΠΟΤΥΧΙΑ', pass: 'ΠΑΣΟ' })[tr.outcome] || 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}</b>}
      </div>
    </div>
  </div>;
}

// ---------- 20.3 · Deal Experience: ιστορικό προσφορών & τελική σύγκριση ----------
const valueOf = (txt) => { const m = String(txt || '').match(/(\d+[\d.,]*)/); return m ? Number(m[1].replace(/[.,]/g, '')) : null; };
export function OfferHistory({ d, compact = false }) {
  const offers = (d?.history || []).filter((h) => h.t === 'offer');
  if (!offers.length) return null;
  const vals = offers.map((o) => valueOf(o.text));
  const numeric = vals.every((v) => v != null);
  const max = Math.max(1, ...vals.filter((v) => v != null));
  const decision = (d?.history || []).filter((h) => h.t === 'decide' || h.t === 'deal' || h.t === 'nodeal');
  return <div className={'cx-offers' + (compact ? ' is-compact' : '')}>
    <small>ΙΣΤΟΡΙΚΟ ΠΡΟΣΦΟΡΩΝ</small>
    {numeric ? <svg viewBox="0 0 100 40" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={vals.map((v, i) => `${(i / Math.max(1, vals.length - 1)) * 100},${38 - (v / max) * 34}`).join(' ')} />{vals.map((v, i) => <circle key={i} cx={(i / Math.max(1, vals.length - 1)) * 100} cy={38 - (v / max) * 34} r="2.2" />)}</svg> : null}
    <ol>{offers.map((o, i) => <li key={i}><b>{(o.round ?? i) + 1}ος γύρος</b> {o.text}{decision[i] ? ' · ' + (decision[i].value === 'deal' || decision[i].t === 'deal' ? 'ΣΥΜΦΩΝΙΑ' : 'ΟΧΙ') : ''}</li>)}</ol>
  </div>;
}
export function DealVerdict({ d, compact = false }) {
  if (!d || !['revealed', 'won', 'lost', 'deal'].includes(d.status)) return null;
  const offers = (d.history || []).filter((h) => h.t === 'offer').map((o) => o.text);
  const mine = d.boxes?.find((b) => b.no === d.myBox);
  return <div className={'cx-verdict' + (compact ? ' is-compact' : '')}>
    <small>Η ΑΠΟΦΑΣΗ ΣΕ ΣΥΓΚΡΙΣΗ</small>
    <p>{d.decision === 'deal' || d.status === 'deal' ? `Πήρε τη συμφωνία «${d.result?.text || d.offer}»` : `Κράτησε το κουτί ${d.myBox}${mine?.open || d.status !== 'deal' ? ' · ' + (mine?.label || d.result?.text || '') : ''}`}</p>
    {offers.length > 0 && <p className="cx-dim">Προσφορές που απέρριψε: {offers.join(' · ')}</p>}
  </div>;
}

// ---------- Το στρώμα της TV ----------
export default function CinemaLayer({ state, sessionCode = '', disabled = false }) {
  const tr = useAutoTransition(state);
  const c = state?.cinema || {};
  const now = useNow(500);
  if (disabled || cinema().enabled === false) return null;
  const cg = state?.mg?.cg;
  const players = (state?.players || []).filter(Boolean);
  return <>
    {on('opening') && c.opening?.at && <GrandOpening state={state} at={c.opening.at} stages={c.opening.stages} />}
    {on('transitions') && tr && <Transition {...tr} />}
    {on('transitions') && c.transition?.at && <Transition kind={c.transition.kind} at={c.transition.at} label={c.transition.label} sub={c.transition.sub} look={lookOf(c.transition.look)} />}
    {on('players') && c.intro?.at && <PlayerIntro state={state} pid={c.intro.pid} at={c.intro.at} />}
    {on('scoreboard') && cg && c.score?.at && now - c.score.at < dur(c.score.secs || 15) * 1000 && <div className="cx-full"><ScoreShow cg={cg} players={players} code={sessionCode} final={!!c.score.final} /></div>}
  </>;
}
export { Card3D, TIMER_STYLES };
