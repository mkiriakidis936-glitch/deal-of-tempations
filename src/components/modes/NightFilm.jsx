import React, { useEffect, useMemo, useState } from 'react';
import { movieArt, tvArtOf } from '@/lib/movieArt';
import * as F from '@/lib/nightFilm';

// 33.3.0 · 🎞️ Ταινία της βραδιάς (TV · Tablet · Admin) και 📸 «φωτογραφία στη στιγμή της» (5″ με ζουμ και κίνηση).

const CSS = `
.nf-root{position:fixed;inset:0;z-index:80;background:#000;overflow:hidden}
.nf-img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:center;will-change:transform}
.nf-bgimg{position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;filter:blur(28px) brightness(.45)}
.nf-kb0{animation:nfkb0 var(--nf-ms,5s) ease-out forwards}.nf-kb1{animation:nfkb1 var(--nf-ms,5s) ease-out forwards}
.nf-kb2{animation:nfkb2 var(--nf-ms,5s) ease-out forwards}.nf-kb3{animation:nfkb3 var(--nf-ms,5s) ease-out forwards}
@keyframes nfkb0{from{transform:scale(1)}to{transform:scale(1.05)}}
@keyframes nfkb1{from{transform:scale(1.05)}to{transform:scale(1)}}
@keyframes nfkb2{from{transform:scale(1)}to{transform:scale(1.04)}}
@keyframes nfkb3{from{transform:scale(1.04)}to{transform:scale(1)}}
.nf-fade{animation:nffade .6s ease-out}@keyframes nffade{from{opacity:0}to{opacity:1}}
.nf-cap{position:absolute;left:3vw;bottom:3vh;right:3vw;display:flex;justify-content:space-between;align-items:flex-end;gap:2vw;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.8)}
.nf-cap b{font-size:3.2vh;font-weight:900}.nf-cap small{display:block;font-size:1.8vh;letter-spacing:.16em;text-transform:uppercase;color:var(--pg-e8c26b,#E8C26B)}
.nf-bar{position:absolute;left:0;bottom:0;height:.6vh;background:var(--pg-e8c26b,#E8C26B);transition:width .5s}
.nf-end{position:absolute;inset:0;display:grid;place-items:center;color:var(--pg-e8c26b,#E8C26B);font-size:6vh;font-weight:900}
.nf-moment{position:fixed;inset:0;z-index:79;background:#000;overflow:hidden}
`;

// Μία φωτογραφία σε πλήρη οθόνη με αργό ζουμ (Ken Burns)· i αλλάζει την κίνηση
export function KenBurns({ src, i = 0, ms = 5000 }) {
  if (!src) return null;
  // 5.0 · ολόκληρη η φωτογραφία (χωρίς κόψιμο, φαίνονται τα πρόσωπα)· θολό αντίγραφό της γεμίζει τα κενά
  return <React.Fragment key={`${src}:${i}`}><img src={src} alt="" className="nf-bgimg" /><img src={src} alt="" className={`nf-img nf-fade nf-kb${i % 4}`} style={{ '--nf-ms': `${ms}ms` }} /></React.Fragment>;
}

function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

// ---------- TV ----------
export function FilmTV({ cg }) {
  const now = useNow(250);
  const film = cg?.film || null;
  const list = useMemo(() => (film ? F.filmList(tvArtOf) : []), [film?.at]);
  if (!film) return null;
  const i = F.filmIndex(film, now);
  const ms = (film.secs || F.FILM_SECS) * 1000;
  if (i >= list.length) {
    if (now - (film.at + (list.length - film.startI) * ms) > 4000 && !film.paused) return null;
    return <div className="nf-root"><style>{CSS}</style><div className="nf-end">🎞️ ΤΕΛΟΣ</div></div>;
  }
  const cur = list[i];
  return (
    <div className="nf-root" role="img" aria-label={cur.label}>
      <style>{CSS}</style>
      <KenBurns src={cur.url} i={i} ms={ms} />
      <div className="nf-cap"><div><small>{cur.group}</small><b>{cur.label}</b></div></div>
      <div className="nf-bar" style={{ width: `${((i + 1) / Math.max(1, list.length)) * 100}%` }} />
    </div>
  );
}

