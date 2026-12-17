import React from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as PX from '@/lib/partyExtras';

// 27.0.0 · Tablet: 🕵️ Μυστικοί Στόχοι · 📱 Μάχη Κινητών · 👹 Ο Τελικός Εχθρός.
// Οι χρόνοι (τέλος Μάχης, ζωή του Εχθρού) προχωρούν μόνοι τους εδώ — όχι όταν το Tablet είναι «καθρέφτης».
export function usePartyExtrasTicker({ cg, up, players, mirror, stopped = false }) {
  const live = !!cg && (PX.battleActive(cg) || PX.bossActive(cg) || !!cg.missions);
  const running = !!cg && (PX.battleActive(cg) || PX.bossActive(cg));
  // 29.1.2 · ΣΤΟΠ: παγώνει Μάχη Κινητών & Τελικό Εχθρό (όπως τα Ειδικά Γεγονότα)
  React.useEffect(() => {
    if (!mirror && running && PX.pxPaused(cg) !== !!stopped) up((c) => PX.pxFreeze(c, stopped));
  }, [stopped, mirror, running]);
  React.useEffect(() => {
    if (mirror || !live || stopped) return undefined;
    const t = setInterval(() => {
      up((c) => {
        if (!c) return c;
        const now = Date.now();
        let out = c;
        const b = out.battle;
        if (b && !b.doneAt && !b.pausedAt && (now >= b.until + 1500 || Object.keys(b.results || {}).length >= players.length)) out = PX.battleFinish(out, players, now);
        if (PX.bossActive(out)) out = PX.bossTick(out, players, now);
        if (out.missions) out = PX.trackMissions(out);
        return out;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mirror, live, stopped, players.length]);
}

export default function PartyExtrasControl({ cg, up, players, log, finale = false }) {
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const go = (fn, text) => { up(fn); if (text) log(text); };
  const busy = PX.battleActive(cg) || PX.bossActive(cg);
  return (
    <Panel title="🆕 Μυστικός Στόχος · Μάχη Κινητών · Τελικός Εχθρός">
      <div className="space-y-3 text-sm">
        {/* 🕵️ Μυστικοί Στόχοι */}
        <div className="space-y-2 rounded-xl bg-white/5 p-2">
          <div className="font-semibold">🕵️ Μυστικός Στόχος</div>
          <div className="opacity-80">Κάθε παίκτρια παίρνει στο κινητό έναν κρυφό στόχο για όλη τη βραδιά. Ελέγχονται αυτόματα· στο φινάλε η TV τις αποκαλύπτει μία-μία (+{PX.MISSION_BONUS} σε όσες τα κατάφεραν).</div>
          {!cg.missions && <Btn color="bg-amber-500" disabled={players.length < 2} onClick={() => go((c) => PX.dealMissions(c, players), '🕵️ Μοιράστηκαν Μυστικοί Στόχοι')}>🕵️ Μοίρασε στόχους</Btn>}
          {cg.missions && (
            <>
              {players.filter((p) => cg.missions[p.id]).map((p) => {
                const m = cg.missions[p.id];
                const ok = PX.missionDone(cg, p.id, players);
                return (
                  <div key={p.id} className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-1">
                    <b className="min-w-[90px]">{p.name}</b>
                    <span className="min-w-0 flex-1 opacity-85">{PX.missionText(m, nameOf)}</span>
                    {/* 34.0.0 · εποπτεία: πόσο κοντά είναι κάθε παίκτρια (μόνο στο Tablet) */}
                    {(() => { const pr = m.done === true ? 100 : m.done === false ? 0 : (PX.missionProgress(cg, p.id, players) ?? 0); return <span className="flex items-center gap-1 tabular-nums"><i className="inline-block h-2 w-16 overflow-hidden rounded-full bg-white/10"><em className="block h-full bg-[color:var(--pg-e8c26b,#E8C26B)]" style={{ width: `${pr}%` }} /></i>{pr}%</span>; })()}
                    <span className={ok ? 'text-emerald-400' : 'opacity-60'}>{ok ? '✅' : '…'}{m.done != null ? ' (χειροκίνητα)' : ''}</span>
                    <Btn onClick={() => up((c) => PX.setMissionDone(c, p.id, m.done === true ? false : m.done === false ? null : true))}>{m.done == null ? 'Αυτόματο' : m.done ? 'Ναι' : 'Όχι'}</Btn>
                  </div>
                );
              })}
              {finale && !cg.missionReveal && <Btn color="bg-amber-500" onClick={() => go((c) => PX.revealMissions(c, players), '🕵️ Αποκάλυψη στην TV')}>🕵️ Αποκάλυψη στην TV</Btn>}
              {cg.missionReveal && <div className="text-emerald-400">✓ Αποκαλύφθηκαν ({Object.values(cg.missionReveal.results).filter(Boolean).length}/{cg.missionReveal.order.length})</div>}
            </>
          )}
        </div>

        {/* 📱 Μάχη Κινητών */}
        <div className="space-y-2 rounded-xl bg-white/5 p-2">
          <div className="font-semibold">📱 Μάχη Κινητών</div>
          <div className="opacity-80">Όλες μαζί στο κινητό, η TV δείχνει ποια προηγείται. 1η +{PX.BATTLE_PRIZE[0]} · 2η +{PX.BATTLE_PRIZE[1]} · 3η +{PX.BATTLE_PRIZE[2]}.</div>
          {!cg.battle && (
            <div className="flex flex-wrap gap-2">
              {Object.values(PX.BATTLES).map((d) => <Btn key={d.id} color="bg-amber-500" disabled={busy || players.length < 2} onClick={() => go((c) => PX.battleStart(c, d.id, players), `📱 ${d.title}`)}>{d.icon} {d.title}</Btn>)}
            </div>
          )}
          {cg.battle && (
            <div className="space-y-1">
              <div>{PX.BATTLES[cg.battle.kind].icon} {PX.BATTLES[cg.battle.kind].title} · απαντήσεις {Object.keys(cg.battle.results || {}).length}/{players.length}</div>
              {!cg.battle.doneAt && <Btn onClick={() => up((c) => PX.battleFinish(c, players))}>■ Τέλος τώρα</Btn>}
              {cg.battle.doneAt && <Btn onClick={() => up((c) => PX.battleClose(c))}>✓ Κλείσιμο</Btn>}
            </div>
          )}
        </div>

        {/* 👹 Ο Τελικός Εχθρός */}
        <div className="space-y-2 rounded-xl bg-white/5 p-2">
          <div className="font-semibold">👹 Ο Τελικός Εχθρός (πριν τη στέψη)</div>
          <div className="opacity-80">Όλες μαζί χτυπούν στο κινητό για {PX.BOSS_SECS}″. Όσο περισσότερες χτυπούν ταυτόχρονα, τόσο πιο δυνατά· αν χτυπούν λιγότερες από τις μισές, ξαναπαίρνει ζωή. Αν πέσει: όλες +{PX.BOSS_WIN.points}.</div>
          {!cg.boss && <Btn color="bg-amber-500" disabled={busy || players.length < 2} onClick={() => go((c) => PX.bossStart(c, players), '👹 Ο Τελικός Εχθρός')}>👹 Εμφάνιση στην TV</Btn>}
          {cg.boss && (
            <div className="space-y-1">
              <div>Ζωή {cg.boss.hp}/{cg.boss.max}{cg.boss.doneAt ? (cg.boss.won ? ' · ✅ Νικήθηκε' : ' · ❌ Άντεξε') : ''}</div>
              {!cg.boss.doneAt && <Btn onClick={() => up((c) => PX.bossFinish(c, players))}>■ Τέλος τώρα</Btn>}
              {cg.boss.doneAt && <Btn onClick={() => up((c) => PX.bossClose(c))}>✓ Κλείσιμο</Btn>}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
