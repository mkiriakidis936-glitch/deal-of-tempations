import React, { useState } from 'react';
import AdminContent from '@/components/admin/AdminContent';
import AdminBoardSquares from '@/components/admin/AdminBoardSquares';
import AdminCards from '@/components/admin/AdminCards';
import AdminModes from '@/components/admin/AdminModes';
import { repairSanitizedContent } from '@/lib/repairContent';
import { NEW_MODES } from '@/data/modes/modeRegistry';

// Ανά mode: κάθε καρτέλα δείχνει ΜΟΝΟ τις κάρτες και τα κείμενα του συγκεκριμένου mode.
// 15.0.0 · Όλα κάτω από «🎬 Η Ταινία»: πρώτα η ίδια η Ταινία, μετά οι 5 ήπειροί της (πρώην modes) με τις κάρτες/κείμενά τους.
const CONTINENT_NO = { classic: 1, arrest_heist: 2, lockdown: 3, marathon_4h: 4, villa_takeover: 5 };
const continentLabel = (id, name) => `🗺️ Ήπειρος ${CONTINENT_NO[id]} · ${name}`;
const SUB_TABS = [
  ...NEW_MODES.filter((mode) => mode.id === 'deal_movie').map((mode) => ({ id: mode.id, label: '🎬 Γενικά', digital: true })),
  { id: 'classic', label: continentLabel('classic', 'ΚΛΑΣΙΚΗ') },
  { id: 'arrest_heist', label: continentLabel('arrest_heist', 'ΣΥΛΛΗΨΗ & ΛΗΣΤΕΙΑ') },
  ...NEW_MODES.filter((mode) => CONTINENT_NO[mode.id]).sort((a, b) => CONTINENT_NO[a.id] - CONTINENT_NO[b.id]).map((mode) => ({ id: mode.id, label: continentLabel(mode.id, mode.name), digital: true })),
  { id: 'special', label: '🎭 Ειδικά & Βόμβα' },
  { id: 'all', label: '📚 Όλο το περιεχόμενο' },
];
const CLASSIC_PARTS = [
  { id: 'content', label: 'Κείμενα & κανόνες' },
  { id: 'board', label: 'Κουτιά 1–24' },
  { id: 'cards', label: 'Κάρτες' },
];

export default function AdminContentHub() {
  const [sub, setSub] = useState('deal_movie'); // 15.0.0 · ανοίγει στην Ταινία
  const [classicPart, setClassicPart] = useState('content');
  const [repairing, setRepairing] = useState(false);
  const [repairMessage, setRepairMessage] = useState('');

  async function repair() {
    if (!window.confirm('Να επανέλθουν τα αρχικά κείμενα σε όσες κάρτες είχαν αντικατασταθεί από «Safe Digital Challenge» / «Προαιρετικό ψηφιακό challenge»; Οι δικές σου αλλαγές δεν επηρεάζονται.')) return;
    setRepairing(true);
    setRepairMessage('');
    try {
      const result = await repairSanitizedContent();
      setRepairMessage(result.total
        ? `Επανήλθαν ${result.total} κάρτες (Κλασικό ${result.classic} · Pajama ${result.pajama} · Modes ${result.modes}).`
        : 'Δεν βρέθηκαν κάρτες με αντικατεστημένο κείμενο.');
    } catch (error) {
      setRepairMessage(error.message || 'Η επαναφορά απέτυχε.');
    } finally {
      setRepairing(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/50 p-3">
        <button type="button" className="adm-pill" disabled={repairing} onClick={repair}>{repairing ? 'Επαναφορά…' : '↺ Επαναφορά αρχικών κειμένων καρτών'}</button>
        {repairMessage && <span className="text-xs">{repairMessage}</span>}
      </div>
      {/* 15.3.0 · ΕΝΑ παιχνίδι: η Ταινία. Οι ήπειροι (πρώην modes) είναι μέρη της — όχι ξεχωριστά παιχνίδια. */}
      <div className="px-1 text-[13px] font-semibold uppercase tracking-[0.2em] text-[#E8C26B]">Κάρτες, κείμενα & κανόνες</div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Κάρτες, κείμενα & κανόνες">
        {SUB_TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={sub === t.id} onClick={() => setSub(t.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ${sub === t.id ? 'bg-white text-black' : 'bg-[#141117] text-white/80'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'classic' && (
        <>
          <div className="inline-flex rounded-xl bg-[#141117] p-1" role="tablist" aria-label="Κλασική">
            {CLASSIC_PARTS.map((part) => (
              <button key={part.id} type="button" role="tab" aria-selected={classicPart === part.id} onClick={() => setClassicPart(part.id)}
                className={`rounded-lg px-3.5 py-1.5 text-[13px] font-semibold ${classicPart === part.id ? 'bg-[#26202b] text-white' : 'text-white/60'}`}>{part.label}</button>
            ))}
          </div>
          {classicPart === 'content' && <AdminContent key="classic" modeFilter="classic" />}
          {classicPart === 'board' && <AdminBoardSquares />}
          {classicPart === 'cards' && <AdminCards />}
        </>
      )}
      {sub === 'arrest_heist' && <AdminContent key="arrest_heist" modeFilter="arrest_heist" />}
      {sub === 'special' && <AdminContent key="special" modeFilter="special" />}
      {SUB_TABS.find((t) => t.id === sub)?.digital && <AdminModes key={sub} modeId={sub} />}
      {sub === 'all' && <AdminContent />}
    </div>
  );
}