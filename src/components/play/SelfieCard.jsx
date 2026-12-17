import React, { useRef, useState } from 'react';
import { request } from '@/api/apiClient';
import { selfieById, squareJpeg } from '@/lib/selfies';

// 17.0.0 · «Βάλε το πρόσωπό σου στο show»: selfie από το κινητό → φαίνεται στην TV (βάθρο, ταμπλό, τροχός, κουτιά, φινάλε).
// Προαιρετικό: «Όχι τώρα» το κρύβει. Μετά μένει μόνο ένα μικρό κουμπί αλλαγής στην κεφαλίδα.
const pinOf = (code) => { try { return localStorage.getItem(`dot_pin_${String(code).toUpperCase()}`) || undefined; } catch { return undefined; } };
const skipKey = (code, id) => `dot_selfie_skip_${code}_${id}`;

export function useSelfieUpload(sessionCode, playerId, kind = '') {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = () => input.current?.click();
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const image = await squareJpeg(file);
      await request('POST', '/api/entities/selfie', { sessionCode, playerId, pin: pinOf(sessionCode), image, ...(kind ? { kind } : {}) }); // 20.0.0 · kind 'look' = φωτογραφία με το δώρο
    } catch (x) { setErr(x?.message || 'Δεν ανέβηκε — δοκίμασε ξανά.'); }
    finally { setBusy(false); }
  };
  const field = <input ref={input} type="file" accept="image/*" capture={kind === 'look' || kind === 'snap' ? 'environment' : 'user'} className="hidden" onChange={onFile} />;
  return { pick, busy, err, field };
}

export default function SelfieCard({ sessionCode, me }) {
  const { pick, busy, err, field } = useSelfieUpload(sessionCode, me?.id);
  const [skipped, setSkipped] = useState(() => { try { return !!localStorage.getItem(skipKey(sessionCode, me?.id)); } catch { return false; } });
  if (!me?.id || selfieById(me.id) || skipped) return null;
  const later = () => { setSkipped(true); try { localStorage.setItem(skipKey(sessionCode, me.id), '1'); } catch { /* */ } };
  return (
    <section className="relative overflow-hidden rounded-3xl p-4 text-white" style={{ background: 'linear-gradient(135deg,#2A2112,#120F16 60%)', boxShadow: 'inset 0 0 0 1px rgba(232,194,107,.45)' }}>
      {field}
      <div className="flex items-center gap-3">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-2xl" style={{ background: 'radial-gradient(circle,#3a2f1a,#14110c)', boxShadow: '0 0 0 2px #E8C26B' }}>📸</span>
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">Μπες στο show</div>
          <div className="text-[15px] font-bold leading-tight">Βγάλε μια selfie — θα είσαι εσύ στην TV</div>
          <div className="text-[12px] text-white/60">Στο βάθρο, στο ταμπλό, στον τροχό και στο φινάλε.</div>
        </div>
      </div>
      {err && <div role="alert" className="mt-2 text-[13px] text-[#FF6961]">{err}</div>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={pick} disabled={busy} className="h-12 flex-1 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-[15px] font-black text-black disabled:opacity-60">{busy ? 'Ανεβαίνει…' : '📸 Selfie'}</button>
        <button type="button" onClick={later} className="ui-btn ui-btn--sm">Όχι τώρα</button>
      </div>
    </section>
  );
}
