import React from 'react';
import { phoneArt, tvArtOf } from '@/lib/movieArt';
import { BACH_PALETTE, PASS_POINTS } from '@/data/bachelorette';
import * as B from '@/lib/bacheloretteEngine';

// 24.0.0 · Bachelorette Edition — κοινά κομμάτια και το «skin» (μόνο μέσα σε .bach-skin· τίποτα έξω δεν αλλάζει).
// Το δυναμικό χρώμα της παρέας μπαίνει ως --bach-accent στο ίδιο στοιχείο.
export const BACH_CSS = `
.bach-skin{--bach-accent:${BACH_PALETTE.gold};--ui-gold:var(--bach-accent);--ui-gold-hi:${BACH_PALETTE.champagne};--ui-gold-soft:color-mix(in srgb,var(--bach-accent) 18%,transparent);position:relative}
.bach-veil{position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(120% 70% at 50% -10%,color-mix(in srgb,var(--bach-accent) 14%,transparent),transparent 60%),var(--one-stage)}
.bach-card{position:relative;border-radius:22px;padding:16px;background:var(--one-glass);box-shadow:0 0 0 1px var(--one-hair),inset 0 0 0 1px color-mix(in srgb,var(--bach-accent) 18%,transparent),0 20px 48px -18px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,240,210,.14);color:var(--one-cream)}
.bach-card--live{background:var(--one-glass-gold);box-shadow:0 0 0 1.5px var(--bach-accent),0 0 32px -6px color-mix(in srgb,var(--bach-accent) 45%,transparent),inset 0 1px 0 rgba(255,240,210,.2)}
.bach-kicker{font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--bach-accent)}
.bach-title{font-family:var(--one-font-display);font-weight:700;letter-spacing:-.005em;background:var(--one-gold-text);-webkit-background-clip:text;background-clip:text;color:transparent}
.bach-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;background:rgba(255,240,210,.07);box-shadow:inset 0 0 0 1px var(--one-hair)}
.bach-bride{color:${BACH_PALETTE.champagne};text-shadow:0 0 14px ${BACH_PALETTE.champagne}66}
.bach-bride-ring{box-shadow:0 0 0 2px ${BACH_PALETTE.champagne},0 0 18px ${BACH_PALETTE.rose}88!important}
.bach-btn{min-height:48px;border-radius:999px;padding:0 18px;font-family:var(--one-font);font-weight:800;font-size:15px;color:#1A1006;background:linear-gradient(180deg,#FBE9B8 0%,var(--pg-e8c26b,#E8C26B) 55%,#B88A35 100%);box-shadow:0 0 0 1px rgba(255,236,190,.55),inset 0 1px 0 rgba(255,255,255,.55),0 10px 24px -10px rgba(232,194,107,.65);transition:transform .16s var(--one-ease),filter .16s}
.bach-btn:active:not(:disabled){transform:scale(.965);filter:brightness(.94)}
.bach-btn:disabled{opacity:.45}
.bach-btn--ghost{background:rgba(255,240,210,.07);color:var(--one-cream);box-shadow:inset 0 0 0 1px var(--one-hair)}
.bach-btn--stop{background:${BACH_PALETTE.stop};color:#fff}
.bach-btn--pass{background:${BACH_PALETTE.pass};color:#1b0b14}
.bach-btn--veto{background:${BACH_PALETTE.veto};color:#fff}
.bach-btn--ok{background:linear-gradient(180deg,#9EF0BC,#5CD68F);color:#0f2a17}
.bach-btn--no{background:linear-gradient(180deg,#D94A75,#A0244E);color:#fff}
.bach-grid{display:grid;gap:10px}
.bach-meter{position:relative;height:10px;border-radius:999px;background:rgba(255,240,210,.08);overflow:hidden;box-shadow:inset 0 0 0 1px var(--one-hair)}
.bach-meter>i{position:absolute;inset:0 auto 0 0;border-radius:999px;background:linear-gradient(90deg,${BACH_PALETTE.mission},var(--bach-accent))}
.bach-ring{animation:bachRing 3s ease-in-out infinite;display:inline-block}
@keyframes bachRing{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-6px) rotate(6deg)}}
.bach-spark{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.bach-spark i{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:${BACH_PALETTE.champagne};box-shadow:0 0 12px 4px ${BACH_PALETTE.champagne};animation:bachSpark 2.4s linear infinite}
@keyframes bachSpark{0%{transform:translateY(0) scale(1);opacity:1}100%{transform:translateY(-110vh) scale(.3);opacity:0}}
.bach-skin select,.bach-skin input{max-width:100%;min-height:44px}
@media(max-width:760px){.bach-skin select,.bach-skin input:not([type=checkbox]){font-size:16px}}
.bach-wheel{transition:transform 6s cubic-bezier(.12,.75,.12,1)}
`;

