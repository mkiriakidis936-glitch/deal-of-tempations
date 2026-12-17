import React, { useState } from 'react';
import { GIRLS_GAMES, GG_SAFETY, ggOf } from '@/data/modes/girlsGames';
import * as GG from '@/lib/girlsGamesEngine';

// 15.5.0 · Τα 4 Girls' Games ΜΕΣΑ στην Ταινία: Tablet (κονσόλα), TV (παρουσίαση), κινητό (ψήφος/απάντηση).
const gold = '#E8C26B';
const left = (gg, now) => (gg?.timer?.until ? Math.max(0, Math.ceil((gg.timer.until - now) / 1000)) : null);
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || '—';

// ---------------- Tablet ----------------
export function GirlsGamesTablet({ cg, up, players, log = () => {} }) {
  const gg = cg.game === 'gg' ? cg.gg : null;
  const [pick, setPick] = useState(GIRLS_GAMES[0].id);
  const [mode, setMode] = useState('full');
  const [round, setRound] = useState(0);
  const btn = 'min-h-[44px] rounded-full px-4 text-sm font-bold';
  if (!gg || gg.finished) {
    const g = ggOf(pick);
    return (
      <div className="space-y-3">
        {gg?.finished && <div className="rounded-xl bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)] p-3 text-sm">🏆 Τελευταίο: <b>{ggOf(gg.id)?.winnerTitle}</b> — {gg.winner ? nameOf(players, gg.winner) : `ισοπαλία (${(gg.tie || []).map((id) => nameOf(players, id)).join(', ')}) → έξτρα δοκιμασία`}</div>}
        <div className="grid gap-2 sm:grid-cols-2">
          {GIRLS_GAMES.map((x) => (
            <button key={x.id} type="button" onClick={() => setPick(x.id)} className={`rounded-2xl p-3 text-left ${pick === x.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>
              <div className="font-bold">{x.icon} {x.name}</div><div className="text-xs opacity-75">{x.subtitle}</div>
            </button>
          ))}
        </div>
        <p className="text-xs opacity-75">{g.rules}</p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label><input type="radio" checked={mode === 'full'} onChange={() => setMode('full')} /> Πλήρες παιχνίδι (3 γύροι)</label>
          <label><input type="radio" checked={mode === 'round'} onChange={() => setMode('round')} /> Μεμονωμένος γύρος:</label>
          <select className="ui-input" value={round} onChange={(e) => setRound(Number(e.target.value))} disabled={mode !== 'round'} aria-label="Γύρος">{g.rounds.map((r, i) => <option key={r.name} value={i}>{i + 1}. {r.name}</option>)}</select>
        </div>
        <button type="button" className={`${btn} bg-amber-500 text-black`} disabled={players.length < 2} onClick={() => { const order = [...players].sort(() => Math.random() - 0.5); up((c) => GG.ggStart(c, pick, { players: order, mode, round })); log(`💃 ${g.name}`); }}>▶ Έναρξη {g.name} (τυχαία σειρά)</button>
        <p className="text-[11px] opacity-60">🛟 {GG_SAFETY}</p>
      </div>
    );
  }
  const g = ggOf(gg.id);
  const card = GG.ggCard(gg);
  const voters = gg.order.filter((id) => !(g.vote === 'rate' && id === gg.performer));
  const voted = voters.filter((id) => gg.ballots?.[id] != null).length;
  return (
    <div className="space-y-3">
      <div className="text-sm"><b>{g.icon} {g.name}</b> · Γύρος {gg.round + 1} {GG.ggRoundName(gg)} · Κάρτα {gg.card + 1}/4{gg.special ? ` · ✨ ${gg.special.toUpperCase()}` : ''}</div>
      <div className="rounded-2xl bg-black/30 p-3"><div className="text-lg font-black">{card?.title}</div><div className="text-sm opacity-80">{card?.text}</div></div>
      {g.vote === 'rate' && <label className="block text-sm">Παρουσιάζει: <select className="ui-input" value={gg.performer || ''} onChange={(e) => up((c) => GG.ggSetPerformer(c, e.target.value))}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
      {gg.phase === 'card' && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${btn} bg-white/15`} onClick={() => up((c) => GG.ggTimer(c, card?.secs || g.secs))}>⏱ Χρονόμετρο {card?.secs || g.secs}″</button>
          <button type="button" className={`${btn} bg-amber-500 text-black`} onClick={() => up((c) => GG.ggOpenVote(c))}>🗳️ Άνοιγμα ψηφοφορίας στα κινητά</button>
          {g.specials && g.specials.map((s) => <button key={s.id} type="button" title={s.text} className={`${btn} bg-white/10`} onClick={() => up((c) => GG.ggSpecial(c, s.id))}>✨ {s.name}</button>)}
        </div>
      )}
      {gg.phase === 'vote' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">Ψήφοι: <b>{voted}/{voters.length}</b></span>
          <button type="button" className={`${btn} bg-emerald-600`} onClick={() => up((c) => GG.ggReveal(c))}>👀 Αποκάλυψη στην TV</button>
        </div>
      )}
      {gg.phase === 'reveal' && (
        <div className="space-y-2">
          <div className="text-sm">{gg.lastSummary}</div>
          {/* Πόντοι από τον οικοδεσπότη, όπως το PDF (Ολοκλήρωση/Δημιουργικότητα/Παρουσίαση, πιο πειστική/πρωτότυπη, σωστή πρόβλεψη) */}
          <div className="grid gap-1.5">
            {players.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="w-24 truncate">{p.name}</span>
                {(g.id === 'gnc' ? [['✓ Ολοκλ.', 3], ['+1', 1], ['+2', 2], ['+3', 3]] : g.id === 'truth' ? [['🎯 Πρόβλεψη', 2], ['⭐ Πρωτότυπη', 1]] : g.id === 'redgreen' ? [['🗣 Πειστική', 1]] : []).map(([l, v]) => (
                  <button key={l} type="button" className="ui-btn ui-btn--sm" onClick={() => up((c) => GG.ggAward(c, p.id, v))}>{l}</button>
                ))}
                <b className="ml-auto">{gg.scores?.[p.id] || 0}</b>
              </div>
            ))}
          </div>
          {GG.ggStealWinner(gg) && (
            <div className="rounded-xl bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)] p-2 text-sm">✨ ΚΛΕΨΕ ΕΝΑΝ ΠΟΝΤΟ · η {nameOf(players, GG.ggStealWinner(gg))} κέρδισε — παίρνει 1 πόντο από:
              <div className="mt-1 flex flex-wrap gap-1.5">{players.filter((p) => p.id !== GG.ggStealWinner(gg)).map((p) => <button key={p.id} type="button" className="ui-btn ui-btn--sm" onClick={() => up((c) => GG.ggSteal(c, p.id))}>{p.name}</button>)}</div>
            </div>
          )}
          {gg.stolen && <div className="text-xs opacity-75">✨ {nameOf(players, gg.stolen.winner)} πήρε 1 πόντο από {nameOf(players, gg.stolen.from)}</div>}
          <button type="button" className={`${btn} bg-amber-500 text-black`} onClick={() => up((c) => GG.ggNext(c))}>➡ Επόμενη κάρτα</button>
        </div>
      )}
      <button type="button" className="text-xs underline opacity-60" onClick={() => up((c) => GG.ggFinish(c))}>Τέλος παιχνιδιού τώρα</button>
    </div>
  );
}

