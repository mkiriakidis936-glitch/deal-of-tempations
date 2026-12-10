import React from 'react';
import Scene3D from '@/components/three/Scene3D';
import { buildGlobe } from '@/components/three/scenes/globe';
import WorldMap from '@/components/modes/WorldMap';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { contArt } from '@/lib/movieArt';

// 13.1.0 · 🌍 Η υδρόγειος στη θέση του επίπεδου χάρτη (TV). Ίδια props με το WorldMap, που μένει ως 2D εκδοχή.
export default function Globe3D(props) {
  const { active, conquered = {}, names = {}, night = false, zoom = null, route = null, ring = false, className = '', pawns = [] } = props;
  const done = {};
  Object.values(conquered).forEach((c) => { if (c?.continent) done[c.continent] = c; });
  const continents = CONTINENTS.map((c) => ({
    id: c.id, no: ring && c.id === active ? `💍 ${c.no}` : c.no, short: c.short, region: c.region,
    state: c.id === active ? 'active' : done[c.id] ? 'done' : 'idle',
    winner: done[c.id]?.winner ? names[done[c.id].winner] || '' : '',
    icon: contArt('icon', c.id) || '',
  }));
  const regionOf = (id) => CONTINENTS.find((c) => c.id === id)?.region;
  const data = {
    continents,
    night,
    zoom: zoom ? regionOf(zoom) : null,
    route: route ? route.map(regionOf) : null,
    // 31.4.0 · 🌍 πιόνια των παικτριών: ταξιδεύουν στη διαδρομή προς την ενεργή ήπειρο και μένουν εκεί
    pawns: pawns.map((p) => ({ id: p.id, name: p.name, color: p.color })),
    home: regionOf(active),
  };
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: 'radial-gradient(70% 90% at 50% 50%, #241452 0%, #0c0624 70%)', boxShadow: 'inset 0 0 0 2px rgba(232,194,107,.35)' }}>
      <Scene3D build={buildGlobe} idle data={data} label="Η υδρόγειος με τις 5 ηπείρους" className="h-full w-full"
        fallback={<WorldMap {...props} className="absolute inset-0 h-full w-full" />} sized />
    </div>
  );
}
