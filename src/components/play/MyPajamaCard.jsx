import React from 'react';

export default function MyPajamaCard({ pj = {}, me }) {
  if (!me) return null;
  const isSab = pj.saboteurId === me.id;
  const team = pj.teams?.[me.id];
  const order = pj.secretOrder;
  if (!isSab && !team) return null;

  return (
    <div className={`comic-panel p-3 ${isSab ? 'bg-[#14070f]/80 border-[#ff5cc4]/60' : 'bg-secondary'}`}>
      <div className="text-[10px] uppercase tracking-widest text-foreground/60">Η κάρτα μου</div>
      {team && (
        <div className="text-sm text-foreground mt-1">
          Ομάδα <b className="text-primary">{team}</b>
        </div>
      )}
      {isSab && (
        <div className="space-y-1 mt-1">
          <div className="font-heading text-base text-[#ffc2e6]">😈 ΜΥΣΤΙΚΗ ΣΑΜΠΟΤΕΡ</div>
          <div className="text-xs text-[#ffe0f2]/85">Μην το πεις σε καμία. Ένα σαμποτάζ ανά γύρο.</div>
          {order && !pj.secretOrderDone && (
            <div className="rounded bg-[#2a0b1d]/50 px-2 py-1 text-xs text-[#ffe0f2]">
              🔒 {order.icon} {order.title} · +{order.points || 3}
            </div>
          )}
          {pj.secretOrderDone && <div className="text-xs text-emerald-300">✓ Κρυφή εντολή ολοκληρώθηκε.</div>}
        </div>
      )}
    </div>
  );
}