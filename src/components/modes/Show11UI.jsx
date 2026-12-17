import React from 'react';
import { useTick } from '@/lib/modeKit';
import { goldenOf, GOLDEN_POINTS } from '@/data/modes/showExtras11';
import { goldenOpen, twistOf } from '@/lib/showExtras11';
import { movieArt } from '@/lib/movieArt';

// 11.0.0 · ⭐ Χρυσή ερώτηση (κινητό & TV) και 🎲 Γεγονός ηπείρου (TV).
const SHOW_AFTER = 8000;
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || '';

export function GoldenPhone({ cg, me, sendAction }) {
  const g = cg?.golden;
  const now = Date.now();
  useTick(!!g && now - g.at < 60000, 500);
  if (!g || now - (g.doneAt || g.until) > SHOW_AFTER) return null;
  const q = goldenOf(g.id);
  if (!q) return null;
  const open = goldenOpen(cg, now);
  const mine = g.answers?.[me?.id];
  const left = Math.max(0, Math.ceil((g.until - now) / 1000));
  return (
    <section className="g11">
      <div className="g11__h"><b>⭐ ΧΡΥΣΗ ΕΡΩΤΗΣΗ</b>{open && <span>{left}″</span>}</div>
      <div className="g11__q">{q.q}</div>
      <div className="g11__o">
        {q.o.map((t, i) => (
          <button key={t} type="button" disabled={!open || mine != null} className={`${mine === i ? 'is-mine' : ''}${!open && i === q.a ? ' is-ok' : ''}`}
            onClick={() => sendAction('cg_golden', { value: i })}>{t}</button>
        ))}
      </div>
      <div className="g11__f">{g.winner ? (g.winner === me?.id ? `🏆 Την βρήκες πρώτη! +${GOLDEN_POINTS} πόντοι` : 'Την βρήκε πρώτη άλλη παίκτρια.') : open ? (mine != null ? 'Η απάντησή σου στάλθηκε…' : `Η πρώτη σωστή κερδίζει +${GOLDEN_POINTS} πόντους`) : 'Έκλεισε χωρίς νικήτρια.'}</div>
    </section>
  );
}

export function GoldenTV({ cg, players = [] }) {
  const g = cg?.golden;
  const now = Date.now();
  useTick(!!g && now - g.at < 60000, 500);
  if (!g || now - (g.doneAt || g.until) > SHOW_AFTER) return null;
  const q = goldenOf(g.id);
  if (!q) return null;
  const open = goldenOpen(cg, now);
  const left = Math.max(0, Math.ceil((g.until - now) / 1000));
  const n = Object.keys(g.answers || {}).length;
  return (
    <div className="g11tv">
      {movieArt('bg_golden') && <img className="g11tv__bg" src={movieArt('bg_golden')} alt="" />}
      <div className="g11tv__in">
        <div className="g11tv__tag">⭐ ΧΡΥΣΗ ΕΡΩΤΗΣΗ · ΔΙΠΛΟΙ ΠΟΝΤΟΙ</div>
        <div className="g11tv__q">{q.q}</div>
        <div className="g11tv__o">{q.o.map((t, i) => <div key={t} className={!open && i === q.a ? 'is-ok' : ''}><i>{'ΑΒΓΔ'[i]}</i>{t}</div>)}</div>
        <div className="g11tv__f">{g.winner ? `🏆 ${nameOf(players, g.winner).toLocaleUpperCase('el')} · +${GOLDEN_POINTS} ΠΟΝΤΟΙ` : open ? `⏱ ${left}″ · ${n} ${n === 1 ? 'απάντηση' : 'απαντήσεις'} · απαντήστε από το κινητό!` : 'ΚΑΜΙΑ ΣΩΣΤΗ ΑΠΑΝΤΗΣΗ'}</div>
      </div>
    </div>
  );
}

export function TwistTV({ cg, players = [] }) {
  const tw = cg?.twist;
  const now = Date.now();
  useTick(!!tw && now - tw.at < 12000, 500);
  if (!tw || now - tw.at > 10000) return null;
  const t = twistOf(tw);
  if (!t) return null;
  return (
    <div className="g11tv is-twist">
      {movieArt('bg_twist') && <img className="g11tv__bg" src={movieArt('bg_twist')} alt="" />}
      <div className="g11tv__in">
        <div className="g11tv__tag">🎲 ΓΕΓΟΝΟΣ ΗΠΕΙΡΟΥ</div>
        <div className="g11tv__ic">{t.icon}</div>
        <div className="g11tv__q">{t.title}</div>
        <div className="g11tv__f">{t.text}{t.who !== 'all' ? ` · ${tw.pids.map((id) => nameOf(players, id).toLocaleUpperCase('el')).join(', ')}` : ''}</div>
      </div>
    </div>
  );
}
