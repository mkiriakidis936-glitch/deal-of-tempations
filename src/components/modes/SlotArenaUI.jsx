import React, { useEffect, useState } from 'react';
import * as A from '@/lib/slotArena';
import { ARENA_TV as TX, ARENA_CARDS, ARENA_QUESTIONS, ARENA_ORDERS, FINAL_PENALTIES, P, arenaCardOf, arenaOrderOf } from '@/data/modes/slotArena';
import { TvBg, PhoneImg } from '@/components/modes/GxArt';

// 32.8.0 · Release 3.0 Beta 8 · 🎰 Η ΤΕΛΙΚΗ ΜΟΝΟΜΑΧΙΑ — SLOT ARENA (Tablet · TV · κινητά).

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const nameFn = (players) => (id) => players.find((p) => p.id === id)?.name || '—';
const B = ({ children, kind = '', ...rest }) => <button type="button" className={`ui-btn ${kind ? `ui-btn--${kind}` : ''}`} {...rest}>{children}</button>;
const cardPhoto = (r) => (r ? `sa_${r.card}` : 'sa_intro');
const stagePhoto = (a) => {
  if (!a) return '';
  if (a.stage === 'teams') return 'sa_intro';
  if (a.stage === 'leader') return 'sa_leader';
  if (a.stage === 'p1') return cardPhoto(A.curRound({ arena: a }));
  if (a.stage === 'penalty') return 'sa_penalty';
  if (a.stage === 'p3') return a.order ? `sa_${a.order}` : 'sa_leader';
  if (a.stage === 'result' || a.stage === 'end') return a.result === 'win' ? 'sa_win' : 'sa_lose';
  return 'sa_interrog';
};

