import React, { useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as T from '@/lib/tournament';
import { teamsOf } from '@/lib/teamGames';

// 34.0.0 · PDF #5 «Tournament Mode — Πρωτάθλημα» στο Tablet: έναρξη (ατομικό ή ομαδικό), αγώνες της φάσης
// με κουμπί νικήτριας, πίνακας, επόμενη φάση και στέψη. Η TV δείχνει μόνη της ζευγάρια, αποτελέσματα, πίνακα και κύπελλο.
export default function TournamentControl({ cg, up, players, log, emblems = {} }) {
  const [kind, setKind] = useState('solo');
  const t = cg.tour;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const nm = (id) => T.tourName(cg, id, nameOf, emblems);
  const go = (fn, text) => { up(fn); if (text) log?.(text); };
  const teamsReady = teamsOf(cg).length >= 2;
  const humans = players.filter((p) => p && !p.bot).length;

  if (!t) {
    return (
      <Panel title="🏆 Πρωτάθλημα (Tournament Mode)">
        <div className="space-y-2 text-sm">
          <div className="opacity-80">Προκριματικά → Ημιτελικοί → Τελικός. Ο αγώνας παίζεται στον χώρο, εδώ γράφεις τη νικήτρια· η TV δείχνει ζευγάρια, αποτελέσματα, πίνακα και κύπελλο.</div>
          <div className="flex flex-wrap gap-2">
            <Btn color={kind === 'solo' ? 'bg-amber-500' : 'bg-secondary'} onClick={() => setKind('solo')}>👤 Ατομικό</Btn>
            <Btn color={kind === 'team' ? 'bg-amber-500' : 'bg-secondary'} disabled={!teamsReady} onClick={() => setKind('team')}>👥 Ομαδικό{teamsReady ? '' : ' (φτιάξε ομάδες)'}</Btn>
          </div>
          <Btn color="bg-emerald-500" disabled={kind === 'team' ? !teamsReady : humans < 2} onClick={() => go((c) => T.tourStart(c, players, { kind }), '🏆 Ξεκίνησε το Πρωτάθλημα')}>▶ Έναρξη Πρωταθλήματος</Btn>
        </div>
      </Panel>
    );
  }

  const matches = T.tourMatches(cg);
  const done = T.tourPhaseDone(cg);
  const table = T.tourTable(cg);
  const nextLabel = t.phase === 'qual' ? (t.entrants.length >= 4 ? 'Ημιτελικοί →' : 'Τελικός →') : t.phase === 'semi' ? 'Τελικός →' : 'Στέψη πρωταθλήτριας 🏆';
  return (
    <Panel title={`🏆 Πρωτάθλημα · ${T.TOUR_PHASES[t.phase]}`}>
      <div className="space-y-3 text-sm">
        {t.phase === 'done' ? (
          <div className="rounded-xl bg-amber-500/15 p-3 text-base font-bold">🏆 Πρωταθλήτρια: {nm(t.champion)}{t.runnerUp ? ` · 🥈 ${nm(t.runnerUp)}` : ''}</div>
        ) : (
          <div className="space-y-2">
            {matches.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 p-2">
                {m.bye ? <span>🟢 {nm(m.a)} · ελεύθερη (+{T.TOUR_BYE_PTS})</span> : (
                  <>
                    <Btn color={m.winner === 'a' ? 'bg-emerald-500' : 'bg-secondary'} onClick={() => go((c) => T.tourResult(c, m.id, 'a'), `🏆 Νίκη: ${nm(m.a)}`)}>{m.winner === 'a' ? '✓ ' : ''}{nm(m.a)}</Btn>
                    <Btn onClick={() => go((c) => T.tourScore(c, m.id, 'a', 1))}>+1</Btn>
                    <span className="tabular-nums font-black">{m.sa || 0} – {m.sb || 0}</span>
                    <Btn onClick={() => go((c) => T.tourScore(c, m.id, 'b', 1))}>+1</Btn>
                    <Btn color={m.winner === 'b' ? 'bg-emerald-500' : 'bg-secondary'} onClick={() => go((c) => T.tourResult(c, m.id, 'b'), `🏆 Νίκη: ${nm(m.b)}`)}>{m.winner === 'b' ? '✓ ' : ''}{nm(m.b)}</Btn>
                    {(m.sa || m.sb) ? <Btn onClick={() => go((c) => T.tourScore(T.tourScore(c, m.id, 'a', -(m.sa || 0)), m.id, 'b', -(m.sb || 0)))}>↺</Btn> : null}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        {t.phase !== 'final' && t.phase !== 'done' && (
          <div className="rounded-xl bg-white/5 p-2">
            <div className="mb-1 font-semibold">Πίνακας πρωταθλήματος</div>
            {table.map((r, i) => <div key={r.id} className="flex justify-between"><span>{i + 1}. {nm(r.id)}{t.phase === 'qual' && i < Math.min(4, t.entrants.length >= 4 ? 4 : 2) ? ' ✓' : ''}</span><span className="tabular-nums">{r.w}Ν {r.l}Η · {r.pts}β</span></div>)}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {t.phase === 'qual' && <Btn disabled={!done} onClick={() => go((c) => T.tourNextQualRound(c), '🏆 Νέος γύρος προκριματικών')}>+ Γύρος προκριματικών</Btn>}
          {t.phase !== 'done' && <Btn color="bg-amber-500" disabled={!done} onClick={() => go((c) => T.tourAdvance(c), `🏆 ${nextLabel}`)}>{nextLabel}</Btn>}
          <Btn onClick={() => go((c) => T.tourReshow(c))}>📺 Ξανά στην TV</Btn>
          <Btn color="bg-red-500" onClick={() => go((c) => T.tourClose(c), '🏆 Κλείσιμο Πρωταθλήματος')}>✕ Κλείσιμο</Btn>
        </div>
      </div>
    </Panel>
  );
}
