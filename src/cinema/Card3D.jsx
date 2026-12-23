// 20.2 · THE CARD UNIVERSE · τρισδιάστατη κάρτα (πάχος, πίσω όψη ανά κατηγορία, περιστροφή, αντανάκλαση,
// ομαλή αποκάλυψη φωτογραφίας, ευανάγνωστο πλήρες κείμενο). Το περιεχόμενο της κάρτας δεν αλλάζει.
import React, { useEffect, useRef, useState } from 'react';
import { cardLook, light, dur } from './config';
import './cx.css';

// Μικραίνει τη γραμματοσειρά ώσπου να χωρέσει όλο το κείμενο (χωρίς κόψιμο).
function Fit({ text, max = 34, min = 14 }) {
  const ref = useRef();
  const [size, setSize] = useState(max);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let s = max; el.style.fontSize = s + 'px';
    while (s > min && el.scrollHeight > el.clientHeight + 1) { s -= 1; el.style.fontSize = s + 'px'; }
    setSize(s);
  }, [text, max, min]);
  return <p ref={ref} className="c3-text" style={{ fontSize: size }}>{text}</p>;
}

export default function Card3D({
  category = '', kicker = '', title = '', text = '', photo = '', roles = '', seconds = 0, points = '', action = '',
  open = true, at = 0, width = 560, reveal, look: forced, onClick,
}) {
  const look = forced || cardLook(category);
  const p = look.palette;
  const mode = reveal || look.reveal;
  const [shown, setShown] = useState(open && !at);
  useEffect(() => {
    if (!open) { setShown(false); return undefined; }
    const t = setTimeout(() => setShown(true), at ? Math.max(0, 900 * dur(1) - (Date.now() - at)) : 60);
    return () => clearTimeout(t);
  }, [open, at]);
  const photoTop = look.photo !== 'bottom' && look.photo !== 'none';
  const img = photo && look.photo !== 'none' ? <div className="c3-photo" style={{ backgroundImage: `url("${photo}")` }} /> : null;
  return <div className={`c3 c3-${mode}${shown ? ' is-open' : ''}${light() ? ' is-light' : ''}`} style={{ '--w': width + 'px', '--edge': p.edge, '--face': p.face, '--ink': p.ink, '--back': p.back, '--bw': (look.border ?? 2) + 'px', '--font': look.font, '--t': dur(0.9) + 's' }} onClick={onClick}>
    <div className="c3-body">
      <div className="c3-face c3-front">
        {kicker && <small className="c3-kicker">{kicker}</small>}
        {photoTop && img}
        <h3 className="c3-title">{title}</h3>
        {text && <Fit text={text} />}
        {!photoTop && img}
        {(roles || (look.timer && seconds) || points) && <div className="c3-meta">
          {roles && <span>👥 {roles}</span>}
          {look.timer && seconds > 0 && <span>⏱ {seconds >= 60 && seconds % 60 === 0 ? seconds / 60 + '′' : seconds + '″'}</span>}
          {points !== '' && points != null && <span>★ {points}</span>}
        </div>}
        {action && <div className="c3-action">{action}</div>}
        {!light() && <i className="c3-shine" />}
      </div>
      <div className="c3-face c3-back"><b>DEAL OF<br />TEMPATIONS</b><small>{kicker || category}</small></div>
      {!light() && <i className="c3-edge" />}
    </div>
  </div>;
}
