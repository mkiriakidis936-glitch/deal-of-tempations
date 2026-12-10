import React, { useEffect, useState } from 'react';
import * as E from '@/lib/campaignEngine';
import { planOfAct } from '@/lib/nightFlow';
import { startSpeed, finishSpeed, closeSpeed, speedIndex, speedEndAt, SPEED_N, SPEED_STEP_MS, SPEED_LEAD_MS } from '@/lib/speedRound';
import { miniOf } from '@/lib/miniGames';
import { teamTrialOf, teamBoxOf, bankerOfferOf } from '@/data/modes/teamTrials';
import { saveTemplate, templateFromNight } from '@/lib/nightTemplates'; // 32.5.0
import { TvBg, PhoneImg } from '@/components/modes/GxArt'; // 32.6.0

// 32.1.0 · Release 3.0 Beta 1: ⏸ Παύσεις · 🔥 Ένταση · 😮‍💨 Ξεκούραση · ⚡ Speed round · 🏁 Mini φινάλε · 📅 Πρόγραμμα πράξης.

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- Tablet ----------
export function NightFlowTablet({ cg, up, players = [] }) {
  const now = useNow(1000);
  if (!cg) return null;
  const lv = E.intensityOf(cg, now);
  const plan = planOfAct(cg);
  const resting = players.filter((p) => E.isResting(cg, p.id, now));
  const sp = cg.speed;
  const chips = plan ? [
    ...(plan.minis || []).map((id) => `${miniOf(id)?.icon || ''} ${miniOf(id)?.title || id}`),
    ...(plan.teams || []).map((id) => `👥 Κάρτα ${teamTrialOf(id)?.no}`),
    ...(plan.boxes || []).map((id) => `🎁 Κουτί ${teamBoxOf(id)?.no}`),
    ...(plan.offers || []).map((id) => `📞 Banker ${bankerOfferOf(id)?.no}`),
    ...(plan.speed ? ['⚡ Speed round'] : []),
    ...(plan.mono ? ['🏠 Μονόπολη'] : []), ...(plan.snake ? ['🐍 Φιδάκι'] : []),
  ] : [];
  return (
    <div className="ui-card space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <b>🔥 Ένταση: {lv}/3 · {E.INTENSITY_LABEL[lv]}</b>
        {cg.ramp && <span className="text-xs opacity-70">(ανεβαίνει μόνη της με την ώρα· οι Τροχοί δεν πέφτουν κάτω από αυτήν)</span>}
      </div>
      {chips.length > 0 && <div className="text-sm">📅 Πρόγραμμα πράξης {(cg.act || 0) + 1}{plan.minutes ? ` · ⏱ ${plan.minutes}′` : ''}: {chips.join(' · ')}</div>}
      {resting.length > 0 && <div className="text-sm">😮‍💨 Ξεκουράζονται (η κληρωτίδα προτιμά τις άλλες): <b>{resting.map((p) => p.name).join(', ')}</b></div>}
      {/* ⏸ Παύσεις με αυτόματη επιστροφή */}
      {cg.pause ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <b>{cg.pause.icon} {cg.pause.label}</b> · επιστροφή σε {mmss(cg.pause.until - now)}
          <button type="button" className="ui-btn" onClick={() => up((c) => ({ ...c, pause: c.pause ? { ...c.pause, until: c.pause.until + 5 * 60000 } : c.pause }))}>+5′</button>
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => E.setStandby(c, false))}>▶ Επιστροφή τώρα</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {E.PAUSES.map((p) => <button key={p.id} type="button" className="ui-btn" disabled={cg.status === 'finale'} onClick={() => up((c) => E.startPause(c, p.id))}>{p.icon} {p.label} {p.min}′</button>)}
        </div>
      )}
      {/* ⚡ Speed round */}
      {sp ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <b>⚡ Speed round</b> · {sp.done ? '✓ τέλος' : `εντολή ${Math.max(0, Math.min(SPEED_N, speedIndex(sp, now) + 1))}/${SPEED_N}`}
          {!sp.done && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => finishSpeed(c))}>🏁 Βαθμολόγηση</button>}
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => closeSpeed(c))}>Κλείσιμο</button>
        </div>
      ) : (
        <button type="button" className="ui-btn ui-btn--primary" disabled={cg.status !== 'active'} onClick={() => up((c) => startSpeed(c, players.filter((p) => !p.bot || players.every((x) => x.bot)).map((p) => p.id)))}>⚡ Speed round · 60″ · 10 εντολές</button>
      )}
      {/* 32.5.0 · 💾 Η βραδιά ως πρότυπο */}
      <button type="button" className="ui-btn" onClick={async () => { const n = window.prompt('Όνομα προτύπου;', ''); if (n == null) return; try { await saveTemplate(templateFromNight(cg, players, n)); window.alert('✓ Αποθηκεύτηκε στα Πρότυπα βραδιάς'); } catch { window.alert('Δεν αποθηκεύτηκε'); } }}>💾 Αποθήκευση βραδιάς ως πρότυπο</button>
      {/* 🏁 Mini φινάλε */}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!cg.miniFinale} disabled={!!cg.miniFinaleAt} onChange={(e) => up((c) => ({ ...c, miniFinale: e.target.checked }))} />
        🏁 Mini φινάλε: μόνο ο Τελικός 1v1 των 2 πρώτων (χωρίς Ψήφο Παρέας, Ρίσκο, 4 κουτιά)
      </label>
      {cg.status === 'finale' && cg.miniFinale && !cg.miniFinaleAt && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => E.miniFinale(c, players))}>🏁 Κλείσε με Mini φινάλε</button>}
    </div>
  );
}

