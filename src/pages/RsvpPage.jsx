import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { request } from '@/api/apiClient';
import { ART } from '@/data/brandArt';
import { movieArt } from '@/lib/movieArt';

// 11.0.0 · ✉️ Επιβεβαίωση συμμετοχής (δημόσια σελίδα /rsvp/:token): «Έρχομαι / Δεν έρχομαι».
// Μετά το «Έρχομαι» δείχνει το QR για το check-in στην πόρτα.
export default function RsvpPage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  useEffect(() => { request('GET', `/api/entities/suite/rsvp/${encodeURIComponent(token)}`).then(setD).catch((e) => setErr(e?.message || 'Ο σύνδεσμος δεν ισχύει.')); }, [token]);
  const answer = async (a) => {
    setBusy(true); setErr('');
    try { setD(await request('POST', `/api/entities/suite/rsvp/${encodeURIComponent(token)}`, { answer: a })); }
    catch (e) { setErr(e?.message || 'Δεν αποθηκεύτηκε. Ξαναδοκίμασε.'); }
    finally { setBusy(false); setSure(false); }
  };
  const when = d?.date ? new Date(d.date).toLocaleString('el-GR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <div className="pe">
      {movieArt('rsvp_bg') && <img className="pe__bg" src={movieArt('rsvp_bg')} alt="" />}
      <div className="pe__shade" />
      <div className="pe__in">
        <div className="pe__logo">
          <img src={ART.emblem || '/icons/icon-192.png'} alt="" />
          <div className="pe__brand">DEAL<small>OF</small>TEMPATIONS</div>
          <div className="pe__tag">ΕΠΙΒΕΒΑΙΩΣΗ ΣΥΜΜΕΤΟΧΗΣ</div>
        </div>
        <div className="pe__card">
          {!d && !err && <p className="pe__p">Φόρτωση…</p>}
          {err && !d && <div className="pe__err">{err}</div>}
          {d && (
            <>
              {(() => { const k = d.checkedIn ? 'rsvp_checkin' : d.status === 'confirmed' ? 'rsvp_yes' : d.status === 'declined' ? 'rsvp_no' : ''; const u = k && movieArt(k); return u ? <img className="pe__pic" src={u} alt="" /> : null; })()}{/* 11.1.0 */}
              <b className="pe__h">{d.name ? `${d.name}, ` : ''}σε περιμένουμε!</b>
              <p className="pe__p"><b>{d.event}</b>{when ? <><br />{when}</> : null}</p>
              {d.status === 'confirmed' && (
                <>
                  <div className="pe__ok">✓ Έρχεσαι — σε περιμένουμε!</div>
                  <div className="pe__qr"><QRCodeSVG value={`${window.location.origin}/rsvp/${token}`} size={220} level="M" includeMargin /></div>
                  <p className="pe__p">{d.checkedIn ? '✓ Έκανες check-in. Καλή διασκέδαση!' : 'Δείξε αυτό το QR στην πόρτα για το check-in.'}</p>
                </>
              )}
              {d.status === 'declined' && <div className="pe__err">Δήλωσες ότι δεν έρχεσαι. Η θέση σου δόθηκε σε άλλη παίκτρια.</div>}
              {d.status !== 'declined' && d.open && !d.checkedIn && (
                <>
                  {d.status !== 'confirmed' && <button type="button" className="pe__go" disabled={busy} onClick={() => answer('yes')}>✓ ΕΡΧΟΜΑΙ</button>}
                  {!sure
                    ? <button type="button" className="pe__alt" disabled={busy} onClick={() => setSure(true)}>✕ Δεν έρχομαι</button>
                    : <button type="button" className="pe__alt is-bad" disabled={busy} onClick={() => answer('no')}>Σίγουρα; Η θέση σου θα δοθεί σε άλλη — ΝΑΙ, δεν έρχομαι</button>}
                </>
              )}
              {!d.open && d.status !== 'declined' && <p className="pe__p">Η βραδιά έχει ξεκινήσει ή κλείσει.</p>}
              {err && <div className="pe__err">{err}</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
