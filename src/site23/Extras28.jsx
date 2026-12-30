// 28.1.0 · 🌐 Site: 🔐 είσοδος με πόρτα θησαυροφυλακίου · 🎬 Trailer της βραδιάς · 🃏 «Οι Δοκιμασίες»
import React, { useEffect, useRef, useState } from 'react';
import { movieArt, contArt } from '@/lib/movieArt';
import { CONTINENTS } from '@/data/modes/campaignContent';
import './extras28.css';

// ---------- 🔐 Πόρτα θησαυροφυλακίου: γυρίζεις το τιμόνι (σύρσιμο γύρω-γύρω) για να μπεις · μία φορά ανά επίσκεψη ----------
const KEY = 'dot:vault28';
const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
export function VaultGate({ children }) {
  const [open, setOpen] = useState(() => seen() || window.self !== window.top); // στις προεπισκοπήσεις του Admin δεν μπαίνει πόρτα
  const [turn, setTurn] = useState(0);
  const [going, setGoing] = useState(false);
  const last = useRef(null);
  const ref = useRef(null);
  const NEED = 360;
  const angle = (e) => { const r = ref.current.getBoundingClientRect(); return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI; };
  const down = (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); last.current = angle(e); };
  const move = (e) => {
    if (last.current == null || going) return;
    const a = angle(e); let d = a - last.current; if (d > 180) d -= 360; if (d < -180) d += 360; last.current = a;
    setTurn((t) => { const n = Math.max(0, t + Math.abs(d)); if (n >= NEED) { setGoing(true); setTimeout(() => { try { sessionStorage.setItem(KEY, '1'); } catch { /* ιδιωτική περιήγηση */ } setOpen(true); }, 1600); } return n; });
  };
  const up = () => { last.current = null; };
  useEffect(() => { if (open) document.body.classList.remove('v28-lock'); else document.body.classList.add('v28-lock'); return () => document.body.classList.remove('v28-lock'); }, [open]);
  if (open) return children;
  const img = movieArt('site_vault');
  return <>
    {children}
    <div className={`v28-vault${going ? ' is-open' : ''}`} role="dialog" aria-label="Είσοδος">
      <div className="v28-door" style={img ? { backgroundImage: `url(${img})` } : undefined}>
        <div ref={ref} className="v28-wheel" style={{ transform: `rotate(${turn}deg)` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {Array.from({ length: 6 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 60}deg)` }} />)}<b />
        </div>
      </div>
      <p className="v28-hint">{going ? 'Η πόρτα ανοίγει…' : 'Γύρισε το τιμόνι για να μπεις'}<span style={{ width: `${Math.min(100, (turn / NEED) * 100)}%` }} /></p>
      <button type="button" className="v28-skip" onClick={() => { setGoing(true); setTimeout(() => { try { sessionStorage.setItem(KEY, '1'); } catch { /* */ } setOpen(true); }, 900); }}>Είσοδος ›</button>
    </div>
  </>;
}

// ---------- 🎬 Trailer της βραδιάς (αρχική): οι φωτογραφίες σου σαν τρέιλερ ταινίας με τίτλους ----------
export const TRAILER_TITLES = ['5 ΗΠΕΙΡΟΙ', '1 ΝΙΚΗΤΡΙΑ', 'ΚΑΝΕΝΑ ΕΛΕΟΣ', 'ΤΟ DEAL ΣΕ ΠΕΡΙΜΕΝΕΙ', 'ΘΑ ΔΕΘΕΙΣ;', 'DEAL OF TEMPATIONS'];
export function PhotoTrailer({ photos = [] }) {
  const list = [...new Set(photos.filter(Boolean))].slice(0, 24);
  const [i, setI] = useState(0);
  useEffect(() => { if (list.length < 2) return undefined; const t = setInterval(() => setI((x) => x + 1), 3200); return () => clearInterval(t); }, [list.length]);
  if (!list.length) return null;
  const k = i % list.length;
  return (
    <section className="v28-trailer" aria-label="Trailer">
      {/* μόνο η προηγούμενη, η τωρινή και η επόμενη: δεν κατεβαίνουν όλες μαζί */}
      {list.map((src, n) => (n === k || n === (k + 1) % list.length || (i > 0 && n === (k - 1 + list.length) % list.length)) && <img key={src} src={src} alt="" className={n === k ? 'is-on' : ''} />)}
      <div className="v28-bars" aria-hidden="true" />
      <h2 key={i} className="v28-title">{TRAILER_TITLES[i % TRAILER_TITLES.length]}</h2>
    </section>
  );
}

// ---------- 🃏 «Οι Δοκιμασίες»: 6 κάρτες που γυρίζουν (μπροστά η φωτογραφία, πίσω τι γίνεται σε κάθε ήπειρο) ----------
export function TrialsPage({ textOf = (k) => k.text }) {
  const [flip, setFlip] = useState({});
  return (
    <section className="v28-trials">
      {CONTINENTS.map((k) => (
        <button key={k.id} type="button" className={`v28-card${flip[k.id] ? ' is-flip' : ''}`} onClick={() => setFlip((f) => ({ ...f, [k.id]: !f[k.id] }))} aria-pressed={!!flip[k.id]}>
          <span className="v28-face v28-front">{contArt('hero', k.id) ? <img src={contArt('hero', k.id)} alt="" loading="lazy" /> : null}<b>Ήπειρος {k.no} · {k.short}</b></span>
          <span className="v28-face v28-back"><b>{k.name || k.short}</b><small>{textOf(k)}</small>{k.action && <em>{k.action}</em>}</span>
        </button>
      ))}
    </section>
  );
}
