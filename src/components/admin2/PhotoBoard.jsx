import React, { useMemo, useRef, useState } from 'react';
import { V21_PHOTOS } from '@/data/modes/v21Media';
import { buildMediaManifest, SURFACE_LABELS } from '@/lib/mediaManifest';
import { setEntryValue } from '@/components/admin/AdminMediaMap';
import { IMAGE_ACCEPT } from '@/lib/mediaKind';
import { PhotoProvider, PhotoSlot, PhotoMessage, usePhotos, sectionUrl } from '@/components/admin2/photoSlots';

// 22.0.1 · Νέο Admin → ΦΩΤΟΓΡΑΦΙΕΣ → Ανά θέμα: ΟΛΕΣ οι φωτογραφίες που δείχνει το παιχνίδι, όχι μόνο της v21.
// Πρώτα τα θέματα της v21 (TV & κινητό δίπλα-δίπλα), μετά κάθε άλλη θέση που εμφανίζεται κάπου
// (πράξεις, ποινές, τροχός, κάρτες, ήπειροι, Site, φόρμες…), με ανέβασμα / αλλαγή / αφαίρεση πάνω στη θέση.
// Ό,τι ο κατάλογος βγάζει «δεν εμφανίζεται πουθενά» δεν μπαίνει εδώ.

const isPhoto = (e) => (e.kind === 'image' || e.kind === 'image/video') && !/\.(mp4|mov|m4v|webm|mp3|wav|m4a)$/i.test(e.filename || '');
const V21_IDS = new Set(V21_PHOTOS.flatMap(([, slot]) => [`deal_movie:section:${slot}`, `deal_movie:section:${slot}_tv`]));
const subGroupOf = (e) => {
  if (e.modeId === 'deal_movie' && e.field?.startsWith('section:')) {
    const at = String(e.label).indexOf(' · ');
    return at > 0 ? `🎬 Παιχνίδι · ${e.label.slice(0, at).replace(/^\S+\s/, '')}` : '🎬 Παιχνίδι · Φάσεις';
  }
  return e.groupLabel;
};
const shortLabel = (e) => {
  const at = String(e.label).indexOf(' · ');
  return e.modeId === 'deal_movie' && at > 0 ? e.label.slice(at + 3) : e.label;
};

function EntrySlot({ e }) {
  const p = usePhotos();
  const input = useRef(null);
  const working = p.busy === e.id;
  const wide = e.surfaces?.length === 1 && e.surfaces[0] === 'tv';
  const ok = e.status === 'ok' || e.status === 'default';
  return (
    <article className="a2-photo-card">
      <header className="a2-photo-card__h">
        <span className={ok ? 'a2-ok' : 'a2-miss'}>{ok ? '✓' : '✗'}</span>
        <div>
          <div className="a2-photo-card__t">{shortLabel(e)}</div>
          <div className="a2-photo-card__w">{(e.surfaces || []).map((s) => SURFACE_LABELS[s] || s).join(' · ')}</div>
        </div>
      </header>
      <div className="a2-slot">
        <div className={`a2-slot__frame ${wide ? 'a2-slot__frame--tv' : 'a2-slot__frame--phone'} ${e.url ? '' : 'is-empty'}`}>
          {e.url ? <img src={e.url} alt="" loading="lazy" /> : <span>Χωρίς φωτογραφία</span>}
          {working && <div className="a2-slot__busy">Ανέβασμα…</div>}
        </div>
        <div className="a2-slot__bar">
          <span className={ok ? 'a2-ok' : 'a2-miss'}>{e.status === 'default' ? '◐ Ενσωματωμένη' : ok ? '✓ Ανέβηκε' : '✗ Λείπει'}</span>
          <span className="a2-slot__btns">
            <button type="button" className="a2-mini a2-mini--gold" disabled={!!p.busy} onClick={() => input.current?.click()}>{e.status === 'ok' ? 'Αλλαγή' : 'Ανέβασμα'}</button>
            {e.status === 'ok' && <button type="button" className="a2-mini" disabled={!!p.busy} onClick={() => { if (window.confirm('Αφαίρεση της φωτογραφίας από αυτή τη θέση;')) p.save(e.id, null, (cur, url) => setEntryValue(cur, e, url)); }}>Αφαίρεση</button>}
          </span>
        </div>
        <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) p.save(e.id, f, (cur, url) => setEntryValue(cur, e, url)); }} />
      </div>
      <div className="a2-photo-card__w">{e.where}</div>
      <div className="a2-photo-card__f">{e.filename}</div>
    </article>
  );
}

function V21Card({ r }) {
  return (
    <article className="a2-photo-card">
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
  );
}

