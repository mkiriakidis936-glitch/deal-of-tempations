import React from 'react';
import { isMultiDay, programOf, setActTime, dayAndTime, untilText, dayScreen, daySummary, actsOfDay } from '@/lib/marathonDays';

// 23.3.0 · Upgrade 2.0 / 6α: πίνακας ζωνών Βίλας (ποια κρατά ποια ζώνη, από πότε, πόσες αλλαγές). Μόνο ανάγνωση.
export function ZonesTable({ cg, players, now = Date.now() }) {
  const zones = Object.entries(cg?.villaZones || {});
  if (!zones.length) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  return (
    <div className="rounded-xl bg-white/5 p-2 text-xs">
      <div className="mb-1 font-black uppercase tracking-widest text-[color:var(--pg-e8c26b,#E8C26B)]">🏰 Ζώνες Βίλας (+3 η καθεμία)</div>
      {zones.map(([z, pid]) => { const s = (cg.villaZoneSince || {})[z]; return <div key={z} className="flex justify-between gap-2"><span>{z}</span><span><b>{nameOf(pid)}</b>{s ? ` · από ${dayAndTime(s.at, now)} (Πράξη ${(s.act || 0) + 1})${s.from ? ` · την πήρε από ${nameOf(s.from)}` : ''}${s.changes > 1 ? ` · ${s.changes} αλλαγές` : ''}` : ''}</span></div>; })}
    </div>
  );
}

// 22.1.0 · Tablet → «Πράξεις & ΣΤΟΠ»: Πρόγραμμα Μαραθωνίου 48h / 72h.
// Ώρα έναρξης για κάθε πράξη που δεν έχει ξεκινήσει: η TV δείχνει αντίστροφη μέτρηση, τα κινητά την ώρα,
// (29.3.0 · χωρίς ειδοποίηση 15′ πριν, χωρίς «Τέλος Ημέρας» / «Καλημέρα».)

const toInput = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return new Date(ts - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromInput = (v) => {
  if (!v) return null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : null;
};

export default function MarathonControl({ cg, up, players, log, now = Date.now() }) {
  if (!cg || !isMultiDay(cg)) return null;
  const program = programOf(cg);
  const ds = dayScreen(cg);
  const set = (i, ts) => { up((c) => setActTime(c, i, ts)); log?.(ts ? `🗓️ Πράξη ${i + 1}: ${dayAndTime(ts, now)}` : `🗓️ Πράξη ${i + 1}: χωρίς ώρα`); };
  const today = program.find((d) => d.acts.some((a) => a.state !== 'done'))?.day || program[program.length - 1]?.day;
  const sum = today ? daySummary(cg, players, today) : null;
  const todayDone = today ? actsOfDay(cg, today).filter((a) => (cg.conquered || {})[a.index]).length : 0;
  return (
    <section className="space-y-3 rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_30%,transparent)] bg-[#16101A] p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-sm font-black uppercase tracking-widest text-[color:var(--pg-e8c26b,#E8C26B)]">🗓️ Πρόγραμμα Μαραθωνίου</div>
        {/* 23.1.0 · Λειτουργία Ρυθμού (Ενότητα 19) */}
        <div className="flex gap-1 text-xs">
          {[['normal', 'Κανονικός Ρυθμός'], ['relaxed', 'Σφιχτός / Ξεκούραστος']].map(([id, label]) => (
            <button key={id} type="button" onClick={() => { up((c) => ({ ...c, pace: id })); log?.(`🎚️ Ρυθμός: ${label}`); }} className={`rounded-full px-3 py-1 font-bold ${(cg.pace || 'normal') === id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{label}</button>
          ))}
        </div>
        {ds && <div className="rounded-full bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)] px-3 py-1 text-xs font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">Στην TV τώρα: {ds.kind === 'dayEnd' ? `🌙 Τέλος Ημέρας ${ds.day}` : `☀️ Καλημέρα · Ημέρα ${ds.day}`}</div>}
      </div>
      <ZonesTable cg={cg} players={players} now={now} /> {/* 23.3.0 · 6α */}
      <p className="text-xs text-white/60">Βάλε ώρα σε κάθε πράξη: η TV δείχνει αντίστροφη μέτρηση, τα κινητά την ώρα. Η πράξη ξεκινά όταν πατήσεις «ΕΝΑΡΞΗ».</p>
      {program.map((d) => (
        <div key={d.day} className="space-y-1.5">
          <div className="text-xs font-black uppercase tracking-widest text-white/50">Ημέρα {d.day}</div>
          {d.acts.map((a) => (
            <div key={a.index} className={`flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm ${a.state === 'now' ? 'bg-emerald-500/15' : a.state === 'next' ? 'bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_10%,transparent)]' : 'bg-white/5'} ${a.state === 'done' ? 'opacity-60' : ''}`}>
              <span className="w-6 text-center">{a.state === 'done' ? '✓' : a.state === 'now' ? '▶' : a.state === 'next' ? '➜' : '·'}</span>
              <span className="min-w-0 flex-1"><b>{String(a.index + 1).padStart(2, '0')} · {a.title}</b> <span className="text-white/50">· {a.continent} · {a.when}</span></span>
              {a.state === 'done' || a.state === 'now' ? (
                <span className="text-xs text-white/50">{a.state === 'done' ? 'έγινε' : 'παίζεται τώρα'}</span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <input type="datetime-local" value={toInput(a.at)} onChange={(e) => set(a.index, fromInput(e.target.value))} aria-label={`Ώρα έναρξης πράξης ${a.index + 1}`}
                    className="ui-input !w-auto" />
                  {a.at && <span className="text-xs text-white/60">{a.at > now ? `σε ${untilText(a.at, now)}` : 'ήρθε η ώρα'}</span>}
                  {a.at && <button type="button" className="ui-btn ui-btn--sm" onClick={() => set(a.index, null)} aria-label="Χωρίς ώρα">✕</button>}
                </span>
              )}
            </div>
          ))}
        </div>
      ))}
      {sum && (
        <div className="rounded-xl bg-white/5 p-3 text-xs text-white/70">
          <b className="text-white">Ημέρα {today} μέχρι τώρα:</b> {todayDone}/{actsOfDay(cg, today).length} πράξεις · 🎮 {sum.games} · 🃏 {sum.cards} · 📱 {sum.digital}
          {sum.queen && <> · 👑 μπροστά στη μέρα: <b className="text-white">{players.find((p) => p.id === sum.queen)?.name}</b> (+{sum.gains[0].gain})</>}
        </div>
      )}
    </section>
  );
}
