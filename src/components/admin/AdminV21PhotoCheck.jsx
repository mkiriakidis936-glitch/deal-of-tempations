import React, { useMemo, useState } from 'react';
import { V21_PHOTOS } from '@/data/modes/v21Media';
import { MODE_MEDIA } from '@/data/brandArt';

// 21.1.0 · Έλεγχος φωτογραφιών v21: κάθε θέμα (Ξεκίνημα, σενάρια, παιχνίδια, ήπειροι, ψηφιακά, κάρτες, φινάλε)
// με μικρογραφία κινητού/Tablet και TV 16:9 — ✓ ανέβηκε / ✗ λείπει. Διαβάζει τις αποθηκευμένες ρυθμίσεις (ov) και τις ενσωματωμένες.
const urlFrom = (ov, id) => {
  const saved = ov?.modeMedia?.deal_movie?.sections;
  const hit = Array.isArray(saved) ? saved.find((s) => s?.id === id) : null;
  if (hit && typeof hit.image === 'string') return hit.image;
  return MODE_MEDIA.deal_movie?.sections?.find((s) => s.id === id)?.image || '';
};

function Thumb({ url, wide, label }) {
  return (
    <div className="text-center">
      <div className={`${wide ? 'h-14 w-24' : 'h-14 w-9'} overflow-hidden rounded-lg border ${url ? 'border-emerald-500/60' : 'border-red-500/60 bg-red-500/10'} bg-black/30`}>
        {url ? <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-lg text-red-400">✗</div>}
      </div>
      <div className={`mt-0.5 text-[10px] font-bold ${url ? 'text-emerald-400' : 'text-red-400'}`}>{url ? '✓' : '✗'} {label}</div>
    </div>
  );
}

export default function AdminV21PhotoCheck({ ov = {} }) {
  const [onlyMissing, setOnlyMissing] = useState(false);
  const rows = useMemo(() => V21_PHOTOS.map(([group, slot, title, where]) => ({ group, slot, title, where, phone: urlFrom(ov, slot), tv: urlFrom(ov, `${slot}_tv`) })), [ov]);
  const groups = [...new Set(rows.map((r) => r.group))];
  const full = rows.filter((r) => r.phone && r.tv).length;
  const files = rows.reduce((n, r) => n + (r.phone ? 1 : 0) + (r.tv ? 1 : 0), 0);
  return (
    <details className="rounded-2xl border border-border bg-card p-4" open>
      <summary className="cursor-pointer text-base font-black">🆕 Έλεγχος φωτογραφιών v21 · {full}/{rows.length} θέματα πλήρη · {files}/{rows.length * 2} αρχεία</summary>
      <p className="mt-2 text-xs text-foreground/60">Κάθε θέμα έχει 2 αρχεία: <b>όνομα.jpg</b> (κινητό & Tablet) και <b>όνομα_16x9.jpg</b> (TV). Αν λείπει η TV, η TV δείχνει την κάθετη. Ανέβασμα: στη λίστα από κάτω, ομάδα «🆕 v21 · …», ή με «Αυτόματη σύνδεση» με το σωστό όνομα αρχείου.</p>
      <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} /> Μόνο όσα λείπουν</label>
      <div className="mt-3 space-y-3">
        {groups.map((g) => {
          const list = rows.filter((r) => r.group === g && (!onlyMissing || !r.phone || !r.tv));
          if (!list.length) return null;
          const ok = rows.filter((r) => r.group === g && r.phone && r.tv).length;
          const all = rows.filter((r) => r.group === g).length;
          return (
            <div key={g}>
              <div className={`text-xs font-black tracking-widest ${ok === all ? 'text-emerald-400' : 'text-amber-300'}`}>{g} · {ok}/{all}</div>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {list.map((r) => (
                  <div key={r.slot} className="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-2">
                    <Thumb url={r.phone} label="κινητό" />
                    <Thumb url={r.tv} wide label="TV" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold leading-tight">{r.title}</div>
                      <div className="truncate font-mono text-[10px] text-foreground/50">{r.slot}.jpg · {r.slot}_16x9.jpg</div>
                      <div className="text-[11px] text-foreground/60">{r.where}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </details>
  );
}
