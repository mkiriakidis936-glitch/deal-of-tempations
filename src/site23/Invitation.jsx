// 23.4 · THE INVITATION EXPERIENCE · κλειστός ψηφιακός φάκελος → κινηματογραφική προσωπική πρόσκληση.
import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { fill, art23 } from './model';
import { fmtDay } from './Calendar';

export function InvitationCard({ t, v }) {
  const show = (k) => (t.fields || []).includes(k) && v[k];
  return (
    <div className="s23-inv-card" style={{ fontFamily: t.font, color: t.ink, '--gold': t.gold }}>
      {t.logo && <div className="s23-inv-logo">{t.logoText || 'DEAL OF TEMPATIONS'}</div>}
      {(t.photo || art23('s23_inv_' + t.kind)) && <img className="s23-inv-photo" src={t.photo || art23('s23_inv_' + t.kind)} alt="" />}
      <h1>{fill(t.title, v)}</h1>
      <p className="s23-inv-text">{fill(t.text, v)}</p>
      <dl>
        {show('experience') && <><dt>Εμπειρία</dt><dd>{v.experience}</dd></>}
        {show('date') && <><dt>Ημερομηνία</dt><dd>{fmtDay(v.date)}</dd></>}
        {show('arrival') && <><dt>Ώρα άφιξης</dt><dd>{v.arrival}</dd></>}
        {show('duration') && <><dt>Διάρκεια</dt><dd>{v.duration}</dd></>}
        {show('code') && <><dt>Προσωπικός κωδικός</dt><dd className="s23-code">{v.code}</dd></>}
        {show('location') && <><dt>Τοποθεσία</dt><dd>{v.location}</dd></>}
      </dl>
      {show('instructions') && <p className="s23-inv-ins">{v.instructions}</p>}
      {show('qr') && <div className="s23-qr"><QRCodeSVG value={v.qr} size={148} bgColor="#ffffff" fgColor="#0b0814" includeMargin /></div>}
      {(t.buttons || []).length > 0 && <div className="s23-inv-btns">{t.buttons.map((b, i) => <a key={i} href={b.href} className="s23-btn">{b.label}</a>)}</div>}
    </div>
  );
}

export default function Invitation({ t, v, opened: start = false, onOpen }) {
  const [open, setOpen] = useState(start);
  const audio = useRef(null);
  const go = () => { setOpen(true); try { audio.current?.play?.(); } catch { /* χωρίς ήχο */ } onOpen?.(); };
  return (
    <div className={`s23-inv is-${t.anim}${open ? ' is-open' : ''}`} style={{ background: (t.bgImage || (!open && art23('s23_envelope'))) ? `center/cover url("${t.bgImage || art23('s23_envelope')}") ${t.bg}` : t.bg, '--gold': t.gold, '--ink': t.ink }}>
      {t.music && <audio ref={audio} src={t.music} loop />}
      {!open ? (
        <button type="button" className="s23-env" onClick={go} aria-label={t.button || 'Άνοιγμα πρόσκλησης'}>
          <span className="s23-env-flap" /><span className="s23-env-body"><b style={{ fontFamily: t.font }}>{t.logoText || 'DEAL OF TEMPATIONS'}</b><small>{v.name}</small></span><span className="s23-env-seal">D</span>
          <em>{t.button || 'ΑΝΟΙΓΜΑ ΠΡΟΣΚΛΗΣΗΣ'}</em>
        </button>
      ) : <InvitationCard t={t} v={v} />}
    </div>
  );
}
