import React from 'react';
import { programOf, actTime, countdownText, dayAndTime } from '@/lib/marathonDays';
import { actsOf as engineActs } from '@/lib/campaignEngine';
import { continentOf } from '@/data/modes/campaignContent';
import { ScreenImg } from '@/components/shared/ScreenArt'; // 23.2.0

// 22.1.0 · TV του Μαραθωνίου 48h / 72h:
//  • «Τέλος Ημέρας N» — στο Διάλειμμα μετά την τελευταία πράξη της μέρας
//  • «Καλημέρα · Ημέρα N» — πριν την πρώτη πράξη της νέας μέρας (ανασκόπηση όλης της χθεσινής μέρας)
//  • Αντίστροφη μέτρηση & πρόγραμμα της μέρας σε κάθε Διάλειμμα
const u = (n) => `${(n * 15.5).toFixed(1)}px`;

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
      <ScreenImg slot="s232_t_dayplan" tv className="w-full rounded-2xl object-cover" />
      {d.acts.map((a) => (
        <div key={a.index} className="flex items-center justify-between" style={{ gap: u(0.8), fontSize: u(1.15), opacity: a.state === 'done' ? 0.55 : 1 }}>
          <span>{a.state === 'done' ? '✓' : a.state === 'now' ? '▶' : a.state === 'next' ? '➜' : '·'} {String(a.index + 1).padStart(2, '0')} · {a.title}</span>
          <b className="tabular-nums text-[color:var(--pg-f7e3a8,#F7E3A8)]">{a.at ? dayAndTime(a.at, now) : a.when.split('·')[0].trim()}</b>
        </div>
      ))}
    </div>
  );
}






