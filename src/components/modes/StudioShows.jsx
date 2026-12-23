import React, { useEffect, useRef, useState } from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt, wheelPhoto } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import { studioSfx } from '@/lib/modeKit';
import { boardIndex, boardStopAt, BOARD_DECEL_MS, GOLD_MS, pollTally } from '@/lib/showExtras';
import { styleOf } from '@/lib/gifts';

// 19.0.0 · Νέες σκηνές του στούντιο (TV): Ταμπλό ποινών (Knockout), Χρυσή Βαλίτσα, Τελικός 2 φιναλίστ,
// τηλεφώνημα του Banker, Παρουσιάστρια στον αέρα. Όλα μέσα στον καμβά 1920×1080 (σταθερά px).

export const SHOWS_CSS = `
.ko-grid{display:grid;gap:14px;width:1180px}
.ko-tile{position:relative;height:150px;border-radius:14px;overflow:hidden;background:#120c18;border:3px solid #2e2238;box-shadow:inset 0 0 0 2px rgba(0,0,0,.6);display:flex;align-items:flex-end}
.ko-tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.32;filter:grayscale(.5)}
.ko-tile span{position:relative;z-index:1;width:100%;padding:6px 8px;font:800 18px/1.12 Arial;color:#e9e2f0;text-align:center;background:linear-gradient(0deg,rgba(0,0,0,.85),transparent)}
.ko-tile.on{border-color:#fff3c4;background:#3a2a08;box-shadow:0 0 0 3px var(--pg-f3cf6b,#f3cf6b),0 0 50px 12px rgba(243,207,107,.75);transform:scale(1.04);z-index:2}
.ko-tile.on img{opacity:.95;filter:none}
.ko-tile.win{border-color:#ff6b85;box-shadow:0 0 0 4px var(--pg-ff3b5c,#ff3b5c),0 0 70px 18px rgba(255,59,92,.8);transform:scale(1.08)}
.ko-tile.win img{opacity:1;filter:none}
.gc-case{width:340px;height:250px;border-radius:22px;position:relative;background:linear-gradient(180deg,#fff6cf,var(--pg-f3cf6b,#f3cf6b) 40%,#b98618 85%,#7a5410);
  border:4px solid var(--pg-fff1c4,#fff1c4);box-shadow:0 0 90px 25px rgba(243,207,107,.75),0 30px 60px rgba(0,0,0,.7);display:grid;place-items:center;font:900 110px/1 Georgia;color:#5a3a06}
.gc-case::before{content:"";position:absolute;top:-46px;left:50%;width:120px;height:46px;transform:translateX(-50%);border:12px solid #d9a840;border-bottom:0;border-radius:30px 30px 0 0}
.dl-case{width:260px;height:190px;border-radius:18px;position:relative;display:grid;place-items:center;font:900 110px/1 Georgia;color:#0b0b0d;
  background:linear-gradient(180deg,#ffffff,#e4e6ea 55%,#b9bdc4);border:3px solid #7d838c;box-shadow:0 20px 40px rgba(0,0,0,.6)}
.dl-case::before{content:"";position:absolute;top:-34px;left:50%;width:90px;height:34px;transform:translateX(-50%);border:9px solid #7d838c;border-bottom:0;border-radius:24px 24px 0 0}
.dl-case.gold{background:linear-gradient(180deg,#fff6cf,var(--pg-f3cf6b,#f3cf6b) 40%,#b98618);border-color:var(--pg-fff1c4,#fff1c4);color:#5a3a06;box-shadow:0 0 80px 20px rgba(243,207,107,.8)}
.dl-case.empty{background:linear-gradient(180deg,#3b3326,#241e15);border-color:#4a3f2c;color:#6b5a3a}
.dl-case.pick{outline:6px solid var(--pg-e0577f,#E0577F);outline-offset:8px}
.st-lower{position:absolute;left:360px;bottom:120px;display:flex;align-items:center;gap:18px;padding:14px 34px 14px 14px;z-index:20;border-radius:999px;
  background:linear-gradient(90deg,rgba(10,6,16,.95),rgba(42,26,8,.92));border:2px solid var(--pg-e8c26b,#e8c26b);box-shadow:0 20px 60px rgba(0,0,0,.7)}
.bk-sil{width:300px;height:300px;border-radius:24px;overflow:hidden;position:relative;background:radial-gradient(ellipse at 50% 35%,#f7d27a 0%,#a8741e 35%,#2a1806 75%);box-shadow:0 0 0 3px var(--pg-e8c26b,#e8c26b),0 0 60px rgba(232,194,107,.6)}
.bk-sil svg{position:absolute;inset:0;width:100%;height:100%}
.bk-sil img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
`;
const px = (n) => `${n}px`;

