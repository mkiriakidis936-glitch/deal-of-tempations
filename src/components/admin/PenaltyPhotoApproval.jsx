import React, { useState } from 'react';
import { MODE_MEDIA } from '@/data/brandArt';
import { TRIAL_PHOTO_WRONG, TRIAL_TV_FROM_MOBILE, TRIAL_MECH, WHEEL_PHOTO } from '@/data/modes/movieMedia';
import { trialOf } from '@/data/modes/campaignContent';
import FocalEditor from '@/components/admin/FocalEditor';

// 16.3.0 · Φωτογραφίες ποινών «σε αναμονή»: δεν εμφανίζονται στη βραδιά μέχρι ο Admin να ανεβάσει τη σωστή
// φωτογραφία (κοπέλα με τις χειροπέδες / το σχοινί πάνω της, όπως λέει η ποινή) και να πατήσει «Δείχνει σωστά».
const slotUrl = (id) => MODE_MEDIA.deal_movie?.sections?.find((s) => s.id === id)?.image || '';

export default function PenaltyPhotoApproval({ ov = {}, busy = false, onSave }) {
  const [saving, setSaving] = useState('');
  const ok = new Set(Array.isArray(ov.trialPhotoOk) ? ov.trialPhotoOk : []);
  // πρώτα όσες δεν έχουν καμία σωστή φωτογραφία, μετά όσες έχουν μόνο του κινητού (η TV δείχνει του κινητού)
  const ids = [...TRIAL_PHOTO_WRONG, ...[...TRIAL_TV_FROM_MOBILE].filter((t) => !TRIAL_PHOTO_WRONG.has(t))];
  const toggle = async (id) => {
    const next = new Set(ok);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSaving(id);
    try { await onSave({ ...ov, trialPhotoOk: [...next] }); } finally { setSaving(''); }
  };
  return (
    <section className="rounded-3xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[color:var(--pg-17140c,#17140C)] p-4 text-white">
      <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">Φωτογραφίες ποινών · έλεγχος</div>
      <h3 className="mt-1 text-lg font-bold">Εμφανίζονται μόνο όταν δείχνουν ακριβώς την ποινή</h3>
      <p className="mt-1 text-sm text-white/70">Ανέβασε τη σωστή φωτογραφία στη θέση της (κινητό και TV 16:9) και πάτα «Δείχνει σωστά». Μέχρι τότε η βραδιά δείχνει μόνο το κείμενο της ποινής, όχι λάθος φωτογραφία.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {ids.map((id) => {
          const t = trialOf(id);
          const mob = slotUrl(`mech_${id}`);
          const tv = slotUrl(`mech_${id}_tv`);
          const on = ok.has(id);
          return (
            <div key={id} className={`rounded-2xl p-3 ${on ? 'bg-[color:var(--a2-panel-2)]' : 'bg-black/40'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{t?.icon} {t?.title || id}</div>
                  <div className="truncate text-[11px] text-white/50">{TRIAL_MECH[id]}.jpg · {TRIAL_MECH[id]}_16x9.jpg</div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${on ? 'bg-[#30D158] text-black' : 'bg-[#FF9F0A] text-black'}`}>{on ? 'Εμφανίζεται' : TRIAL_PHOTO_WRONG.has(id) ? 'Σε αναμονή' : 'TV: του κινητού'}</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[['Κινητό', mob], ['TV', tv]].map(([l, u]) => (
                  <div key={l} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black/60">
                    {u ? <img src={u} alt="" className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-xs text-white/40">Δεν έχει ανέβει</div>}
                    <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 text-[10px]">{l}</span>
                  </div>
                ))}
              </div>
              {/* 17.2.0 · κάδρο/zoom ανά φωτογραφία, με προβολή κινητού & TV */}
              {mob && <FocalEditor url={mob} ov={ov} onSave={onSave} busy={busy} label="Κάδρο κινητού" />}
              {tv && tv !== mob && <FocalEditor url={tv} ov={ov} onSave={onSave} busy={busy} label="Κάδρο TV" />}
              <button type="button" disabled={busy || !!saving || (!mob && !tv)} onClick={() => toggle(id)}
                className={`mt-2 h-10 w-full rounded-full text-sm font-bold disabled:opacity-40 ${on ? 'bg-[color:var(--pg-1c1820,#1c1820)] text-white' : 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black'}`}>
                {saving === id ? '…' : on ? 'Απόκρυψη (λάθος φωτογραφία)' : '✓ Δείχνει σωστά — εμφάνιση στη βραδιά'}
              </button>
            </div>
          );
        })}
      </div>
      {/* 17.2.0 · Φωτογραφίες τροχού (wheel_*.jpg): ποιες ανέβηκαν + κάδρο/zoom */}
      <div className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">🎡 Ποινές τροχού</div>
      <div className="mt-2 grid gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {Object.values(WHEEL_PHOTO).map(([slot, label]) => {
          const u = slotUrl(slot);
          return (
            <div key={slot} className="rounded-2xl bg-black/40 p-2">
              <div className="truncate text-sm font-semibold">{label}</div>
              <div className="truncate text-[10px] text-white/45">{slot}.jpg</div>
              <div className="mt-1 aspect-video overflow-hidden rounded-lg bg-black/60">
                {u ? <img src={u} alt="" className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-[11px] text-white/40">Δεν έχει ανέβει</div>}
              </div>
              {u && <FocalEditor url={u} ov={ov} onSave={onSave} busy={busy} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
