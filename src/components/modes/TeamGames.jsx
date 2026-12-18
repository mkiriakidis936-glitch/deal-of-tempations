import { selfieById } from '@/lib/selfies';
import React, { useEffect, useState } from 'react';
import * as T from '@/lib/teamGames';
import * as E from '@/lib/campaignEngine';
import { TEAM_TRIALS, TEAM_BOXES, BANKER_OFFERS, teamTrialOf, teamBoxOf, bankerOfferOf, BOX_OPEN_TV, DEAL_TV, NODEAL_TV, PRIZE_TV, TEAM_DONE_POINTS } from '@/data/modes/teamTrials';
import { phoneArt, tvArtOf, deckPhoto } from '@/lib/movieArt';

// 31.3.0 · 👥 Ομαδικές Δοκιμασίες & 🎁 Μυστικό Κουτί (Deal or No Deal με Θυσία Ομάδας).

function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const nameFn = (players) => (id) => players.find((p) => p.id === id)?.name || '—';
const sideTxt = (s) => (s === 'L' ? 'αριστερό' : 'δεξί');
const sideTxt2 = (s) => (s === 'L' ? 'αριστερή' : 'δεξιά');
const playText = (t, tt, pid) => t.play.replace('{side}', sideTxt(tt?.side?.[pid])).replace('{side2}', sideTxt2(tt?.side?.[pid])).replace('{mission}', tt?.mission || '');
const WHEEL_NAME = { 1: '1ος Τροχός (Αρχή)', 2: '2ος Τροχός (Συνέχεια)', 3: '3ος Τροχός (Πράξεις)' };

