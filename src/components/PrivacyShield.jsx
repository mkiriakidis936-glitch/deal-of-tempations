// 33.2.0 · Πέπλο απορρήτου. Admin: κρύβει/εμφανίζει όλες τις οθόνες. Άλλοι: μόνο τη δική τους.
import { useCallback, useEffect, useState } from 'react';
import { getToken } from '@/api/apiClient';

const KEY = 'dot_privacy';

export default function PrivacyShield() {
  // 36.1.0 · θυμάται την τελευταία κατάσταση: σε ανανέωση σελίδας ξεκινά ήδη κρυμμένη (δεν «αναβοσβήνει» τίποτα ευαίσθητο)
  const [shared, setShared] = useState(() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } });
  const [local, setLocal] = useState(() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } });
  const hidden = shared || local;
  useEffect(() => { try { localStorage.setItem(KEY, shared ? '1' : '0'); } catch { /* τίποτα */ } }, [shared]);
  useEffect(() => { try { sessionStorage.setItem(KEY, local ? '1' : '0'); } catch { /* τίποτα */ } }, [local]);

  const poll = useCallback(() => fetch('/api/privacy', { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d) setShared(d.on); }) // αποτυχία δικτύου: μένει ό,τι ίσχυε
    .catch(() => {}), []);
  // κάθε 0,8″ και αμέσως όταν η οθόνη ξαναγίνεται ορατή (ξεκλείδωμα κινητού, αλλαγή καρτέλας)
  useEffect(() => {
    poll();
    const t = setInterval(poll, 800);
    const vis = () => { if (document.visibilityState === 'visible') poll(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [poll]);
  // και ο τίτλος της καρτέλας γίνεται ουδέτερος
  useEffect(() => {
    if (!hidden) return undefined;
    const old = document.title;
    document.title = 'DEAL OF TEMPATIONS';
    return () => { document.title = old; };
  }, [hidden]);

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
      className="fixed left-0 top-1/2 flex h-11 w-8 items-center justify-center rounded-r-full bg-black/60 text-base opacity-60" style={{ zIndex: 2147483646 }}>🙈</button>
  );
}
