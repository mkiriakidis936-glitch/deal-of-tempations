import React, { useState } from 'react';
import { V21_PHOTOS } from '@/data/modes/v21Media';
import { PhotoProvider, PhotoSlot, PhotoMessage, usePhotos, sectionUrl } from '@/components/admin2/photoSlots';

// 22.0.0 · Νέο Admin → ΦΩΤΟΓΡΑΦΙΕΣ → Ανά θέμα: κάθε θέμα του παιχνιδιού με TV (16:9) και κινητό,
// ανέβασμα / αλλαγή / αφαίρεση πάνω στο ίδιο το θέμα, ✓/✗ και «μόνο όσα λείπουν».

function Board() {
  const p = usePhotos();
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [group, setGroup] = useState('all');
  if (!p?.ov) return <div className="a2-card"><p className="a2-muted">Φόρτωση φωτογραφιών…</p></div>;
  const rows = V21_PHOTOS.map(([g, slot, title, where]) => ({ g, slot, title, where, tv: sectionUrl(p.ov, `${slot}_tv`), phone: sectionUrl(p.ov, slot) }));
  const groups = [...new Set(rows.map((r) => r.g))];
  const full = rows.filter((r) => r.tv && r.phone).length;
  const shown = rows.filter((r) => (group === 'all' || r.g === group) && (!onlyMissing || !r.tv || !r.phone));
  return (
    <div className="a2-page">
      <div className="a2-intro">
        <p>Κάθε θέμα έχει δύο φωτογραφίες: <b>TV</b> (οριζόντια 16:9) και <b>κινητό & Tablet</b>. Πάτα «Ανέβασμα» πάνω στο θέμα· TV, Tablet και κινητά την παίρνουν μόνα τους σε λίγα δευτερόλεπτα.</p>
        <div className="a2-stats a2-stats--sm">
          <div className="a2-stat"><b className={full === rows.length ? 'a2-ok' : ''}>{full}/{rows.length}</b><span>θέματα πλήρη</span></div>
          <div className="a2-stat"><b>{rows.filter((r) => r.tv).length}</b><span>TV</span></div>
          <div className="a2-stat"><b>{rows.filter((r) => r.phone).length}</b><span>κινητό</span></div>
        </div>
      </div>
      <div className="a2-chips" role="tablist">
        <button type="button" role="tab" aria-selected={group === 'all'} className="a2-chip" onClick={() => setGroup('all')}>Όλα <small>{rows.length}</small></button>
        {groups.map((g) => {
          const list = rows.filter((r) => r.g === g);
          return <button key={g} type="button" role="tab" aria-selected={group === g} className="a2-chip" onClick={() => setGroup(g)}>{g} <small>{list.filter((r) => r.tv && r.phone).length}/{list.length}</small></button>;
        })}
        <label className="a2-check"><input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} /> Μόνο όσα λείπουν</label>
      </div>
      {shown.length === 0 && <div className="a2-card"><p className="a2-ok">✓ Δεν λείπει καμία φωτογραφία εδώ.</p></div>}
      <div className="a2-photo-grid">
        {shown.map((r) => (
          <article key={r.slot} className="a2-photo-card">
            <header className="a2-photo-card__h">
              <span className={r.tv && r.phone ? 'a2-ok' : 'a2-miss'}>{r.tv && r.phone ? '✓' : '✗'}</span>
              <div><div className="a2-photo-card__t">{r.title}</div><div className="a2-photo-card__w">{r.where}</div></div>
            </header>
            <div className="a2-pair">
              <PhotoSlot id={`${r.slot}_tv`} wide />
              <PhotoSlot id={r.slot} />
            </div>
            <div className="a2-photo-card__f">{r.slot}_16x9.jpg · {r.slot}.jpg</div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function PhotoBoard() {
  return <PhotoProvider><Board /><PhotoMessage /></PhotoProvider>;
}
