import React, { useEffect, useRef, useState } from 'react';
import { request } from '@/api/apiClient';
import * as K from '@/lib/lockdown';
import {
  LK_DECK, LK_LEVELS, LK_POSES, LK_FOOTWEAR, LK_CUFF_MODES, LK_ABILITIES, LK_PHASE_NAME, LK_TV, LK_ROLE_TXT, LK_RULES, LK_COLOR_HEX,
  LK_INPUT, LK_DUR, LK_SLOT, lkOfferText, lkReactTitle,
} from '@/data/modes/lockdown';
import { phoneArt, tvArtOf } from '@/lib/movieArt';
import { PhotoMoment } from '@/components/modes/NightFilm'; // 33.3.0

// 33.2.0 · 🔒 LOCKDOWN & HEELS: GIRLS' NIGHT EDITION (Tablet = Host · TV · κινητά).

const LV_ICON = ['🕊️', '🔗', '🪢', '⛓️'];
const LV_SHORT = ['🔓', '⛓️', '🪢', '🔒'];
const FW_ICON = ['👟', '👠', '🩴', '🦶🩴', '🦶'];
const SAB_LABEL = { cuff: 'Χειροπέδες / Σχοινί', protect: '🛡️ ΠΡΟΣΤΑΣΙΑ', swap: 'Αλλαγή Υποδημάτων', spy: 'Σκανάρισμα' };
const art = (k, tv = false) => (k ? (tv ? tvArtOf(LK_SLOT(k)) : phoneArt(LK_SLOT(k))) : '');
// 8.1.1 · Υπόδημα / Μάσκα / Εικονίδιο: η φωτογραφία σου αν έχει ανέβει, αλλιώς το emoji
const Pic = ({ k, tv, alt }) => { const src = art(k, tv); return src ? <img src={src} alt="" className="lk-pic" /> : <>{alt}</>; };
const Img = ({ k, tv, className = '', style }) => { const src = art(k, tv); return src ? <img src={src} alt="" className={className} style={style} /> : null; };
const B = ({ children, kind = '', ...rest }) => <button type="button" className={`ui-btn ui-btn--sm ${kind ? `ui-btn--${kind}` : ''}`} {...rest}>{children}</button>;
const fresh = (ev, now, ms = 6000) => !!ev && now - (ev.at || 0) < ms;
function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const CSS = `
.lk-skin{--lk-pink:#ff3b8b;--lk-violet:#9b5cff;--lk-gold:#ffc93b;color:#fff}
.lk-card{border-radius:18px;padding:14px;background:linear-gradient(160deg,rgba(40,12,40,.95),rgba(18,8,30,.95));border:1px solid rgba(255,59,139,.45)}
.lk-card.tone-violet{border-color:rgba(155,92,255,.6)}.lk-card.tone-gold{border-color:rgba(255,201,59,.6)}.lk-card.tone-red{border-color:rgba(255,59,59,.7)}.lk-card.tone-blue{border-color:rgba(59,139,255,.6)}.lk-card.tone-green{border-color:rgba(47,211,138,.6)}
.lk-kicker{font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.lk-ok{border-color:#2fd38a!important}.lk-bad{border-color:#ff3b59!important}
.lk-img{width:100%;max-height:240px;object-fit:cover;border-radius:14px}
.lk-colors{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.lk-colors button{min-height:84px;border-radius:16px;border:0}
.lk-dots{display:flex;gap:10px;justify-content:center}.lk-dots span{width:34px;height:34px;border-radius:50%;border:2px dashed rgba(255,255,255,.5)}
.lk-tap{width:100%;min-height:180px;border-radius:24px;border:0;font-size:26px;font-weight:900;background:#5a1630;color:#fff}.lk-tap.go{background:#2fd38a;color:#000}
.lk-plist{display:grid;gap:8px}.lk-plist button{display:flex;gap:10px;align-items:center;text-align:left;padding:10px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid transparent;color:#fff}.lk-plist button.on{border-color:var(--lk-pink);background:rgba(255,59,139,.18)}
.lk-acts{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.lk-acts button{min-height:64px;border-radius:14px;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.15);font-weight:700}.lk-acts button.on{border-color:var(--lk-pink);background:rgba(255,59,139,.25)}
.lk-acts img{width:100%;height:60px;object-fit:cover;border-radius:10px;margin-bottom:4px}
.lk-tv{max-width:94vw;max-height:94vh;overflow:auto;width:94vw}
.lk-tv .lk-title{font-size:4.2vh;font-weight:900;line-height:1.1}.lk-tv .lk-text{font-size:2.4vh;opacity:.9}
.lk-timer{font-size:9vh;font-weight:900;font-variant-numeric:tabular-nums}.lk-timer.hot{color:#ff3b59}
.lk-strip{display:flex;flex-wrap:wrap;gap:1vh;justify-content:center}.lk-chip{display:flex;flex-direction:column;align-items:center;gap:.4vh;min-width:12vh;padding:1vh;border-radius:1.6vh;background:rgba(255,255,255,.07);font-size:1.9vh}
.lk-chip img{width:9vh;height:9vh;object-fit:cover;border-radius:1.2vh}.lk-fw{display:inline-flex;align-items:center;gap:.4em}.lk-fw .lk-pic,.lk-chip .lk-fw .lk-pic{width:2.2em;height:2.2em;object-fit:cover;border-radius:.4em}
.lk-code{display:flex;gap:2vh;justify-content:center}.lk-code span{width:12vh;height:12vh;border-radius:50%}
.lk-flash{position:fixed;left:50%;top:4vh;transform:translateX(-50%);z-index:90;padding:12px 18px;border-radius:14px;background:#2a0c22;border:1px solid var(--lk-pink,#ff3b8b);font-weight:800;max-width:92vw;text-align:center}
.lk-table{width:100%;border-collapse:collapse;font-size:14px}.lk-table td,.lk-table th{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.1);text-align:left}.lk-table tr.won{background:rgba(47,211,138,.12)}
.lk-modal{position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.75);display:grid;place-items:center;padding:16px}.lk-modal>div{max-height:88vh;overflow:auto;width:100%;max-width:560px}
`;