// ---------- Ταμπλό ποινών (Knockout) ----------
// Πότε ΕΙΔΕ αυτή η οθόνη το ΣΤΟΠ (τοπικό ρολόι → ίδιος χρόνος για φρενάρισμα και αποκάλυψη).
const STOP_SEEN = {};
export function stopSeenAt(wl, polls) {
  const stopped = polls?.stop && Number(polls.stop.at) === Number(wl.at);
  if (stopped && !STOP_SEEN[wl.at]) STOP_SEEN[wl.at] = Date.now();
  return STOP_SEEN[wl.at];
}
export function KnockoutBoard({ wl, w, polls, onLand, round = false }) {
  const items = w.items || [];
  const n = items.length;
  const stopAt = boardStopAt(wl, polls, stopSeenAt(wl, polls));
  const [, setT] = useState(0);
  const lastIdx = useRef(-1);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      setT((x) => x + 1);
      if (Date.now() < stopAt + BOARD_DECEL_MS + 200) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [wl.at, stopAt]);
  const now = Date.now();
  const idx = boardIndex({ at: wl.at, stopAt, now, n, target: Math.max(0, wl.index) });
  const landed = now >= stopAt + BOARD_DECEL_MS;
  if (idx !== lastIdx.current) {
    lastIdx.current = idx;
    if (!landed) { try { studioSfx.tick(now >= stopAt); } catch { /* */ } }
  }
  const landedRef = useRef(null);
  useEffect(() => { if (landed && landedRef.current !== wl.at) { landedRef.current = wl.at; try { studioSfx.hit(); } catch { /* */ } onLand?.(); } }, [landed, wl.at]);
  // 20.0.0 · ο 4ος Τροχός έχει 17 ποινές: περισσότερες στήλες και χαμηλότερα πλακίδια ώστε να χωράνε πάντα
  // 34.4.0 · Εικόνα 8: στρογγυλός τροχός με δείκτη πάνω — το κομμάτι που φωτίζεται έρχεται κάτω από τον δείκτη, μέχρι το ΣΤΟΠ.
  if (round && n) {
    const R = 200; const seg = 360 / n;
    const COLS = ['#C2305E', '#1fa66b', '#7a3fd0', '#E8A23B', '#2f7fe0', '#C4007F'];
    const pt = (deg, r = R) => [R + r * Math.sin((deg * Math.PI) / 180), R - r * Math.cos((deg * Math.PI) / 180)];
    return (
      <div className="relative" style={{ width: 'min(30vw, 46vh)', height: 'min(30vw, 46vh)', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.8))' }}>
        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2" style={{ width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderTop: '40px solid #F7E3A8', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.6))' }} />
        <svg viewBox="-12 -12 424 424" className="h-full w-full" style={{ transform: `rotate(${-(idx + 0.5) * seg}deg)`, transition: landed ? 'transform .4s ease-out' : 'transform .12s linear' }}>
          <circle cx={R} cy={R} r={R + 10} fill="#E8C26B" />
          {items.map((it, i) => {
            const [x1, y1] = pt(i * seg); const [x2, y2] = pt((i + 1) * seg); const [tx, ty] = pt((i + 0.5) * seg, R * 0.6);
            const words = String(it.title || '').toLocaleUpperCase('el').split(' ');
            const lines = []; words.forEach((wd) => { const l = lines[lines.length - 1]; if (l && (l + ' ' + wd).length <= 12) lines[lines.length - 1] = `${l} ${wd}`; else lines.push(wd); });
            return (
              <g key={it.id || i}>
                <path d={`M${R},${R} L${x1},${y1} A${R},${R} 0 ${seg > 180 ? 1 : 0} 1 ${x2},${y2} Z`} fill={COLS[i % COLS.length]} stroke="#F7E3A8" strokeWidth="2" opacity={i === idx || !landed ? 1 : 0.55} />
                <text x={tx} y={ty} transform={`rotate(${(i + 0.5) * seg} ${tx} ${ty})`} textAnchor="middle" fontSize={n > 12 ? 9 : 12} fontWeight="900" fill="#fff">
                  {lines.slice(0, 3).map((l, k) => <tspan key={k} x={tx} dy={k ? '1.1em' : `${-(Math.min(3, lines.length) - 1) * 0.55}em`}>{l}</tspan>)}
                </text>
              </g>
            );
          })}
          {Array.from({ length: 16 }, (_, i) => { const [x, y] = pt(i * 22.5, R + 5); return <circle key={i} cx={x} cy={y} r="4" fill="#FFF1C7" />; })}
          <circle cx={R} cy={R} r="34" fill="#E8C26B" stroke="#8A6420" strokeWidth="4" />
        </svg>
      </div>
    );
  }
  const cols = n <= 6 ? 3 : n <= 12 ? 4 : 6;
  const rows = Math.ceil(n / cols);
  const h = Math.min(150, Math.floor((600 - (rows - 1) * 14) / rows));
  return (
    <div className="ko-grid" style={{ gridTemplateColumns: `repeat(${cols},1fr)` }}>
      {items.map((it, i) => (
        <div key={it.id || i} className={`ko-tile ${i === idx ? (landed ? 'win' : 'on') : ''}`} style={{ height: h }}>
          {wheelPhoto(it.id, true) && <img src={wheelPhoto(it.id, true)} alt="" />}
          <span>{it.title}</span>
        </div>
      ))}
    </div>
  );
}
export const boardLanded = (wl, polls, now = Date.now()) => now >= boardStopAt(wl, polls, stopSeenAt(wl, polls)) + BOARD_DECEL_MS;

