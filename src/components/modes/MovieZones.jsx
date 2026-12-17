import React, { useState } from 'react';
import { MOVIE_ZONES, zoneById, zoneOf } from '@/data/modes/movieZones';
import { isNight } from '@/lib/campaignEngine';

// 15.0.0 · Οι 5 υποκατηγορίες της Ταινίας σε Tablet, TV και κινητό. Μόνο οργάνωση/πλοήγηση: κάθε κουμπί
// οδηγεί στην υπάρχουσα οθόνη της κονσόλας με τα ίδια κουμπιά και κανόνες όπως πριν.

export const liveZoneId = (cg) => zoneOf(cg, { night: cg ? isNight(cg) : false });

// Tablet: μπάρα με τις 5 υποκατηγορίες. Ανάβει μόνη της εκεί που βρίσκεται το παιχνίδι· πάτημα = τι περιλαμβάνει + «πήγαινε».
export function MovieZonesBar({ cg, screen, setScreen }) {
  const live = liveZoneId(cg);
  const [open, setOpen] = useState(null);
  const shown = zoneById(open);
  return (
    <section className="mvz space-y-2" aria-label="Υποκατηγορίες του παιχνιδιού">
      <div className="mvz-chips" role="tablist">
        {MOVIE_ZONES.map((z) => {
          const isLive = live === z.id;
          return (
            <button key={z.id} type="button" role="tab" aria-selected={open === z.id}
              onClick={() => setOpen((v) => (v === z.id ? null : z.id))}
              className={`mvz-chip ${isLive ? 'is-live' : ''} ${open === z.id ? 'is-open' : ''}`}>
              <span className="mvz-chip-icon" aria-hidden="true">{z.icon}</span>
              <span className="mvz-chip-label">{z.label}</span>
              {isLive && <span className="mvz-chip-live">● ΤΩΡΑ</span>}
            </button>
          );
        })}
      </div>
      {shown && (
        <div className="mvz-panel" role="region" aria-label={shown.label}>
          <div className="min-w-0 flex-1">
            <div className="mvz-panel-title">{shown.icon} {shown.label}</div>
            <p className="mvz-panel-text">{shown.desc}</p>
            <div className="mvz-panel-io"><b>📺 TV:</b> {shown.tv}</div>
            <div className="mvz-panel-io"><b>📱 Κινητά:</b> {shown.play}</div>
          </div>
          <div className="mvz-panel-actions">
            {shown.actions.map((a) => (
              <button key={a.label} type="button" className={`mvz-go ${screen === a.screen ? 'is-here' : ''}`} onClick={() => { setScreen(a.screen); setOpen(null); }}>
                {a.label} {screen === a.screen ? '· εδώ' : '→'}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// TV: μικρή ένδειξη της υποκατηγορίας που παίζεται τώρα (δίπλα στη μαρκίζα).
export function MovieZoneBadge({ cg, u }) {
  const z = zoneById(liveZoneId(cg));
  if (!z) return null;
  return (
    <div className="mvz-badge" style={{ fontSize: u ? u(0.95) : undefined }} aria-live="polite">
      <span aria-hidden="true">{z.icon}</span> {z.label}
    </div>
  );
}

// Κινητό: τι γίνεται τώρα στην Ταινία (υποκατηγορία + τι κάνει η παίκτρια).
export function MovieZoneCard({ cg }) {
  const z = zoneById(liveZoneId(cg));
  if (!z) return null;
  return (
    <div className="mvz-card" aria-live="polite">
      <div className="mvz-card-kicker">{z.icon} {z.label}</div>
      <div className="mvz-card-text">{z.play}</div>
    </div>
  );
}

export const MOVIE_ZONES_CSS = `
.mvz-chips { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.mvz-chip { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; min-height: 64px; padding: 8px 4px; border-radius: 16px;
  background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.10); color: #F5F1E8; text-align: center; transition: background .2s, border-color .2s; }
.mvz-chip-icon { font-size: 22px; line-height: 1; }
.mvz-chip-label { font-size: 12px; font-weight: 700; line-height: 1.15; }
.mvz-chip.is-open { background: rgba(232,194,107,.16); border-color: rgba(232,194,107,.6); }
.mvz-chip.is-live { border-color: var(--pg-e8c26b,#E8C26B); box-shadow: 0 0 0 1px var(--pg-e8c26b,#E8C26B), 0 0 24px -6px rgba(232,194,107,.7); }
.mvz-chip-live { font-size: 10px; font-weight: 800; letter-spacing: .08em; color: #FF6961; }
.mvz-panel { display: flex; flex-wrap: wrap; gap: 12px; padding: 12px 14px; border-radius: 18px; background: rgba(232,194,107,.08); border: 1px solid rgba(232,194,107,.35); }
.mvz-panel-title { font-weight: 800; font-size: 16px; color: var(--pg-f7e3a8,#F7E3A8); }
.mvz-panel-text { margin-top: 2px; font-size: 13px; opacity: .85; }
.mvz-panel-io { margin-top: 4px; font-size: 12px; opacity: .75; }
.mvz-panel-actions { display: flex; flex-direction: column; gap: 6px; min-width: 220px; }
.mvz-go { min-height: 40px; padding: 0 14px; border-radius: 999px; background: linear-gradient(180deg,var(--pg-f7e3a8,#F7E3A8),var(--pg-e8c26b,#E8C26B)); color: #000; font-weight: 800; font-size: 13px; text-align: left; }
.mvz-go.is-here { background: rgba(255,255,255,.12); color: #F5F1E8; }
.mvz-badge { display: inline-flex; align-items: center; gap: .4em; padding: .3em .8em; border-radius: 999px; background: rgba(0,0,0,.55); border: 1px solid rgba(232,194,107,.55); color: var(--pg-f7e3a8,#F7E3A8); font-weight: 800; white-space: nowrap; }
.mvz-card { padding: 12px 14px; border-radius: 18px; background: rgba(232,194,107,.10); border: 1px solid rgba(232,194,107,.45); }
.mvz-card-kicker { font-size: 12px; font-weight: 800; letter-spacing: .06em; color: var(--pg-f7e3a8,#F7E3A8); text-transform: uppercase; }
.mvz-card-text { margin-top: 4px; font-size: 15px; color: #F5F1E8; }
@media (max-width: 700px) { .mvz-chips { grid-template-columns: repeat(3, minmax(0, 1fr)); } .mvz-panel-actions { min-width: 0; width: 100%; } }
`;
