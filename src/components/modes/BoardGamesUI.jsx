import React, { useEffect, useState } from 'react';
import * as E from '@/lib/campaignEngine';
import * as BG from '@/lib/boardGames';
import * as IN from '@/lib/intrigue';
import { squareOf } from '@/data/modes/movieBoard';
import { continentOf } from '@/data/modes/campaignContent';
import { PlayerAvatar, colorOf } from '@/components/modes/MovieGameUI';
import { TvBg, PhoneImg, TvThumb } from '@/components/modes/GxArt'; // 32.6.0

// 32.3.0 · Release 3.0 Beta 3: 🏠 Μονόπολη · 🐍 Φιδάκι · 🪤 Ενέδρα · 🤝 Συμμαχίες με προδοσία.

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const nameFn = (players) => (id) => players.find((p) => p.id === id)?.name || '—';

// ---------- Tablet ----------
export function BoardGamesTablet({ cg, up, players = [] }) {
  const [a1, setA1] = useState('');
  const [a2, setA2] = useState('');
  if (!cg) return null;
  const nameOf = nameFn(players);
  const here = BG.contHere(cg);
  const m = cg.mono; const s = cg.snake;
  const amb = cg.board?.ambush;
  const als = (cg.alliances || []).filter((x) => x.act === (cg.act || 0));
  const active = cg.status === 'active';
  return (
    <div className="ui-card space-y-3">
      <h3 className="text-lg font-bold">🎲 Επιτραπέζια & Ίντριγκες</h3>
      {/* 🏠 Μονόπολη — Ήπειρος 2 */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>🏠 Μονόπολη</b>
        {!m ? <button type="button" className="ui-btn ui-btn--primary" disabled={!active || here !== BG.MONO_CONT} onClick={() => up((c) => BG.monoStart(c, players))}>▶ Έναρξη {here !== BG.MONO_CONT ? `(στην ${continentOf(BG.MONO_CONT).name})` : ''}</button> : <>
          <span>{m.done ? '✓ τέλος' : `γύρος ${Math.floor(m.rolls / m.order.length) + 1}/${BG.MONO_ROUNDS} · σειρά: ${nameOf(BG.monoTurnPid(cg))}`}</span>
          {m.pending && <span>· {nameOf(m.pending.pid)} αποφασίζει αγορά</span>}
          {m.pending && <><button type="button" className="ui-btn" onClick={() => up((c) => BG.monoBuy(c, m.pending.pid, true).cg)}>Αγορά</button><button type="button" className="ui-btn" onClick={() => up((c) => BG.monoBuy(c, m.pending.pid, false).cg)}>Πάσο</button></>}
          {!m.done && !m.pending && <button type="button" className="ui-btn" onClick={() => up((c) => BG.monoRoll(c, BG.monoTurnPid(c)).cg)}>🎲 Ζαριά για {nameOf(BG.monoTurnPid(cg))}</button>}
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => BG.monoClose(c))}>Κλείσιμο</button>
        </>}
      </div>
      {/* 🐍 Φιδάκι — Ήπειρος 4 */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>🐍 Φιδάκι</b>
        {!s ? <button type="button" className="ui-btn ui-btn--primary" disabled={!active || here !== BG.SNAKE_CONT} onClick={() => up((c) => BG.snakeStart(c, players))}>▶ Έναρξη {here !== BG.SNAKE_CONT ? `(στην ${continentOf(BG.SNAKE_CONT).name})` : ''}</button> : <>
          <span>{s.winner ? `👑 ${nameOf(s.winner)}` : `σειρά: ${nameOf(BG.snakeTurnPid(cg))}`}</span>
          {!s.winner && <button type="button" className="ui-btn" onClick={() => up((c) => BG.snakeRoll(c, BG.snakeTurnPid(c)).cg)}>🎲 Ζαριά για {nameOf(BG.snakeTurnPid(cg))}</button>}
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => up((c) => BG.snakeClose(c))}>Κλείσιμο</button>
        </>}
      </div>
      {/* 🪤 Ενέδρα */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <b>🪤 Ενέδρα στο ταμπλό</b>
        {!cg.board?.on ? <span className="opacity-70">(όταν παίζει το ταμπλό)</span> : !amb ? <>
          <button type="button" className="ui-btn" onClick={() => up((c) => IN.giveAmbush(c, E.drawPlayer(c, players).pid))}>🎲 Κλήρωση παίκτριας</button>
        </> : <span>{nameOf(amb.owner)} · {amb.sq == null ? 'διαλέγει τετράγωνο στο κινητό…' : `κρυμμένη στο ${amb.sq}`}{amb.hit ? ` · 💥 έπιασε την ${nameOf(amb.hit.pid)}` : ''}</span>}
        {IN.ambushNeedsCarry(cg) && <button type="button" className="ui-btn ui-btn--primary" onClick={() => up((c) => IN.ambushCarry(c))}>🍢 Σούβλα στο επόμενο τετράγωνο ✔</button>}
      </div>
      {/* 🤝 Συμμαχίες */}
      <div className="space-y-1 text-sm">
        <b>🤝 Συμμαχίες (πίστη +{IN.ALLY_PAY.both} στις δύο · προδοσία +{IN.ALLY_PAY.traitor} / {IN.ALLY_PAY.betrayed})</b>
        <div className="flex flex-wrap items-center gap-2">
          {[[a1, setA1], [a2, setA2]].map(([v, set], k) => (
            <select key={k} className="ui-input" value={v} onChange={(e) => set(e.target.value)} aria-label={`Σύμμαχος ${k + 1}`}>
              <option value="">— παίκτρια {k + 1} —</option>
              {players.filter((p) => !IN.allianceOf(cg, p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          ))}
          <button type="button" className="ui-btn ui-btn--primary" disabled={!a1 || !a2 || a1 === a2 || !active} onClick={() => { up((c) => IN.makeAlliance(c, a1, a2)); setA1(''); setA2(''); }}>🤝 Συμμαχία</button>
          {als.some((x) => !x.done) && <button type="button" className="ui-btn" onClick={() => up((c) => IN.revealAlliances(c, players))}>🗡️ Αποκάλυψη τώρα</button>}
        </div>
        {als.map((x) => <div key={x.id}>{nameOf(x.a)} 🤝 {nameOf(x.b)} {x.done ? (x.res === 'loyal' ? '· πιστές' : x.res === 'betray' ? '· 🗡️ προδοσία' : '· προδόθηκαν και οι δύο') : '· (κρυφές επιλογές — αποκάλυψη στο κλείσιμο της πράξης)'}</div>)}
      </div>
    </div>
  );
}

// ---------- Κινητό ----------
export function BoardGamesPhone({ cg, me, sendAction }) {
  const [sq, setSq] = useState('');
  if (!cg || !me?.id) return null;
  const blocks = [];
  const m = cg.mono;
  if (m && !m.done && m.order.includes(me.id)) {
    const mine = BG.monoTurnPid(cg) === me.id;
    const pend = m.pending?.pid === me.id ? BG.MONO_BOARD.find((q) => q.cont === m.pending.cont) : null;
    blocks.push(
      <div key="m" className="ui-card space-y-2 text-center">
        <PhoneImg slot="gx_mono" />
        <div className="text-xs font-bold uppercase tracking-widest">🏠 ΜΟΝΟΠΟΛΗ · 🪙 {E.statsOf(cg, me.id).tokens} tokens · 🏠 {BG.monoOwned(cg, me.id).length}</div>
        <div className="text-sm">Είσαι στο: <b>{BG.MONO_BOARD[m.pos[me.id]]?.title}</b>{m.jail[me.id] ? ' ⛓️' : ''}</div>
        {pend ? <>
          <div className="font-bold">Αγοράζεις την {pend.title} για {pend.price} token;</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="ui-btn ui-btn--primary" disabled={!E.canPayTokens(cg, me.id, pend.price)} onClick={() => sendAction('cg_mono', { value: 'buy' })}>🏠 ΑΓΟΡΑ</button>
            <button type="button" className="ui-btn" onClick={() => sendAction('cg_mono', { value: 'pass' })}>ΠΑΣΟ</button>
          </div>
        </> : mine ? <>
          {m.jail[me.id] && <button type="button" className="ui-btn w-full" disabled={!E.canPayTokens(cg, me.id, BG.MONO_JAIL_TOKENS)} onClick={() => sendAction('cg_mono', { value: 'jailpay' })}>🪙 Έξοδος από Φυλακή ({BG.MONO_JAIL_TOKENS} token)</button>}
          <button type="button" className="ui-btn ui-btn--primary w-full" style={{ minHeight: 80, fontSize: 26 }} onClick={() => sendAction('cg_mono', { value: 'roll' })}>🎲 ΡΙΞΕ</button>
        </> : <div className="text-sm opacity-80">Περίμενε τη σειρά σου</div>}
      </div>,
    );
  }
  const s = cg.snake;
  if (s && !s.winner && s.order.includes(me.id)) {
    blocks.push(
      <div key="s" className="ui-card space-y-2 text-center">
        <PhoneImg slot="gx_snake" />
        <div className="text-xs font-bold uppercase tracking-widest">🐍 ΦΙΔΑΚΙ · είσαι στο {s.pos[me.id]}/{BG.SNAKE_SIZE}</div>
        {BG.snakeTurnPid(cg) === me.id ? <button type="button" className="ui-btn ui-btn--primary w-full" style={{ minHeight: 80, fontSize: 26 }} onClick={() => sendAction('cg_snake', {})}>🎲 ΡΙΞΕ</button> : <div className="text-sm opacity-80">Περίμενε τη σειρά σου</div>}
      </div>,
    );
  }
  const amb = cg.board?.ambush;
  if (amb && amb.owner === me.id && amb.sq == null) {
    blocks.push(
      <div key="a" className="ui-card space-y-2">
        <PhoneImg slot="gx_ambush" />
        <b>🪤 Κρύψε την ενέδρα σου</b>
        <div className="text-xs opacity-80">Μόνο εσύ το ξέρεις. Όποια άλλη πέσει εκεί γυρίζει τον 2ο Τροχό.</div>
        <select className="ui-input w-full" value={sq} onChange={(e) => setSq(e.target.value)} aria-label="Τετράγωνο ενέδρας">
          <option value="">— τετράγωνο —</option>
          {IN.AMBUSH_SQUARES.map((i) => <option key={i} value={i}>{i} · {squareOf(i).title}</option>)}
        </select>
        <button type="button" className="ui-btn ui-btn--primary w-full" disabled={!sq} onClick={() => sendAction('cg_ambush', { sq: Number(sq) })}>🪤 ΚΡΥΨΕ</button>
      </div>,
    );
  }
  if (amb?.hit?.pid === me.id && IN.ambushNeedsCarry(cg)) blocks.push(<div key="as" className="ui-card space-y-2 text-center"><PhoneImg slot="gx_ambush_souvla" /><div className="text-2xl font-black">🍢 ΣΟΥΒΛΑ</div><div className="text-sm">{IN.AMBUSH_SOUVLA_TEXT}</div></div>); // 32.9.2
  if (amb && amb.owner === me.id && amb.sq != null) blocks.push(<div key="a2" className="ui-card text-sm">🪤 Η ενέδρα σου είναι στο <b>{amb.sq}</b>{amb.hit ? ' · 💥 έπιασε!' : ''}</div>);
  const al = IN.allianceOf(cg, me.id);
  if (al) {
    const my = al.choice[me.id];
    blocks.push(
      <div key="al" className="ui-card space-y-2 text-center">
        <PhoneImg slot="gx_ally_loyal" />
        <b>🤝 Συμμαχία σε αυτή την πράξη</b>
        <div className="text-xs opacity-80">Κρυφά: πίστη ή προδοσία. Αποκάλυψη στο κλείσιμο της πράξης.</div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={`ui-btn ${my === 'loyal' ? 'ui-btn--primary' : ''}`} onClick={() => sendAction('cg_ally', { value: 'loyal' })}>🤝 ΠΙΣΤΗ</button>
          <button type="button" className={`ui-btn ${my === 'betray' ? 'ui-btn--danger' : ''}`} onClick={() => sendAction('cg_ally', { value: 'betray' })}>🗡️ ΠΡΟΔΟΣΙΑ</button>
        </div>
      </div>,
    );
  }
  return blocks.length ? <>{blocks}</> : null;
}

// ---------- TV ----------
export function BoardGamesTV({ cg, players = [] }) {
  const now = useNow(300);
  if (!cg) return null;
  const nameOf = nameFn(players);
  const pawns = (posMap, i) => Object.entries(posMap || {}).filter(([, p]) => p === i).map(([id]) => <PlayerAvatar key={id} name={nameOf(id)} color={colorOf(players, id)} size={26} />);
  const reveal = (cg.alliances || []).find((x) => x.done && x.revealedAt && now - x.revealedAt < 9000);
  if (reveal) {
    return <div className="vg-team"><div className="vg-team__card"><TvBg slot={reveal.res === 'loyal' ? 'gx_ally_loyal' : 'gx_ally_betray'} /><div className="vg-team__tag">🤝 ΣΥΜΜΑΧΙΑ · ΑΠΟΚΑΛΥΨΗ</div><div className="vg-team__name">{nameOf(reveal.a)} {reveal.choice[reveal.a] === 'betray' ? '🗡️' : '🤝'} · {reveal.choice[reveal.b] === 'betray' ? '🗡️' : '🤝'} {nameOf(reveal.b)}</div><div className={`vg-seal ${reveal.res === 'loyal' ? 'is-deal' : 'is-nodeal'}`}>{reveal.res === 'loyal' ? 'ΠΙΣΤΕΣ' : 'ΠΡΟΔΟΣΙΑ'}</div></div></div>;
  }
  const hit = cg.board?.ambush?.hit;
  if (hit && now - hit.at < 6000) return <div className="vg-team"><div className="vg-team__card"><TvBg slot="gx_ambush" /><div className="vg-team__burst">🪤</div><div className="vg-team__title">ΕΝΕΔΡΑ!</div><div className="vg-team__name">{nameOf(hit.pid)} έπεσε στην παγίδα της {nameOf(cg.board.ambush.owner)}</div></div></div>;
  if (cg.wheel && !cg.wheel.done) return null; // ο Τροχός (νοίκι/φίδι) φαίνεται πάνω από το ταμπλό
  if (IN.ambushNeedsCarry(cg)) return <div className="vg-team"><div className="vg-team__card"><TvBg slot="gx_ambush_souvla" /><div className="vg-team__tag">🪤 ΕΝΕΔΡΑ</div><div className="vg-team__title">🍢 ΣΟΥΒΛΑ</div><div className="vg-team__name">{nameOf(cg.board.ambush.hit.pid)} → επόμενο τετράγωνο</div><div className="vg-team__text">{IN.AMBUSH_SOUVLA_TEXT}</div></div></div>; // 32.9.2
  const m = cg.mono;
  if (m && (!m.done || now - (m.doneAt || 0) < 12000)) {
    const L = m.last;
    return (
      <div className="vg-team"><div className="vg-team__card" style={{ justifyContent: 'flex-start' }}>
        <TvBg slot="gx_mono" />
        <div className="vg-team__tag">🏠 ΜΟΝΟΠΟΛΗ · {m.done ? 'ΤΕΛΟΣ' : `ΓΥΡΟΣ ${Math.floor(m.rolls / m.order.length) + 1}/${BG.MONO_ROUNDS} · ΣΕΙΡΑ: ${nameOf(BG.monoTurnPid(cg))}`}</div>
        <div className="vg-mono">
          {BG.MONO_BOARD.map((q, i) => (
            <div key={i} className={`vg-mono__sq is-${q.kind} ${L?.to === i ? 'is-hot' : ''}`} style={q.kind === 'prop' && m.owner[q.cont] ? { borderColor: colorOf(players, m.owner[q.cont]) } : undefined}>
              <small>{q.icon} {q.kind === 'prop' ? `🪙${q.price}` : ''}</small><b>{q.title}</b>
              {q.kind === 'prop' && m.owner[q.cont] && <small>👑 {nameOf(m.owner[q.cont])}</small>}
              <span className="vg-mono__pawns">{pawns(m.pos, i)}</span>
            </div>
          ))}
        </div>
        {L && now - L.at < 7000 && <div className="vg-team__text">{L.card && <TvThumb slot={L.kind === 'chance' ? 'gx_mono_chance' : 'gx_mono_chest'} />}🎲 {nameOf(L.pid)} {L.value ? `έφερε ${L.value} → ` : ''}{BG.MONO_BOARD[L.to]?.title || ''}{L.card ? ` · ${L.card}` : ''}</div>}
        {m.pending && <div className="vg-team__name">🏠 {nameOf(m.pending.pid)}: ΑΓΟΡΑ ή ΠΑΣΟ;</div>}
      </div></div>
    );
  }
  const s = cg.snake;
  if (s && (!s.winner || now - (s.wonAt || 0) < 12000)) {
    const L = s.last;
    const cells = Array.from({ length: BG.SNAKE_SIZE }, (_, k) => BG.SNAKE_SIZE - k);
    return (
      <div className="vg-team"><div className="vg-team__card" style={{ justifyContent: 'flex-start' }}>
        <TvBg slot="gx_snake" />
        <div className="vg-team__tag">🐍 ΦΙΔΑΚΙ · {s.winner ? `👑 ${nameOf(s.winner)}` : `ΣΕΙΡΑ: ${nameOf(BG.snakeTurnPid(cg))}`}</div>
        <div className="vg-snake">
          {cells.map((n) => (
            <div key={n} className={`vg-snake__c ${BG.LADDERS[n] ? 'is-ladder' : ''} ${BG.SNAKES[n] ? 'is-snake' : ''} ${L?.to === n ? 'is-hot' : ''}`}>
              <small>{n}</small>{BG.LADDERS[n] ? <b>🪜→{BG.LADDERS[n]}</b> : BG.SNAKES[n] ? <b>🐍→{BG.SNAKES[n]}</b> : n === BG.SNAKE_SIZE ? <b>👑</b> : null}
              <span className="vg-mono__pawns">{pawns(s.pos, n)}</span>
            </div>
          ))}
        </div>
        {L && now - L.at < 7000 && <div className="vg-team__text">{L.kind !== 'step' && <TvThumb slot={L.kind === 'ladder' ? 'gx_snake_ladder' : 'gx_snake_bite'} />}🎲 {nameOf(L.pid)} έφερε {L.value} → {L.to}{L.kind === 'ladder' ? ' · 🪜 ΣΚΑΛΑ + ΔΩΡΟ!' : L.kind === 'snake' ? ' · 🐍 ΦΙΔΙ + ΠΟΙΝΗ!' : ''}</div>}
      </div></div>
    );
  }
  return null;
}
