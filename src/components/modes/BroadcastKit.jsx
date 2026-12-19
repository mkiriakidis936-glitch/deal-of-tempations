import { sessionNow } from '@/lib/sessionClock';
import { ranking } from '@/lib/campaignEngine';
import React, { useEffect, useRef, useState } from 'react';
import { movieArt as movieArt11 } from '@/lib/movieArt'; // 11.1.0
import { MODE_MEDIA } from '@/data/brandArt';
import { isVideoUrl } from '@/lib/mediaKind';
import { MOVIE_MODE_ID } from '@/data/modes/campaignContent';
import { selfieById } from '@/lib/selfies';

// 17.0.0 · BROADCAST KIT — η TV σαν τηλεοπτικό show.
// • LivingBackdrop: οι φωτογραφίες «ζωντανεύουν» (αργό ζουμ/μετατόπιση Ken Burns) και εναλλάσσονται με crossfade.
// • LiveBug: «● LIVE» + ώρα + επεισόδιο πάνω δεξιά, όπως στα κανάλια.
// • NewsFlash: κάθε νέο γεγονός του παιχνιδιού μπαίνει ως «ΕΚΤΑΚΤΟ» lower-third για λίγα δευτερόλεπτα.
// • Stinger: σε κάθε αλλαγή οθόνης/φάσης περνά χρυσή «σκούπα» φωτός με μαύρες μπάρες σινεμά.
// Όλα είναι καθαρά οπτικά: δεν αλλάζουν κανόνες, ροή ή κατάσταση του παιχνιδιού.

