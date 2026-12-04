import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import * as E from '@/lib/campaignEngine';
import * as D from '@/lib/digitalGames';

// 21.0.0 · Ψηφιακά παιχνίδια στην TV. Radar: ΜΟΝΟ χρονόμετρο & Wanted Level — ποτέ οι κρυφές αποστολές.
const gold = '#F7E3A8';
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const tv = (slot) => movieArt(`${slot}_tv`) || movieArt(slot);

export function DigitalTV({ cg, players = [], nameOf, now = Date.now() }) {
  const d = cg.dgame;
  if (d.kind === 'radar') {
    const left = Math.max(0, Math.ceil((d.until - now) / 1000));
    return (
      <StudioCanvas tone="night">
        <StudioSet photo={tv('v21_d3_night_radar')} />
        <LogoPlate a="ΝΥΧΤΕΡΙΝΟ" b="RADAR" />
        <div className="absolute flex flex-col items-center text-center text-white" style={{ left: 200, right: 200, top: 170, bottom: 60, gap: 26 }}>
          <div style={{ width: 300, height: 300, borderRadius: '50%', border: '4px solid #3CF08F', boxShadow: '0 0 60px rgba(60,240,143,.5), inset 0 0 60px rgba(60,240,143,.3)', background: 'conic-gradient(from 0deg, rgba(60,240,143,.45), transparent 25%)' }} />
          {!d.done ? <div className="show-led" style={{ fontSize: 110 }}>{fmt(left)}</div> : <div style={{ font: '900 44px Georgia', color: gold }}>📡 Τέλος Radar · Ένταλμα: {d.warrant ? nameOf(d.warrant) : '—'}</div>}
          <div className="flex flex-wrap justify-center" style={{ gap: 14 }}>
            {players.map((p) => <div key={p.id} style={{ font: '800 26px Arial', padding: '6px 16px', borderRadius: 999, background: 'rgba(10,6,16,.85)', border: '2px solid rgba(232,194,107,.5)' }}>{p.name} · {'★'.repeat(E.statsOf(cg, p.id).wanted) || '☆'}</div>)}
          </div>
        </div>
      </StudioCanvas>
    );
  }
  if (d.kind === 'roulette') {
    const spinning = now < d.at + D.SPIN_MS;
    const t = D.ROULETTE_TESTS.find((x) => x.id === d.test);
    const roll = (i) => players[Math.floor(now / 120 + i) % Math.max(1, players.length)]?.id;
    return (
      <StudioCanvas tone="gold">
        <StudioSet photo={tv('v21_d1_command_roulette')} />
        <LogoPlate a="ΡΟΥΛΕΤΑ" b="ΕΝΤΟΛΩΝ" />
        <div className="absolute flex flex-col items-center text-center text-white" style={{ left: 160, right: 160, top: 170, bottom: 60, gap: 30 }}>
          <div className="flex items-center justify-center" style={{ gap: 80 }}>
            {[['ΕΚΤΕΛΕΣΤΡΙΑ', spinning ? roll(0) : d.exec], ['ΣΤΟΧΟΣ', spinning ? roll(2) : d.target]].map(([l, pid]) => (
              <div key={l} className="flex flex-col items-center" style={{ gap: 12 }}>
                <div style={{ font: '800 28px Arial', color: '#E8C26B', letterSpacing: 3 }}>{l}</div>
                <Face photo={selfieById(pid)} name={nameOf(pid)} size={170} />
                <div style={{ font: '900 44px Georgia' }}>{nameOf(pid)}</div>
              </div>
            ))}
          </div>
          <div style={{ font: '900 48px Georgia', color: gold }}>{spinning ? '🎡 …' : `⛓️ ${t?.label}`}</div>
          {!spinning && !d.done && <div style={{ font: '800 30px Arial' }}>📱 Η {nameOf(d.target)} αποφασίζει: Token Ασυλίας ή δοκιμασία;</div>}
          {d.done && <div style={{ font: '900 42px Georgia', color: d.choice === 'immune' ? '#5CF08F' : '#FF6B7F' }}>{d.choice === 'immune' ? '🛡️ Γλίτωσε με Token Ασυλίας!' : '⛓️ Μπαίνει στη δοκιμασία!'}</div>}
        </div>
      </StudioCanvas>
    );
  }
  return (
    <StudioCanvas tone="siren">
      <StudioSet photo={tv('v21_d2_heist_panel')} />
      <LogoPlate a="ΠΑΝΕΛ" b="ΛΗΣΤΕΙΑΣ" />
      <div className="absolute flex flex-col items-center text-center text-white" style={{ left: 160, right: 160, top: 170, bottom: 60, gap: 30 }}>
        <div className="flex items-center justify-center" style={{ gap: 80 }}>
          {[['ΚΛΕΦΤΡΑ', d.att], ['ΑΜΥΝΟΜΕΝΗ', d.def]].map(([l, pid]) => (
            <div key={l} className="flex flex-col items-center" style={{ gap: 12 }}>
              <div style={{ font: '800 28px Arial', color: '#E8C26B', letterSpacing: 3 }}>{l}</div>
              <Face photo={selfieById(pid)} name={nameOf(pid)} size={170} />
              <div style={{ font: '900 44px Georgia' }}>{nameOf(pid)}</div>
            </div>
          ))}
        </div>
        <div style={{ font: '900 46px Georgia', color: gold }}>🦹 Κλοπή {d.amount} {d.loot === 'loot' ? 'Λείας' : 'πόντων'}</div>
        {!d.done ? <div style={{ font: '800 30px Arial' }}>📱 Η {nameOf(d.def)} αποφασίζει: φυσική μονομαχία ή παράδοση;</div>
          : <div style={{ font: '900 42px Georgia', color: d.choice === 'duel' ? '#FFB020' : '#FF6B7F' }}>{d.choice === 'duel' ? '⚔️ Μονομαχία!' : '🦹 Η κλοπή πέρασε!'}</div>}
      </div>
    </StudioCanvas>
  );
}