// ---------------- TV ----------------
export function GirlsGamesTV({ gg, players, now = Date.now(), u = (n) => `${n}vh` }) {
  const g = ggOf(gg.id);
  const card = GG.ggCard(gg);
  const rank = GG.ggRanking(gg);
  const t = left(gg, now);
  const answers = g.vote === 'answer' ? Object.values(gg.ballots || {}).filter(Boolean) : [];
  return (
    <div className="mvg-tv relative flex h-full w-full flex-col items-center justify-center text-white" style={{ gap: u(1.4), padding: u(1.2) }}>
      <div className="show-kicker" style={{ fontSize: u(1.2) }}>{g.icon} {g.name} · {gg.phase === 'end' ? 'ΤΕΛΙΚΟ' : `ΓΥΡΟΣ ${gg.round + 1} · ${GG.ggRoundName(gg)}`}</div>
      {gg.phase === 'end' ? (
        <>
          <div className="show-title" style={{ fontSize: u(5), color: gold }}>🏆 {g.winnerTitle}</div>
          <div className="font-black" style={{ fontSize: u(4) }}>{gg.winner ? nameOf(players, gg.winner) : `Ισοπαλία: ${(gg.tie || []).map((id) => nameOf(players, id)).join(' · ')}`}</div>
          {!gg.winner && <div className="text-white/75" style={{ fontSize: u(1.5) }}>Έξτρα δοκιμασία — οι υπόλοιπες ψηφίζουν τη νικήτρια.</div>}
        </>
      ) : (
        <>
          <div className="mv-rise show-sign show-bulbs" style={{ '--bulb': u(0.7), padding: `${u(0.8)} ${u(2.6)}` }}><div className="show-title" style={{ fontSize: u(3.6) }}>{card?.title}</div></div>
          <div className="max-w-[80%] text-center text-white/90" style={{ fontSize: u(2) }}>{card?.text}</div>
          {g.vote === 'rate' && gg.performer && <div style={{ fontSize: u(1.6) }}>Παρουσιάζει: <b style={{ color: gold }}>{nameOf(players, gg.performer)}</b></div>}
          {gg.special && <div className="rounded-full border-2 px-4 py-1 font-black" style={{ borderColor: gold, color: gold, fontSize: u(1.4) }}>✨ {(g.specials || []).find((s) => s.id === gg.special)?.name}</div>}
          {t != null && gg.phase === 'card' && <div className="show-led" style={{ fontSize: u(6) }}>{t}″</div>}
          {gg.phase === 'vote' && <div style={{ fontSize: u(1.8) }}>🗳️ Ψηφίστε στο κινητό — {Object.keys(gg.ballots || {}).length} ψήφοι</div>}
          {gg.phase === 'reveal' && (
            <div className="mv-rise rounded-3xl bg-black/50 text-center" style={{ padding: u(1.4), fontSize: u(1.8) }}>
              <div className="font-black" style={{ color: gold }}>{gg.lastSummary}</div>
              {gg.stolen && <div className="mt-1" style={{ fontSize: u(1.5) }}>✨ ΚΛΕΨΕ ΕΝΑΝ ΠΟΝΤΟ · {nameOf(players, gg.stolen.winner)} παίρνει 1 πόντο από {nameOf(players, gg.stolen.from)}</div>}
              {answers.length > 0 && <div className="mt-2 flex flex-wrap justify-center gap-2" style={{ fontSize: u(1.3) }}>{answers.map((a, i) => <span key={i} className="rounded-full bg-white/10 px-3 py-1">«{a}»</span>)}</div>}
            </div>
          )}
        </>
      )}
      <div className="flex flex-wrap justify-center" style={{ gap: u(1), marginTop: u(1) }}>
        {rank.map(([id, pts], i) => (
          <div key={id} className="rounded-2xl bg-white/10 text-center" style={{ padding: `${u(0.6)} ${u(1.2)}`, border: i === 0 ? `2px solid ${gold}` : '2px solid transparent' }}>
            <div className="font-bold" style={{ fontSize: u(1.3) }}>{i === 0 ? '👑 ' : ''}{nameOf(players, id)}</div>
            <div className="show-led" style={{ fontSize: u(2.2) }}>{pts}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- Κινητό ----------------
export function GirlsGamesMobile({ gg, me, players, sendAction }) {
  const g = ggOf(gg.id);
  const [rate, setRate] = useState({ c: 3, s: 3, p: 3 });
  const [text, setText] = useState('');
  const mine = gg.ballots?.[me.id];
  const card = GG.ggCard(gg);
  const big = 'min-h-[52px] rounded-2xl font-black';
  if (gg.phase === 'end') return <p className="font-semibold">🏆 {g.winnerTitle}: {gg.winner ? nameOf(players, gg.winner) : 'ισοπαλία — έξτρα δοκιμασία'} · οι πόντοι σου: {gg.scores?.[me.id] || 0}</p>;
  if (gg.phase !== 'vote') return <p className="font-semibold">{card?.title} — {card?.text}{g.vote === 'rate' && gg.performer === me.id ? ' · Παρουσιάζεις εσύ!' : ''}</p>;
  if (mine != null) return <p className="font-semibold text-[#7BE495]">🔒 Η ψήφος σου στάλθηκε.</p>;
  if (g.vote === 'rate') {
    if (gg.performer === me.id) return <p className="font-semibold">Οι άλλες σε βαθμολογούν τώρα ✨</p>;
    return (
      <div className="space-y-2">
        {[['c', 'Δημιουργικότητα'], ['s', 'Στυλ'], ['p', 'Παρουσίαση']].map(([k, l]) => (
          <div key={k}><div className="text-sm">{l}: <b>{rate[k]}</b></div>
            <div className="grid grid-cols-6 gap-1">{[0, 1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setRate((r) => ({ ...r, [k]: n }))} className={`h-10 rounded-lg font-bold ${rate[k] === n ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{n}</button>)}</div>
          </div>
        ))}
        <button type="button" className={`${big} w-full bg-[#30D158] text-black`} onClick={() => sendAction('cg_gg', { value: rate })}>Αποστολή βαθμολογίας</button>
      </div>
    );
  }
  if (g.vote === 'flag') return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={`${big} bg-[var(--dot-red,#FF3B5C)]`} onClick={() => sendAction('cg_gg', { value: 'red' })}>🚩 ΚΟΚΚΙΝΗ ΣΗΜΑΙΑ</button>
      <button type="button" className={`${big} bg-[#30D158] text-black`} onClick={() => sendAction('cg_gg', { value: 'green' })}>🟢 ΠΡΑΣΙΝΗ ΣΗΜΑΙΑ</button>
    </div>
  );
  if (g.vote === 'answer') return (
    <div className="space-y-2">
      <textarea className="ui-input min-h-[90px] w-full" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="Η απάντησή σου (φαίνεται χωρίς όνομα)" />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={`${big} bg-[#30D158] text-black`} disabled={!text.trim()} onClick={() => sendAction('cg_gg', { value: text.trim().slice(0, 200) })}>Αποστολή</button>
        <button type="button" className={`${big} bg-white/10`} onClick={() => sendAction('cg_gg', { value: '' })}>ΠΑΣΟ</button>
      </div>
    </div>
  );
  return (
    <div className="grid gap-2">
      <div className="text-sm">Ψήφισε την καλύτερη (όχι τον εαυτό σου):</div>
      {players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" className={`${big} bg-white/10`} onClick={() => sendAction('cg_gg', { value: p.id })}>{p.name}</button>)}
    </div>
  );
}
