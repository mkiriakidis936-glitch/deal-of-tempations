import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { SCREENS, loadPresence } from '@/lib/screens';
import { movieArt } from '@/lib/movieArt'; // 11.1.0

// 11.0.0 · 🔌 Οδηγός σύνδεσης συσκευών: ένα QR για κάθε οθόνη και «συνδέθηκε ✓» μόλις ανοίξει.
// Οι σύνδεσμοι είναι χωρίς κωδικό: κάθε οθόνη ακολουθεί μόνη της τη ζωντανή βραδιά (ή την πρόβα στην τηλεόραση).
const ORDER = ['tv', 'tv2', 'tv3', 'tablet', 'host', 'control', 'play'];
const ONLINE_MS = 30_000;
export default function DeviceSetup() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    const load = () => loadPresence().then((d) => { if (alive) { setList(d.screens || []); setErr(''); } }).catch((e) => alive && setErr(e?.message || 'Δεν φορτώθηκε.'));
    load();
    const t = setInterval(load, 5000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const screens = ORDER.map((id) => SCREENS.find((s) => s.id === id)).filter(Boolean);
  const on = (id) => (list || []).filter((x) => x.screen === id && Date.now() - (x.seenAt || 0) <= ONLINE_MS);
  const ready = screens.filter((s) => s.id !== 'play' && on(s.id).length).length;
  return (
    <div className="a2-page">
      <section className="dvs">
        <header><h3>🔌 ΣΥΝΔΕΣΗ ΣΥΣΚΕΥΩΝ</h3><span className={`dvs__sum${ready === screens.length - 1 ? ' is-ok' : ''}`}>{ready}/{screens.length - 1} οθόνες συνδεδεμένες</span></header>
        <p className="a2-muted">Σκάναρε το QR με την κάμερα της συσκευής (ή άνοιξε τον σύνδεσμο). Μόλις ανοίξει, η κάρτα γίνεται πράσινη «συνδέθηκε ✓». Ενημερώνεται κάθε 5″.</p>
        {err && <p className="a2-muted">{err}</p>}
        <div className="dvs__grid">
          {screens.map((s) => {
            const n = on(s.id);
            const url = `${origin}${s.path}`;
            return (
              <article key={s.id} className={`dvs__c${n.length ? ' is-on' : ''}`}>
                {movieArt(`dev_${s.id}`) && <img className="dvs__img" src={movieArt(`dev_${s.id}`)} alt="" />}
                <div className="dvs__h"><span>{s.icon}</span><b>{s.label}</b></div>
                <div className="dvs__qr"><QRCodeSVG value={url} size={150} level="M" includeMargin /></div>
                <a href={url} target="_blank" rel="noreferrer" className="dvs__u">{s.path}</a>
                <div className="dvs__st">{list == null ? '…' : n.length ? `✓ συνδέθηκε${n.length > 1 ? ` · ${n.length} συσκευές` : ''}${n[0]?.w ? ` · ${n[0].w}×${n[0].h}` : ''}` : s.id === 'play' ? 'ανοίγουν οι παίκτριες με το QR της TV' : '○ δεν έχει ανοίξει'}</div>
                <small>{s.desc}</small>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