function CardView({ c, target, big = false, tv = false }) {
  if (!c) return null;
  return (
    <article className={`lk-card tone-${c.tone || 'pink'} space-y-2`}>
      <Img k={`card-${c.id}`} tv={tv} className="lk-img" />
      {c.final && <em className="lk-kicker">🏁 ΤΕΛΙΚΟΣ ΓΥΡΟΣ</em>}
      <div className="lk-kicker">{big && c.tv ? c.tv : c.cmd}</div>
      <h2 className={tv ? 'lk-title' : 'text-xl font-black'}>{c.t}</h2>
      <div className="flex flex-wrap gap-3 text-sm"><span>🎯 Στόχος <b>{target}</b></span><span>💰 0–{c.max} / παίκτρια</span></div>
      <p className={tv ? 'lk-text' : 'text-sm'}><b>{c.kind || 'Αν Αποτύχει'}:</b> {K.cardFail(c)}</p>
      {c.rule && <p className="text-sm">⚡ {c.rule}</p>}
    </article>
  );
}
function Rules() {
  return <div className="space-y-3">{LK_RULES.map(([h, ps]) => <section key={h}><h3 className="font-bold">{h}</h3>{ps.map((p) => <p key={p} className="text-sm opacity-90">{p}</p>)}</section>)}</div>;
}
const nameIn = (lk, pid) => lk?.ps?.[pid]?.name || '—';
const timerText = (lk, now) => (LK_INPUT.includes(lk.phase) ? `${lk.paused ? '⏸ ' : ''}${K.secsLeft(lk, now)}` : lk.endsAt && /_r$/.test(lk.phase) ? `⏭ ${K.secsLeft(lk, now)}` : '');

// ---------- Tablet: ο «οδηγός» (χρόνος, κινήσεις κινητών, εικονικές) — τρέχει σε κάθε καρτέλα ----------
export function LockDirector({ cg, up, players = [], polls = {}, mirror = false, stopped = false }) {
  const lk = cg?.lock?.on ? cg.lock : null;
  const evKey = JSON.stringify((polls?.lockx?.list || []).map((e) => e.t));
  const last = useRef('');
  useEffect(() => {
    if (mirror || !lk || evKey === last.current) return;
    last.current = evKey;
    if (K.applyPhoneEvents(cg, polls) !== cg) up((c) => K.applyPhoneEvents(c, polls));
  }, [evKey, mirror, !!lk]);
  // Νέες παίκτριες της βραδιάς μπαίνουν στο δίκτυο (για την επόμενη παρτίδα)
  const ids = players.map((p) => p.id).join(',');
  useEffect(() => { if (!mirror && lk && K.syncPlayers(cg, players) !== cg) up((c) => K.syncPlayers(c, players)); }, [ids, mirror, !!lk]);
  // ΣΤΟΠ της βραδιάς → παύση του χρόνου
  useEffect(() => { if (!mirror && lk && stopped && !lk.paused && LK_INPUT.includes(lk.phase)) up((c) => K.pause(c)); }, [stopped, lk?.phase, mirror]);
  // Λήξη χρόνου: ένα χρονόμετρο ως το επόμενο «endsAt»
  useEffect(() => {
    if (mirror || !lk || lk.paused || !lk.endsAt || stopped) return undefined;
    const t = setTimeout(() => up((c) => K.tick(c)), Math.max(50, lk.endsAt - Date.now() + 30));
    return () => clearTimeout(t);
  }, [lk?.endsAt, lk?.paused, lk?.phase, mirror, stopped]);
  // Πρόβα: οι εικονικές παίζουν από τον ίδιο δρόμο με τα κινητά (λίγο μετά την αρχή κάθε φάσης)
  const bots = players.filter((p) => p.bot).map((p) => p.id);
  useEffect(() => {
    if (mirror || !lk || !bots.length || stopped) return undefined;
    const t = setTimeout(() => up((c) => K.botMoves(c, bots)), 1800);
    return () => clearTimeout(t);
  }, [lk?.phase, lk?.step, lk?.round, mirror, bots.length, stopped]);
  return null;
}

