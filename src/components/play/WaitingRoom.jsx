import React, { useEffect, useState } from 'react';
import { selfieById } from '@/lib/selfies'; // 11.0.1 · πρόσωπο αντί για αρχικό
import { ART } from '@/data/brandArt';
import { Page, Header, Card, Badge } from '@/design/ui';
import { BriefingMobile, briefingPending } from '@/components/modes/ModeBriefing';
import ScanPhone from '@/components/play/ScanPhone'; // 6.0.0 · Scanner στο Lobby
import { movieArt, phoneArt } from '@/lib/movieArt'; // 6.2.0 · 23.3.5
import { EXTRA_PHOTOS } from '@/lib/extraPhotos'; // 25.0.3

const HINTS = [
  'Το τραπέζι στρώνεται. Κανείς δεν ξέρει τι κρατάει ο διπλανός.',
  'Κάθε κάρτα είναι μια υπόσχεση. Κάθε υπόσχεση έχει τίμημα.',
  'Άκου πριν μιλήσεις — κάποια ψιθυρίζει την αλήθεια σου.',
  'Το χρώμα των νυχιών σου δεν είναι διακοσμητικό.',
  'Ό,τι πεις απόψε, θα το θυμούνται αύριο.',
  'Το ταβάνι έχει μνήμη. Τα πέλματα, περισσότερη.',
  'Μην εμπιστεύεσαι την πρώτη ερώτηση. Είναι δόλωμα.',
  'Η σιωπή κοστίζει. Πάντα.',
];

export default function WaitingRoom({ sessionCode, state }) {
  const briefing = !!state && briefingPending(state.mg, state.mode);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % HINTS.length), 4000);
    return () => clearInterval(id);
  }, []);

  // 6.2.0 · Lobby: 3 φωτογραφίες ατμόσφαιρας που εναλλάσσονται πίσω από όλη τη σελίδα (κάθε 8″)
  const lobby = [phoneArt('ola5_demenes_2'), ...['lobby_1', 'lobby_2', 'lobby_3'].map(movieArt), ...EXTRA_PHOTOS].filter(Boolean); // 25.0.3 · + όλες οι φωτογραφίες χωρίς θέση // 23.3.5 · + «Όλες δεμένες · Αναμονή»
  const bg = lobby.length ? lobby[Math.floor(index / 2) % lobby.length] : '';
  return (
    <Page center className={bg ? 'dot-lobby' : ''}>
      {bg && <style>{`:root:not(:has(#admin-root)) .ui-page.dot-lobby{background-image:linear-gradient(rgba(11,8,20,.55),rgba(11,8,20,.88)),url("${bg}") !important;background-size:cover !important;background-position:center !important;background-attachment:fixed !important}`}</style>}
      <div className="flex justify-center"><img src={ART.emblem || '/icons/icon-192.png'} alt="" className="h-20 w-20 rounded-[22px]" /></div>
      <Header eyebrow="DEAL OF TEMPATIONS" title={briefing ? 'Οι κανόνες της βραδιάς' : 'Αναμονή έναρξης'} subtitle="Η σύνδεση κρατιέται — μείνε σε αυτή τη σελίδα." right={<Badge tone="gold">{sessionCode}</Badge>} />
      {briefing ? <div className="text-white"><BriefingMobile state={state} /></div> : (
        <Card tone="gold">
          <div className="ui-eyebrow mb-2" style={{ color: 'var(--ui-gold)' }}>Ψίθυρος</div>
          <p className="min-h-[72px] text-[17px] leading-snug">«{HINTS[index]}»</p>
        </Card>
      )}
      {/* 6.0.0 · Lobby: ποιες μπήκαν + 👣 Scanner πριν ξεκινήσει (κρατιέται στο κινητό, φεύγει μόνο του μόλις ξεκινήσει) */}
      {!briefing && (state?.players || []).length > 0 && (
        <Card>
          <div className="ui-eyebrow mb-2" style={{ color: 'var(--ui-gold)' }}>Μπήκαν ως τώρα · {(state.players || []).length}</div>
          <div className="flex flex-wrap gap-2">
            {(state.players || []).map((p) => (
              <span key={p.id} className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-sm">
                <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-white/15 text-xs font-bold">{(p.photoUrl || selfieById(p.id)) ? <img src={p.photoUrl || selfieById(p.id)} alt="" className="h-full w-full object-cover" /> : String(p.name || '?')[0]}</span>{p.name}
              </span>
            ))}
          </div>
        </Card>
      )}
      {!briefing && state?.scanCfg?.on !== false && <div className="text-left"><ScanPhone local /></div>}
    </Page>
  );
}
