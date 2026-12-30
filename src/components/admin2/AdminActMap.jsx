import React from 'react';
import WorldMap from '@/components/modes/WorldMap';
import { MapAdminPreview } from '@/movie28/Movie28UI'; // 28.0.0 · 11
import { FORMATS, CONTINENTS } from '@/data/modes/campaignContent';

// 8.1.0 · Admin → Παιχνίδι → 🗺️ Χάρτης πράξεων (όπως η εικόνα): ο χάρτης με την πορεία της παρτίδας και οι 3 διάρκειες.
const ICON = { quick: '⏱️', marathon48: '🏆', marathon72: '👑' };
export default function AdminActMap({ activeSession }) {
  const cg = activeSession?.state?.mg?.cg || null;
  const players = activeSession?.state?.players || [];
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
  const act = cg ? (FORMATS[cg.format]?.acts || [])[cg.act || 0] : null;
  const active = cg && ['active', 'transition'].includes(cg.status) ? act?.continent : null;
  return (
    <div className="a2-page">
      <section className="a2-actmap">{/* 28.0.0 · 11 · προεπισκόπηση του παγκόσμιου χάρτη · οι εικόνες είναι οι «icon_» και «hero_» κάθε ηπείρου στις Φωτογραφίες */}
        <h3>🌍 ΠΑΓΚΟΣΜΙΟΣ ΧΑΡΤΗΣ · ΠΡΟΕΠΙΣΚΟΠΗΣΗ</h3>
        <MapAdminPreview />
      </section>
      <section className="a2-actmap">
        <h3>ΧΑΡΤΗΣ ΠΡΑΞΕΩΝ</h3>
        <p className="a2-muted">Ο χάρτης των ηπείρων γίνεται μία ενιαία ιστορία. Πόντοι, Λεία, Tokens, Καταζητούμενη και συμμαχίες περνούν από πράξη σε πράξη χωρίς να μηδενίζουν.{cg ? ` Παρτίδα ${activeSession.sessionCode}: πράξη ${(cg.act || 0) + 1}/${FORMATS[cg.format]?.acts?.length || '—'}.` : ''}</p>
        <WorldMap className="a2-actmap__map aspect-[2/1] w-full rounded-2xl" active={active} conquered={cg?.conquered || {}} names={names} />
        <div className="a2-actmap__fmts">
          {Object.values(FORMATS).map((f) => (
            <div key={f.id} className={`a2-actmap__f${cg?.format === f.id ? ' is-on' : ''}`}>
              <div className="a2-actmap__fh"><span>{ICON[f.id] || '🎬'}</span><div><b>{String(f.label || '').toLocaleUpperCase('el')}</b><small>{f.text || `${(f.acts || []).length} πράξεις`}</small></div></div>
              <ol>{(f.acts || []).map((a, i) => <li key={i} className={cg?.format === f.id && i === (cg.act || 0) ? 'is-now' : ''}>{(CONTINENTS.find((c) => c.id === a.continent)?.short || a.title || '').toLocaleUpperCase('el')}{a.title ? ` — ${String(a.title).toLocaleUpperCase('el')}` : ''}</li>)}</ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
