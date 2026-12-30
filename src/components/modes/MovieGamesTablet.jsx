import React, { useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import { sfx, useTick } from '@/lib/modeKit';
import * as G from '@/lib/movieGamesEngine';
import * as DP from '@/lib/dealPlus'; // 20.1.0 · DEAL Signature Edition
import { HypoTablet } from '@/deal28/Deal28UI'; // 28.0.0 · 🔮 υποθετική συνέχεια
import { rec as dossierRec } from '@/movie28/dossier'; // 28.0.0 · 13
import { KarmaTablet } from '@/components/modes/KarmaCourt'; // 34.1.2
import { DealExtrasTablet } from '@/components/modes/DealExtras'; // 34.2.0
import { GirlsGamesTablet } from '@/components/modes/GirlsGames'; // 15.5.0
import { statsOf, currentAct, applyDelta } from '@/lib/campaignEngine';
import { continentOf, WANTED_LEVELS } from '@/data/modes/campaignContent';
import { VILLA_QUESTIONS, VILLA_FLIRT_QUESTIONS, VILLA_DARES, VILLA_NAIL_CARDS } from '@/data/modes/villaContent';
import {
  WHEELS, wheelOf, wheelItem, GAMES, GUESS_ITEMS, DOND_OFFERS, DOND_ROUNDS, MANDATORY_TEXT, MANDATORY_STAGES, WHEEL_LABEL, fillAll, BEERPONG,
} from '@/data/modes/movieGames';

// Η ΤΑΙΝΙΑ · Tablet: υποχρεωτική κλήρωση μετά την ήπειρο, Τροχοί, Καρέκλα, 4 παιχνίδια, εντάλματα.
// 22.2.0 · ο Τροχός κληρώνει από ΟΛΕΣ τις ποινές του (χωρίς όρια).

const card = 'mvg-glass mvg-3d space-y-2 p-3';
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function useWheelTools({ ctx, cg, up, allowed: _allowed }) {
  const { nameOf, log } = ctx;
  const allowedIds = (wheelId) => wheelOf(wheelId).items.map((i) => i.id);
  // Γυρίζει τον Τροχό (wheelId) για την pid. Η κλήρωση γίνεται εδώ (μία φορά), η εγγραφή μέσα στο up.
  // extra(c) τρέχει πάνω στο αποτέλεσμα (π.χ. ανακοίνωση σύλληψης).
  const spin = (wheelId, pid, reason = '', extra = null) => {
    if (!pid) return;
    if (G.isFree(cg, pid)) { log(`🕊️ ${nameOf(pid)} έχει κερδίσει ελευθερία — εκτός Τροχών`); return; }
    const ids = allowedIds(wheelId, pid);
    const chosen = ids.length ? pick(ids) : null;
    up((c) => { const out = G.spinWheel(c, wheelId, pid, { allowedIds: chosen ? [chosen] : [], reason }).cg; return extra ? extra(out) : out; });
    log(`🎡 ${wheelOf(wheelId).name} → ${nameOf(pid)}: ${chosen ? wheelItem(wheelId, chosen).title : 'καμία ποινή'}`);
    sfx.click?.();
  };
  return { spin, allowedIds };
}

function PlayerSelect({ players, value, onChange, label = 'Παίκτρια', exclude = [] }) {
  return (
    <select className="ui-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">— {label} —</option>
      {players.filter((p) => !exclude.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}

// Τρέχων Τροχός: αποτέλεσμα, επιβεβαίωση από το κινητό, «εκτελέστηκε».
export function WheelStatus({ ctx, cg, up }) {
  const w = cg.wheel;
  if (!w || w.done) return null;
  const item = wheelItem(w.id, w.itemId);
  return (
    <div className="space-y-2 rounded-2xl bg-[#3A0A12] p-3">
      <div className="text-xs font-semibold uppercase tracking-wide opacity-70">{WHEEL_LABEL[w.id]}</div>
      <div className="font-bold">🎡 {ctx.nameOf(w.pid)}: {item ? item.title : 'καμία ποινή'}</div>
      {item && <p className="text-sm opacity-80">{fillAll(item.tv, { name: ctx.nameOf(w.pid) })}</p>}
      <div className="text-xs opacity-70">{w.confirmed ? '📱 Επιβεβαιώθηκε από το κινητό' : '📱 Αναμονή επιβεβαίωσης από το κινητό'}{item?.secs ? ` · ⏱ ${item.secs}″` : ''}</div>
      <Btn color="bg-emerald-600" onClick={() => { up((c) => G.endWheel(c)); ctx.log(`✅ Ποινή εκτελέστηκε: ${ctx.nameOf(w.pid)}`); }}>✅ Η ΠΟΙΝΗ ΕΚΤΕΛΕΣΤΗΚΕ</Btn>
    </div>
  );
}

// Δ. Υποχρεωτικό γεγονός μετά από κάθε ήπειρο («Πράξεις & ΣΤΟΠ»).
export function MandatoryPanel({ ctx, cg, up, players, allowed }) {
  const [manual, setManual] = useState('');
  const { spin } = useWheelTools({ ctx, cg, up, allowed });
  const m = cg.mandatory;
  const wheelLive = cg.wheel && cg.wheel.reason === 'mandatory' && !cg.wheel.done;
  if (!m?.pending && !wheelLive) return null;
  const closedIdx = Object.keys(cg.conquered || {}).map(Number).sort((a, b) => b - a)[0];
  const continent = continentOf((cg.conquered || {})[closedIdx]?.continent || currentAct(cg).continent).name;
  const name = m.pid ? ctx.nameOf(m.pid) : '';
  const stage = wheelLive ? MANDATORY_STAGES.spin.mobile : m.pid ? MANDATORY_STAGES.drawn.tv.text : MANDATORY_STAGES.closing.tv.text;
  return (
    <div className="space-y-2 rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-ff3b5c,#FF3B5C)_60%,transparent)] bg-[#3A0A12] p-3">
      <div className="font-bold">⚠️ {MANDATORY_TEXT.title} · {continent}</div>
      <p className="text-sm opacity-80">{fillAll(stage, { name, continent })}</p>
      <ol className="list-decimal space-y-0.5 pl-5 text-xs opacity-70"><li>{MANDATORY_TEXT.draw}</li><li>{MANDATORY_TEXT.spin}</li></ol>
      {m.pending && (
        <>
          <div className="flex flex-wrap gap-2">
            <Btn color="bg-amber-500" onClick={() => { const r = G.mandatoryDraw(cg, players); ctx.log(r.pid ? `🎲 Υποχρεωτική κλήρωση: ${ctx.nameOf(r.pid)}` : '⏭ Καμία διαθέσιμη παίκτρια'); if (r.pid) up((c) => G.mandatoryDraw(c, players, { pid: r.pid }).cg); sfx.click?.(); }}>🎲 ΚΛΗΡΩΣΗ ΚΟΠΕΛΑΣ</Btn>
            <PlayerSelect players={players} value={manual} onChange={(v) => { setManual(v); if (v) up((c) => G.mandatoryDraw(c, players, { pid: v }).cg); }} label="ή επιλογή" />
          </div>
          {m.pid && (
            <div className="grid gap-2 sm:grid-cols-3">
              {WHEELS.map((w) => <Btn key={w.id} color="bg-red-600" onClick={() => spin(w.id, m.pid, 'mandatory')}>🎡 {w.name}: {w.subtitle}</Btn>)}
            </div>
          )}
          <button type="button" className="text-xs underline opacity-60" onClick={() => { if (window.confirm('Παράλειψη της υποχρεωτικής κλήρωσης; (π.χ. όλες έχουν ελευθερία)')) up((c) => G.mandatorySkip(c)); }}>Παράλειψη (μόνο αν καμία δεν μπορεί)</button>
        </>
      )}
      {wheelLive && <WheelStatus ctx={ctx} cg={cg} up={up} />}
    </div>
  );
}

// Παιχνίδια & Τροχοί.
export default function MovieGamesTablet({ selected365, ctx, cg, up, players, allowed }) {
  useTick(cg.game === 'guess' && !cg.guess?.result, 1000);
  const { nameOf, log } = ctx;
  const { spin } = useWheelTools({ ctx, cg, up, allowed });
  const [pid, setPid] = useState('');
  const [wheelFor, setWheelFor] = useState(1);
  const [game, setGame] = useState(cg.game || 'tod');
  React.useEffect(()=>{if(selected365&&GAMES.some(g=>g.id===selected365.key)){setGame(selected365.key);setPid(selected365.player)}},[selected365]);
  const [teamA, setTeamA] = useState([]);
  const [cupWheel, setCupWheel] = useState(false);
  const [guessItem, setGuessItem] = useState(GUESS_ITEMS[0] || '');
  const [prize, setPrize] = useState('');
  const [offer, setOffer] = useState(DOND_OFFERS[0] || '');
  const [offer2, setOffer2] = useState(''); // 20.1.0 · Double Deal
  const target = pid || cg.chair?.pid || '';
  const nm = (id) => (id ? nameOf(id) : '—');

  const WheelPicker = (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="opacity-70">Τροχός σε ποινή:</span>
      {WHEELS.map((w) => <button key={w.id} type="button" onClick={() => setWheelFor(w.id)} className={`rounded-full px-2.5 py-1 font-semibold ${wheelFor === w.id ? 'bg-[var(--dot-red,#FF3B5C)] text-white' : 'bg-white/10'}`}>{w.id}ος</button>)}
    </div>
  );

  // ---------- Θάρρος ή Αλήθεια ----------
  const tod = cg.game === 'tod' ? cg.tod : null;
  const drawTodCard = (choice) => {
    const pool = (choice === 'dare' ? [...VILLA_DARES, ...VILLA_NAIL_CARDS] : [...VILLA_QUESTIONS, ...VILLA_FLIRT_QUESTIONS]).filter((c) => allowed(tod.pid, c));
    const c = pool.length ? pick(pool) : null;
    up((x) => G.todCard(x, c));
    if (c) log(`🎭 ${choice === 'dare' ? 'Θάρρος' : 'Αλήθεια'} → ${nameOf(tod.pid)}: ${c.title}`);
  };
  const todDone = (result) => {
    const inChair = !!(cg.chair?.active && cg.chair.pid === tod.pid); // 34.0.0 · εικόνα 7
    up((x) => { const y = G.todResult(x, result); return inChair && result === 'ok' ? applyDelta(y, tod.pid, G.CHAIR_WIN) : y; });
    log(`🎭 ${nameOf(tod.pid)}: ${result === 'ok' ? '✅ Σωστά/εκτελέστηκε' : result === 'wrong' ? '❌ Λάθος απάντηση' : '❌ Άρνηση/δισταγμός'}${inChair && result === 'ok' ? ' · +3 πόντοι & +1 λεία' : ''}`);
    if (G.todNeedsWheel(result)) spin(inChair ? G.CHAIR_WHEEL : wheelFor, tod.pid, 'tod');
  };

  // ---------- Beerpong ----------
  const bp = cg.game === 'beerpong' ? cg.bp : null;
  const hit = (team) => {
    const losing = team === 'a' ? bp.b : bp.a;
    up((x) => G.bpHit(x, team));
    if (cupWheel && losing.length) spin(wheelFor, pick(losing), 'beerpong');
  };

  // ---------- Deal or No Deal ----------
  const d = cg.game === 'dond' ? cg.dond : null;
  const R = d?.rounds || DOND_ROUNDS;
  const need = d ? R[Math.min(d.round, R.length - 1)] : 0;
  const bankOffers = d?.dp && DP.dealPlus().banker.offers?.length ? DP.dealPlus().banker.offers : DOND_OFFERS;
  const openBox = (no) => {
    const box = d.boxes.find((b) => b.no === no);
    if (!box || box.open) return;
    up((x) => G.dondOpen(x, no).cg);
    if (d.dp && box.special === 'locked' && !d.dp.unlocked.includes(no) && !d.dp.keys) { log(`🔐 Βαλίτσα ${no}: κλειδωμένη · γρίφος στο κινητό`); return; }
    log(`💼 Κουτί ${no}: ${box.label}`);
    if (box.wheel) spin(box.wheel, d.pid, 'dond');
  };

  return (
    <Panel title="🎮 Παιχνίδια, Τροχοί & Καρέκλα Ανάκρισης" accent="gold">
      <WheelStatus ctx={ctx} cg={cg} up={up} />

      <div className={card}>
        <div className="font-bold">🎡 Οι 3 Τροχοί Ποινών</div>
        <PlayerSelect players={players} value={target} onChange={setPid} />
        <div className="grid gap-2 sm:grid-cols-3">
          {WHEELS.map((w) => <Btn key={w.id} color="bg-red-600" disabled={!target} onClick={() => spin(w.id, target, 'manual')}>🎡 {w.name}<br /><span className="text-xs opacity-80">{w.subtitle}</span></Btn>)}
        </div>
        <details className="text-xs opacity-80"><summary className="cursor-pointer">Τι έχει κάθε Τροχός</summary>
          {WHEELS.map((w) => <div key={w.id} className="mt-1"><b>{w.name}:</b> {w.items.map((i) => i.title).join(' · ')}</div>)}
        </details>
      </div>

      <div className={card}>
        <div className="font-bold">🪑 Καρέκλα Ανάκρισης (χέρια & πόδια δεμένα)</div>
        <div className="text-sm opacity-75">{cg.chair?.active ? `Στην καρέκλα: ${nm(cg.chair.pid)}` : 'Η καρέκλα είναι άδεια.'}</div>
        <div className="flex flex-wrap gap-2">
          <Btn color="bg-amber-500" disabled={!target || cg.chair?.active} onClick={() => { up((c) => G.chairIn(c, target)); log(`🪑 ${nameOf(target)} στην Καρέκλα Ανάκρισης`); }}>🪑 ΣΤΗΝ ΚΑΡΕΚΛΑ</Btn>
          <Btn disabled={!cg.chair?.active} onClick={() => { up((c) => G.chairOut(c)); log(`🔓 ${nm(cg.chair?.pid)} λύθηκε από την Καρέκλα`); }}>🔓 ΑΠΟΔΕΣΜΕΥΣΗ</Btn>
        </div>
      </div>

      <div className={card}>
        <div className="font-bold">🚨 Ένταλμα, Επίπεδο Καταδίωξης & Καταζητούμενη</div>
        <div className="flex flex-wrap gap-2">
          <Btn color="bg-red-600" disabled={!target} onClick={() => { up((c) => G.issueWarrant(c, target)); log(`🚨 Ένταλμα: ${nameOf(target)}`); }}>🚨 ΕΝΤΑΛΜΑ</Btn>
          <Btn disabled={!target} onClick={() => { up((c) => G.raiseWanted(c, target)); log(`⭐ +1 Καταζητούμενη: ${nameOf(target)}`); }}>⭐ +1 ΚΑΤΑΖΗΤΕΙΤΑΙ</Btn>
          <Btn color="bg-amber-500" disabled={!target} onClick={() => { up((c) => G.setMostWanted(c, target)); log(`🎯 Καταζητούμενη: ${nameOf(target)}`); }}>🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ</Btn>
          <Btn color="bg-red-600" disabled={!target} onClick={() => spin(wheelFor, target, 'arrest', (c) => { const o = dossierRec(G.issueWarrant(c, target, Date.now(), 'Σύλληψη + Τροχός'), target, 'arrest', { wheel: wheelFor }); return G.announce(o, 'arrestwheel', target, { level: statsOf(o, target).wanted, wheel: wheelFor }); })}>⛓️ ΣΥΛΛΗΨΗ + ΤΡΟΧΟΣ</Btn>
        </div>
        {WheelPicker}
        {target && <div className="text-xs opacity-70">Καταζητούμενη {statsOf(cg, target).wanted}/3 · {WANTED_LEVELS[statsOf(cg, target).wanted]?.label || ''}{statsOf(cg, target).flags?.warrant ? ' · 🚨 ενεργό ένταλμα' : ''}{cg.mostWanted === target ? ' · 🎯 Καταζητούμενη' : ''}</div>}
        {target && statsOf(cg, target).flags?.warrant && <button type="button" className="text-xs underline opacity-70" onClick={() => up((c) => G.clearWarrant(c, target))}>Ακύρωση εντάλματος</button>}
      </div>

      <KarmaTablet cg={cg} target={target} up={up} log={log} nameOf={nameOf} /> {/* 34.1.2 */}
      <DealExtrasTablet cg={cg} players={players} target={target} up={up} log={log} /> {/* 34.2.0 */}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {GAMES.map((g) => <button key={g.id} type="button" onClick={() => setGame(g.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold ${game === g.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-white/10'}`}>{g.icon} {g.no}. {g.name}{cg.game === g.id ? ' · ΖΩΝΤΑΝΑ' : ''}</button>)}
      </div>
      <p className="text-xs opacity-70">{GAMES.find((g) => g.id === game)?.text}</p>
      {cg.game && <Btn onClick={() => { up((c) => G.gameEnd(c)); log('■ Τέλος παιχνιδιού'); }}>■ ΤΕΛΟΣ ΠΑΙΧΝΙΔΙΟΥ (TV)</Btn>}

      {game === 'tod' && (
        <div className={card}>
          {!tod ? (
            <Btn color="bg-amber-500" disabled={!target} onClick={() => { up((c) => G.todStart(c, target)); log(`🎭 Θάρρος ή Αλήθεια: ${nameOf(target)}`); }}>▶ ΕΝΑΡΞΗ για {nm(target)}</Btn>
          ) : (
            <>
              <div className="font-bold">🎭 {nm(tod.pid)} · {tod.choice ? (tod.choice === 'truth' ? 'ΑΛΗΘΕΙΑ' : 'ΘΑΡΡΟΣ') : 'διαλέγει στο κινητό…'}</div>
              {!tod.choice && <div className="flex gap-2"><Btn onClick={() => up((c) => G.todChoose(c, 'truth'))}>ΑΛΗΘΕΙΑ</Btn><Btn onClick={() => up((c) => G.todChoose(c, 'dare'))}>ΘΑΡΡΟΣ</Btn></div>}
              {tod.choice && <Btn color="bg-amber-500" onClick={() => drawTodCard(tod.choice)}>🎴 {tod.cardTitle ? 'Άλλη κάρτα' : 'ΤΡΑΒΗΞΕ ΚΑΡΤΑ-ΔΙΑΤΑΓΗ'}</Btn>}
              {tod.cardTitle && <div className="rounded-xl bg-black/40 p-2 text-sm"><b>ΔΙΑΤΑΓΗ · {tod.cardTitle}</b><br />{tod.cardText}</div>}
              {WheelPicker}
              {tod.cardTitle && !tod.result && (
                <div className="grid grid-cols-3 gap-2">
                  <Btn color="bg-emerald-600" onClick={() => todDone('ok')}>✅ ΟΚ</Btn>
                  <Btn color="bg-red-600" disabled={tod.choice !== 'truth'} onClick={() => todDone('wrong')}>❌ ΛΑΘΟΣ → Τροχός</Btn>
                  <Btn color="bg-red-600" disabled={tod.choice !== 'dare'} onClick={() => todDone('refuse')}>❌ ΑΡΝΗΣΗ → Τροχός</Btn>
                </div>
              )}
              {tod.result && <Btn onClick={() => { up((c) => G.todStart(c, target || tod.pid)); }}>↻ Νέος γύρος ({nm(target || tod.pid)})</Btn>}
            </>
          )}
        </div>
      )}

      {game === 'beerpong' && (
        <div className={card}>
          {!bp || bp.winner ? (
            <>
              <div className="text-sm">Ομάδα Α (οι υπόλοιπες = Ομάδα Β):</div>
              <div className="flex flex-wrap gap-2">{players.map((p) => <label key={p.id} className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-sm"><input type="checkbox" checked={teamA.includes(p.id)} onChange={(e) => setTeamA((t) => (e.target.checked ? [...t, p.id] : t.filter((x) => x !== p.id)))} />{p.name}</label>)}</div>
              {bp?.winner && <div className="font-bold">🏆 Νίκησε η Ομάδα {bp.winner === 'a' ? 'Α' : 'Β'}</div>}
              {bp?.winner && <Btn color="bg-red-600" onClick={() => (bp.winner === 'a' ? bp.b : bp.a).forEach((id, i) => setTimeout(() => spin(wheelFor, id, 'beerpong'), i * 50))}>🎡 Τροχός για τη χαμένη ομάδα</Btn>}
              <Btn color="bg-amber-500" disabled={!teamA.length || teamA.length === players.length} onClick={() => { up((c) => G.bpStart(c, teamA, players.map((p) => p.id).filter((id) => !teamA.includes(id)), BEERPONG.cups)); log('🍺 Μπιρ πονγκ ξεκίνησε'); }}>▶ ΕΝΑΡΞΗ ΜΠΙΡ ΠΟΝΓΚ ({BEERPONG.cups} ποτήρια)</Btn>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-black/40 p-2"><div className="text-xs opacity-70">Ομάδα Α · {bp.a.map(nm).join(', ')}</div><div className="text-3xl font-black tabular-nums">{bp.cupsA}</div></div>
                <div className="rounded-xl bg-black/40 p-2"><div className="text-xs opacity-70">Ομάδα Β · {bp.b.map(nm).join(', ')}</div><div className="text-3xl font-black tabular-nums">{bp.cupsB}</div></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Btn color="bg-emerald-600" onClick={() => hit('a')}>🎯 Ευστοχία Α</Btn>
                <Btn color="bg-emerald-600" onClick={() => hit('b')}>🎯 Ευστοχία Β</Btn>
              </div>
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={cupWheel} onChange={(e) => setCupWheel(e.target.checked)} /> Τροχός σε κάθε χαμένο ποτήρι (τυχαία από τη χαμένη ομάδα)</label>
              {WheelPicker}
            </>
          )}
        </div>
      )}

      {game === 'guess' && (
        <div className={card}>
          {cg.game !== 'guess' || cg.guess?.result ? (
            <>
              <select className="ui-input" value={guessItem} onChange={(e) => setGuessItem(e.target.value)} aria-label="Αντικείμενο">{GUESS_ITEMS.map((g) => <option key={g}>{g}</option>)}</select>
              <p className="text-xs opacity-60">Το αντικείμενο φαίνεται μόνο εδώ — όχι στην TV ή στα κινητά.</p>
              {cg.guess?.result && <div className="text-sm">Τελευταίο: {nm(cg.guess.pid)} · {cg.guess.result === 'ok' ? '✅ Το βρήκε' : '❌ Αποτυχία'}</div>}
              <Btn color="bg-amber-500" disabled={!target} onClick={() => { up((c) => G.guessStart(c, target, guessItem)); log(`🙈 Μάντεψε τι είναι: ${nameOf(target)}`); }}>▶ ΕΝΑΡΞΗ για {nm(target)} (μάσκα ύπνου)</Btn>
            </>
          ) : (
            <>
              <div className="font-bold">🙈 {nm(cg.guess.pid)} · αντικείμενο: {cg.guess.item}</div>
              {(() => { const left = Math.max(0, Math.ceil(((cg.guess.until || 0) - Date.now()) / 1000)); return <div className={`text-2xl font-black tabular-nums ${left ? 'text-[color:var(--pg-e8c26b,#E8C26B)]' : 'text-[#FF453A]'}`}>{left ? `⏱ ${left}″` : '⏰ Τέλος χρόνου — πάτα αποτέλεσμα'}</div>; })()}
              {WheelPicker}
              <div className="grid grid-cols-2 gap-2">
                <Btn color="bg-emerald-600" onClick={() => { up((c) => G.guessResult(c, true)); log(`✅ ${nameOf(cg.guess.pid)} το μάντεψε`); }}>✅ ΤΟ ΒΡΗΚΕ</Btn>
                <Btn color="bg-red-600" onClick={() => { const p = cg.guess.pid; up((c) => G.guessResult(c, false)); spin(wheelFor, p, 'guess'); }}>❌ ΑΠΟΤΥΧΙΑ → Τροχός</Btn>
              </div>
            </>
          )}
        </div>
      )}

      {/* 15.5.0 · 4 Girls' Games μέσα στην Ταινία */}
      {game === 'gg' && <div className={card}><GirlsGamesTablet cg={cg} up={up} players={players} log={log} /></div>}
      {game === 'dond' && (
        <div className={card}>
          {!d || ['won', 'lost'].includes(d.status) ? (
            <>
              {d && <div className="text-sm">Τελευταίο: {d.status === 'won' ? `🕊️ Ελευθερία + δώρο για ${nm(d.prizePid)}` : 'Χωρίς ελευθερία'}</div>}
              <div className="grid gap-2 sm:grid-cols-2">
                <PlayerSelect players={players} value={target} onChange={setPid} label="Παίκτρια που παίζει" />
                <PlayerSelect players={players} value={prize} onChange={setPrize} label="Κοπέλα του επάθλου (ελευθερία)" />
              </div>
              <Btn color="bg-amber-500" disabled={!target} onClick={() => { up((c) => G.dondStart(c, target, prize || target)); log(`💼 Deal or No Deal: ${nameOf(target)} για την ελευθερία της ${nameOf(prize || target)}`); }}>▶ ΕΝΑΡΞΗ DEAL OR NO DEAL</Btn>
            </>
          ) : (
            <>
              <div className="text-sm"><b>{nm(d.pid)}</b> παίζει για την ελευθερία της <b>{nm(d.prizePid)}</b> + δώρο · Γύρος {d.round + 1} · {d.status === 'pick' ? 'διαλέγει το κουτί της' : d.status === 'open' ? `άνοιξε ${d.openedInRound}/${need}` : d.status}</div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                {d.boxes.map((b) => (
                  <button key={b.no} type="button" disabled={b.open || (d.status === 'open' && b.no === d.myBox) || !['pick', 'open'].includes(d.status)}
                    onClick={() => (d.status === 'pick' ? up((c) => G.dondPick(c, b.no)) : openBox(b.no))}
                    className={`rounded-lg p-1.5 text-center text-xs font-bold ${b.open ? (b.kind === 'trap' ? 'bg-red-900/60' : 'bg-white/5 opacity-60') : b.no === d.myBox ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-[#8E6B1F]'}`}>
                    💼 {b.no}{b.special && ` ${DP.CASE_KINDS[b.special][0]}`}<div className="text-[10px] font-normal">{b.open || b.no !== d.myBox ? (d.dp ? DP.caseLabel(b, d) : b.label) : 'ΤΟ ΚΟΥΤΙ ΤΗΣ'}</div>
                  </button>
                ))}
              </div>
              {d.status === 'offer_wait' && (
                <div className="flex flex-wrap gap-2">
                  <select className="ui-input" value={offer} onChange={(e) => setOffer(e.target.value)} aria-label="Προσφορά">{(bankOffers.includes(offer) ? bankOffers : [offer, ...bankOffers]).map((o) => <option key={o}>{o}</option>)}</select>
                  {d.dp && <input className="ui-input" value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="Δική σου προσφορά…" aria-label="Δική σου προσφορά" />}
                  {d.dp?.type === 'double' && <select className="ui-input" value={offer2} onChange={(e) => setOffer2(e.target.value)} aria-label="Δεύτερη προσφορά"><option value="">— 2η προσφορά —</option>{bankOffers.map((o) => <option key={o}>{o}</option>)}</select>}
                  <Btn color="bg-amber-500" onClick={() => { up((c) => { const o = G.dondOffer(c, offer); return d.dp?.type === 'double' ? { ...o, dond: DP.offerPair(o.dond, offer2 || bankOffers.find((x) => x !== offer) || offer) } : o; }); log(`☎️ ${d.dp?.banker || 'Προσφορά'}: ${d.dp?.type === 'secret' ? '🤫 μυστική' : offer}`); }}>☎️ ΠΡΟΣΦΟΡΑ ΤΡΑΠΕΖΙΤΗ → TV</Btn>
                </div>
              )}
              {d.status === 'offer' && G.dondOfferLeft(d) != null && <div className="text-sm">⏱ Αντίστροφη μέτρηση στην TV και στο κινητό: <b>{G.dondOfferLeft(d)}″</b> (μόνο ένδειξη — η απόφαση μένει στην παίκτρια).</div>}
              {d.dp && (
                <div className="rounded-xl bg-black/30 p-2 text-sm">
                  <b>✦ {DP.DEAL_TYPES[d.dp.type][0]}</b> · {DP.DEAL_TYPES[d.dp.type][1]}{d.dp.keys > 0 && ` · 🗝 ${d.dp.keys}`}
                  {d.dp.type === 'team' && d.status === 'offer' && (() => { const t = DP.tally(d); return <div className="mt-1 flex flex-wrap items-center gap-2">👥 Ψήφοι: 🤝 {t.deal} · ✋ {t.nodeal} · {t.total}/{players.length}<Btn onClick={() => up((c) => G.dpTeamClose(c))}>Κλείσιμο ψηφοφορίας</Btn></div>; })()}
                  {d.dp.pending && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {['unlock', 'escape'].includes(d.dp.pending.kind) ? <>🔐 Γρίφος στο κινητό: <b>{d.dp.pending.q}</b> (απάντηση: {d.dp.pending.a})<Btn color="bg-emerald-600" onClick={() => up((c) => G.dpAnswer(c, c.dond.dp.pending.a).cg)}>✔ Σωστή</Btn><Btn color="bg-red-600" onClick={() => up((c) => G.dpAnswer(c, '\u0000').cg)}>✗ Λάθος</Btn></>
                        : <>🔄 Ανταλλαγή βαλίτσας: <select className="ui-input" aria-label="Νέα βαλίτσα" defaultValue="" onChange={(e) => { const v = e.target.value; up((c) => G.dpSwap(c, v)); }}><option value="" disabled>Διάλεξε…</option><option value="0">Κρατάει τη δική της</option>{d.boxes.filter((b) => !b.open && b.no !== d.myBox).map((b) => <option key={b.no} value={b.no}>Βαλίτσα {b.no}</option>)}</select></>}
                    </div>
                  )}
                  {d.dp.type === 'final' && d.status === 'final' && d.dp.finalOptions?.length > 0 && <div className="mt-1 flex flex-wrap gap-2">🏁 {d.dp.finalOptions.map((o, i) => <Btn key={i} onClick={() => up((c) => ({ ...c, dond: DP.finalChoice(c.dond, i) }))}>{o}</Btn>)}</div>}
                </div>
              )}
              {d.status === 'offer' && d.dp && !d.dp.pending && ['double', 'mystery', 'exchange'].includes(d.dp.type) && (
                <Btn color="bg-[#8E6B1F]" onClick={() => up((c) => G.dondDecide(c, d.dp.type === 'double' ? 'deal2' : d.dp.type === 'mystery' ? 'mystery' : 'swap'))}>{d.dp.type === 'double' ? `🤝 2η προσφορά: ${d.offer2 || ''}` : d.dp.type === 'mystery' ? '❓ Κλειστή βαλίτσα αντί για την προσφορά' : '🔄 Αλλαγή βαλίτσας'}</Btn>
              )}
              {d.status === 'offer' && !d.dp?.pending && (
                <div className="grid grid-cols-2 gap-2">
                  <Btn color="bg-emerald-600" onClick={() => { up((c) => G.dondDecide(c, 'deal')); log('🤝 ΣΥΜΦΩΝΙΑ'); }}>🤝 ΣΥΜΦΩΝΙΑ</Btn>
                  <Btn color="bg-red-600" onClick={() => { up((c) => G.dondDecide(c, 'nodeal')); log('✋ ΟΧΙ ΣΥΜΦΩΝΙΑ'); }}>✋ ΟΧΙ ΣΥΜΦΩΝΙΑ</Btn>
                  <p className="col-span-2 text-xs opacity-60">Η παίκτρια απαντά και από το κινητό της.</p>
                </div>
              )}
              {d.status === 'final' && <Btn color="bg-amber-500" onClick={() => up((c) => G.dondReveal(c))}>🎁 ΑΝΟΙΓΜΑ ΤΟΥ ΚΟΥΤΙΟΥ ΤΗΣ</Btn>}
              {/* 15.1.0 · Ιστορικό επιλογών (ίδιο με την TV) */}
              {Array.isArray(d.history) && d.history.length > 1 && (
                <details className="rounded-xl bg-black/30 p-2 text-xs">
                  <summary className="cursor-pointer font-semibold">📜 Ιστορικό επιλογών ({d.history.length})</summary>
                  <ol className="mt-1 space-y-0.5 opacity-80">
                    {d.history.slice().reverse().map((h, i) => (
                      <li key={i}>{h.t === 'pick' ? `🎯 Κουτί της: ${h.no}` : h.t === 'open' ? `📦 Κουτί ${h.no}: ${h.label}` : h.t === 'offer' ? `☎️ Προσφορά: ${h.text}` : h.t === 'deal' ? `🤝 ΣΥΜΦΩΝΙΑ: ${h.text}` : h.t === 'nodeal' ? '✋ ΟΧΙ ΣΥΜΦΩΝΙΑ' : h.t === 'reveal' ? `🎁 Το κουτί της: ${h.label}` : h.t === 'award' ? (h.win ? '🕊️ Ελευθερία + δώρο' : 'Χωρίς ελευθερία') : '💼 Έναρξη'}</li>
                    ))}
                  </ol>
                </details>
              )}
              {['deal', 'revealed'].includes(d.status) && (
                <div className="space-y-2">
                  <div className="font-bold">{d.result?.kind === 'deal' ? `🤝 ΣΥΜΦΩΝΙΑ: ${d.result.text}` : `🎁 Το κουτί της: ${d.result?.text}`}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <Btn color="bg-emerald-600" onClick={() => { up((c) => G.dondAward(c, true)); sfx.ok?.(); }}>🕊️ ΕΛΕΥΘΕΡΙΑ + ΔΩΡΟ</Btn>
                    <Btn onClick={() => up((c) => G.dondAward(c, false))}>Χωρίς ελευθερία</Btn>
                  </div>
                  <p className="text-xs opacity-60">Πρόταση: {d.result?.win ? 'κέρδισε (μεγάλο έπαθλο / συμφωνία)' : 'δεν κέρδισε μεγάλο έπαθλο'}.</p>
                </div>
              )}
              <HypoTablet d={d} up={up} log={log} />
              {WheelPicker}
            </>
          )}
        </div>
      )}
    </Panel>
  );
}
