import React, { useEffect, useRef, useState } from 'react';
import { fitPreview } from '@/lib/displayLayout';

// 7.1.0 · Μια οθόνη (TV, Tablet, κινητό…) μέσα σε άλλη, στο ΠΡΑΓΜΑΤΙΚΟ της μέγεθος και μικραμένη ώστε να χωρά:
// δείχνει ό,τι ακριβώς θα δεις στη συσκευή, χωρίς κομμένα κομμάτια και χωρίς «στριμωγμένη» διάταξη.
export default function ScaledFrame({ src, title, w, h, max = 1, allow, frameKey }) {
  const box = useRef(null);
  const [avail, setAvail] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => setAvail(el.clientWidth || 0);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  const fit = fitPreview(w, h, avail || w * max, max);
  return (
    <div ref={box} style={{ width: '100%', minWidth: 0 }}>
      <div style={{ width: fit.width, height: fit.height, overflow: 'hidden', margin: '0 auto', background: '#000' }}>
        <iframe key={frameKey} title={title} src={src} allow={allow} style={{ width: w, height: h, border: 0, transform: `scale(${fit.scale})`, transformOrigin: '0 0', display: 'block' }} />
      </div>
    </div>
  );
}
