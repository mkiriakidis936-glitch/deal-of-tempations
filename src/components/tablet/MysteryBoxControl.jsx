import React, { useState } from 'react';
import { MBOX_KINDS, mboxKind, openMysteryBox, mboxClose, mboxMissionDone, MBOX_MISSION_POINTS } from '@/lib/mysteryBox';

// 34.0.0 · 📦 Μυστικό Κουτί στο Tablet (κάτω μπάρα «MYSTERY BOX»): διαλέγεις παίκτρια (και αν θέλεις κατηγορία)
// και ανοίγεις. Η TV κάνει την αποκάλυψη· στο «ΔΟΚΙΜΑΣΙΑ!» αποφασίζει η παίκτρια στο κινητό της.
export default function MysteryBoxControl({ cg, up, players, log, stopped, mirror }) {
  const [pid, setPid] = useState('');
  const [kind, setKind] = useState('');
  const mb = cg.mbox;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const open = () => {
    if (!pid) return;
    up((c) => openMysteryBox(c, pid, players, { kind: kind || null }));
    log?.(`📦 Μυστικό Κουτί για την ${nameOf(pid)}`);
  };
  return (
    <div id="dot-mbox" className="mvg-glass space-y-2 rounded-[22px] p-3">
      <div className="font-black">📦 Μυστικό Κουτί</div>
      <div className="text-xs opacity-70">Κρυφά δώρα, μπόνους, ανατροπές, προσωπικές αποστολές, ομαδικές ανταμοιβές, σπάνια συλλεκτικά ή «ΔΟΚΙΜΑΣΙΑ!» με ΔΟΚΙΜΑΖΩ / ΠΑΣΟ / TOKEN στο κινητό.</div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Για ποια παίκτρια" className="ui-input" value={pid} onChange={(e) => setPid(e.target.value)}>
          <option value="">— Παίκτρια —</option>
          {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select aria-label="Κατηγορία κουτιού" className="ui-input" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">🎲 Τυχαίο κουτί</option>
          {MBOX_KINDS.map((k) => <option key={k.id} value={k.id}>{k.icon} {k.title}</option>)}
        </select>
        <button type="button" disabled={!pid || stopped || mirror || (mb && mb.kind === 'trial' && !mb.choice)} onClick={open} className="rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 py-2 font-black text-black disabled:opacity-40">📦 Άνοιγμα κουτιού</button>
      </div>
      {mb && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-black/30 p-2 text-sm">
          <span>{mboxKind(mb.kind).icon} <b>{nameOf(mb.pid)}</b>: {mboxKind(mb.kind).title}{mb.item ? ` — ${mb.item.title}` : ''}{mb.text ? ` — ${mb.text}` : ''}</span>
          {mb.kind === 'trial' && <span className="opacity-80">{mb.choice ? `· Απάντησε: ${mb.choice === 'try' ? 'ΔΟΚΙΜΑΖΩ' : mb.choice === 'pass' ? 'ΠΑΣΟ' : 'ΧΡΗΣΗ TOKEN'}` : '· Περιμένει την απόφασή της στο κινητό…'}</span>}
          <button type="button" disabled={mirror} onClick={() => up((c) => mboxClose(c))} className="ml-auto rounded-full bg-white/10 px-3 py-1">✕ Κλείσιμο</button>
        </div>
      )}
      {/* 34.0.0 · Κρυφές αποστολές από κουτιά: η διοργανώτρια τις βλέπει και τις επιβεβαιώνει (η TV δεν τις δείχνει) */}
      {Object.entries(cg.boxMissions || {}).length > 0 && (
        <div className="space-y-1 rounded-xl bg-black/30 p-2 text-sm">
          <div className="font-semibold">🕵️ Μυστικές αποστολές κουτιών</div>
          {Object.entries(cg.boxMissions).map(([id, m]) => (
            <div key={id} className="flex flex-wrap items-center gap-2">
              <span><b>{nameOf(id)}</b>: {m.text}</span>
              {m.done ? <span className="opacity-80">✅ +{MBOX_MISSION_POINTS}</span>
                : <button type="button" disabled={mirror} onClick={() => { up((c) => mboxMissionDone(c, id)); log?.(`🕵️ ${nameOf(id)}: μυστική αποστολή ✓`); }} className="rounded-full bg-[#30D158] px-3 py-1 font-bold text-black">✓ Ολοκληρώθηκε</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
