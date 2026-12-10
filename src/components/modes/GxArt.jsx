import React from 'react';
import { phoneArt, tvArtOf } from '@/lib/movieArt';

// 32.6.0 · Φωτογραφίες των νέων του Release 2.0 & 3.0 (θέσεις gx_* στο Admin → Χάρτης media).
// TV: φόντο κάρτας (μόνο αν έχει ανέβει φωτογραφία) · Κινητό: φωτογραφία στην κορυφή της κάρτας.
export function TvBg({ slot }) {
  const src = slot ? tvArtOf(slot) : '';
  return src ? <img className="vg-team__bg" src={src} alt="" /> : null;
}
export function PhoneImg({ slot }) {
  const src = slot ? phoneArt(slot) : '';
  return src ? <img className="vg-gx-img" src={src} alt="" /> : null;
}
export function TvThumb({ slot }) {
  const src = slot ? tvArtOf(slot) : '';
  return src ? <img className="vg-gx-thumb" src={src} alt="" /> : null;
}
