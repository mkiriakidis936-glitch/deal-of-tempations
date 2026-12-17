import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GAME_MODES, PLAYABLE_MODES, MOVIE_MODE_ID, isPlayableMode } from '@/data/gameConfig';
import { NEW_MODES, modeMeta, durationLabel } from '@/data/modes/modeRegistry';
import ModeForm from '@/pages/ModeForm';
import InvitationIntakeForm from '@/components/invitation/InvitationIntakeForm';
import { FormShell, SuccessScreen, formImageFor } from '@/components/forms/FormKit';
import BacheloretteForm from '@/components/bachelorette/BacheloretteForm'; // 24.0.0 · Bachelorette Edition

const isNewMode = (id) => NEW_MODES.some((mode) => mode.id === id);

// /forms: η καλεσμένη διαλέγει εμπειρία και ανοίγει η σωστή φόρμα (ένα mode ανά αίτηση).
export default function PublicForms() {
  const [params, setParams] = useSearchParams();
  const [done, setDone] = useState(false);
  const [doneName, setDoneName] = useState('');
  // 15.0.0 · Μόνο η Ταινία. Παλιοί σύνδεσμοι (?mode=classic, lockdown…) ανοίγουν την Ταινία, όπου ζουν πλέον ως ήπειροι.
  const rawMode = params.get('mode') || '';
  // 24.2.0 · Δεν υπάρχουν πια αυτόνομες βραδιές (Η Βραδιά, Πιτζάμες & Πεντικιούρ κ.λπ.): κάθε παλιό ?mode= ανοίγει τη φόρμα της Ταινίας.
  const selectedMode = rawMode && !isPlayableMode(rawMode) ? MOVIE_MODE_ID : rawMode;
  const validMode = isPlayableMode(selectedMode);

  function chooseMode(id) {
    const next = new URLSearchParams(params);
    next.set('mode', id);
    setParams(next, { replace: false });
    setDone(false);
    window.scrollTo({ top: 0 });
  }

  if (rawMode === 'bachelorette') return <BacheloretteForm />; // 24.0.0 · /forms?mode=bachelorette
  if (validMode && done) return <SuccessScreen name={doneName} modeName={GAME_MODES.find((m) => m.id === selectedMode)?.name} image={formImageFor(selectedMode)} />;
  // 15.3.0 · Μία μόνο εμπειρία: η φόρμα ανοίγει κατευθείαν (χωρίς οθόνη επιλογής με μία κάρτα).
  if (!rawMode && PLAYABLE_MODES.length === 1 && isNewMode(PLAYABLE_MODES[0].id)) return <ModeForm />;
  if (validMode) {
    if (isNewMode(selectedMode)) return <ModeForm />;
    return <InvitationIntakeForm onDone={(name) => { setDoneName(name || ''); setDone(true); }} />;
  }

  const groups = [
    { id: 'movie', title: '🎬 Η εμπειρία', modes: PLAYABLE_MODES },
  ];

  return (
    <FormShell image={formImageFor('arrest_heist')} kicker="Αίτηση συμμετοχής · 18+" title="Διάλεξε εμπειρία" subtitle="Μία εμπειρία ανά αίτηση. Η θέση ενεργοποιείται μετά την έγκριση.">
      <a href="/scan" className="block rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[#1d1630] p-4 text-white"><b className="text-[color:var(--pg-e8c26b,#E8C26B)]">👣 Barefoot &amp; Style Scan</b><span className="block text-sm text-white/70">Πριν έρθεις: το στυλ σου, με τι να έρθεις και το δώρο σου.</span></a>
      {groups.map((group) => (
        <section key={group.id} className="space-y-3">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">{group.title}</h2>
          {group.modes.map((mode) => {
            const meta = modeMeta(mode.id);
            return (
              <button key={mode.id} type="button" onClick={() => chooseMode(mode.id)}
                className="group relative block w-full overflow-hidden rounded-[26px] text-left ring-1 ring-white/10 transition-transform active:scale-[0.98]">
                <img src={formImageFor(mode.id)} alt="" loading="lazy" className="aspect-[16/8] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-transparent" />
                <div className="absolute inset-y-0 left-0 flex max-w-[78%] flex-col justify-center p-5">
                  <div className="text-xl font-bold leading-tight text-white">{mode.icon} {mode.name}</div>
                  <div className="mt-1 line-clamp-2 text-xs text-white/70">{mode.desc}</div>
                  {meta && <div className="mt-2 text-[11px] font-semibold text-[color:var(--pg-e8c26b,#E8C26B)]">{durationLabel(meta)} · {meta.min}–{meta.max} παίκτριες</div>}
                </div>
                <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-lg font-bold text-black">→</span>
              </button>
            );
          })}
        </section>
      ))}
      <p className="pt-2 text-center text-xs text-white/45">Τις απαντήσεις σου τις βλέπει μόνο η διοργανώτρια.</p>
    </FormShell>
  );
}