// ---------- Tablet ----------
export function TeamTablet({ cg, up, players = [] }) {
  const now = useNow(500);
  const nameOf = nameFn(players);
  const real = players.filter((p) => !p.bot);
  const teams = T.teamsOf(cg);
  const [pick, setPick] = useState([]);
  const tt = cg?.tt;
  const t = tt && teamTrialOf(tt.id);
  const x = cg?.tbox;
  const b = x && teamBoxOf(x.box);
  const k = cg?.tbank;
  const o = k && bankerOfferOf(k.offer);
  const tally = cg?.votes?.q?.startsWith('👥') ? E.tallyVotes(cg) : [];
  const togglePick = (id) => setPick((p) => (p.includes(id) ? p.filter((y) => y !== id) : [...p, id]));
  const allIn = (tr) => (tr.byTeam ? teams.flatMap((y) => y.pids) : pick.length ? pick : real.map((p) => p.id));
  return (
    <div className="ui-card space-y-4">
      <h3 className="text-lg font-bold">👥 Ομαδικές Δοκιμασίες & 🎁 Μυστικό Κουτί</h3>

      {/* Ομάδες */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <b>Ομάδες</b>
          <button type="button" className="ui-btn" onClick={() => up((c) => T.autoTeams(c, real.map((p) => p.id)))}>👥 Αυτόματα ζευγάρια</button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {real.map((p) => (
            <label key={p.id} className="flex items-center justify-between gap-2 text-sm">
              <span>{p.name}{E.statsOf(cg, p.id).flags?.teamShield ? ' 🛡️' : ''}</span>
              <select className="ui-input" value={T.teamOfPid(cg, p.id)?.id || ''} onChange={(e) => up((c) => T.movePid(c, p.id, e.target.value))} aria-label={`Ομάδα ${p.name}`}>
                <option value="">—</option>
                {T.TEAM_IDS.map((id) => <option key={id} value={id}>{T.teamName(id)}</option>)}
              </select>
            </label>
          ))}
        </div>
        {teams.length > 0 && <div className="text-sm">{teams.map((y) => `${T.teamName(y.id)}: ${y.pids.map(nameOf).join(' + ')}${y.freedom ? ` · 🔓${y.freedom}` : ''}${y.locked ? ' · 🔒' : ''}${y.prizeReady ? ' · 🎁 έτοιμο' : ''}${y.prized ? ' · ✅ ελεύθερη' : ''}`).join('  |  ')}</div>}
      </div>

      {/* Κάρτες 1–8 */}
      {!tt ? (
        <div className="space-y-2">
          <b>Κάρτες ομαδικών δοκιμασιών</b>
          <div className="text-xs opacity-80">Συμμετέχουν: {pick.length ? pick.map(nameOf).join(', ') : 'όλες'} (πάτα ονόματα για επιλογή)</div>
          <div className="flex flex-wrap gap-1">{real.map((p) => <button key={p.id} type="button" className={`ui-btn ${pick.includes(p.id) ? 'ui-btn--primary' : ''}`} onClick={() => togglePick(p.id)}>{p.name}</button>)}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {TEAM_TRIALS.map((tr) => (
              <button key={tr.id} type="button" className="ui-btn ui-btn--primary text-left" disabled={tr.byTeam && !teams.length} onClick={() => up((c) => T.startTeamTrial(c, tr.id, allIn(tr)))}>
                {tr.icon} Κάρτα {tr.no} · {tr.title} · {tr.secs}″{tr.byTeam ? ' · ανά ομάδα' : ''}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div><b>{t.icon} Κάρτα {t.no} · {t.title}</b> · {tt.done ? '✓ τέλος' : `⏱ ${T.ttLeft(cg, now)}″`}</div>
          <div className="text-xs opacity-80">{t.score}</div>
          {tt.mission && <div className="text-sm">Αποστολή: <b>{tt.mission}</b></div>}
          {Object.entries(tt.captains || {}).map(([tid, cp]) => (
            <div key={tid} className="mvg-glass mvg-3d flex flex-wrap items-center gap-3 p-2">
              <span className="dx-badge3d">{selfieById(cp) ? <img src={selfieById(cp)} alt="" /> : <span className="dx-ph">👑</span>} 👑 {T.teamName(tid)}: {nameOf(cp)}</span>
              {!tt.done && <button type="button" className="dx-key dx-key--gold ml-auto" style={{ minHeight: 48 }} onClick={() => up((c) => T.drawCaptain(c, tid))}>🎲 ΚΛΗΡΩΣΗ</button>}
            </div>
          ))}
          {tt.pids.map((p) => (
            <div key={p} className="flex flex-wrap items-center gap-1 text-sm">
              <span className="min-w-[7rem] font-bold">{nameOf(p)}</span>
              <span>{tt.res[p] === 'done' ? '✅' : tt.res[p] === 'fail' ? '❌' : tt.res[p] === 'skip' ? '⏭' : '…'}{t.stages ? ` ${tt.stages?.[p] || 0}/${t.stages.length}` : ''}</span>
              {!tt.done && <>
                <button type="button" className="ui-btn" onClick={() => up((c) => T.setTTRes(c, p, 'done'))}>{t.doneLabel || 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}</button>
                <button type="button" className="ui-btn" onClick={() => up((c) => T.setTTRes(c, p, 'fail'))}>ΑΠΕΤΥΧΕ</button>
                <button type="button" className="ui-btn" onClick={() => up((c) => T.setTTRes(c, p, 'skip'))}>{t.skipLabel || 'ΠΑΡΑΛΕΙΨΗ'}</button>
                <span>bonus</span>
                <button type="button" className="ui-btn" onClick={() => up((c) => T.setTTBonus(c, p, (c.tt.bonus[p] || 0) - 1))}>−</button>
                <b>{tt.bonus[p] || 0}/{t.bonus}</b>
                <button type="button" className="ui-btn" onClick={() => up((c) => T.setTTBonus(c, p, (c.tt.bonus[p] || 0) + 1))}>+</button>
              </>}
              {tt.done && (tt.wheelDue || []).includes(p) && t.wheels.map((w) => <button key={w} type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => T.teamWheel(c, p, w))}>🎡 {WHEEL_NAME[w]}</button>)}
            </div>
          ))}
          {t.vote && !tt.done && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button type="button" className="ui-btn" onClick={() => up((c) => E.openVote(c, { kind: 'player', q: `👥 Κάρτα ${t.no}: ψήφος bonus` }))}>🗳️ Ψηφοφορία bonus</button>
              {tally.length > 0 && <span>Προηγείται: <b>{nameOf(tally[0][0])}</b> ({tally[0][1]})</span>}
              {tally.length > 0 && tt.pids.includes(tally[0][0]) && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => T.setTTBonus(E.closeVote(c), tally[0][0], (c.tt.bonus[tally[0][0]] || 0) + 1))}>+1 bonus ψήφου</button>}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {!tt.done && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => T.finishTeamTrial(c))}>🏁 Βαθμολόγηση (+{TEAM_DONE_POINTS} + bonus)</button>}
            <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => T.closeTeamTrial(c))}>Κλείσιμο κάρτας</button>
          </div>
        </div>
      )}

      {/* Μυστικό Κουτί */}
      {teams.length > 0 && (
        <div className="space-y-2">
          <b>🎁 Μυστικό Κουτί · Θυσία Ομάδας</b>
          {!x ? (
            <div className="space-y-1">
              {teams.map((y) => (
                <div key={y.id} className="flex flex-wrap items-center gap-1 text-sm">
                  <span className="min-w-[6rem] font-bold">{T.teamName(y.id)}</span>
                  {TEAM_BOXES.map((bx) => <button key={bx.id} type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => T.openTeamBox(c, y.id, bx.id))}>Κουτί {bx.no}</button>)}
                  {!k && BANKER_OFFERS.map((of) => <button key={of.id} type="button" className="ui-btn" onClick={() => up((c) => T.bankerOffer(c, y.id, of.id))}>📞 {of.no}</button>)}
                  {!y.prized && y.pids.map((p) => <button key={p} type="button" className="ui-btn" onClick={() => up((c) => T.teamPrize(c, y.id, p))}>🎁 Ελευθερία {nameOf(p)}</button>)}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <div><b>{T.teamName(x.team)} · {x.from === 'deal' ? '🟢 DEAL — θυσία' : `Κουτί ${b.no} · ${b.title}`}</b> · {x.stage === 'pick' ? 'επιλογή θυσίας' : x.stage === 'run' ? `⏱ ${T.boxLeft(cg, now)}″` : x.result === 'done' ? '✅' : '❌'}</div>
              {x.from === 'deal' && x.stage === 'pick' && <div className="flex flex-wrap gap-1">Δοκιμασία θυσίας: {TEAM_BOXES.map((bx) => <button key={bx.id} type="button" className={`ui-btn ${x.box === bx.id ? 'ui-btn--primary' : ''}`} onClick={() => up((c) => T.setDealTest(c, bx.id))}>{bx.no} · {bx.secs}″</button>)}</div>}
              <div className="text-xs opacity-80">{b.test}</div>
              {x.stage === 'pick' && <div className="flex flex-wrap gap-1">Θυσία: {T.teamsOf(cg).find((y) => y.id === x.team)?.pids.map((p) => <button key={p} type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => T.pickSacrifice(c, p))}>{nameOf(p)}</button>)}</div>}
              {x.stage !== 'pick' && <div>Θυσία: <b>{nameOf(x.sac)}</b> · Συμπαίκτρια: <b>{nameOf(x.mate)}</b></div>}
              {b.poses && x.stage === 'run' && <div className="flex gap-1">{b.poses.map((ps) => <button key={ps} type="button" className={`ui-btn ${x.pose === ps ? 'ui-btn--primary' : ''}`} onClick={() => up((c) => T.setBoxPose(c, ps))}>{ps}</button>)}</div>}
              {x.stage === 'run' && <div className="flex gap-2">
                <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => T.resolveBox(c, 'done'))}>{b.doneLabel || 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}</button>
                <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => T.resolveBox(c, 'fail'))}>{b.skipLabel || 'ΠΑΡΑΛΕΙΨΗ'}</button>
              </div>}
              {b.trap && x.from !== 'deal' && (x.stage === 'pick' || x.result === 'fail') && !x.trapPaid && <div className="flex flex-wrap gap-1">
                <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => T.trapLoss(c))}>🪤 Η ομάδα χάνει −{E.refusePenaltyOf(cg)} πόντους</button>
                {T.teamsOf(cg).find((y) => y.id === x.team)?.pids.map((p) => <button key={p} type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => T.teamWheel({ ...c, tbox: { ...c.tbox, trapPaid: true } }, p, 2))}>🎡 Κλήρωση ποινής · {nameOf(p)}</button>)}
              </div>}
              <button type="button" className="ui-btn" onClick={() => up((c) => T.closeTeamBox(c))}>Κλείσιμο κουτιού</button>
            </div>
          )}
          {k && (
            <div className="space-y-1 text-sm">
              <div><b>📞 Banker {o.no} · {o.title}</b> → {T.teamName(k.team)} · {k.decision ? (k.decision === 'deal' ? '🟢 DEAL' : '🔴 NO DEAL') : `⏱ ${T.bankLeft(cg, now)}″`}</div>
              {!k.decision && <div className="flex gap-2">
                <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => T.bankDecide(c, 'deal'))}>DEAL</button>
                <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => T.bankDecide(c, 'nodeal'))}>NO DEAL</button>
              </div>}
              <button type="button" className="ui-btn" onClick={() => up((c) => T.closeBank(c))}>Κλείσιμο προσφοράς</button>
            </div>
          )}
          {cg?.tprize && <button type="button" className="ui-btn" onClick={() => up((c) => T.closePrize(c))}>Κλείσιμο «Ελευθερία + Δώρο» στην TV</button>}
        </div>
      )}
    </div>
  );
}

