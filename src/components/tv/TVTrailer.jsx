import React, { useEffect, useState } from 'react';
import { FORMATS, continentOf } from '@/data/modes/campaignContent';
import { contArt, movieArt, tvArtOf } from '@/lib/movieArt'; // 23.3.5
import { EXTRA_PHOTOS } from '@/lib/extraPhotos'; // 25.0.3
import { selfieById } from '@/lib/selfies';
import SessionQRCode from '@/components/shared/SessionQRCode';

// 11.0.0 · 🎬 Οθόνη αναμονής με «trailer»: πριν την έναρξη η TV δείχνει εναλλάξ τις παίκτριες (όνομα & φωτογραφία),
// τις ηπείρους της βραδιάς και αντίστροφη μέτρηση ως την ώρα έναρξης (αν η διοργάνωση έχει ώρα).
const SLIDE_MS = 6000;
const two = (n) => String(n).padStart(2, '0');
export default function TVTrailer({ state, sessionCode, showQR = true }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const players = (state?.players || []).filter(Boolean);
  const fmt = FORMATS[state?.mg?.cg?.format || state?.eventFormat] || null;
  const conts = fmt ? [...new Set(fmt.acts.map((a) => a.continent))] : [];
  const slides = [...players.map((p, i) => ({ kind: 'p', p, i })), ...(conts.length ? [{ kind: 'map' }] : [])];
  const cur = slides.length ? slides[Math.floor(now / SLIDE_MS) % slides.length] : null;
  const startAt = Date.parse(state?.startAt || '') || 0;
  const left = startAt ? Math.max(0, Math.floor((startAt - now) / 1000)) : null;
  const photo = (p) => p.photoUrl || selfieById(p.id) || '';
  const bgs = [tvArtOf('ola5_demenes_2') || movieArt('bg_tv_trailer'), ...EXTRA_PHOTOS].filter(Boolean);
  const bg = bgs.length ? bgs[Math.floor(now / SLIDE_MS) % bgs.length] : '';
  return (
    <div className="ttr">
      {bgs.length > 0 && <img key={bg} className="ttr__bg" src={bg} alt="" />} {/* 23.3.5 · 25.0.3 εναλλαγή με τις φωτογραφίες χωρίς θέση */}
      <div className="ttr__top"><b>DEAL OF TEMPATIONS</b><span>{state?.event?.title && !/^DEAL/.test(state.event.title) ? String(state.event.title).toLocaleUpperCase('el') : 'ΑΠΟΨΕ'}</span></div>
      <div className="ttr__stage">
        {!cur && <div className="ttr__wait"><b>ΑΝΑΜΟΝΗ ΕΝΑΡΞΗΣ</b><small>Σκανάρετε το QR με το κινητό σας</small></div>}
        {cur?.kind === 'p' && (
          <div key={`p-${cur.p.id}`} className="ttr__p">
            <div className="ttr__phw"><div className="ttr__ph" style={photo(cur.p) ? { backgroundImage: `url("${photo(cur.p)}")` } : undefined}>{photo(cur.p) ? '' : String(cur.p.name || '?')[0]}</div>{movieArt('trailer_frame') && <img className="ttr__frame" src={movieArt('trailer_frame')} alt="" />}</div>
            <div className="ttr__pi">
              <small>ΠΑΙΚΤΡΙΑ {two(cur.i + 1)} / {two(players.length)}</small>
              <b>{String(cur.p.name).toLocaleUpperCase('el')}</b>
              {cur.p.past?.nights ? <em>{cur.p.past.nights + 1}η βραδιά · {cur.p.past.wins} {cur.p.past.wins === 1 ? 'νίκη' : 'νίκες'}</em> : <em>✨ Πρώτη βραδιά</em>}
            </div>
          </div>
        )}
        {cur?.kind === 'map' && (
          <div key="map" className="ttr__map">
            <small>{String(fmt.label || '').toLocaleUpperCase('el')} · {fmt.acts.length} ΠΡΑΞΕΙΣ</small>
            <div className="ttr__conts">{conts.map((c) => { const ic = contArt('icon', c); const info = continentOf(c); return (
              <div key={c} className="ttr__c">{ic ? <img src={ic} alt="" /> : <i>{info.no}</i>}<b>{String(info.name || '').toLocaleUpperCase('el')}</b></div>
            ); })}</div>
          </div>
        )}
      </div>
      <div className="ttr__bot">
        {left != null && left > 0 ? (
          <div className="ttr__cd"><small>Η ΒΡΑΔΙΑ ΞΕΚΙΝΑ ΣΕ</small><b>{left >= 3600 ? `${Math.floor(left / 3600)}:` : ''}{two(Math.floor((left % 3600) / 60))}:{two(left % 60)}</b></div>
        ) : <div className="ttr__cd"><small>ΣΕ ΛΙΓΟ</small><b>ΞΕΚΙΝΑΜΕ</b></div>}
        <div className="ttr__dots">{slides.map((s, i) => <i key={i} className={s === cur ? 'is-on' : ''} />)}</div>
        {showQR && sessionCode && <div className="ttr__qr"><SessionQRCode sessionCode={sessionCode} size={150} /><small>ΚΩΔΙΚΟΣ <b>{sessionCode}</b></small></div>}
      </div>
    </div>
  );
}
