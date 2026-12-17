import React, { useState } from 'react';
import * as E from '@/lib/campaignEngine';
import { VIP_WANTS, VIP_BADGE, VIP_REFUSE_PENALTY } from '@/data/vipContent';

// 29.0.0 · 💎 VIP βραδιά (Tablet): τι θέλει ΟΠΩΣΔΗΠΟΤΕ κάθε κοπέλα από τη VIP φόρμα και τα μυστικά της για τις άλλες.
// Τα μυστικά δεν φαίνονται ποτέ στην TV με όνομα: «🗣️ Ως Ποια το είπε;» τα βάζει στην κάρτα ως δήλωση.
const wantOf = (id) => VIP_WANTS.find((w) => w.id === id);
export default function VipPanel({ cg, players = [], up, onPrompt }) {
  const [open, setOpen] = useState(false);
  const vips = players.filter((p) => p.vipProfile?.vip29);
  return (
    <div className="vg-panel rounded-[22px] p-3" style={{ background: 'linear-gradient(135deg,#1a1208,#0b0906)', border: '1px solid rgba(232,194,107,.55)' }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">{VIP_BADGE} · {cg.vip ? 'η βραδιά είναι VIP' : `${vips.length} VIP προσκεκλημένες`}</span>
        <span className="text-xs opacity-70">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm">
          {!cg.vip && <button type="button" className="h-11 w-full rounded-full bg-gradient-to-r from-[color:var(--pg-f7e3a8,#F7E3A8)] to-[color:var(--pg-b8892b,#B8892B)] font-black text-black" onClick={() => up((c) => E.setVip(c, true))}>💎 Κάνε τη βραδιά VIP (Εναλλακτική −{VIP_REFUSE_PENALTY} · έντονες ποινές πρώτες)</button>}
          {!vips.length && <p className="opacity-70">Καμία παίκτρια δεν ήρθε από VIP πρόσκληση.</p>}
          {vips.map((p) => {
            const v = p.vipProfile;
            return (
              <div key={p.id} className="rounded-2xl bg-black/30 p-3">
                <div className="font-bold">{p.name}{v.safeWord ? <span className="ml-2 text-xs opacity-60">🛑 λέξη ΣΤΟΠ: <b>{v.safeWord}</b></span> : null}</div>
                <div className="mt-1 text-xs opacity-70">Θέλει ΟΠΩΣΔΗΠΟΤΕ:</div>
                <div className="mt-1 flex flex-wrap gap-1.5">{(v.wants || []).map((id) => wantOf(id)).filter(Boolean).map((w) => <span key={w.id} className="rounded-full bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_20%,transparent)] px-2 py-0.5 text-xs">{w.icon} {w.label}</span>)}{!(v.wants || []).length && <span className="text-xs opacity-60">—</span>}</div>
                {v.wantsText && <p className="mt-1 text-xs italic opacity-85">«{v.wantsText}»</p>}
                {(v.secrets || []).length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="text-xs opacity-70">🤫 Μυστικά για τις άλλες (μόνο εσύ τα βλέπεις):</div>
                    {v.secrets.map((t, i) => (
                      <div key={i} className="flex items-start justify-between gap-2 rounded-xl bg-black/30 px-2 py-1.5 text-xs">
                        <span className="min-w-0">{t}</span>
                        {onPrompt && <button type="button" className="ui-btn ui-btn--sm shrink-0" onClick={() => onPrompt(t)}>🗣️ Ως «Ποια το είπε;»</button>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
