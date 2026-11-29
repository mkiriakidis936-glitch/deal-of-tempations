import React, { useEffect, useRef, useState } from 'react';
import { createShakeDetector } from '@/lib/shakeDetect';

// 13.2.0 · 📳 Το κινητό σαν χειριστήριο: κούνημα = «Ρίξε το ζάρι».
// Ίδια ενέργεια με το κουμπί (που μένει πάντα). Ανοίγει μόνο αν το θέλει η παίκτρια (το iPhone ζητά άδεια με πάτημα).
// Δεν κάνει τίποτα σε ΣΤΟΠ ή όταν δεν είναι η σειρά της.

const KEY = 'dt.shake';

const supported = () => typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
const needsPermission = () => supported() && typeof window.DeviceMotionEvent.requestPermission === 'function';
const readOn = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };

export function useShakeSetting() {
  const [on, setOn] = useState(readOn);
  const enable = async () => {
    try {
      if (needsPermission()) {
        const r = await window.DeviceMotionEvent.requestPermission();
        if (r !== 'granted') return false;
      }
      localStorage.setItem(KEY, 'on');
      setOn(true);
      return true;
    } catch { return false; }
  };
  const disable = () => { try { localStorage.removeItem(KEY); } catch { /* τίποτα */ } setOn(false); };
  return { on, enable, disable, supported: supported() };
}

// enabled: είναι η σειρά μου και επιτρέπεται ζαριά · onShake: ίδια ενέργεια με το κουμπί.
export function useShake(enabled, onShake) {
  const cb = useRef(onShake);
  cb.current = onShake;
  useEffect(() => {
    if (!enabled || !readOn() || !supported()) return undefined;
    const detect = createShakeDetector();
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a) return;
      if (detect(a.x, a.y, a.z, Date.now())) {
        try { navigator.vibrate?.([30, 40, 30]); } catch { /* τίποτα */ }
        cb.current?.();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [enabled]);
}

// Μικρός διακόπτης κάτω από το κουμπί «Ρίξε».
export function ShakeToggle({ className = '' }) {
  const { on, enable, disable, supported: ok } = useShakeSetting();
  if (!ok) return null;
  return (
    <button type="button" onClick={() => (on ? disable() : enable())}
      className={`mx-auto flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold ${on ? 'border-[#30D158]/60 bg-[#30D158]/15 text-[#7BE495]' : 'border-white/20 bg-white/5 text-white/70'} ${className}`}>
      <span aria-hidden="true">📳</span>{on ? 'Κούνημα για ζαριά: ανοιχτό' : 'Κούνα το κινητό για να ρίξεις'}
    </button>
  );
}

export default ShakeToggle;
