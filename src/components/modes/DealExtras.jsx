import React, { useState } from 'react';
import * as DX from '@/lib/dealExtras';
import * as E from '@/lib/campaignEngine';
import { selfieById } from '@/lib/selfies';
import { useTick } from '@/lib/modeKit';
import { request } from '@/api/apiClient';
import { makeCertificateBlob, sharePoster } from '@/lib/posterImage';

// 34.2.0 · 🎡 Τροχός κανόνα · 🎲 Στοίχημα · 🧊 Πάγωμα · ⚔️ Μάχη ζωής · 💣 Βόμβα · 🤝 Πούλημα ποινής · 📶 Σκάλα · 🔥 Χάρτης ποινών ·
// 📜 Πιστοποιητικό νικήτριας · 📖 Ημερολόγιο παίκτριας. Tablet/κινητό: γυαλί + ελαφρύ 3D · TV: κινούμενο 3D.

const Face = ({ pid, name, cls = 'dx-ph' }) => {
  const url = pid ? selfieById(pid) : '';
  return url ? <img src={url} alt="" className={cls} /> : <span className={cls}>{(name || '?').slice(0, 1)}</span>;
};
const nameFrom = (players) => (id) => players.find((p) => p.id === id)?.name || '—';
const fmtDate = (v) => { const t = new Date(v); return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('el-GR', { day: 'numeric', month: 'short', year: 'numeric' }); };

function Hp({ v }) {
  return <div className={`dx-hp ${v <= 30 ? 'is-low' : ''}`}><i style={{ width: `${(v / DX.HP_MAX) * 100}%` }} /></div>;
}

