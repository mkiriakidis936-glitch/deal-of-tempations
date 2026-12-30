import React, { useEffect, useState } from 'react';
import { PlayerAvatar, colorOf } from '@/components/modes/MovieGameUI';
import { MOVIE_CARDS, cardOf, trialOf } from '@/data/modes/campaignContent';
import { cardArt, movieArt } from '@/lib/movieArt';
import { currentAct, statsOf, MVP_PERKS } from '@/lib/campaignEngine';
import { MONO_BOARD } from '@/lib/boardGames';
import { BoardGamesTablet, BoardGamesTV } from '@/components/modes/BoardGamesUI';
import { OBJECTS, canMove, moveObject } from '@/movie28/tableObjects';
import { TitlesTable } from '@/movie28/Movie28UI';
import { HallOfTied } from '@/v281/UI'; // 28.1.0
import { wheelOf } from '@/data/modes/movieGames';
import { boardShift } from '@/lib/showExtras';

// 25.1.0 · 🃏 Digital Table: το Tablet οριζόντια σαν πραγματικό τραπέζι με τις υπάρχουσες κάρτες και αντικείμενα.
// Οι παίκτριες κάθονται γύρω-γύρω, στη μέση η κάρτα / δοκιμασία που τρέχει, η τράπουλα και τα κουτιά του Deal.
// Όλες οι κινήσεις είναι οι ίδιες με του Tablet (Μοίρασε κάρτα, αποτέλεσμα κάρτας και δοκιμασίας).
const seatPos = (i, n) => {
  const a = Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
  return { left: `${50 + 42 * Math.cos(a)}%`, top: `${50 + 38 * Math.sin(a)}%` };
};

