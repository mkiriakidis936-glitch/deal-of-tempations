import React from 'react';
import { VIDEOS_OFF } from '@/data/lightMedia'; // χωρίς βίντεο
import { useVideoManual } from '@/lib/videoPolicy';

// slot = id του σημείου στο brandArt/FILM (χρησιμοποιείται από την «Αλλαγή φωτογραφιών» στις σελίδες)
export default function VideoFilm({ src, poster, className = '', slot, onError }) {
  const manual = useVideoManual(); // TV σε «Μόνο με Play»: ακίνητο πρώτο καρέ
  if (VIDEOS_OFF) return poster ? <img src={poster} alt="" className={className} /> : null;
  return (
    <video
      className={className}
      src={src}
      poster={poster}
      data-media={slot}
      autoPlay={!manual}
      muted
      loop
      playsInline
      preload="metadata"
      disablePictureInPicture
      onError={onError}
    />
  );
}
