import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt, deckPhoto } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import { toneOf } from '@/lib/showExtras';
import * as E from '@/lib/campaignEngine';
import * as X from '@/lib/xGames';
import { xGameOf } from '@/data/modes/xGames';

// 24.2.0 · TV: Παιχνίδια & Ειδικά Γεγονότα. Ό,τι είναι κρυφό (κάρτες πόκερ, ποια είναι κάθε γράμμα του Μαντείου)
// δεν φαίνεται ποτέ πριν την αποκάλυψη.
const gold = '#F7E3A8';
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const Chip = ({ id, nameOf, label }) => (
  <div className="flex items-center" style={{ gap: 10, padding: '8px 18px 8px 8px', borderRadius: 999, background: 'rgba(10,6,16,.85)', border: '2px solid rgba(232,194,107,.6)' }}>
    <Face photo={selfieById(id)} name={nameOf(id)} size={56} />
    <div style={{ textAlign: 'left' }}>{label && <div style={{ font: '700 18px Arial', color: '#E8C26B' }}>{label}</div>}<div style={{ font: '900 26px Arial' }}>{nameOf(id)}</div></div>
  </div>
);

export function XGameTV({ cg, nameOf, now = Date.now() }) {
  const g = cg.xgame;
  const def = g && xGameOf(g.id);
  if (!def) return null;
  const photo = movieArt(`${def.photo}_tv`) || movieArt(def.photo);
  const left = X.xSecsLeft(g, now);
  const spinning = g.until && now < g.until && !g.pausedAt && ['roulette', 'slots'].includes(g.id);
  let main = null;
  if (g.id === 'poker') {
    const { hands, bid } = g.data;
    main = g.result ? (
      <>
        <div style={{ font: '900 40px Arial' }}>{hands.map((h) => `${nameOf(h.pid)} ${h.suit === 'truth' ? '💬' : '🔥'}`).join(' · ')}</div>
        <div style={{ font: '900 52px Georgia', color: g.result.bidTrue ? '#5CF08F' : '#FF6B7F' }}>{g.result.bidTrue ? 'ΗΤΑΝ ΑΛΗΘΕΙΑ' : 'ΗΤΑΝ ΨΕΜΑ'} · {g.result.actual}</div>
        <div style={{ font: '800 34px Arial' }}>Χάνει η {nameOf(g.result.loser)} ({X.deltaText(def.lose)}) και κάνει την κάρτα της</div>
      </>
    ) : (
      <>
        <div className="flex justify-center" style={{ gap: 18 }}>{hands.map((h) => <div key={h.pid} style={{ width: 78, height: 110, borderRadius: 12, border: '3px solid #E8C26B', background: 'repeating-linear-gradient(45deg,#3A0E2A 0 10px,#5A1840 10px 20px)', boxShadow: '0 0 24px rgba(232,194,107,.35)' }} />)}</div>
        <div style={{ font: '900 46px Georgia', color: gold }}>{bid ? `${nameOf(bid.by)}: τουλάχιστον ${bid.count} ${X.POKER_SUITS[bid.suit]}` : 'Πρώτη προσφορά…'}</div>
        <div style={{ font: '800 32px Arial', color: '#E0577F' }}>Σειρά: {nameOf(hands[g.data.turn].pid)} — ανεβάζει ή λέει «ΨΕΜΑ!»</div>
      </>
    );
  } else if (g.id === 'roulette') {
    main = g.step === 'empty' ? <div style={{ font: '800 36px Arial' }}>Καμία δεν έχει πια κάτι να δώσει.</div> : (
      <div style={{ font: '900 56px Georgia', color: spinning ? '#E0577F' : gold }}>
        {spinning ? '🎡 Ο τροχός γυρίζει…' : `${nameOf(g.data.a)} → ${nameOf(g.data.b)}`}
        {!spinning && <div style={{ font: '800 34px Arial', color: '#eee', marginTop: 12 }}>{X.PIECE_LABEL[g.data.piece]} · +1 Λεία στην {nameOf(g.data.b)}</div>}
      </div>
    );
  } else if (g.id === 'trial') {
    const votes = Object.values(cg.votes?.ballots || {}).filter(Boolean).length;
    main = (
      <>
        <div style={{ font: '900 44px Georgia', color: gold }}>Κατηγορία: {g.data.charge}</div>
        {!g.result && <div style={{ font: '800 34px Arial', color: '#E0577F' }}>{g.step === 'defense' ? '🎤 Απολογία της κατηγορούμενης' : `🗳️ Ψηφίστε στο κινητό · ${votes} ψήφοι`}</div>}
        {g.result && <div style={{ font: '900 72px Georgia', color: g.result.verdict === 'Ένοχη' ? '#FF6B7F' : '#5CF08F' }}>{g.result.verdict.toUpperCase()}</div>}
        {g.result && <div style={{ font: '800 30px Arial' }}>Ένοχη {g.result.tally['Ένοχη']} · Αθώα {g.result.tally['Αθώα']} · Ασυλία {g.result.tally['Ασυλία']} → {X.deltaText(def.verdicts[g.result.verdict])}</div>}
      </>
    );
  } else if (g.id === 'oracle') {
    const dil = def.dilemmas[Math.min(g.data.idx, def.dilemmas.length - 1)];
    main = g.step === 'choose' ? (
      <>
        <div style={{ font: '800 34px Arial', color: '#eee' }}>{dil.icon} {dil.text}</div>
        <div style={{ font: '900 64px Georgia', color: gold, letterSpacing: 18 }}>{X.oracleLetters(g).map((l) => l.letter).join(' ')}</div>
        <div style={{ font: '800 28px Arial', color: '#E0577F' }}>Μοίρα {g.data.idx + 1} από {def.dilemmas.length}</div>
      </>
    ) : (
      <div className="flex flex-col" style={{ gap: 14 }}>
        {g.data.picks.map((p, i) => <div key={i} style={{ font: '900 40px Arial' }}>{def.fates[p.fate]} → {p.letter} = <span style={{ color: gold }}>{nameOf(p.pid)}</span>{g.data.settled[i] != null ? (g.data.settled[i] ? ' ✅' : ' ⏭') : ''}</div>)}
      </div>
    );
  } else if (g.id === 'slots') {
    const reels = spinning ? ['🎰', '🎰', '🎰'] : g.data.reels;
    main = (
      <>
        <div style={{ fontSize: 150, lineHeight: 1 }}>{reels.join(' ')}</div>
        {!spinning && <div style={{ font: '900 56px Georgia', color: g.data.type === 'curse' || g.data.type === 'bust' ? '#FF6B7F' : '#5CF08F' }}>{X.SLOT_RESULT[g.data.type]}</div>}
        {!spinning && <div style={{ font: '800 32px Arial' }}>{X.deltaText(g.result?.gain) || 'Το πόνταρισμα χάθηκε'}</div>}
      </>
    );
  } else {
    const t = g.id === 'vault' ? def.trials[g.data.trial] : def.penalties[g.data.penalty];
    main = (
      <>
        {g.id === 'vault' && deckPhoto('MARATHON_TRIALS', t.id) && <img src={deckPhoto('MARATHON_TRIALS', t.id)} alt="" style={{ width: 720, maxWidth: '80%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 22 }} />}
        <div style={{ font: '900 44px Georgia', color: gold }}>{t.name}</div>
        <div style={{ font: '700 28px/1.35 Arial', color: '#eee' }}>{t.desc}</div>
        {!g.doneAt && <div className="show-led" style={{ fontSize: 120 }}>{fmt(left)}</div>}
        {g.pausedAt && !g.doneAt && <div style={{ font: '900 46px Arial', color: '#FF9F0A' }}>⏸️ ΠΑΥΣΗ</div>}
        {g.doneAt && <div style={{ font: '900 60px Georgia', color: g.outcome === 'win' ? '#5CF08F' : '#FF6B7F' }}>{g.outcome === 'win' ? 'ΤΑ ΚΑΤΑΦΕΡΕ' : 'ΑΠΕΤΥΧΕ'} · {X.deltaText(g.outcome === 'win' ? def.win : def.lose)}</div>}
      </>
    );
  }
  const people = g.id === 'oracle' ? [g.pid] : g.id === 'poker' ? [] : g.pids?.length ? g.pids : g.pid ? [g.pid] : [];
  return (
    <StudioCanvas tone={toneOf(E.currentAct(cg).continent)}>
      <StudioSet photo={photo} />
      <LogoPlate a={def.kind === 'event' ? 'ΕΙΔΙΚΟ ΓΕΓΟΝΟΣ' : 'ΠΑΙΧΝΙΔΙ'} b={`${def.icon} ${def.title}`} />
      <div className="absolute flex text-white" style={{ left: 120, right: 120, top: 150, bottom: 110, gap: 50 }}>
        {photo && <img src={photo} alt="" style={{ width: 700, height: 394, objectFit: 'cover', borderRadius: 26, boxShadow: '0 0 0 4px #E8C26B, 0 0 70px rgba(232,194,107,.4)' }} />}
        <div className="flex flex-1 flex-col items-center justify-center text-center" style={{ gap: 20 }}>
          {!g.doneAt && !photo && <div style={{ font: '700 26px/1.35 Arial', color: '#ddd' }}>{def.text}</div>}
          {main}
          {people.length > 0 && <div className="flex flex-wrap justify-center" style={{ gap: 16, marginTop: 'auto' }}>{people.map((id) => <Chip key={id} id={id} nameOf={nameOf} label={g.id === 'oracle' ? 'Μαντείο' : g.id === 'trial' ? 'Κατηγορούμενη' : ''} />)}</div>}
        </div>
      </div>
    </StudioCanvas>
  );
}