// ================================================================ Tablet
export function DealExtrasTablet({ cg, players, target, up, log }) {
  const busy = !!(cg.bomb?.state === 'run' || (cg.bet && !cg.bet.done) || (cg.hpDuel && !cg.hpDuel.done));
  useTick(busy || !!cg.sale, 1000);
  const nm = nameFrom(players);
  const [foe, setFoe] = useState('');
  const [secs, setSecs] = useState(60);
  const rule = DX.actRuleOf(DX.activeActRule(cg));
  const frozen = target && DX.isFrozen(cg, target);
  const heat = DX.heatMap(cg, players.filter((p) => !p.bot));
  const maxPen = Math.max(1, ...heat.map((h) => h.pens));
  const d = cg.hpDuel;
  const b = cg.bet;
  const bomb = cg.bomb;
  return (
    <div className="mvg-glass mvg-3d space-y-3 p-3">
      <div className="font-bold">🎡 Κανόνας · 🎲 Στοίχημα · 🧊 Πάγωμα · ⚔️ Μάχη · 💣 Βόμβα · 📶 Σκάλα · 🔥 Ποινές</div>

      {/* 🎡 Τροχός κανόνα πράξης */}
      <div className="mvg-glass flex flex-wrap items-center gap-3 p-3">
        <button type="button" className="dx-key dx-key--gold" onClick={() => { up((c) => DX.spinActRule(c)); log('🎡 Τροχός κανόνα πράξης'); }}><span>🎡 ΤΡΟΧΟΣ ΚΑΝΟΝΑ</span><small>γυρίζει στην TV</small></button>
        {rule ? <span className="dx-badge3d gx-pop"><span className="dx-ph">{rule.icon}</span>{rule.label}</span> : <span className="text-sm opacity-60">Κανένας κανόνας σε αυτή την πράξη</span>}
        {rule && <button type="button" className="dx-key dx-key--dark ml-auto" style={{ minHeight: 44 }} onClick={() => up((c) => DX.clearActRule(c))}>✕</button>}
      </div>

      {/* 🧊 Πάγωμα & 💣 Βόμβα & 🎲 Στοίχημα για την επιλεγμένη */}
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className={`dx-key ${frozen ? 'dx-key--gold' : 'dx-key--dark'}`} style={frozen ? undefined : { backgroundColor: '#2B6CB0' }} disabled={!target}
          onClick={() => { up((c) => (frozen ? DX.unfreeze(c, target) : DX.freeze(c, target))); log(`${frozen ? '🔥 Ξεπάγωμα' : '🧊 Πάγωμα'}: ${nm(target)}`); }}>
          <span>{frozen ? '🔥 ΞΕΠΑΓΩΜΑ' : '🧊 ΠΑΓΩΜΑ'}</span><small>{frozen ? 'ξαναπαίρνει πόντους' : 'χωρίς πόντους στην πράξη'}</small>
        </button>
        <button type="button" className="dx-key dx-key--amber" disabled={!target || (b && !b.done)} onClick={() => { up((c) => DX.openBet(c, target)); log(`🎲 Στοίχημα για ${nm(target)}`); }}>
          <span>🎲 ΣΤΟΙΧΗΜΑ</span><small>{DX.BET_SECS}″ · 1 Token</small>
        </button>
        <button type="button" className="dx-key dx-key--red" disabled={!target || bomb?.state === 'run'} onClick={() => { up((c) => DX.armBomb(c, target, secs)); log(`💣 Βόμβα ${secs}″: ${nm(target)}`); }}>
          <span>💣 ΒΟΜΒΑ</span><small>{secs}″ · {DX.BOMB_PENALTY} αν σκάσει</small>
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm"><span className="opacity-70">Χρόνος βόμβας:</span>
        {DX.BOMB_SECS.map((s) => <button key={s} type="button" className={`dx-key dx-key--dark ${secs === s ? 'is-on' : ''}`} style={{ minHeight: 40 }} onClick={() => setSecs(s)}>{s}″</button>)}
      </div>

      {bomb && (
        <div className="mvg-glass flex flex-wrap items-center gap-3 p-3">
          <span className="text-3xl">{bomb.state === 'boom' ? '💥' : bomb.state === 'defused' ? '✂️' : '💣'}</span>
          <b>{nm(bomb.pid)}</b>
          <span className="text-2xl font-black tabular-nums">{bomb.state === 'run' ? `${DX.bombLeft(cg)}″` : bomb.state === 'boom' ? 'ΕΣΚΑΣΕ' : 'ΑΠΕΝΕΡΓΟΠΟΙΗΘΗΚΕ'}</span>
          {bomb.state === 'run' && <button type="button" className="dx-key dx-key--dark ml-auto" style={{ backgroundColor: '#2F9E63' }} onClick={() => { up((c) => DX.defuseBomb(c)); log(`✂️ ${nm(bomb.pid)} απενεργοποίησε τη βόμβα`); }}>✂️ ΤΑ ΚΑΤΑΦΕΡΕ</button>}
          {bomb.state === 'run' && <button type="button" className="dx-key dx-key--red" onClick={() => { up((c) => DX.explodeBomb(c)); log(`💥 Βόμβα: ${nm(bomb.pid)}`); }}>💥 ΣΚΑΣΕ</button>}
          {bomb.state !== 'run' && <button type="button" className="dx-key dx-key--dark ml-auto" style={{ minHeight: 44 }} onClick={() => up((c) => DX.clearBomb(c))}>✕</button>}
        </div>
      )}

      {b && (
        <div className="mvg-glass space-y-2 p-3">
          <div className="flex items-center gap-3"><span className="text-2xl">🎲</span><b>Στοίχημα: {nm(b.pid)}</b><span className="ml-auto text-xl font-black tabular-nums">{b.done ? (b.result === 'yes' ? 'ΤΑ ΚΑΤΑΦΕΡΕ' : 'ΔΕΝ ΤΑ ΚΑΤΑΦΕΡΕ') : `${DX.betLeft(cg)}″`}</span></div>
          <div className="text-sm">✅ Θα τα καταφέρει: {Object.values(b.picks).filter((p) => p === 'yes').length} · ❌ Δεν θα τα καταφέρει: {Object.values(b.picks).filter((p) => p === 'no').length}</div>
          {!b.done ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="dx-key dx-key--dark" style={{ backgroundColor: '#2F9E63' }} onClick={() => { up((c) => DX.resolveBet(c, true)); log(`🎲 ${nm(b.pid)}: τα κατάφερε`); }}>✅ ΤΑ ΚΑΤΑΦΕΡΕ</button>
              <button type="button" className="dx-key dx-key--red" onClick={() => { up((c) => DX.resolveBet(c, false)); log(`🎲 ${nm(b.pid)}: δεν τα κατάφερε`); }}>❌ ΔΕΝ ΤΑ ΚΑΤΑΦΕΡΕ</button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">🏆 Κέρδισαν +{DX.BET_WIN_TOKENS} Tokens: <b>{(b.winners || []).map(nm).join(', ') || '—'}</b><button type="button" className="dx-key dx-key--dark ml-auto" style={{ minHeight: 40 }} onClick={() => up((c) => DX.closeBet(c))}>✕</button></div>
          )}
        </div>
      )}

      {/* ⚔️ Μάχη ζωής */}
      <div className="mvg-glass space-y-2 p-3">
        {!d ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm">⚔️ <b>{target ? nm(target) : 'επίλεξε παίκτρια'}</b> εναντίον</span>
            <select className="ui-input !w-auto" value={foe} onChange={(e) => setFoe(e.target.value)} aria-label="Αντίπαλη">
              <option value="">—</option>
              {players.filter((p) => p.id !== target).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" className="dx-key dx-key--red ml-auto" disabled={!target || !foe || foe === target} onClick={() => { up((c) => DX.startHpDuel(c, target, foe)); log(`⚔️ Μάχη ζωής: ${nm(target)} εναντίον ${nm(foe)}`); }}>
              <span>⚔️ ΜΑΧΗ ΖΩΗΣ</span><small>{DX.HP_SECS}″ · +{DX.HP_PRIZE} στη νικήτρια</small>
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[d.a, d.b].map((p) => <div key={p} className="space-y-1"><span className="dx-badge3d"><Face pid={p} name={nm(p)} />{nm(p)} · {d.hp[p]}</span><Hp v={d.hp[p]} /></div>)}
            </div>
            <div className="flex items-center gap-2 text-sm">
              {d.done ? <b>{d.winner ? `🏆 ${nm(d.winner)} +${DX.HP_PRIZE}` : '🤝 Ισοπαλία'}</b> : <b className="text-xl tabular-nums">⏱ {DX.hpLeft(cg)}″</b>}
              {!d.done && <button type="button" className="dx-key dx-key--gold ml-auto" style={{ minHeight: 44 }} onClick={() => { up((c) => DX.finishHpDuel(c)); log('⚔️ Τέλος μάχης ζωής'); }}>🏁 ΤΕΛΟΣ</button>}
              {d.done && <button type="button" className="dx-key dx-key--dark ml-auto" style={{ minHeight: 44 }} onClick={() => up((c) => DX.closeHpDuel(c))}>✕</button>}
            </div>
          </>
        )}
      </div>

      {/* 🤝 Πούλημα ποινής (το προτείνει η παίκτρια του Τροχού από το κινητό) */}
      {cg.sale && (
        <div className="mvg-glass flex flex-wrap items-center gap-3 p-3 text-sm">🤝 <b>{nm(cg.sale.from)}</b> προσφέρει την ποινή της στην <b>{nm(cg.sale.to)}</b> · περιμένει απάντηση
          <button type="button" className="dx-key dx-key--dark ml-auto" style={{ minHeight: 40 }} onClick={() => up((c) => DX.cancelSale(c))}>✕ Ακύρωση</button>
        </div>
      )}

      {/* 📶 Σκάλα & 🔥 Χάρτης ποινών */}
      <button type="button" className="dx-key dx-key--gold w-full" onClick={() => { up((c) => DX.showStairs(c)); log('📶 Σκάλα κατάταξης στην TV'); }}><span>📶 ΣΚΑΛΑ ΚΑΤΑΤΑΞΗΣ ΣΤΗΝ TV</span><small>{DX.STAIRS_MS / 1000}″</small></button>
      <div className="mvg-glass space-y-2 p-3">
        <div className="text-sm font-bold">🔥 Χάρτης ποινών (πόσες φορές έχασε πόντους · Καταζητούμενη)</div>
        <div className="dx-heat">{heat.map((h) => (
          <div key={h.id} className="dx-heat-row"><span className="truncate">{h.name}</span><span className="dx-heat-bar"><i style={{ width: `${(h.pens / maxPen) * 100}%` }} /></span><span className="tabular-nums">{h.pens} · ⭐{h.wanted}</span></div>
        ))}</div>
      </div>
    </div>
  );
}