// ---------- Tablet (Host) ----------
export function LockTablet({ cg, up, players = [] }) {
  const now = useNow(500);
  const [sel, setSel] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showRules, setShowRules] = useState(false);
  if (!cg) return null;
  const lk = cg.lock?.on ? cg.lock : null;
  if (!lk) {
    return (
      <div className="ui-card space-y-2">
        <h3 className="text-lg font-bold">🔒 Lockdown &amp; Heels: Girls&apos; Night Edition</h3>
        <p className="text-sm opacity-80">TV + κινητά + αληθινά props (χειροπέδες, σχοινί, μάσκες ύπνου, γόβες & σαγιονάρες). 3–12 παίκτριες · Squad εναντίον κρυφών Bad Girls · 3, 5 ή 7 γύροι.</p>
        <B kind="primary" disabled={players.length < 3} onClick={() => up((c) => K.open(c, players))}>🔒 Άνοιγμα Lockdown &amp; Heels</B>
        {players.length < 3 && <p className="text-xs opacity-70">Χρειάζονται τουλάχιστον 3 παίκτριες.</p>}
      </div>
    );
  }
  const s = lk.settings;
  const c = K.cardOf(lk.card);
  const ids = K.order(cg);
  const P = (pid) => lk.ps[pid];
  const r = lk.reveal;
  const nextLabel = lk.phase === 'lobby' ? '▶ Έναρξη Παρτίδας' : lk.phase === 'end' ? '🔁 Νέα Παρτίδα' : LK_INPUT.includes(lk.phase) ? '⏹ Τέλος φάσης τώρα' : '➡ Επόμενη φάση';
  const setS = (m) => up((x) => K.setting(x, m));
  return (
    <div className="ui-card space-y-3 lk-skin">
      <style>{CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">🔒 Lockdown &amp; Heels · {LK_PHASE_NAME[lk.phase]}{lk.round ? ` · Γύρος ${lk.round}/${s.rounds}` : ''}</h3>
        <span className="text-2xl font-black tabular-nums">{timerText(lk, now)}</span>
      </div>
      {fresh(lk.flash, now) && <div className="text-sm font-bold">📣 {lk.flash.text}</div>}
      <div className="flex flex-wrap gap-2">
        <B kind="primary" onClick={() => up((x) => K.hostNext(x))}>{nextLabel}</B>
        {LK_INPUT.includes(lk.phase) && <><B onClick={() => up((x) => K.togglePause(x))}>{lk.paused ? '▶ Συνέχεια' : '⏸ Παύση'}</B><B onClick={() => up((x) => K.addTime(x, 10))}>+10″</B><B onClick={() => up((x) => K.addTime(x, -10))}>−10″</B><B onClick={() => up((x) => K.repeatPhase(x))}>↺ Επανάληψη φάσης</B></>}
        {/_r$/.test(lk.phase) && <B onClick={() => up((x) => K.togglePause(x))}>{lk.paused ? '▶ Συνέχεια' : '⏸ Παύση'}</B>}
        <B onClick={() => up((x) => K.toggleRules(x))}>{lk.showRules ? '📖 Κρύψε οδηγίες από την TV' : '📖 Οδηγίες στην TV'}</B>
        <B kind="danger" onClick={() => up((x) => K.releaseAll(x))}>🔓 Λύση Όλων</B>
        {['lobby', 'end'].includes(lk.phase) && <B kind="ghost" onClick={() => up((x) => K.close(x))}>✖ Κλείσιμο παιχνιδιού</B>}
        <B kind="ghost" onClick={() => setShowRules((v) => !v)}>📖 Πώς παίζεται</B>
      </div>
      {showRules && <div className="lk-card"><Rules /></div>}

      {lk.phase !== 'lobby' && lk.phase !== 'end' && c && <CardView c={c} target={lk.target} />}
      {LK_INPUT.includes(lk.phase) && <p className="text-sm">✅ {K.doneCount(cg)}/{K.active(cg).length}{K.waitingFor(cg).length ? ` · ⏳ Περιμένουμε: ${K.waitingFor(cg).join(', ')}` : ' · Όλες έτοιμες!'}</p>}
      {lk.phase === 'reaction' && <p className="text-sm">⚡ {lk.reactMode === 'tap' ? 'Πάτα στο πράσινο' : <>Κωδικός: {lk.seq?.map((x, i) => <span key={i} style={{ display: 'inline-block', width: 18, height: 18, borderRadius: 9, background: LK_COLOR_HEX[x], marginLeft: 4 }} />)}</>} · {K.reactionRule(cg)}</p>}
      {lk.phase === 'offer_r' && r && (
        <div className={`lk-card ${r.success ? 'lk-ok' : 'lk-bad'} space-y-2`}>
          <b>{r.success ? '✅ ' + LK_TV.ok : '🚨 ' + LK_TV.fail} · {r.sum}/{r.target}</b>
          {!r.success && <p className="text-sm">Ποινή σε: <b>{r.victims.map((v) => nameIn(lk, v)).join(', ') || '—'}</b></p>}
          {!r.success && r.victims.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">🔁 Αλλαγή Στόχου:
              <select className="ui-input" value={from} onChange={(e) => setFrom(e.target.value)}><option value="">από…</option>{r.victims.map((v) => <option key={v} value={v}>{nameIn(lk, v)}</option>)}</select>
              <select className="ui-input" value={to} onChange={(e) => setTo(e.target.value)}><option value="">σε…</option>{K.active(cg).filter((x) => !r.victims.includes(x)).map((x) => <option key={x} value={x}>{nameIn(lk, x)}</option>)}</select>
              <B disabled={!from || !to} onClick={() => { up((x) => K.retarget(x, from, to)); setFrom(''); setTo(''); }}>Μεταφορά</B>
              <B kind="success" onClick={() => up((x) => K.confirmTarget(x))}>✔ Επιβεβαίωση</B>
            </div>
          )}
        </div>
      )}
      {lk.phase === 'sabotage_r' && <ul className="text-sm list-disc pl-5">{lk.events.map((e) => <li key={e}>{e}</li>)}</ul>}
      {lk.phase === 'reaction_r' && r && <div className="text-sm">🗝️ {r.winners.map((w) => `${w.name} (${(w.ms / 1000).toFixed(2)}s)`).join(', ') || 'Καμία σωστή απάντηση.'}{r.extra.map((e) => <div key={e}>{e}</div>)}</div>}
      {lk.phase === 'vote_r' && r && <div className="text-sm">🚨 {r.victim ? `${nameIn(lk, r.victim)} · ${r.role === 'bad' ? '😈 ΗΤΑΝ BAD GIRL!' : '💖 Squad'}` : 'Καμία ψήφος'} · {r.tally.map((t) => `${t.name} ${t.votes}`).join(' · ')}</div>}
      {lk.phase === 'end' && lk.winner && <div className="lk-card space-y-2"><b>{lk.winner.team === 'bad' ? '😈 ΝΙΚΗ BAD GIRLS' : '💖 ΝΙΚΗ SQUAD'}</b> · {lk.winner.reason}<EndTable w={lk.winner} /></div>}

      {/* Επόμενη κάρτα & αντίδραση */}
      {!['end'].includes(lk.phase) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          🃏 Επόμενη κάρτα:
          <select className="ui-input" value={lk.nextCard || ''} onChange={(e) => up((x) => K.chooseNextCard(x, e.target.value))}>
            <option value="">— Τυχαία —</option>{LK_DECK.map((d) => <option key={d.id} value={d.id}>{lk.used.includes(d.id) ? '✓ ' : ''}{d.t}{d.final ? ' 🏁' : ''}</option>)}
          </select>
          ⚡ Επόμενη αντίδραση:
          <select className="ui-input" value={lk.nextReact || ''} onChange={(e) => up((x) => K.setNextReact(x, e.target.value))}><option value="">— Ρύθμιση —</option><option value="colors">🎨 Κωδικός χρωμάτων</option><option value="tap">🟢 Πάτα στο πράσινο</option></select>
        </div>
      )}

      {/* Ρυθμίσεις */}
      <details className="text-sm"><summary className="cursor-pointer font-bold">⚙️ Ρυθμίσεις</summary>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label><input type="checkbox" checked={!!s.hogtie} onChange={(e) => setS({ hogtie: e.target.checked })} /> Hogtie (επίπεδο 3)</label>
          <label>Bad Girls <select className="ui-input" value={s.bad} onChange={(e) => setS({ bad: e.target.value })}><option value="auto">Αυτόματα</option><option value="1">1</option><option value="2">2</option></select></label>
          <label>Γύροι <select className="ui-input" value={s.rounds} onChange={(e) => setS({ rounds: e.target.value })}>{[3, 5, 7].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Αρχικοί πόντοι <select className="ui-input" value={s.startPoints} onChange={(e) => setS({ startPoints: e.target.value })}>{[50, 100, 150, 200].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <label>Πόντοι ανά γύρο <select className="ui-input" value={s.income} onChange={(e) => setS({ income: e.target.value })}>{[0, 10, 20, 30].map((n) => <option key={n} value={n}>+{n}</option>)}</select></label>
          <label>Αντίδραση <select className="ui-input" value={s.react} onChange={(e) => setS({ react: e.target.value })}><option value="random">Τυχαία</option><option value="colors">Κωδικός χρωμάτων</option><option value="tap">Πάτα στο πράσινο</option></select></label>
          <label><input type="checkbox" checked={s.auto !== false} onChange={(e) => setS({ auto: e.target.checked })} /> Αυτόματη ροή</label>
          {LK_INPUT.map((ph) => <label key={ph}>{LK_PHASE_NAME[ph]} <select className="ui-input" value={s.dur?.[ph] || LK_DUR[ph]} onChange={(e) => setS({ dur: { phase: ph, s: e.target.value } })}>{[10, 15, 20, 30, 45, 60, 90].map((n) => <option key={n} value={n}>{n}″</option>)}</select></label>)}
        </div>
      </details>

      {/* Παίκτριες (ο Host βλέπει τα πάντα) */}
      <div className="overflow-x-auto"><table className="lk-table"><thead><tr><th>Παίκτρια</th><th>Ρόλος</th><th>💰</th><th>Κατάσταση</th><th>🗝️</th><th>Ικανότητα</th><th>Τώρα</th></tr></thead>
        <tbody>{ids.map((pid) => { const p = P(pid); return (
          <tr key={pid} onClick={() => setSel(sel === pid ? '' : pid)} style={{ cursor: 'pointer', background: sel === pid ? 'rgba(255,59,139,.15)' : undefined }}>
            <td>{p.name}{!p.inMatch && lk.phase !== 'lobby' ? ' (επόμενη)' : ''}</td><td>{p.role === 'bad' ? `😈${p.revealed ? ' (αποκαλύφθηκε)' : ''}` : p.role === 'squad' ? '💖' : '—'}</td><td>{p.points}</td>
            <td>{LV_ICON[p.level]} {K.statusLabel(p)} · {FW_ICON[p.footwear]}{p.blind ? ' 🙈' : ''}{p.note ? ` · ${p.note}` : ''}</td><td>{p.keys}{p.jammed ? ' 🔒' : ''}</td>
            <td>{p.ability ? `${LK_ABILITIES[p.ability].name}${p.abilityUsed ? ' ✓' : ''}` : '—'}</td>
            <td>{lk.phase === 'offer' ? (p.locked ? `🔒 ${p.offer}` : '…') : lk.phase === 'sabotage' ? (p.action ? `${p.action.type}${p.action.target ? ` → ${nameIn(lk, p.action.target)}` : ''}` : '…') : lk.phase === 'reaction' ? (p.reaction ? (p.reaction.ok ? `✅ ${(p.reaction.ms / 1000).toFixed(2)}s` : '❌') : '…') : lk.phase === 'vote' ? (p.vote ? `→ ${nameIn(lk, p.vote)}` : '…') : ''}</td>
          </tr>); })}</tbody></table></div>
      {sel && lk.ps[sel] && <PlayerEdit lk={lk} pid={sel} up={up} />}
    </div>
  );
}
function PlayerEdit({ lk, pid, up }) {
  const p = lk.ps[pid];
  const h = (m) => up((x) => K.hostPlayer(x, pid, m));
  return (
    <div className="lk-card space-y-2 text-sm">
      <b>✏️ {p.name}</b>
      <div className="flex flex-wrap gap-2">{LK_LEVELS.map((l, i) => <B key={l} kind={p.level === i && !p.pose ? 'primary' : ''} onClick={() => h({ level: i })}>{LV_ICON[i]} {l}</B>)}</div>
      <div className="flex flex-wrap gap-2">{LK_CUFF_MODES.map((m) => <B key={m} kind={p.cuffMode === m ? 'primary' : ''} onClick={() => h({ cuffMode: m })}>🔗 {m}</B>)}</div>
      <div className="flex flex-wrap gap-2">{LK_FOOTWEAR.map((f, i) => <B key={f} kind={p.footwear === i ? 'primary' : ''} onClick={() => h({ fw: i })}>{FW_ICON[i]} {f}</B>)}<B kind={p.blind ? 'primary' : ''} onClick={() => h({ blind: !p.blind })}>🙈 Μάσκα ύπνου</B></div>
      <div className="flex flex-wrap gap-2">{Object.entries(LK_POSES).map(([k, l]) => <B key={k} kind={p.pose === k ? 'primary' : ''} onClick={() => h({ pose: p.pose === k ? '' : k })}>{l}</B>)}</div>
      <div className="flex flex-wrap gap-2"><B onClick={() => h({ keys: 1 })}>🗝️ +1</B><B onClick={() => h({ keys: -1 })}>🗝️ −1</B><B onClick={() => h({ points: 10 })}>💰 +10</B><B onClick={() => h({ points: -10 })}>💰 −10</B>
        {LK_INPUT.includes(lk.phase) && <B onClick={() => h({ randomPick: true })}>⏱️ Τυχαία Επιλογή Λόγω Χρόνου</B>}
        {['lobby', 'end'].includes(lk.phase) && <B kind="danger" onClick={() => h({ kick: true })}>Αφαίρεση</B>}</div>
    </div>
  );
}
function EndTable({ w }) {
  return (
    <>
      <table className="lk-table"><thead><tr><th>#</th><th>Παίκτρια</th><th>Ρόλος</th><th>💰</th><th>🗝️</th><th>⛓️</th><th>🏆</th></tr></thead>
        <tbody>{w.table.map((p, i) => <tr key={p.pid} className={p.won ? 'won' : ''}><td>{i + 1}</td><td>{p.name} {LV_SHORT[p.level] || ''}</td><td>{p.role === 'bad' ? '😈 Bad' : '💖 Squad'}</td><td>{p.points}</td><td>{p.keys}</td><td>{p.penalties}</td><td>{p.wins}</td></tr>)}</tbody></table>
      <p className="text-xs opacity-70">💰 πόντοι · 🗝️ κλειδιά που κέρδισε · ⛓️ ποινές · 🏆 νίκες βραδιάς</p>
      <div className="flex flex-wrap gap-3">{(w.awards || []).map((a) => <div key={a.title} className="text-sm"><span>{a.title}</span> <b>{a.name}</b></div>)}</div>
    </>
  );
}

