import ContentAudit from './ContentAudit';
import React, { useState } from 'react';
import AdminModes from '@/components/admin/AdminModes';
import { repairSanitizedContent } from '@/lib/repairContent';
import { NEW_MODES } from '@/data/modes/modeRegistry';
import { contArt } from '@/lib/movieArt'; // 28.0.0

// Ανά mode: κάθε καρτέλα δείχνει ΜΟΝΟ τις κάρτες και τα κείμενα του συγκεκριμένου mode.
// 15.0.0 · Όλα κάτω από «🎬 Η Ταινία»: πρώτα η ίδια η Ταινία, μετά οι 5 ήπειροί της (πρώην modes) με τις κάρτες/κείμενά τους.
const CONTINENT_NO = { classic: 1, arrest_heist: 2, lockdown: 3, marathon_4h: 4, villa_takeover: 5 };
const continentLabel = (id, name) => `🗺️ Ήπειρος ${CONTINENT_NO[id]} · ${name}`;
const SUB_TABS = [
  ...NEW_MODES.filter((mode) => mode.id === 'deal_movie').map((mode) => ({ id: mode.id, label: '🎬 Γενικά', digital: true })),
  // 34.0.0 · κάθε ήπειρος δείχνει τα πραγματικά της παιχνίδια (όχι τις παλιές λίστες των παλιών modes που δεν διαβάζει το παιχνίδι)
  { id: 'classic', label: continentLabel('classic', 'ΚΛΑΣΙΚΗ'), digital: true },
  { id: 'arrest_heist', label: continentLabel('arrest_heist', 'ΣΥΛΛΗΨΗ & ΛΗΣΤΕΙΑ'), digital: true },
  ...NEW_MODES.filter((mode) => CONTINENT_NO[mode.id]).sort((a, b) => CONTINENT_NO[a.id] - CONTINENT_NO[b.id]).map((mode) => ({ id: mode.id, label: continentLabel(mode.id, mode.name), digital: true })),
  { id: 'max_prison', label: '🗺️ Ήπειρος 6 · ΦΥΛΑΚΗ ΥΨΙΣΤΗΣ ΑΣΦΑΛΕΙΑΣ', digital: true }, // 34.0.0
];

export default function AdminContentHub() {
  const [sub, setSub] = useState('deal_movie'); // 15.0.0 · ανοίγει στην Ταινία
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
      <ContentAudit />
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/50 p-3">
        <button type="button" className="adm-pill" disabled={repairing} onClick={repair}>{repairing ? 'Επαναφορά…' : '↺ Επαναφορά αρχικών κειμένων καρτών'}</button>
        {repairMessage && <span className="text-xs">{repairMessage}</span>}
      </div>
      {/* 15.3.0 · ΕΝΑ παιχνίδι: η Ταινία. Οι ήπειροι (πρώην modes) είναι μέρη της — όχι ξεχωριστά παιχνίδια. */}
      <div className="px-1 text-[13px] font-semibold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">Κάρτες, κείμενα & κανόνες</div>
      <div className="a28-conts" role="tablist" aria-label="Κάρτες, κείμενα & κανόνες">{/* 28.0.0 · ήπειροι ως κάρτες με φωτογραφία */}
        {SUB_TABS.map((t) => { const img = t.id !== 'deal_movie' ? contArt('hero', t.id) : ''; return (
          <button key={t.id} type="button" role="tab" aria-selected={sub === t.id} onClick={() => setSub(t.id)} className="a28-cont">
            {img ? <img src={img} alt="" /> : <span className="a28-cont__ph">🎬</span>}
            <b>{t.label.replace('🗺️ ', '')}</b>
          </button>
        ); })}
      </div>

      {SUB_TABS.find((t) => t.id === sub)?.digital && <AdminModes key={sub} modeId={sub} />}
    </div>
  );
}