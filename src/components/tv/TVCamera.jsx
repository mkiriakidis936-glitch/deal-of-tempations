import React, { useEffect, useRef, useState } from 'react';
import { watchCamera } from '@/lib/liveCamera';

// TV: δείχνει τη ζωντανή κάμερα του Tablet (γωνία ή πλήρης οθόνη). Κρύβεται αμέσως σε ΣΤΟΠ.
export default function TVCamera({ sessionCode, camera, hidden }) {
  const video = useRef(null);
  const [status, setStatus] = useState('connecting');
  const active = !!(camera?.live && camera.camId && sessionCode && !hidden);

  useEffect(() => {
    if (!active) return undefined;
    return watchCamera({
      sessionCode,
      camId: camera.camId,
      onStatus: setStatus,
      onStream: (stream) => {
        if (!video.current) return;
        video.current.srcObject = stream;
        video.current.play().catch(() => {});
      },
    });
  }, [active, sessionCode, camera?.camId]);

  if (!active) return null;
  const full = camera.layout === 'full';
  // 36.0.0 · γωνία = πάνω αριστερά, πάνω στον χάρτη, με πλαίσιο «MULTI-CAMERA» όπως στη φωτογραφία της TV
  return (
    <div
      className={full ? 'fixed inset-0 z-[70] bg-black' : 'fixed left-[1.6vw] top-[2.8vh] z-[70] overflow-hidden rounded-[1vw] border-[3px] bg-black'}
      style={full ? undefined : { width: '27vw', aspectRatio: '16 / 9', borderColor: '#ff4fa3', boxShadow: '0 0 30px rgba(255,79,163,.45)' }}
    >
      <video ref={video} muted playsInline autoPlay className="h-full w-full object-cover" />
      {full ? (
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="ui-tv-live">● ΚΑΜΕΡΑ ΖΩΝΤΑΝΑ</span>
        </div>
      ) : (
        <>
          <span className="absolute left-0 top-0 rounded-br-[0.8vw] bg-[#d6337f] px-[0.8vw] py-[0.3vw] text-[1vw] font-black tracking-wide text-white">MULTI-CAMERA</span>
          <span className="absolute inset-x-0 bottom-0 bg-black/70 px-[0.8vw] py-[0.35vw] text-[1vw] font-black uppercase text-white">{camera.label ? `ΚΑΜΕΡΑ: ${camera.label}` : 'ΚΑΜΕΡΑ 1'} · <span className="text-[#ff3b5c]">LIVE</span></span>
        </>
      )}
      {status !== 'live' && (
        <div className="absolute inset-0 flex items-center justify-center ui-tv-muted">
          {status === 'retry' ? 'Επανασύνδεση με την κάμερα…' : 'Σύνδεση με την κάμερα…'}
        </div>
      )}
    </div>
  );
}