export const BROADCAST_CSS = `
.bc-tick{position:fixed;left:0;right:0;bottom:0;z-index:58;display:flex;align-items:center;white-space:nowrap;overflow:hidden;background:linear-gradient(180deg,rgba(14,11,20,.97),rgba(6,5,10,.98));border-top:2px solid color-mix(in srgb,var(--pg-e8c26b,#E8C26B) 65%,transparent);color:#fff;font-weight:800;letter-spacing:.06em;font-family:"Helvetica Neue",Arial,sans-serif;pointer-events:none}
.bc-tick__live{color:#ff4d4d}.bc-tick__gold{color:var(--pg-f6d27a,#f6d27a)}.bc-tick__tag{margin-left:auto;opacity:.75}
.bc-tick__lines{display:flex;flex-direction:column;justify-content:center;gap:.25em;min-width:0}.bc-tick__l1{display:flex;gap:1.2em;font-weight:900;color:#fff;overflow:hidden;text-overflow:ellipsis}.bc-tick__l2{display:flex;gap:1.4em;color:rgba(255,255,255,.7);letter-spacing:.06em}.bc-tick__flash{flex:none;border-radius:10px;background:linear-gradient(180deg,#e2433f,#b3201d);color:#fff;letter-spacing:.12em;box-shadow:0 0 0 2px rgba(255,120,110,.5);animation:bc-in .45s both}.bc-tick__news{animation:bc-in .45s both}

@keyframes bc-kb-a { from { transform: scale(1.06) translate(-1.5%, -1%); } to { transform: scale(1.2) translate(1.5%, 1%); } }
@keyframes bc-kb-b { from { transform: scale(1.2) translate(1.5%, -1%); } to { transform: scale(1.06) translate(-1.5%, 1%); } }
.bc-kb { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: opacity 1.6s ease; will-change: transform, opacity; }
.bc-kb.a { animation: bc-kb-a 14s ease-in-out infinite alternate; } .bc-kb.b { animation: bc-kb-b 14s ease-in-out infinite alternate; }
.bc-bug { position: fixed; z-index: 60; display: flex; align-items: center; border-radius: 999px; background: rgba(8,7,10,.72); backdrop-filter: blur(10px);
  box-shadow: inset 0 0 0 1px rgba(232,194,107,.35); color: #fff; font-weight: 800; letter-spacing: .14em; pointer-events: none; }
.bc-dot { border-radius: 999px; background: var(--dot-red, var(--pg-ff3b5c,#FF3B5C)); box-shadow: 0 0 12px var(--dot-red, var(--pg-ff3b5c,#FF3B5C)); animation: bc-blink 1.2s ease-in-out infinite; }
@keyframes bc-blink { 50% { opacity: .25; } }
.bc-flash { position: fixed; z-index: 61; left: 0; display: flex; align-items: stretch; pointer-events: none; animation: bc-in .55s cubic-bezier(.2,.9,.2,1) both; }
.bc-flash.out { animation: bc-out .5s ease-in both; }
.bc-flash-tag { display: flex; align-items: center; background: linear-gradient(90deg,var(--dot-red, var(--pg-ff3b5c,#FF3B5C)),#C2183A); color: #fff; font-weight: 900; letter-spacing: .2em; }
.bc-flash-text { display: flex; align-items: center; background: linear-gradient(90deg,rgba(14,12,18,.96),rgba(14,12,18,.86)); color: #fff; font-weight: 800;
  box-shadow: inset 0 -3px 0 var(--pg-e8c26b,#E8C26B); max-width: 70vw; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@keyframes bc-in { from { transform: translateX(-105%); } to { transform: translateX(0); } }
@keyframes bc-out { to { transform: translateX(-105%); opacity: 0; } }
.bc-stinger { position: fixed; inset: 0; z-index: 70; pointer-events: none; overflow: hidden; }
.bc-stinger .bar { position: absolute; left: 0; right: 0; height: 12vh; background: #000; animation: bc-bar 1.6s ease-in-out both; }
.bc-stinger .bar.t { top: 0; transform-origin: top; } .bc-stinger .bar.b { bottom: 0; transform-origin: bottom; }
@keyframes bc-bar { 0% { transform: scaleY(0); } 25%, 70% { transform: scaleY(1); } 100% { transform: scaleY(0); } }
.bc-stinger .sweep { position: absolute; top: -20%; bottom: -20%; width: 28vw; left: -40vw; transform: skewX(-18deg);
  background: linear-gradient(90deg, transparent, rgba(255,241,196,.0) 10%, rgba(255,226,150,.55) 50%, rgba(255,241,196,0) 90%, transparent);
  filter: blur(6px); animation: bc-sweep 1.2s cubic-bezier(.6,.05,.3,1) .1s both; }
@keyframes bc-sweep { to { left: 120vw; } }
/* 17.1.0 · βροχή αντιδράσεων */
.bc-rain { position: fixed; inset: 0; z-index: 62; pointer-events: none; overflow: hidden; }
.bc-drop { position: absolute; bottom: -12vh; display: flex; flex-direction: column; align-items: center; animation: bc-rise 3.6s cubic-bezier(.2,.7,.3,1) forwards; }
.bc-drop .em { filter: drop-shadow(0 6px 14px rgba(0,0,0,.6)); }
.bc-drop .who { margin-top: .3em; border-radius: 999px; background: rgba(8,7,10,.75); color: #fff; font-weight: 800; padding: .15em .7em; white-space: nowrap; display: flex; align-items: center; gap: .4em; }
.bc-drop .who i { display: inline-block; border-radius: 999px; background: #333 center/cover; }
@keyframes bc-rise { 0% { transform: translateY(0) scale(.6); opacity: 0; } 12% { opacity: 1; transform: translateY(-14vh) scale(1.1); } 100% { transform: translateY(-88vh) translateX(var(--dx)) scale(.9); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .bc-kb.a, .bc-kb.b, .bc-dot, .bc-flash, .bc-stinger * { animation: none !important; } }
`;

/** Φωτογραφίες για «ζωντανό» φόντο: της πράξης/ηπείρου πρώτα, μετά οι κινηματογραφικές της Ταινίας. Ποτέ φωτογραφίες ποινών. */
export function livingSet(primary, continentId, limit = 6) {
  const out = [];
  const add = (u) => { if (u && !isVideoUrl(u) && !out.includes(u)) out.push(u); };
  add(primary);
  const cm = MODE_MEDIA[continentId] || {};
  add(cm.hero); (cm.gallery || []).forEach(add); add(cm.cover);
  (MODE_MEDIA[MOVIE_MODE_ID]?.sections || []).filter((s) => /^(act|cont|movie_|bg_tv)/.test(s.id) && !/_9x16$/.test(s.id)).forEach((s) => add(s.image));
  return out.slice(0, limit);
}