// ---------- Χρυσή Βαλίτσα ----------
export function GoldCaseTV({ g, nameOf, now = Date.now() }) {
  const photo = movieArt('gold_case');
  const left = Math.max(0, Math.ceil((g.until - now) / 1000));
  const r = g.result;
  const who = r?.pid ? nameOf(r.pid) : '';
  return (
    <StudioCanvas tone="gold">
      <style>{SHOWS_CSS}</style>
      <StudioSet />
      <LogoPlate a="ΧΡΥΣΗ" b="ΒΑΛΙΤΣΑ" />
      <div className="absolute flex flex-col items-center justify-center text-center text-white" style={{ left: 340, right: 340, top: 150, bottom: 40, gap: 26 }}>
        {!r && <>
          <div style={{ color: '#F7E3A8', font: '900 64px Georgia', textShadow: '0 0 30px rgba(243,207,107,.8)' }}>ΠΡΩΤΗ ΠΟΥ ΘΑ ΠΑΤΗΣΕΙ!</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 60 }}>
            {photo ? <img src={photo} alt="" style={{ height: 470, borderRadius: 26, boxShadow: '0 0 0 4px #F3CF6B, 0 0 90px rgba(243,207,107,.7)' }} /> : <div className="gc-case">?</div>}
            <div>
              <div className="show-led" style={{ fontSize: 150 }}>{left}″</div>
              <div style={{ font: '800 30px Arial', color: '#fff', marginTop: 10 }}>📱 Πάτα «ΠΑΡ' ΤΗΝ» στο κινητό σου</div>
              <div style={{ font: '700 26px Arial', color: '#E8C26B', marginTop: 8 }}>Δώρο… ή παγίδα;</div>
            </div>
          </div>
        </>}
        {r && r.pid && <>
          <Face photo={selfieById(r.pid)} name={who} size={210} />
          <div style={{ font: '900 72px Georgia', color: '#F7E3A8' }}>{who}</div>
          <div style={{ font: '900 60px Arial', letterSpacing: 4, padding: '14px 40px', borderRadius: 20, background: g.prize === 'gift' ? 'rgba(48,209,88,.2)' : 'rgba(255,59,92,.22)', border: `4px solid ${g.prize === 'gift' ? '#5CF08F' : '#FF6B85'}`, color: g.prize === 'gift' ? '#5CF08F' : '#FF6B85' }}>
            {g.prize === 'gift' ? `🎁 ΔΩΡΟ! +${g.amount} ΠΟΝΤΟΙ` : `😈 ΠΑΓΙΔΑ! −${g.amount} ΠΟΝΤΟΙ`}
          </div>
        </>}
        {r && !r.pid && <div style={{ font: '900 66px Georgia', color: '#cfc7d6' }}>Η βαλίτσα χάθηκε… καμία δεν πρόλαβε!</div>}
      </div>
    </StudioCanvas>
  );
}
export const GOLD_TOTAL_MS = GOLD_MS;