// ---------- Κινητό ----------
export function NightFlowPhone({ cg, me, sendAction }) {
  const now = useNow(250);
  if (!cg) return null;
  const blocks = [];
  if (cg.pause) blocks.push(<div key="p" className="ui-card text-center"><PhoneImg slot={`gx_pause_${cg.pause.kind}`} /><div className="text-3xl">{cg.pause.icon}</div><b>{cg.pause.label}</b><div className="text-4xl font-black tabular-nums">{mmss(cg.pause.until - now)}</div><small>Το παιχνίδι συνεχίζει μόνο του στην ώρα του.</small></div>);
  const sp = cg.speed;
  if (sp && !sp.done && sp.pids.includes(me?.id)) {
    const i = speedIndex(sp, now);
    const ok = (sp.ok[me.id] || []).includes(i);
    blocks.push(
      <div key="s" className="ui-card space-y-3 text-center">
        <PhoneImg slot="gx_speed" />
        <div className="text-xs font-bold uppercase tracking-widest">⚡ Speed round · {(sp.ok[me.id] || []).length}/{SPEED_N}</div>
        {i < 0 ? <div className="text-6xl font-black">{Math.ceil((sp.at + SPEED_LEAD_MS - now) / 1000)}</div> : i >= SPEED_N ? <div className="text-2xl font-black">🏁 ΤΕΛΟΣ</div> : <>
          <div className="text-2xl font-black">{sp.cmds[i]}</div>
          <button type="button" className="ui-btn ui-btn--primary w-full" style={{ minHeight: 96, fontSize: 26 }} disabled={ok} onPointerDown={() => sendAction('cg_speed', { i })}>{ok ? '✅ ΕΓΙΝΕ' : '✓ ΤΟ ΕΚΑΝΑ'}</button>
        </>}
      </div>,
    );
  }
  return blocks.length ? <>{blocks}</> : null;
}

// ---------- TV ----------
export function NightFlowTV({ cg, players = [] }) {
  const now = useNow(200);
  if (!cg) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  if (cg.pause && cg.status === 'standby') {
    return (
      <div className="vg-team"><div className="vg-team__card">
        <TvBg slot={`gx_pause_${cg.pause.kind}`} />
        <div className="vg-team__burst">{cg.pause.icon}</div>
        <div className="vg-team__title">{cg.pause.label.toUpperCase()}</div>
        <div className="vg-team__timer">{mmss(cg.pause.until - now)}</div>
        <div className="vg-team__text">Το παιχνίδι συνεχίζει αυτόματα στην ώρα του.</div>
      </div></div>
    );
  }
  const sp = cg.speed;
  if (sp && (!sp.done || now - (sp.doneAt || 0) < 8000)) {
    const i = speedIndex(sp, now);
    const left = i >= 0 && i < SPEED_N ? sp.at + SPEED_LEAD_MS + (i + 1) * SPEED_STEP_MS - now : 0;
    return (
      <div className="vg-team"><div className="vg-team__card">
        <TvBg slot="gx_speed" />
        <div className="vg-team__tag">⚡ SPEED ROUND · {Math.max(0, Math.min(SPEED_N, i + 1))}/{SPEED_N} · ⏱ {mmss(speedEndAt(sp) - now)}</div>
        {i < 0 ? <div className="vg-team__timer">{Math.ceil((sp.at + SPEED_LEAD_MS - now) / 1000)}</div>
          : i >= SPEED_N || sp.done ? <div className="vg-team__title">🏁 ΤΕΛΟΣ!</div>
          : <><div className="vg-team__title" key={i} style={{ fontSize: '9vh' }}>{sp.cmds[i]}</div><div className="vg-speed__bar"><i style={{ width: `${(left / SPEED_STEP_MS) * 100}%` }} /></div></>}
        <div className="vg-team__list">{sp.pids.map((p) => <span key={p} className={`vg-team__chip ${(sp.ok[p] || []).includes(i) ? 'is-ok' : ''}`}>{nameOf(p)} {(sp.ok[p] || []).length}</span>)}</div>
      </div></div>
    );
  }
  return null;
}