// ---------- TV ----------
export function LockTV({ cg }) {
  const now = useNow(250);
  const lk = cg?.lock?.on ? cg.lock : null;
  if (!lk) return null;
  const c = K.cardOf(lk.card);
  const ids = K.active(cg).length ? K.active(cg) : K.order(cg);
  const r = lk.reveal;
  const tl = timerText(lk, now);
  const hot = LK_INPUT.includes(lk.phase) && K.secsLeft(lk, now) <= 5 && !lk.paused;
  let body = null;
  if (lk.showRules) body = <div className="text-left"><Rules /></div>;
  else if (lk.phase === 'lobby') body = <><Img k="logo" tv style={{ maxHeight: '26vh', margin: '0 auto' }} /><div className="lk-title">{LK_TV.lobby[0]}</div><div className="lk-text">{LK_TV.lobby[1]}</div><Img k="props" tv className="lk-img" style={{ maxHeight: '30vh' }} /></>;
  else if (lk.phase === 'offer') body = <><div className="lk-title">{LK_TV.offer[0]}</div><div className="lk-text">{lkOfferText(c?.max)}</div><CardView c={c} target={lk.target} big tv /></>;
  else if (lk.phase === 'offer_r') body = <><div className="lk-title">{r?.success ? LK_TV.ok : LK_TV.fail}</div><div className="lk-timer">{r?.sum}/{r?.target}</div>
    {!r?.success && <><div className="lk-strip">{r.victims.map((v) => <Chip key={v} lk={lk} pid={v} />)}</div><div className="lk-text"><b>{r.kind}:</b> {r.text}</div></>}</>;
  else if (lk.phase === 'sabotage') body = <><Img k="phase-3" tv className="lk-img" style={{ maxHeight: '28vh' }} /><div className="lk-title">{LK_TV.sabotage[0]}</div><div className="lk-text">{LK_TV.sabotage[1]}</div></>;
  else if (lk.phase === 'sabotage_r') body = <><div className="lk-title">{LK_TV.sabotage_r}</div><ul className="lk-text">{lk.events.map((e) => <li key={e}>{e}</li>)}</ul></>;
  else if (lk.phase === 'reaction') body = <><div className="lk-title">{lkReactTitle(lk.settings.dur?.reaction || LK_DUR.reaction)}</div><div className="lk-text">{LK_TV.reaction[1]}</div>
    {lk.reactMode === 'colors' && Array.isArray(lk.seq) && <div className="lk-code">{lk.seq.map((x, i) => <span key={i} style={{ background: LK_COLOR_HEX[x] }} />)}</div>}
    {lk.reactMode === 'tap' && <div className="lk-title">🟢 Περίμενε το πράσινο στο κινητό σου…</div>}
    <div className="lk-text">⚡ {K.reactionRule(cg)}</div></>;
  else if (lk.phase === 'reaction_r') body = <><Img k="key" tv style={{ maxHeight: '20vh', margin: '0 auto' }} /><div className="lk-title">{LK_TV.reaction_r}</div>
    <div className="lk-text">{r?.winners.map((w, i) => <div key={w.pid}>{i + 1}. {w.name} · {(w.ms / 1000).toFixed(2)}s</div>)}{!r?.winners.length && 'Καμία σωστή απάντηση.'}{r?.extra.map((e) => <div key={e}>{e}</div>)}</div></>;
  else if (lk.phase === 'vote') body = <><div className="lk-title">{LK_TV.vote[0]}</div><div className="lk-text">{LK_TV.vote[1]}</div></>;
  else if (lk.phase === 'vote_r') body = <><div className="lk-title">{LK_TV.vote_r}</div>
    {r?.victim ? <><div className="lk-strip"><Chip lk={lk} pid={r.victim} big /></div><div className="lk-title">{r.role === 'bad' ? '😈 ΗΤΑΝ BAD GIRL! Αποκαλύφθηκε.' : '💖 Ήταν στο Squad…'}</div>{r.keyed?.length > 0 && <div className="lk-text">🗝️ Κλειδί για σωστή ψήφο: {r.keyed.join(', ')}</div>}</> : <div className="lk-text">Καμία ψήφος</div>}
    <div className="lk-text">{r?.tally.filter((t) => t.votes).map((t) => `${t.name} ${t.votes}`).join(' · ')}</div><div className="lk-text">Τέλος γύρου {lk.round}/{lk.settings.rounds}</div></>;
  else if (lk.phase === 'end' && lk.winner) body = <><Img k={lk.winner.team === 'bad' ? 'win-bad' : 'win-squad'} tv className="lk-img" style={{ maxHeight: '30vh' }} />
    <div className="lk-title">{LK_TV.end[0]}</div><div className="lk-title">{lk.winner.team === 'bad' ? '😈 ΝΙΚΗ BAD GIRLS' : '💖 ΝΙΚΗ SQUAD'}</div><div className="lk-text">{lk.winner.reason}</div><div className="lk-text">{LK_TV.end[1]}</div>
    <EndTable w={lk.winner} />{lk.series?.games > 0 && <div className="lk-text">Σκορ βραδιάς ({lk.series.games} {lk.series.games === 1 ? 'παρτίδα' : 'παρτίδες'}): 💖 Squad {lk.series.squad} – {lk.series.bad} Bad Girls 😈</div>}</>;
  const bg = K.PHASE_PHOTO[lk.phase];
  return (
    <div className="vg-team lk-skin"><style>{CSS}</style>{!lk.showRules && <PhotoMoment src={art(lk.phase === 'vote_r' && r?.victim ? K.stKey(lk.ps[r.victim]) : K.PHASE_PHOTO[lk.phase], true)} at={lk.phaseAt} now={now} />}<div className="vg-team__card lk-tv space-y-3 text-center">
      {bg && !['lobby', 'sabotage', 'end'].includes(lk.phase) && <img className="vg-team__bg" src={art(bg, true)} alt="" style={{ display: art(bg, true) ? undefined : 'none' }} />}
      <div className="vg-team__tag">🔒 LOCKDOWN &amp; HEELS · {LK_PHASE_NAME[lk.phase]}{lk.round ? ` · ΓΥΡΟΣ ${lk.round}/${lk.settings.rounds}` : ''}</div>
      {tl && <div className={`lk-timer ${hot ? 'hot' : ''}`}>{tl}</div>}
      {fresh(lk.flash, now, 4000) && <div className="lk-title">📣 {lk.flash.text}</div>}
      {body}
      {LK_INPUT.includes(lk.phase) && <div className="lk-text">✅ {K.doneCount(cg)}/{K.active(cg).length}{K.waitingFor(cg).length ? ` · ⏳ Περιμένουμε: ${K.waitingFor(cg).join(', ')}` : ' · Όλες έτοιμες!'}</div>}
      {lk.phase !== 'end' && !lk.showRules && <div className="lk-strip">{ids.map((pid) => <Chip key={pid} lk={lk} pid={pid} />)}</div>}
    </div></div>
  );
}
function Chip({ lk, pid, big = false }) {
  const p = lk.ps[pid]; if (!p) return null;
  return (
    <div className="lk-chip" style={big ? { minWidth: '22vh', fontSize: '2.6vh' } : undefined}>
      <Img k={K.stKey(p)} tv style={big ? { width: '20vh', height: '20vh' } : undefined} />
      <b>{p.name}{p.revealed ? ' 😈' : ''}</b>
      <span>{LV_ICON[p.level]} {K.statusLabel(p)}</span>
      <span className="lk-fw"><Pic k={`fw-${p.footwear || 0}`} tv alt={FW_ICON[p.footwear]} />{p.blind && <Pic k="blind" tv alt=" 🙈" />} · 🗝️ {p.keys}</span>
    </div>
  );
}

