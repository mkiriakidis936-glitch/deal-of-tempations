import { sessionNow } from '@/lib/sessionClock';
import React from 'react';
import { activeRisk, closeVote, drawRiskCard, resolveRisk, riskProjection, voteVoters, RISK_SECS } from '@/lib/campaignEngine';
import { v21CardOf } from '@/data/modes/v21Cards';
import './last-risk.css';

const choosing = cg => cg.votes?.open && cg.votes.kind === 'risk';
const recent = (cg, now) => cg.riskReveal && now - cg.riskReveal.at < 7500;
export const showRisk = (cg, now) => !cg.finalLock && !cg.boxTurn && (choosing(cg) || activeRisk(cg) || (!cg.votes?.open && recent(cg, now)));

function Countdown({ card }) {
  const [now, tick] = React.useState(sessionNow);
  React.useEffect(() => {
    tick(sessionNow());
    const timer = setInterval(() => {
      tick(sessionNow());
      if (sessionNow() >= card.until) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [card.until]);
  const secs = Math.min(RISK_SECS, Math.max(0, Math.ceil((card.until - now) / 1000)));
  const info = v21CardOf(card.id);
  return <div className="lr-action">
    <strong className="lr-clock" role="timer" style={{ '--arc': secs * 360 / RISK_SECS + 'deg', '--clock': secs <= 10 ? '#ff8b89' : '#ffda89' }}>{secs}″</strong>
    <div><h3>{info?.name || 'Κάρτα δράσης'}</h3><p>{info?.text}</p>
      {!secs && <b role="status">Ο χρόνος έληξε · Αναμονή αποτελέσματος</b>}</div>
  </div>;
}

function Projection({ cg, players, pid }) {
  return <div className="lr-projection">{[-6,0,6].map(delta => {
    const row = riskProjection(cg, players, pid, delta);
    return row && <div key={delta}><b>{delta === 6 ? '+6' : delta === -6 ? '−6' : 'Τώρα'}</b>
      <strong>{row.place}η</strong><small>{row.score} π.</small></div>;
  })}</div>;
}

export function LastRisk({ cg, players, up, me, sendAction, tv = false }) {
  const open = choosing(cg);
  const active = activeRisk(cg);
  const reveal = !active && !open && recent(cg, sessionNow()) ? cg.riskReveal : null;
  const ids = open ? voteVoters(cg, players) : Object.keys(cg.risk || {}).filter(id => cg.risk[id] === 'risk' && cg.players[id]);
  const pid = active || reveal?.pid;
  const name = id => players.find(p => p.id === id)?.name || '—';
  const responded = id => cg.riskResponses?.includes(id) || cg.votes?.ballots?.[id] != null;
  const count = ids.filter(responded).length;
  const mine = me && ids.includes(me.id);
  if (cg.finalLock || cg.miniFinaleAt || (!open && !pid && !(up && ids.length)) || (me && open && !mine)) return null;
  const result = reveal && riskProjection(cg, players, pid);
  const before = reveal && riskProjection(cg, players, pid, -reveal.delta);
  return <section className={'lr-panel' + (tv ? ' lr-tv' : '')}>
    <div className="lr-kicker">ΜΕΓΑΛΟ ΦΙΝΑΛΕ　/　ΤΕΛΕΥΤΑΙΟ ΡΙΣΚΟ</div>
    {open && <>
      <h2>{me ? 'Κλειδώνεις ή ρισκάρεις;' : 'Η απόφαση της τριάδας'}</h2>
      {me ? <>
        <p>Κράτησε το σκορ σου ή παίξε για ±6 πόντους σε 60″.</p>
        <Projection cg={cg} players={players} pid={me.id} />
        <div className="lr-buttons">{['lock','risk'].map(value => <button key={value} type="button" aria-pressed={cg.risk?.[me.id] === value}
          onClick={() => sendAction('cg_risk', {value, turnAt: cg.votes.at})}>{value === 'lock' ? 'Κλειδώνω' : 'Ρισκάρω ±6'}</button>)}</div>
        {cg.risk?.[me.id] && <p role="status">✓ Καταχωρίστηκε. Μπορείς να αλλάξεις επιλογή μέχρι το κλείσιμο.</p>}
      </> : <>
        <p>Επιλογές από τα κινητά · {count} / {ids.length}</p>
        <div className="lr-lineup">{ids.map(id => <div key={id}><strong>{name(id)}</strong><span>{responded(id) ? '✓ Επέλεξε' : 'Σε αναμονή'}</span></div>)}</div>
        {up && <button type="button" onClick={() => up(c => choosing(c) && c.votes.at === cg.votes.at ? closeVote(c) : c)}>Κλείσιμο επιλογών</button>}
      </>}
    </>}
    {pid && <><h2>{name(pid)}</h2>
      {active ? <>
        <Countdown card={cg.riskCard[active]} />
        <Projection cg={cg} players={players} pid={active} />
        {up && <div className="lr-buttons">{[true,false].map(win => <button key={String(win)} type="button"
          onClick={() => up(c => resolveRisk(c, active, win))}>{win ? 'Πέτυχε +6' : 'Απέτυχε −6'}</button>)}</div>}
      </> : result && <div role="status"><div className="lr-value">{reveal.delta > 0 ? '+6' : '−6'}</div>
        <p>{before.place}η → {result.place}η θέση　·　{result.score} πόντοι</p></div>}
    </>}
    {up && !open && ids.map(id => <div className="lr-row" key={id}><strong>{name(id)}</strong>
      {cg.riskDone?.[id] ? <b>{cg.riskDone[id] === 'win' ? '+6' : '−6'}</b> :
        id === active ? 'Παίζει τώρα' : <button type="button" disabled={!!active || !!cg.votes?.open} onClick={() => up(c => drawRiskCard(c,id))}>Κάρτα δράσης · 60″</button>}
    </div>)}
  </section>;
}
