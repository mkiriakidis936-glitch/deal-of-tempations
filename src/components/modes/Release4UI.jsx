import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import * as E from '@/lib/campaignEngine';
import * as R4 from '@/lib/release4';
import { WHEEL_PHOTO } from '@/data/modes/movieMedia';
import { TvBg, PhoneImg } from '@/components/modes/GxArt';
import { colorOf } from '@/components/modes/MovieGameUI';
import { turnPid } from '@/lib/movieBoardEngine';
import { movieArt } from '@/lib/movieArt';

// 4.0.0 · Release 4.0 — οθόνες για 😈 Εκδίκηση, 🗳️ Κοινό ψηφίζει, 🏰 Χάρτη βίλας (κανονική βραδιά).
// Χωρίς νέες φωτογραφίες: η Εκδίκηση δείχνει τη φωτογραφία της ποινής που υπάρχει ήδη, ο χάρτης ζωγραφίζεται από το app.

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
const nameFn = (players) => (id) => players.find((p) => p.id === id)?.name || '—';
const penaltySlot = (itemId) => WHEEL_PHOTO[itemId]?.[0] || '';

// ---------- 🏰 Χάρτης βίλας (SVG) ----------
export function VillaMap({ cg, players = [], highlight = null, className = '' }) {
  const nameOf = nameFn(players);
  return (
    <svg viewBox="0 0 1000 600" role="img" aria-label="Χάρτης βίλας" className={className} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <rect x="10" y="10" width="980" height="580" rx="28" fill="#0d0a12" stroke="#E8C26B" strokeWidth="4" />
      {R4.villaMap(cg).map((r) => {
        const color = r.owner ? colorOf(players, r.owner) : '#3a3340';
        const hot = highlight === r.zone;
        return (
          <g key={r.zone}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="18" fill={color} fillOpacity={r.owner ? 0.55 : 0.35} stroke={hot ? '#fff' : '#E8C26B'} strokeWidth={hot ? 10 : 3} />
            <text x={r.x + r.w / 2} y={r.y + r.h / 2 - 22} textAnchor="middle" fontSize="54">{r.icon}</text>
            <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 28} textAnchor="middle" fontSize="30" fontWeight="800" fill="#F7E3A8">{r.zone}</text>
            <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 68} textAnchor="middle" fontSize="34" fontWeight="900" fill="#fff">{r.owner ? `👑 ${nameOf(r.owner)}` : 'ελεύθερη'}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- TV ----------
export function Release4TV({ state }) {
  const now = useNow(300);
  const cg = state?.mg?.cg;
  const players = state?.players || [];
  if (!cg || cg.bach) return null;
  const nameOf = nameFn(players);
  // 🗳️ Κοινό ψηφίζει: QR για το ΖΩΝΤΑΝΑ + μπάρες
  if (R4.audVisible(cg, now)) {
    const p = cg.audPoll;
    const counts = p.open ? R4.audCounts(p, state.audVotes?.[p.id] || {}) : (p.counts || {});
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const link = state.live?.on && state.live?.token ? `${window.location.origin}/live/${state.live.token}` : '';
    return (
      <div className="vg-team"><div className="vg-team__card">
        <div className="vg-team__tag">🗳️ ΤΟ ΚΟΙΝΟ ΨΗΦΙΖΕΙ</div>
        <div className="vg-team__title" style={{ fontSize: '6vh' }}>{p.title}</div>
        <div style={{ display: 'flex', gap: '3vw', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
          {p.open && link && <div style={{ background: '#fff', padding: '1.2vh', borderRadius: '2vh' }}><QRCodeSVG value={link} size={Math.round(window.innerHeight * 0.26)} /></div>}
          <div style={{ display: 'grid', gap: '1.2vh', minWidth: '42vw' }}>
            {p.options.map((o) => {
              const n = counts[o.id] || 0;
              const win = !p.open && p.result === o.id;
              return (
                <div key={o.id} style={{ position: 'relative', borderRadius: '1.6vh', overflow: 'hidden', background: 'rgba(255,255,255,.12)', border: `3px solid ${win ? '#E8C26B' : 'rgba(255,255,255,.3)'}` }}>
                  <div style={{ position: 'absolute', inset: 0, width: `${total ? (n / total) * 100 : 0}%`, background: win ? '#E8C26B' : '#64D2FF', opacity: 0.55, transition: 'width .6s' }} />
                  <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', padding: '1.2vh 2vh', fontSize: '3.2vh', fontWeight: 900 }}><span>{win ? '🏆 ' : ''}{o.label}</span><span>{n}</span></div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="vg-team__text">{p.open ? (link ? `Σκάναρε το QR και ψήφισε · ${Math.max(0, Math.ceil((p.until - now) / 1000))}″` : 'Ανοίγει το ΖΩΝΤΑΝΑ για να ψηφίσει το κοινό') : 'Η ψηφοφορία έκλεισε'}</div>
      </div></div>
    );
  }
  // 😈 Εκδίκηση
  const r = R4.revengeOf(cg) || (cg.revenge?.phase === 'done' && now - (cg.revenge.doneAt || 0) < 6000 ? cg.revenge : null);
  if (r) {
    const item = r.itemId ? R4.wheelItemById(r.itemId) : null;
    return (
      <div className="vg-team"><div className="vg-team__card">
        {item && <TvBg slot={penaltySlot(item.id)} />}
        <div className="vg-team__tag">😈 ΕΚΔΙΚΗΣΗ · {r.n} ΠΟΙΝΕΣ</div>
        <div className="vg-team__title">{r.phase === 'pick' ? `${nameOf(r.pid)} διαλέγει την εκδίκησή της…` : `${nameOf(r.pid)} ➜ ${nameOf(r.target)}`}</div>
        {item && <div className="vg-team__text">{item.title}{r.phase === 'done' ? ' · ✔ εκτελέστηκε' : ''}</div>}
      </div></div>
    );
  }
  // 🏰 Κατάληψη ζώνης: ο χάρτης της βίλας για 8″
  const cap = R4.lastCapture(cg, now);
  if (cap) {
    return (
      <div className="vg-team"><div className="vg-team__card">
        <div className="vg-team__tag">🏰 ΧΑΡΤΗΣ ΒΙΛΑΣ</div>
        <div className="vg-team__title" style={{ fontSize: '5vh' }}>{nameOf(cap.pid)} κατέλαβε: {cap.zone}{cap.from ? ` (από ${nameOf(cap.from)})` : ''}</div>
        <div style={{ width: '62vw' }}><VillaMap cg={cg} players={players} highlight={cap.zone} /></div>
      </div></div>
    );
  }
  return null;
}

// ---------- Κινητό ----------
export function Release4Phone({ cg, me, players = [], sendAction }) {
  const [to, setTo] = useState('');
  const [opt, setOpt] = useState('');
  if (!cg || cg.bach || !me?.id) return null;
  const nameOf = nameFn(players);
  const blocks = [];
  const r = R4.revengeOf(cg);
  if (r && r.pid === me.id && r.phase === 'pick') {
    blocks.push(
      <div key="rv" className="ui-card space-y-2">
        <div className="text-2xl font-black">😈 ΕΚΔΙΚΗΣΗ</div>
        <div className="text-sm">Πήρες {r.n} ποινές. Διάλεξε σε ποια θα πάει η εκδίκηση και ποια ποινή θα πάρει.</div>
        <select className="ui-input w-full" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Σε ποια">
          <option value="">— σε ποια —</option>
          {players.filter((p) => p.id !== me.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="grid gap-2">
          {r.opts.map((id) => { const it = R4.wheelItemById(id); return <button key={id} type="button" className={`ui-btn ${opt === id ? 'ui-btn--primary' : ''}`} onClick={() => setOpt(id)}>{it?.title || id}</button>; })}
        </div>
        <button type="button" className="ui-btn ui-btn--danger w-full" disabled={!to || !opt} onClick={() => sendAction('cg_revenge', { target: to, value: opt })}>😈 ΕΚΔΙΚΗΣΗ</button>
      </div>,
    );
  }
  if (r && r.phase === 'exec' && r.target === me.id) {
    const it = R4.wheelItemById(r.itemId);
    blocks.push(<div key="rt" className="ui-card space-y-2 text-center"><PhoneImg slot={penaltySlot(r.itemId)} /><div className="text-2xl font-black">😈 ΕΚΔΙΚΗΣΗ ΑΠΟ ΤΗΝ {nameOf(r.pid).toUpperCase()}</div><div className="text-sm">{it?.text || it?.title}</div></div>);
  }
  if (R4.villaMapOn(cg) && E.currentAct(cg)?.continent === 'villa_takeover') {
    blocks.push(<div key="vm" className="ui-card space-y-2"><b>🏰 Χάρτης βίλας</b><VillaMap cg={cg} players={players} /></div>);
  }
  return blocks.length ? <div className="space-y-3">{blocks}</div> : null;
}

// ---------- Tablet ----------
export function Release4Tablet({ cg, up, players = [], state, updateState, log = () => {} }) {
  const now = useNow(1000);
  const [pollFor, setPollFor] = useState('');
  const [revTo, setRevTo] = useState('');
  if (!cg || cg.bach) return null;
  const nameOf = nameFn(players);
  const r = R4.revengeOf(cg);
  const p = cg.audPoll;
  const live = state?.live || {};
  const hex = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const target = pollFor || turnPid(cg) || players[0]?.id || '';
  const openPoll = (kind) => {
    if (!live.on) updateState?.({ live: { on: true, token: live.token || hex() } }); // το κοινό ψηφίζει από το ΖΩΝΤΑΝΑ
    const top = E.ranking(cg, players).slice(0, 4).map((x) => x.id);
    up((c) => R4.openAudPoll(c, { kind, pid: target, pids: top, players }));
    log(kind === 'winner' ? '🗳️ Το κοινό ψηφίζει νικήτρια' : `🗳️ Το κοινό ψηφίζει ποινή για την ${nameOf(target)}`);
  };
  const closePoll = () => { up((c) => R4.closeAudPoll(c, state?.audVotes?.[c.audPoll?.id] || {}, { players })); log('🗳️ Η ψηφοφορία του κοινού έκλεισε'); };
  return (
    <section className="space-y-3 rounded-2xl border border-[#64D2FF]/30 bg-[#0E141A] p-3">
      <div className="text-sm font-black uppercase tracking-widest text-[#64D2FF]">🚀 Release 4.0</div>
      {/* 🗳️ Κοινό ψηφίζει */}
      <div className="space-y-2 rounded-xl bg-white/5 p-2">
        <b>🗳️ Το κοινό ψηφίζει (QR στην TV)</b>
        {p?.open ? (
          <div className="space-y-1 text-sm">
            <div>{p.title} · {Math.max(0, Math.ceil((p.until - now) / 1000))}″</div>
            <div>{p.options.map((o) => `${o.label}: ${R4.audCounts(p, state?.audVotes?.[p.id] || {})[o.id] || 0}`).join(' · ')}</div>
            <button type="button" className="ui-btn ui-btn--primary w-full" onClick={closePoll}>■ Κλείσιμο & αποτέλεσμα</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select className="ui-input" value={target} onChange={(e) => setPollFor(e.target.value)} aria-label="Για ποια παίκτρια">
              {players.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <button type="button" className="ui-btn" disabled={!target} onClick={() => openPoll('penalty')}>⚖️ Ποινή για αυτήν</button>
            <button type="button" className="ui-btn" disabled={players.length < 2} onClick={() => openPoll('winner')}>🏆 Νικήτρια (πρώτες 4, +{R4.AUD_WINNER_POINTS})</button>
            {p && !p.open && p.result && <span className="w-full text-xs opacity-75">Τελευταίο αποτέλεσμα: {p.options.find((o) => o.id === p.result)?.label}</span>}
          </div>
        )}
      </div>
      {/* 😈 Εκδίκηση */}
      {r && (
        <div className="space-y-2 rounded-xl bg-[#3A0A12] p-2 text-sm">
          <b>😈 Εκδίκηση · {nameOf(r.pid)} ({r.n} ποινές)</b>
          {r.phase === 'pick' ? (
            <>
              <div className="opacity-80">Διαλέγει από το κινητό της. Αν δεν έχει κινητό, διάλεξε εδώ:</div>
              <select className="ui-input w-full" value={revTo} onChange={(e) => setRevTo(e.target.value)} aria-label="Σε ποια πάει η Εκδίκηση">
                <option value="">— σε ποια —</option>
                {players.filter((x) => x.id !== r.pid).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
              <div className="grid gap-1">
                {r.opts.map((id) => (
                  <button key={id} type="button" className="ui-btn" disabled={!revTo} onClick={() => { up((c) => R4.revengePick(c, r.pid, revTo, id)); log(`😈 Εκδίκηση: ${R4.wheelItemById(id)?.title} → ${nameOf(revTo)}`); }}>
                    {R4.wheelItemById(id)?.title}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div>{nameOf(r.pid)} ➜ {nameOf(r.target)}: {R4.wheelItemById(r.itemId)?.title}</div>
              <button type="button" className="ui-btn ui-btn--primary w-full" onClick={() => { up((c) => R4.revengeDone(c)); log('😈 Εκδίκηση εκτελέστηκε'); }}>✔ Εκτελέστηκε</button>
            </>
          )}
        </div>
      )}
      {/* 🏰 Χάρτης βίλας */}
      {R4.villaMapOn(cg) && <div className="rounded-xl bg-white/5 p-2"><b className="text-sm">🏰 Χάρτης βίλας</b><VillaMap cg={cg} players={players} /></div>}
    </section>
  );
}

// ---------- 🎬 Βίντεο 4.0 στην TV ----------
// Άνοιγμα βραδιάς · είσοδος κάθε Ηπείρου · Slot Arena · Στέψη: μία φορά, σε όλη την οθόνη. Διάλειμμα: σε επανάληψη.
// Χωρίς ανεβασμένο κλιπ δεν εμφανίζεται τίποτα (το παιχνίδι συνεχίζει όπως πριν).
export function Release4Video({ state }) {
  const now = useNow(500);
  const cg = state?.mg?.cg;
  const stopped = !!(state?.mg?.stop || state?.stopActive);
  const played = React.useRef(new Set());
  const [queue, setQueue] = useState([]);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const add = [];
    for (const ev of R4.r4VideoEvents(cg, now)) {
      if (played.current.has(ev.key)) continue;
      played.current.add(ev.key);
      add.push(...ev.ids.map((id) => movieArt(id)).filter(Boolean));
    }
    if (add.length) setQueue((q) => [...q, ...add]);
  }, [cg?.actStartedAt, cg?.arena?.at, cg?.finaleAt, cg?.status, Math.floor(now / 2000)]);
  if (!cg || stopped) return null;
  const src = queue[0];
  const loop = !src && cg.status === 'standby' ? movieArt('vid4_standby') : '';
  if (!src && !loop) return null;
  const next = () => setQueue((q) => q.slice(1));
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, background: '#000' }}>
      <video key={src || loop} src={src || loop} autoPlay playsInline muted={muted || !!loop} loop={!!loop}
        onEnded={src ? next : undefined} onError={src ? next : undefined}
        ref={(el) => { if (el && src && !muted) el.play?.().catch(() => setMuted(true)); }}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      {loop && <div style={{ position: 'absolute', left: '50%', bottom: '6vh', transform: 'translateX(-50%)', padding: '1vh 3vh', borderRadius: '99px', background: 'rgba(0,0,0,.55)', color: '#F7E3A8', fontSize: '3.4vh', fontWeight: 900 }}>⏸ ΔΙΑΛΕΙΜΜΑ</div>}
    </div>
  );
}