export function LivingBackdrop({ srcs = [], dim = 0.3, every = 9000 }) {
  const list = srcs.filter(Boolean);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % list.length), every);
    return () => clearInterval(t);
  }, [list.length, every]);
  if (!list.length) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity: dim }}>
      {list.map((src, k) => (
        <img key={src} src={src} alt="" className={`bc-kb ${k % 2 ? 'b' : 'a'}`} style={{ opacity: k === i % list.length ? 1 : 0 }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      ))}
    </div>
  );
}

const two = (n) => String(n).padStart(2, '0');

export function LiveBug({ u, label = 'ΖΩΝΤΑΝΑ', episode = '' }) {
  const d = new Date();
  return (
    <div className="bc-bug" style={{ top: u(1.1), right: u(1.4), gap: u(0.7), padding: `${u(0.45)} ${u(1)}`, fontSize: u(0.9) }}>
      <span className="bc-dot" style={{ width: u(0.75), height: u(0.75) }} />
      <span>{label}</span>
      <span className="tabular-nums text-white/70">{two(d.getHours())}:{two(d.getMinutes())}</span>
      {episode && <span className="text-[color:var(--pg-e8c26b,#E8C26B)]">{episode}</span>}
    </div>
  );
}

/** «ΕΚΤΑΚΤΟ»: το νεότερο γεγονός του ημερολογίου, για `ms`, μία φορά ανά γεγονός. */
export function NewsFlash({ log = [], u, ms = 6500 }) {
  const top = log[0];
  const now = Date.now();
  if (!top || !top.t || now - top.t > ms || now - top.t < 0) return null;
  const leaving = now - top.t > ms - 600;
  return (
    <div key={top.t} className={`bc-flash ${leaving ? 'out' : ''}`} style={{ bottom: u(4.2), height: u(3.2) }}>
      <div className="bc-flash-tag" style={{ padding: `0 ${u(1.1)}`, fontSize: u(1) }}>ΕΚΤΑΚΤΟ</div>
      <div className="bc-flash-text" style={{ padding: `0 ${u(1.6)}`, fontSize: u(1.5) }}>{top.text}</div>
    </div>
  );
}

/** Χρυσή σκούπα + μπάρες σινεμά όταν αλλάζει το `k` (π.χ. οθόνη, φάση, πράξη). */
export function Stinger({ k }) {
  const prev = useRef(k);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (prev.current !== k) { prev.current = k; setRun((n) => n + 1); }
  }, [k]);
  useEffect(() => {
    if (!run) return undefined;
    const t = setTimeout(() => setRun(0), 1700);
    return () => clearTimeout(t);
  }, [run]);
  if (!run) return null;
  return (
    <div key={run} className="bc-stinger" aria-hidden="true">
      <div className="bar t" /><div className="bar b" /><div className="sweep" />
    </div>
  );
}

/** 17.1.0 · Τα emoji που στέλνουν τα κινητά ανεβαίνουν από κάτω, με το πρόσωπο/όνομα της κοπέλας. */
export function ReactionRain({ u, players = [], sessionCode = '' }) {
  const [drops, setDrops] = useState([]);
  useEffect(() => {
    const on = (ev) => {
      const d = ev.detail || {};
      if (sessionCode && d.sessionCode && d.sessionCode !== sessionCode) return;
      const id = `${d.t}:${d.pid}:${Math.random()}`;
      setDrops((list) => [...list.slice(-24), { id, e: d.e, pid: d.pid, x: 6 + Math.random() * 88, dx: `${(Math.random() - 0.5) * 16}vw` }]);
      setTimeout(() => setDrops((list) => list.filter((x) => x.id !== id)), 3800);
    };
    window.addEventListener('dot-react', on);
    return () => window.removeEventListener('dot-react', on);
  }, [sessionCode]);
  if (!drops.length) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  return (
    <div className="bc-rain" aria-hidden="true">
      {drops.map((d) => (
        <div key={d.id} className="bc-drop" style={{ left: `${d.x}%`, '--dx': d.dx, fontSize: u(1) }}>
          <span className="em" style={{ fontSize: u(4.6) }}>{d.e}</span>
          {nameOf(d.pid) && <span className="who" style={{ fontSize: u(1) }}>{selfieById(d.pid) && <i style={{ width: u(1.6), height: u(1.6), backgroundImage: `url(${selfieById(d.pid)})` }} />}{nameOf(d.pid)}</span>}
        </div>
      ))}
    </div>
  );
}

