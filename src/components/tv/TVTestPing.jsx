import { useEffect, useRef, useState } from 'react';
import { request } from '@/api/apiClient';
import { isAudioUnlocked } from '@/lib/audioUnlock';
import { djSfx } from '@/lib/modeKit';
import { testFresh } from '@/lib/nightTest';
import { greekVoice } from '@/components/tv/TVAnnouncer';

// 28.0.0 · ✅ Τεστ πριν τη βραδιά (TV): «ντινγκ», μήνυμα στην οθόνη και απάντηση στο Tablet (ήχος, φωνή, μέγεθος).
export default function TVTestPing({ ping, sessionCode, disabled }) {
  const seen = useRef(ping?.at || 0);
  const [show, setShow] = useState(0);
  useEffect(() => {
    if (disabled || !ping?.at || ping.at === seen.current) return undefined;
    seen.current = ping.at;
    if (!testFresh(ping)) return undefined;
    try { djSfx.correct(); } catch { /* χωρίς ήχο */ }
    request('POST', '/api/entities/test-ack', { sessionCode, at: ping.at, who: 'tv', sound: isAudioUnlocked(), voice: !!greekVoice(), w: window.innerWidth, h: window.innerHeight }).catch(() => {});
    setShow(ping.at);
    const t = setTimeout(() => setShow(0), 5000);
    return () => clearTimeout(t);
  }, [ping?.at, disabled, sessionCode]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[95] flex items-center justify-center bg-black/60">
      <div className="rounded-[40px] border-4 border-[#30D158] bg-[#0B1A10] px-16 py-10 text-center text-white shadow-2xl">
        <div style={{ fontSize: 'min(12vw, 18vh)', lineHeight: 1 }}>✅</div>
        <div className="font-black text-[#7CF29C]" style={{ fontSize: 'min(5vw, 8vh)' }}>ΤΕΣΤ</div>
        <div style={{ fontSize: 'min(2.4vw, 4vh)' }}>Η TV σας βλέπει και σας ακούει!</div>
      </div>
    </div>
  );
}
