import React, { useEffect, useRef } from 'react';
import Scene3D, { use3D } from '@/components/three/Scene3D';
import { buildVault } from '@/components/three/scenes/vault';

// 13.2.0 · Site: το θησαυροφυλάκιο ανοίγει όσο κατεβαίνεις (κύλιση) και γέρνει λίγο με το ποντίκι.
// Μόνο εμφάνιση. Χωρίς 3D: τίποτα (μένει η φωτογραφία του hero).
export default function SiteVault3D({ className = '' }) {
  const on = use3D();
  const data = useRef({ open: 0.08, noWall: true, mx: 0, my: 0 }).current; // σταθερό αντικείμενο: αλλάζει χωρίς re-render
  useEffect(() => {
    if (!on) return undefined;
    let target = 0.08;
    let raf = 0;
    const onScroll = () => { target = 0.08 + Math.min(1, window.scrollY / Math.max(300, window.innerHeight * 0.75)) * 0.92; };
    const onMove = (e) => { data.mx = (e.clientX / window.innerWidth - 0.5); data.my = -(e.clientY / window.innerHeight - 0.5); };
    const tick = () => { data.open += (target - data.open) * 0.08; raf = requestAnimationFrame(tick); };
    onScroll(); tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('pointermove', onMove); };
  }, [on]);
  if (!on) return null;
  return <Scene3D build={buildVault} idle sized data={data} className={className} label="Το θησαυροφυλάκιο ανοίγει" />;
}
