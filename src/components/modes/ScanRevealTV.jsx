import React from 'react';
import { StudioCanvas } from '@/components/modes/StudioKit';
import { scanList } from '@/lib/scan';
import { scanById } from '@/data/scanCatalog';
import { movieArt } from '@/lib/movieArt';

// 5.0 · 👣 «Style & Welcome Reveal» στην TV: μόνο αποτελέσματα και δώρα — ΠΟΤΕ οι φωτογραφίες των ποδιών.
const CSS = `
.sr{position:absolute;inset:0;padding:60px 70px;color:#fff;font-family:"Helvetica Neue",Arial,sans-serif;background:radial-gradient(80% 70% at 50% 30%,#2b1d4a,var(--pg-0b0814,#0b0814) 75%)}
.sr h1{margin:0;text-align:center;font:900 64px "Arial Black",Arial;color:var(--pg-e8c26b,#E8C26B);letter-spacing:.06em}
.sr h2{margin:6px 0 34px;text-align:center;font-size:30px;font-weight:700;color:rgba(255,255,255,.7);letter-spacing:.2em}
.sr__g{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:24px}
.sr__c{display:grid;grid-template-columns:150px 1fr;gap:18px;align-items:center;padding:16px;border-radius:22px;background:rgba(20,14,34,.85);border:2px solid rgba(232,194,107,.5);box-shadow:0 0 30px rgba(124,58,237,.25);animation:srin .7s both}
.sr__c img,.sr__c .ph{width:150px;height:110px;border-radius:14px;object-fit:cover;background:#2a2340;display:grid;place-items:center;font-size:54px}
.sr__c b{display:block;font-size:34px}.sr__c span{display:block;font-size:24px;color:var(--pg-5eead4,#5eead4);font-weight:800}.sr__c i{display:block;margin-top:4px;font-style:normal;font-size:22px;color:#ffd58a;font-weight:800}
@keyframes srin{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
`;
export default function ScanRevealTV({ cg, nameOf }) {
  const list = scanList(cg);
  return (
    <StudioCanvas>
      <style>{CSS}</style>
      <div className="sr" style={movieArt('bg_tv_style') ? { backgroundImage: `linear-gradient(rgba(11,8,20,.72), rgba(11,8,20,.82)), url("${movieArt('bg_tv_style')}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        <h1>👣 STYLE &amp; WELCOME REVEAL</h1>
        <h2>ΜΕ ΤΙ ΗΡΘΕ Η ΚΑΘΕΜΙΑ ΑΠΟΨΕ</h2>
        <div className="sr__g">
          {list.map((s, i) => {
            const it = scanById(s.pick);
            if (!it) return null;
            return (
              <div key={s.pid} className="sr__c" style={{ animationDelay: `${i * 0.35}s` }}>
                {movieArt(`scan_${it.id}`) ? <img src={movieArt(`scan_${it.id}`)} alt="" /> : <div className="ph">👠</div>}
                <div><b>{String(nameOf(s.pid)).toLocaleUpperCase('el')}</b><span>{it.name}</span><i>{s.claimed ? `🎁 ${it.giftText}` : '⏳ Δώρο μόλις επιβεβαιωθεί'}</i></div>
              </div>
            );
          })}
        </div>
      </div>
    </StudioCanvas>
  );
}
