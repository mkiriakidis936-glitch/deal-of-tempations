import React, { useState } from 'react';
import { FORMATS, CONTINENTS, START_TOKENS, LOOT_TO_POINTS, ZONE_POINTS, WANTED5_FINAL_PENALTY } from '@/data/modes/campaignContent';
import { gamesOfContinent, SCENARIOS, ROUND_GAMES } from '@/data/modes/continentGames';
import { STAGES } from '@/data/modes/kickoffContent';
import { V21_CARDS, CARD_KINDS } from '@/data/modes/v21Cards';
import { TROUBLESHOOTING } from '@/data/modes/guideSteps';

// 22.2.0 · Admin → Οδηγός: ο οδηγός του παιχνιδιού όπως είναι σήμερα (Η Ταινία, v21/v22, νέο Admin).
// Τα παιχνίδια, οι πράξεις και οι κάρτες διαβάζονται από τα ίδια αρχεία που χρησιμοποιούν Tablet, TV και κινητά.

const fmt = (s) => `${String(Math.floor((s || 0) / 60)).padStart(2, '0')}:${String((s || 0) % 60).padStart(2, '0')}`;

function Block({ n, title, children }) {
  return (
    <section className="a2-card">
      <h3 className="a2-card__t">{n ? `${n}. ` : ''}{title}</h3>
      <div className="space-y-2 text-[14.5px] leading-relaxed text-white/80">{children}</div>
    </section>
  );
}
const Steps = ({ items }) => (
  <ol className="space-y-2">
    {items.map(([t, d], i) => (
      <li key={t} className="flex gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8C26B] text-sm font-black text-black">{i + 1}</span>
        <div><b className="text-white">{t}</b><div>{d}</div></div>
      </li>
    ))}
  </ol>
);