// ---------- Κινητό ----------
export function TeamPhone({ cg, me, sendAction, players = [] }) {
  const now = useNow(500);
  const pid = me?.id;
  const tt = cg?.tt;
  const t = tt && teamTrialOf(tt.id);
  const x = cg?.tbox;
  const b = x && teamBoxOf(x.box);
  const k = cg?.tbank;
  const myTeam = T.teamOfPid(cg, pid);
  const blocks = [];
  if (t && !tt.done && tt.pids.includes(pid)) {
    const r = tt.res[pid];
    const art = phoneArt(`tt_${t.id}`) || deckPhoto('TEAM', t.id); // 11.7.0 · και οι «δικές μου»
    blocks.push(
      <div key="tt" className="ui-card space-y-3 text-center">
        <div className="text-xs font-bold uppercase tracking-widest">👥 Ομαδική δοκιμασία · Κάρτα {t.no}</div>
        {art && <img src={art} alt="" className="w-full rounded-xl" />}
        <div className="text-xl font-black">{t.icon} {t.title}</div>
        <div className="text-4xl font-black">⏱ {T.ttLeft(cg, now)}″</div>
        {myTeam && tt.captains?.[myTeam.id] && <div className="gx-pop flex justify-center"><span className="dx-badge3d text-base">{selfieById(tt.captains[myTeam.id]) ? <img src={selfieById(tt.captains[myTeam.id])} alt="" /> : <span className="dx-ph">👑</span>}{tt.captains[myTeam.id] === pid ? '👑 ΕΙΣΑΙ Η ΑΡΧΗΓΟΣ' : `👑 Αρχηγός: ${nameFn(players)(tt.captains[myTeam.id])}`}</span></div>}
        <div className="text-sm">{playText(t, tt, pid)}</div>
        {t.stages && <ol className="space-y-1 text-left text-sm">{t.stages.map((s, i) => <li key={s}>{(tt.stages?.[pid] || 0) > i ? '✅' : '⬜'} {i + 1}. {s}</li>)}</ol>}
        {r ? <div className="text-2xl font-black">{r === 'done' ? `✅ ${t.doneLabel || 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}` : `⏭ ${t.skipLabel || 'ΠΑΡΑΛΕΙΨΗ'}`}</div> : (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="ui-btn ui-btn--primary" style={{ minHeight: 64 }} onClick={() => sendAction('cg_tt', { value: 'done' })}>{t.stages ? `ΣΤΑΔΙΟ ${(tt.stages?.[pid] || 0) + 1} ✓` : (t.doneLabel || 'ΟΛΟΚΛΗΡΩΘΗΚΕ')}</button>
            <button type="button" className="ui-btn ui-btn--danger" style={{ minHeight: 64 }} onClick={() => sendAction('cg_tt', { value: 'skip' })}>{t.skipLabel || 'ΠΑΡΑΛΕΙΨΗ'}</button>
          </div>
        )}
      </div>,
    );
  }
  if (x && b && myTeam?.id === x.team && x.stage !== 'done') {
    const art = phoneArt(`tt_${x.box}`);
    blocks.push(
      <div key="box" className="ui-card space-y-3 text-center">
        <div className="text-xs font-bold uppercase tracking-widest">🎁 {x.from === 'deal' ? 'DEAL · Θυσία ομάδας' : `Κουτί ${b.no} · ${b.title}`}</div>
        {art && <img src={art} alt="" className="w-full rounded-xl" />}
        <div className="text-sm">{b.test}</div>
        {x.stage === 'pick' && <button type="button" className="ui-btn ui-btn--primary w-full" style={{ minHeight: 64 }} onClick={() => sendAction('cg_tbox', { value: 'me' })}>🙋 ΘΥΣΙΑΖΟΜΑΙ ΕΓΩ</button>}
        {x.stage === 'run' && x.sac === pid && <>
          <div className="text-4xl font-black">⏱ {T.boxLeft(cg, now)}″</div>
          <div className="text-sm">{b.play}</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="ui-btn ui-btn--primary" style={{ minHeight: 64 }} onClick={() => sendAction('cg_tbox', { value: 'done' })}>{b.doneLabel || 'ΟΛΟΚΛΗΡΩΘΗΚΕ'}</button>
            <button type="button" className="ui-btn ui-btn--danger" style={{ minHeight: 64 }} onClick={() => sendAction('cg_tbox', { value: 'skip' })}>{b.skipLabel || 'ΠΑΡΑΛΕΙΨΗ'}</button>
          </div>
        </>}
        {x.stage === 'run' && x.sac !== pid && <div className="text-lg font-black">Η θυσία είναι στη συμπαίκτριά σου · ⏱ {T.boxLeft(cg, now)}″</div>}
      </div>,
    );
  }
  if (k && myTeam?.id === k.team) {
    const o = bankerOfferOf(k.offer);
    blocks.push(
      <div key="bank" className="ui-card space-y-3 text-center">
        <div className="text-xs font-bold uppercase tracking-widest">📞 Προσφορά Banker {o.no}</div>
        <div className="text-sm">{o.tv}</div>
        {k.decision ? <div className={`vg-seal ${k.decision === 'deal' ? 'is-deal' : 'is-nodeal'}`}>{k.decision === 'deal' ? 'DEAL' : 'NO DEAL'}</div> : <>
          <div className="text-4xl font-black">⏱ {T.bankLeft(cg, now)}″</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="vg-dealbtn is-deal" onClick={() => sendAction('cg_tdeal', { value: 'deal' })}>DEAL</button>
            <button type="button" className="vg-dealbtn is-nodeal" onClick={() => sendAction('cg_tdeal', { value: 'nodeal' })}>NO DEAL</button>
          </div>
        </>}
      </div>,
    );
  }
  if (cg?.tprize && myTeam?.id === cg.tprize.team) blocks.push(<div key="prize" className="ui-card text-center text-xl font-black">🎁 ΕΛΕΥΘΕΡΙΑ ΚΟΠΕΛΑΣ + ΔΩΡΟ!</div>);
  if (!blocks.length && tt && !tt.done && !tt.pids.includes(pid) && t) blocks.push(<div key="wait" className="ui-card text-center text-sm">👥 Κάρτα {t.no} · {t.title}{t.questions ? ' — κάνε τις γρήγορες ερωτήσεις σου!' : t.executors ? ' — είσαι στις εκτελέστριες!' : ' — αναμονή'}</div>);
  return blocks.length ? <>{blocks}</> : null;
}