// ---------- Tablet ----------
export function FilmControl({ cg, up, mirror = false }) {
  const now = useNow(500);
  const film = cg?.film || null;
  const list = useMemo(() => F.filmList(movieArt), [film?.at]);
  const i = film ? F.filmIndex(film, now) : -1;
  const B = ({ children, kind = '', ...rest }) => <button type="button" className={`ui-btn ui-btn--sm ${kind ? `ui-btn--${kind}` : ''}`} disabled={mirror || rest.disabled} {...rest}>{children}</button>;
  return (
    <div className="ui-card space-y-2" id="dot-film">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>🎞️ Ταινία της βραδιάς στην TV</b>
        <span className="text-sm opacity-80">{list.length} φωτογραφίες · {F.FILM_SECS}″ η καθεμία</span>
      </div>
      {film && i < list.length && list[i] && <div className="flex items-center gap-3 text-sm"><img src={list[i].url} alt="" className="h-14 w-24 rounded-lg object-cover" /><span>{i + 1}/{list.length} · {list[i].group} · <b>{list[i].label}</b>{film.paused ? ' · ⏸' : ''}</span></div>}
      {film && i >= list.length && <div className="text-sm">✅ Η ταινία τελείωσε.</div>}
      <div className="flex flex-wrap gap-2">
        {!film && <B kind="primary" disabled={!list.length} onClick={() => up((c) => F.filmStart(c))}>▶ Ταινία στην TV</B>}
        {film && <>
          <B onClick={() => up((c) => F.filmGo(c, Math.max(0, i - 1)))}>⏮ Προηγούμενη</B>
          {film.paused ? <B kind="primary" onClick={() => up((c) => F.filmResume(c))}>▶ Συνέχεια</B> : <B onClick={() => up((c) => F.filmPause(c))}>⏸ Παύση</B>}
          <B onClick={() => up((c) => F.filmGo(c, Math.min(list.length - 1, i + 1)))}>⏭ Επόμενη</B>
          <B kind="danger" onClick={() => up((c) => F.filmStop(c))}>■ Τέλος</B>
        </>}
      </div>
      {!list.length && <p className="text-xs opacity-70">Δεν έχει ανέβει ακόμα καμία φωτογραφία.</p>}
    </div>
  );
}

// ---------- Admin: «▶ Δες την ταινία» (με «❌ λείπει» όπου δεν υπάρχει φωτογραφία) ----------
export function FilmPreview({ onClose, art = movieArt }) {
  const all = useMemo(() => F.filmCheck(art), []);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const ms = F.FILM_SECS * 1000;
  useEffect(() => {
    if (paused || i >= all.length) return undefined;
    const t = setTimeout(() => setI((x) => x + 1), all[i]?.url ? ms : 1500);
    return () => clearTimeout(t);
  }, [i, paused, all.length]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose?.(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const cur = all[Math.min(i, all.length - 1)];
  const missing = all.filter((x) => !x.url).length;
  return (
    <div className="nf-root" role="dialog" aria-modal="true" aria-label="Ταινία της βραδιάς">
      <style>{CSS}</style>
      {i >= all.length ? <div className="nf-end">🎞️ ΤΕΛΟΣ · {all.length - missing}/{all.length} φωτογραφίες{missing ? ` · ❌ λείπουν ${missing}` : ''}</div>
        : cur.url ? <KenBurns src={cur.url} i={i} ms={ms} />
        : <div className="nf-end" style={{ color: '#FF6961', fontSize: '4vh', textAlign: 'center', padding: '0 6vw' }}>❌ λείπει: {cur.missing || cur.label}</div>}
      {i < all.length && <div className="nf-cap"><div><small>{cur.group}</small><b>{cur.label}</b></div></div>}
      <div className="nf-bar" style={{ width: `${(Math.min(i + 1, all.length) / Math.max(1, all.length)) * 100}%` }} />
      <div style={{ position: 'absolute', top: '2vh', right: '2vw', display: 'flex', gap: 8 }}>
        <button type="button" className="a2-btn" onClick={() => setI((x) => Math.max(0, x - 1))}>⏮</button>
        <button type="button" className="a2-btn" onClick={() => setPaused((v) => !v)}>{paused ? '▶' : '⏸'}</button>
        <button type="button" className="a2-btn" onClick={() => setI((x) => Math.min(all.length, x + 1))}>⏭</button>
        <button type="button" className="a2-btn a2-btn--gold" onClick={onClose}>✕ Κλείσιμο</button>
      </div>
    </div>
  );
}

// ---------- 📸 Η φωτογραφία στη στιγμή της: 5″ σε πλήρη οθόνη, μετά το κείμενο ----------
export const MOMENT_MS = 5000;
export function PhotoMoment({ src, at, now = Date.now(), ms = MOMENT_MS }) {
  if (!src || !at || now - at < 0 || now - at >= ms) return null;
  return <div className="nf-moment" aria-hidden="true"><style>{CSS}</style><KenBurns src={src} i={Math.floor(at / 1000)} ms={ms} /></div>;
}
