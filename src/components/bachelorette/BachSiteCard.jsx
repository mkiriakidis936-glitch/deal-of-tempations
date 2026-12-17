import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MODE_MEDIA } from '@/data/brandArt';
import { BACH_CARD_TITLE, BACH_SITE_SUMMARY, BACH_FORM_PATH, ROLES, MIN_PLAYERS, MAX_PLAYERS } from '@/data/bachPublic'; // 32.9.0 · χωρίς το περιεχόμενο του παιχνιδιού

// Φωτογραφία θέσης (Admin → Χάρτης media) χωρίς να φορτώνεται όλος ο χάρτης media του παιχνιδιού.
const slotUrl = (id) => (MODE_MEDIA.deal_movie?.sections || []).find((x) => x.id === id)?.image || '';
const tvArtOf = (slot) => slotUrl(`${slot}_tv`) || slotUrl(slot);
const phoneArt = (slot) => slotUrl(slot) || slotUrl(`${slot}_tv`);

// 24.0.0 · Bachelorette Edition — κάρτα στη σελίδα του παιχνιδιού (και στην αρχική): ενημερώνει ότι υπάρχει ειδική έκδοση
// πριν ξεκινήσει η κράτηση/φόρμα και οδηγεί στους δύο δρόμους (Νύφη / Κουμπάρα).
export default function BachSiteCard() {
  const navigate = useNavigate();
  const img = tvArtOf('bach_site_card');
  return (
    <section id="bachelorette" className="mx-auto max-w-6xl px-5 py-10">
      <div className="relative overflow-hidden rounded-[32px] ring-1 ring-[color:color-mix(in_srgb,var(--pg-f4a7b9,#F4A7B9)_40%,transparent)]" style={{ background: 'linear-gradient(135deg,#2A2018,var(--pg-120d0a,#120D0A))' }}>
        {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 0% 0%, rgba(244,167,185,.28), transparent 60%), linear-gradient(90deg, rgba(36,16,31,.95), rgba(36,16,31,.55))' }} />
        <div className="relative grid gap-6 p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <div className="inline-flex rounded-full border border-[color:color-mix(in_srgb,var(--pg-f4a7b9,#F4A7B9)_50%,transparent)] bg-black/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[color:var(--pg-f4a7b9,#F4A7B9)]">Νέο · Ειδική έκδοση · 18+</div>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,5vw,3rem)] leading-[1] text-white">{BACH_CARD_TITLE}</h2>
            <p className="mt-3 max-w-xl text-white/80">{BACH_SITE_SUMMARY}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#F3DFAE]">
              {[`${MIN_PLAYERS}–${MAX_PLAYERS} παίκτριες`, 'Μία βραδιά · 48h · 72h', '18+ · ιδιωτικό'].map((x) => <span key={x} className="rounded-full bg-white/10 px-3 py-1">{x}</span>)}
            </div>
          </div>
          <div className="grid gap-3">
            {['bride', 'kumpara'].map((id) => (
              <button key={id} type="button" onClick={() => navigate(`${BACH_FORM_PATH}?start=${id}`)} className="flex items-center gap-3 rounded-2xl bg-black/45 p-3 text-left ring-1 ring-white/10 transition-transform active:scale-[0.98]">
                {phoneArt(ROLES[id].photo) ? <img src={phoneArt(ROLES[id].photo)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" /> : <span className="text-3xl">{ROLES[id].icon}</span>}
                <span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--pg-f4a7b9,#F4A7B9)]">{ROLES[id].path}</span><span className="block font-bold text-white">{ROLES[id].label}</span></span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--pg-f4a7b9,#F4A7B9)] font-bold text-black">→</span>
              </button>
            ))}
            <p className="text-center text-xs text-white/55">Οι φίλες μπαίνουν με τον σύνδεσμο που παίρνει η νύφη ή η κουμπάρα.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
