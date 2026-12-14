import React from 'react';
import { StudioCanvas, Face } from '@/components/modes/StudioKit';
import { selfieById } from '@/lib/selfies';
import { mboxKind, mboxPhase, MBOX_TRY, MBOX_PASS } from '@/lib/mysteryBox';
import { studioSfx } from '@/lib/modeKit';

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
@keyframes mbx-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-7deg) scale(1.03)}75%{transform:rotate(7deg) scale(1.03)}}
@keyframes mbx-pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
`;
export default function MysteryBoxTV({ mb, players, muted }) {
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
  return (
    <StudioCanvas>
      <style>{CSS}</style>
      <div className="mbx" style={{ '--mc': k.color }}>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 18 }}>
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
      </div>
    </StudioCanvas>
  );
}
