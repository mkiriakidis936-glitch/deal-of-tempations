import React, { useEffect, useState } from 'react';
import * as E from '@/lib/campaignEngine';
import * as MP from '@/lib/marathonPlus';
import { dayOfAct, isMultiDay, isLastOfDay } from '@/lib/marathonDays';
import { miniOf } from '@/lib/miniGames';
import { TvBg, PhoneImg } from '@/components/modes/GxArt'; // 32.6.0

// 32.2.0 · Release 3.0 Beta 2 · 48h / 72h: κεφάλαια, δίκη, φρουρός, δώρο μέρας, φυλακή, μεταφορά ποινής, αντοχή, τουρνουά.

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const nameFn = (players) => (id) => players.find((p) => p.id === id)?.name || '—';

// ---------- Tablet ----------
export function MarathonPlusTablet({ cg, up, players = [] }) {
  const now = useNow(1000);
  const [guardPick, setGuardPick] = useState('');
  if (!cg || !isMultiDay(cg)) return null;
  const nameOf = nameFn(players);
  const day = dayOfAct(cg, cg.act || 0);
  const ch = MP.chapterOf(cg, day);
  const prevQueen = day > 1 ? MP.dayQueen(cg, players, day - 1) : null;
  const gifted = cg.dayGiftAt?.[String(day)];
  const jailed = players.filter((p) => MP.isJailed(cg, p.id));
  const x = cg.endur;
  const cup = cg.cup;
  const lastAct = (cg.act || 0) >= E.actsOf(cg).length - 1;
  return (
    <div className="ui-card space-y-3">
      <h3 className="text-lg font-bold">📖 Μέρα {day}{ch ? ` · Κεφάλαιο ${day}: ${ch.title}` : ''}</h3>

      {/* ⚖️ Βραδινή δίκη */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>⚖️ Βραδινή δίκη</b>
        {cg.votes?.q === MP.COURT_Q ? <>
          <span>ψηφίζουν… {E.votedCount(cg, players)}/{players.length}</span>
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.courtClose(c, players))}>Ετυμηγορία</button>
        </> : <button type="button" className="ui-btn" disabled={cg.status !== 'active' || (cg.court?.day === day)} onClick={() => up((c) => MP.courtOpen(c))}>Άνοιγμα δίκης {isLastOfDay(cg, cg.act || 0) ? '(τελευταία πράξη της μέρας)' : ''}</button>}
        {cg.court?.guilty && <span>Ένοχη: <b>{nameOf(cg.court.guilty)}</b>{cg.court.paid ? ' · ✓ πλήρωσε' : ''}</span>}
        {MP.courtDue(cg) && <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => MP.courtPenalty(c))}>🎡 Ποινή ένοχης (Τροχός)</button>}
      </div>

      {/* 🛡️ Φρουρός της νύχτας */}
      {E.isNight(cg) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <b>🛡️ Φρουρός της νύχτας</b>
          {MP.guardOn(cg) ? <span>{nameOf(cg.guard.pid)}{cg.guard.caught ? ` · έπιασε ${cg.guard.caught}` : ''}</span> : <>
            <select className="ui-input" value={guardPick} onChange={(e) => setGuardPick(e.target.value)} aria-label="Φρουρός">
              <option value="">— διάλεξε —</option>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" className="ui-btn" disabled={!guardPick} onClick={() => up((c) => MP.setGuard(c, guardPick))}>Ορισμός</button>
            <button type="button" className="ui-btn" onClick={() => up((c) => MP.setGuard(c, E.drawPlayer(c, players).pid))}>🎲 Κλήρωση</button>
          </>}
          {MP.guardOn(cg) && cg.trial?.id === 'nightsock' && !cg.trial.done && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.guardCatch(c))}>🛡️ Ο φρουρός την έπιασε!</button>}
        </div>
      )}

      {/* 🎁 Δώρο μέρας */}
      {prevQueen && !gifted && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <b>🎁 Δώρο μέρας για {nameOf(prevQueen)} (η καλύτερη της Μέρας {day - 1}):</b>
          {MP.DAY_GIFTS.map((g) => <button key={g.id} type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.dayGift(c, prevQueen, g.id))}>{g.icon} {g.label}</button>)}
        </div>
      )}

      {/* ⛓️ Φυλακή */}
      {jailed.length > 0 && (
        <div className="space-y-1 text-sm">
          <b>⛓️ Φυλακή (εγγύηση {MP.BAIL_TOKENS} tokens ή απόδραση)</b>
          {/* 34.0.0 · Εικόνα 10: όλες όσες είναι στο κελί ρίχνουν ζάρι μαζί στην TV */}
          <button type="button" className="ui-btn ui-btn--primary ml-2" disabled={E.escapeVisible(cg, now)} onClick={() => up((c) => E.escapeRoll(c))}>🎲 Απόδραση με ζάρι (όλες στο κελί)</button>
          {jailed.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2">
              <span>{p.name}{cg.jail[p.id].escapeAsk ? ' · ζητά απόδραση' : ''}</span>
              {MP.jailNeedsCarry(cg, p.id) && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.jailCarry(c, p.id))}>🍢 Μεταφέρθηκε σε σούβλα</button>}
              <button type="button" className="ui-btn" disabled={!E.canPayTokens(cg, p.id, MP.BAIL_TOKENS)} onClick={() => up((c) => MP.payBail(c, p.id))}>🪙 Εγγύηση</button>
              <button type="button" className="ui-btn ui-btn--primary" disabled={!!(cg.trial && !cg.trial.done)} onClick={() => up((c) => MP.startEscape(c, p.id))}>🔓 Απόδραση (δοκιμασία)</button>
              <button type="button" className="ui-btn" onClick={() => up((c) => MP.jailRelease(c, p.id, 'time'))}>Αποφυλάκιση</button>
            </div>
          ))}
        </div>
      )}

      {/* ⏱ Δοκιμασία αντοχής */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>⏱ Αντοχή Μέρας {day} · hogtie {MP.enduranceSecs(day) / 60}′</b>
        {x ? <>
          <span>{x.done ? '✓ τέλος' : `${Math.max(0, Math.ceil((x.until - now) / 1000))}″`}</span>
          {!x.done && x.pids.map((p) => <button key={p} type="button" className="ui-btn" disabled={x.held[p] != null} onClick={() => up((c) => MP.giveUp(c, p))}>{nameOf(p)} {x.held[p] != null ? `${x.held[p]}″` : 'παραδόθηκε'}</button>)}
          {!x.done && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.finishEndurance(c, players))}>🏁 Τέλος</button>}
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => MP.closeEndurance(c))}>Κλείσιμο</button>
        </> : <button type="button" className="ui-btn" disabled={cg.status !== 'active'} onClick={() => up((c) => MP.startEndurance(c, players.map((p) => p.id)))}>▶ Έναρξη (όλες)</button>}
        {cg.endurRec && <span>Ρεκόρ: {Object.entries(cg.endurRec).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, s]) => `${nameOf(p)} ${s}″`).join(' · ')}</span>}
      </div>

      {/* 🏆 Τελικό τουρνουά */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>🏆 Τελικό τουρνουά (4 πρώτες)</b>
        {!cup ? <button type="button" className="ui-btn" disabled={players.length < 4 || !lastAct || cg.status !== 'active'} onClick={() => up((c) => MP.startCup(c, players))}>▶ Ημιτελικοί{lastAct ? '' : ' (στην τελευταία πράξη)'}</button> : <>
          {cup.matches.map((m, i) => <span key={i}>{i < 2 ? `Ημιτ. ${i + 1}` : 'Τελικός'}: {nameOf(m.a)}–{nameOf(m.b)}{m.w ? ` → ${nameOf(m.w)}` : ''}</span>)}
          {!cup.winner && cup.cur < 0 && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.cupNext(c))}>▶ Επόμενος αγώνας</button>}
          {cup.cur >= 0 && cg.mini?.done && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => MP.cupResult(c))}>✓ Αποτέλεσμα αγώνα</button>}
          {cup.winner && <b>🏆 {nameOf(cup.winner)}</b>}
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => MP.closeCup(c))}>Κλείσιμο</button>
        </>}
      </div>
    </div>
  );
}

