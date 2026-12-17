import React from 'react';
import { isMultiDay, dayScreen, nextActIndex, actTime, dayAndTime, untilText, programOf, daySummary } from '@/lib/marathonDays';
import { actsOf } from '@/lib/campaignEngine';

// 22.1.0 · Κινητό στον Μαραθώνιο 48h / 72h: ώρα επόμενης πράξης, «Τέλος Ημέρας», «Καλημέρα» και το πρόγραμμα.
export default function MarathonPhone({ cg, players, me, rank, now = Date.now() }) {
  if (!cg || !isMultiDay(cg) || cg.status === 'finale') return null;
  const ds = dayScreen(cg);
  const ni = nextActIndex(cg);
  const at = cg.status !== 'active' ? actTime(cg, ni) : null;
  const next = actsOf(cg)[ni];
  const myPos = rank.findIndex((p) => p.id === me?.id) + 1;
  const sum = ds ? daySummary(cg, players, ds.kind === 'dayEnd' ? ds.day : ds.day - 1) : null;
  const mine = sum?.gains.find((g) => g.id === me?.id);
  const queen = sum?.queen ? players.find((p) => p.id === sum.queen)?.name : null;
  const program = programOf(cg);
  return (
    <>
      {ds && (
        <section className="rounded-3xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_30%,transparent)] bg-[#16101A] p-4">
          <div className="text-xs font-black uppercase tracking-widest text-[color:var(--pg-e8c26b,#E8C26B)]">{ds.kind === 'dayEnd' ? `🌙 Τέλος Ημέρας ${ds.day}` : `☀️ Καλημέρα · Ημέρα ${ds.day}`}</div>
          {queen && <div className="mt-1 text-lg font-bold">👑 {ds.kind === 'dayEnd' ? 'Η καλύτερη της μέρας' : 'Χθες η καλύτερη'}: {queen}</div>}
          {mine && <div className="mt-1 text-sm text-white/75">Εσύ: {mine.gain >= 0 ? '+' : ''}{mine.gain} πόντοι {ds.kind === 'dayEnd' ? 'σήμερα' : 'χθες'} · θέση #{myPos || '—'}</div>}
        </section>
      )}
      {at && next && (
        <section className="rounded-3xl border border-white/10 bg-[#14141C] p-4">
          <div className="text-xs font-black uppercase tracking-widest text-white/50">⏰ Επόμενη πράξη</div>
          <div className="mt-1 text-lg font-bold">{next.title}</div>
          <div className="text-2xl font-black tabular-nums text-[color:var(--pg-f7e3a8,#F7E3A8)]">{at > now ? dayAndTime(at, now) : 'Ξεκινάμε τώρα'}</div>
          {at > now && <div className="text-sm text-white/60">σε {untilText(at, now)}</div>}
        </section>
      )}
      <details className="rounded-3xl border border-white/10 bg-[#14141C] p-4">
        <summary className="cursor-pointer text-sm font-bold">🗓️ Πρόγραμμα Μαραθωνίου</summary>
        <div className="mt-3 space-y-3">
          {program.map((d) => (
            <div key={d.day}>
              <div className="text-xs font-black uppercase tracking-widest text-[color:var(--pg-e8c26b,#E8C26B)]">Ημέρα {d.day}</div>
              {d.acts.map((a) => (
                <div key={a.index} className={`flex justify-between gap-2 border-b border-white/5 py-1.5 text-sm ${a.state === 'done' ? 'opacity-50' : ''}`}>
                  <span>{a.state === 'done' ? '✓' : a.state === 'now' ? '▶' : a.state === 'next' ? '➜' : '·'} {a.title}</span>
                  <b className="shrink-0 tabular-nums">{a.at ? dayAndTime(a.at, now) : a.when.split('·')[0].trim()}</b>
                </div>
              ))}
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