// ---------- Τελικός 2 φιναλίστ ----------
export function DuelTV({ du, nameOf, polls, players = [], now = Date.now() }) {
  const [a, b] = du.pids;
  const photo = movieArt('final_duel');
  const tally = pollTally(polls?.duel, du.at);
  const total = (tally[a] || 0) + (tally[b] || 0);
  const reveal = du.phase === 'reveal';
  const drum = reveal && now - du.revealAt < 2500;
  const left = du.phase === 'bet' ? Math.max(0, Math.ceil((du.betUntil - now) / 1000)) : du.phase === 'pick' ? Math.max(0, Math.ceil((du.pickUntil - now) / 1000)) : null;
  const caseCls = (k) => (reveal && !drum ? (du.gold === k ? 'gold' : 'empty') : '') + (du.choice === k ? ' pick' : '');
  const right = reveal && !drum && polls?.duel && Number(polls.duel.at) === Number(du.at) ? Object.entries(polls.duel.votes || {}).filter(([, v]) => v === du.winner).map(([pid]) => nameOf(pid)).filter((x) => x !== '—') : [];
  const Side = ({ pid, label }) => {
    const win = reveal && !drum && du.winner === pid;
    return (
      <div className="flex flex-col items-center" style={{ gap: 14, opacity: reveal && !drum && !win ? 0.45 : 1 }}>
        <Face photo={selfieById(pid)} name={nameOf(pid)} size={win ? 230 : 180} />
        <div style={{ font: '900 54px Georgia', color: win ? '#F7E3A8' : '#fff' }}>{nameOf(pid)}</div>
        <div style={{ font: '800 22px Arial', color: '#E8C26B', letterSpacing: 3 }}>{label}</div>
        {du.phase === 'bet' && <div style={{ font: '800 26px Arial', color: '#fff' }}>🎟️ {tally[pid] || 0} ποντάρουν</div>}
        {win && <div style={{ font: '900 46px Arial', color: '#5CF08F', letterSpacing: 4 }}>🏆 ΝΙΚΗΤΡΙΑ</div>}
      </div>
    );
  };
  return (
    <StudioCanvas tone="gold">
      <style>{SHOWS_CSS}</style>
      <StudioSet photo={photo} />
      <LogoPlate a="Ο ΜΕΓΑΛΟΣ" b="ΤΕΛΙΚΟΣ" />
      <div className="st-sub">{du.phase === 'bet' ? 'ΠΟΝΤΑΡΕΤΕ ΑΠΟ ΤΑ ΚΙΝΗΤΑ: ΠΟΙΑ ΘΑ ΚΕΡΔΙΣΕΙ;' : du.phase === 'pick' ? `${nameOf(a)}: ΔΙΑΛΕΞΕ ΒΑΛΙΤΣΑ Α Ή Β` : 'ΜΟΝΟ ΜΙΑ ΚΡΥΒΕΙ ΤΟ ΜΕΓΑΛΟ ΔΩΡΟ'}</div>
      <div className="absolute flex items-center justify-between" style={{ left: 380, right: 380, top: 250, bottom: 120 }}>
        <Side pid={a} label="1η ΦΙΝΑΛΙΣΤ" />
        <div className="flex flex-col items-center" style={{ gap: 30 }}>
          <div className="flex" style={{ gap: 50 }}>
            <div className={`dl-case ${caseCls('A')}`}>{reveal && !drum ? (du.gold === 'A' ? '🎁' : '✖') : 'Α'}</div>
            <div className={`dl-case ${caseCls('B')}`}>{reveal && !drum ? (du.gold === 'B' ? '🎁' : '✖') : 'Β'}</div>
          </div>
          {left != null && <div className="show-led" style={{ fontSize: 80 }}>{left}″</div>}
          {du.phase === 'bet' && total > 0 && (
            <div style={{ width: 560, height: 26, borderRadius: 13, overflow: 'hidden', display: 'flex', boxShadow: '0 0 0 2px #E8C26B' }}>
              <div style={{ width: `${((tally[a] || 0) / total) * 100}%`, background: '#E8C26B' }} />
              <div style={{ flex: 1, background: '#E0577F' }} />
            </div>
          )}
          {drum && <div style={{ font: '900 52px Georgia', color: '#F7E3A8' }}>🥁 Και η νικήτρια είναι…</div>}
          {right.length > 0 && <div style={{ font: '700 24px Arial', color: '#cfc7d6', maxWidth: 600, textAlign: 'center' }}>🎟️ Το βρήκαν: {right.join(', ')}</div>}
        </div>
        <Side pid={b} label="2η ΦΙΝΑΛΙΣΤ" />
      </div>
      {players.length === 0 && null}
    </StudioCanvas>
  );
}