function Board() {
  const p = usePhotos();
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [group, setGroup] = useState('all');
  const [q, setQ] = useState('');
  const others = useMemo(() => (p?.ov ? buildMediaManifest(p.ov).filter((e) => isPhoto(e) && e.need !== 'inactive' && !V21_IDS.has(e.id)) : []), [p?.ov]);
  if (!p?.ov) return <div className="a2-card"><p className="a2-muted">Φόρτωση φωτογραφιών…</p></div>;

  const v21 = V21_PHOTOS.map(([g, slot, title, where]) => ({ g: `🆕 ${g}`, slot, title, where, tv: sectionUrl(p.ov, `${slot}_tv`), phone: sectionUrl(p.ov, slot) }));
  const v21Groups = [...new Set(v21.map((r) => r.g))];
  const otherGroups = [...new Set(others.map(subGroupOf))];
  const okOther = (e) => e.status === 'ok' || e.status === 'default';
  const needle = q.trim().toLocaleLowerCase('el-GR');
  const match = (text) => !needle || text.toLocaleLowerCase('el-GR').includes(needle);

  const totalSlots = v21.length * 2 + others.length;
  const filled = v21.reduce((n, r) => n + (r.tv ? 1 : 0) + (r.phone ? 1 : 0), 0) + others.filter(okOther).length;
  const countOf = (g) => {
    if (v21Groups.includes(g)) { const l = v21.filter((r) => r.g === g); return `${l.filter((r) => r.tv && r.phone).length}/${l.length}`; }
    const l = others.filter((e) => subGroupOf(e) === g); return `${l.filter(okOther).length}/${l.length}`;
  };
  const v21Shown = v21.filter((r) => (group === 'all' || r.g === group) && (!onlyMissing || !r.tv || !r.phone) && match(`${r.title} ${r.slot} ${r.where}`));
  const otherShown = others.filter((e) => (group === 'all' || subGroupOf(e) === group) && (!onlyMissing || !okOther(e)) && match(`${e.label} ${e.filename} ${e.where} ${e.groupLabel}`));
  const sections = [
    ...v21Groups.map((g) => ({ g, items: v21Shown.filter((r) => r.g === g), v21: true })),
    ...otherGroups.map((g) => ({ g, items: otherShown.filter((e) => subGroupOf(e) === g), v21: false })),
  ].filter((s) => s.items.length);

  return (
    <div className="a2-page">
      <div className="a2-intro">
        <p>Εδώ είναι <b>όλες</b> οι θέσεις φωτογραφιών που εμφανίζει το παιχνίδι: τα θέματα της v21 (TV & κινητό) και όλες οι υπόλοιπες (πράξεις, ποινές, τροχός, κάρτες, ήπειροι, Site, φόρμες). Πάτα «Ανέβασμα» πάνω στη θέση· TV, Tablet και κινητά την παίρνουν μόνα τους.</p>
        <div className="a2-stats a2-stats--sm">
          <div className="a2-stat"><b>{totalSlots}</b><span>θέσεις φωτογραφιών</span></div>
          <div className="a2-stat"><b className={filled === totalSlots ? 'a2-ok' : ''}>{filled}</b><span>με φωτογραφία</span></div>
          <div className="a2-stat"><b className={filled === totalSlots ? 'a2-ok' : 'a2-miss'}>{totalSlots - filled}</b><span>λείπουν</span></div>
        </div>
        <input className="a2-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Αναζήτηση (π.χ. hogtie, τροχός, πράξη, όνομα αρχείου)…" />
      </div>
      <div className="a2-chips" role="tablist">
        <button type="button" role="tab" aria-selected={group === 'all'} className="a2-chip" onClick={() => setGroup('all')}>Όλα <small>{v21.length + others.length}</small></button>
        {[...v21Groups, ...otherGroups].map((g) => <button key={g} type="button" role="tab" aria-selected={group === g} className="a2-chip" onClick={() => setGroup(g)}>{g} <small>{countOf(g)}</small></button>)}
        <label className="a2-check"><input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} /> Μόνο όσα λείπουν</label>
      </div>
      {sections.length === 0 && <div className="a2-card"><p className="a2-ok">✓ Δεν βρέθηκε θέση που να λείπει εδώ.</p></div>}
      {sections.map((s) => (
        <section key={s.g} className="a2-group">
          <h3 className="a2-group__t">{s.g} <small>{countOf(s.g)}</small></h3>
          <div className="a2-photo-grid">
            {s.v21 ? s.items.map((r) => <V21Card key={r.slot} r={r} />) : s.items.map((e) => <EntrySlot key={e.id} e={e} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function PhotoBoard() {
  return <PhotoProvider><Board /><PhotoMessage /></PhotoProvider>;
}
