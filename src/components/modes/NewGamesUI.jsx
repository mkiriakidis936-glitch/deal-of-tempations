import React, { useState } from 'react';
import { selfieById } from '@/lib/selfies'; // 11.0.1 · πρόσωπο αντί για αρχικό
import { StudioCanvas } from '@/components/modes/StudioKit';
import { movieArt } from '@/lib/movieArt';
import * as N from '@/lib/newGames';
import { canPayTokens } from '@/lib/campaignEngine';
import { SPIN_MODES, NG_POSES, NEW_GAMES, ALT_UNDRESS } from '@/data/modes/newGames';

// 6.3.0 · Τα 3 νέα 18+ παιχνίδια σε TV · Tablet · κινητό: 🍾 Spin & Temptation · 🎭 Ο Υποκόπτης της Βίλας · 🔗 Η Αλυσίδα της Έκθεσης.
const up = (x) => String(x || '').toLocaleUpperCase('el');
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || '—';
const left = (until, now) => (until ? Math.max(0, Math.ceil((until - now) / 1000)) : null);
const cardArt = (id) => (id ? movieArt(`ng_card_${id}`) : '');
const Pic = ({ id, h }) => { const u = cardArt(id); return u ? <img src={u} alt="" style={{ width: '100%', height: h, objectFit: 'cover', borderRadius: 18, marginBottom: 14 }} /> : null; };
const fmtD = (d = {}) => Object.entries(d).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${({ points: 'πόντοι', loot: 'Λεία', tokens: 'Token', wanted: 'Wanted' })[k] || k}`).join(' · ');

const TV_CSS = `
.ngt{position:absolute;inset:0;color:#fff;font-family:"Helvetica Neue",Arial,sans-serif;background:radial-gradient(80% 70% at 50% 35%,#2b1d4a,#07050d 78%)}
.ngt__bg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.45}
.ngt__in{position:absolute;inset:70px 90px 110px;display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center}
.ngt h1{margin:0;font:900 70px "Arial Black",Arial;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.04em;text-shadow:0 0 30px rgba(246,210,122,.45)}
.ngt h2{margin:8px 0 0;font-size:30px;font-weight:700;color:rgba(255,255,255,.75);letter-spacing:.16em}
.ngt__card{padding:40px 44px;border-radius:32px;background:rgba(20,10,30,.86);border:4px solid #ff5a3d;box-shadow:0 0 50px rgba(255,90,61,.5)}
.ngt__card b{display:block;font-size:52px;line-height:1.1;color:#ffb38a}
.ngt__card p{margin:20px 0 0;font-size:34px;line-height:1.35}
.ngt__card i{display:block;margin-top:18px;font-style:normal;font-size:28px;color:#ffd58a;font-weight:800}
.ngt__clock{font:900 150px "Arial Black",Arial;color:#ff4d4d;text-align:center;text-shadow:0 0 40px rgba(255,77,77,.6)}
.ngt__who{display:flex;gap:30px;flex-wrap:wrap;font-size:40px;font-weight:900;margin-top:26px}
.ngt__who span{padding:10px 24px;border-radius:999px;background:rgba(255,255,255,.1);border:2px solid rgba(246,210,122,.6)}
.ngt__bottle{position:relative;width:640px;height:640px;margin:auto;border-radius:50%;border:4px solid rgba(246,210,122,.5);box-shadow:inset 0 0 80px rgba(124,58,237,.35)}
.ngt__seat{position:absolute;left:50%;top:50%;width:130px;margin:-65px;text-align:center;font-size:26px;font-weight:800}
.ngt__seat i{display:grid;place-items:center;width:110px;height:110px;margin:0 auto 6px;border-radius:50%;overflow:hidden;background:#2a2340;font-style:normal;font-size:44px;border:4px solid transparent}
.ngt__seat.is-top i{border-color:#30d158;box-shadow:0 0 30px #30d158}.ngt__seat.is-tail i{border-color:#ff5a3d;box-shadow:0 0 30px #ff5a3d}
.ngt__seat i img{width:100%;height:100%;object-fit:cover}
.ngt__arrow{position:absolute;left:50%;top:50%;width:26px;height:300px;margin:-150px 0 0 -13px;border-radius:13px;background:linear-gradient(#30d158 0 50%,#ff5a3d 50% 100%);transition:transform 2.6s cubic-bezier(.17,.67,.2,1);box-shadow:0 0 30px rgba(246,210,122,.6)}
.ngt__alarm{margin-top:24px;padding:22px 30px;border-radius:22px;background:rgba(255,59,59,.18);border:3px solid #ff3b3b;font-size:34px;font-weight:900;animation:ngblink 1s infinite alternate}
@keyframes ngblink{from{box-shadow:0 0 10px #ff3b3b}to{box-shadow:0 0 50px #ff3b3b}}
.ngt__ladder{display:grid;gap:10px}
.ngt__ring{display:flex;gap:16px;align-items:center;padding:10px 18px;border-radius:16px;background:rgba(255,255,255,.06);font-size:26px;font-weight:700;color:rgba(255,255,255,.55)}
.ngt__ring.is-done{color:#7be495}.ngt__ring.is-on{background:rgba(246,210,122,.18);color:#fff;border:2px solid var(--pg-f6d27a,#f6d27a);font-size:30px}
.ngt__ring em{font-style:normal;width:46px;height:46px;display:grid;place-items:center;border-radius:50%;background:rgba(0,0,0,.4);font-weight:900}
`;

function Seats({ players, target, tail }) {
  const n = Math.max(1, players.length);
  const ti = players.findIndex((p) => p.id === target);
  const angle = ti >= 0 ? 720 + (360 * ti) / n : 0;
  return (
    <div className="ngt__bottle">
      {players.map((p, i) => {
        const a = ((2 * Math.PI * i) / n) - Math.PI / 2; const x = Math.cos(a) * 270; const y = Math.sin(a) * 270;
        return (
          <div key={p.id} className={`ngt__seat${p.id === target ? ' is-top' : ''}${p.id === tail ? ' is-tail' : ''}`} style={{ transform: `translate(${x}px, ${y}px)` }}>
            <i>{(p.photoUrl || selfieById(p.id)) ? <img src={p.photoUrl || selfieById(p.id)} alt="" /> : String(p.name || '?')[0]}</i>{p.name}
          </div>
        );
      })}
      <div className="ngt__arrow" style={{ transform: `rotate(${angle}deg)` }} />
    </div>
  );
}

export function NewGamesTV({ cg, players, now = Date.now() }) {
  const ng = cg?.ng; if (!ng?.id) return null;
  const meta = NEW_GAMES.find((g) => g.id === ng.id);
  const bg = movieArt(`ng_${ng.id}_bg`);
  let body = null;
  if (ng.id === 'spin') {
    const c = N.spinCard(ng); const mode = SPIN_MODES.find((m) => m.id === ng.mode);
    body = (
      <>
        <Seats players={players} target={ng.target} tail={ng.tail} />
        <div>
          {mode && <h2>{mode.icon} {up(mode.t)}</h2>}
          {c ? (
            <div className="ngt__card">
              <Pic id={c.id} h={300} /><b>{c.t}</b><p>{ng.alt ? ALT_UNDRESS : c.text}</p>
              {(fmtD(c.win) || fmtD(c.lose)) && <i>{fmtD(c.win) && `✅ ${fmtD(c.win)}`}{fmtD(c.lose) && `   ❌ ${fmtD(c.lose)}`}</i>}
            </div>
          ) : <div className="ngt__card"><b>Γυρίζει η μπουκάλα…</b></div>}
          <div className="ngt__who">{ng.target && <span>🎯 {up(nameOf(players, ng.sub || ng.target))}</span>}{ng.tail && <span>🍾 ΟΥΡΑ: {up(nameOf(players, ng.tail))}</span>}{ng.double && <span>🔥 ΔΙΠΛΟ ΓΥΡΙΣΜΑ</span>}</div>
          {ng.phase === 'run' && left(ng.until, now) != null && <div className="ngt__clock">{left(ng.until, now)}</div>}
          {ng.phase === 'done' && <div className="ngt__alarm" style={{ animation: 'none', borderColor: ng.result === 'ok' ? '#30d158' : '#ff3b3b' }}>{({ ok: '✅ ΤΟ ΕΚΑΝΕ', fail: '❌ ΑΠΕΤΥΧΕ', pass: '⏭️ ΠΑΣΟ · 🚨 Συναγερμός Ουράς', token: '🪙 TOKEN', loot: '💰 ΠΛΗΡΩΣΕ 1 ΛΕΙΑ' })[ng.result]}</div>}
        </div>
      </>
    );
  }
  if (ng.id === 'mole') {
    const tr = N.moleTrial(ng); const trap = N.moleTrap(ng.trap);
    const tally = N.moleTally(ng);
    body = (
      <>
        <div>
          <h1>🎭 Ο ΥΠΟΚΟΠΤΗΣ</h1><h2>ΓΥΡΟΣ {ng.round} · {up(nameOf(players, ng.scene))}</h2>
          {tr && ng.phase === 'scene' && <div className="ngt__card" style={{ marginTop: 30 }}><b>{tr.icon} {tr.title}</b><p>{tr.text}</p></div>}
          {ng.phase === 'vote' && <div className="ngt__card" style={{ marginTop: 30 }}><b>🗳️ Ποια κρύβεται πίσω από την παγίδα;</b><p>Ψηφίστε κρυφά στα κινητά. Ψήφισαν: {(ng.votes || []).length}/{players.length}</p></div>}
          {ng.phase === 'reveal' && <div className="ngt__card" style={{ marginTop: 30 }}><b>Υποκόπτης ήταν η {up(nameOf(players, ng.mole))}</b><p>{({ found: 'ΑΝΑΚΑΛΥΦΘΗΚΕ! −2 πόντοι · όσες τη βρήκαν +2', hidden: 'ΔΕΝ ανακαλύφθηκε: +3 πόντοι & +1 Λεία', tie: 'Ισοπαλία ψήφων: γλιτώνει, +1 πόντος' })[ng.result]}</p></div>}
        </div>
        <div>
          {(cardArt(ng.trap) || movieArt(ng.trap ? 'ng_mole_alarm' : 'ng_mole_vote')) && <img src={cardArt(ng.trap) || movieArt(ng.trap ? 'ng_mole_alarm' : 'ng_mole_vote')} alt="" style={{ width: '100%', borderRadius: 28, aspectRatio: '16/10', objectFit: 'cover' }} />}
          {trap && <div className="ngt__alarm">🚨 ΣΥΝΑΓΕΡΜΟΣ ΥΠΟΚΟΠΤΗ · {trap.t}<div style={{ fontSize: 28, fontWeight: 600, marginTop: 8 }}>{trap.text}</div>{ng.secret && <div style={{ fontSize: 30, marginTop: 10, color: '#ffd58a' }}>«{ng.secret}»</div>}</div>}
          {ng.phase === 'reveal' && <div className="ngt__who">{Object.entries(tally.n).map(([k, v]) => <span key={k}>{nameOf(players, k)}: {v}</span>)}</div>}
        </div>
      </>
    );
  }
  if (ng.id === 'chain') {
    const r = N.chainRing(ng);
    body = (
      <>
        <div className="ngt__ladder">
          {Array.from({ length: 11 }, (_, i) => <div key={i} className={`ngt__ring${i === ng.idx ? ' is-on' : i < (ng.idx ?? 0) ? ' is-done' : ''}`}><em>{i + 1}</em>{(N.chainRing({ idx: i }) || {}).t}</div>)}
        </div>
        <div>
          <h1>🔗 Η ΑΛΥΣΙΔΑ</h1>
          {r && ng.phase !== 'end' && <div className="ngt__card" style={{ marginTop: 24 }}><Pic id={r.id} h={300} /><b>Κρίκος {ng.idx + 1} · {r.t}</b><p>{N.chainAlt(cg, ng) ? ALT_UNDRESS : r.text}</p>{fmtD(r.win) && <i>✅ {fmtD(r.win)}</i>}</div>}
          <div className="ngt__who">{ng.holder && <span>🔗 {up(nameOf(players, ng.holder))}{ng.locked ? ' · 🔒 ΚΛΕΙΔΩΜΕΝΗ' : ''}</span>}{ng.partner && <span>+ {up(nameOf(players, ng.partner))}</span>}</div>
          {ng.phase === 'run' && left(ng.until, now) != null && <div className="ngt__clock">{left(ng.until, now)}</div>}
          {ng.phase === 'end' && <div className="ngt__card" style={{ marginTop: 24 }}><b>{ng.crown ? `👑 ΣΤΕΜΜΑ ΤΗΣ ΑΛΥΣΙΔΑΣ: ${up(nameOf(players, ng.crown))}` : 'Η Αλυσίδα έκλεισε'}</b></div>}
        </div>
      </>
    );
  }
  return (
    <StudioCanvas>
      <style>{TV_CSS}</style>
      <div className="ngt">
        {bg && <div className="ngt__bg" style={{ backgroundImage: `url("${bg}")` }} />}
        <div style={{ position: 'absolute', left: 90, top: 22, fontSize: 30, fontWeight: 900, color: '#f6d27a', letterSpacing: '.12em' }}>{meta?.icon} {up(meta?.name)}</div>
        <div className="ngt__in">{body}</div>
      </div>
    </StudioCanvas>
  );
}

// ───────────── Tablet (διοργανώτρια) ─────────────
const btn = 'dc-btn';
export function NewGamesControl({ cg, up: upd, players, onClose }) {
  const ng = cg?.ng;
  const [mode, setMode] = useState('classic');
  const go = (fn) => upd((c) => fn(c));
  if (!ng?.id) {
    return (
      <div className="dc-panel" id="dot-newgames">
        <div className="dc-panel__h">🎲 ΝΕΑ 18+ ΠΑΙΧΝΙΔΙΑ <button type="button" className={`${btn} dc-btn--s`} style={{ float: 'right' }} onClick={onClose}>✕</button></div>
        <div className="dc-approve__k">{NEW_GAMES.map((g) => <button key={g.id} type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.ngOpen(c, g.id))}>{g.no}. {g.icon} {g.name}</button>)}</div>
        <p className="dc-sub" style={{ marginTop: 8 }}>ΠΑΣΟ & ΣΤΟΠ ισχύουν πάντα. Κάρτες με ρούχα πάνε μόνο σε όσες έχουν πατήσει «Δέχομαι» στο κινητό τους.</p>
      </div>
    );
  }
  const meta = NEW_GAMES.find((g) => g.id === ng.id);
  const nm = (id) => nameOf(players, id);
  return (
    <div className="dc-panel" id="dot-newgames">
      <div className="dc-panel__h">{meta.icon} {up(meta.name)} <button type="button" className={`${btn} dc-btn--s`} style={{ float: 'right' }} onClick={() => go((c) => N.ngClose(c))}>Τέλος παιχνιδιού</button></div>
      {ng.id === 'spin' && (
        <div className="space-y-2">
          <div className="dc-approve__k">{SPIN_MODES.map((m) => <button key={m.id} type="button" className={`${btn} dc-btn--s${mode === m.id ? ' is-on' : ''}`} onClick={() => setMode(m.id)}>{m.icon} {m.t}</button>)}</div>
          <div className="dc-approve__k">
            <button type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.spinGo(c, players, mode))}>🍾 ΓΥΡΙΣΕ ΤΗΝ ΜΠΟΥΚΑΛΑ</button>
            {['card', 'run'].includes(ng.phase) && <button type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.spinResult(c, true, players))}>✅ ΠΕΤΥΧΕ</button>}
            {['card', 'run'].includes(ng.phase) && <button type="button" className={`${btn} dc-btn--no`} onClick={() => go((c) => N.spinResult(c, false, players))}>❌ ΑΠΕΤΥΧΕ</button>}
          </div>
          {ng.target && <p className="dc-sub">Κορυφή: <b>{nm(ng.sub || ng.target)}</b> · Ουρά: <b>{nm(ng.tail)}</b>{ng.choice ? ` · επιλογή: ${ng.choice}` : ''} · {N.spinCard(ng)?.t}{ng.alt ? ' (εναλλακτική — χωρίς συναίνεση για ρούχα)' : ''}</p>}
          {['card', 'run'].includes(ng.phase) && !ng.swapUsed.includes(ng.target) && (
            <div className="dc-approve__k"><span className="dc-sub">🔄 ΑΝΤΑΛΛΑΓΗ με:</span>{players.filter((p) => p.id !== ng.target).map((p) => <button key={p.id} type="button" className={`${btn} dc-btn--s`} onClick={() => go((c) => N.spinSwap(c, p.id, players))}>{p.name}</button>)}</div>
          )}
        </div>
      )}
      {ng.id === 'mole' && (
        <div className="space-y-2">
          <div className="dc-approve__k">
            {['idle', 'reveal'].includes(ng.phase) && <button type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.moleStart(c, players))}>🎭 ΝΕΟΣ ΓΥΡΟΣ</button>}
            {ng.phase === 'scene' && <><button type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.moleScene(c, 'ok', players))}>✅ ΣΚΗΝΗ ΟΚ</button><button type="button" className={`${btn} dc-btn--no`} onClick={() => go((c) => N.moleScene(c, 'fail', players))}>❌ ΑΠΕΤΥΧΕ</button><button type="button" className={btn} onClick={() => go((c) => N.moleScene(c, 'pass', players))}>⏭️ ΕΙΠΕ ΠΑΣΟ</button></>}
            {ng.phase === 'vote' && <button type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.moleReveal(c, players))}>🔓 ΑΠΟΚΑΛΥΨΗ ({(ng.votes || []).length}/{players.length})</button>}
          </div>
          {ng.mole && <p className="dc-sub">🕵️ Υποκόπτης (μόνο εσύ το βλέπεις): <b>{nm(ng.mole)}</b> · σκηνή: <b>{nm(ng.scene)}</b> · {N.moleTrial(ng)?.title}{ng.trap ? ` · 🚨 παγίδα: ${N.moleTrap(ng.trap)?.t}` : ' · παγίδα: όχι ακόμα'}</p>}
        </div>
      )}
      {ng.id === 'chain' && (
        <div className="space-y-2">
          <div className="dc-approve__k">
            {ng.phase === 'idle' && players.map((p) => <button key={p.id} type="button" className={`${btn} dc-btn--s`} onClick={() => go((c) => N.chainStart(c, players, p.id))}>Ξεκινά η {p.name}</button>)}
            {['ring', 'run'].includes(ng.phase) && !N.chainRing(ng)?.duo && <><button type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.chainResult(c, true, players))}>✅ ΠΕΤΥΧΕ</button><button type="button" className={`${btn} dc-btn--no`} onClick={() => go((c) => N.chainResult(c, false, players))}>❌ ΛΥΓΙΣΕ</button></>}
            {['ring', 'run'].includes(ng.phase) && N.chainRing(ng)?.duo && [ng.holder, ng.partner].filter(Boolean).map((id) => <button key={id} type="button" className={`${btn} dc-btn--ok`} onClick={() => go((c) => N.chainFinal(c, id, players))}>👑 Άντεξε η {nm(id)}</button>)}
            {['ring', 'run'].includes(ng.phase) && N.chainRing(ng)?.duo && <button type="button" className={btn} onClick={() => go((c) => N.chainFinal(c, null, players))}>Καμία</button>}
            {ng.phase === 'pick' && players.filter((p) => ng.idx !== 8 || p.id !== ng.holder).map((p) => <button key={p.id} type="button" className={`${btn} dc-btn--s`} onClick={() => go((c) => N.chainPick(c, null, p.id, players))}>→ {p.name}</button>)}
          </div>
          {ng.holder && <p className="dc-sub">Κρίκος {(ng.idx ?? 0) + 1}/11 · <b>{nm(ng.holder)}</b>{ng.partner ? ` + ${nm(ng.partner)}` : ''}{ng.locked ? ' · 🔒 κλειδωμένη' : ''}{ng.phase === 'pick' ? ' · διαλέγει ποια παίρνει τον επόμενο (από το κινητό ή εδώ)' : ''}</p>}
        </div>
      )}
      <details className="dc-sub" style={{ marginTop: 8 }}><summary>Οι 4 στάσεις δεσίματος</summary>{NG_POSES.map((p) => <div key={p.id}>{p.icon} <b>{p.t}</b> — {p.text}</div>)}</details>
    </div>
  );
}

// ───────────── Κινητό ─────────────
export function NewGamesPhone({ cg, me, players, sendAction, now = Date.now() }) {
  const ng = cg?.ng;
  const [to, setTo] = useState('');
  const [secret, setSecret] = useState('');
  const send = (op, extra = {}) => sendAction('cg_ng', { op, ...extra });
  const consent = N.consentOf(cg, me.id);
  const others = players.filter((p) => p.id !== me.id);
  const Consent = (
    <div className="ch-goal">
      <div className="ch-goal__h">🔞 ΚΑΡΤΕΣ ΜΕ ΡΟΥΧΑ</div>
      <div className="ch-goal__b"><div className="ch-goal__t">Δέχομαι κάρτες όπου βγαίνει σουτιέν ή εσώρουχο από μέσα από το ρούχο. Αν όχι, σου έρχεται εναλλακτική δοκιμασία.</div>
        <button type="button" className={`ch-sw${consent ? ' is-on' : ''}`} onClick={() => send('consent', { yes: !consent })}><span>{consent ? 'Δέχομαι' : 'Όχι'}</span><i /></button></div>
    </div>
  );
  if (!ng?.id) return Consent;
  const meta = NEW_GAMES.find((g) => g.id === ng.id);
  const head = <div className="ch-card__k">{meta.icon} {up(meta.name)}</div>;
  if (ng.id === 'spin') {
    const c = N.spinCard(ng); const mine = (ng.sub || ng.target) === me.id && ng.phase === 'card';
    return (
      <div className="ch-wrap">
        <div className="ch-card">{head}{c && <Pic id={c.id} h={170} />}<div className="ch-card__t">{c ? c.t : 'Γυρίζει η μπουκάλα…'}</div>{c && <div className="ch-card__x">{ng.alt && mine ? ALT_UNDRESS : c.text}</div>}
          {ng.target && <div className="ch-card__s">🎯 {nameOf(players, ng.sub || ng.target)} · 🍾 ουρά: {nameOf(players, ng.tail)}</div>}</div>
        {mine && (
          <div className="ch-acts">
            <button type="button" className="ch-play" onClick={() => send('spin_choice', { choice: 'do' })}>✅ ΕΚΤΕΛΩ<small>{fmtD(c?.win)}</small></button>
            <div className="ch-row">
              <button type="button" className="ch-pass" onClick={() => send('spin_choice', { choice: 'pass' })}>⏭️ ΠΑΣΟ (−2)<small>η ουρά +1 Λεία</small></button>
              <button type="button" className="ch-token" disabled={!canPayTokens(cg, me.id, 1)} onClick={() => send('spin_choice', { choice: 'token' })}>🪙 TOKEN<small>ακυρώνει την κάρτα</small></button>
            </div>
            {c?.payLoot && <button type="button" className="ch-pass" disabled={(cg.players?.[me.id]?.loot || 0) < 1} onClick={() => send('spin_choice', { choice: 'loot' })}>💰 ΠΛΗΡΩΝΩ 1 ΛΕΙΑ<small>για να το αποφύγω</small></button>}
          </div>
        )}
        {Consent}
      </div>
    );
  }
  if (ng.id === 'mole') {
    const isMole = ng.mole === me.id; const myVote = (ng.votes || []).find((v) => v.pid === me.id)?.who;
    return (
      <div className="ch-wrap">
        <div className="ch-card">{head}<div className="ch-card__t">{ng.phase === 'vote' ? '🗳️ Ποια είναι ο Υποκόπτης;' : ng.phase === 'reveal' ? `Ήταν η ${nameOf(players, ng.mole)}` : `Σκηνή: ${nameOf(players, ng.scene)}`}</div>
          {ng.phase === 'scene' && <div className="ch-card__x">{N.moleTrial(ng)?.title}</div>}</div>
        {isMole && ng.phase === 'scene' && (
          <div className="ch-goal"><div className="ch-goal__h">🕵️ ΕΙΣΑΙ Ο ΥΠΟΚΟΠΤΗΣ · ΚΡΥΦΟ</div>
            {ng.trap ? <div className="ch-goal__t"><Pic id={ng.trap} h={150} />🚨 Η παγίδα οπλίστηκε: {N.moleTrap(ng.trap)?.t}</div> : (ng.offer || []).map((id) => { const t = N.moleTrap(id); return <button key={id} type="button" className="ch-pass" style={{ width: '100%', marginTop: 6 }} onClick={() => send('mole_trap', { trap: id })}>ΕΝΕΡΓΟΠΟΙΗΣΗ: {t?.t}<small>{t?.text}</small></button>; })}
          </div>
        )}
        {ng.phase === 'vote' && (
          <div className="ch-acts">{others.map((p) => <button key={p.id} type="button" className={myVote === p.id ? 'ch-play' : 'ch-token'} onClick={() => send('mole_vote', { who: p.id })}>{p.name}</button>)}</div>
        )}
        {ng.phase !== 'vote' && (
          <div className="ch-goal"><div className="ch-goal__h">🤫 ΕΝΑ ΜΥΣΤΙΚΟ ΣΟΥ ΓΙΑ ΤΟ ΠΑΙΧΝΙΔΙ (προαιρετικό)</div>
            <div className="ch-goal__t" style={{ fontSize: 12 }}>Αν το γράψεις, μπορεί να βγει ΑΝΩΝΥΜΑ στην TV σε μια παγίδα. Κανείς δεν βλέπει ποια το έγραψε.</div>
            <input value={secret} maxLength={200} onChange={(e) => setSecret(e.target.value)} placeholder="π.χ. μια ατάκα, μια φαντασίωση για τη βραδιά…" style={{ width: '100%', padding: 10, borderRadius: 10, background: '#0f0b18', color: '#fff', border: '1px solid rgba(255,255,255,.2)' }} />
            <button type="button" className="ch-token" style={{ width: '100%', marginTop: 6 }} disabled={!secret.trim()} onClick={() => { send('secret', { text: secret }); setSecret(''); }}>Αποθήκευση</button>
          </div>
        )}
        {Consent}
      </div>
    );
  }
  if (ng.id === 'chain') {
    const r = N.chainRing(ng); const mine = ng.holder === me.id;
    return (
      <div className="ch-wrap">
        <div className="ch-card">{head}{r && <Pic id={r.id} h={170} />}<div className="ch-card__t">{r ? `Κρίκος ${ng.idx + 1} · ${r.t}` : 'Η Αλυσίδα'}</div>{r && <div className="ch-card__x">{N.chainAlt(cg, ng) && mine ? ALT_UNDRESS : r.text}</div>}
          <div className="ch-card__s">🔗 {nameOf(players, ng.holder)}{ng.locked ? ' · 🔒 κλειδωμένη' : ''}</div></div>
        {mine && ng.phase === 'ring' && (
          <div className="ch-acts">
            <button type="button" className="ch-play" onClick={() => send('chain_choice', { choice: 'do' })}>✅ ΕΚΤΕΛΩ<small>{fmtD(r?.win)}</small></button>
            <div className="ch-row">
              <button type="button" className="ch-pass" onClick={() => send('chain_choice', { choice: 'pass' })}>⏭️ ΠΑΣΟ<small>−2 · +1 Wanted</small></button>
              <select value={to} onChange={(e) => setTo(e.target.value)} className="ch-token"><option value="">🪙 TOKEN → σε ποια;</option>{others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </div>
            {to && <button type="button" className="ch-token" disabled={!canPayTokens(cg, me.id, 1)} onClick={() => { send('chain_choice', { choice: 'token', to }); setTo(''); }}>🪙 Στείλε τον κρίκο στην {nameOf(players, to)}</button>}
          </div>
        )}
        {mine && ng.phase === 'pick' && (
          <div className="ch-acts"><div className="ch-card__s">{ng.idx === 8 ? 'Διάλεξε ποια μπαίνει μαζί σου (σε γαργαλάει στον Κρίκο 10):' : 'Διάλεξε ποια παίρνει τον επόμενο κρίκο:'}</div>
            {(ng.idx === 8 ? others : players).map((p) => <button key={p.id} type="button" className="ch-token" onClick={() => send('chain_pick', { to: p.id })}>{p.name}</button>)}</div>
        )}
        {Consent}
      </div>
    );
  }
  return null;
}