// ---------- Ο Banker (σιλουέτα / φωτογραφία) ----------
export function BankerFigure({ size = 300, ringing = false, photo: own = '' }) {
  const photo = own || movieArt('banker_call'); // 20.1.0 · Banker Studio: δική του φωτογραφία
  return (
    <div className="bk-sil" style={{ width: px(size), height: px(size) }}>
      {photo ? <img src={photo} alt="" /> : (
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <path d="M150 62c26 0 44 20 44 46s-18 50-44 50-44-24-44-50 18-46 44-46z" fill="#120a04" />
          <path d="M60 300c4-66 40-110 90-110s86 44 90 110z" fill="#120a04" />
          <path d="M196 120c18 4 28 18 24 34l-14 2c2-10-4-20-14-22z" fill="#120a04" />
        </svg>
      )}
      {ringing && <div style={{ position: 'absolute', right: 14, top: 14, font: '900 54px Arial' }}>📞</div>}
    </div>
  );
}

// ---------- Παρουσιάστρια στον αέρα (lower third) ----------
export function PresenterLowerThird({ spot, nameOf, now = Date.now() }) {
  if (!spot?.at || now - spot.at > 10_000) return null;
  const photo = selfieById(spot.pid) || movieArt('presenter');
  const k = typeof window === 'undefined' ? 1 : Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  return (
    <div className="st-lower" style={{ position: 'fixed', left: '4vw', bottom: '13vh', transform: `scale(${k})`, transformOrigin: 'left bottom', zIndex: 75 }}>
      <style>{SHOWS_CSS}</style>
      <Face photo={photo} name={nameOf(spot.pid)} size={96} />
      <div>
        <div style={{ font: '800 16px Arial', letterSpacing: 4, color: '#E8C26B' }}>🎤 Η ΠΑΡΟΥΣΙΑΣΤΡΙΑ ΣΑΣ</div>
        <div style={{ font: '900 44px Georgia', color: '#fff' }}>{nameOf(spot.pid)}</div>
      </div>
    </div>
  );
}

