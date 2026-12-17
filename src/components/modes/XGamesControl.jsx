import React, { useEffect, useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import * as X from '@/lib/xGames';
import { X_GAMES, xGameOf } from '@/data/modes/xGames';
import { CONTINENTS } from '@/data/modes/campaignContent';

// 24.2.0 · Tablet: Παιχνίδια (Πόκερ Ψεμάτων, Ρουλέτα, Δίκη, Μαντείο, Κουλοχέρης) & Ειδικά Γεγονότα (Θησαυροφυλάκιο, Έφοδος).
const Pick = ({ players, value, onChange, label, exclude = [] }) => (
  <select className="ui-input" value={value || ''} onChange={(e) => onChange(e.target.value)} aria-label={label}>
    <option value="">{label}</option>
    {players.filter((p) => !exclude.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
  </select>
);
const Multi = ({ players, value, onChange, max }) => (
  <div className="flex flex-wrap gap-1.5">
    {players.map((p) => {
      const on = value.includes(p.id);
      return <button key={p.id} type="button" onClick={() => onChange(on ? value.filter((x) => x !== p.id) : max && value.length >= max ? value : [...value, p.id])} className={`rounded-full px-3 py-1 text-sm ${on ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{p.name}</button>;
    })}
  </div>
);

export default function XGamesControl({ cg, up, players, log, stopped = false }) {
  const [sel, setSel] = useState('');
  const [pid, setPid] = useState('');
  const [pids, setPids] = useState([]);
  const [charge, setCharge] = useState(0);
  const [stake, setStake] = useState('points');
  const [bid, setBid] = useState({ count: 1, suit: 'truth' });
  const [peek, setPeek] = useState(null);
  const [, tick] = useState(0);
  const g = cg.xgame;
  const live = X.xActive(cg);
  const def = g ? xGameOf(g.id) : null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const cont = E.currentAct(cg).continent;

  useEffect(() => { if (g?.until && !g.doneAt) { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); } return undefined; }, [g?.at, g?.doneAt, g?.until]);
  useEffect(() => { if (g?.until && !g.doneAt && !!g.pausedAt !== !!stopped) up((c) => X.xFreeze(c, stopped)); }, [stopped]); // ΣΤΟΠ: παγώνει ό,τι τρέχει με χρόνο
  useEffect(() => { setPeek(null); setBid({ count: 1, suit: 'truth' }); }, [g?.at]);
  // Ρουλέτα: μόλις σταματήσει ο τροχός στην TV, εφαρμόζεται μόνη της.
  useEffect(() => {
    if (g?.id !== 'roulette' || g.step !== 'spin' || g.doneAt) return undefined;
    const t = setTimeout(() => up((c) => X.rouletteApply(c, players)), Math.max(0, g.until - Date.now()));
    return () => clearTimeout(t);
  }, [g?.at, g?.step]);

  const go = (fn, label) => { up(fn); if (label) log?.(label); setSel(''); setPid(''); setPids([]); };
  const startable = (d) => !stopped && !live && players.length >= d.min && X.xAllowedHere(cg, d.id);

  const chooser = !live && (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {X_GAMES.map((d) => (
          <button key={d.id} type="button" disabled={!startable(d)} onClick={() => setSel(sel === d.id ? '' : d.id)} className={`rounded-2xl p-3 text-left disabled:opacity-40 ${sel === d.id ? 'bg-[#3A2A10] ring-2 ring-[color:var(--pg-e8c26b,#E8C26B)]' : 'bg-[color:var(--pg-1c1820,#1c1820)]'}`}>
            <div className="font-bold">{d.icon} {d.title}{d.kind === 'event' ? ' · ⚡ Γεγονός' : ''}</div>
            <div className="text-xs opacity-70">{d.kind === 'event' && !X.xAllowedHere(cg, d.id) ? `Μόνο στις ηπείρους ${d.conts.map((c) => CONTINENTS.find((x) => x.id === c)?.no).join(' & ')}` : d.text}</div>
          </button>
        ))}
      </div>
      {sel === 'poker' && <div className="space-y-2"><div className="text-sm">Παίκτριες ({pids.length}, τουλάχιστον 3):</div><Multi players={players} value={pids} onChange={setPids} /><Btn color="bg-amber-500" disabled={pids.length < 3} onClick={() => go((c) => X.pokerStart(c, pids), '🃏 Πόκερ Ψεμάτων')}>▶ Μοίρασε κάρτες</Btn></div>}
      {sel === 'roulette' && <Btn color="bg-amber-500" onClick={() => go((c) => X.rouletteSpin(c, players), '👟 Ρουλέτα Παπουτσιών')}>🎡 Γύρνα τη ρουλέτα</Btn>}
      {sel === 'trial' && <div className="flex flex-wrap items-center gap-2"><Pick players={players} value={pid} onChange={setPid} label="Κατηγορούμενη" /><select className="ui-input" value={charge} onChange={(e) => setCharge(Number(e.target.value))} aria-label="Κατηγορία">{xGameOf('trial').charges.map((c, i) => <option key={c} value={i}>{c}</option>)}</select><Btn color="bg-amber-500" disabled={!pid} onClick={() => go((c) => X.trialStart(c, pid, xGameOf('trial').charges[charge]), '⚖️ Η Δίκη')}>▶ Στο εδώλιο</Btn></div>}
      {sel === 'oracle' && <div className="flex flex-wrap items-center gap-2"><Pick players={players} value={pid} onChange={setPid} label="Ποια γίνεται Μαντείο (με μάσκα)" /><Btn color="bg-amber-500" disabled={!pid} onClick={() => go((c) => X.oracleStart(c, pid, players), '🔮 Το Τυφλό Μαντείο')}>▶ Ξεκίνα</Btn></div>}
      {sel === 'slots' && <div className="flex flex-wrap items-center gap-2"><Pick players={players} value={pid} onChange={setPid} label="Ποια παίζει" /><select className="ui-input" value={stake} onChange={(e) => setStake(e.target.value)} aria-label="Πόνταρισμα">{xGameOf('slots').stakes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select><Btn color="bg-amber-500" disabled={!pid || (stake === 'tokens' && !E.canPayTokens(cg, pid)) || (stake === 'loot' && E.statsOf(cg, pid).loot < 1)} onClick={() => go((c) => X.slotsSpin(c, pid, stake), '🎰 Κουλοχέρης')}>🎰 Τράβα τον μοχλό</Btn></div>}
      {sel === 'vault' && <div className="flex flex-wrap items-center gap-2"><Pick players={players} value={pid} onChange={setPid} label="Ποια ανοίγει το χρηματοκιβώτιο" /><Btn color="bg-amber-500" disabled={!pid} onClick={() => go((c) => X.vaultStart(c, pid), '🏦 Θησαυροφυλάκιο')}>▶ Ξεκίνα</Btn></div>}
      {sel === 'raid' && <div className="space-y-2"><div className="text-sm">2–3 παίκτριες:</div><Multi players={players} value={pids} onChange={setPids} max={3} /><Btn color="bg-amber-500" disabled={pids.length < 2} onClick={() => go((c) => X.raidStart(c, pids), '🚓 Αστυνομική Έφοδος')}>▶ Έφοδος</Btn></div>}
    </div>
  );

  let body = null;
  if (g && def) {
    const left = X.xSecsLeft(g);
    const head = <div className="font-bold">{def.icon} {def.title}{g.pid ? ` · ${nameOf(g.pid)}` : ''}{g.until && !g.doneAt ? ` · ⏱ ${left}″` : ''}{g.pausedAt ? ' · ⏸' : ''}</div>;
    const result = g.doneAt && <div className="rounded-lg bg-white/10 p-2 text-center font-bold">✓ Ολοκληρώθηκε — φαίνεται στην TV</div>;
    if (g.id === 'poker') {
      const { hands, bid: cur, turn } = g.data;
      body = (
        <div className="space-y-2">
          {head}
          <div className="text-xs opacity-70">Κάθε παίκτρια πατά το όνομά της για να δει κρυφά την κάρτα της, και την ξανακρύβει.</div>
          <div className="flex flex-wrap gap-1.5">{hands.map((h) => <button key={h.pid} type="button" onClick={() => setPeek(peek === h.pid ? null : h.pid)} className="rounded-full bg-white/10 px-3 py-1 text-sm">{nameOf(h.pid)}{peek === h.pid ? ` · ${X.POKER_SUITS[h.suit]}` : ' · 🎴 κρυφή'}</button>)}</div>
          {!g.doneAt && <>
            <div className="text-sm">Τρέχουσα προσφορά: <b>{cur ? `${nameOf(cur.by)} · τουλάχιστον ${cur.count} ${X.POKER_SUITS[cur.suit]}` : '—'}</b> · σειρά: <b>{nameOf(hands[turn].pid)}</b></div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="number" min={1} max={hands.length} className="ui-input w-20" value={bid.count} onChange={(e) => setBid({ ...bid, count: Number(e.target.value) })} aria-label="Πλήθος" />
              <select className="ui-input" value={bid.suit} onChange={(e) => setBid({ ...bid, suit: e.target.value })} aria-label="Είδος">{Object.entries(X.POKER_SUITS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <Btn color="bg-amber-500" disabled={!X.pokerCanBid(g.data, bid.count, bid.suit)} onClick={() => up((c) => X.pokerBid(c, bid.count, bid.suit, players))}>Προσφορά</Btn>
              <Btn color="bg-red-600" disabled={!cur} onClick={() => up((c) => X.pokerCall(c, players))}>«ΨΕΜΑ!» ({nameOf(hands[turn].pid)})</Btn>
            </div>
          </>}
          {g.result && <div className="text-sm">Ήταν {g.result.actual} · χάνει η <b>{nameOf(g.result.loser)}</b> ({X.deltaText(def.lose)}) και κάνει την κάρτα της · κερδίζει η {nameOf(g.result.winner)} ({X.deltaText(def.win)})</div>}
        </div>
      );
    } else if (g.id === 'roulette') {
      body = <div className="space-y-2">{head}{g.step === 'empty' ? <div className="text-sm">Καμία δεν έχει πια παπούτσι ή κάλτσα να δώσει.</div> : <div className="text-sm">{nameOf(g.data.a)} → {nameOf(g.data.b)} · {X.PIECE_LABEL[g.data.piece]}{g.doneAt ? ' ✓' : ' · ο τροχός γυρίζει…'}</div>}</div>;
    } else if (g.id === 'trial') {
      const t = Object.values(cg.votes?.ballots || {}).filter(Boolean).length;
      body = (
        <div className="space-y-2">{head}
          <div className="text-sm">Κατηγορία: <b>{g.data.charge}</b></div>
          {g.step === 'defense' && <Btn color="bg-amber-500" onClick={() => up((c) => X.trialOpenVote(c))}>🗳️ Τέλος απολογίας → ψηφοφορία στα κινητά</Btn>}
          {g.step === 'vote' && !g.doneAt && <div className="flex flex-wrap items-center gap-2"><span className="text-sm">Ψήφοι: {t}</span><Btn color="bg-red-600" onClick={() => up((c) => X.trialVerdict(c, players))}>🔨 Ετυμηγορία</Btn></div>}
          {g.result && <div className="text-sm font-bold">{g.result.verdict.toUpperCase()} · {X.deltaText(def.verdicts[g.result.verdict])}</div>}
        </div>
      );
    } else if (g.id === 'oracle') {
      const dil = def.dilemmas[g.data.idx];
      body = (
        <div className="space-y-2">{head}
          {g.step === 'choose' && <>
            <div className="text-sm">{dil.icon} {dil.text}</div>
            <div className="text-xs opacity-70">Το Μαντείο λέει ένα γράμμα· πάτα το. (Μόνο το Tablet ξέρει ποια είναι.)</div>
            <div className="flex flex-wrap gap-2">{X.oracleLetters(g).map((l, i) => <Btn key={l.letter} onClick={() => up((c) => X.oraclePick(c, i))}>{l.letter}</Btn>)}</div>
          </>}
          {g.step === 'reveal' && g.data.picks.map((p, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
              <span>{def.fates[p.fate]} → {p.letter} = <b>{nameOf(p.pid)}</b></span>
              {g.data.settled[i] == null ? <><Btn color="bg-emerald-600" onClick={() => up((c) => X.oracleSettle(c, i, true, players))}>✅ Το έκανε ({X.deltaText(def.done)})</Btn><Btn onClick={() => up((c) => X.oracleSettle(c, i, false, players))}>⏭ ΠΑΣΟ ({X.deltaText(def.pass)})</Btn></> : <span>{g.data.settled[i] ? '✅' : '⏭'}</span>}
            </div>
          ))}
        </div>
      );
    } else if (g.id === 'slots') {
      body = <div className="space-y-2">{head}<div className="text-4xl">{g.data.reels.join(' ')}</div><div className="font-bold">{X.SLOT_RESULT[g.data.type]} · {X.deltaText(g.result?.gain) || 'το πόνταρισμα χάθηκε'}</div></div>;
    } else {
      const t = g.id === 'vault' ? def.trials[g.data.trial] : def.penalties[g.data.penalty];
      body = (
        <div className="space-y-2">{head}
          <div className="text-sm"><b>{t.name}</b> · {t.desc}</div>
          {g.id === 'raid' && <div className="text-sm">Στην έφοδο: {g.pids.map(nameOf).join(', ')}</div>}
          {!g.doneAt && <div className="flex flex-wrap gap-2">
            <Btn color="bg-emerald-600" onClick={() => up((c) => X.eventResolve(c, true, players))}>✅ Τα κατάφερε ({X.deltaText(def.win)})</Btn>
            <Btn color="bg-red-600" onClick={() => up((c) => X.eventResolve(c, false, players))}>❌ Απέτυχε ({X.deltaText(def.lose)})</Btn>
            <Btn onClick={() => up((c) => X.xPause(c, !g.pausedAt))}>{g.pausedAt ? '▶ Συνέχεια' : '⏸ Παύση'}</Btn>
          </div>}
          {g.doneAt && <div className="text-sm font-bold">{g.outcome === 'win' ? '✅' : '❌'} {X.deltaText(g.outcome === 'win' ? def.win : def.lose)}</div>}
        </div>
      );
    }
    body = <div className="space-y-2 rounded-2xl bg-[#2A1A10] p-3">{body}{result}<div className="flex gap-2"><Btn onClick={() => up((c) => X.xClose(c))}>{g.doneAt ? 'Κλείσιμο' : '✖ Ακύρωση'}</Btn></div></div>;
  }

  return (
    <Panel title={`🎲 Παιχνίδια & Ειδικά Γεγονότα · ${CONTINENTS.find((c) => c.id === cont)?.name || ''}`} accent="gold">
      {body}
      {chooser}
    </Panel>
  );
}
