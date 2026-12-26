// 23.2.0 · Admin → Φωτογραφίες → «📸 Οθόνες χωρίς φωτογραφία»: κάθε οθόνη του κινητού και της TV με τη φωτογραφία της (ή ότι λείπει).
import React, { useState } from 'react';
import { S232_PHOTOS } from '@/data/modes/s232Media';
import { movieArt } from '@/lib/movieArt';

const Thumb = ({ url, wide }) => url
  ? <img src={url} alt="" data-fit="cover" className={`rounded-lg bg-black object-contain ${wide ? 'h-16 w-28' : 'h-24 w-14'}`} />
  : <span className={`grid place-items-center rounded-lg bg-black/40 text-[10px] text-white/40 ${wide ? 'h-16 w-28' : 'h-24 w-14'}`}>λείπει</span>;

export default function ScreensPhotos() {
  const [only, setOnly] = useState(true);
  const rows = S232_PHOTOS.map(([g, slot, title, where]) => ({ g, slot, title, where, m: movieArt(slot), t: movieArt(`${slot}_tv`) }));
  const missing = rows.filter((r) => !r.m || !r.t);
  const list = only ? missing : rows;
  return (
    <section className="adm-card space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="adm-card-title">📸 Οθόνες χωρίς φωτογραφία</div>
        <span className="text-[13px] text-white/60">{rows.length - missing.length}/{rows.length} οθόνες πλήρεις (κινητό 9:16 + TV 16:9)</span>
        <label className="flex items-center gap-1 text-[13px]"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Μόνο όσες λείπουν</label>
      </div>
      {!list.length && <p className="text-[14px]">✅ Όλες οι οθόνες έχουν φωτογραφία.</p>}
      {['ΚΙΝΗΤΟ', 'TV'].map((g) => list.some((r) => r.g === g) && <div key={g} className="space-y-2">
        <b className="text-[13px] text-white/70">{g === 'TV' ? '📺 TV' : '📱 Κινητό της κοπέλας'}</b>
        {list.filter((r) => r.g === g).map((r) => <div key={r.slot} className="flex flex-wrap items-center gap-3 rounded-xl bg-black/20 p-2">
          <Thumb url={r.m} /><Thumb url={r.t} wide />
          <div className="min-w-0 flex-1 text-[13px]"><b>{r.title}</b><div className="text-white/55">{r.where}</div>
            <div className="font-mono text-[11px] text-white/45">{!r.m && `${r.slot}.jpg `}{!r.t && `${r.slot}_16x9.jpg`}</div></div>
        </div>)}
      </div>)}
      <p className="text-[12px] text-white/50">Ανέβασμα: «🗺️ Χάρτης» → «Αυτόματη σύνδεση», ομάδες «📸 23.2 · …». Η Πρόβα με ένα κουμπί δείχνει όσες εμφανίστηκαν χωρίς φωτογραφία.</p>
    </section>
  );
}
