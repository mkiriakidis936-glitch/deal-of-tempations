import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate } from '@/components/modes/StudioKit';
import { programOf, daySummary, actTime, countdownText, dayAndTime, daysOf } from '@/lib/marathonDays';
import { actsOf as engineActs } from '@/lib/campaignEngine';
import { continentOf } from '@/data/modes/campaignContent';

// 22.1.0 · TV του Μαραθωνίου 48h / 72h:
//  • «Τέλος Ημέρας N» — στο Διάλειμμα μετά την τελευταία πράξη της μέρας
//  • «Καλημέρα · Ημέρα N» — πριν την πρώτη πράξη της νέας μέρας (ανασκόπηση όλης της χθεσινής μέρας)
//  • Αντίστροφη μέτρηση & πρόγραμμα της μέρας σε κάθε Διάλειμμα
const u = (n) => `${(n * 15.5).toFixed(1)}px`;
const MEDAL = ['🥇', '🥈', '🥉'];

export function NextActBox({ cg, index, now }) {
  const a = engineActs(cg)[index];
  if (!a) return null;
  const at = actTime(cg, index);
  return (
    <div className="gx-glass" style={{ padding: u(1), display: 'grid', gap: u(0.3) }}>
      <div className="show-kicker" style={{ fontSize: u(0.8) }}>Επόμενη πράξη · {String(index + 1).padStart(2, '0')}</div>
      <div className="show-title" style={{ fontSize: u(2) }}>{a.title}</div>
      <div className="text-white/70" style={{ fontSize: u(1.15) }}>{continentOf(a.continent).name}{a.when ? ` · ${a.when}` : ''}</div>
      {at ? (
        <div className="flex items-baseline" style={{ gap: u(0.9), marginTop: u(0.4) }}>
          <span className="show-led tabular-nums" style={{ fontSize: u(3.2) }}>{at > now ? countdownText(at, now) : '00:00'}</span>
          <span className="text-white/75" style={{ fontSize: u(1.3) }}>{at > now ? `ξεκινάμε ${dayAndTime(at, now)}` : 'ξεκινάμε τώρα'}</span>
        </div>
      ) : <div className="text-white/50" style={{ fontSize: u(1) }}>Η ώρα θα ανακοινωθεί από το Tablet.</div>}
    </div>
  );
}

export function DayProgram({ cg, day, now, title }) {
  const d = programOf(cg).find((x) => x.day === day);
  if (!d) return null;
  return (
    <div className="gx-glass" style={{ padding: u(1), display: 'grid', gap: u(0.45) }}>
      <div className="show-kicker" style={{ fontSize: u(0.8) }}>{title || `Πρόγραμμα · Ημέρα ${day}`}</div>
      {d.acts.map((a) => (
        <div key={a.index} className="flex items-center justify-between" style={{ gap: u(0.8), fontSize: u(1.15), opacity: a.state === 'done' ? 0.55 : 1 }}>
          <span>{a.state === 'done' ? '✓' : a.state === 'now' ? '▶' : a.state === 'next' ? '➜' : '·'} {String(a.index + 1).padStart(2, '0')} · {a.title}</span>
          <b className="tabular-nums text-[#F7E3A8]">{a.at ? dayAndTime(a.at, now) : a.when.split('·')[0].trim()}</b>
        </div>
      ))}
    </div>
  );
}

function Standings({ rank, title = 'Βαθμολογία' }) {
  return (
    <div className="gx-glass" style={{ padding: u(1), display: 'grid', gap: u(0.35) }}>
      <div className="show-kicker" style={{ fontSize: u(0.8) }}>{title}</div>
      {rank.slice(0, 6).map((p, i) => (
        <div key={p.id} className="flex justify-between" style={{ fontSize: u(1.3) }}>
          <span>{MEDAL[i] || `${i + 1}.`} {p.name}</span><b className="tabular-nums">{p.score}</b>
        </div>
      ))}
    </div>
  );
}

function DayFacts({ sum, nameOf }) {
  return (
    <div className="gx-glass" style={{ padding: u(1), display: 'grid', gap: u(0.4) }}>
      {sum.acts.map((a) => <div key={a.index} style={{ fontSize: u(1.15) }}>🗺️ {a.continent} · {a.title}{a.winner ? ` · 👑 ${nameOf(a.winner)}` : ''}</div>)}
      <div className="text-white/75" style={{ fontSize: u(1.1) }}>🎮 {sum.games} παιχνίδια · 🃏 {sum.cards} κάρτες · 📱 {sum.digital} ψηφιακά</div>
      {sum.wanted && <div className="font-semibold text-[#FF6B85]" style={{ fontSize: u(1.15) }}>🎯 Καταζητούμενη: {nameOf(sum.wanted)}</div>}
    </div>
  );
}