// ---------- 20.0.0 · 🎁 Δώρο: 3 κλειστά κουτιά → αποκάλυψη με τη φωτογραφία του δώρου ----------
export const giftPickVisible = (gp, now = Date.now()) => !!gp && (gp.chosen == null ? now - gp.at < 10 * 60_000 : now - (gp.chosenAt || gp.at) < 25_000);
export function GiftPickTV({ gp, nameOf, now = Date.now() }) {
  const name = nameOf(gp.pid);
  const chosen = gp.chosen != null ? gp.options?.[gp.chosen] : null;
  const drum = chosen && now - (gp.chosenAt || 0) < 2500;
  const wardrobe = movieArt('shoe_wardrobe');
  return (
    <StudioCanvas tone="pink">
      <style>{SHOWS_CSS}</style>
      <StudioSet photo={chosen ? movieArt('bg_tv_big_gift') : wardrobe} /> {/* 22.4.0 · αποκάλυψη: Μεγάλο Δώρο */}
      <LogoPlate a="ΤΟ ΜΕΓΑΛΟ" b="ΔΩΡΟ" />
      <div className="st-sub">{chosen ? `${name.toLocaleUpperCase('el')} — ΤΟ ΔΩΡΟ ΣΟΥ` : `${name.toLocaleUpperCase('el')}: ΔΙΑΛΕΞΕ 1 ΑΠΟ ΤΑ 3 ΚΟΥΤΙΑ ΣΤΟ ΚΙΝΗΤΟ ΣΟΥ`}</div>
      <div className="absolute flex flex-col items-center justify-center text-center text-white" style={{ left: 340, right: 340, top: 170, bottom: 50, gap: 26 }}>
        {!chosen && <>
          <div className="flex" style={{ gap: 60 }}>
            {(gp.options || []).map((_, i) => <div key={i} className="dl-case gold" style={{ width: 230, height: 170, fontSize: 90 }}>{i + 1}</div>)}
          </div>
          <div style={{ font: '800 30px Arial', color: '#F7E3A8' }}>🎁 Μόνο δώρα στο νούμερό της — ποιο θα διαλέξει;</div>
        </>}
        {drum && <div style={{ font: '900 70px Georgia', color: '#F7E3A8' }}>🥁 Ανοίγει το κουτί {gp.chosen + 1}…</div>}
        {chosen && !drum && <>
          {chosen.photo ? <img src={chosen.photo} alt="" style={{ height: 470, borderRadius: 26, objectFit: 'cover', boxShadow: '0 0 0 4px #F3CF6B, 0 0 90px rgba(243,207,107,.65)' }} /> : <div style={{ fontSize: 200 }}>🎁</div>}
          <div style={{ font: '900 56px Georgia', color: '#F7E3A8' }}>{chosen.title || 'Το δώρο σου!'}</div>
          <div style={{ font: '800 28px Arial', color: '#fff' }}>👠 Στιγμή Σταχτοπούτας: φόρεσέ το και βγάλε φωτογραφία από το κινητό!</div>
        </>}
      </div>
    </StudioCanvas>
  );
}

