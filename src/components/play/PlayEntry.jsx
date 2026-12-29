import { useEffect, useState } from 'react';
import { ART } from '@/data/brandArt';
import { movieArt } from '@/lib/movieArt';
import { openPhotos } from '@/lib/openPhotos'; // 27.1.2
import QRScanner from '@/components/play/QRScanner';
import { request } from '@/api/apiClient';

// 8.1.0 · Είσοδος κινητού (όπως η εικόνα 1): λογότυπο, «ΕΙΣΟΔΟΣ ΠΑΙΚΤΡΙΑΣ» (κωδικός/QR του Tablet)
// και «ΚΟΙΝΟ / LIVE ΨΗΦΟΦΟΡΙΑ» (σκανάρει το QR του κοινού στην TV και ανοίγει το /live/...). Χωρίς ψεύτικους αριθμούς.
function codeOf(text) { try { const u = new URL(text); return u.searchParams.get('code') || text; } catch { return text; } }
function liveOf(text) { try { const u = new URL(text, window.location.origin); return /^\/live\/[A-Za-z0-9]+/.test(u.pathname) ? u.pathname + u.search : ''; } catch { return ''; } }

export default function PlayEntry({ onJoin, loading }) {
  const [panel, setPanel] = useState(''); // '' | player | crowd
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [scan, setScan] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t); }, []);
  // 11.2.0 · πόσες παίκτριες είναι ήδη μέσα στη βραδιά που παίζεται τώρα (αληθινός αριθμός από τον server)
  const [entry, setEntry] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => request('GET', '/api/entities/suite/entry').then((r) => { if (alive) setEntry(r); }).catch(() => { if (alive) setEntry(null); });
    load(); const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  // 27.1.2 · πρώτη οθόνη κινητού: άλλη φωτογραφία σε κάθε άνοιγμα, από το «Είσοδος κινητού» και τις «Άνοιγμα εφαρμογής 1–20»
  const [bg] = useState(() => { const l = [...new Set([movieArt('play_entry_bg'), ...openPhotos()].filter(Boolean))]; return l.length ? l[Math.floor(Math.random() * l.length)] : ''; });
  const join = async (raw) => {
    const c = String(raw || code).trim().toUpperCase(); if (!c) return;
    setError(''); const ok = await onJoin(c); if (!ok) setError('Δεν βρέθηκε παιχνίδι με αυτόν τον κωδικό.');
  };
  return (
    <div className="pe">
      {bg && <img className="pe__bg" src={bg} alt="" />}
      <div className="pe__shade" />
      <div className="pe__in">
        <div className="pe__time">{now.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })}</div>
        {entry?.live && <div className="pe__live">🔴 Η βραδιά παίζεται · <b>{entry.players}</b> {entry.players === 1 ? 'παίκτρια' : 'παίκτριες'} μέσα</div>}
        <div className="pe__logo">
          <img src={ART.emblem || '/icons/icon-192.png'} alt="" />
          <div className="pe__brand">DEAL<small>OF</small>TEMPATIONS</div>
          <div className="pe__tag">ΤΟ ΠΑΙΧΝΙΔΙ ΤΗΣ ΒΡΑΔΙΑΣ</div>
        </div>
        {!panel && (
          <div className="pe__btns">
            <button type="button" className="pe__b is-gold" onClick={() => setPanel('player')}><span>👑</span><b>ΕΙΣΟΔΟΣ ΠΑΙΚΤΡΙΑΣ</b><small>Κωδικός ή QR από το Tablet</small></button>
            <button type="button" className="pe__b is-pink" onClick={() => { setPanel('crowd'); setScan(true); }}><span>🗳️</span><b>ΚΟΙΝΟ / LIVE ΨΗΦΟΦΟΡΙΑ</b><small>Σκάναρε το QR του κοινού στην TV</small></button>
          </div>
        )}
        {panel === 'player' && (
          <div className="pe__card">
            <b className="pe__h">ΕΙΣΟΔΟΣ ΠΑΙΚΤΡΙΑΣ</b>
            <input className="pe__code" value={code} onChange={(e) => { setCode(e.target.value); setError(''); }} onKeyDown={(e) => e.key === 'Enter' && join()} placeholder="AB3X" maxLength={6} autoCapitalize="characters" autoComplete="off" aria-label="Κωδικός παιχνιδιού" />
            {error && <div className="pe__err">{error}</div>}
            <button type="button" className="pe__go" disabled={!code.trim() || loading} onClick={() => join()}>ΣΥΝΔΕΣΗ</button>
            {scan ? <QRScanner label="Σκάναρε το QR του Tablet" onScan={(t) => { const c = codeOf(t); setCode(c); join(c); }} /> : <button type="button" className="pe__alt" onClick={() => setScan(true)}>📷 Σκανάρισμα QR</button>}
            <button type="button" className="pe__back" onClick={() => { setPanel(''); setScan(false); }}>← Πίσω</button>
          </div>
        )}
        {panel === 'crowd' && (
          <div className="pe__card">
            <b className="pe__h">ΚΟΙΝΟ / LIVE ΨΗΦΟΦΟΡΙΑ</b>
            <p className="pe__p">Σκάναρε το QR «ΚΟΙΝΟ» που φαίνεται κάτω δεξιά στην TV.</p>
            {error && <div className="pe__err">{error}</div>}
            <QRScanner label="QR του κοινού" onScan={(t) => { const p = liveOf(t); if (p) window.location.assign(p); else setError('Αυτό δεν είναι το QR του κοινού.'); }} />
            <button type="button" className="pe__back" onClick={() => { setPanel(''); setScan(false); setError(''); }}>← Πίσω</button>
          </div>
        )}
      </div>
    </div>
  );
}