export default function AdminGuide() {
  const [cont, setCont] = useState(CONTINENTS[0]?.id);
  const games = gamesOfContinent(cont);
  return (
    <div className="a2-page">
      <div className="a2-intro">
        <p>Πώς στήνεις και πώς παίζεις το <b>Deal of Temptation — Η Ταινία</b>, από την αίτηση μέχρι τη στέψη. Ό,τι γράφει εδώ υπάρχει στο app όπως είναι τώρα.</p>
      </div>

      <Block n={1} title="Οι τρεις οθόνες">
        <p><b className="text-white">📟 Tablet (/)</b> — εδώ διευθύνεις: ξεκινάς πράξεις, παιχνίδια, κάρτες, βάζεις πόντους. Πάνω-πάνω ο οδηγός «Τι κάνω τώρα» σου λέει πάντα το επόμενο βήμα και το κουμπί «Πήγαινε εκεί» ανοίγει τη σωστή καρτέλα.</p>
        <p><b className="text-white">📺 TV (/tv)</b> — η οθόνη για όλες: χάρτης, χρονόμετρα, κάρτες, αποτελέσματα, βαθμολογία. Πάτα μία φορά πάνω της για να έχει ήχο.</p>
        <p><b className="text-white">📱 Κινητά (/play)</b> — κάθε παίκτρια μπαίνει με τον κωδικό της βραδιάς και απαντά/αποφασίζει από το κινητό της.</p>
      </Block>

      <Block n={2} title="Πριν τη βραδιά (Admin)">
        <Steps items={[
          ['Φόρμα', 'Site & Φόρμες: οι καλεσμένες συμπληρώνουν τη φόρμα /forms — όνομα, νύχια ποδιών, πιτζάμες, ροή (Γρήγορο/48h/72h), παπούτσια & νούμερο, κάλτσες, αγαπημένα παιχνίδια, υγεία.'],
          ['Έγκριση', 'Παίκτριες → Αιτήσεις: εγκρίνεις όσες θα παίξουν. Στο Tablet μπαίνουν μόνες τους με τα στοιχεία της φόρμας.'],
          ['Φωτογραφίες', 'Φωτογραφίες → Ανά θέμα: ανεβάζεις φωτογραφία πάνω σε κάθε θέμα (TV 16:9 και κινητό). Ό,τι λείπει φαίνεται με ✗.'],
          ['Πρόβα', 'Απόψε → Πρόβα: τρέχει όλο το παιχνίδι με εικονικές παίκτριες για να δεις ότι όλα δουλεύουν. Τα δεδομένα της πρόβας σβήνονται με «Τέλος πρόβας».'],
        ]} />
      </Block>

      <Block n={3} title="Η βραδιά, βήμα-βήμα">
        <Steps items={[
          ['Απόψε', 'Admin → Απόψε: ο κωδικός της βραδιάς και τα QR για Tablet, TV και κινητά. Βλέπεις ποιες έχουν ανοιχτό κινητό και αν είναι συνδεδεμένη η TV.'],
          ['Έναρξη', 'Tablet → Η Ταινία → ΕΝΑΡΞΗ. Μετά την εισαγωγή διαλέγεις διάρκεια: Γρήγορο σετ, 48 ή 72 ώρες.'],
          ['Το Ξεκίνημα', `Καρτέλα «🆕 Ξεκίνημα, Παιχνίδια & Κάρτες» → «▶ ΕΝΑΡΞΗ ΞΕΚΙΝΗΜΑΤΟΣ». 3 στάδια: ${STAGES[1].short} → ${STAGES[2].short} → ${STAGES[3].short}. Υπάρχει και «⏭ Χωρίς Ξεκίνημα».`],
          ['Πράξεις', 'Καρτέλα «Πράξεις & ΣΤΟΠ»: ▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ → παιχνίδι → ■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ → ➡️ ΜΕΤΑΒΑΣΗ. Κάθε πράξη ανάβει μία ήπειρο στον χάρτη.'],
          ['Μέσα στην πράξη', 'Ταμπλό & Ζάρι (σειρά για ζαριά), παιχνίδια ηπείρων, σενάρια, παιχνίδια γύρων, κάρτες, ψηφιακά (Ρουλέτα, Πάνελ Ληστείας, Radar) και Τροχοί Ποινών. Στα παιχνίδια πατάς τα +1 όσο παίζεται και στο τέλος το αποτέλεσμα.'],
          ['Μετά από κάθε ήπειρο', 'Υποχρεωτική κλήρωση: μία παίκτρια κληρώνεται και γυρίζει τον Τροχό Ποινής, πριν ανοίξει η επόμενη ήπειρος.'],
          ['48h / 72h', 'Πράξεις & ΣΤΟΠ → «🗓️ Πρόγραμμα Μαραθωνίου»: βάζεις ώρα σε κάθε πράξη. Η TV δείχνει αντίστροφη μέτρηση, «🌙 Τέλος Ημέρας» και «☀️ Καλημέρα», και 15′ πριν φεύγει ειδοποίηση στα κινητά.'],
          ['Φινάλε', `Ζώνες Βίλας (+${ZONE_POINTS} η καθεμία), Ψήφος της Παρέας (+5/+3), Τελευταίο Ρίσκο (±6) και στέψη της νικήτριας.`],
          ['Τέλος', 'Πατάς «Τέλος» στο Tablet: η βραδιά αρχειοθετείται.'],
        ]} />
        <p className="pt-1">🤖 <b className="text-white">Πιλότος</b>: με τον διακόπτη «ΠΙΛΟΤΟΣ» το Tablet κάνει μόνο του τα βήματα του οδηγού· εσύ επιβλέπεις.</p>
      </Block>

      <Block n={4} title="Οι τρεις διάρκειες">
        <div className="grid gap-3 lg:grid-cols-3">
          {['quick', 'h48', 'h72'].map((k) => FORMATS[k] && (
            <div key={k} className="rounded-2xl bg-black/25 p-3">
              <div className="font-bold text-[#F7E3A8]">{FORMATS[k].label}</div>
              <div className="text-xs text-white/60">{FORMATS[k].text}</div>
              <ol className="mt-2 space-y-1 text-[13px]">
                {FORMATS[k].acts.map((a, i) => <li key={i}>{String(i + 1).padStart(2, '0')} · {a.title}{a.day ? <span className="text-white/45"> · Ημέρα {a.day}{a.when ? ` · ${a.when}` : ''}</span> : null}</li>)}
              </ol>
            </div>
          ))}
        </div>
      </Block>

      <Block n={5} title="Οι 5 ήπειροι και τα παιχνίδια τους">
        <div className="a2-chips" role="tablist">
          {CONTINENTS.map((c) => <button key={c.id} type="button" role="tab" aria-selected={cont === c.id} className="a2-chip" onClick={() => setCont(c.id)}>{c.no} · {c.short || c.name}</button>)}
        </div>
        {games.length ? (
          <ul className="mt-2 space-y-1">{games.map((g) => <li key={g.id}><b className="text-[#F7E3A8]">{g.no}</b> · {g.title} <span className="text-white/45">· {fmt(g.secs)}</span></li>)}</ul>
        ) : <p className="mt-2">Η Κλασική είναι η ήπειρος του Ξεκινήματος και του ταμπλό με το ζάρι.</p>}
        <p className="pt-2 text-white/60">Και σε κάθε ήπειρο: {SCENARIOS.length} σενάρια και {ROUND_GAMES.length} παιχνίδια γύρων. Όλα τα κείμενα και οι φωτογραφίες τους: Admin → Παιχνίδι → Όλο το παιχνίδι.</p>
      </Block>

      <Block n={6} title="Οι κάρτες">
        <ul className="space-y-1">
          {Object.entries(CARD_KINDS).map(([kind, k]) => <li key={kind}>{k.icon} <b className="text-white">{k.label}</b> — {V21_CARDS.filter((c) => c.kind === kind).map((c) => c.name).join(' · ')}</li>)}
        </ul>
      </Block>

      <Block n={7} title="Πόντοι και νίκη">
        <p>Κάθε παίκτρια ξεκινά με {START_TOKENS} Tokens. Τελική Βαθμολογία = Πόντοι + Λεία×{LOOT_TO_POINTS} + Ζώνες×{ZONE_POINTS} + Tokens που δεν χρησιμοποιήθηκαν + μπόνους φινάλε. Με Wanted 5 αφαιρούνται {WANTED5_FINAL_PENALTY} πόντοι.</p>
        <p>Νικήτρια είναι όποια έχει τη μεγαλύτερη Τελική Βαθμολογία. Λάθος πάτημα στους πόντους → «Αναίρεση» στο Tablet.</p>
      </Block>

      <Block n={8} title="Αν κάτι δεν πάει καλά">
        <ul className="space-y-2">{TROUBLESHOOTING.map((t) => <li key={t.q}><b className="text-white">{t.q}</b><div>{t.a}</div></li>)}</ul>
      </Block>
    </div>
  );
}