// ---------- Tablet ----------
export function ArenaTablet({ cg, up, players = [] }) {
  const [free, setFree] = useState('');
  const now = useNow(500);
  if (!cg) return null;
  const a = cg.arena;
  const nameOf = nameFn(players);
  if (!a) {
    return (
      <div className="ui-card space-y-2">
        <h3 className="text-lg font-bold">🎰 Η Τελική Μονομαχία — Slot Arena (90′)</h3>
        <p className="text-sm opacity-80">{TX.intro.text}</p>
        <B kind="primary" disabled={players.length < 2} onClick={() => up((c) => A.arenaStart(c, players))}>▶ Έναρξη Slot Arena</B>
      </div>
    );
  }
  const r = A.curRound(cg);
  const card = r && arenaCardOf(r.card);
  const spinning = (at) => at && now - at < A.SPIN_MS;
  const bar = `ΑΡΧΗΓΟΣ: ${a.leader ? nameOf(a.leader) : '—'} · DEAD-COINS: ${a.coins} · ΔΕΜΕΝΕΣ ΠΑΙΚΤΡΙΕΣ: ${a.tied.length} · ΠΟΝΤΟΙ: Α ${a.score.A} · Β ${a.score.B}`;
  return (
    <div className="ui-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">🎰 Slot Arena</h3>
        <B kind="danger" onClick={() => { if (window.confirm('Κλείσιμο της Slot Arena;')) up((c) => A.closeArena(c)); }}>Κλείσιμο</B>
      </div>
      <div className="text-xs opacity-80">{bar}</div>

      {a.stage === 'teams' && <>
        <p className="text-sm">{TX.intro.play}</p>
        <div className="grid gap-1 sm:grid-cols-2">
          {Object.keys(a.team).map((pid) => (
            <div key={pid} className="flex items-center justify-between gap-2 text-sm"><span>{nameOf(pid)}</span>
              <span className="flex gap-1">{['A', 'B'].map((t) => <B key={t} kind={a.team[pid] === t ? 'primary' : ''} onClick={() => up((c) => A.setTeam(c, pid, t))}>{t === 'A' ? 'Α' : 'Β'}</B>)}</span>
            </div>
          ))}
        </div>
        <p className="text-xs opacity-80">{TX.intro.play2}</p>
        <B kind="primary" disabled={!A.teamsReady(cg)} onClick={() => up((c) => A.lockTeams(c))}>🔒 ΚΛΕΙΔΩΜΑ ΟΜΑΔΩΝ & ΕΝΑΡΞΗ</B>
      </>}

      {a.stage === 'leader' && <>
        <p className="text-sm">{TX.leader.play}</p>
        {!a.spin ? <B kind="primary" onClick={() => up((c) => A.drawLeader(c))}>🎰 ΓΥΡΙΣΜΑ ΚΛΗΡΩΣΗΣ ΑΡΧΗΓΟΥ</B> : <>
          <div className="text-sm">{spinning(a.spin.at) ? TX.leader.spinning : <>Κληρώθηκε Αρχηγός: <b>{nameOf(a.spin.pid)}</b>. Πάτα [ΕΠΙΒΕΒΑΙΩΣΗ ΑΡΧΗΓΟΥ] για να κλειδώσει ο ρόλος της.</>}</div>
          <B kind="primary" disabled={spinning(a.spin.at)} onClick={() => up((c) => A.confirmLeader(c))}>👑 ΕΠΙΒΕΒΑΙΩΣΗ ΑΡΧΗΓΟΥ</B>
        </>}
      </>}

      {a.stage === 'p1' && <>
        <div className="text-sm font-bold">ΦΑΣΗ 1Η · ΓΥΡΟΣ {a.rounds.length || 1} / {A.roundsTotal(cg)}</div>
        {r && <div className="text-sm">
          {spinning(r.at) ? '🎰 Ο κουλοχέρης γυρίζει…' : <>«Στόχος: <b>{nameOf(r.pid)}</b>. Χρόνος: <b>{r.mins}′</b>. {card.play}»<div className="text-xs opacity-70">Κάρτα {card.no} · {card.title}</div></>}
        </div>}
        <div className="flex flex-wrap gap-2">
          {(!r || r.res) && a.rounds.length < A.roundsTotal(cg) && <B kind="primary" onClick={() => up((c) => A.spinSlot(c))}>🎰 {a.rounds.length ? `ΕΠΟΜΕΝΟΣ ΓΥΡΟΣ ${a.rounds.length + 1}/${A.roundsTotal(cg)}` : 'ΓΥΡΙΣΕ ΤΟΝ ΚΟΥΛΟΧΕΡΗ'}</B>}
          {r && !r.res && !r.startAt && <B kind="primary" disabled={spinning(r.at)} onClick={() => up((c) => A.startRound(c))}>▶ ΕΚΚΙΝΗΣΗ {r.mins}′</B>}
          {r && !r.res && r.startAt && <>
            <span className="self-center font-mono text-lg">{A.mmss(A.roundLeft(cg, now))}</span>
            <B kind="primary" onClick={() => up((c) => A.recordRound(c, 'done'))}>ΟΛΟΚΛΗΡΩΘΗΚΕ +{P.clean}</B>
            <B kind="danger" onClick={() => up((c) => A.recordRound(c, 'viol'))}>{card.viol} {P.viol} & +1′</B>
          </>}
          {A.p1Done(cg) && <B kind="primary" onClick={() => up((c) => A.startP2(c))}>🔒 ΚΛΕΙΔΩΜΑ ΦΑΣΗΣ 1ΗΣ — ΕΝΑΡΞΗ ΦΑΣΗΣ 2ΗΣ</B>}
        </div>
        {r?.res && <div className="text-xs opacity-80">{card.after}</div>}
        {A.roundsTotal(cg) < 5 && <div className="text-xs opacity-60">Λιγότερες παίκτριες → {A.roundsTotal(cg)} γύροι.</div>}
      </>}

      {a.stage === 'p2' && <>
        <div className="text-sm">{TX.p2.play} · ⏱ {A.mmss(A.qLeft(cg, now))} · ερωτήσεις {a.asked.length}/{ARENA_QUESTIONS.length}</div>
        {a.q != null && <div className="rounded-xl bg-white/5 p-2 text-sm"><b>Ερώτηση #{a.asked.length}:</b> {ARENA_QUESTIONS[a.q]}</div>}
        {a.q != null && !a.qRes && <div className="flex flex-wrap items-center gap-2">
          <select className="ui-input" value={free} onChange={(e) => setFree(e.target.value)} aria-label="Ποια λύνεται">
            <option value="">— ποια δεμένη λύνεται —</option>
            {a.tied.map((p) => <option key={p} value={p}>{nameOf(p)}</option>)}
          </select>
          <B kind="primary" onClick={() => { up((c) => A.answer(c, true, free || null)); setFree(''); }}>ΣΩΣΤΗ ΑΠΑΝΤΗΣΗ: ΛΥΝΕΤΑΙ 1 ΚΟΠΕΛΑ +{P.correct} ΠΟΝΤΟΙ</B>
          <B kind="danger" onClick={() => up((c) => A.answer(c, false))}>ΛΑΘΟΣ / ΥΠΕΚΦΥΓΗ: +1′ ΣΤΙΣ ΔΕΜΕΝΕΣ & +1 DEAD-COIN</B>
        </div>}
        {a.qRes && <div className="text-xs opacity-80">{a.qRes === 'ok' ? TX.correct.play : TX.wrong.play}</div>}
        <div className="flex flex-wrap gap-2">
          {(a.q == null || a.qRes) && !A.questionsOver(cg, now) && <B kind="primary" onClick={() => up((c) => A.nextQuestion(c))}>❓ ΕΠΟΜΕΝΗ ΕΡΩΤΗΣΗ</B>}
          {(a.q == null || a.qRes) && <B onClick={() => up((c) => A.endQuestions(c))}>⚖️ ΤΕΛΟΣ ΕΡΩΤΗΣΕΩΝ — ΕΛΕΓΧΟΣ DEAD-COINS</B>}
        </div>
        {A.questionsOver(cg, now) && <div className="text-xs opacity-70">{!a.tied.length ? 'Λύθηκαν όλες.' : a.asked.length >= ARENA_QUESTIONS.length ? 'Τελείωσαν οι 15 ερωτήσεις.' : 'Τέλος χρόνου ερωτήσεων.'}</div>}
      </>}

      {a.stage === 'verdict' && <>
        <div className="text-sm">Τέλος ερωτήσεων Φάσης 2ης. Εξέτασε τα DEAD-COINS της Αρχηγού {nameOf(a.leader)} ({a.coins} DEAD-COINS · {a.correct} σωστές).</div>
        {a.verdict === 'penalty' && <B kind="danger" onClick={() => up((c) => A.startPenalty(c))}>ΠΛΕΙΟΝΟΤΗΤΑ DEAD-COINS — ΠΟΙΝΗ HOGTIE</B>}
        {a.verdict === 'tie' && <B kind="primary" onClick={() => up((c) => A.startTie(c))}>ΙΣΟΒΑΘΜΙΑ DEAD-COINS — 1′ ΜΟΝΟΜΑΧΙΑ</B>}
        {a.verdict === 'safe' && <><div className="text-xs opacity-80">{TX.safe.play}{a.coins === 0 ? ` · +${P.zeroCoins} μπόνους (0 DEAD-COINS)` : ''}</div><B kind="primary" onClick={() => up((c) => A.startP3(c))}>ΟΧΙ ΠΛΕΙΟΝΟΤΗΤΑ — ΣΥΝΕΧΕΙΑ ΣΤΗ ΦΑΣΗ 3Η</B></>}
      </>}

      {a.stage === 'tie' && <>
        <div className="text-sm">⚖️ {nameOf(a.leader)} vs {nameOf(a.tie.rival)} · ⏱ {A.mmss(A.tieLeft(cg, now))}</div>
        {a.tie.q != null && <div className="rounded-xl bg-white/5 p-2 text-sm">{ARENA_QUESTIONS[a.tie.q]}</div>}
        <div className="flex flex-wrap gap-2">
          <B kind="danger" onClick={() => up((c) => A.resolveTie(c, 'leader'))}>ΕΧΑΣΕ Η {nameOf(a.leader)} (Αρχηγός)</B>
          <B kind="danger" onClick={() => up((c) => A.resolveTie(c, 'rival'))}>ΕΧΑΣΕ Η {nameOf(a.tie.rival)}</B>
          <B onClick={() => up((c) => A.resolveTie(c, 'none'))}>ΧΩΡΙΣ ΝΙΚΗΤΡΙΑ — ΑΡΧΗΓΟΣ 1′</B>
        </div>
      </>}

      {a.stage === 'penalty' && <>
        <div className="text-sm">💀 {nameOf(a.pen.pid)} · {a.pen.secs === 120 ? TX.penalty.play : `Μειωμένη ποινή ${A.mmss(a.pen.secs)} σε κανονικό hogtie μόνο με εσώρουχα.`}</div>
        <div className="flex flex-wrap gap-2">
          {!a.pen.startAt ? <B kind="danger" onClick={() => up((c) => A.startPenaltyTimer(c))}>▶ ΕΚΚΙΝΗΣΗ ΠΟΙΝΗΣ {A.mmss(a.pen.secs)}</B> : <span className="self-center font-mono text-lg">{A.mmss(A.penLeft(cg, now))}</span>}
          <B kind="primary" disabled={!a.pen.startAt} onClick={() => up((c) => A.startP3(c))}>ΟΛΟΚΛΗΡΩΣΗ ΠΟΙΝΗΣ — ΜΕΤΑΒΑΣΗ ΣΤΗ ΦΑΣΗ 3Η</B>
        </div>
      </>}

      {a.stage === 'p3' && <>
        <div className="text-sm">{a.order ? TX.order.play(arenaOrderOf(a.order).no, nameOf(a.leader)) : TX.p3.play(nameOf(a.leader))}</div>
        {!a.orderStart && <div className="flex flex-wrap gap-2">
          {ARENA_ORDERS.map((o) => <B key={o.id} kind={a.order === o.id ? 'primary' : ''} onClick={() => up((c) => A.setOrder(c, o.id))}>ΕΝΤΟΛΗ {o.no}</B>)}
          <B onClick={() => up((c) => A.setOrder(c, 'random'))}>🎰 ΤΥΧΑΙΑ ΚΛΗΡΩΣΗ ΕΝΤΟΛΗΣ</B>
        </div>}
        {a.order && <div className="rounded-xl bg-white/5 p-2 text-sm">{arenaOrderOf(a.order).play}</div>}
        {a.order && !a.orderStart && <B kind="primary" onClick={() => up((c) => A.startOrder(c))}>▶ ΕΚΚΙΝΗΣΗ ΧΡΟΝΟΥ ΕΚΤΕΛΕΣΗΣ</B>}
        {a.orderStart && <div className="flex flex-wrap gap-2">
          <span className="self-center font-mono text-lg">{A.mmss(Math.floor((now - a.orderStart) / 1000))}</span>
          <B kind="primary" onClick={() => up((c) => A.judge(c, true))}>ΕΠΙΤΥΧΙΑ ΚΑΤΑ ΓΡΑΜΜΑ — ΝΙΚΗ & ΜΕΓΑΛΟ ΔΩΡΟ</B>
          <B kind="danger" onClick={() => up((c) => A.judge(c, false))}>ΑΠΟΤΥΧΙΑ — ΗΤΤΑ & ΤΕΛΙΚΗ ΠΟΙΝΗ</B>
        </div>}
      </>}

      {a.stage === 'result' && <>
        <div className="text-sm">{a.result === 'win' ? TX.win.play : TX.lose.play}</div>
        {a.final && <div className="text-sm">⛓️ {FINAL_PENALTIES.find((f) => f.id === a.final.kind)?.title} · {a.final.startAt ? A.mmss(A.finalLeft(cg, now)) : '03:00'}</div>}
        <div className="flex flex-wrap gap-2">
          {a.final && !a.final.startAt && <B kind="danger" onClick={() => up((c) => A.startFinal(c))}>▶ ΕΚΚΙΝΗΣΗ ΤΕΛΙΚΗΣ ΠΟΙΝΗΣ 03:00</B>}
          <B kind="primary" disabled={!!a.final && !a.final.startAt} onClick={() => up((c) => A.finishArena(c))}>✔ ΟΛΟΚΛΗΡΩΣΗ ΠΑΙΧΝΙΔΙΟΥ 90′</B>
        </div>
      </>}

      {a.stage === 'end' && <div className="text-sm font-bold">{a.result === 'win' ? TX.win.end : TX.lose.end} · Α {a.score.A} · Β {a.score.B}</div>}

      {a.tied.length > 0 && <div className="text-xs">🪢 Δεμένες: {a.tied.map((p) => `${nameOf(p)} (${A.tiedMinutes(cg, p)}′)`).join(' · ')}</div>}
    </div>
  );
}

// ---------- TV ----------
function Reels({ items, spinning }) {
  return (
    <div className="vg-slot">
      {items.map(([label, value], i) => (
        <div key={i} className={`vg-slot__reel ${spinning ? 'is-spin' : 'is-stop'}`} style={{ animationDelay: `${i * 0.25}s` }}>
          <small>ΚΥΛΙΝΔΡΟΣ {i + 1} · {label}</small><b>{spinning ? '🎰' : value}</b>
        </div>
      ))}
    </div>
  );
}
export function ArenaTV({ cg, players = [] }) {
  const now = useNow(300);
  const a = cg?.arena;
  if (!a) return null;
  if (a.stage === 'end' && now - (a.endAt || 0) > 20000) return null;
  const nameOf = nameFn(players);
  const status = <div className="vg-team__text">ΑΡΧΗΓΟΣ: {a.leader ? nameOf(a.leader) : '—'} · DEAD-COINS: {a.coins} · ΔΕΜΕΝΕΣ ΠΑΙΚΤΡΙΕΣ: {a.tied.length} · ΠΟΝΤΟΙ ΟΜΑΔΑΣ: Α {a.score.A} · Β {a.score.B}</div>;
  const tied = a.tied.length > 0 && <div className="vg-team__list">{a.tied.map((p) => <span key={p} className="vg-team__chip">🪢 {nameOf(p)} · {A.tiedMinutes(cg, p)}′</span>)}</div>;
  let body = null;
  if (a.stage === 'teams') {
    body = <><div className="vg-team__tag">🎰 SLOT ARENA</div><div className="vg-team__title">{TX.intro.title}</div><div className="vg-team__text">{TX.intro.text}</div>
      <div className="vg-team__name">ΣΥΝΟΛΙΚΟΣ ΧΡΟΝΟΣ: 90 ΛΕΠΤΑ · ΟΜΑΔΑ Α: {A.teamPids(cg, 'A').map(nameOf).join(', ')} · ΟΜΑΔΑ Β: {A.teamPids(cg, 'B').map(nameOf).join(', ')}</div></>;
  } else if (a.stage === 'leader') {
    const spin = a.spin && now - a.spin.at < A.SPIN_MS;
    body = <><div className="vg-team__tag">👑 ΚΛΗΡΩΣΗ ΑΡΧΗΓΟΥ</div><div className="vg-team__title">{TX.leader.title}</div><div className="vg-team__text">{TX.leader.text}</div>
      <Reels items={[['ΑΡΧΗΓΟΣ', a.spin ? nameOf(a.spin.pid) : '?']]} spinning={!a.spin || spin} />
      <div className="vg-team__name">{!a.spin || spin ? TX.leader.spinning : `ΚΛΗΡΩΘΗΚΕ: ${nameOf(a.spin.pid)}`}</div></>;
  } else if (a.stage === 'p1') {
    const r = A.curRound(cg);
    if (!r) {
      body = <><div className="vg-team__tag">{TX.locked.status}</div><div className="vg-team__title">{TX.locked.title}: {nameOf(a.leader)}</div><div className="vg-team__text">{TX.locked.text}</div></>;
    } else {
      const c = arenaCardOf(r.card);
      const spin = now - r.at < A.SPIN_MS;
      const last = r.n === A.roundsTotal(cg);
      body = <><div className="vg-team__tag">ΦΑΣΗ 1Η · {last ? 'ΤΕΛΕΥΤΑΙΟΣ ' : ''}ΓΥΡΟΣ {r.n} / {A.roundsTotal(cg)}</div>
        <Reels items={[['ΟΝΟΜΑ', nameOf(r.pid)], ['ΚΑΡΤΑ / ΔΕΣΙΜΟ', `${c.icon} ${c.title}`], ['ΧΡΟΝΟΣ', `${r.mins} ΛΕΠΤΑ`]]} spinning={spin} />
        {!spin && <><div className="vg-team__name">ΚΥΛΙΝΔΡΟΣ 2 · {c.title}</div><div className="vg-team__text">{c.tv}</div><div className="vg-team__text">{TX.p1Rule(r.mins, r.n, last)}</div>
          {r.startAt && !r.res && <div className="vg-team__timer">{A.mmss(A.roundLeft(cg, now))}</div>}
          {r.res && <div className={`vg-seal ${r.res === 'done' ? 'is-deal' : 'is-nodeal'}`}>{r.res === 'done' ? `ΟΛΟΚΛΗΡΩΘΗΚΕ +${P.clean}` : `${c.viol} ${P.viol} & +1′`}</div>}</>}</>;
    }
  } else if (a.stage === 'p2') {
    const L = a.last && now - a.last.at < 8000 ? a.last : null;
    body = L ? <><div className="vg-team__tag">ΦΑΣΗ 2Η (42′–72′)</div><div className="vg-team__title">{L.kind === 'ok' ? TX.correct.title : TX.wrong.title}</div><div className="vg-team__text">{L.kind === 'ok' ? TX.correct.text(nameOf(L.pid)) : TX.wrong.text}</div></>
      : a.q != null ? <><div className="vg-team__tag">ΕΡΩΤΗΣΗ ΑΝΑΚΡΙΣΗΣ #{a.asked.length} · ΤΕΛΙΚΗ ΜΟΝΟΜΑΧΙΑ</div><div className="vg-team__title" style={{ fontSize: '4.4vh' }}>{ARENA_QUESTIONS[a.q]}</div><div className="vg-team__text">{TX.p2.rule}</div></>
        : <><div className="vg-team__tag">ΦΑΣΗ 2Η</div><div className="vg-team__title">{TX.p2.title}</div><div className="vg-team__text">{TX.p2.text}</div></>;
  } else if (a.stage === 'verdict') {
    const v = a.verdict;
    body = <><div className="vg-team__tag">{TX.verdict.title}</div>
      <div className="vg-team__title">{v === 'penalty' ? 'ΠΛΕΙΟΝΟΤΗΤΑ DEAD-COINS — ΠΟΙΝΗ ΣΥΛΛΗΨΗΣ & HOGTIE' : v === 'tie' ? TX.tie.title : TX.safe.title}</div>
      <div className="vg-team__text">{v === 'safe' ? TX.safe.text : v === 'tie' ? TX.tie.text : TX.verdict.text(a.coins)}</div>
      <div className="vg-team__name">DEAD-COINS ΑΡΧΗΓΟΥ: {a.coins} · ΣΩΣΤΕΣ: {a.correct} · ΑΠΟΦΑΣΗ ΠΟΙΝΗΣ</div></>;
  } else if (a.stage === 'tie') {
    body = <><div className="vg-team__tag">{TX.tie.title}</div><div className="vg-team__title">{nameOf(a.leader)} ⚔️ {nameOf(a.tie.rival)}</div>
      {a.tie.q != null && <div className="vg-team__text">{ARENA_QUESTIONS[a.tie.q]}</div>}<div className="vg-team__text">{TX.tie.text}</div>
      <div className="vg-team__timer">{A.mmss(A.tieLeft(cg, now))}</div></>;
  } else if (a.stage === 'penalty') {
    body = <><div className="vg-team__tag">💀 {nameOf(a.pen.pid)}</div><div className="vg-team__title">{TX.penalty.title}</div>
      <div className="vg-team__text">{a.pen.pid === a.leader && a.pen.secs === 120 ? TX.penalty.text : `${nameOf(a.pen.pid)}: σύλληψη, μόνο με εσώρουχα, κανονικό hogtie & γαργάλημα σε πατούσες, πλευρά & κοιλιά για ${a.pen.secs / 60} ${a.pen.secs === 60 ? 'λεπτό' : 'λεπτά'}.`}</div>
      <div className="vg-team__timer">{A.mmss(A.penLeft(cg, now))}</div><div className="vg-team__name">{TX.penalty.timer}</div></>;
  } else if (a.stage === 'p3') {
    const o = a.order && arenaOrderOf(a.order);
    body = o ? <><div className="vg-team__tag">ΤΕΛΙΚΗ ΕΝΤΟΛΗ ΠΑΙΧΝΙΔΙΟΥ · ΕΝΤΟΛΗ #{o.no}</div><div className="vg-team__name">{o.title}</div><div className="vg-team__title" style={{ fontSize: '3.8vh' }}>«{o.tv}»</div><div className="vg-team__text">{TX.order.rule}</div>
      {a.orderStart && <div className="vg-team__timer">{A.mmss(Math.floor((now - a.orderStart) / 1000))}</div>}</>
      : <><div className="vg-team__tag">ΦΑΣΗ 3Η (72′–90′)</div><div className="vg-team__title">{TX.p3.title}</div><div className="vg-team__text">{TX.p3.text}</div><div className="vg-team__name">ΑΡΧΗΓΟΣ: {nameOf(a.leader)} · DEAD-COINS: {a.coins} · ΕΝΤΟΛΗ ΚΑΤΑ ΓΡΑΜΜΑ</div></>;
  } else if (a.stage === 'result' || a.stage === 'end') {
    const win = a.result === 'win';
    const f = a.final && FINAL_PENALTIES.find((x) => x.id === a.final.kind);
    body = <><div className="vg-team__tag">{a.stage === 'end' ? (win ? TX.win.end : TX.lose.end) : 'ΦΑΣΗ 3Η · ΑΠΟΤΕΛΕΣΜΑ'}</div><div className="vg-team__title">{win ? TX.win.title : TX.lose.title}</div>
      <div className="vg-team__text">{win ? TX.win.text : TX.lose.text}</div>
      {f && <div className="vg-team__name">⛓️ {f.title}: {f.text}</div>}
      {f && a.final.startAt && a.stage === 'result' && <div className="vg-team__timer">{A.mmss(A.finalLeft(cg, now))}</div>}
      <div className={`vg-seal ${win ? 'is-deal' : 'is-nodeal'}`}>{win ? TX.win.badge : TX.lose.badge}</div></>;
  }
  return (
    <div className="vg-team"><div className="vg-team__card">
      <TvBg slot={stagePhoto(a)} />
      {body}
      {a.leader && a.stage !== 'teams' && status}
      {a.stage !== 'penalty' && tied}
    </div></div>
  );
}

// ---------- Κινητό (μόνο ενημέρωση· ο χειρισμός γίνεται από το Tablet) ----------
export function ArenaPhone({ cg, me }) {
  const a = cg?.arena;
  if (!a || !me?.id || a.stage === 'end') return null;
  const r = a.rounds.find((x) => x.pid === me.id);
  const mine = a.tied.includes(me.id) && r;
  const lead = a.leader === me.id;
  const c = mine && arenaCardOf(r.card);
  const o = a.order && arenaOrderOf(a.order);
  return (
    <div className="ui-card space-y-2 text-center">
      <PhoneImg slot={mine ? `sa_${r.card}` : stagePhoto(a)} />
      <div className="text-xs font-bold uppercase tracking-widest">🎰 SLOT ARENA · {A.teamOf(cg, me.id) ? A.teamLabel(A.teamOf(cg, me.id)) : ''}{lead ? ' · 👑 ΑΡΧΗΓΟΣ' : ''}</div>
      {mine && <div className="text-sm">🪢 <b>Κάρτα {c.no} · {c.title}</b><br />{c.play}<br /><span className="opacity-80">{c.after} · ποινή {A.tiedMinutes(cg, me.id)}′</span></div>}
      {lead && a.stage === 'p2' && a.q != null && <div className="text-sm font-bold">{ARENA_QUESTIONS[a.q]}</div>}
      {lead && a.stage === 'penalty' && a.pen.pid === me.id && <div className="text-sm font-bold">{TX.penalty.title}</div>}
      {lead && a.stage === 'p3' && o && <div className="text-sm">«{o.tv}»</div>}
      {a.stage === 'result' && <div className="text-sm font-bold">{a.result === 'win' ? TX.win.badge : TX.lose.badge}</div>}
      <div className="text-xs opacity-80">DEAD-COINS: {a.coins} · ΔΕΜΕΝΕΣ: {a.tied.length} · Α {a.score.A} · Β {a.score.B}</div>
    </div>
  );
}

export { ARENA_CARDS };
