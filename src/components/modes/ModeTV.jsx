import { useModesContentRev } from '@/lib/modesContentStore';
import React, { useEffect } from 'react';
import { modeMeta } from '@/data/modes/modeRegistry';
import { syncExitCode } from '@/data/modes/lockdownContent';
import { consentPending } from '@/lib/consent';
import { ConsentTV } from '@/components/modes/ConsentCheckIn';
import CampaignTV from '@/components/modes/CampaignTV';
// 13.2.0
import { BriefingTV, ChampionCeremonyTV, briefingPending } from '@/components/modes/ModeBriefing';
import { useTick, setGameStopActive } from '@/lib/modeKit';

// Τηλεόραση (/tv) για τα 4 νέα modes. Δεν δείχνει ποτέ κρυφές κάρτες, ερωτήσεις ψιθύρων ή μυστικές αποστολές.
export default function ModeTV({ state }) {
  useModesContentRev();
  const mg = state.mg || {};
  syncExitCode(mg);
  const meta = modeMeta(state.mode);
  const act = meta.acts[Math.min(mg.actIndex || 0, meta.acts.length - 1)];
  useEffect(() => { setGameStopActive(!!(mg.stop || state.stopActive)); }, [mg.stop, state.stopActive]);
  useTick(true, 1000);

  if (consentPending(mg)) return <ConsentTV state={state} />;
  if (briefingPending(mg, state.mode)) return <BriefingTV state={state} />;
  if (mg.finishedAll) return <ChampionCeremonyTV state={state} />;
  if (act === 'campaign') return <CampaignTV state={state} />;
  return null; // 24.2.0 · τα παλιά modes σβήστηκαν
}

