import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { fetchOverrides, listMedia } from '@/lib/media';
import { buildMediaManifest, needsAttention } from '@/lib/mediaManifest';

// «Έτοιμο για βραδιά;» — πρώτη σελίδα του Admin: ✅/❌ για φωτογραφίες, ήχους, φώτα και τελευταία Πρόβα, με «Φτιάξ' το» που πηγαίνει στο σωστό σημείο.
export function readyRows({ entries = null, lights = null, sessions = [] } = {}) {
  const rows = [];
  const add = (id, ok, label, detail, tab) => rows.push({ id, ok, label, detail, tab });
  if (!entries) add('photos', null, '📸 Φωτογραφίες', 'Έλεγχος…', 'media');
  else {
    const photos = entries.filter((e) => e.kind !== 'video' && e.kind !== 'audio' && needsAttention(e));
    const broken = photos.filter((e) => e.status === 'broken').length;
    add('photos', photos.length === 0, '📸 Φωτογραφίες', photos.length ? `Λείπουν ${photos.length - broken}${broken ? ` · σβησμένες ${broken}` : ''}` : 'Όλες στη θέση τους', 'media');
    const sounds = entries.filter((e) => e.kind === 'audio');
    // 7.1.0 · όλοι οι ήχοι έχουν ενσωματωμένο: «λάθος» μόνο αν ένα δικό σου αρχείο σβήστηκε από τον server
    const sBroken = sounds.filter((e) => e.status === 'broken').length;
    add('sounds', sBroken === 0, '🔊 Ήχοι', sBroken ? `Σβησμένο αρχείο σε ${sBroken} ήχους` : `Όλοι έτοιμοι (${sounds.length})`, 'media');
  }
  if (lights === null) add('lights', null, '💡 Φώτα SmartThings', 'Έλεγχος…', 'djlights');
  else {
    const on = !!lights && lights.enabled !== false && lights.auth && lights.auth.type !== 'none' && !lights.auth.expired;
    add('lights', on, '💡 Φώτα SmartThings', on ? 'Συνδεδεμένα' : !lights || !lights.auth || lights.auth.type === 'none' ? 'Δεν έχουν συνδεθεί' : lights.auth.expired ? 'Το token έληξε' : 'Κλειστά', 'djlights');
  }
  const reh = (sessions || []).filter((s) => s?.state?.rehearsal || (s?.state?.players || []).some((p) => p?.bot))
    .sort((a, b) => String(b.updated_date || '').localeCompare(String(a.updated_date || '')))[0];
  const rehDone = !!reh?.state?.mg?.movieWinner;
  add('rehearsal', rehDone, '🧪 Τελευταία Πρόβα', !reh ? 'Δεν έχει γίνει Πρόβα' : rehDone ? `Ολοκληρώθηκε (${reh.sessionCode || ''})` : `Δεν ολοκληρώθηκε (${reh.sessionCode || ''})`, 'rehearsal');
  return rows;
}

export default function AdminReady({ sessions = [], onNavigate }) {
  const [entries, setEntries] = useState(null);
  const [lights, setLights] = useState(null);
  useEffect(() => {
    let alive = true;
    Promise.all([fetchOverrides(), listMedia().catch(() => null)])
      .then(([ov, assets]) => { if (alive) setEntries(buildMediaManifest(ov?.[0]?.value || ov?.value || {}, assets)); })
      .catch(() => alive && setEntries([]));
    request('GET', '/api/lights/status').then((d) => alive && setLights(d || false)).catch(() => alive && setLights(false));
    return () => { alive = false; };
  }, []);
  const rows = readyRows({ entries, lights, sessions });
  const bad = rows.filter((r) => r.ok === false).length;
  return (
    <section className="a2-hero a2-wide">
      <div className="a2-hero__k">{bad ? `❌ Έτοιμο για βραδιά; — ${bad} θέλουν προσοχή` : '✅ Έτοιμο για βραδιά'}</div>
      <div className="a2-ready-grid">
        {rows.map((r) => (
          <div key={r.id} className={`a2-ready-row ${r.ok ? 'is-ok' : r.ok === false ? 'is-bad' : ''}`}>
            <span className="a2-ready-row__txt"><b>{r.ok ? '✅' : r.ok === false ? '❌' : '⏳'} {r.label}</b><small className="a2-muted">{r.detail}</small></span>
            {r.ok === false && <button type="button" className="a2-btn a2-ready-row__fix" onClick={() => onNavigate?.(r.tab)}>Φτιάξ' το</button>}
          </div>
        ))}
      </div>
    </section>
  );
}
