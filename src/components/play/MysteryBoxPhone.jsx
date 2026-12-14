import React from 'react';
import * as E from '@/lib/campaignEngine';
import * as PX from '@/lib/partyExtras';
import { mboxKind, mboxPhase, MBOX_TRY, MBOX_PASS, MBOX_CLOSED_MS, MBOX_SUSPENSE_MS, MBOX_SHOW_MS, MBOX_MISSION_POINTS } from '@/lib/mysteryBox';
import { useTick } from '@/lib/modeKit';

// 34.0.0 · Εικόνα 3 του PDF: «📦 ΜΥΣΤΙΚΟ ΚΟΥΤΙ · ΔΟΚΙΜΑΣΙΑ!» στο κινητό της παίκτριας που άνοιξε το κουτί.
// ΔΟΚΙΜΑΖΩ (+2 Πόντοι) · ΠΑΣΟ (−2 Πόντοι) · ΧΡΗΣΗ TOKEN (Ακύρωση Ποινής - Έχεις N) και από κάτω ο ΜΥΣΤΙΚΟΣ ΣΤΟΧΟΣ με πρόοδο.
export function GoalRow({ cg, me, players }) {
  const m = cg?.missions?.[me.id];
  if (!m) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const pr = PX.missionProgress(cg, me.id, players) ?? 0;
  return (
    <div className="mb-goal">
      <span className="mb-goal__i" aria-hidden="true">🕵️</span>
      <div><b>ΜΥΣΤΙΚΟΣ ΣΤΟΧΟΣ: {pr}% (ΚΡΥΦΟΣ)</b><span>“{PX.missionText(m, nameOf)}”<span className="mb-goal__bar"><i style={{ width: `${pr}%` }} /></span></span></div>
    </div>
  );
}

// 34.0.0 · Κρυφή αποστολή από το κουτί: ΜΟΝΟ στο κινητό της κατόχου, μέχρι να την επιβεβαιώσει η διοργανώτρια.
export function BoxMissionCard({ cg, me }) {
  const m = cg?.boxMissions?.[me.id];
  const badges = E.statsOf(cg, me.id).badges || []; // συλλεκτικά badges από κουτιά
  if (!m && !badges.length) return null;
  return (
    <>
      {m && (
        <div className="mb-goal" style={{ borderColor: '#7BD3C4' }}>
          <span className="mb-goal__i" aria-hidden="true">🕵️</span>
          <div><b>ΜΥΣΤΙΚΗ ΑΠΟΣΤΟΛΗ (ΜΟΝΟ ΓΙΑ ΣΕΝΑ):</b><span>“{m.text}”{m.done ? ` · ✅ Ολοκληρώθηκε (+${MBOX_MISSION_POINTS})` : ` · Ανταμοιβή: +${MBOX_MISSION_POINTS} πόντοι`}</span></div>
        </div>
      )}
      {badges.length > 0 && (
        <div className="mb-goal">
          <span className="mb-goal__i" aria-hidden="true">🏅</span>
          <div><b>ΤΑ BADGES ΣΟΥ:</b><span>{badges.map((b) => `${b.icon} ${b.title}`).join(' · ')}</span></div>
        </div>
      )}
    </>
  );
}

export default function MysteryBoxPhone({ cg, me, players, sendAction, stopped }) {
  const mb = cg?.mbox;
  const mine = !!mb && mb.pid === me.id;
  useTick(mine, 500);
  const [closedAt, setClosedAt] = React.useState(0);
  if (!mine) return null;
  const now = Date.now();
  const phase = mboxPhase(mb, now);
  const k = mboxKind(mb.kind);
  if (mb.kind !== 'trial' && now - mb.at > MBOX_CLOSED_MS + MBOX_SUSPENSE_MS + MBOX_SHOW_MS) return null;
  if (mb.kind === 'trial' && mb.choice && now - (mb.choiceAt || 0) > 6000) return null;
  const st = E.statsOf(cg, me.id);
  const canToken = E.canPayTokens(cg, me.id, 1) && !E.tokenUsedThisRound(cg, me.id);
  const toast = phase === 'open' && closedAt !== mb.at;
  return (
    <div className="mb-card" role="region" aria-label="Μυστικό κουτί">
      {/* 34.0.0 · ειδοποίηση «MYSTERY BOX: ΑΠΟΚΑΛΥΨΗ!» με ✕ */}
      {toast && <div className="mb-toast" role="status"><span>📦 MYSTERY BOX: ΑΠΟΚΑΛΥΨΗ!</span><button type="button" aria-label="Κλείσιμο" onClick={() => setClosedAt(mb.at)}>✕</button></div>}
      <div className="mb-card__box" style={phase === 'suspense' ? { animation: 'mb-shake .25s infinite' } : undefined} aria-hidden="true">{phase === 'open' ? k.icon : '🎁'}</div>
      <style>{'@keyframes mb-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}'}</style>
      {phase !== 'open' ? (
        <div className="mb-card__h">📦 ΜΥΣΤΙΚΟ ΚΟΥΤΙ<br />{phase === 'closed' ? 'για σένα!' : 'Τι κρύβει;…'}</div>
      ) : mb.kind === 'trial' ? (
        <>
          <div className="mb-card__h">ΚΑΡΤΑ ΠΟΙΝΗΣ / ΔΟΚΙΜΑΣΙΑ</div>
          <div className="mb-card__k">ΔΟΚΙΜΑΣΙΑ:</div>
          <div className="mb-card__t">{mb.item?.title}</div>
          <div className="mb-card__r">Ανταμοιβή αν το κάνεις: <b>+{MBOX_TRY.points} Πόντοι &amp; +{MBOX_TRY.loot} Λεία!</b></div>
          {mb.choice ? (
            <div className="mb-card__h" style={{ fontSize: 20 }}>{mb.choice === 'try' ? `✅ Δοκιμάζεις! +${MBOX_TRY.points} Πόντοι & +${MBOX_TRY.loot} Λεία` : mb.choice === 'pass' ? `⏭ ΠΑΣΟ · −${MBOX_PASS} Πόντοι` : '🛡️ Token: η ποινή ακυρώθηκε'}</div>
          ) : (
            <>
              <button type="button" className="mb-btn mb-btn--try" disabled={stopped} onClick={() => sendAction('cg_mbox', { value: 'try' })}>👉 ΔΟΚΙΜΑΖΩ<small>(+{MBOX_TRY.points} Πόντοι &amp; +{MBOX_TRY.loot} Λεία)</small></button>
              <button type="button" className="mb-btn mb-btn--pass" disabled={stopped} onClick={() => sendAction('cg_mbox', { value: 'pass' })}>🙅‍♀️ ΠΑΣΟ<small>(Κόστος: −{MBOX_PASS} Πόντοι)</small></button>
              <button type="button" className="mb-btn mb-btn--token" disabled={stopped || !canToken} onClick={() => sendAction('cg_mbox', { value: 'token' })}>🛡️ ΧΡΗΣΗ TOKEN<small>(Ακύρωση Ποινής - Έχεις {st.tokens})</small></button>
            </>
          )}
        </>
      ) : (
        <>
          <div className="mb-card__h">📦 ΜΥΣΤΙΚΟ ΚΟΥΤΙ · {k.title}</div>
          <div className="mb-card__r" style={{ fontSize: 17 }}><b>{mb.kind === 'mission' ? 'Η αποστολή σου είναι παρακάτω — μην τη δείξεις σε καμία!' : (mb.text || k.text)}</b></div>
        </>
      )}
      <GoalRow cg={cg} me={me} players={players} />
    </div>
  );
}
