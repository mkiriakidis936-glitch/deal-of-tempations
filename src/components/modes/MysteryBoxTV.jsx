import React from 'react';
import { StudioCanvas, Face } from '@/components/modes/StudioKit';
import { selfieById } from '@/lib/selfies';
import { mboxKind, mboxPhase, MBOX_TRY, MBOX_PASS } from '@/lib/mysteryBox';
import { studioSfx } from '@/lib/modeKit';
import { movieArt } from '@/lib/movieArt';
import { TournamentBracket } from '@/components/modes/TournamentTV';
import { tourOn, TOUR_PHASES } from '@/lib/tournament';

// 34.0.0 · 📦 Τηλεοπτική αποκάλυψη Μυστικού Κουτιού: κλειστό κουτί → αγωνία (τρέμει) → αποκάλυψη περιεχομένου.
// Κάθε κατηγορία έχει δικό της χρώμα και εικονίδιο. Στο «ΔΟΚΙΜΑΣΙΑ!» η TV δείχνει και την απόφαση της παίκτριας.
const CSS = `
.mbx{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;
  background:radial-gradient(60% 60% at 50% 45%, color-mix(in srgb, var(--mc) 35%, #1a1030), #08051a 75%)}
.mbx__k{font-size:40px;letter-spacing:.2em;color:#f6d27a}
.mbx__box{font-size:300px;line-height:1;filter:drop-shadow(0 0 60px var(--mc))}
.mbx__box.shake{animation:mbx-shake .18s infinite}
.mbx__box.pop{animation:mbx-pop .7s cubic-bezier(.2,1.6,.4,1) both}
.mbx__t{font-size:96px;color:#f6d27a;text-align:center;line-height:1.05;text-shadow:0 6px 30px rgba(0,0,0,.6)}
.mbx__s{margin-top:14px;font-size:46px;text-align:center;font-family:"Helvetica Neue",Arial,sans-serif;font-weight:800}
.mbx__who{display:flex;align-items:center;gap:22px;font-size:54px}
.mbx__ch{margin-top:18px;display:inline-block;padding:14px 34px;border-radius:18px;font-size:44px;background:rgba(0,0,0,.4);border:3px solid var(--mc)}
/* 5.0 · εικόνα 5: σκηνή με φωτογραφία, LIVE, και πίνακας Τουρνουά δεξιά όταν τρέχει τουρνουά */
.mbx__bg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.55}
.mbx__live{position:absolute;left:40px;top:30px;z-index:2;padding:8px 18px;border-radius:10px;background:#d81f2a;font-size:30px;letter-spacing:.1em}
.mbx__brand{position:absolute;left:0;right:0;top:24px;z-index:2;text-align:center;font-size:52px;color:#f6d27a;text-shadow:0 0 24px rgba(246,210,122,.6)}
.mbx__in{position:relative;z-index:1;display:grid;justify-items:center;gap:18px}
.mbx--split{grid-template-columns:56% 44%;place-items:center stretch}
.mbx--split .mbx__box{font-size:220px}.mbx--split .mbx__t{font-size:72px}.mbx--split .mbx__s{font-size:34px}.mbx--split .mbx__k{font-size:32px}
.mbx__tour{position:relative;z-index:1;margin-right:40px;padding:22px;border-radius:24px;background:rgba(20,8,40,.82);border:3px solid #f6d27a;box-shadow:0 0 40px rgba(246,210,122,.35)}
.mbx__tour h3{margin:0 0 12px;text-align:center;font-size:34px;color:#f6d27a;letter-spacing:.08em}
.mbx__tick{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;gap:40px;padding:14px 40px;background:rgba(0,0,0,.75);border-top:2px solid rgba(246,210,122,.5);font-size:26px;font-family:"Helvetica Neue",Arial,sans-serif;font-weight:800}
.mbx__tick b{color:#ff4d4d}
@keyframes mbx-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-7deg) scale(1.03)}75%{transform:rotate(7deg) scale(1.03)}}
@keyframes mbx-pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
`;
export default function MysteryBoxTV({ mb, players, muted, cg = null, nameOf = null, emblems = {} }) {
  const now = Date.now();
  const phase = mboxPhase(mb, now);
  const k = mboxKind(mb.kind);
  const p = players.find((x) => x.id === mb.pid);
  const played = React.useRef('');
  React.useEffect(() => {
    const key = `${mb.at}:${phase}`;
    if (played.current === key || muted) return;
    played.current = key;
    try { if (phase === 'open') studioSfx.applause(3); else studioSfx.hit(); } catch { /* χωρίς ήχο */ }
  }, [mb.at, phase, muted]);
  const split = !!cg && tourOn(cg) && !!nameOf;
  const bg = movieArt('mbox_stage');
  return (
    <StudioCanvas>
      <style>{CSS}</style>
      <div className={`mbx${split ? ' mbx--split' : ''}`} style={{ '--mc': k.color }}>
        {bg && <div className="mbx__bg" style={{ backgroundImage: `url("${bg}")` }} />}
        <div className="mbx__live">● LIVE</div>
        <div className="mbx__brand">DEAL OF TEMPATIONS</div>
        <div className="mbx__in">
          <div className="mbx__k">{phase === 'open' ? 'MYSTERY BOX EVOLUTION - ΑΠΟΚΑΛΥΨΗ!' : '📦 MYSTERY BOX EVOLUTION'}</div>
          <div className="mbx__who"><Face photo={selfieById(mb.pid)} name={p?.name} size={110} /><b>{p?.name || ''}</b></div>
          {phase !== 'open' ? (
            <>
              <div className={`mbx__box ${phase === 'suspense' ? 'shake' : ''}`}>🎁</div>
              <div className="mbx__s">{phase === 'closed' ? 'Ένα κλειστό κουτί…' : 'Τι κρύβει;…'}</div>
            </>
          ) : (
            <>
              <div className="mbx__box pop" key="open">{k.icon}</div>
              <div className="mbx__t">{k.title}</div>
              {mb.kind === 'trial' ? (
                <>
                  <div className="mbx__s">ΔΟΚΙΜΑΣΙΑ: {mb.item?.title}</div>
                  <div className="mbx__s" style={{ fontSize: 36, color: '#f6d27a' }}>Αν το κάνει: +{MBOX_TRY.points} Πόντοι &amp; +{MBOX_TRY.loot} Λεία · ΠΑΣΟ: −{MBOX_PASS} Πόντοι</div>
                  <div className="mbx__ch">{mb.choice === 'try' ? '👉 ΔΟΚΙΜΑΖΕΙ!' : mb.choice === 'pass' ? '🙅‍♀️ ΠΑΣΟ' : mb.choice === 'token' ? '🛡️ ΧΡΗΣΗ TOKEN' : '⏳ Αποφασίζει στο κινητό…'}</div>
                </>
              ) : (
                <div className="mbx__s">{mb.text || k.text}</div>
              )}
            </>
          )}
        </div>
        {split && (
          <div className="mbx__tour">
            <h3>🏆 ΤΟΥΡΝΟΥΑ · {TOUR_PHASES[cg.tour.phase] || ''}</h3>
            <TournamentBracket cg={cg} nameOf={nameOf} emblems={emblems} />
          </div>
        )}
        <div className="mbx__tick"><b>● LIVE</b><span>📦 MYSTERY BOX · {(p?.name || '').toLocaleUpperCase('el')}</span>{split && <span>🏆 ΤΟΥΡΝΟΥΑ · {TOUR_PHASES[cg.tour.phase] || ''}</span>}<span>#DEALOFTEMPATIONS</span></div>
      </div>
    </StudioCanvas>
  );
}