// 23.1.0 · Updates: καθαρή γραμμή «Στόχος / Επόμενη κίνηση» (1η · Wanted ≥ 2 · ποια πράξη ανοίγει)
function GoalLine({ cg, rank, nameOf, nextIndex }) {
  const first = rank[0];
  const hot = rank.filter((p) => (p.stats?.wanted || 0) >= 2).map((p) => nameOf(p.id));
  const next = engineActs(cg)[nextIndex];
  return (
    <div className="gx-glass" style={{ padding: u(0.8), fontSize: u(1.15) }}>
      <b className="text-[#F7E3A8]">🎯 Στόχος / Επόμενη κίνηση:</b> {first ? `1η η ${nameOf(first.id)}` : '—'}{hot.length ? ` · Wanted ≥ 2: ${hot.join(', ')}` : ' · καμία στο Wanted ≥ 2'}{next ? ` · ανοίγει η «${next.title}»` : ''}
    </div>
  );
}

function Queen({ sum, nameOf, label }) {
  const top = sum.gains[0];
  if (!sum.queen || !top) return null;
  return (
    <div className="show-sign show-bulbs" style={{ '--bulb': u(0.7), padding: `${u(0.8)} ${u(1.6)}`, justifySelf: 'start' }}>
      <div className="show-kicker" style={{ fontSize: u(0.85) }}>{label}</div>
      <div className="show-title" style={{ fontSize: u(3) }}>👑 {nameOf(sum.queen)}</div>
      <div className="text-white/80" style={{ fontSize: u(1.2) }}>+{top.gain} πόντοι μέσα στη μέρα</div>
    </div>
  );
}

export function DayEndTV({ cg, players, rank, nameOf, now, day, nextIndex }) {
  const sum = daySummary(cg, players, day);
  const days = daysOf(cg).length;
  return (
    <StudioCanvas tone="night">
      <StudioSet />
      <LogoPlate />
      <div className="absolute grid grid-cols-[1.1fr_1fr] text-white" style={{ left: 330, right: 330, top: 150, bottom: 50, gap: u(2) }}>
        <div style={{ display: 'grid', gap: u(1), alignContent: 'start' }}>
          <div className="show-kicker" style={{ fontSize: u(1.1) }}>🌙 Τέλος Ημέρας {day} από {days}</div>
          <Queen sum={sum} nameOf={nameOf} label={`Η καλύτερη της Ημέρας ${day}`} />
          <DayFacts sum={sum} nameOf={nameOf} />
          <GoalLine cg={cg} rank={rank} nameOf={nameOf} nextIndex={nextIndex} />
          <NextActBox cg={cg} index={nextIndex} now={now} />
        </div>
        <div style={{ display: 'grid', gap: u(1), alignContent: 'start' }}>
          <Standings rank={rank} title="Βαθμολογία μετά την Ημέρα" />
          <DayProgram cg={cg} day={day + 1} now={now} title={`Επόμενη μέρα · Ημέρα ${day + 1}`} />
        </div>
      </div>
    </StudioCanvas>
  );
}

export function MorningTV({ cg, players, rank, nameOf, now, day, nextIndex }) {
  const sum = daySummary(cg, players, day - 1);
  return (
    <StudioCanvas>
      <StudioSet />
      <LogoPlate />
      <div className="absolute grid grid-cols-[1.1fr_1fr] text-white" style={{ left: 330, right: 330, top: 150, bottom: 50, gap: u(2) }}>
        <div style={{ display: 'grid', gap: u(1), alignContent: 'start' }}>
          <div className="show-sign show-bulbs" style={{ '--bulb': u(0.7), padding: `${u(0.8)} ${u(1.6)}`, justifySelf: 'start' }}>
            <div className="show-kicker" style={{ fontSize: u(0.9) }}>Μαραθώνιος · Ημέρα {day} από {daysOf(cg).length}</div>
            <div className="show-title" style={{ fontSize: u(3.4) }}>☀️ Καλημέρα</div>
          </div>
          <div className="show-kicker" style={{ fontSize: u(0.95) }}>⏪ Χθες, Ημέρα {day - 1}</div>
          {sum.queen && <div style={{ fontSize: u(1.5) }}>👑 Η καλύτερη της μέρας: <b className="text-[#F7E3A8]">{nameOf(sum.queen)}</b> (+{sum.gains[0].gain})</div>}
          <DayFacts sum={sum} nameOf={nameOf} />
          <GoalLine cg={cg} rank={rank} nameOf={nameOf} nextIndex={nextIndex} />
          <NextActBox cg={cg} index={nextIndex} now={now} />
        </div>
        <div style={{ display: 'grid', gap: u(1), alignContent: 'start' }}>
          <Standings rank={rank} />
          <DayProgram cg={cg} day={day} now={now} title={`Σήμερα · Ημέρα ${day}`} />
        </div>
      </div>
    </StudioCanvas>
  );
}