/** 17.1.0 · «Θα τα καταφέρει;» — ζωντανή μπάρα ΝΑΙ/ΟΧΙ από τα κινητά. */
export function BetsMeter({ bets, trial, players = [], u }) {
  if (!trial || !bets || Number(bets.at) !== Number(trial.at)) return null;
  const votes = Object.entries(bets.votes || {});
  if (!votes.length) return null;
  const yes = votes.filter(([, v]) => v === 'win');
  const no = votes.filter(([, v]) => v === 'lose');
  const pct = Math.round((yes.length / votes.length) * 100);
  const face = (id) => {
    const ph = selfieById(id);
    const n = players.find((p) => p.id === id)?.name || '?';
    return <span key={id} title={n} className="inline-grid place-items-center rounded-full bg-white/15 bg-cover bg-center font-black" style={{ width: u(2), height: u(2), fontSize: u(0.9), ...(ph ? { backgroundImage: `url(${ph})` } : {}) }}>{ph ? '' : n.charAt(0)}</span>;
  };
  return (
    <div className="rounded-2xl" style={{ background: 'rgba(29,22,48,.85)', boxShadow: 'inset 0 0 0 1px rgba(232, 194, 107,.45)', padding: u(0.9) }}>
      <div className="font-bold uppercase tracking-[0.18em] text-[color:var(--pg-f7e3a8,#F7E3A8)]" style={{ fontSize: u(0.85) }}>🔮 Θα τα καταφέρει; · {votes.length} προβλέψεις</div>
      <div className="mt-2 flex overflow-hidden rounded-full font-black" style={{ height: u(2.2), fontSize: u(1.1) }}>
        <div className="flex items-center justify-start bg-[#30D158] text-black transition-all duration-700" style={{ width: `${Math.max(pct, yes.length ? 14 : 0)}%`, paddingLeft: u(0.7) }}>{yes.length ? `✅ ${yes.length}` : ''}</div>
        <div className="flex flex-1 items-center justify-end bg-[#FF453A] text-white" style={{ paddingRight: u(0.7) }}>{no.length ? `${no.length} ❌` : ''}</div>
      </div>
      <div className="mt-2 flex justify-between" style={{ gap: u(0.4) }}>
        <div className="flex flex-wrap" style={{ gap: u(0.3) }}>{yes.map(([id]) => face(id))}</div>
        <div className="flex flex-wrap justify-end" style={{ gap: u(0.3) }}>{no.map(([id]) => face(id))}</div>
      </div>
    </div>
  );
}

/** 17.1.0 · Μόλις κριθεί η δοκιμασία: ποιες το μάντεψαν σωστά (για 9″). */
export function BetResult({ cg, bets, players = [], u }) {
  const tr = cg?.trial;
  const last = cg?.lastTrial;
  if (!tr?.done || !last || !bets || Number(bets.at) !== Number(tr.at) || Date.now() - Number(last.at) > 9000 || !['win', 'lose'].includes(tr.outcome)) return null;
  const right = Object.entries(bets.votes || {}).filter(([, v]) => v === tr.outcome).map(([id]) => players.find((p) => p.id === id)?.name).filter(Boolean);
  return (
    <div className="bc-flash" style={{ bottom: u(8), height: u(3.2), left: 'auto', right: 0, flexDirection: 'row-reverse' }}>
      <div className="bc-flash-tag" style={{ padding: `0 ${u(1.1)}`, fontSize: u(1), background: 'linear-gradient(90deg,#B8862F,#A78BFA)' }}>🔮 ΜΑΝΤΙΣΣΕΣ</div>
      <div className="bc-flash-text" style={{ padding: `0 ${u(1.6)}`, fontSize: u(1.5) }}>{right.length ? `Το βρήκαν: ${right.join(' · ')}` : 'Καμία δεν το μάντεψε!'}</div>
    </div>
  );
}