export default function DigitalTable({ cg, players = [], rank = [], phase = 'intro', sendCard, cardOpt, cardBlock, resolve, polls = {}, onStop, close, disabled = false, up, log }) {
  const [sel, setSel] = useState('');
  const [view, setView] = useState('table');
  const [pick, setPick] = useState(null);
  const nameOfP = (id) => players.find((p) => p.id === id)?.name || '';
  const doMove = (kind, pid, dir, extra = {}) => {
    if (disabled || !up) return;
    if (!(kind === 'perk' && dir === 'to' && !extra.perk) && !(kind === 'title' && !extra.cont) && !canMove(cg, kind, pid, dir, extra)) return;
    if (kind === 'perk' && dir === 'to' && !extra.perk) { setPick({ kind, pid, dir }); return; }
    if (kind === 'title' && !extra.cont) { setPick({ kind, pid, dir }); return; }
    if (kind === 'card' && dir === 'to') { const deck0 = MOVIE_CARDS.filter((c) => c.phase === phase); if (!deck0.length) return; sendCard?.(deck0[Math.floor(Math.random() * deck0.length)].id, pid); }
    up((c) => moveObject(c, kind, pid, dir, extra));
    log?.(`🃏 ${OBJECTS.find((o) => o[0] === kind)?.[2]} ${dir === 'back' ? '← ' : '→ '}${nameOfP(pid)}`);
    setPick(null);
  };
  const dragObj = (kind, from, e, extra = {}) => {
    if (disabled) return;
    e.preventDefault();
    const ghost = document.createElement('div'); ghost.className = 'dtb__ghost'; ghost.textContent = OBJECTS.find((o) => o[0] === kind)?.[1] || '•'; document.body.appendChild(ghost);
    const mv = (ev) => { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; };
    const end = (ev) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', end); ghost.remove();
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const seat = el?.closest?.('[data-seat]')?.dataset.seat;
      const table = el?.closest?.('[data-table]');
      if (from === 'table' && seat) doMove(kind, seat, 'to', extra);
      else if (from !== 'table' && table) doMove(kind, from, 'back', extra);
    };
    mv(e); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', end);
  };
  const [fan, setFan] = useState(false);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') close?.(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [close]);
  // Η ποινή του Τροχού φαίνεται αφού σταματήσει στην TV, όχι νωρίτερα.
  const wheel = cg.wheel && !cg.wheel.done ? cg.wheel : null;
  const wheelItem = wheel ? wheelOf(wheel.id).items.find((x) => x.id === wheel.itemId) : null;
  const wheelReady = wheel ? wheel.at + 4500 + boardShift(wheel, polls) : 0;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!wheelReady) return undefined;
    const t = setTimeout(() => setNow(Date.now()), Math.max(0, wheelReady - Date.now()) + 50);
    return () => clearTimeout(t);
  }, [wheelReady]);
  let act = null; try { act = currentAct(cg); } catch { /* χωρίς πράξη */ }
  const score = (id) => rank.find((r) => r.id === id)?.score ?? 0;
  const place = (id) => rank.findIndex((r) => r.id === id) + 1;
  const card = cg.card ? cardOf(cg.card.id) : null;
  const trial = cg.trial && !cg.trial.done ? trialOf(cg.trial.id) : null;
  const deck = MOVIE_CARDS.filter((c) => c.phase === phase);
  const deal = (id) => { if (disabled) return; sendCard?.(id, sel); setFan(false); };
  const draw = () => { if (!deck.length) return; deal(deck[Math.floor(Math.random() * deck.length)].id); };
  const art = card ? cardArt(card.id) : '';
  const busy = cg.card?.pid || cg.trial?.pid;
  return (
    <div className="dtb" role="dialog" aria-label="Digital Table">
      <style>{CSS}</style>
      <div className="dtb__bar">
        <b>🃏 DIGITAL TABLE</b>
        <span>{act ? `Πράξη ${act.index + 1}/${act.total} · ${act.title || act.info?.name || ''}` : ''}</span>
        <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>🃏 Τραπέζι</button>
        <button type="button" aria-pressed={view === 'boards'} onClick={() => setView('boards')}>🏠 Μονόπολη · 🐍 Φιδάκι</button>
        <button type="button" aria-pressed={view === 'hall'} onClick={() => setView('hall')}>🖼️ Αίθουσα των Δεμένων</button>
        <button type="button" className={`dtb__stop${disabled ? ' is-stop' : ''}`} onClick={onStop}>{disabled ? '▶ ΣΥΝΕΧΕΙΑ' : '🛑 ΣΤΟΠ'}</button>
        <button type="button" onClick={close}>Κλείσιμο ×</button>
      </div>
      <div className="dtb__felt">
        {players.map((p, i) => (
          <button key={p.id} type="button" data-seat={p.id} className={`dtb__seat${sel === p.id ? ' is-sel' : ''}${busy === p.id ? ' is-turn' : ''}`} style={seatPos(i, players.length)} onClick={() => setSel(sel === p.id ? '' : p.id)} aria-pressed={sel === p.id}>
            <PlayerAvatar name={p.name} color={colorOf(players, p.id)} size={58} />
            <b>{p.name}</b>
            <small>#{place(p.id) || '–'} · {score(p.id)} π.</small>
            <span className="dtb__own">
              {statsOf(cg, p.id).tokens > 0 && <i onPointerDown={(e) => { e.stopPropagation(); dragObj('token', p.id, e); }}>🪙{statsOf(cg, p.id).tokens}</i>}
              {statsOf(cg, p.id).loot > 0 && <i onPointerDown={(e) => { e.stopPropagation(); dragObj('loot', p.id, e); }}>💰{statsOf(cg, p.id).loot}</i>}
              {statsOf(cg, p.id).flags?.mvpPerk && <i onPointerDown={(e) => { e.stopPropagation(); dragObj('perk', p.id, e); }}>⭐</i>}
              {Object.entries(cg.mono?.owner || {}).filter(([, o]) => o === p.id).map(([cont]) => <i key={cont} onPointerDown={(e) => { e.stopPropagation(); dragObj('title', p.id, e, { cont }); }}>🏠{MONO_BOARD.find((q) => q.cont === cont)?.no}</i>)}
            </span>
          </button>
        ))}

        {view === 'hall' && <div className="dtb__boards" style={{ display: 'block' }}><HallOfTied cg={cg} players={players} /></div>}{/* 28.1.0 */}
        {view === 'boards' && <div className="dtb__boards">
          <div className="dtb__board"><BoardGamesTV cg={cg} players={players} /></div>
          <div className="dtb__ctl">{up && <BoardGamesTablet cg={cg} up={up} players={players} />}<b>🏠 Τίτλοι ιδιοκτησίας</b><TitlesTable cg={cg} nameOf={nameOfP} /></div>
        </div>}
        <div className="dtb__objs">{OBJECTS.map(([k, icon, label]) => (
          <span key={k} role="button" tabIndex={0} title={label} onPointerDown={(e) => dragObj(k, 'table', e)}>{(k === 'token' || k === 'loot') && movieArt(`icon_${k}`) ? <img src={movieArt(`icon_${k}`)} alt="" /> : icon}<small>{label}</small></span>
        ))}</div>
        {pick && <div className="dtb__pick">{pick.kind === 'perk' ? MVP_PERKS.map((x) => <button key={x.id} type="button" onClick={() => doMove('perk', pick.pid, pick.dir, { perk: x.id })}>{x.label}</button>)
          : MONO_BOARD.filter((q) => q.kind === 'prop').map((q) => <button key={q.cont} type="button" disabled={!canMove(cg, 'title', pick.pid, pick.dir, { cont: q.cont })} onClick={() => doMove('title', pick.pid, pick.dir, { cont: q.cont })}>🏠 {q.no}. {q.title}</button>)}
          <button type="button" onClick={() => setPick(null)}>✕</button></div>}
        <div className="dtb__center" data-table="1">
          {card && (
            <div className="dtb__card">
              {art && <img src={art} alt="" />}
              <div className="dtb__ct">
                <small>ΚΑΡΤΑ{cg.card.pid ? ` · ${players.find((p) => p.id === cg.card.pid)?.name || ''}` : ''}</small>
                <b>{card.title}</b>
                <p>{card.text}</p>
                {cg.card.done ? <div className="dtb__row">✓ Το αποτέλεσμα γράφτηκε</div>
                  : cg.card.pid && <div className="dtb__row">{(card.opts || []).map((o) => { const block = cardBlock?.(o); return <button key={o.label} type="button" disabled={disabled || !!block} onClick={() => cardOpt?.(o)}>{o.label}{block ? ` · ${block}` : ''}</button>; })}</div>}
              </div>
            </div>
          )}
          {!card && trial && (
            <div className="dtb__card">
              <div className="dtb__ct">
                <small>ΔΟΚΙΜΑΣΙΑ · {players.find((p) => p.id === cg.trial.pid)?.name || ''}</small>
                <b>{trial.icon} {trial.title}</b>
                <p>{trial.text || ''}</p>
                <div className="dtb__row"><button type="button" disabled={disabled} onClick={() => resolve?.('win')}>✅ Κέρδισε</button><button type="button" disabled={disabled} onClick={() => resolve?.('lose')}>❌ Έχασε</button><button type="button" disabled={disabled} onClick={() => resolve?.('pass')}>⏭ Πάσο</button></div>
              </div>
            </div>
          )}
          {!card && !trial && <div className="dtb__empty">Διάλεξε παίκτρια και μοίρασε κάρτα</div>}

          {cg.dond?.boxes?.length > 0 && (
            <div className="dtb__boxes" aria-label="Κουτιά Deal">
              {cg.dond.boxes.map((b) => <span key={b.no} className={`dtb__box${b.open ? ' is-open' : ''}${b.no === cg.dond.myBox ? ' is-mine' : ''}`} title={b.open ? b.label : ''}>{b.open ? '✕' : b.no}</span>)}
            </div>
          )}
          {wheel && <div className="dtb__wheel">🎡 {players.find((p) => p.id === wheel.pid)?.name || ''} · {now >= wheelReady ? wheelItem?.title || '' : 'Ο Τροχός γυρίζει…'}</div>}
        </div>

        <div className="dtb__deck">
          <button type="button" className="dtb__pile" disabled={disabled || !deck.length} onClick={draw} title="Τυχαία κάρτα">
            <span>🎴</span><b>ΤΡΑΠΟΥΛΑ</b><small>{deck.length} κάρτες{sel ? ` → ${players.find((p) => p.id === sel)?.name}` : ''}</small>
          </button>
          <button type="button" className="dtb__fanbtn" onClick={() => setFan(!fan)}>{fan ? 'Κλείσε τις κάρτες' : 'Δες τις κάρτες'}</button>
        </div>
        {fan && (
          <div className="dtb__fan">
            {deck.map((c) => <button key={c.id} type="button" disabled={disabled} onClick={() => deal(c.id)}>{cardArt(c.id) ? <img src={cardArt(c.id)} alt="" /> : <i>🎴</i>}<b>{c.title}</b></button>)}
          </div>
        )}
      </div>
    </div>
  );
}

