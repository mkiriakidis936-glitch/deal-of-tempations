import React, { useEffect, useRef, useState } from 'react';
import { phoneArt, DG_PHOTO } from '@/lib/movieArt'; // 22.4.0
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import * as D from '@/lib/digitalGames';
import * as CG from '@/lib/continentGames';
import * as V from '@/lib/v21Cards';
import { kickActive } from '@/lib/kickoff';

// 21.0.0 · Tablet: Ψηφιακή Ρουλέτα Εντολών, Πάνελ Ληστείας, Νυχτερινό Radar (+ ο σκηνοθέτης τους).
// 21.1.0 · Ο σκηνοθέτης τρέχει πάντα στο Tablet (όποια καρτέλα κι αν είναι ανοιχτή): απαντήσεις κινητών, λήξη χρόνου.
export function useDigitalDirector({ cg, up, players, state, mirror, stopped }) {
  const latest = useRef({});
  latest.current = { cg, polls: state?.polls || {}, players, stopped, scale: state?.rehearsal ? 0.25 : 1 };
  useEffect(() => {
    if (mirror) return undefined;
    const i = setInterval(() => {
      const { cg: c, polls: pl, players: ps, stopped: st, scale } = latest.current;
      if (st || !c?.dgame || c.dgame.done) return;
      if (D.stepDgame(c, pl, ps, { now: Date.now(), scale }) !== c) up((x) => D.stepDgame(x, pl, ps, { now: Date.now(), scale }));
    }, 1000);
    return () => clearInterval(i);
  }, [mirror]);
}
export default function DigitalControl({ cg, up, players, log, polls = {}, rehearsal = false }) {
  const [att, setAtt] = useState('');
  const [def, setDef] = useState('');
  const [kind, setKind] = useState('loot');
  const [mins, setMins] = useState(10);
  const [, setT] = useState(0);
  const scale = rehearsal ? 0.25 : 1;
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const now = Date.now();
  const d = cg.dgame;
  const busy = kickActive(cg) || CG.cgameActive(cg) || V.vcardActive(cg) || (cg.wheel && !cg.wheel.done) || (cg.trial && !cg.trial.done) || !!cg.game;
  const opts = players.map((p) => <option key={p.id} value={p.id}>{p.name} · {E.statsOf(cg, p.id).points}π · {E.statsOf(cg, p.id).loot}Λ</option>);

  if (d) {
    const left = (t) => Math.max(0, Math.ceil((t - now) / 1000));
    const n = polls?.dg && Number(polls.dg.at) === Number(d.at) ? Object.keys(polls.dg.votes || {}).length : 0;
    return (
      <Panel title={d.kind === 'roulette' ? '🎡 Ψηφιακή Ρουλέτα Εντολών' : d.kind === 'hpanel' ? '🦹 Πάνελ Ληστείας & Φυσικής Αντίστασης' : '📡 Νυχτερινό Radar'}>
        {phoneArt(DG_PHOTO[d.kind]) && <img src={phoneArt(DG_PHOTO[d.kind])} alt="" className="max-h-40 w-full rounded-xl object-cover" />}
        {d.kind === 'roulette' && (
          <div className="space-y-1 text-sm">
            {now < d.at + D.SPIN_MS ? <div className="font-bold">Ο τροχός γυρίζει… {left(d.at + D.SPIN_MS)}″</div> : <>
              <div>Εκτελέστρια: <b>{nameOf(d.exec)}</b> · Στόχος: <b>{nameOf(d.target)}</b> · Δοκιμασία: <b>{D.ROULETTE_TESTS.find((t) => t.id === d.test)?.label}</b></div>
              {!d.done ? <>
                <div>Η {nameOf(d.target)} αποφασίζει στο κινητό ({left(d.decideUntil)}″) · Tokens: {E.statsOf(cg, d.target).tokens}</div>
                <div className="grid grid-cols-2 gap-2">
                  <Btn disabled={!E.canPayTokens(cg, d.target)} onClick={() => up((c) => D.decideRoulette(c, 'immune', players, { scale }))}>🛡️ TOKEN ΑΣΥΛΙΑΣ</Btn>
                  <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" onClick={() => up((c) => D.decideRoulette(c, 'go', players, { scale }))}>⛓️ ΣΤΗ ΔΟΚΙΜΑΣΙΑ</Btn>
                </div>
              </> : <div className="font-bold">✓ {d.choice === 'immune' ? 'Γλίτωσε με Token Ασυλίας' : 'Η δοκιμασία ξεκίνησε (πάνελ «Παιχνίδια»)'}</div>}
            </>}
          </div>
        )}
        {d.kind === 'hpanel' && (
          <div className="space-y-1 text-sm">
            <div><b>{nameOf(d.att)}</b> επιχειρεί κλοπή {d.amount} {d.loot === 'loot' ? 'Λείας' : 'πόντων'} από την <b>{nameOf(d.def)}</b>.</div>
            {!d.done ? <>
              <div>Η {nameOf(d.def)} αποφασίζει στο κινητό ({left(d.decideUntil)}″): φυσική μονομαχία ή παράδοση.</div>
              <div className="grid grid-cols-2 gap-2">
                <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" onClick={() => up((c) => D.decideHeist(c, 'duel', players, { scale }))}>⚔️ ΜΟΝΟΜΑΧΙΑ (02:00)</Btn>
                <Btn onClick={() => up((c) => D.decideHeist(c, 'give', players, { scale }))}>🤲 ΠΑΡΑΔΙΔΕΙ</Btn>
              </div>
            </> : <div className="font-bold">✓ {d.choice === 'duel' ? 'Η μονομαχία ξεκίνησε (πάνελ «Παιχνίδια»)' : 'Η κλοπή πέρασε'}</div>}
          </div>
        )}
        {d.kind === 'radar' && (
          <div className="space-y-1 text-sm">
            <div>⏱ {Math.floor(left(d.until) / 60)}′ {String(left(d.until) % 60).padStart(2, '0')}″ · κρυφές ψήφοι: {n}/{players.length}</div>
            <details><summary className="cursor-pointer opacity-80">🤫 Κρυφές αποστολές (μόνο εδώ)</summary>
              {players.map((p) => <div key={p.id}>{p.name}: {D.RADAR_MISSIONS[d.missions?.[p.id]] || '—'}</div>)}
            </details>
            {!d.done ? <Btn color="bg-red-600" onClick={() => up((c) => D.closeRadar(c, polls, players))}>■ ΚΛΕΙΣΙΜΟ RADAR & ΑΠΟΤΕΛΕΣΜΑΤΑ</Btn>
              : <div className="font-bold">✓ Ένταλμα: {d.warrant ? nameOf(d.warrant) : '—'} · +2 Λεία: {d.bonus ? nameOf(d.bonus) : '—'}</div>}
          </div>
        )}
        <div className="mt-2 flex gap-2">
          {d.done && <Btn onClick={() => up((c) => D.clearDgame(c))}>✓ ΚΛΕΙΣΙΜΟ</Btn>}
          {!d.done && <Btn onClick={() => { if (window.confirm('Ακύρωση χωρίς αποτέλεσμα;')) up((c) => D.abortDgame(c)); }}>✕ ΑΚΥΡΩΣΗ</Btn>}
        </div>
      </Panel>
    );
  }
  const can = !busy && cg.status === 'active';
  return (
    <Panel title="📱 Ψηφιακά παιχνίδια (Ρουλέτα · Ληστεία · Radar)">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-2 rounded-2xl bg-white/5 p-3 text-sm">
          <b>🎡 Ρουλέτα Εντολών</b>
          <p className="text-xs opacity-75">Ο τροχός διαλέγει Εκτελέστρια, Στόχο και φυσική δοκιμασία 18+. Ο Στόχος γλιτώνει μόνο με Token Ασυλίας.</p>
          <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" disabled={!can || players.length < 2} onClick={() => { up((c) => D.startRoulette(c, players)); log('🎡 Ρουλέτα Εντολών'); }}>🎡 ΓΥΡΝΑ</Btn>
        </div>
        <div className="space-y-2 rounded-2xl bg-white/5 p-3 text-sm">
          <b>🦹 Πάνελ Ληστείας</b>
          <select className="ui-input w-full" value={att} onChange={(e) => setAtt(e.target.value)}><option value="">— κλέφτρα —</option>{opts}</select>
          <select className="ui-input w-full" value={def} onChange={(e) => setDef(e.target.value)}><option value="">— αμυνόμενη —</option>{opts}</select>
          <select className="ui-input w-full" value={kind} onChange={(e) => setKind(e.target.value)}><option value="loot">Κλοπή {D.HEIST_AMOUNT.loot} Λείας</option><option value="points">Κλοπή {D.HEIST_AMOUNT.points} πόντων</option></select>
          <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" disabled={!can || !att || !def || att === def} onClick={() => { up((c) => D.startHeistPanel(c, att, def, kind)); log('🦹 Πάνελ Ληστείας'); }}>🦹 ΚΛΟΠΗ</Btn>
        </div>
        <div className="space-y-2 rounded-2xl bg-white/5 p-3 text-sm">
          <b>📡 Νυχτερινό Radar</b>
          <p className="text-xs opacity-75">Κρυφή αποστολή στο κινητό καθεμιάς· η TV δείχνει μόνο χρόνο και Wanted Level.</p>
          <select className="ui-input w-full" value={mins} onChange={(e) => setMins(Number(e.target.value))}>{[5, 10, 15, 20].map((m) => <option key={m} value={m}>{m} λεπτά</option>)}</select>
          <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" disabled={!can} onClick={() => { up((c) => D.startRadar(c, players, { mins: mins * scale })); log('📡 Νυχτερινό Radar'); }}>📡 ΕΝΑΡΞΗ</Btn>
          {!E.isNight(cg) && <p className="text-xs opacity-60">Συνήθως στη Φάση Κλειδώματος / Πιτζάμες.</p>}
        </div>
      </div>
      {!can && <p className="mt-2 text-xs opacity-60">{cg.status !== 'active' ? 'Ξεκινούν όσο τρέχει πράξη.' : 'Περιμένουν να τελειώσει η σκηνή που παίζει τώρα.'}</p>}
    </Panel>
  );
}