// ---------- 20.0.0 · 👗 «Το look της βραδιάς» ----------
export const lookVoteVisible = (lv, now = Date.now()) => !!lv && (lv.open || now - (lv.closedAt || 0) < 20_000);
export function LookVoteTV({ lv, looks = {}, polls, nameOf, now = Date.now() }) {
  const tally = pollTally(polls?.look, lv.at);
  const ids = Object.keys(looks);
  const left = lv.open ? Math.max(0, Math.ceil((lv.until - now) / 1000)) : null;
  return (
    <StudioCanvas tone="pink">
      <style>{SHOWS_CSS}</style>
      <StudioSet />
      <LogoPlate a="ΤΟ LOOK" b="ΤΗΣ ΒΡΑΔΙΑΣ" />
      <div className="st-sub">{lv.open ? 'ΨΗΦΙΣΤΕ ΑΠΟ ΤΑ ΚΙΝΗΤΑ ΣΑΣ' : `👑 ΝΙΚΗΤΡΙΑ: ${nameOf(lv.winner).toLocaleUpperCase('el')}`}</div>
      <div className="absolute flex flex-wrap items-center justify-center" style={{ left: 360, right: 360, top: 190, bottom: 70, gap: 26 }}>
        {ids.map((pid) => {
          const win = !lv.open && lv.winner === pid;
          return (
            <div key={pid} className="flex flex-col items-center" style={{ gap: 8, opacity: !lv.open && !win ? 0.5 : 1 }}>
              <img src={looks[pid]} alt="" style={{ width: win ? 300 : 230, height: win ? 300 : 230, objectFit: 'cover', borderRadius: 22, boxShadow: win ? '0 0 0 5px #F3CF6B, 0 0 70px rgba(243,207,107,.8)' : '0 0 0 2px rgba(224, 87, 127,.6)' }} />
              <div style={{ font: '900 30px Georgia' }}>{nameOf(pid)}</div>
              <div style={{ font: '800 22px Arial', color: '#E0577F' }}>❤️ {(lv.open ? tally[pid] : lv.counts?.[pid]) || 0}</div>
            </div>
          );
        })}
      </div>
      {left != null && <div className="st-count">ΧΡΟΝΟΣ<b>{left}″</b></div>}
    </StudioCanvas>
  );
}

// ---------- 20.0.0 · 👠 «Γυάλινο γοβάκι» / ❓ «Ποια από εμάς;» ----------
export const whoVisible = (q, now = Date.now()) => !!q && (!q.revealed || now - (q.revealedAt || 0) < 12_000);
export function WhoQTV({ q, polls, nameOf, players = [], now = Date.now() }) {
  const photo = q.kind === 'shoe' && q.style ? movieArt(styleOf(q.style)?.slot) : '';
  const left = !q.revealed ? Math.max(0, Math.ceil((q.until - now) / 1000)) : null;
  const n = polls?.whoq && Number(polls.whoq.at) === Number(q.at) ? (polls.whoq.n ?? Object.keys(polls.whoq.votes || {}).length) : 0;
  return (
    <StudioCanvas tone="pink">
      <style>{SHOWS_CSS}</style>
      <StudioSet />
      <LogoPlate a={q.kind === 'shoe' ? 'ΓΥΑΛΙΝΟ' : 'ΠΟΙΑ ΑΠΟ'} b={q.kind === 'shoe' ? 'ΓΟΒΑΚΙ' : 'ΕΜΑΣ;'} />
      <div className="absolute flex items-center justify-center text-center text-white" style={{ left: 360, right: 360, top: 170, bottom: 60, gap: 50 }}>
        {photo && <img src={photo} alt="" style={{ height: 520, borderRadius: 26, boxShadow: '0 0 0 4px #E0577F, 0 0 70px rgba(224, 87, 127,.55)' }} />}
        <div className="flex flex-col items-center" style={{ gap: 24, maxWidth: photo ? 640 : 1100 }}>
          <div style={{ font: `900 ${photo ? 52 : 66}px/1.15 Georgia`, color: '#F7E3A8' }}>{q.q}</div>
          {!q.revealed ? <>
            <div className="show-led" style={{ fontSize: 110 }}>{left}″</div>
            <div style={{ font: '800 28px Arial' }}>📱 Απαντήστε από τα κινητά · {n} απάντησαν</div>
            <div style={{ font: '700 22px Arial', color: '#E8C26B' }}>Η πρώτη σωστή +3 · οι υπόλοιπες σωστές +1</div>
          </> : <>
            <Face photo={selfieById(q.answer)} name={nameOf(q.answer)} size={200} />
            <div style={{ font: '900 64px Georgia' }}>{nameOf(q.answer)}!</div>
            <div style={{ font: '800 26px Arial', color: '#5CF08F' }}>{(q.winners || []).length ? `🏆 ${(q.winners || []).map((w) => `${nameOf(w.pid)} +${w.pts}`).join(' · ')}` : 'Καμία δεν το βρήκε!'}</div>
          </>}
        </div>
      </div>
      {players.length === 0 && null}
    </StudioCanvas>
  );
}
