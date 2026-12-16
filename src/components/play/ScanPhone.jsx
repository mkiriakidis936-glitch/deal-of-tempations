import React from 'react';
import { SCAN_TONES, SCAN_STYLES } from '@/data/scanCatalog';
import { toneOfRGB, scanMatches, scanOf } from '@/lib/scan';
import { movieArt } from '@/lib/movieArt';

// 5.0 · 👣 Barefoot & Pedicure Match Scanner στο κινητό (εικόνα του Μάριου).
// Η φωτογραφία μένει ΜΟΝΟ στο κινητό: δεν ανεβαίνει, δεν φαίνεται στην TV. Στέλνεται μόνο χρώμα, ύφος και επιλογή.
// 5.0 · Πριν τη βραδιά (/scan): η επιλογή μένει στο κινητό και στέλνεται μόνη της μόλις μπει στη βραδιά (/play).
export const SCAN_KEY = 'dot_scan_pick';
export const savedScan = () => { try { return JSON.parse(localStorage.getItem(SCAN_KEY) || 'null'); } catch { return null; } };
export default function ScanPhone({ cg = null, me = { id: '' }, sendAction = null, cfg = {}, local = false }) {
  const mine = local ? savedScan() : scanOf(cg, me.id);
  const [img, setImg] = React.useState('');
  const [tone, setTone] = React.useState(mine?.tone || '');
  const [style, setStyle] = React.useState(mine?.style || '');
  const [pick, setPick] = React.useState(mine?.pick || '');
  const [sent, setSent] = React.useState(false);
  const imgRef = React.useRef(null);
  const onFile = (e) => { const f = e.target.files?.[0]; if (f) { setImg(URL.createObjectURL(f)); setTone(''); } };
  React.useEffect(() => () => { if (img) URL.revokeObjectURL(img); }, [img]);
  const sample = (e) => {
    const el = imgRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * el.naturalWidth);
    const y = Math.round(((e.clientY - r.top) / r.height) * el.naturalHeight);
    try {
      const cv = document.createElement('canvas'); cv.width = el.naturalWidth; cv.height = el.naturalHeight;
      const ctx = cv.getContext('2d'); ctx.drawImage(el, 0, 0);
      const d = ctx.getImageData(Math.max(0, x - 4), Math.max(0, y - 4), 9, 9).data;
      let R = 0; let G = 0; let B = 0; const n = d.length / 4;
      for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; }
      setTone(toneOfRGB(R / n, G / n, B / n));
    } catch { /* αν ο browser δεν το επιτρέπει, διαλέγει η ίδια από κάτω */ }
  };
  const list = tone && style ? scanMatches(tone, style, cfg) : [];
  const chosen = list.find((x) => x.id === pick) || null;
  const send = () => {
    if (!chosen) return;
    if (local) { try { localStorage.setItem(SCAN_KEY, JSON.stringify({ tone, style, pick })); } catch { /* */ } } else sendAction?.('cg_scan', { tone, style, pick });
    setSent(true);
  };
  if (mine?.claimed) {
    const it = scanMatches(mine.tone, mine.style, cfg).find((x) => x.id === mine.pick);
    return <div className="bs-card"><div className="bs-h">👣 BAREFOOT & STYLE SCAN</div><div className="bs-ok">🎁 Πήρες το δώρο: <b>{it?.giftText || ''}</b><br />Φοράς: {it?.name || ''}</div></div>;
  }
  return (
    <div className="bs-card">
      <div className="bs-h">👣 BAREFOOT & PEDICURE SCANNER <span className="bs-priv">🔒 PRIVACY · ON</span></div>
      <p className="bs-note">Η φωτογραφία μένει μόνο στο κινητό σου. Δεν ανεβαίνει πουθενά και δεν φαίνεται στην TV.</p>
      <label className="bs-shot">
        {img ? <img ref={imgRef} src={img} alt="" onClick={sample} /> : <span>📷 Φωτογράφισε ή ανέβασε τα ξυπόλητα πόδια σου</span>}
        <input type="file" accept="image/*" capture="environment" onChange={onFile} hidden={!!img} />
      </label>
      {img && <p className="bs-note">👆 Πάτα πάνω σε ένα νύχι για να διαβαστεί το χρώμα. <button type="button" className="bs-link" onClick={() => { setImg(''); setTone(''); }}>Άλλη φωτογραφία</button></p>}
      <div className="bs-k">ΧΡΩΜΑ ΠΕΝΤΙΚΙΟΥΡ</div>
      <div className="bs-chips">{SCAN_TONES.map((t) => <button key={t.id} type="button" className={tone === t.id ? 'is-on' : ''} onClick={() => setTone(t.id)}>{t.label}</button>)}</div>
      <div className="bs-k">ΣΧΗΜΑ & ΥΦΟΣ ΠΕΛΜΑΤΟΣ</div>
      <div className="bs-chips">{SCAN_STYLES.map((t) => <button key={t.id} type="button" className={style === t.id ? 'is-on' : ''} onClick={() => setStyle(t.id)}>{t.label}</button>)}</div>
      {list.length > 0 && (
        <>
          <div className="bs-k bs-k--gold">ΠΡΟΤΑΣΕΙΣ ΜΕ ΔΩΡΟ</div>
          <div className="bs-rail">
            {list.map((x) => (
              <button key={x.id} type="button" className={`bs-item${pick === x.id ? ' is-on' : ''}`} onClick={() => setPick(x.id)}>
                {movieArt(`scan_${x.id}`) ? <img src={movieArt(`scan_${x.id}`)} alt="" /> : <span className="bs-item__ph">👠</span>}
                <b>{x.name}</b>
                <em>{x.match}% ταίριασμα</em>
                <i>🏆 {x.giftText}</i>
                <small>{x.shoe}</small>
              </button>
            ))}
          </div>
          {chosen && <p className="bs-note">👗 Με τι να έρθεις: <b>{chosen.dress}</b></p>}
          <button type="button" className="bs-go" disabled={!chosen} onClick={send}>[ ΕΠΙΛΟΓΗ & ΔΩΡΟ{chosen ? ` · ${chosen.giftText}` : ''} ]</button>
          {(sent || mine) && <p className="bs-note">{local ? '✅ Η επιλογή σου κρατήθηκε. Μόλις μπεις στη βραδιά με αυτό το κινητό, πηγαίνει μόνη της στη διοργάνωση. Το δώρο το παίρνεις όταν έρθεις με αυτά.' : '✅ Η επιλογή σου στάλθηκε στο Tablet. Το δώρο το παίρνεις όταν έρθεις με αυτά.'}</p>}
        </>
      )}
    </div>
  );
}
