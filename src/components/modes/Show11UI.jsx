import { sessionNow } from '@/lib/sessionClock';
import React from 'react';
import { useTick } from '@/lib/modeKit';
import { goldenOf, GOLDEN_POINTS } from '@/data/modes/showExtras11';
import { goldenOpen, goldenOrder, goldenPreview, twistOf } from '@/lib/showExtras11';
import { movieArt } from '@/lib/movieArt';

// 11.0.0 · ⭐ Χρυσή ερώτηση (κινητό & TV) και 🎲 Γεγονός ηπείρου (TV).
const SHOW_AFTER = 8000;
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || '';

export function GoldenPhone({ cg, me, sendAction }) {
  const g = cg?.golden;
  const now = sessionNow();
  useTick(!!g && now - g.at < 60000, 500);
  if (!g || now - (g.doneAt || g.until) > SHOW_AFTER) return null;
  const q = goldenOf(g.id);
  if (!q) return null;
  const open = goldenOpen(cg, now);
  const mine = g.answers?.[me?.id];
  const left = Math.max(0, Math.ceil((g.until - now) / 1000));
  return (
    <section className="g11" style={movieArt('phone_golden_bg') ? { backgroundImage: `linear-gradient(rgba(10,6,4,.72),rgba(10,6,4,.88)), url("${movieArt('phone_golden_bg')}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
      <div className="g11__h"><b>⭐ ΧΡΥΣΗ ΕΡΩΤΗΣΗ</b>{open && <span>{left}″</span>}</div>
      <div className="g11__q">{q.q}</div>
      <div className="g11__o">
        {goldenOrder(g, q).map((i) => (
          <button key={i} type="button" disabled={!open || mine != null} className={`${mine === i ? 'is-mine' : ''}${!open && i === q.a ? ' is-ok' : ''}`}
            onClick={() => sendAction('cg_golden', { value: i, questionAt: g.at })}>{q.o[i]}</button>
        ))}
      </div>
      <div className="g11__f">{g.winner ? (g.winner === me?.id ? `🏆 Την βρήκες πρώτη! +${g.award ?? GOLDEN_POINTS} πόντοι` : 'Την βρήκε πρώτη άλλη παίκτρια.') : open ? (mine != null ? 'Η απάντησή σου στάλθηκε…' : `Η πρώτη σωστή κερδίζει +${goldenPreview(cg, me?.id)} πόντους`) : 'Έκλεισε χωρίς νικήτρια.'}</div>
    </section>
  );
}

export function GoldenTV({ cg, players = [] }) {
  const g = cg?.golden;
  const now = sessionNow();
  useTick(!!g && now - g.at < 60000, 500);
  if (!g || now - (g.doneAt || g.until) > SHOW_AFTER) return null;
  const q = goldenOf(g.id);
  if (!q) return null;
  const open = goldenOpen(cg, now);
  const left = Math.max(0, Math.ceil((g.until - now) / 1000));
  const n = Object.keys(g.answers || {}).length;
  return (
    <div className="g11tv">
      {(() => { const bg = (g.winner && movieArt('gq_win_bg')) || (!open && !g.winner && movieArt('gq_none_bg')) || movieArt(`gq_${g.id}`) || movieArt('bg_golden'); return bg ? <img className="g11tv__bg" src={bg} alt="" /> : null; })()}{/* 11.1.0 */}
      <div className="g11tv__in">
        <div className="g11tv__tag">⭐ ΧΡΥΣΗ ΕΡΩΤΗΣΗ · {g.winner ? `+${g.award ?? GOLDEN_POINTS}` : `+${goldenPreview(cg)}`} ΠΟΝΤΟΙ</div>
        <div className="g11tv__q">{q.q}</div>
        <div className="g11tv__o">{goldenOrder(g, q).map((i, slot) => <div key={i} className={!open && i === q.a ? 'is-ok' : ''}><i>{'ΑΒΓΔ'[slot]}</i>{q.o[i]}</div>)}</div>
        <div className="g11tv__f">{g.winner ? `🏆 ${nameOf(players, g.winner).toLocaleUpperCase('el')} · +${g.award ?? GOLDEN_POINTS} ΠΟΝΤΟΙ` : open ? `⏱ ${left}″ · ${n} ${n === 1 ? 'απάντηση' : 'απαντήσεις'} · απαντήστε από το κινητό!` : 'ΚΑΜΙΑ ΣΩΣΤΗ ΑΠΑΝΤΗΣΗ'}</div>
      </div>
    </div>
  );
}

export function TwistTV({ cg, players = [] }) {
  const tw = cg?.twist;
  const now = sessionNow();
  useTick(!!tw && now - tw.at < 12000, 500);
  if (!tw || now - tw.at > 10000) return null;
  const t = twistOf(tw);
  if (!t) return null;
  return (
    <div className="g11tv is-twist">
      {movieArt('bg_twist') && <img className="g11tv__bg" src={movieArt('bg_twist')} alt="" />}
      <div className="g11tv__in">
        <div className="g11tv__tag">🎲 ΓΕΓΟΝΟΣ ΗΠΕΙΡΟΥ</div>
        {movieArt(`tw_${t.id}`) ? <img className="g11tv__img" src={movieArt(`tw_${t.id}`)} alt="" /> : <div className="g11tv__ic">{t.icon}</div>}{/* 11.1.0 */}
        <div className="g11tv__q">{t.title}</div>
        <div className="g11tv__f">{t.text}{t.who !== 'all' ? ` · ${tw.pids.map((id) => nameOf(players, id).toLocaleUpperCase('el')).join(', ')}` : ''}</div>
      </div>
    </div>
  );
}

// 11.1.0 · 🎲 Γεγονός ηπείρου και στο κινητό (10″)
export function TwistPhone({ cg, players = [] }) {
  const tw = cg?.twist;
  const now = sessionNow();
  useTick(!!tw && now - tw.at < 12000, 500);
  if (!tw || now - tw.at > 10000) return null;
  const t = twistOf(tw);
  if (!t) return null;
  const bg = movieArt(`tw_${t.id}`) || movieArt('phone_twist_bg');
  return (
    <section className="g11 is-twist" style={bg ? { backgroundImage: `linear-gradient(rgba(16,4,8,.55),rgba(16,4,8,.9)), url("${bg}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
      <div className="g11__h"><b>🎲 ΓΕΓΟΝΟΣ ΗΠΕΙΡΟΥ</b><span>{t.icon}</span></div>
      <div className="g11__q">{t.title}</div>
      <div className="g11__f">{t.text}{t.who !== 'all' ? ` · ${tw.pids.map((id) => nameOf(players, id)).join(', ')}` : ''}</div>
    </section>
  );
}

// 11.1.0 · 🎬 Ανακοίνωση πράξης και στο κινητό (10″)
export function IntroPhone({ cg, autoDir = {}, info }) {
  const at = cg?.status === 'active' ? cg.actStartedAt : 0;
  const now = sessionNow();
  useTick(!!at && now - at < 11000, 250);
  if (!at || autoDir.act === false || now - at > 10000 || !info) return null;
  const left = Math.max(0, Math.ceil((10000 - (now - at)) / 1000));
  const bg = movieArt(`intro_phone_${info.continent}`);
  return (
    <div className="ip11" style={bg ? { backgroundImage: `linear-gradient(rgba(10,4,8,.35),rgba(10,4,8,.85)), url("${bg}")` } : undefined}>
      <small>ΠΡΑΞΗ {String(info.no).padStart(2, '0')} / {String(info.total).padStart(2, '0')}</small>
      <b>{String(info.name || '').toLocaleUpperCase('el')}</b>
      <em>ΞΕΚΙΝΑΜΕ ΣΕ</em><strong key={left}>{left}</strong>
    </div>
  );
}
