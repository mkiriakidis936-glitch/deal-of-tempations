import React, { useState, useEffect } from 'react';
import { ART } from '@/data/brandArt';

// 14.0.1 · Οθόνη φόρτωσης στο ύφος της εφαρμογής: λογότυπο (Admin → Media → Λογότυπο), χρυσός τίτλος,
// «The private reality game night». Πριν: 🔮 και «Ritual of Secrets» από το παλιό ύφος ταρώ.
export default function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 200);
    const t2 = setTimeout(() => setPhase(2), 1800);
    const t3 = setTimeout(() => onComplete(), 2200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  const on = phase >= 1;
  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center bg-black transition-opacity duration-700 ${phase === 2 ? 'opacity-0' : 'opacity-100'}`}
      style={{ background: 'radial-gradient(80% 60% at 50% 45%, rgba(232,194,107,0.14), #000 70%)' }}>
      <style>{'.dt-splash-gold{color:var(--pg-e8c26b,#E8C26B)!important;-webkit-text-fill-color:var(--pg-e8c26b,#E8C26B)!important}'}</style>
      <div className="text-center">
        <img src={ART.emblem || '/icons/icon-192.png'} alt="" onError={(e) => { e.currentTarget.src = '/icons/icon-192.png'; }}
          className={`mx-auto h-24 w-24 rounded-[26px] object-cover shadow-[0_20px_60px_-15px_rgba(232,194,107,0.6)] ring-1 ring-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] transition-all duration-700 ease-lux ${on ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`} />
        <div className={`ds-title mt-7 text-6xl leading-none transition-all duration-700 ease-lux sm:text-7xl ${on ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
          DEAL OF
        </div>
        <div className={`ds-title mt-3 text-4xl leading-none transition-all delay-300 duration-700 ease-lux sm:text-6xl dt-splash-gold ${on ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}>
          TEMPATIONS
        </div>
        <div className="mx-auto mt-8 h-px w-40" style={{ background: 'linear-gradient(90deg, transparent, var(--pg-e8c26b,#E8C26B), transparent)' }} />
        <div className={`ds-eyebrow mt-6 text-white/55 transition-opacity delay-500 duration-700 ${on ? 'opacity-100' : 'opacity-0'}`}>
          Η ιδιωτική βραδιά-παιχνίδι · 18+
        </div>
      </div>
    </div>
  );
}