/** Όλο το broadcast layer πάνω από κάθε οθόνη της TV. */
// 6.0.0 · Δ9: ίδιο κάτω ticker σε ΚΑΘΕ οθόνη της TV (χάρτης, κάρτα, Τροχός, Mystery Box, Τουρνουά, Φινάλε, Ταινία).
export function BroadcastTicker({ u, cg, act, players = [], screen = '', breaking = null }) {
  // 8.0.0 · μία κάτω μπάρα σε δύο γραμμές: πάνω το ΕΚΤΑΚΤΟ (ή η οθόνη & η πρώτη), κάτω LIVE · ΠΡΑΞΗ · #tag.
  // Δεξιά μένει χώρος για το QR του ΚΟΙΝΟΥ.
  if (!cg) return null;
  const up = (x) => String(x || '').toLocaleUpperCase('el');
  const standings=ranking(cg,players,{final:!!cg.finalLock});
  const top = standings[0];
  const f = (cg.log || [])[0];
  const now = sessionNow();
  // 11.0.0 · 📰 «Breaking news» από το Control Room: δικό σου κείμενο για 20″ (πάνω από τα γεγονότα)
  const brk = breaking?.text && breaking.at && now - breaking.at >= 0 && now - breaking.at <= 20000 ? { t: breaking.at, text: breaking.text } : null;
  const flash = brk || (f && f.t && now - f.t >= 0 && now - f.t <= 6500 ? f : null);
  const meta = [act && `ΠΡΑΞΗ ${two(act.index + 1)}/${two(act.total)}${act.info?.name ? ` · ${up(act.info.name)}` : ''}`, '#DEALOFTEMPATIONS'].filter(Boolean);
  return (
    <div className="bc-tick" style={{ ...(brk ? {background:'linear-gradient(105deg,#990e2e,#340e23 52%,#130d1d)',borderTop:'3px solid #ffbd82'} : {}), height: u(6.2), padding: `0 ${u(2)}`, gap: u(1.4) }}>
      {brk && movieArt11('bg_breaking') && <img src={movieArt11('bg_breaking')} alt="" style={{ height: u(2.6), aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: u(0.4), marginRight: u(0.6), flexShrink: 0 }} />}{/* 11.1.0 */}
      {flash && <b key={flash.t} className="bc-tick__flash" style={{ fontSize: u(1.15), padding: `${u(0.5)} ${u(1.1)}` }} >{breaking?.kind==='tight'?'ΑΝΑΤΡΟΠΗ':'ΕΚΤΑΚΤΟ'}</b>}
      <div className="bc-tick__lines">
        <div className="bc-tick__l1" style={{ fontSize: u(1.45) }}>
          {flash ? <span key={flash.t} className="bc-tick__news" style={brk ? {whiteSpace:"normal",lineHeight:1.13,fontSize:u(flash.text.length>95?1.05:1.27),overflowWrap:"anywhere"} : undefined}>{flash.text}</span> : (
            <>
              {screen && <span className="bc-tick__gold">{screen}</span>}
              {top && <span>{standings[1]?.score===top.score?'ΙΣΟΒΑΘΜΙΑ':'ΠΡΩΤΗ'} · {up(top.name)} · {top.score}</span>}
            </>
          )}
        </div>
        <div className="bc-tick__l2" style={{ fontSize: u(0.95) }}><b className="bc-tick__live">● LIVE</b>{meta.map((m) => <span key={m}>{m}</span>)}</div>
      </div>
    </div>
  );
}

export function BroadcastLayer({ u, cg, screenKey, label = 'ΖΩΝΤΑΝΑ', act = null, bug = true, players = [], sessionCode = '', bets = null, screen = '', breaking = null }) {
  return (
    <>
      <style>{BROADCAST_CSS}</style>
      <BroadcastTicker u={u} cg={cg} act={act} players={players} screen={screen} breaking={breaking} />
      {bug && <LiveBug u={u} label={label} episode={act ? `ΠΡΑΞΗ ${two(act.index + 1)}/${two(act.total)}` : ''} />}
      {/* 8.0.0 · το ΕΚΤΑΚΤΟ είναι πλέον μέσα στην κάτω μπάρα (BroadcastTicker) */}
      <Stinger k={screenKey} />
      <BetResult cg={cg} bets={bets} players={players} u={u} />
      <ReactionRain u={u} players={players} sessionCode={sessionCode} />
    </>
  );
}
