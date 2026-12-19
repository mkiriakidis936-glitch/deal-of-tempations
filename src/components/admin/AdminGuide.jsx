import React from 'react';
import { TROUBLESHOOTING } from '@/data/modes/guideSteps';

// 5.0 · Ο Οδηγός, απλός: τι κάνεις, με τη σειρά, και τι πατάς. Τίποτα τεχνικό, κανένα ιστορικό εκδόσεων.
const Box = ({ title, children }) => (
  <div className="a2-card">
    <div className="a2-card__t">{title}</div>
    <div className="space-y-2 text-[15px] leading-relaxed text-white/85">{children}</div>
  </div>
);
const Steps = ({ items }) => (
  <ol className="space-y-2">
    {items.map(([t, x], i) => (
      <li key={t} className="flex gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-sm font-black text-black">{i + 1}</span>
        <div><b className="text-white">{t}</b><div className="text-white/75">{x}</div></div>
      </li>
    ))}
  </ol>
);

export default function AdminGuide() {
  return (
    <div className="a2-page">
      <Box title="⚡ Η βραδιά, βήμα-βήμα">
        <Steps items={[
          ['Πριν τη βραδιά', 'Admin → Απόψε → Πρόβα. Τρέχεις μία πρόβα ως το τέλος. Η λίστα ετοιμότητας πρέπει να γράφει 100%.'],
          ['Άνοιγμα οθονών', 'Tablet: «Άνοιξε το Tablet & ξεκίνα». TV: /tv και ένα πάτημα για ήχο. Οι παίκτριες σκανάρουν το QR με το κινητό τους.'],
          ['Ξεκίνημα', 'Στο Tablet πατάς το πράσινο κουμπί (✅ ΕΓΚΡΙΣΗ ή ▶ ΕΠΟΜΕΝΟ). Το Tablet σού λέει κάθε φορά τι ακολουθεί.'],
          ['Κάθε πράξη', 'Η TV δείχνει τον χάρτη. Οι παίκτριες παίρνουν κάρτες στο κινητό και πατούν ΔΟΚΙΜΑΖΩ, ΠΑΣΟ ή TOKEN.'],
          ['Παίκτριες', 'Δεξιά στο Tablet βλέπεις την καθεμία. Πάτα πάνω της για να αλλάξεις παπούτσια, δεσίματα, λεία, Wanted.'],
          ['Λύσιμο / ΣΤΟΠ', 'Το κόκκινο κουμπί κάθε παίκτριας τη λύνει αμέσως. «ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ» λύνει όλες και παγώνει το παιχνίδι.'],
          ['Διάλειμμα', 'Στην TV βγαίνουν κάρτες Lounge. Η επόμενη πράξη ξεκινά όταν το πεις εσύ.'],
          ['Φινάλε', 'Στέψη, αφίσα και η Ταινία της βραδιάς στην TV. Στο τέλος πατάς «Τέλος» και η βραδιά αρχειοθετείται.'],
        ]} />
      </Box>

      <Box title="📟 Τα κουμπιά του Tablet">
        <p><b className="text-white">✅ ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ</b> — η σκηνή που προτείνεται πάει στην TV. <b className="text-white">✕ ΑΠΟΡΡΙΨΗ</b> / <b className="text-white">↻ ΑΛΛΗ</b> — άλλη πρόταση.</p>
        <p><b className="text-white">🎥 Κάμερες</b> — πατάς μια κάμερα για να βγει στην TV. CUT = απότομα, FADE = με σβήσιμο, AUTO = αλλάζουν μόνες τους.</p>
        <p><b className="text-white">🔇 MUTE ALL</b> — σιωπή σε όλες τις οθόνες. Ξαναπατάς για ήχο.</p>
        <p><b className="text-white">🎙️ ΠΕΣ ΣΤΗΝ TV</b> — γράφεις μια φράση και τη λέει η TV.</p>
        <p><b className="text-white">🛑 ΣΤΟΠ</b> — παγώνουν τα πάντα. <b className="text-white">⏭ ΕΠΟΜΕΝΟ</b> — το επόμενο βήμα της βραδιάς.</p>
        <p><b className="text-white">Κάτω μπάρα</b> — Παιχνίδια, Τροχοί, Mystery Box, Ήχοι, Σχόλια, Ταινία, Περισσότερα.</p>
      </Box>

      <Box title="📺 Τι δείχνει κάθε οθόνη">
        <p><b className="text-white">TV</b> — χάρτης με τα χρώματα των παικτριών, κάρτες, Τροχοί, Mystery Box, Τουρνουά, Φινάλε, Ταινία.</p>
        <p><b className="text-white">Κινητό</b> — πόντοι, tokens, η κάρτα της (ΔΟΚΙΜΑΖΩ / ΠΑΣΟ / TOKEN), ο μυστικός στόχος με «Απόρρητο».</p>
        <p><b className="text-white">Tablet</b> — εσύ: εγκρίσεις, κάμερες, παίκτριες, Λύσιμο / ΣΤΟΠ.</p>
      </Box>

      <Box title="🧭 Πού βρίσκω τι στο Admin">
        <p><b className="text-white">Απόψε</b> — νέο παιχνίδι, Control Room και Πρόβα. <b className="text-white">Παίκτριες</b> — αιτήσεις και παίκτριες.</p>
        <p><b className="text-white">Παιχνίδι</b> — κείμενα, κάρτες, φωτογραφίες. <b className="text-white">Site &amp; Φόρμες</b> — η σελίδα, οι αιτήσεις, οι προσκλήσεις.</p>
        <p><b className="text-white">Οθόνες</b> — σύνδεσμοι, QR και ήχος. <b className="text-white">Σύστημα</b> — Οδηγός, ειδοποιήσεις, ρυθμίσεις και αντίγραφα.</p>
      </Box>

      <Box title="🆘 Αν κάτι δεν πάει καλά">
        <ul className="space-y-2">{TROUBLESHOOTING.map((t) => <li key={t.q}><b className="text-white">{t.q}</b><div>{t.a}</div></li>)}</ul>
      </Box>
    </div>
  );
}