// Εικόνα από τη Βιβλιοθήκη Πολυμέσων ή, αν λείπει, μεγάλο emoji στο χρώμα της παρέας (καμία οθόνη δεν μένει άδεια).
export function BachArt({ slot, icon = '👰', className = '', style }) {
  // 32.9.5 · TV / TV 2: πρώτα η φωτογραφία 16:9 (<θέση>_16x9), αλλιώς του κινητού
  const onTv = typeof location !== 'undefined' && /^\/tv2?(\/|$)/.test(location.pathname);
  const src = slot ? (onTv ? tvArtOf(slot) : phoneArt(slot)) : '';
  if (src) return <img src={src} alt="" className={`object-cover ${className}`} style={style} />;
  return (
    <div aria-hidden="true" className={`flex items-center justify-center ${className}`} style={{ background: `radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--bach-accent) 35%, transparent), ${BACH_PALETTE.night})`, ...style }}>
      <span style={{ fontSize: '3.2em' }}>{icon}</span>
    </div>
  );
}

export const accentStyle = (cg) => ({ '--bach-accent': cg?.bach?.color || BACH_PALETTE.gold });

// «Αποστολές Νύφης: X/10»
export function MissionsMeter({ cg, big = false }) {
  const m = cg?.bach?.missions || { done: 0, target: 10 };
  const pct = Math.min(100, Math.round((m.done / Math.max(1, m.target)) * 100));
  return (
    <div className={big ? 'space-y-2' : 'space-y-1'}>
      <div className={`flex items-center justify-between font-bold ${big ? 'text-xl' : 'text-sm'}`}>
        <span>👑 Αποστολές Νύφης</span><span className="tabular-nums">{m.done}/{m.target}</span>
      </div>
      <div className="bach-meter" style={big ? { height: 16 } : undefined}><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function WeddingCountdown({ cg, className = '' }) {
  const d = B.daysToWedding(cg);
  if (d == null) return null;
  const text = d > 1 ? `${d} μέρες ως τον γάμο` : d === 1 ? 'Αύριο ο γάμος!' : d === 0 ? 'Σήμερα ο γάμος!' : 'Ο γάμος έγινε 💍';
  return <span className={`bach-chip ${className}`}><span className="bach-ring">💍</span> {text}</span>;
}

// Όνομα με 👑 για τη νύφη και 💐 για την «Κουμπάρα της βραδιάς» — σε όλες τις λίστες.
export function BachName({ cg, pid, name }) {
  const bride = B.isBride(cg, pid);
  const kum = B.isKumparaNight(cg, pid);
  return <span className={bride ? 'bach-bride font-black' : ''}>{bride ? '👑 ' : kum ? '💐 ' : ''}{name}</span>;
}

// Σήματα ασφαλείας (πάντα ορατά): ΣΤΟΠ · ΠΑΣΟ (−2) · Βέτο · Χωρίς αλκοόλ
export function SafetyLegend({ compact = false }) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${compact ? 'text-[11px]' : 'text-xs'}`}>
      <span className="bach-chip" style={{ background: `${BACH_PALETTE.stop}33` }}>🛑 ΣΤΟΠ = όλα σταματούν</span>
      <span className="bach-chip" style={{ background: `${BACH_PALETTE.pass}33` }}>⏭ ΠΑΣΟ = −{PASS_POINTS}</span>
      <span className="bach-chip" style={{ background: `${BACH_PALETTE.veto}33` }}>🔄 Βέτο νύφης ×1</span>
      <span className="bach-chip">🧃 Πάντα και χωρίς αλκοόλ</span>
    </div>
  );
}

export const fmtSecs = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
export const deltaText = (d = {}) => [d.points ? `${d.points > 0 ? '+' : ''}${d.points} πόντοι` : '', d.loot ? `${d.loot > 0 ? '+' : ''}${d.loot} Λεία` : '', d.tokens ? `+${d.tokens} Token` : ''].filter(Boolean).join(' · ');