// ---------- Κινητό ----------
export function LockPhone({ cg, me, sessionCode = '' }) {
  const now = useNow(100);
  const lk = cg?.lock?.on ? cg.lock : null;
  const mine = lk && me?.id ? lk.ps[me.id] : null;
  const [offer, setOffer] = useState(0);
  const [sab, setSab] = useState({ type: null, target: '', target2: '', mode: 'front' });
  const [seq, setSeq] = useState([]);
  const [voteSel, setVoteSel] = useState('');
  const [modal, setModal] = useState(null);
  const [pick, setPick] = useState('');
  const [err, setErr] = useState('');
  const [seen, setSeen] = useState(0); // πότε άρχισε η φάση σε αυτό το κινητό (για «Πάτα στο πράσινο»)
  const [roleOpen, setRoleOpen] = useState(false);
  const [sent, setSent] = useState({});
  const phaseKey = lk ? `${lk.phase}|${lk.round}|${lk.step}` : '';
  useEffect(() => {
    if (!lk) return;
    setSeq([]); setSab({ type: null, target: '', target2: '', mode: 'front' }); setOffer(mine?.offer || 0); setVoteSel(mine?.vote || ''); setModal(null); setSeen(Date.now()); setSent({});
    if (LK_INPUT.includes(lk.phase)) { try { navigator.vibrate?.(80); } catch { /* χωρίς δόνηση */ } }
    if (lk.phase === 'offer' && lk.round === 1 && mine?.role) setRoleOpen(true);
  }, [phaseKey]);
  if (!lk || !mine) return null;
  const send = async (kind) => {
    if (sent[kind]) return;
    setErr(''); setSent((x) => ({ ...x, [kind]: true }));
    try { navigator.vibrate?.(20); } catch { /* χωρίς δόνηση */ }
    try { await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind: 'lockx', at: lk.at, choice: kind }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); setSent((x) => ({ ...x, [kind]: false })); }
  };
  const c = K.cardOf(lk.card);
  const ids = K.active(cg);
  const others = ids.filter((pid) => pid !== me.id);
  const nameOf = (pid) => lk.ps[pid]?.name || '—';
  const opts = (list) => [<option key="" value="">— Διάλεξε —</option>, ...list.map((pid) => <option key={pid} value={pid}>{nameOf(pid)}</option>)];
  const msg = fresh(mine.msg, now) ? mine.msg.text : fresh(lk.flash, now, 4000) ? lk.flash.text : '';
  const r = lk.reveal;
  const goNow = lk.reactMode === 'tap' && now - seen >= (lk.goDelay || 0);
  let body = null;
  if (lk.phase === 'lobby') body = <div className="text-center space-y-2"><h2 className="text-xl font-black">Είσαι μέσα, {mine.name}!</h2><p>{K.order(cg).length} παίκτριες στο δίκτυο</p><p className="text-sm opacity-80">Βάλε μπροστά σου τα παπούτσια/σαγιονάρες σου. Περίμενε να ξεκινήσει ο Host.</p></div>;
  else if (!mine.inMatch) body = <div className="text-center"><h2 className="text-xl font-black">Η παρτίδα τρέχει</h2><p className="opacity-80">Θα μπεις στην επόμενη.</p></div>;
  else if (lk.phase === 'offer') {
    const max = Math.min(c.max, mine.points); const v = Math.min(offer, max);
    body = <><CardView c={c} target={lk.target} /><div className="lk-card space-y-2 text-center"><b>Πόσους πόντους δίνεις;</b><div className="text-sm opacity-80">Τρέχοντες Πόντοι: <b>{mine.points}</b></div>
      <div className="text-5xl font-black">{mine.locked ? mine.offer : v}</div>
      <input type="range" min={0} max={max} step={1} value={mine.locked ? mine.offer : v} disabled={mine.locked} onChange={(e) => setOffer(Number(e.target.value))} className="w-full" />
      <div className="text-xs opacity-70">0 – {max} πόντοι</div>
      {mine.locked ? <><p>🔒 Η προσφορά κλειδώθηκε</p><B kind="ghost" onClick={() => { setSent({}); send('unlock'); }}>Αλλαγή</B></> : <B kind="primary" disabled={!!sent[`offer:${v}`]} onClick={() => send(`offer:${v}`)}>🔒 Κλείδωμα Προσφοράς</B>}</div></>;
  } else if (lk.phase === 'offer_r' && r) {
    const hit = r.victims.includes(me.id);
    body = <div className={`lk-card ${r.success ? 'lk-ok' : 'lk-bad'} space-y-1`}><b>{r.success ? '✅ Επιτυχία' : '🚨 Παραβίαση'}</b><p>Σύνολο παρέας: <b>{r.sum}/{r.target}</b></p><p>Έδωσες {mine.offer} · Υπόλοιπο {mine.points}</p>
      {r.victims.length > 0 && <p>⚠️ {r.victims.map(nameOf).join(', ')}</p>}{hit && <p className="font-bold">⚠️ Η ποινή πέφτει σε ΕΣΕΝΑ: {r.text}</p>}</div>;
  } else if (lk.phase === 'sabotage') {
    if (mine.action) body = <div className="lk-card"><b>✅ Η κίνησή σου καταχωρήθηκε</b>{mine.spy ? <p>{mine.spy}</p> : <p className="text-sm opacity-80">Το σκανάρισμα βγαίνει στο τέλος της φάσης.</p>}</div>;
    else {
      const mv = K.movesFor(mine);
      const slot1 = mv.includes('cuff') ? 'cuff' : mv.includes('protect') ? 'protect' : null;
      const btn = (t) => (t && mv.includes(t) ? <button type="button" className={sab.type === t ? 'on' : ''} onClick={() => setSab({ ...sab, type: t })}><Img k={`sab-${t}`} />{SAB_LABEL[t]}</button> : <button type="button" disabled>—</button>);
      const ready = sab.type === 'swap' ? sab.target && sab.target2 && sab.target !== sab.target2 : sab.target;
      body = <><div className="lk-card"><b>{LK_TV.sabotage[0]}</b></div>
        <div className="lk-acts">{btn(slot1)}{btn('swap')}{btn('spy')}<button type="button" onClick={() => send('act:wait:::')}>Αναμονή</button></div>
        {sab.type && <div className="lk-card space-y-2 text-sm">
          {['cuff', 'spy', 'protect'].includes(sab.type) && <label className="block">{sab.type === 'spy' ? 'Ποια σκανάρεις;' : sab.type === 'protect' ? 'Ποια προστατεύεις από χειροπέδες;' : 'Επίλεξε παίκτρια'}<select className="ui-input w-full" value={sab.target} onChange={(e) => setSab({ ...sab, target: e.target.value })}>{opts(others)}</select></label>}
          {sab.type === 'cuff' && <label className="block">Θέση<select className="ui-input w-full" value={sab.mode} onChange={(e) => setSab({ ...sab, mode: e.target.value })}><option value="front">Μπροστά</option><option value="back">Πίσω</option></select></label>}
          {sab.type === 'swap' && <><label className="block">Παίκτρια 1<select className="ui-input w-full" value={sab.target} onChange={(e) => setSab({ ...sab, target: e.target.value })}>{opts(ids)}</select></label>
            <label className="block">Παίκτρια 2<select className="ui-input w-full" value={sab.target2} onChange={(e) => setSab({ ...sab, target2: e.target.value })}>{opts(ids)}</select></label>
            <label className="block">Τύπος<select className="ui-input w-full" value={sab.mode === 'laces' ? 'laces' : 'swap'} onChange={(e) => setSab({ ...sab, mode: e.target.value })}><option value="swap">Ανταλλαγή υποδημάτων</option><option value="laces">Ανάποδα / δεμένα κορδόνια</option></select></label></>}
          <B kind="primary" disabled={!ready} onClick={() => send(sab.type === 'swap' ? `act:swap:${sab.target}:${sab.target2}:${sab.mode === 'laces' ? 'laces' : 'swap'}` : `act:${sab.type}:${sab.target}::${sab.type === 'cuff' ? sab.mode : ''}`)}>Επιβεβαίωση Ενέργειας</B>
        </div>}</>;
    }
  } else if (lk.phase === 'sabotage_r') body = <><div className="lk-card font-bold">👉 {LK_TV.sabotage_r}</div><div className="lk-card"><b>📣 Δημόσια Εφέ</b><ul className="list-disc pl-5 text-sm">{lk.events.map((e) => <li key={e}>{e}</li>)}</ul>{mine.spy && <p className="text-sm">{mine.spy}</p>}</div></>;
  else if (lk.phase === 'reaction') {
    const rule = K.reactionRule(cg);
    const ally = mine.pose ? <div className="lk-card font-bold">👉 Συμμαχική Εντολή: Πάτησε για τη δεμένη παίκτρια</div> : null;
    if (mine.reaction) body = <div className={`lk-card ${mine.reaction.ok ? 'lk-ok' : 'lk-bad'}`}><b>{mine.reaction.ok ? '✅ Σωστό!' : mine.reaction.early ? '❌ Πάτησες νωρίς!' : '❌ Λάθος κωδικός'}</b>{mine.reaction.ok && <p>{(mine.reaction.ms / 1000).toFixed(2)}s</p>}</div>;
    else if (lk.reactMode === 'tap') body = <>{ally}<p className="text-xs opacity-80 text-center">{rule}</p><button type="button" className={`lk-tap ${goNow ? 'go' : ''}`} onPointerDown={() => send(goNow ? `tap:${Math.max(0, Date.now() - seen - (lk.goDelay || 0))}` : 'tap:early')}>{goNow ? 'Πάτησε τώρα!' : 'Περίμενε το πράσινο…'}</button></>;
    else body = <>{ally}<div className="lk-card"><b>⚡ Καταχώρησε τον κωδικό!</b><p className="text-xs opacity-80">Τον βλέπεις στην TV. {rule}</p></div>
      <div className="lk-dots">{[0, 1, 2, 3].map((i) => <span key={i} style={seq[i] ? { background: LK_COLOR_HEX[seq[i]], borderStyle: 'solid' } : undefined} />)}</div>
      <div className="lk-colors">{Object.keys(LK_COLOR_HEX).map((col) => <button key={col} type="button" style={{ background: LK_COLOR_HEX[col] }} onPointerDown={() => { const n = [...seq, col].slice(0, 4); setSeq(n); if (n.length === 4) send(`col:${K.colCode(n)}:${Date.now() - seen}`); }} />)}</div>
      <B kind="ghost" onClick={() => setSeq([])}>↺ Σβήσιμο</B></>;
  } else if (lk.phase === 'reaction_r' && r) {
    const w = r.winners.some((x) => x.pid === me.id);
    body = <div className={`lk-card ${w ? 'lk-ok' : ''} space-y-1`}>{w && <Img k="key" className="lk-img" />}<b>{w ? '🗝️ Κέρδισες Κλειδί Απελευθέρωσης — Διάλεξε ποια λύνεται' : '⚡ Αποτελέσματα'}</b>
      {r.winners.map((x, i) => <p key={x.pid}>{i + 1}. {x.name} · {(x.ms / 1000).toFixed(2)}s</p>)}{!r.winners.length && <p>Καμία σωστή απάντηση.</p>}{r.extra.map((e) => <p key={e}>{e}</p>)}
      {w && <p className="text-xs opacity-80">Πάτα «🗝️ Κλειδί» κάτω για να λύσεις εσένα ή φίλη.</p>}</div>;
  } else if (lk.phase === 'vote') {
    body = <><div className="lk-card"><b>Ποια μπαίνει στο επόμενο δέσιμο / Hogtie;</b>{mine.vote && <p>✅ Η ψήφος σου καταχωρήθηκε: <b>{nameOf(mine.vote)}</b></p>}</div>
      {!mine.vote && <><div className="lk-plist">{others.filter((pid) => !lk.ps[pid].revealed).map((pid) => <button key={pid} type="button" className={voteSel === pid ? 'on' : ''} onClick={() => setVoteSel(pid)}><span>{nameOf(pid)}<br /><small>{LV_ICON[lk.ps[pid].level]} {K.statusLabel(lk.ps[pid])}</small></span></button>)}</div>
        <B kind="primary" disabled={!voteSel} onClick={() => send(`vote:${voteSel}`)}>Καταχώρηση Ψήφου</B></>}</>;
  } else if (lk.phase === 'vote_r' && r) {
    const hit = r.victim === me.id;
    body = <div className={`lk-card ${hit ? 'lk-bad' : ''} space-y-1`}><b>{r.victim ? (hit ? '🚨 Η ψηφοφορία έπεσε σε ΕΣΕΝΑ' : `🚨 ${nameOf(r.victim)}`) : 'Καμία ψήφος'}</b>
      {r.victim && <p><b>{r.role === 'bad' ? '😈 ΗΤΑΝ BAD GIRL! Αποκαλύφθηκε.' : '💖 Ήταν στο Squad…'}</b></p>}
      {r.keyed?.length > 0 && <p>🗝️ Κλειδί για σωστή ψήφο: {r.keyed.join(', ')}</p>}
      {hit && <><Img k={K.stKey(mine)} className="lk-img" /><p>Νέα Κατάσταση: <b>{K.statusLabel(mine)}</b>{mine.level >= 2 ? ' για 1 γύρο' : ''}</p></>}
      <p className="text-xs opacity-70">Τέλος γύρου {lk.round}/{lk.settings.rounds}</p></div>;
  } else if (lk.phase === 'end' && lk.winner) {
    const w = lk.winner; const won = (w.team === 'bad') === (mine.role === 'bad');
    const i = w.table.findIndex((x) => x.pid === me.id); const row = w.table[i];
    body = <div className={`lk-card ${won ? 'lk-ok' : 'lk-bad'} space-y-1 text-center`}><b className="text-xl">{won ? '🏆 ΚΕΡΔΙΣΕΣ!' : '💔 Έχασες'}</b><p>Ο ρόλος σου: <b>{mine.role === 'bad' ? '😈 Bad Girl' : '💖 Squad'}</b></p><p>{w.reason}</p>
      {row && <p>#{i + 1} θέση · {row.points} πόντοι · {row.keys} κλειδιά · {row.penalties} ποινές · {row.wins} νίκες βραδιάς</p>}
      {w.awards.filter((a) => a.pid === me.id).map((a) => <p key={a.title}>🏅 {a.title}</p>)}
      {lk.series?.games > 0 && <p className="text-xs opacity-70">Σκορ βραδιάς: 💖 {lk.series.squad} – {lk.series.bad} 😈</p>}
      <p className="text-sm opacity-80">🔓 Ζήτα να σε λύσουν πρώτα απ&apos; όλα!</p>
      <B kind="primary" onClick={() => send('again')}>🔁 Θέλω κι άλλη παρτίδα</B></div>;
  }
  const live = mine.inMatch && !['lobby', 'end'].includes(lk.phase);
  const keyList = ids.filter((pid) => lk.ps[pid].level > 0);
  const abil = mine.ability ? LK_ABILITIES[mine.ability] : null;
  const abilList = mine.ability === 'masterKey' ? ids.filter((pid) => lk.ps[pid].level > 0) : mine.ability === 'ambush' ? others.filter((pid) => lk.ps[pid].level >= 1) : others;
  return (
    <section className="ui-card space-y-3 lk-skin">
      <style>{CSS}</style>
      {msg && <div className="lk-flash">{msg}</div>}
      <div className="flex items-center justify-between gap-2">
        <div className="lk-fw text-xs font-bold uppercase tracking-widest"><Pic k="icon" alt="🔒" /> Lockdown &amp; Heels · {LK_PHASE_NAME[lk.phase]}{lk.round ? ` · Γ${lk.round}/${lk.settings.rounds}` : ''}</div>
        <div className="text-2xl font-black tabular-nums">{timerText(lk, now)}</div>
      </div>
      {mine.inMatch && lk.phase !== 'lobby' && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>💰 <b>{mine.points}</b></span><span>{LV_ICON[mine.level]} {K.statusLabel(mine)}</span><span className="lk-fw"><Pic k={`fw-${mine.footwear || 0}`} alt={FW_ICON[mine.footwear]} /> {LK_FOOTWEAR[mine.footwear]}</span>{mine.blind && <span className="lk-fw"><Pic k="blind" alt="🙈" /> Μάσκα</span>}<span>🗝️ {mine.keys}</span>
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => setRoleOpen((v) => !v)}>{mine.role === 'bad' ? '😈' : '💖'} Ρόλος</button>
        </div>
      )}
      {roleOpen && mine.role && <div className="lk-card space-y-1" onClick={() => setRoleOpen(false)}><Img k={`role-${mine.role}`} className="lk-img" /><b>{LK_ROLE_TXT[mine.role]}</b>{mine.role === 'bad' && mine.mates?.length > 0 && <p>😈 {mine.mates.map(nameOf).join(', ')}</p>}{mine.revealed && <p>Σε ανακάλυψαν: από τώρα έχεις μόνο Σκανάρισμα.</p>}</div>}
      {lk.phase !== 'lobby' && mine.inMatch && <Img k={K.stKey(mine)} className="lk-img" style={{ maxHeight: 140 }} />}
      {body}
      {err && <p className="text-sm text-red-300">{err}</p>}
      {live && (
        <div className="flex flex-wrap gap-2">
          <B disabled={mine.keys < 1 || !keyList.length} onClick={() => { setPick(''); setModal('key'); }}>🗝️ Κλειδί ({mine.keys})</B>
          {abil && <B disabled={mine.abilityUsed} onClick={() => { setPick(''); setModal('abil'); }}>✨ {abil.name}{mine.abilityUsed ? ' ✓' : ''}</B>}
          <B kind="ghost" onClick={() => setModal('rules')}>📖 Πώς παίζεται</B>
        </div>
      )}
      {modal && (
        <div className="lk-modal" onClick={() => setModal(null)}><div className="lk-card space-y-2" onClick={(e) => e.stopPropagation()}>
          {modal === 'rules' && <Rules />}
          {modal === 'key' && <><b>🗝️ Ποια λύνεις (−1 επίπεδο);</b><div className="lk-plist">{keyList.map((pid) => <button key={pid} type="button" className={pick === pid ? 'on' : ''} onClick={() => setPick(pid)}>{nameOf(pid)} · {K.statusLabel(lk.ps[pid])}</button>)}</div><B kind="primary" disabled={!pick} onClick={() => { send(`key:${pick}`); setModal(null); }}>Χρήση Κλειδιού</B></>}
          {modal === 'abil' && abil && <><Img k={`ability-${mine.ability}`} className="lk-img" /><b>✨ {abil.name}</b><p className="text-sm">{abil.desc}</p><div className="lk-plist">{abilList.map((pid) => <button key={pid} type="button" className={pick === pid ? 'on' : ''} onClick={() => setPick(pid)}>{nameOf(pid)} · {K.statusLabel(lk.ps[pid])}</button>)}</div><B kind="primary" disabled={!pick} onClick={() => { send(`abil:${pick}`); setModal(null); }}>Χρήση Ικανότητας</B></>}
          <B kind="ghost" onClick={() => setModal(null)}>Κλείσιμο</B>
        </div></div>
      )}
    </section>
  );
}
