import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { fetchOverrides, listMedia } from '@/lib/media';
import { buildMediaManifest, needsAttention } from '@/lib/mediaManifest';
import { DJ_MIDI_KEY } from '@/lib/release4';

// 33.3.0 · «Έτοιμο για βραδιά;» — πρώτη σελίδα του Admin: ✅/❌ για φωτογραφίες, βίντεο 4.0, ήχους, φώτα,
// Traktor και τελευταία Πρόβα, με «Φτιάξ' το» που πηγαίνει στο σωστό σημείο.
export function readyRows({ entries = null, lights = null, midi = null, sessions = [] } = {}) {
  const rows = [];
  const add = (id, ok, label, detail, tab) => rows.push({ id, ok, label, detail, tab });
  if (!entries) add('photos', null, '📸 Φωτογραφίες', 'Έλεγχος…', 'media');
  else {
    const photos = entries.filter((e) => e.kind !== 'video' && e.kind !== 'audio' && needsAttention(e));
    const broken = photos.filter((e) => e.status === 'broken').length;
    add('photos', photos.length === 0, '📸 Φωτογραφίες', photos.length ? `Λείπουν ${photos.length - broken}${broken ? ` · σβησμένες ${broken}` : ''}` : 'Όλες στη θέση τους', 'media');
    const vids = entries.filter((e) => e.kind === 'video' && /^tv4_/.test(e.filename || ''));
    const vMiss = vids.filter((e) => e.status === 'missing' || e.status === 'broken').length;
    add('videos', vMiss === 0, '🎬 Βίντεο 4.0', vMiss ? `Λείπουν ${vMiss}/${vids.length}` : `Όλα (${vids.length})`, 'media');
    const sounds = entries.filter((e) => e.kind === 'audio');
    const sMiss = sounds.filter((e) => e.status === 'missing' || e.status === 'broken').length;
    add('sounds', sMiss === 0, '🔊 Ήχοι', sMiss ? `Χωρίς δικό τους αρχείο ${sMiss}/${sounds.length} (παίζουν οι ενσωματωμένοι)` : `Όλοι (${sounds.length})`, 'media');
  }
  if (lights === null) add('lights', null, '💡 Φώτα SmartThings', 'Έλεγχος…', 'djlights');
  else {
    const on = !!lights && lights.enabled !== false && lights.auth && lights.auth.type !== 'none' && !lights.auth.expired;
    add('lights', on, '💡 Φώτα SmartThings', on ? 'Συνδεδεμένα' : !lights || !lights.auth || lights.auth.type === 'none' ? 'Δεν έχουν συνδεθεί' : lights.auth.expired ? 'Το token έληξε' : 'Κλειστά', 'djlights');
  }
  add('traktor', !!(midi?.enabled && midi?.outputId), '🎧 Traktor (MIDI)', midi?.enabled && midi?.outputId ? 'Ενεργό σε αυτή τη συσκευή' : 'Δεν έχει ρυθμιστεί σε αυτή τη συσκευή', 'djlights');
  const reh = (sessions || []).filter((s) => s?.state?.rehearsal || (s?.state?.players || []).some((p) => p?.bot))
    .sort((a, b) => String(b.updated_date || '').localeCompare(String(a.updated_date || '')))[0];
  const rehDone = !!reh?.state?.mg?.movieWinner;
  add('rehearsal', rehDone, '🧪 Τελευταία Πρόβα', !reh ? 'Δεν έχει γίνει Πρόβα' : rehDone ? `Ολοκληρώθηκε (${reh.sessionCode || ''})` : `Δεν ολοκληρώθηκε (${reh.sessionCode || ''})`, 'rehearsal');
  return rows;
}

export default function AdminReady({ sessions = [], onNavigate }) {
  const [entries, setEntries] = useState(null);
  const [lights, setLights] = useState(null);
  const midi = (() => { try { return JSON.parse(localStorage.getItem(DJ_MIDI_KEY) || '{}') || {}; } catch { return {}; } })();
  useEffect(() => {
    let alive = true;
    Promise.all([fetchOverrides(), listMedia().catch(() => null)])
      .then(([ov, assets]) => { if (alive) setEntries(buildMediaManifest(ov?.[0]?.value || ov?.value || {}, assets)); })
      .catch(() => alive && setEntries([]));
    request('GET', '/api/lights/status').then((d) => alive && setLights(d || false)).catch(() => alive && setLights(false));
    return () => { alive = false; };
  }, []);
  const rows = readyRows({ entries, lights, midi, sessions });
  const bad = rows.filter((r) => r.ok === false).length;
  return (
    <section className="a2-hero">
      <div className="a2-hero__k">{bad ? `❌ Έτοιμο για βραδιά; — ${bad} θέλουν προσοχή` : '✅ Έτοιμο για βραδιά'}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2" style={{ background: r.ok ? 'rgba(48,209,88,.12)' : r.ok === false ? 'rgba(255,69,58,.12)' : 'rgba(255,255,255,.05)' }}>
            <span><b>{r.ok ? '✅' : r.ok === false ? '❌' : '⏳'} {r.label}</b><br /><small className="a2-muted">{r.detail}</small></span>
            {r.ok === false && <button type="button" className="a2-btn" onClick={() => onNavigate?.(r.tab)}>Φτιάξ' το</button>}
          </div>
        ))}
      </div>
    </section>
  );
}