// ================================================================ Κινητό
export function DealExtrasPhone({ cg, me, players, sendAction }) {
  const busy = !!((cg.bet && !cg.bet.done) || (cg.hpDuel && !cg.hpDuel.done) || cg.bomb?.state === 'run');
  useTick(busy, 1000);
  if (!cg || !me) return null;
  const nm = nameFrom(players);
  const rule = DX.actRuleOf(DX.activeActRule(cg));
  const b = cg.bet;
  const d = cg.hpDuel;
  const s = E.statsOf(cg, me.id);
  const wheelMine = cg.wheel && !cg.wheel.done && cg.wheel.pid === me.id && !cg.sale;
  const offerToMe = cg.sale && cg.sale.to === me.id;
  return (
    <>
      {rule && rule.id !== 'normal' && <div className="mvg-glass mvg-3d gx-pop flex items-center gap-3 p-3"><span className="dx-badge3d"><span className="dx-ph">{rule.icon}</span>{rule.label}</span><span className="text-sm text-white/70">{rule.text}</span></div>}
      {DX.isFrozen(cg, me.id) && <div className="mvg-glass mvg-3d gx-pop p-3 text-center"><div className="text-4xl">🧊</div><b>ΕΙΣΑΙ ΠΑΓΩΜΕΝΗ</b><div className="text-sm text-white/70">Σε αυτή την πράξη δεν κερδίζεις ούτε χάνεις πόντους.</div></div>}
      {cg.bomb?.state === 'run' && cg.bomb.pid === me.id && <div className="mvg-glass mvg-3d gx-pop p-3 text-center"><div className="text-5xl">💣</div><b className="text-3xl tabular-nums">{DX.bombLeft(cg)}″</b><div className="text-sm text-white/70">Ολοκλήρωσε τη δοκιμασία πριν σκάσει ({DX.BOMB_PENALTY} πόντοι).</div></div>}

      {b && !b.done && b.pid !== me.id && DX.betLeft(cg) > 0 && (
        <div className={`gx-flip ${b.picks[me.id] ? 'is-flipped' : ''}`}>
          <div className="gx-flip-inner">
            <div className="gx-face mvg-glass mvg-3d space-y-3 p-4 text-center">
              <div className="text-xs font-bold uppercase tracking-widest text-white/60">🎲 Στοίχημα · ⏱ {DX.betLeft(cg)}″ · έχεις {s.tokens} Tokens</div>
              <Face pid={b.pid} name={nm(b.pid)} cls="mx-auto block h-20 w-20 rounded-full border-4 border-[color:var(--pg-e8c26b,#E8C26B)] object-cover" />
              <div className="text-xl font-black">Θα τα καταφέρει η {nm(b.pid)};</div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="dx-key dx-key--dark" style={{ backgroundColor: '#2F9E63' }} disabled={!E.canPayTokens(cg, me.id, 1)} onClick={() => sendAction('cg_bet', { value: 'yes' })}><span>✅ ΝΑΙ</span><small>1 Token</small></button>
                <button type="button" className="dx-key dx-key--red" disabled={!E.canPayTokens(cg, me.id, 1)} onClick={() => sendAction('cg_bet', { value: 'no' })}><span>❌ ΟΧΙ</span><small>1 Token</small></button>
              </div>
            </div>
            <div className="gx-face gx-face-back mvg-glass flex flex-col items-center justify-center gap-2 p-4 text-center">
              <div className="text-5xl">🎲</div><b className="text-xl">Πόνταρες: {b.picks[me.id] === 'yes' ? 'ΘΑ ΤΑ ΚΑΤΑΦΕΡΕΙ' : 'ΔΕΝ ΘΑ ΤΑ ΚΑΤΑΦΕΡΕΙ'}</b><span className="text-sm text-white/60">Αν βρεις: +{DX.BET_WIN_TOKENS} Tokens</span>
            </div>
          </div>
        </div>
      )}
      {b && b.done && b.picks[me.id] && <div className="mvg-glass gx-pop p-3 text-center text-lg font-black">{(b.winners || []).includes(me.id) ? `🎉 Κέρδισες το στοίχημα: +${DX.BET_WIN_TOKENS} Tokens` : '😬 Έχασες το στοίχημα'}</div>}

      {d && (
        <div className="mvg-glass mvg-3d space-y-3 p-4">
          <div className="text-center text-xs font-bold uppercase tracking-widest text-white/60">⚔️ Μάχη ζωής · {d.done ? 'τέλος' : `⏱ ${DX.hpLeft(cg)}″`}</div>
          {[d.a, d.b].map((p) => {
            const mine = me.id === d.a || me.id === d.b;
            const left = DX.HP_HITS - (d.hits[me.id] || 0);
            return (
              <button key={p} type="button" className="dx-key dx-key--dark w-full" style={{ alignItems: 'stretch' }} disabled={mine || d.done || left <= 0} onClick={() => sendAction('cg_hp', { target: p })}>
                <span className="flex items-center gap-2"><Face pid={p} name={nm(p)} cls="h-9 w-9 rounded-full object-cover" />{nm(p)}<b className="ml-auto tabular-nums">{d.hp[p]}</b></span>
                <Hp v={d.hp[p]} />
                {!mine && !d.done && <small>👊 πάτα για χτύπημα · σου μένουν {left}</small>}
              </button>
            );
          })}
          {d.done && <div className="text-center text-lg font-black">{d.winner ? `🏆 ${nm(d.winner)} +${DX.HP_PRIZE}` : '🤝 Ισοπαλία'}</div>}
        </div>
      )}

      {wheelMine && E.canPayTokens(cg, me.id, 1) && (
        <details className="mvg-glass mvg-3d p-3">
          <summary className="cursor-pointer font-bold">🤝 Πούλησε την ποινή σου (1 Token στην αγοράστρια)</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">{players.filter((p) => p.id !== me.id && !p.bot).map((p) => (
            <button key={p.id} type="button" className="dx-key dx-key--amber" style={{ minHeight: 52 }} onClick={() => sendAction('cg_sell', { target: p.id })}>{p.name}</button>
          ))}</div>
        </details>
      )}
      {offerToMe && (
        <div className="mvg-glass mvg-3d gx-pop space-y-3 p-4 text-center">
          <div className="text-4xl">🤝</div>
          <b className="text-lg">Η {nm(cg.sale.from)} σου πουλάει την ποινή της</b>
          <div className="text-sm text-white/70">Αν δεχτείς, παίρνεις εσύ την ποινή και κερδίζεις 1 Token.</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="dx-key dx-key--dark" style={{ backgroundColor: '#2F9E63' }} onClick={() => sendAction('cg_sell_ok', { value: 'yes' })}>✅ ΔΕΧΟΜΑΙ</button>
            <button type="button" className="dx-key dx-key--red" onClick={() => sendAction('cg_sell_ok', { value: 'no' })}>🙅 ΟΧΙ</button>
          </div>
        </div>
      )}
    </>
  );
}

