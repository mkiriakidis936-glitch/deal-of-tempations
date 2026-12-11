import React, { useEffect, useMemo, useState } from 'react';
import { MODE_MEDIA } from '@/data/brandArt';
import { MOVIE_MEGA_SECTIONS } from '@/data/modes/movieMedia';
import { isVideoUrl } from '@/lib/mediaKind';
import { screenOf } from '@/lib/screens';

// 32.9.0 · 🧪 Δοκιμαστική εικόνα οθόνης: άκρες/γωνίες (αν κόβει η TV), κέντρο, κείμενο σε μεγέθη, χρώματα του παιχνιδιού,
// ανάλυση της συσκευής και έλεγχος ΟΛΩΝ των ανεβασμένων φωτογραφιών της οθόνης (φορτώνουν; πόσες λείπουν;).
const PALETTE = ['#1E1424', '#FF4FA3', '#F6C9D4', '#B9A7E8', '#F3D49B', '#B3123A', '#A8E6CF', '#5CE1E6', '#C9CED6', '#C9A24D'];
const isTvScreen = (id) => id === 'tv' || id === 'tv2';

// Ποιες θέσεις φωτογραφιών αφορούν αυτή την οθόνη (TV 16:9 ή κινητό/Tablet 4:5) και ποιο URL έχουν τώρα.
export function photoSlotsFor(screen) {
  const own = new Map((MODE_MEDIA.deal_movie?.sections || []).map((x) => [x.id, x.image || '']));
  const tv = isTvScreen(screen);
  return MOVIE_MEGA_SECTIONS.filter((x) => x.kind !== 'video' && (x.surfaces || []).includes(tv ? 'tv' : 'mobile'))
    .map((x) => ({ id: x.id, label: x.label, url: own.get(x.id) || '' }));
}

function usePhotoCheck(slots, run) {
  const [res, setRes] = useState({ ok: 0, bad: [], done: 0 });
  useEffect(() => {
    if (!run) return undefined;
    let alive = true;
    const list = slots.filter((x) => x.url && !isVideoUrl(x.url));
    let i = 0; let ok = 0; const bad = []; let done = 0;
    const next = () => {
      if (!alive || i >= list.length) return;
      const x = list[i++];
      const img = new Image();
      const fin = (good) => { if (!alive) return; done += 1; if (good && img.naturalWidth > 0) ok += 1; else bad.push(x); setRes({ ok, bad: [...bad], done }); next(); };
      img.onload = () => fin(true); img.onerror = () => fin(false);
      img.src = x.url;
    };
    for (let k = 0; k < 6; k += 1) next(); // 6 μαζί
    return () => { alive = false; };
  }, [slots, run]);
  return res;
}

export default function ScreenTestPattern({ screen, settings, secsLeft = null, total = 0, page = false }) {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const on = () => setVp({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  const slots = useMemo(() => photoSlotsFor(screen), [screen]);
  const withUrl = slots.filter((x) => x.url);
  const chk = usePhotoCheck(slots, true);
  const sample = withUrl.slice(0, 4);
  const sc = screenOf(screen);
  const tv = isTvScreen(screen);
  const corner = (pos) => <div style={{ position: 'absolute', ...pos, width: '8vmin', height: '8vmin', borderColor: '#FF4FA3', borderStyle: 'solid', borderWidth: 0, ...Object.fromEntries(Object.keys(pos).map((k) => [`border${k[0].toUpperCase()}${k.slice(1)}Width`, '0.8vmin'])) }} />;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2147483000, background: '#1E1424', color: '#fff', fontFamily: 'Arial, sans-serif', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, border: '0.6vmin solid #5CE1E6' }} />
      <div style={{ position: 'absolute', inset: '5%', border: '0.3vmin dashed rgba(243,212,155,.7)' }} />
      {corner({ top: 0, left: 0 })}{corner({ top: 0, right: 0 })}{corner({ bottom: 0, left: 0 })}{corner({ bottom: 0, right: 0 })}
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: '20vmin', height: '20vmin', transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '0.5vmin solid #fff' }} />
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.6vmin', padding: '7%', textAlign: 'center' }}>
        <div style={{ fontSize: '2.4vmin', letterSpacing: '.3em', color: '#F3D49B' }}>🧪 ΔΟΚΙΜΑΣΤΙΚΗ ΕΙΚΟΝΑ{secsLeft != null ? ` · ${secsLeft}″` : ''}</div>
        <div style={{ fontSize: '6vmin', fontWeight: 900 }}>{sc?.icon} {sc?.label || screen}</div>
        <div style={{ fontSize: '2.6vmin' }}>{vp.w}×{vp.h} px · DPR {window.devicePixelRatio || 1} · ζουμ {settings?.zoom ?? 100}% · περιστροφή {settings?.rotate ?? 0}° · περιθώριο {settings?.margin ?? 0}%</div>
        <div style={{ fontSize: '2.2vmin', color: '#C9CED6', maxWidth: '80vw' }}>Πρέπει να βλέπεις ολόκληρο το γαλάζιο περίγραμμα και τις 4 ροζ γωνίες. Αν κόβονται, αύξησε το «περιθώριο» στο Admin → Οθόνες. Ο κύκλος πρέπει να είναι στρογγυλός (όχι οβάλ).</div>
        <div style={{ display: 'flex', gap: '1vmin' }}>{PALETTE.map((c) => <span key={c} style={{ width: '5vmin', height: '5vmin', borderRadius: '1vmin', background: c, border: '0.2vmin solid rgba(255,255,255,.4)' }} />)}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '2vmin' }}>{[1.6, 2.2, 3, 4.4].map((f) => <span key={f} style={{ fontSize: `${f}vmin` }}>Αα {f}</span>)}</div>
        <div style={{ fontSize: '2.6vmin', fontWeight: 700, color: chk.bad.length ? '#FF4FA3' : '#A8E6CF' }}>
          🖼️ Φωτογραφίες {tv ? 'TV 16:9' : 'κινητού/Tablet 4:5'}: {withUrl.length}/{slots.length} ανεβασμένες · φορτώθηκαν {chk.ok}/{withUrl.length}{chk.bad.length ? ` · ✗ ${chk.bad.length} δεν ανοίγουν` : ''}
        </div>
        {chk.bad.length > 0 && <div style={{ fontSize: '1.8vmin', color: '#F6C9D4', maxWidth: '80vw' }}>{chk.bad.slice(0, 6).map((x) => x.label).join(' · ')}{chk.bad.length > 6 ? ' …' : ''}</div>}
        {sample.length > 0 && <div style={{ display: 'flex', gap: '1.4vmin' }}>{sample.map((x) => <img key={x.id} src={x.url} alt="" style={{ height: tv ? '14vmin' : '18vmin', aspectRatio: tv ? '16/9' : '4/5', objectFit: 'cover', borderRadius: '1vmin', border: '0.2vmin solid #F3D49B' }} />)}</div>}
        {page && total === 0 && <div style={{ fontSize: '1.8vmin', color: '#C9CED6' }}>Κλείσε αυτή τη σελίδα όταν τελειώσεις.</div>}
      </div>
    </div>
  );
}
