import React, { useState } from 'react';
import SectionErrorBoundary from '@/components/shared/SectionErrorBoundary';
import TPoseRestraint from '@/components/tablet/TPoseRestraint';
import TiptoeCounter from '@/components/tablet/TiptoeCounter';
import InterrogationCycle from '@/components/tablet/InterrogationCycle';
import DoubleHogtie from '@/components/tablet/DoubleHogtie';
import ToolGauntlet from '@/components/tablet/ToolGauntlet';
import FrogTieBalance from '@/components/tablet/FrogTieBalance';
import CurseOfSilence from '@/components/tablet/CurseOfSilence';
import ElectricChair from '@/components/tablet/ElectricChair';
import SpreadEagleLive from '@/components/tablet/SpreadEagleLive';
import UnbrokenOath from '@/components/tablet/UnbrokenOath';
import TiptoeSuspense from '@/components/tablet/TiptoeSuspense';
import WireCutGame from '@/components/tablet/WireCutGame';
import PrisonBreak from '@/components/tablet/PrisonBreak';

// 24.2.0 · Το διαδραστικό εργαλείο μιας Έξτρα δοκιμασίας μέσα στο Tablet της Ταινίας.
// Τα εργαλεία με χρόνο δείχνουν πότε τελείωσε· η διοργανώτρια πατά ✅/❌ (ίδιο σκορ με κάθε δοκιμασία).
// Βόμβα και Φυλακή βγάζουν μόνα τους αποτέλεσμα → onAuto('win' | 'lose').
const TIMED = { TPoseRestraint, TiptoeCounter, InterrogationCycle, ToolGauntlet, FrogTieBalance, CurseOfSilence, ElectricChair, SpreadEagleLive, UnbrokenOath, TiptoeSuspense };

export default function ExtraTrialWidget({ trial, live, nameOf, frozen = false, onAuto }) {
  const [ended, setEnded] = useState('');
  const pid = live?.pid;
  const partner = (live?.executors || [])[0] || null;
  const duration = live?.secs || trial.secs || 30;
  let body = null;
  if (TIMED[trial.comp]) {
    const C = TIMED[trial.comp];
    body = <C duration={duration} frozen={frozen || !!ended} onComplete={() => setEnded('⏱ Τέλος χρόνου — πάτα ✅ Επιτυχία ή ❌ Ποινή.')} />;
  } else if (trial.comp === 'DoubleHogtie') {
    body = partner
      ? <DoubleHogtie playerA={{ id: pid, name: nameOf(pid) }} playerB={{ id: partner, name: nameOf(partner) }} duration={duration} frozen={frozen || !!ended}
        onResult={(r) => {
          if (!r?.gaveUp) { setEnded('💪 Άντεξαν και οι δύο — πάτα ✅ ή ❌.'); return; }
          const quitter = r.gaveUp === 'A' ? pid : partner;
          setEnded(`🏳️ Παραδόθηκε η ${nameOf(quitter)} — η άλλη κερδίζει ασυλία.`);
          onAuto?.(r.gaveUp === 'A' ? 'lose' : 'win'); // ο στόχος της δοκιμασίας είναι η Α
        }} />
      : <div className="text-sm opacity-80">Διάλεξε 2η παίκτρια στις «Εκτελέστριες» και ξεκίνα ξανά.</div>;
  } else if (trial.comp === 'WireCutGame') {
    body = <WireCutGame onComplete={(won) => { setEnded(won ? '✅ Η βόμβα απενεργοποιήθηκε' : '💥 Η βόμβα έσκασε'); onAuto?.(won ? 'win' : 'lose'); }} />;
  } else if (trial.comp === 'PrisonBreak') {
    body = <PrisonBreak player={{ id: pid, name: nameOf(pid) }} onComplete={(won) => { setEnded(won ? '🔓 Δραπέτευσε' : '🔒 Έμεινε μέσα'); onAuto?.(won ? 'win' : 'lose'); }} />;
  }
  if (!body) return null;
  return (
    <div className="xt-movie rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[#1A1410] p-3">
      <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">🎪 Εργαλείο δοκιμασίας{frozen ? ' · ⏸ ΣΤΟΠ' : ''}</div>
      <SectionErrorBoundary name={`extra-trial:${trial.id}`}>{body}</SectionErrorBoundary>
      {ended && <div className="mt-2 rounded-lg bg-white/10 p-2 text-center text-sm font-bold">{ended}</div>}
    </div>
  );
}
