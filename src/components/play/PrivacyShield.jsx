// 33.2.0 · Πέπλο απορρήτου. Admin: κρύβει/εμφανίζει όλες τις οθόνες. Άλλοι: μόνο τη δική τους.
import { useCallback, useEffect, useState } from 'react';
import { getToken } from '@/api/apiClient';

export default function PrivacyShield() {
  const [shared, setShared] = useState(false);
  const [local, setLocal] = useState(false);
  const hidden = shared || local;

  const poll = useCallback(() => fetch('/api/privacy', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d) setShared(d.on); }) // αποτυχία δικτύου: μένει ό,τι ίσχυε
    .catch(() => {}), []);
  useEffect(() => { poll(); const t = setInterval(poll, 1500); return () => clearInterval(t); }, [poll]);

  // Σίγαση ήχου/βίντεο/φωνής όσο κρατάει το πέπλο (και για όσα ξεκινούν μετά).
  useEffect(() => {
    if (!hidden) return undefined;
    const muted = new Set();
    const hush = () => {
      document.querySelectorAll('audio,video').forEach((el) => { if (!el.muted) { el.muted = true; muted.add(el); } });
      window.speechSynthesis?.cancel();
    };
    hush();
    const t = setInterval(hush, 200);
    return () => { clearInterval(t); muted.forEach((el) => { el.muted = false; }); };
  }, [hidden]);

  const setAll = async (on) => {
    const token = getToken();
    if (token) {
      try {
        const r = await fetch('/api/privacy', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ on }) });
        if (r.ok) { setShared(on); setLocal(false); return; }
      } catch { /* χωρίς δίκτυο: κρύψε τουλάχιστον εδώ */ }
    }
    setLocal(on);
  };

  if (hidden) {
    return (
      <div role="dialog" aria-label="Απόρρητο" className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-black text-white" style={{ zIndex: 2147483647 }}>
        <p className="text-5xl" aria-hidden="true">🌙</p>
        <p className="text-xl">Επιστρέφουμε σε λίγο</p>
        {(local || getToken()) && <button type="button" className="rounded-full border border-white/30 px-6 py-3" onClick={() => setAll(false)}>Εμφάνιση</button>}
      </div>
    );
  }
  return (
    <button type="button" aria-label="Απόκρυψη οθονών" title="Απόκρυψη" onClick={() => setAll(true)}
      className="fixed bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-lg" style={{ zIndex: 2147483646, marginBottom: 'env(safe-area-inset-bottom)' }}>🙈</button>
  );
}
