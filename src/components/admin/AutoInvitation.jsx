import React, { useEffect, useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';
import { movieArt } from '@/lib/movieArt';

// 19.0.0 · ΑΥΤΟΜΑΤΗ ΠΡΟΣΚΛΗΣΗ: γράφεις ημερομηνία, ώρα, μέρος και ονόματα → βγαίνει έτοιμη αφίσα-πρόσκληση
// (1080×1350, για κινητό/Instagram/Viber) για ΚΑΘΕ καλεσμένη, με το όνομά της, QR και λινκ. Όλα γίνονται εδώ, στη συσκευή.
const load = (src) => new Promise((resolve) => { if (!src) return resolve(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = src; });
const KEY = 'dot_auto_invite_v1';

function cover(g, img, W, H) {
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * k; const h = img.naturalHeight * k;
  g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}
function wrap(g, text, x, y, maxW, lh) {
  const words = String(text || '').split(/\s+/); let line = ''; let yy = y;
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) g.fillText(line, x, yy);
  return yy;
}

export async function makeInvitation({ name, when, where, note, link, bg }) {
  const W = 1080; const H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const photo = await load(bg);
  if (photo) cover(g, photo, W, H); else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1b1233'); gr.addColorStop(1, '#05030a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(8,5,16,.78)'); shade.addColorStop(0.55, 'rgba(8,5,16,.45)'); shade.addColorStop(1, 'rgba(8,5,16,.92)');
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  // χρυσή κορνίζα
  g.strokeStyle = '#E8C26B'; g.lineWidth = 6; g.strokeRect(34, 34, W - 68, H - 68);
  g.strokeStyle = 'rgba(232,194,107,.45)'; g.lineWidth = 2; g.strokeRect(50, 50, W - 100, H - 100);
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 26px system-ui, sans-serif'; g.fillText('Π Ρ Ο Σ Κ Λ Η Σ Η', W / 2, 130);
  const gold = g.createLinearGradient(W / 2 - 380, 0, W / 2 + 380, 0);
  gold.addColorStop(0, '#B8892B'); gold.addColorStop(0.5, '#FFF1C4'); gold.addColorStop(1, '#B8892B');
  g.fillStyle = gold; g.font = '900 92px Georgia, serif'; g.fillText('DEAL OF', W / 2, 250); g.fillText('TEMPATIONS', W / 2, 350);
  g.fillStyle = '#F7E3A8'; g.font = 'italic 600 40px Georgia, serif'; g.fillText(`Αγαπητή ${name},`, W / 2, 470);
  g.fillStyle = '#fff'; g.font = '500 32px system-ui, sans-serif';
  let y = wrap(g, note || 'είσαι καλεσμένη σε μια ιδιωτική βραδιά-παιχνίδι γεμάτη εκπλήξεις, προκλήσεις και γέλιο.', W / 2, 530, W - 220, 44);
  y += 80;
  g.fillStyle = '#E8C26B'; g.font = '800 26px system-ui, sans-serif'; g.fillText('Π Ο Τ Ε', W / 2, y);
  g.fillStyle = '#fff'; g.font = '800 44px system-ui, sans-serif'; y = wrap(g, when || '—', W / 2, y + 56, W - 200, 52);
  if (where) { y += 64; g.fillStyle = '#E8C26B'; g.font = '800 26px system-ui, sans-serif'; g.fillText('Π Ο Υ', W / 2, y); g.fillStyle = '#fff'; g.font = '700 38px system-ui, sans-serif'; y = wrap(g, where, W / 2, y + 52, W - 200, 46); }
  if (link) {
    const svg = renderToStaticMarkup(<QRCodeSVG value={link} size={240} level="M" bgColor="#ffffff" fgColor="#0b0812" includeMargin />);
    const qr = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    if (qr) { g.fillStyle = '#fff'; g.fillRect(W / 2 - 128, H - 360, 256, 256); g.drawImage(qr, W / 2 - 120, H - 352, 240, 240); }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '600 24px system-ui, sans-serif'; g.fillText(link.replace(/^https?:\/\//, ''), W / 2, H - 70, W - 160);
  }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 20px system-ui, sans-serif'; g.fillText('18+ · Ιδιωτική εκδήλωση', W / 2, H - 395);
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/jpeg', 0.92));
}

export default function AutoInvitation() {
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }, []);
  const [when, setWhen] = useState(saved.when || '');
  const [where, setWhere] = useState(saved.where || '');
  const [note, setNote] = useState(saved.note || '');
  const [link, setLink] = useState(saved.link || `${window.location.origin}/site`);
  const [names, setNames] = useState(saved.names || '');
  const [cards, setCards] = useState([]); // { name, url, blob }
  const [busy, setBusy] = useState(false);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ when, where, note, link, names })); } catch { /* */ } }, [when, where, note, link, names]);
  useEffect(() => () => cards.forEach((c) => URL.revokeObjectURL(c.url)), [cards]);
  const list = names.split(/\n|,/).map((x) => x.trim()).filter(Boolean).slice(0, 40);
  const make = async () => {
    setBusy(true);
    const bg = movieArt('invite_poster_bg') || movieArt('vip_invitation') || movieArt('site_hero');
    const out = [];
    for (const name of list) { const blob = await makeInvitation({ name, when, where, note, link, bg }); if (blob) out.push({ name, blob, url: URL.createObjectURL(blob) }); }
    setCards(out); setBusy(false);
  };
  const file = (c) => new File([c.blob], `Πρόσκληση-${c.name}.jpg`, { type: 'image/jpeg' });
  const share = async (c) => {
    try { await navigator.share({ files: [file(c)], title: 'Πρόσκληση — DEAL OF TEMPATIONS', text: `${c.name}, σε περιμένουμε! ${link}` }); }
    catch { const a = document.createElement('a'); a.href = c.url; a.download = `Πρόσκληση-${c.name}.jpg`; a.click(); }
  };
  const input = 'w-full rounded-xl bg-black/30 px-3 py-2 text-[15px] text-white ring-1 ring-white/15';
  return (
    <div className="space-y-4 text-white">
      <div>
        <h2 className="text-xl font-black">✉️ Αυτόματη πρόσκληση</h2>
        <p className="text-sm opacity-70">Γράψε τα στοιχεία μία φορά και τα ονόματα — βγαίνει έτοιμη αφίσα για κάθε καλεσμένη, με το όνομά της, QR και λινκ.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm"><span>📅 Ημερομηνία & ώρα</span><input className={input} value={when} onChange={(e) => setWhen(e.target.value)} placeholder="π.χ. Σάββατο 20 Δεκεμβρίου, 21:00" /></label>
        <label className="space-y-1 text-sm"><span>📍 Μέρος</span><input className={input} value={where} onChange={(e) => setWhere(e.target.value)} placeholder="π.χ. Η σουίτα — Γλυφάδα" /></label>
        <label className="space-y-1 text-sm md:col-span-2"><span>💬 Μήνυμα (προαιρετικό)</span><input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="είσαι καλεσμένη σε μια ιδιωτική βραδιά-παιχνίδι…" /></label>
        <label className="space-y-1 text-sm md:col-span-2"><span>🔗 Λινκ (μπαίνει και ως QR)</span><input className={input} value={link} onChange={(e) => setLink(e.target.value)} /></label>
        <label className="space-y-1 text-sm md:col-span-2"><span>👭 Ονόματα (ένα σε κάθε γραμμή)</span><textarea className={`${input} min-h-[120px]`} value={names} onChange={(e) => setNames(e.target.value)} placeholder={'Μαρία\nΕλένη\nΚατερίνα'} /></label>
      </div>
      <button type="button" disabled={busy || !list.length || !when} onClick={make} className="h-12 rounded-full px-6 font-black text-black disabled:opacity-50" style={{ background: 'linear-gradient(180deg,#FFF1C4,#E8C26B 55%,#B8892B)' }}>
        {busy ? 'Φτιάχνω…' : `✨ Φτιάξε ${list.length || ''} προσκλήσεις`}
      </button>
      {!movieArt('invite_poster_bg') && <p className="text-xs opacity-60">Συμβουλή: ανέβασε τη φωτογραφία «invite_poster_bg.jpg» για το δικό της φόντο (μέχρι τότε μπαίνει άλλη φωτογραφία της σουίτας).</p>}
      {cards.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {cards.map((c) => (
            <div key={c.name} className="space-y-2 rounded-2xl bg-white/5 p-2">
              <img src={c.url} alt={`Πρόσκληση ${c.name}`} className="w-full rounded-xl" />
              <div className="flex gap-2">
                <button type="button" onClick={() => share(c)} className="flex-1 rounded-full bg-[#E8C26B] px-3 py-2 text-xs font-black text-black">📤 Αποστολή</button>
                <a href={c.url} download={`Πρόσκληση-${c.name}.jpg`} className="rounded-full bg-white/15 px-3 py-2 text-xs font-black">⬇</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