// 📜 Πιστοποιητικό νικήτριας (εικόνα για αποθήκευση/κοινοποίηση)
export function CertificateButton({ me, score, subtitle }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const blob = await makeCertificateBlob({ name: me.name, score, photo: selfieById(me.id), subtitle }); if (blob) await sharePoster(blob, 'deal-of-tempations-pistopoiitiko.jpg'); } finally { setBusy(false); }
  };
  return <button type="button" className="dx-key dx-key--gold mt-2 w-full" disabled={busy} onClick={go}><span>📜 ΤΟ ΠΙΣΤΟΠΟΙΗΤΙΚΟ ΝΙΚΗΤΡΙΑΣ</span><small>{busy ? 'ετοιμάζεται…' : 'αποθήκευση ή κοινοποίηση'}</small></button>;
}

// 📖 Ημερολόγιο παίκτριας: όλες οι προηγούμενες βραδιές της
export function PlayerDiary({ me, sessionCode }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(null);
  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && list === null) {
      try { const r = await request('POST', '/api/entities/player-diary', { sessionCode, playerId: me.id }); setList(r?.list || []); } catch { setList([]); }
    }
  };
  const wins = (list || []).filter((x) => x.won).length;
  return (
    <div className="mvg-glass mvg-3d p-3">
      <button type="button" className="flex w-full items-center gap-2 text-left font-bold" onClick={toggle}>📖 Το ημερολόγιό μου<span className="ml-auto text-white/50">{open ? '▲' : '▼'}</span></button>
      {open && (list === null ? <div className="mt-2 text-sm text-white/60">Φόρτωση…</div> : list.length === 0 ? <div className="mt-2 text-sm text-white/60">Αυτή είναι η πρώτη σου βραδιά.</div> : (
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-2"><span className="dx-badge3d text-sm"><span className="dx-ph">🎬</span>{list.length} βραδιές</span>{wins > 0 && <span className="dx-badge3d text-sm"><span className="dx-ph">👑</span>{wins} νίκες</span>}</div>
          {list.map((x, i) => (
            <div key={i} className="gx-pop flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2 text-sm" style={{ animationDelay: `${i * 60}ms` }}>
              <span className="text-xl">{x.won ? '👑' : x.place === 2 ? '🥈' : x.place === 3 ? '🥉' : '🎬'}</span>
              <span>{fmtDate(x.date)}</span>
              <b className="ml-auto">{x.place ? `${x.place}η / ${x.of}` : '—'} · {x.score} π.</b>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ================================================================ TV
export function DealExtrasTV({ cg, players = [] }) {
  const now = Date.now();
  const ruleNew = cg?.actRule && now - cg.actRule.at < 9000;
  const betOn = cg?.bet && (!cg.bet.done || now - (cg.bet.doneAt || 0) < 8000);
  const hpOn = cg?.hpDuel && (!cg.hpDuel.done || now - (cg.hpDuel.doneAt || 0) < 8000);
  const bombOn = cg?.bomb && (cg.bomb.state === 'run' || now - (cg.bomb.doneAt || 0) < 6000);
  const stairs = DX.stairsOn(cg, now);
  useTick(!!(ruleNew || betOn || hpOn || bombOn || stairs), 500);
  if (!cg) return null;
  const nm = nameFrom(players);
  let view = null;
  if (bombOn) {
    const bm = cg.bomb;
    const left = DX.bombLeft(cg, now);
    view = (
      <div className="mvg-glass mvg-sheen gx-takeover-card dx-tv-card space-y-4">
        <div className="mvg-title3d text-4xl font-black tracking-widest">💣 ΒΟΜΒΑ</div>
        {bm.state === 'run' ? <span className={`dx-bomb ${left <= 10 ? 'is-hot' : ''}`}>💣</span> : <span className="dx-boom">{bm.state === 'boom' ? '💥' : '✂️'}</span>}
        <div className="dx-tv-name">{nm(bm.pid)}</div>
        <div className="dx-tv-big">{bm.state === 'run' ? `${left}″` : bm.state === 'boom' ? `${DX.BOMB_PENALTY} ΠΟΝΤΟΙ` : 'ΑΠΕΝΕΡΓΟΠΟΙΗΘΗΚΕ'}</div>
      </div>
    );
  } else if (hpOn) {
    const d = cg.hpDuel;
    view = (
      <div className="mvg-glass mvg-sheen gx-takeover-card dx-tv-card space-y-6">
        <div className="mvg-title3d text-5xl font-black tracking-widest">⚔️ ΜΑΧΗ ΖΩΗΣ</div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-10">
          {[d.a, 'vs', d.b].map((p) => (p === 'vs' ? <div key="vs" className="dx-tv-big">{d.done ? '🏁' : `${DX.hpLeft(cg, now)}″`}</div> : (
            <div key={p} className={`space-y-3 ${d.done && d.winner && d.winner !== p ? 'opacity-40' : ''}`}>
              <div className="mvg-float"><Face pid={p} name={nm(p)} cls="dx-tv-face" /></div>
              <div className="dx-tv-name">{d.done && d.winner === p ? '🏆 ' : ''}{nm(p)}</div>
              <Hp v={d.hp[p]} />
              <div className="text-4xl font-black tabular-nums">{d.hp[p]} / {DX.HP_MAX}</div>
            </div>
          )))}
        </div>
        <div className="text-3xl">{d.done ? (d.winner ? `🏆 ${nm(d.winner)} +${DX.HP_PRIZE} πόντοι` : '🤝 ΙΣΟΠΑΛΙΑ') : '👊 Χτυπήστε από το κινητό!'}</div>
      </div>
    );
  } else if (betOn) {
    const b = cg.bet;
    const yes = Object.values(b.picks).filter((p) => p === 'yes').length;
    const no = Object.values(b.picks).filter((p) => p === 'no').length;
    view = (
      <div className="mvg-glass mvg-sheen gx-takeover-card dx-tv-card space-y-5">
        <div className="mvg-title3d text-5xl font-black tracking-widest">🎲 ΣΤΟΙΧΗΜΑ</div>
        <div className="flex items-center justify-center gap-10"><div className="mvg-float"><Face pid={b.pid} name={nm(b.pid)} cls="dx-tv-face" /></div><div className="dx-tv-big">{b.done ? (b.result === 'yes' ? '✅' : '❌') : `${DX.betLeft(cg, now)}″`}</div></div>
        <div className="dx-tv-name">Θα τα καταφέρει η {nm(b.pid)};</div>
        <div className="dx-scale dx-tv-scale"><i className="a" style={{ width: `${yes + no ? (yes / (yes + no)) * 100 : 50}%`, marginLeft: 0 }}>{yes || ''}</i><i className="g" style={{ width: `${yes + no ? (no / (yes + no)) * 100 : 50}%` }}>{no || ''}</i></div>
        <div className="flex justify-between text-3xl font-black"><span>✅ ΝΑΙ</span><span>ΟΧΙ ❌</span></div>
        {b.done && <div className="text-3xl">🏆 +{DX.BET_WIN_TOKENS} Tokens: {(b.winners || []).map(nm).join(', ') || '—'}</div>}
      </div>
    );
  } else if (ruleNew) {
    const r = DX.actRuleOf(cg.actRule.id);
    const idx = DX.ACT_RULES.findIndex((x) => x.id === cg.actRule.id);
    const reveal = now - cg.actRule.at > 4700;
    view = (
      <div className="mvg-glass mvg-sheen gx-takeover-card dx-tv-card space-y-6">
        <div className="mvg-title3d text-5xl font-black tracking-widest">🎡 ΤΡΟΧΟΣ ΚΑΝΟΝΑ ΠΡΑΞΗΣ</div>
        <div className="flex justify-center"><div className="dx-wheel"><span className="dx-wheel-pin">🔻</span>
          <div className="dx-wheel-disc" style={{ '--to': `${1440 + (360 - (idx * 90 + 45))}deg` }}>
            {DX.ACT_RULES.map((x, i) => <span key={x.id} style={{ transform: `rotate(${i * 90 + 45 - 90}deg) translate(30%, -50%)` }}>{x.icon}</span>)}
          </div>
        </div></div>
        {reveal && r && <div className="gx-pop"><div className="dx-tv-name">{r.icon} {r.label.toLocaleUpperCase('el')}</div><div className="text-3xl opacity-80">{r.text}</div></div>}
      </div>
    );
  } else if (stairs) {
    const rk = E.ranking(cg, players.filter((p) => !p.bot)).slice(0, 8);
    const max = Math.max(1, ...rk.map((p) => p.score));
    view = (
      <div className="mvg-glass mvg-sheen gx-takeover-card dx-tv-card space-y-24">
        <div className="mvg-title3d text-5xl font-black tracking-widest">📶 Η ΣΚΑΛΑ ΤΗΣ ΚΑΤΑΤΑΞΗΣ</div>
        <div className="dx-stairs">{[...rk].reverse().map((p) => {
          const i = rk.findIndex((x) => x.id === p.id);
          return (
            <div key={p.id} className={`dx-step ${i === 0 ? 'is-1' : ''}`} style={{ height: `${120 + Math.max(0, p.score / max) * 260}px` }}>
              <Face pid={p.id} name={p.name} />
              <b>{i === 0 ? '👑 ' : ''}{i + 1}. {p.name}</b><small>{p.score}</small>
            </div>
          );
        })}</div>
      </div>
    );
  }
  if (!view) return null;
  return <div className="mvg-tv dx-tv-over">{view}</div>;
}
