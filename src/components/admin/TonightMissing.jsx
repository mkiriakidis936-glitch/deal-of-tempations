import React, { useState } from 'react';

// 13.4.0 · Admin → «Έτοιμο για βραδιά»: ποια media λείπουν, με το ΑΚΡΙΒΕΣ όνομα αρχείου, αντιγραφή λίστας και άνοιγμα του Χάρτη.
const NEED = { required: 'υποχρεωτικό', recommended: 'προτεινόμενο' };

export default function TonightMissing({ media = null, onNavigate = () => {} }) {
  const [copied, setCopied] = useState(false);
  if (!media) return null;
  const list = Array.isArray(media.missing) ? media.missing : [];
  const text = list.map((m) => `${m.filename || m.label}  —  ${m.label} (${NEED[m.need] || (m.status === 'broken' ? 'χαλασμένο' : m.need)})`).join('\n');
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* χωρίς πρόχειρο */ } };
  return (
    <section className="adm-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="adm-card-title">Τι λείπει για απόψε</div>
          <p className="text-xs text-[#e5c76b]/70">{list.length ? `${list.length} θέσεις media θέλουν προσοχή (υποχρεωτικές, προτεινόμενες ή χαλασμένες).` : 'Δεν λείπει τίποτα υποχρεωτικό ή προτεινόμενο.'}</p>
        </div>
        <div className="flex gap-2">
          {list.length > 0 && <button type="button" onClick={copy} className="adm-btn">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή λίστας'}</button>}
          <button type="button" onClick={() => onNavigate('media')} className="adm-btn">🧭 Άνοιγμα Χάρτη</button>
        </div>
      </div>
      {list.length > 0 && (
        <ul className="max-h-72 space-y-1 overflow-auto text-sm">
          {list.slice(0, 40).map((m, i) => (
            <li key={`${m.filename}-${i}`} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/5 py-1 last:border-0">
              <span className="min-w-0"><b>{m.label}</b>{m.group ? <span className="text-white/45"> · {m.group}</span> : null}</span>
              <code className="text-xs text-[#9BE2FF]">{m.filename || '—'}</code>
            </li>
          ))}
          {list.length > 40 && <li className="py-1 text-xs text-white/55">… και άλλες {list.length - 40}. Η πλήρης λίστα είναι στον Χάρτη.</li>}
        </ul>
      )}
    </section>
  );
}