const CSS = `
.dtb__own{display:flex;flex-wrap:wrap;gap:3px;justify-content:center}.dtb__own i{font-style:normal;font-size:12px;padding:1px 6px;border-radius:999px;background:rgba(232,194,107,.25);touch-action:none;cursor:grab}
.dtb__objs{position:absolute;left:3%;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:6px;z-index:3}
.dtb__objs span{display:flex;flex-direction:column;align-items:center;width:78px;padding:6px 4px;border-radius:12px;background:rgba(0,0,0,.55);border:1px solid rgba(232,194,107,.45);font-size:24px;touch-action:none;cursor:grab;user-select:none}
.dtb__objs img{width:30px;height:30px;object-fit:contain}.dtb__objs small{font-size:10px;text-align:center;line-height:1.1}
.dtb__ghost{position:fixed;z-index:200;transform:translate(-50%,-50%);font-size:40px;pointer-events:none}
.dtb__pick{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);z-index:4;display:flex;flex-wrap:wrap;gap:6px;padding:10px;border-radius:16px;background:rgba(0,0,0,.8)}
.dtb__pick button{border-radius:999px;padding:6px 12px;background:#2b2233}
.dtb__boards{position:absolute;inset:4% 12%;z-index:2;display:grid;grid-template-columns:1.7fr 1fr;gap:12px;background:rgba(7,5,12,.92);border-radius:24px;padding:12px;overflow:auto}
.dtb__board{position:relative;min-height:360px;overflow:hidden;border-radius:16px}.dtb__ctl{overflow:auto;display:grid;gap:8px;align-content:start}
.dtb{position:fixed;inset:0;z-index:120;display:flex;flex-direction:column;background:#07050c;color:#fff}
.dtb__bar{display:flex;align-items:center;gap:12px;padding:10px 16px;background:#120d1a;border-bottom:1px solid rgba(232,194,107,.35)}
.dtb__bar b{color:#E8C26B;letter-spacing:.12em}.dtb__bar span{flex:1;opacity:.8;font-size:14px}
.dtb__bar button{border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:6px 14px}
.dtb__bar .dtb__stop{background:#D7263D;border-color:#ff8a80;color:#fff;font-weight:900;font-size:16px;padding:10px 22px}.dtb__bar .dtb__stop.is-stop{background:#1f8f4d}
.dtb__row button:disabled{opacity:.45}
.dtb__felt{position:relative;flex:1;margin:14px;border-radius:48% / 40%;background:radial-gradient(ellipse at center,#1f5a3a 0%,#123824 60%,#0b2216 100%);box-shadow:inset 0 0 60px rgba(0,0,0,.7),0 0 0 14px #3a2412,0 0 0 16px #E8C26B55;overflow:visible}
.dtb__seat{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 10px;border-radius:16px;background:rgba(0,0,0,.45);border:2px solid transparent;min-width:96px}
.dtb__seat b{font-size:14px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dtb__seat small{font-size:11px;opacity:.8}
.dtb__seat.is-sel{border-color:#E8C26B;background:rgba(232,194,107,.18)}.dtb__seat.is-turn{box-shadow:0 0 0 3px #FF8A80}
.dtb__center{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);width:min(46%,560px);display:flex;flex-direction:column;align-items:center;gap:10px}
.dtb__card{display:flex;gap:12px;width:100%;padding:12px;border-radius:18px;background:#fbf4e4;color:#1b1320;box-shadow:0 18px 40px rgba(0,0,0,.55)}
.dtb__card img{width:38%;max-height:200px;object-fit:cover;border-radius:12px}
.dtb__ct{flex:1;min-width:0}.dtb__ct small{font-size:11px;letter-spacing:.12em;color:#8a5a12}.dtb__ct b{display:block;font-size:18px;margin:2px 0}.dtb__ct p{font-size:13px;line-height:1.35;max-height:7.5em;overflow:auto}
.dtb__row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.dtb__row button{border-radius:999px;padding:6px 12px;background:#1b1320;color:#fff;font-weight:700;font-size:13px}
.dtb__empty{padding:18px 22px;border:2px dashed rgba(255,255,255,.35);border-radius:18px;opacity:.85}
.dtb__boxes{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
.dtb__box{display:grid;place-items:center;width:34px;height:26px;border-radius:6px;background:#c7a24a;color:#1b1320;font-weight:800;font-size:12px}
.dtb__box.is-open{background:rgba(255,255,255,.15);color:#fff8}.dtb__box.is-mine{outline:2px solid #fff}
.dtb__wheel{padding:6px 14px;border-radius:999px;background:rgba(0,0,0,.5);font-size:14px}
.dtb__deck{position:absolute;right:4%;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:8px}
.dtb__pile{display:flex;flex-direction:column;align-items:center;width:118px;padding:14px 8px;border-radius:14px;background:linear-gradient(135deg,#5b1830,#2a0b18);border:2px solid #E8C26B;box-shadow:4px 4px 0 #2a0b18,8px 8px 0 #1a0710}
.dtb__pile span{font-size:30px}.dtb__pile b{font-size:13px;letter-spacing:.1em;color:#E8C26B}.dtb__pile small{font-size:11px;opacity:.85;text-align:center}
.dtb__fanbtn{font-size:12px;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.5)}
.dtb__fan{position:absolute;left:3%;right:3%;bottom:3%;display:flex;gap:8px;overflow-x:auto;padding:8px;border-radius:16px;background:rgba(0,0,0,.65)}
.dtb__fan button{flex:0 0 120px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:12px;background:#fbf4e4;color:#1b1320}
.dtb__fan img{width:100%;height:70px;object-fit:cover;border-radius:8px}.dtb__fan i{font-size:28px;line-height:70px}.dtb__fan b{font-size:11px;line-height:1.2;text-align:center}
@media (orientation:portrait){.dtb__felt::before{content:'↻ Γύρισε το Tablet οριζόντια';position:absolute;left:50%;top:6px;transform:translateX(-50%);font-size:12px;opacity:.7}}
`;
