import React, { useState } from 'react';
import SmartImg from '@/components/shared/SmartImg';
import { MEDIA_FOCAL_POINTS } from '@/data/brandArt';

// 17.2.0 · «Κάδρο» φωτογραφίας: σημείο (οριζόντια/κάθετα) + zoom, με ζωντανή προβολή όπως στο κινητό ΚΑΙ στην TV.
// Αποθηκεύεται στο ίδιο σημείο που χρησιμοποιεί ήδη όλη η εφαρμογή (libraryFocalPoints[url] = "x% y% zoom").
const parse = (raw) => {
  const p = String(raw || '').trim().split(/\s+/);
  return { x: parseFloat(p[0]) || 50, y: parseFloat(p[1]) || 50, z: Math.max(1, Math.min(3, Number(p[2]) || 1)) };
};

export default function FocalEditor({ url, ov = {}, onSave, busy = false, label = 'Κάδρο / zoom' }) {
  const saved = ov.libraryFocalPoints?.[url];
  const [v, setV] = useState(() => parse(saved));
  const [open, setOpen] = useState(false);
  if (!url) return null;
  const val = `${Math.round(v.x)}% ${Math.round(v.y)}% ${v.z.toFixed(2)}`;
  // προεπισκόπηση: γράφουμε προσωρινά την τιμή ώστε το SmartImg να δείξει ακριβώς το αποτέλεσμα
  if (open) MEDIA_FOCAL_POINTS[url] = val;
  const save = async () => { await onSave({ ...ov, libraryFocalPoints: { ...(ov.libraryFocalPoints || {}), [url]: val } }); setOpen(false); };
  const reset = async () => {
    const next = { ...(ov.libraryFocalPoints || {}) }; delete next[url];
    delete MEDIA_FOCAL_POINTS[url];
    await onSave({ ...ov, libraryFocalPoints: next }); setV(parse('')); setOpen(false);
  };
  const close = () => { if (saved) MEDIA_FOCAL_POINTS[url] = saved; else delete MEDIA_FOCAL_POINTS[url]; setV(parse(saved)); setOpen(false); };
  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="mt-1 h-8 w-full rounded-full bg-white/10 text-xs font-semibold">🎯 {label}{saved ? ' · ορισμένο' : ''}</button>;
  }
  const slider = (k, label, min, max, step) => (
    <label className="flex items-center gap-2 text-xs">
      <span className="w-16 shrink-0 text-white/70">{label}</span>
      <input type="range" min={min} max={max} step={step} value={v[k]} onChange={(e) => setV((o) => ({ ...o, [k]: Number(e.target.value) }))} className="flex-1 accent-[color:var(--pg-e8c26b,#E8C26B)]" />
    </label>
  );
  return (
    <div className="mt-2 space-y-2 rounded-xl bg-black/50 p-2">
      <div className="grid grid-cols-[1fr_1.4fr] gap-2">
        <div><div className="mb-1 text-[10px] text-white/50">Κινητό</div><SmartImg key={`m${val}`} src={url} className="w-full rounded-lg" style={{ aspectRatio: '4/3' }} /></div>
        <div><div className="mb-1 text-[10px] text-white/50">TV</div><SmartImg key={`t${val}`} src={url} className="w-full rounded-lg" style={{ aspectRatio: '16/9' }} /></div>
      </div>
      {slider('x', '↔ Οριζόντια', 0, 100, 1)}
      {slider('y', '↕ Κάθετα', 0, 100, 1)}
      {slider('z', '🔍 Zoom', 1, 3, 0.05)}
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={save} className="h-9 flex-1 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-xs font-bold text-black disabled:opacity-50">Αποθήκευση κάδρου</button>
        {saved && <button type="button" disabled={busy} onClick={reset} className="h-9 rounded-full bg-white/10 px-3 text-xs">Ολόκληρη</button>}
        <button type="button" onClick={close} className="h-9 rounded-full bg-white/10 px-3 text-xs">✕</button>
      </div>
    </div>
  );
}
