import React, { useEffect, useState } from 'react';
import { PALETTES, applyPalette, currentPalette, paletteSwatches } from '@/data/palettes';
import { fetchOverrides, patchOverrides } from '@/lib/media';

// 7.1.0 · 🎨 Παλέτα: μία επιλογή, ίδια σε TV, TV 2, Tablet, κινητά, Admin & Site (οι άλλες οθόνες την παίρνουν σε ≤15″).
export default function AdminPalette() {
  const [sel, setSel] = useState(currentPalette());
  const [msg, setMsg] = useState('');
  useEffect(() => { fetchOverrides().then((r) => setSel(r?.value?.palette || 'p0')).catch(() => {}); }, []);
  const pick = async (id) => {
    const prev = sel;
    setSel(id); applyPalette(id); setMsg('Αποθήκευση…');
    try {
      await patchOverrides((ov) => ({ ...ov, palette: id }));
      setMsg('✅ Αποθηκεύτηκε. TV, Tablet & κινητά αλλάζουν μόνα τους σε λίγα δευτερόλεπτα.');
    } catch {
      setSel(prev); applyPalette(prev); setMsg('⚠️ Δεν αποθηκεύτηκε — ξαναπάτα.');
    }
  };
  return (
    <div className="a2-page">
      <section className="a2-hero">
        <div className="a2-hero__k">🎨 Παλέτα</div>
        <p className="a2-hero__d">Διάλεξε τα χρώματα όλου του παιχνιδιού. Η 0 είναι το app όπως είναι σήμερα. Οι φωτογραφίες δεν αλλάζουν.</p>
        {msg && <p className="a2-muted" role="status">{msg}</p>}
      </section>
      <div className="a2-pal-grid">
        {PALETTES.map((p) => (
          <button key={p.id} type="button" className={`a2-pal${sel === p.id ? ' is-on' : ''}`} onClick={() => pick(p.id)} aria-pressed={sel === p.id}>
            <span className="a2-pal__sw">{paletteSwatches(p.id).map((c) => <i key={c} style={{ background: c }} />)}</span>
            <b>{p.no}. {p.name}</b>
            <small>{p.desc}</small>
            {sel === p.id && <em>✓ Ενεργή</em>}
          </button>
        ))}
      </div>
    </div>
  );
}
