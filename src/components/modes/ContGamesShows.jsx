import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { movieArt } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import * as CG from '@/lib/continentGames';
import { contGameOf } from '@/data/modes/continentGames';
import { toneOf } from '@/lib/showExtras';

// 21.0.0 · Παιχνίδι ηπείρου στην TV: τίτλος, κάρτα, χρονόμετρο, γύρος/μέρος, μετρητής, ρόλοι, παρεμβολές, αποτέλεσμα.
// Η κρυφή γαργαλήτρια του 3B ΔΕΝ φαίνεται ποτέ στην TV.
const gold = '#F7E3A8';
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function ContGameTV({ cg, nameOf, polls = {}, now = Date.now() }) {
  const g = cg.cgame;
  const def = contGameOf(g.id);
  if (!def) return null;
  const photo = movieArt(`${def.photo}_tv`) || movieArt(def.photo);
  const left = CG.secsLeft(g, now);
  const part = CG.partOf(g, def, now);
  const round = CG.roundOf(g, def, now);
  const ctrl = g.control && g.control.until > now ? Math.ceil((g.control.until - now) / 1000) : 0;
  const oc = g.outcome ? def.outcomes.find((o) => o.id === g.outcome) : null;
  const inter = def.interfere && polls?.tgint && Number(polls.tgint.at) === Number(g.at) ? polls.tgint.list || [] : [];
  const lastInter = inter[inter.length - 1];
  const [a, b] = def.card.title.split(' | ');
  return (
    <StudioCanvas tone={toneOf(def.cont)}>
      <StudioSet photo={photo} />
      <LogoPlate a={a} b={def.no} />
      <div className="absolute flex text-white" style={{ left: 120, right: 120, top: 150, bottom: 110, gap: 50 }}>
        {photo && <img src={photo} alt="" style={{ width: 800, height: 450, objectFit: 'cover', borderRadius: 26, boxShadow: '0 0 0 4px #E8C26B, 0 0 70px rgba(232,194,107,.4)' }} />}
        <div className="flex flex-1 flex-col items-center text-center" style={{ gap: 18 }}>
          <div style={{ font: '900 44px/1.15 Georgia', color: gold }}>{b || def.title}</div>
          <div style={{ font: '700 26px/1.35 Arial', color: '#eee' }}>{def.card.text}</div>
          {g.zone && <div style={{ font: '800 28px Arial', color: '#E8C26B' }}>🏰 {g.zone} · +3 στο φινάλε</div>}
          {!oc ? (
            <>
              <div className="show-led" style={{ fontSize: 120 }}>{fmt(left)}</div>
              {g.pausedAt && <div style={{ font: '900 46px Arial', color: '#FF9F0A' }}>⏸️ ΠΑΥΣΗ ΣΚΗΝΗΣ</div>}
              {g.pausedAt && (movieArt('v23_safety_pause_16x9') || movieArt('v23_safety_pause')) && <img src={movieArt('v23_safety_pause_16x9') || movieArt('v23_safety_pause')} alt="" style={{ maxHeight: 220, borderRadius: 16 }} />}
              {part && <div style={{ font: '900 32px Arial', color: '#FF5FD2' }}>{part[2]}</div>}
              {def.rounds && <div style={{ font: '900 32px Arial', color: '#FF5FD2' }}>{def.rounds.label} {round + 1} από {def.rounds.n} · ποια γαργαλάει; 🤫</div>}
              {def.counter && (def.counter.duo ? <div style={{ font: '900 40px Arial' }}>{def.counter.unit} {def.counter.label}: {def.counter.duo.map((r) => `${nameOf(g.roles[r])} ${(g.counts || {})[r] || 0}`).join(' – ')}</div> : <div style={{ font: '900 40px Arial' }}>{def.counter.unit} {def.counter.label}: {g.count}{def.counter.max ? ` / ${def.counter.max}` : ''}</div>)}
              {ctrl > 0 && <div style={{ font: '900 34px Arial', color: '#FF5FD2' }}>⏱ Έλεγχος · {ctrl}″</div>}
              {lastInter && now - lastInter.t < 8000 && <div style={{ font: '900 36px Arial', color: '#FFB020' }}>📱 Παρεμβολή από την {nameOf(lastInter.pid)}: {(def.interfere.find(([k]) => k === lastInter.kind) || [])[1]}</div>}
            </>
          ) : (
            <div style={{ font: '900 56px Georgia', color: oc.tone === 'lose' ? '#FF6B7F' : '#5CF08F' }}>{oc.label}</div>
          )}
          {def.rounds && (g.rounds || []).some((r) => r?.ok != null) && (
            <div style={{ font: '800 26px Arial' }}>{(g.rounds || []).map((r, i) => (r?.ok == null ? null : <span key={i} style={{ marginRight: 18 }}>Γ{i + 1}: {r.ok ? '✅' : `❌ ${nameOf(r.tickler)}`}</span>))}</div>
          )}
          <div className="flex flex-wrap justify-center" style={{ gap: 16, marginTop: 'auto' }}>
            {Object.entries(def.roles).filter(([k]) => g.roles[k]).map(([k, r]) => (
              <div key={k} className="flex items-center" style={{ gap: 10, padding: '8px 18px 8px 8px', borderRadius: 999, background: 'rgba(10,6,16,.85)', border: '2px solid rgba(232,194,107,.6)' }}>
                <Face photo={selfieById(g.roles[k])} name={nameOf(g.roles[k])} size={56} />
                <div style={{ textAlign: 'left' }}><div style={{ font: '700 18px Arial', color: '#E8C26B' }}>{r.label}</div><div style={{ font: '900 26px Arial' }}>{nameOf(g.roles[k])}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudioCanvas>
  );
}