// ---------- TV ----------
export function TeamTV({ cg, players = [] }) {
  const now = useNow(250);
  const nameOf = nameFn(players);
  const tt = cg?.tt;
  const t = tt && teamTrialOf(tt.id);
  const x = cg?.tbox;
  const b = x && teamBoxOf(x.box);
  const k = cg?.tbank;
  const o = k && bankerOfferOf(k.offer);
  const P = cg?.tprize;
  let view = null;
  if (P && now - P.at < 20000) {
    const art = tvArtOf('tt_prize');
    view = (
      <div className="vg-team__card is-prize">
        {art && <img className="vg-team__bg" src={art} alt="" />}
        <div className="vg-team__burst">⛓️‍💥 🪢 🎁</div>
        <div className="vg-team__title">ΕΛΕΥΘΕΡΙΑ ΚΟΠΕΛΑΣ + ΔΩΡΟ!</div>
        <div className="vg-team__name">{nameOf(P.pid)}</div>
        <div className="vg-team__text">{PRIZE_TV}</div>
      </div>
    );
  } else if (k && (!k.decision || now - k.decidedAt < 8000)) {
    const art = (!k.decision && deckPhoto('BANKER_OFFERS', k.offer)) || tvArtOf(k.decision ? (k.decision === 'deal' ? 'tt_deal' : 'tt_nodeal') : 'tt_banker'); // 11.7.0 · φωτογραφία της προσφοράς
    view = (
      <div className="vg-team__card">
        {art && <img className="vg-team__bg" src={art} alt="" />}
        <div className="vg-team__tag">📞 BANKER · {T.teamName(k.team)}</div>
        {k.decision ? <>
          <div className={`vg-seal ${k.decision === 'deal' ? 'is-deal' : 'is-nodeal'}`}>{k.decision === 'deal' ? 'DEAL' : 'NO DEAL'}</div>
          <div className="vg-team__text">{k.decision === 'deal' ? DEAL_TV : NODEAL_TV}</div>
        </> : <>
          <div className="vg-team__title">ΠΡΟΣΦΟΡΑ BANKER {o.no}</div>
          <div className="vg-team__text">{o.tv}</div>
          <div className="vg-team__timer">{T.bankLeft(cg, now)}</div>
        </>}
      </div>
    );
  } else if (x && b && (x.stage !== 'done' || now - (x.resolvedAt || 0) < 8000)) {
    const art = tvArtOf(`tt_${x.box}`);
    const opening = now - x.at < 2600 && x.from !== 'deal';
    view = (
      <div className="vg-team__card">
        {art && !opening && <img className="vg-team__bg" src={art} alt="" />}
        <div className="vg-team__tag">🎁 {T.teamName(x.team)}{x.from === 'deal' ? ' · DEAL' : ''}</div>
        {opening ? <div className="vg-box3d"><div className="vg-box3d__lid" /><div className="vg-box3d__body">{b.no}</div></div> : <>
          <div className="vg-team__title">{x.from === 'deal' ? 'ΘΥΣΙΑ ΟΜΑΔΑΣ' : `ΚΟΥΤΙ ${b.no} · ${b.title}`}</div>
          <div className="vg-team__text">{x.stage === 'pick' && x.from !== 'deal' ? BOX_OPEN_TV[b.id] : b.tv}</div>
          {x.sac && <div className="vg-team__name">🔥 {nameOf(x.sac)}{x.pose ? ` · ${x.pose}` : ''} → 🛡️ {nameOf(x.mate)}</div>}
          {x.stage === 'run' && <div className="vg-team__timer">{T.boxLeft(cg, now)}</div>}
          {x.stage === 'done' && <div className={`vg-seal ${x.result === 'done' ? 'is-deal' : 'is-nodeal'}`}>{x.result === 'done' ? `✅ ${b.gain}` : '❌'}</div>}
        </>}
      </div>
    );
  } else if (t && (!tt.done || now - (tt.doneAt || 0) < 8000)) {
    const art = tvArtOf(`tt_${t.id}`) || deckPhoto('TEAM', t.id);
    view = (
      <div className="vg-team__card">
        {art && <img className="vg-team__bg" src={art} alt="" />}
        <div className="vg-team__tag">👥 ΟΜΑΔΙΚΗ ΔΟΚΙΜΑΣΙΑ · ΚΑΡΤΑ {t.no} · {t.cat}</div>
        <div className="vg-team__title">{t.icon} {t.title}</div>
        <div className="vg-team__text">{t.tv}</div>
        {tt.mission && <div className="vg-team__name">Αποστολή: {tt.mission}</div>}
        {Object.entries(tt.captains || {}).length > 0 && <div className="mvg-tv vg-team__name flex flex-wrap justify-center gap-6">{Object.entries(tt.captains).map(([tid, cp]) => (
          <span key={tid} className="dx-crown-chip dx-badge3d" style={{ fontSize: 26 }}><span>👑</span>{selfieById(cp) && <img src={selfieById(cp)} alt="" style={{ width: 48, height: 48 }} />}{T.teamName(tid)}: {nameOf(cp)}</span>
        ))}</div>}
        {!tt.done && <div className="vg-team__timer">{T.ttLeft(cg, now)}</div>}
        <div className="vg-team__list">
          {tt.pids.map((p) => <span key={p} className={`vg-team__chip ${tt.res[p] === 'done' ? 'is-ok' : tt.res[p] ? 'is-out' : ''}`}>{nameOf(p)} {tt.res[p] === 'done' ? '✅' : tt.res[p] ? '⏭' : ''}{t.stages ? ` ${tt.stages?.[p] || 0}/${t.stages.length}` : ''}{tt.done && tt.res[p] === 'done' ? ` +${TEAM_DONE_POINTS + (tt.bonus[p] || 0)}` : ''}</span>)}
        </div>
      </div>
    );
  }
  if (!view) return null;
  return <div className="vg-team">{view}</div>;
}
