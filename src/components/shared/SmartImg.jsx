import React, { useState } from 'react';
import { focalOf, mustShowWhole } from '@/lib/photoFit';

// 15.15.0 · Φωτογραφία με σωστό κάδρο για το θέμα της.
// - Πόδια / χέρια / σαγιονάρες / χειροπέδες / δεμένα πόδια / γαργάλημα: δείχνεται ΟΛΟΚΛΗΡΗ (τίποτα δεν κόβεται),
//   πάνω σε θολό φόντο από την ίδια φωτογραφία, ώστε να γεμίζει το κάδρο κομψά.
//   Αν ο Admin όρισε σημείο εστίασης/zoom, γίνεται «κοντινό» ακριβώς εκεί.
// - Όλα τα άλλα: γεμίζουν το κάδρο (cover) με σωστό σημείο εστίασης.
// className/style ορίζουν το μέγεθος του κάδρου (όπως ένα <img>).
export default function SmartImg({ src, hint = '', alt = '', className = '', style, imgStyle, whole }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return null;
  const f = focalOf(src, hint);
  // 17.2.0 · αν ο Admin όρισε κάδρο (σημείο/zoom) για τη φωτογραφία, αυτό κερδίζει παντού (και στην TV)
  const keepWhole = f.custom ? false : (whole ?? mustShowWhole(f.subject));
  if (!keepWhole) {
    return (
      <div className={`relative overflow-hidden ${className}`} style={style}>
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} data-focal="own"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: f.pos, ...(f.zoom > 1 ? { transform: `scale(${f.zoom})`, transformOrigin: f.pos } : null), ...imgStyle }} />
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-black ${className}`} style={style}>
      <img src={src} alt="" aria-hidden="true" decoding="async" data-focal="own"
        className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'blur(18px) brightness(.45) saturate(1.1)', transform: 'scale(1.15)' }} />
      <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} data-focal="own"
        className="absolute inset-0 h-full w-full object-contain" style={{ objectPosition: f.pos, ...imgStyle }} />
    </div>
  );
}