// ---------- Κινητό ----------
export function MarathonPlusPhone({ cg, me, players = [], sendAction }) {
  const now = useNow(500);
  const [to, setTo] = useState('');
  if (!cg || !isMultiDay(cg) || !me?.id) return null;
  const blocks = [];
  if (MP.guardOn(cg) && cg.guard.pid === me.id) blocks.push(<div key="g" className="ui-card text-center"><PhoneImg slot="gx_guard" /><b>🛡️ Είσαι ο φρουρός της νύχτας</b><div className="text-sm">Αν πιάσεις επιδρομή καλτσών, παίρνεις τους πόντους της.</div></div>);
  if (MP.jailNeedsCarry(cg, me.id)) { // 32.9.2 · 🍢 πρώτα η μεταφορά σε σούβλα
    blocks.push(
      <div key="js" className="ui-card space-y-2 text-center">
        <PhoneImg slot="gx_jail_souvla" />
        <div className="text-2xl font-black">🍢 ΣΟΥΒΛΑ ΩΣ ΤΗ ΦΥΛΑΚΗ</div>
        <div className="text-sm">{MP.JAIL_SOUVLA_TEXT}</div>
      </div>,
    );
  }
  if (MP.isJailed(cg, me.id)) {
    blocks.push(
      <div key="j" className="ui-card space-y-2 text-center">
        <PhoneImg slot="gx_jail" />
        <div className="text-2xl font-black">⛓️ ΕΙΣΑΙ ΦΥΛΑΚΗ</div>
        <div className="text-sm">Δεν ρίχνεις ζάρι και δεν κληρώνεσαι σε αυτή την πράξη.</div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="ui-btn ui-btn--primary" disabled={!E.canPayTokens(cg, me.id, MP.BAIL_TOKENS)} onClick={() => sendAction('cg_jail', { value: 'bail' })}>🪙 Εγγύηση {MP.BAIL_TOKENS} tokens</button>
          <button type="button" className="ui-btn" disabled={cg.jail[me.id].escapeAsk} onClick={() => sendAction('cg_jail', { value: 'escape' })}>{cg.jail[me.id].escapeAsk ? '⏳ Περιμένει' : '🔓 Απόδραση'}</button>
        </div>
      </div>,
    );
  }
  const w = cg.wheel;
  if (w && !w.done && w.pid === me.id && (w.transfers || []).length < 2 && E.canPayTokens(cg, me.id, MP.TRANSFER_TOKENS)) {
    blocks.push(
      <div key="t" className="ui-card space-y-2">
        <PhoneImg slot="gx_transfer" />
        <b>🔁 Μεταφορά ποινής ({MP.TRANSFER_TOKENS} token){(w.transfers || []).length ? ' · ΑΝΤΙ-ΜΕΤΑΦΟΡΑ' : ''}</b>
        <select className="ui-input w-full" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Σε ποια">
          <option value="">— σε ποια —</option>
          {players.filter((p) => p.id !== me.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" className="ui-btn ui-btn--danger w-full" disabled={!to} onClick={() => sendAction('cg_transfer', { target: to })}>🔁 ΜΕΤΑΦΟΡΑ</button>
      </div>,
    );
  }
  const x = cg.endur;
  if (x && !x.done && x.pids.includes(me.id)) {
    blocks.push(
      <div key="e" className="ui-card space-y-2 text-center">
        <PhoneImg slot="gx_endurance" />
        <b>⏱ Δοκιμασία αντοχής · Μέρα {x.day}</b>
        <div className="text-5xl font-black tabular-nums">{Math.max(0, Math.ceil((x.until - now) / 1000))}″</div>
        {x.held[me.id] != null ? <div className="font-bold">Άντεξες {x.held[me.id]}″</div> : <button type="button" className="ui-btn ui-btn--danger w-full" style={{ minHeight: 64 }} onClick={() => sendAction('cg_giveup', {})}>ΠΑΡΑΔΟΘΗΚΑ</button>}
      </div>,
    );
  }
  return blocks.length ? <>{blocks}</> : null;
}

// ---------- TV ----------
export function MarathonPlusTV({ cg, players = [] }) {
  const now = useNow(250);
  if (!cg || !isMultiDay(cg)) return null;
  const nameOf = nameFn(players);
  const ch = MP.chapterCard(cg, now);
  if (ch) {
    return (
      <div className="vg-team"><div className="vg-team__card">
        <TvBg slot={ch.photo} />
        <div className="vg-team__tag">📖 {ch.kind === 'open' ? `ΚΕΦΑΛΑΙΟ ${ch.no}` : `ΤΕΛΟΣ ΚΕΦΑΛΑΙΟΥ ${ch.no}`}</div>
        <div className="vg-team__title" style={{ fontSize: '9vh' }}>{ch.title}</div>
        <div className="vg-team__text">{ch.kind === 'open' ? ch.open : ch.close}</div>
      </div></div>
    );
  }
  const carry = players.find((p) => MP.jailNeedsCarry(cg, p.id)); // 32.9.2 · 🍢 μεταφορά στη φυλακή σε σούβλα
  if (carry) {
    return <div className="vg-team"><div className="vg-team__card"><TvBg slot="gx_jail_souvla" /><div className="vg-team__tag">⛓️ ΦΥΛΑΚΗ</div><div className="vg-team__title">🍢 ΣΟΥΒΛΑ ΩΣ ΤΗ ΦΥΛΑΚΗ</div><div className="vg-team__name">{nameOf(carry.id)}</div><div className="vg-team__text">{MP.JAIL_SOUVLA_TEXT}</div></div></div>;
  }
  if (cg.court?.guilty && cg.court.decidedAt && now - cg.court.decidedAt < 10000) {
    return <div className="vg-team"><div className="vg-team__card"><TvBg slot="gx_court" /><div className="vg-team__tag">⚖️ ΒΡΑΔΙΝΗ ΔΙΚΗ</div><div className="vg-seal is-nodeal">ΕΝΟΧΗ</div><div className="vg-team__name">{nameOf(cg.court.guilty)}</div><div className="vg-team__text">Ξεκινά την επόμενη μέρα με ποινή.</div></div></div>;
  }
  const x = cg.endur;
  if (x && (!x.done || now - (x.doneAt || 0) < 10000)) {
    return (
      <div className="vg-team"><div className="vg-team__card">
        <TvBg slot="gx_endurance" />
        <div className="vg-team__tag">⏱ ΔΟΚΙΜΑΣΙΑ ΑΝΤΟΧΗΣ · ΜΕΡΑ {x.day} · HOGTIE {x.secs / 60}′</div>
        {!x.done && <div className="vg-team__timer">{Math.max(0, Math.ceil((x.until - now) / 1000))}</div>}
        <div className="vg-team__list">{x.pids.map((p) => <span key={p} className={`vg-team__chip ${x.held[p] == null ? 'is-ok' : 'is-out'}`}>{nameOf(p)} {x.held[p] != null ? `${x.held[p]}″` : '💪'}</span>)}</div>
        {cg.endurRec && <div className="vg-team__text">🏆 Ρεκόρ τριημέρου: {Object.entries(cg.endurRec).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, s]) => `${nameOf(p)} ${s}″`).join(' · ')}</div>}
      </div></div>
    );
  }
  const cup = cg.cup;
  if (cup && !cg.mini && (!cup.winner || now - (cup.wonAt || 0) < 15000)) {
    return (
      <div className="vg-team"><div className="vg-team__card">
        <TvBg slot="gx_cup" />
        <div className="vg-team__tag">🏆 ΤΕΛΙΚΟ ΤΟΥΡΝΟΥΑ</div>
        <div className="vg-cup">
          {cup.matches.map((m, i) => (
            <div key={i} className={`vg-cup__m ${i === 2 ? 'is-final' : ''}`}>
              <small>{i < 2 ? `ΗΜΙΤΕΛΙΚΟΣ ${i + 1} · ${miniOf(MP.CUP_GAMES[i])?.icon}` : `ΤΕΛΙΚΟΣ · ${miniOf(MP.CUP_GAMES[2])?.icon}`}</small>
              <b className={m.w && m.w === m.a ? 'is-w' : ''}>{nameOf(m.a)}</b><span>VS</span><b className={m.w && m.w === m.b ? 'is-w' : ''}>{nameOf(m.b)}</b>
            </div>
          ))}
        </div>
        {cup.winner && <div className="vg-team__title">🏆 {nameOf(cup.winner)}</div>}
      </div></div>
    );
  }
  return null;
}
