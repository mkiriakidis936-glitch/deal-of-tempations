import React from 'react';
import {
  FORMATS, CONTINENTS, START_TOKENS, MIN_TOKENS, MAX_TOKENS, LOOT_TO_POINTS, ZONE_POINTS,
  TOKEN_USES, WANTED_LEVELS, TRIALS, MOVIE_CARDS, MOVIE_MISSIONS, PHASES,
} from '@/data/modes/campaignContent';
import { CONT_GAMES, SCENARIOS, ROUND_GAMES, VILLA_ZONES, TEN_GAMES, TEN_BY_ACT, contGameOf } from '@/data/modes/continentGames';
import { STAGES, STAGE1_QUESTIONS, STAGE2_QUESTIONS, CAPTURE_CARDS, DUEL_CARDS, FINAL_CARD, FREE_CARD, DEAL_CARD, TRANSITION_CARD, KICK_ANSWER_SECS } from '@/data/modes/kickoffContent';
import { V21_CARDS, CARD_KINDS } from '@/data/modes/v21Cards';
import { TOKEN_EARN } from '@/data/modes/dynamicEvents';
import { WHEELS, GAMES, CHAIR_TEXT, DOND_BOXES, DOND_OFFERS, GUESS_ITEMS, BEERPONG, MANDATORY_TEXT } from '@/data/modes/movieGames';
import { SQUARE_KINDS, BOARD_SQUARES } from '@/data/modes/movieBoard';
import { ROULETTE_TESTS, RADAR_MISSIONS, HEIST_AMOUNT } from '@/lib/digitalGames';
import { NEW_MODES } from '@/data/modes/modeRegistry';
import { GOLD_GIFT, GOLD_TRAP } from '@/lib/showExtras';
import { TROUBLESHOOTING } from '@/data/modes/guideSteps';
import { V21_PHOTOS } from '@/data/modes/v21Media';
import { buildMediaManifest, SURFACE_LABELS } from '@/lib/mediaManifest';
import { PhotoProvider, usePhotos, sectionUrl } from '@/components/admin2/photoSlots';
import { X_GAMES } from '@/data/modes/xGames'; // 24.2.0
import { EXTRA_TRIALS } from '@/data/modes/extraTrials'; // 26.0.0
import { BACH_TITLE, BACH_SUMMARY, BACH_FORM_PATH, MIN_PLAYERS as BACH_MIN, MAX_PLAYERS as BACH_MAX, PASS_POINTS } from '@/data/bachelorette'; // 26.0.0

// 22.3.0 · Admin → Απόψε → Οδηγός: ΟΛΟ το παιχνίδι από άκρη σε άκρη — τι είναι, οθόνες, ροή, Ξεκίνημα, πράξεις,
// ήπειροι, ΟΛΑ τα παιχνίδια με όλα τους τα στάδια, κάρτες, ψηφιακά, ταμπλό, δοκιμασίες, Τροχοί, παιχνίδια Tablet,
// αποστολές, εντάλματα, tokens, Μαραθώνιος, φινάλε, Admin. Όλα διαβάζονται από τα ίδια αρχεία που τρέχουν στο παιχνίδι.

const fmt = (s) => `${String(Math.floor((s || 0) / 60)).padStart(2, '0')}:${String((s || 0) % 60).padStart(2, '0')}`;
// 23.1.0 · warrant: true → «+1 Ένταλμα» (όχι «+true warrant»)
const delta = (d = {}) => Object.entries(d).filter(([, v]) => typeof v === 'number' || v === true).map(([k, v]) => v === true ? (k === 'warrant' ? '+1 Ένταλμα' : '') : `${v > 0 ? '+' : ''}${v} ${{ points: 'πόντοι', loot: 'Λεία', tokens: 'Tokens', wanted: 'Wanted', zones: 'Ζώνες' }[k] || k}`).join(', ');
const MOVIE = NEW_MODES.find((m) => m.id === 'deal_movie') || {};

// 26.0.0 · Αναζήτηση μέσα στον Οδηγό: κρύβει τις ενότητες που δεν περιέχουν τη λέξη και ανοίγει όσες την περιέχουν.
const GuideQuery = React.createContext('');
const GuideAll = React.createContext(false); // 36.0.0 · όλα ανοιχτά για τη λήψη PDF
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function Block({ n, title, children, open = false }) {
  const q = React.useContext(GuideQuery);
  const all = React.useContext(GuideAll);
  const ref = React.useRef(null);
  const [hit, setHit] = React.useState(true);
  React.useEffect(() => {
    if (!q) { setHit(true); return; }
    setHit(norm(`${title} ${ref.current?.textContent || ''}`).includes(norm(q)));
  }, [q, title]);
  return (
    <details ref={ref} className="a2-card" data-guide-block="" data-nopdf={/Φωτογραφίες: πού/.test(title) ? '' : undefined} open={all || open || (!!q && hit)} hidden={!all && !!q && !hit}>
      <summary className="a2-card__t cursor-pointer">{n}. {title}</summary>
      <div className="space-y-3 text-[14.5px] leading-relaxed text-white/80">{children}</div>
    </details>
  );
}
const H = ({ children }) => <div className="pt-2 text-[13px] font-black uppercase tracking-widest text-[#E8C26B]">{children}</div>;
const Card = ({ title, children }) => <div className="rounded-2xl bg-black/25 p-3"><div className="font-bold text-[#F7E3A8]">{title}</div><div className="text-[14px]">{children}</div></div>;
const R = ({ k, children }) => (children ? <div><b className="text-white">{k}</b> {children}</div> : null);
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

function GameFull({ g }) {
  return (
    <Card title={`${g.no} · ${g.title} · ⏱ ${fmt(g.secs)}`}>
      {g.card && <div className="my-1 rounded-xl border-l-2 border-[#E8C26B] bg-black/30 px-3 py-2"><div className="text-[12px] font-bold text-[#E8C26B]">{g.card.title}</div>{g.card.text}</div>}
      <R k="Ρόλοι:">{Object.values(g.roles || {}).map((r) => r.label + (r.optional ? ' (προαιρετικά)' : '')).join(' · ')}</R>
      <R k="Στήσιμο:">{g.setup}</R>
      <R k="Αρχή:">{g.start}</R>
      <R k="Μέση:">{g.middle}</R>
      <R k="Τέλος:">{g.end}</R>
      {g.outcomes?.length > 0 && <R k="Αποτελέσματα (κουμπιά στο Tablet):">{g.outcomes.map((o) => o.label).join(' · ')}</R>}
    </Card>
  );
}

// Κάθε θέση φωτογραφίας του app: πού εμφανίζεται, σε ποια οθόνη, με ποιο όνομα αρχείου, και αν έχει ανέβει.
const isPhoto = (e) => (e.kind === 'image' || e.kind === 'image/video' || !e.kind) && !/\.(mp4|mov|m4v|webm|mp3|wav|m4a)$/i.test(e.filename || '');
const Thumb = ({ url }) => (url ? <img src={url} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-lg object-cover" /> : <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-black/40 text-[11px] text-white/40">χωρίς φωτο</div>);
function PhotoMap() {
  const p = usePhotos();
  if (!p?.ov) return <p>Φόρτωση φωτογραφιών…</p>;
  const v21 = V21_PHOTOS.flatMap(([g, slot, title, where]) => [
    { id: `${slot}_tv`, g: `🆕 ${g}`, label: `${title} · TV`, file: `${slot}_16x9.jpg`, surf: 'TV', where, url: sectionUrl(p.ov, `${slot}_tv`), on: true },
    { id: slot, g: `🆕 ${g}`, label: `${title} · κινητό & Tablet`, file: `${slot}.jpg`, surf: 'Κινητά · Tablet', where, url: sectionUrl(p.ov, slot), on: true },
  ]);
  const skip = new Set(v21.map((r) => `deal_movie:section:${r.id}`));
  const rest = buildMediaManifest(p.ov).filter((e) => isPhoto(e) && !skip.has(e.id)).map((e) => ({
    id: e.id, g: e.groupLabel, label: e.label, file: e.filename, surf: (e.surfaces || []).map((x) => SURFACE_LABELS[x] || x).join(' · '), where: e.where, url: e.url, on: e.need !== 'inactive',
  }));
  const all = [...v21, ...rest];
  const groups = [...new Set(all.map((r) => r.g))];
  const up = all.filter((r) => r.url).length;
  return (
    <div className="space-y-2">
      <p><b className="text-white">{all.length}</b> θέσεις φωτογραφιών · <b className="text-white">{up}</b> έχουν φωτογραφία. Για αλλαγή φωτογραφίας: Admin → Περιεχόμενο → Φωτογραφίες.</p>
      {groups.map((g) => {
        const l = all.filter((r) => r.g === g);
        return (
          <details key={g} className="rounded-2xl bg-black/25 p-3">
            <summary className="cursor-pointer font-bold text-[#F7E3A8]">{g} <span className="text-white/50">({l.filter((r) => r.url).length}/{l.length})</span></summary>
            <ul className="mt-2 space-y-2">
              {l.map((r) => (
                <li key={r.id} className="flex gap-3">
                  <Thumb url={r.url} />
                  <div className="min-w-0 text-[13.5px]">
                    <b className="text-white">{r.label}</b> <span className="text-white/45">· {r.file}</span>
                    <div>📍 {r.on ? r.where : `Δεν εμφανίζεται πουθενά στο παιχνίδι. ${r.where || ''}`}</div>
                    {r.surf && <div className="text-white/55">Οθόνες: {r.surf}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

// 36.0.0 · ⬇️ Όλο το περιεχόμενο του παιχνιδιού (κάρτες, δοκιμασίες, τροχοί, παιχνίδια, κανόνες) σε ένα PDF.
function GuidePdfButton({ setAll }) {
  const [busy, setBusy] = React.useState('');
  const run = async () => {
    setBusy('Ετοιμάζεται…');
    setAll(true);
    try {
      await new Promise((r) => setTimeout(r, 400)); // να ανοίξουν όλες οι ενότητες
      const blocks = [...document.querySelectorAll('[data-guide-block]')].filter((el) => !el.hasAttribute('data-nopdf'));
      const d = new Date();
      const { elementsToPdf } = await import('@/lib/bachBook');
      await elementsToPdf(blocks, `DEAL OF TEMPATIONS - Periexomeno ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.pdf`,
        { onProgress: (i, n) => setBusy(`Σελίδες… ${Math.round((i / n) * 100)}%`) });
      setBusy('');
    } catch {
      setBusy('Δεν βγήκε το PDF. Δοκίμασε ξανά.');
    } finally {
      setAll(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={!!busy && busy !== 'Δεν βγήκε το PDF. Δοκίμασε ξανά.'} onClick={run}
        className="min-h-[52px] rounded-full px-6 text-base font-black text-black disabled:opacity-60"
        style={{ background: 'linear-gradient(180deg,#FFF1C4,#E8C26B 55%,#B8892B)' }}>
        📄 Λήψη PDF · όλο το περιεχόμενο
      </button>
      {busy && <span role="status" className="text-sm text-white/80">{busy}</span>}
    </div>
  );
}

export default function AdminGuide() {
  const [q, setQ] = React.useState('');
  const [all, setAll] = React.useState(false);
  return (
    <GuideAll.Provider value={all}>
    <GuideQuery.Provider value={q.trim()}>
    <div className="a2-page">
      <GuidePdfButton setAll={setAll} />
      <div className="a2-intro">
        <p>Όλο το <b>DEAL OF TEMPATIONS</b> από άκρη σε άκρη. Πάτα σε κάθε ενότητα για να ανοίξει. Τα παιχνίδια, οι κάρτες, οι πράξεις και τα κείμενα έρχονται από τα ίδια αρχεία που τρέχουν στο παιχνίδι — ό,τι γράφει εδώ είναι αυτό που γίνεται.</p>
      </div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔎 Αναζήτηση στον Οδηγό (π.χ. Tokens, Πόκερ, Φινάλε, ΣΤΟΠ)" className="a2-search a2-search--big w-full" aria-label="Αναζήτηση στον Οδηγό" />

      {!q && (
        <div className="a2-card">
          <div className="a2-card__t">⚡ Η βραδιά σε 8 κινήσεις</div>
          <Steps items={[
            ['Admin → Απόψε', 'Κωδικός βραδιάς, QR και ποιες μπήκαν.'],
            ['Tablet', '«Άνοιξε το Tablet & ξεκίνα» → DEAL OF TEMPATIONS → διάρκεια (Γρήγορο σετ / 48h / 72h).'],
            ['TV & κινητά', 'Η TV ανοίγει /tv (ένα πάτημα για ήχο)· οι παίκτριες σκανάρουν το QR → /play.'],
            ['Το Ξεκίνημα', 'Τα 3 στάδια· στο τέλος ανοίγει η 1η πράξη.'],
            ['Κάθε πράξη', '▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ → ό,τι γράφει ο «Τι κάνω τώρα» στο πάνω μέρος του Tablet → ■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ.'],
            ['Ανάμεσα', 'Υποχρεωτικός Τροχός μετά από κάθε ήπειρο → ➡️ ΜΕΤΑΒΑΣΗ.'],
            ['Φινάλε', '👑 ΦΙΝΑΛΕ → στέψη, αφίσα και τίτλοι τέλους στην TV.'],
            ['Τέλος', '«Τέλος» στο Tablet: η βραδιά αρχειοθετείται. Σε όλη τη βραδιά, το ΣΤΟΠ παγώνει τα πάντα.'],
          ]} />
        </div>
      )}

      <Block n={1} title="Τι είναι το παιχνίδι" open>
        <p>{MOVIE.desc}</p>
        <p>Παίζουν <b className="text-white">{MOVIE.min}–{MOVIE.max} παίκτριες</b>. Το παιχνίδι είναι ένας χάρτης με <b className="text-white">5 ηπείρους</b>· κάθε <b className="text-white">πράξη</b> ανάβει μία ήπειρο. Ξεκινά με <b className="text-white">Το Ξεκίνημα</b> (παπούτσια, κάλτσες, σύλληψη), συνεχίζει με πράξεις γεμάτες παιχνίδια, κάρτες, δοκιμασίες, ψηφιακά παιχνίδια και Τροχούς Ποινών, και τελειώνει με το <b className="text-white">Μεγάλο Φινάλε</b> και τη στέψη της νικήτριας.</p>
        <p>Κερδίζεις <b className="text-white">πόντους</b>, <b className="text-white">Λεία</b>, <b className="text-white">Tokens</b> και <b className="text-white">Ζώνες</b>. Νικήτρια είναι όποια έχει τη μεγαλύτερη <b className="text-white">Τελική Βαθμολογία</b>.</p>
        <p>Διάρκειες: {['quick', 'h48', 'h72'].map((k) => `${FORMATS[k].label} (${FORMATS[k].acts.length} πράξεις)`).join(' · ')}.</p>
        <H>Οι φάσεις του παιχνιδιού</H>
        <ul className="list-disc pl-5">{PHASES.map((p) => <li key={p.id}><b className="text-white">{p.title}</b> — {p.tags}</li>)}</ul>
      </Block>

      <Block n={2} title="Οι τρεις οθόνες">
        <p><b className="text-white">📟 Tablet (/)</b> — εδώ διευθύνεις τα πάντα. Πάνω-πάνω ο οδηγός «Τι κάνω τώρα» δείχνει το επόμενο βήμα· «Πήγαινε εκεί» ανοίγει τη σωστή καρτέλα· ο διακόπτης «🤖 ΠΙΛΟΤΟΣ» (Πιλότος) κάνει τα βήματα μόνος του. Καρτέλες: 🎲 Ταμπλό & Ζάρι · 🆕 Ξεκίνημα, Παιχνίδια & Κάρτες · 🗺️ Πράξεις & ΣΤΟΠ · 🎡 Τροχοί, Deal & Παιχνίδια · 🎰 Κλήρωση & Νύχια · 👑 Πόντοι & Κατάταξη · ⛓️ Δράση, Χοροί & Δεσίματα · 🌙 Βράδυ στον Ύπνο · 🗄️ Admin & Αρχείο.</p>
        <p><b className="text-white">📺 TV (/tv)</b> — η οθόνη για όλες: χάρτης, πράξη, χρονόμετρα, κάρτες, παιχνίδια, βαθμολογία, Παρουσιάστρια. Πάτα μία φορά πάνω της για ήχο.</p>
        <p><b className="text-white">📱 Κινητά (/play)</b> — κάθε παίκτρια μπαίνει με τον κωδικό: απαντά, ψηφίζει, ρίχνει ζάρι, παίρνει αποστολές, βλέπει πόντους, tokens και την κατάστασή της. Πάνω-πάνω ό,τι τρέχει εκείνη τη στιγμή.</p>
      </Block>

      <Block n={3} title="Πριν τη βραδιά">
        <Steps items={[
          ['Φόρμα', 'Οι καλεσμένες συμπληρώνουν τη φόρμα /forms: Στοιχεία, Δηλώσεις, 🩺 Υγεία και 📝 Επιπλέον ερωτήσεις.'],
          ['Έγκριση', 'Admin → Παίκτριες → Αιτήσεις: εγκρίνεις όσες θα παίξουν· μπαίνουν μόνες τους στο Tablet.'],
          ['Φωτογραφίες', 'Admin → Περιεχόμενο → Φωτογραφίες → 📸 Ανά θέμα: πρώτα όσα λείπουν, κινητό & TV δίπλα-δίπλα, ανέβασμα πάνω στη θέση, 🕘 Εκδόσεις (διαλέγεις ποια είναι ενεργή), 🔗 Δανεικά. Δίπλα: 🧭 Όλες οι θέσεις, Γκαλερί, Αρχεία.'],
          ['Πρόβα', 'Admin → Απόψε → Πρόβα: όλο το παιχνίδι τρέχει μόνο του με εικονικές παίκτριες (TV και κινητά δείχνουν την πρόβα): Ξεκίνημα, ταμπλό, τα 10 παιχνίδια, όλες οι κάρτες, ψηφιακά, Τροχοί, Παιχνίδια Κοριτσιών, τα 7 Παιχνίδια & Ειδικά Γεγονότα, οι 13 έξτρα δοκιμασίες, Deal or No Deal και φινάλε. Με «👰 Bachelorette» παίζει επιπλέον όλο το πρόγραμμα της νύφης (5 παιχνίδια, Τράπουλα, Τροχός Ποινών, Ανακρίσεις, δοκιμασίες Πράξεων, Θησαυρός, Κλέφτες & Αστυνόμοι, Βιβλίο). Η λίστα ελέγχου δείχνει τι έπαιξε. «Τέλος πρόβας» σβήνει τα δεδομένα της και επιστρέφει στη βραδιά.'],
          ['Ετοιμάζεις', 'TV, Tablet, φορτισμένα κινητά, παπούτσια, κάλτσες, σαγιονάρες, πιτζάμες, μάσκα ύπνου, χειροπέδες, σχοινί, καρέκλα.'],
        ]} />
      </Block>

      <Block n={4} title="Η βραδιά από την αρχή ως το τέλος">
        <Steps items={[
          ['Απόψε', 'Admin → Απόψε: κωδικός βραδιάς, QR για Tablet/TV/κινητά, ποιες έχουν ανοιχτό κινητό, αν είναι συνδεδεμένη η TV.'],
          ['Έναρξη', 'Tablet → DEAL OF TEMPATIONS → ΕΝΑΡΞΗ → εισαγωγή κανόνων → διαλέγεις διάρκεια.'],
          ['Το Ξεκίνημα', 'Τα 3 στάδια (ενότητα 5). Στο τέλος λύνονται όλα και ανοίγει η 1η πράξη.'],
          ['Κάθε πράξη', '▶ ΕΝΑΡΞΗ ΠΡΑΞΗΣ → ζάρι στο ταμπλό, παιχνίδια ηπείρου, σενάρια, παιχνίδια γύρων, κάρτες, ψηφιακά, Τροχοί → ■ ΚΛΕΙΣΙΜΟ ΠΡΑΞΗΣ (νικήτρια πράξης = όποια μάζεψε τους περισσότερους πόντους μέσα σε αυτή).'],
          ['Μετά την ήπειρο', `${MANDATORY_TEXT.title}: ${MANDATORY_TEXT.draw} ${MANDATORY_TEXT.spin}`],
          ['Μετάβαση', '➡️ ΜΕΤΑΒΑΣΗ ΣΕ ΕΠΟΜΕΝΗ ΗΠΕΙΡΟ: η TV δείχνει «Στα Προηγούμενα» και την επόμενη ήπειρο. Υπάρχει και «⚡ Έκτακτο άλμα» σε άλλη ήπειρο.'],
          ['Διάλειμμα', '⏸ ΕΝΑΡΞΗ/ΤΕΛΟΣ ΔΙΑΛΕΙΜΜΑΤΟΣ.'],
          ['Φινάλε', '👑 ΦΙΝΑΛΕ: Ζώνες, Ψήφος Παρέας, Τελευταίο Ρίσκο, Τελική Βαθμολογία, στέψη, αφίσα & τίτλοι τέλους στην TV.'],
          ['Τέλος', '«Τέλος» στο Tablet: η βραδιά αρχειοθετείται.'],
        ]} />
      </Block>

      <Block n={5} title="Το Ξεκίνημα (3 στάδια)">
        {[1, 2, 3].map((n) => <Card key={n} title={STAGES[n].title}>{STAGES[n].rule}</Card>)}
        <p>Κάθε ερώτηση έχει {KICK_ANSWER_SECS}″ για απάντηση από το κινητό (ή η διοργανώτρια πατά ✓/✗). Όποια δεν έχει παπούτσια/κάλτσες παραλείπεται στη σειρά.</p>
        <H>Στάδιο 1 · {STAGE1_QUESTIONS.length} ερωτήσεις Σωστό/Λάθος</H>
        <ol className="list-decimal space-y-1 pl-5">{STAGE1_QUESTIONS.map(([q, a]) => <li key={q}>{q} <b className="text-[#F7E3A8]">({a === 'T' ? 'Σωστό' : 'Λάθος'})</b></li>)}</ol>
        <H>Στάδιο 2 · {STAGE2_QUESTIONS.length} πικάντικες ερωτήσεις</H>
        <ol className="list-decimal space-y-1 pl-5">{STAGE2_QUESTIONS.map(([q, a]) => <li key={q}>{q} <b className="text-[#F7E3A8]">({a === 'T' ? 'Σωστό' : 'Λάθος'})</b></li>)}</ol>
        <H>Στάδιο 3 · Σύλληψη, δέσιμο και 1v1</H>
        {Object.values(CAPTURE_CARDS).map((c) => <Card key={c.title} title={c.title}>{c.text}</Card>)}
        {DUEL_CARDS.map((c) => <Card key={c.title} title={c.title}>{c.text}</Card>)}
        {[FINAL_CARD, FREE_CARD, DEAL_CARD, TRANSITION_CARD].map((c) => <Card key={c.title} title={c.title}>{c.text}</Card>)}
      </Block>

      <Block n={6} title="Οι πράξεις (Γρήγορο σετ, 48h, 72h)">
        {['quick', 'h48', 'h72'].map((k) => (
          <div key={k}>
            <H>{FORMATS[k].label} · {FORMATS[k].text}</H>
            <ol className="space-y-2">
              {FORMATS[k].acts.map((a, i) => (
                <li key={i} className="rounded-xl bg-black/25 p-2.5">
                  <b className="text-white">Πράξη {i + 1} · {a.title}</b> <span className="text-white/50">· {CONTINENTS.find((c) => c.id === a.continent)?.name}{a.day ? ` · Ημέρα ${a.day}` : ''}{a.when ? ` · ${a.when}` : ''}{a.night ? ' · νύχτα' : ''}{a.standbyAfter ? ' · μετά: Διάλειμμα' : ''}</span>
                  <div>{a.text}</div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </Block>

      <Block n={7} title="Οι 5 ήπειροι">
        {CONTINENTS.map((c) => (
          <Card key={c.id} title={`Ήπειρος ${c.no} · ${c.name}`}>
            <R k="Θέμα:">{c.motif}</R>
            <R k="Τι γίνεται:">{c.text}</R>
            <R k="Δράση:">{c.action}</R>
            <R k="Ρόλος στο παιχνίδι:">{c.role}</R>
            <R k="Γύροι:">{c.rounds}</R>
            <R k="Παιχνίδια:">{TEN_GAMES.filter((g) => g.conts.includes(c.id)).map((g) => `${g.no} ${g.title}`).join(' · ') || '—'}</R>
          </Card>
        ))}
      </Block>

      <Block n="7Β" title="Τα 10 σταθερά παιχνίδια & σε ποια πράξη παίζεται το καθένα">
        {['quick', 'h48', 'h72'].map((k) => (
          <div key={k}><H>{FORMATS[k].label}</H>
            <ol className="list-decimal pl-5">{TEN_BY_ACT[k].map((ids, i) => <li key={i}>{FORMATS[k].acts[i]?.title}: {ids.map((id) => { const g = contGameOf(id); return g ? `${g.no}. ${g.title}` : id; }).join(' + ')}</li>)}</ol>
          </div>
        ))}
        {TEN_GAMES.map((g) => <div key={g.id}><GameFull g={g} />{g.penalties && <div className="px-3 text-[13px] text-white/60">Ποινή μέσα στο παιχνίδι (χωρίς να τελειώσει): {g.penalties.map((p) => p[1]).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}</div>}</div>)}
      </Block>

      <Block n={8} title={`Παιχνίδια ηπείρων (${CONT_GAMES.length}) — όλα τα στάδια`}>
        {CONT_GAMES.map((g) => <GameFull key={g.id} g={g} />)}
      </Block>

      <Block n={9} title={`Σενάρια (${SCENARIOS.length})`}>
        {SCENARIOS.map((g) => <GameFull key={g.id} g={g} />)}
      </Block>

      <Block n={10} title={`Παιχνίδια γύρων (${ROUND_GAMES.length})`}>
        {ROUND_GAMES.map((g) => <GameFull key={g.id} g={g} />)}
      </Block>

      <Block n={11} title={`Κάρτες (${V21_CARDS.length})`}>
        {Object.entries(CARD_KINDS).map(([kind, k]) => (
          <div key={kind}>
            <H>{k.icon} {k.label}</H>
            {V21_CARDS.filter((c) => c.kind === kind).map((c) => (
              <Card key={c.id} title={`${c.no} · ${c.name}${c.secs ? ` · ⏱ ${fmt(c.secs)}` : ''}`}>
                <div className="text-[12px] font-bold text-[#E8C26B]">{c.title}</div>
                <div>{c.text}</div>
                {Object.keys(c.roles || {}).length > 0 && <R k="Ρόλοι:">{Object.values(c.roles).map((r) => r.label).join(' · ')}</R>}
                <R k="Αποτελέσματα:">{c.outcomes.map((o) => o.label).join(' · ')}</R>
              </Card>
            ))}
          </div>
        ))}
      </Block>

      <Block n={12} title="Ψηφιακά παιχνίδια">
        <Card title="🎡 Ρουλέτα Εντολών">Ο τροχός στην TV κληρώνει εκτελέστρια, στόχο και δοκιμασία. Ο στόχος αποφασίζει από το κινητό: Token Ασυλίας ή δοκιμασία. Δοκιμασίες: {ROULETTE_TESTS.map((t) => t.label).join(' · ')}.</Card>
        <Card title="🦹 Πάνελ Ληστείας">Η επιτιθέμενη ζητά +{HEIST_AMOUNT.loot} Λεία ή +{HEIST_AMOUNT.points} πόντους. Η αμυνόμενη διαλέγει από το κινητό: παράδοση ή μονομαχία (Σενάριο 1, 02:00).</Card>
        <Card title="📡 Νυχτερινό Radar">Τα φώτα σβήνουν· κάθε παίκτρια παίρνει μυστική αποστολή στο κινητό. Αποστολές: {RADAR_MISSIONS.join(' · ')}.</Card>
        <Card title="⚔️ Τελική Αναμέτρηση Ζωνών">Δύο διεκδικήτριες της τελευταίας Ζώνης κάνουν την ίδια δοκιμασία σε 2 λεπτά.</Card>
      </Block>

      <Block n={13} title={`Ταμπλό & Ζάρι (${BOARD_SQUARES.length} τετράγωνα)`}>
        <p>Στην καρτέλα «🎲 Ταμπλό & Ζάρι» κάθε παίκτρια με τη σειρά ρίχνει το ζάρι από το κινητό της και πέφτει σε τετράγωνο. Είδη: {Object.values(SQUARE_KINDS).map((k) => `${k.icon} ${k.label}`).join(' · ')}.</p>
        <ol className="space-y-1">{BOARD_SQUARES.map((s, i) => <li key={s.id}>{i}. {SQUARE_KINDS[s.kind]?.icon} <b className="text-white">{s.title}</b> — {String(s.tv).replace(/\[ΟΝΟΜΑ\]/g, '…')}</li>)}</ol>
      </Block>

      <Block n={14} title={`Δοκιμασίες (${TRIALS.length} · ${EXTRA_TRIALS.length} έξτρα)`}>
        <p>Οι έξτρα δοκιμασίες (σήμα ✨) έχουν δικό τους εργαλείο στο Tablet (χρονόμετρο, κόψιμο καλωδίου, ψηφοφορίες κ.λπ.) και μπαίνουν στη σειρά όπως όλες.</p>
        {TRIALS.map((t) => <Card key={t.id} title={`${t.icon} ${t.title}${t.extra || EXTRA_TRIALS.some((x) => x.id === t.id) ? ' · ✨ έξτρα' : ''}${t.secs ? ` · ${t.secs}″` : ''}`}>{t.text}<div className="text-white/60">Επιτυχία: {delta(t.win)} · Ποινή: {delta(t.lose)}</div></Card>)}
      </Block>

      <Block n={15} title={`Κάρτες παιχνιδιού (${MOVIE_CARDS.length})`}>
        {MOVIE_CARDS.map((c) => <Card key={c.id} title={`${c.title}${c.secs ? ` · ${c.secs}″` : ''}`}>{c.text}<div className="text-white/60">Σωστό/επιτυχία: {delta(c.win)}{c.lose ? ` · Λάθος/αποτυχία: ${delta(c.lose)}` : ''}</div></Card>)}
      </Block>

      <Block n={16} title={`Τροχοί Ποινών (${WHEELS.length})`}>
        {WHEELS.map((w) => <Card key={w.id} title={`${w.name} — ${w.subtitle}`}>{w.items.map((i) => i.title).join(' · ')}</Card>)}
        <p>Ο Τροχός γυρίζει στην υποχρεωτική κλήρωση μετά από κάθε ήπειρο, στα τετράγωνα «Τροχός Ποινής», σε λάθος/άρνηση στο Θάρρος ή Αλήθεια και στα παιχνίδια του Tablet.</p>
      </Block>

      <Block n={17} title="Παιχνίδια του Tablet & Καρέκλα Ανάκρισης">
        {GAMES.map((g) => <Card key={g.id} title={`${g.icon} ${g.no}. ${g.name}`}>{g.text}</Card>)}
        <Card title="🪑 Καρέκλα Ανάκρισης">{CHAIR_TEXT.tvEnter.text.replace('[ΟΝΟΜΑ ΠΑΙΚΤΡΙΑΣ]', 'Η παίκτρια')} {CHAIR_TEXT.tvLocked.text.replace('[ΟΝΟΜΑ ΠΑΙΚΤΡΙΑΣ]', 'Η παίκτρια')}</Card>
        <Card title="🍺 Μπιρ πονγκ">{BEERPONG.cups} ποτήρια. {BEERPONG.text.text}</Card>
        <Card title="🙈 Μάντεψε τι είναι">Αντικείμενα: {GUESS_ITEMS.join(' · ')}.</Card>
        <Card title="💼 Deal or No Deal">Κουτιά: {DOND_BOXES.map((b) => b.label).join(' · ')}. Προσφορές: {DOND_OFFERS.join(' · ')}.</Card>
        <Card title="✨ Στούντιο">Χρυσή Βαλίτσα (όποια την αρπάξει πρώτη: δώρο +{GOLD_GIFT} ή παγίδα −{GOLD_TRAP}), Τελικός 2 φιναλίστ, Ταμπλό ποινών, Δώρο · 3 κουτιά, Γυάλινο γοβάκι, Ποια από εμάς;, Ψηφοφορία «look της βραδιάς», Παρουσιάστρια.</Card>
      </Block>

      <Block n={18} title="Αποστολές, εντάλματα, Καταζητούμενη, Tokens">
        <H>Μυστικές αποστολές (στο κινητό)</H>
        {MOVIE_MISSIONS.map((m) => <Card key={m.id} title={`${m.title} · +${m.reward}`}>{m.text}</Card>)}
        <H>Επίπεδα Wanted</H>
        <ul className="space-y-1">{WANTED_LEVELS.map((w) => <li key={w.level}><b className="text-white">{w.level} · {w.label}</b> — {w.text}</li>)}</ul>
        <H>Tokens ({MIN_TOKENS}–{MAX_TOKENS} · ξεκινάς με {START_TOKENS})</H>
        <p>Κάθε παίκτρια έχει πάντα από <b className="text-white">{MIN_TOKENS} έως {MAX_TOKENS} Tokens</b>: καμία δεν πέφτει κάτω από {MIN_TOKENS}. Πληρώνεις Token μόνο αν σου μένει τουλάχιστον {MIN_TOKENS} μετά την πληρωμή· αλλιώς το κουμπί είναι κλειστό σε Tablet και κινητό.</p>
        <ul className="space-y-1">{TOKEN_USES.map((t) => <li key={t.id}>{t.icon} <b className="text-white">{t.label}</b> ({t.cost} Token) — {t.text}</li>)}</ul>
        <p>Κερδίζεις +1 Token (Tablet → Σκορ → «🪙 +1 Token για»):</p>
        <ul className="space-y-1">{TOKEN_EARN.map((t) => <li key={t.id}>{t.icon} <b className="text-white">{t.label}</b> — {t.text}</li>)}</ul>
        <p>Μέγιστο 1 χρήση Token ανά γύρο. Διάλειμμα ημέρας: +1 Token στην τελευταία.</p>
        <p>Κάρτες Δράσης (12), Ληστείας (12) και Ειδικά Γεγονότα (Διπλά Εντάλματα, Ανατροπή Κορυφής, Συμφωνίες): Tablet → «🆕 Ξεκίνημα, Παιχνίδια & Κάρτες» → «🃏 Κάρτες» · Admin → Περιεχόμενο → Κείμενα.</p>
      </Block>

      {/* 24.2.0 · Παιχνίδια & Ειδικά Γεγονότα από τις παλιές μηχανές */}
      <Block n="18β" title={`Παιχνίδια & Ειδικά Γεγονότα (${X_GAMES.length})`}>
        <p className="mb-2 text-white/70">Tablet → «Ξεκίνημα, Παιχνίδια & Κάρτες» → «🎲 Παιχνίδια & Ειδικά Γεγονότα». Τα Γεγονότα (⚡) ανοίγουν μόνο στις ηπείρους 2 και 4.</p>
        {X_GAMES.map((g) => <Card key={g.id} title={`${g.icon} ${g.title}${g.kind === 'event' ? ' · ⚡ Γεγονός' : ''}`}>{g.text}</Card>)}
      </Block>
      <Block n={19} title="Μαραθώνιος 48h / 72h">
        <p>Πράξεις & ΣΤΟΠ → «🗓️ Πρόγραμμα Μαραθωνίου»: βάζεις μέρα & ώρα σε κάθε πράξη. Η TV δείχνει αντίστροφη μέτρηση στο Διάλειμμα και στη μετάβαση· τα κινητά την ώρα. Η πράξη ξεκινά όταν πατήσεις ΕΝΑΡΞΗ.</p>
      </Block>

      <Block n={20} title="Φινάλε, Τελική Βαθμολογία & νίκη">
        <p><b className="text-white">Ζώνες Βίλας</b> (+{ZONE_POINTS} η καθεμία): {VILLA_ZONES.join(' · ')}.</p>
        <p><b className="text-white">Ψήφος της Παρέας</b>: +5 / +3 από τα κινητά. <b className="text-white">Τελευταίο Ρίσκο</b>: ±6.</p>
        <p><b className="text-white">Τελική Βαθμολογία</b> = Πόντοι + Λεία×{LOOT_TO_POINTS} + Ζώνες×{ZONE_POINTS} + μπόνους φινάλε (Ψήφος Παρέας, Τελευταίο Ρίσκο).</p>
        <p>Νικήτρια = η μεγαλύτερη Τελική Βαθμολογία. Η TV κάνει τη στέψη, δείχνει την αφίσα της βραδιάς και τους τίτλους τέλους.</p>
      </Block>

      <Block n={21} title="Φωτογραφίες: πού εμφανίζεται η καθεμία">
        <PhotoProvider><PhotoMap /></PhotoProvider>
      </Block>

      <Block n="21γ" title="🆕 Νέα της 29.0.0 · Glam Party 18+ & VIP">
        <Steps items={[
          ['🎲 Bach-Ville (Bachelorette)', 'Tablet → 👰 Bachelorette → «🥂 Glam Party 18+» → «Άνοιξε το Ταμπλό». Πατάς «🎲 Ζάρι» για όποια έχει σειρά· η TV δείχνει τα 28 τετράγωνα και ανοίγει την πρόκληση (χρονόμετρο, ΠΑΣΟ, Βέτο). FINISH +5.'],
          ['👙 Drop Your Panties', '«Άνοιξε τις δηλώσεις» → κάθε κοπέλα δηλώνει κρυφά χρώμα & στυλ από το κινητό. «Νέο κομμάτι στην TV» → η παρέα ψηφίζει → «🔓 Αποκάλυψη» (σωστή +2 · καμία σωστή → +2 στην κάτοχο) → εντολή δεσίματος για την κάτοχο.'],
          ['🎯 Bra Pong', 'Αληθινά μπαλάκια σε 6 στόχους στον τοίχο. Διαλέγεις ποια ρίχνει και πατάς τον στόχο που χτύπησε (ή «Άστοχη») → η TV δείχνει την πρόκληση. Και οι 6 → +2 σε όλες.'],
          ['🎬 Πρόβα (29.1.0)', 'Η αυτόματη πρόβα δοκιμάζει πλέον και όλα τα νέα: Τεστ πριν τη βραδιά, Φωνή, τα 12 κουμπιά DJ, εντολές από το κινητό (μέσω server), VIP (−2 → −4, έντονες πρώτες, μυστικό στην TV), Glam Party και το Μοντάζ φινάλε. Στο τέλος η αναφορά γράφει ✅ ή ⚠️ για το καθένα.'],
          ['💎 VIP προσκλήσεις', 'Admin → Σύστημα → Προχωρημένα → Προσκλήσεις: μία πρόσκληση ανά κοπέλα (όνομα, πότε, μήνυμα) → Αντιγραφή / WhatsApp / QR. Η φόρμα της πάει στις Αιτήσεις· ✅ όταν τη συμπληρώσει.'],
          ['💎 VIP βραδιά', 'Στην Κονσόλα του Tablet πατάς «💎 VIP»: σήμα σε TV & κινητά, Εναλλακτική −4, οι πιο έντονες δοκιμασίες πρώτες (🔥) και οι πιο έντονες ποινές του Τροχού συχνότερα. Το πάνελ «💎 VIP» δείχνει τι θέλει οπωσδήποτε κάθε κοπέλα, τη λέξη ΣΤΟΠ της και τα μυστικά της («🗣️ Ως Ποια το είπε;»).'],
        ]} />
      </Block>
      <Block n="21β" title="🆕 Νέα της 28.0.0">
        <Steps items={[
          ['🎧 DJ Κονσόλα & 🎙️ Φωνή', 'Στο Tablet: 12 ήχοι που παίζουν αμέσως στην TV, η Φωνή παρουσιαστή (ON/OFF) και «🗣️ Πες στην TV».'],
          ['📱 Κονσόλα στο κινητό', 'Admin → Απόψε → «📱 Κονσόλα στο κινητό» (/host): επόμενο βήμα, ΣΤΟΠ, Διάλειμμα, Αναίρεση, αποτελέσματα, ±1 πόντος. Το Tablet πρέπει να μένει ανοιχτό.'],
          ['✅ Τεστ πριν τη βραδιά', 'Tablet → «Πριν ξεκινήσεις» → «▶ Τεστ τώρα»: η TV κάνει «ντινγκ», τα κινητά δονούνται και βλέπεις ποιος απάντησε.'],
          ['🎞️ Μοντάζ φινάλε', 'Στους τίτλους τέλους: οι σέλφι, τα Paparazzi και οι στιγμές της βραδιάς με μουσική.'],
        ]} />
      </Block>
      <Block n="21α" title="🆕 Νέα της 27.0.0">
        <Steps items={[
          ['🎬 Σκηνοθέτης', 'Στην κορυφή του Tablet: προτείνει το επόμενο βήμα της βραδιάς → «▶ Κάνε το» ή «⏭ Όχι τώρα». Αποτελέσματα (κέρδισε/έχασε, επιλογές) ποτέ μόνος του: «⏳ Περιμένει εσένα».'],
          ['↩ Συνέχεια', 'Αν ξανανοίξει το Tablet σε βραδιά που τρέχει, δείχνει πού είχε μείνει (πράξη, τελευταία κίνηση, τι είναι ανοιχτό).'],
          ['⚖️ Ισοβαθμία', 'ΠΑΣΟ σε δοκιμασία = −2 πόντοι (το ΣΤΟΠ δεν κοστίζει ποτέ). Πόντοι → Λεία → λιγότερα ΠΑΣΟ → Tokens → κατακτήσεις. Αν είναι ίσες σε όλα: Μονομαχία, και η νικήτριά της παίρνει τη στέψη.'],
          ['📊 Ζωντανή κατάταξη', 'Στην TV ▲/▼ δίπλα σε όποια άλλαξε θέση και «⚡ ΑΝΑΤΡΟΠΗ!» όταν αλλάζει η πρώτη· στο κινητό «▲ 2 θέσεις».'],
          ['🚨 ΚΑΤΑΖΗΤΕΙΤΑΙ', 'Όταν ανεβαίνει η Καταζητούμενη μιας παίκτριας, η TV δείχνει αφίσα γουέστερν με τη σέλφι της.'],
          ['🕵️ Μυστικός Στόχος', 'Tablet → Παιχνίδια/Φινάλε → «Μοίρασε στόχους». Ένας κρυφός στόχος ανά παίκτρια για όλη τη βραδιά, έλεγχος αυτόματα· στο Φινάλε «Αποκάλυψη στην TV» (+3).'],
          ['📱 Μάχη Κινητών', '3 παιχνίδια για όλες μαζί: πιο γρήγορο πάτημα, πιο δυνατό κούνημα, πιο γρήγορη αντίδραση. 1η +3 · 2η +2 · 3η +1.'],
          ['👹 Τελικός Εχθρός', 'Πριν τη στέψη: όλες χτυπούν μαζί στο κινητό 45″. Αν πέσει, όλες +2· αν δεν συγχρονίζονται, ξαναπαίρνει ζωή.'],
          ['📸 Paparazzi', 'Όσο κάνει δοκιμασία άλλη παίκτρια, στα κινητά εμφανίζεται «📸 Paparazzi»: η φωτογραφία πετάγεται στην TV και μπαίνει στο Βιβλίο.'],
          ['📕 Βιβλίο της Βραδιάς', 'PDF και για την κανονική βραδιά: Φινάλε του Tablet ή Admin → Βραδιές.'],
        ]} />
      </Block>

      <Block n="21β" title="👰 Bachelorette Edition">
        <p><b className="text-white">{BACH_TITLE}</b> — {BACH_SUMMARY}</p>
        <p>{BACH_MIN}–{BACH_MAX} παίκτριες. Ίδιος χάρτης, ίδιες πράξεις, σκορ, Λεία, Tokens, Ζώνες, ΣΤΟΠ και ΠΑΣΟ (−{PASS_POINTS} πόντοι) με το βασικό παιχνίδι· από πάνω μπαίνουν τα δικά της παιχνίδια, τα μυστικά της παρέας, οι αποστολές και η στέψη της νύφης.</p>
        <Steps items={[
          ['Φόρμα', `Η νύφη ή η κουμπάρα συμπληρώνει το ${BACH_FORM_PATH}: παρέα, χρώμα και ερωτήσεις για τη νύφη.`],
          ['Admin', 'Παίκτριες → 👰 Bachelorette: εγκρίνεις τη φόρμα και ετοιμάζεις τη βραδιά.'],
          ['Βραδιά', 'Tablet, TV και κινητά δουλεύουν όπως στη βασική βραδιά, με τα χρώματα και τα παιχνίδια του Bachelorette.'],
          ['Βιβλίο της Νύφης', 'Στο Φινάλε του Tablet: «📕 PDF με φωτογραφίες» (A4 με σέλφι, κατάταξη, κεφάλαια, στιγμές και μυστικά). Και από Admin → Bachelorette → «📕 PDF».'],
        ]} />
      </Block>

      <Block n={22} title="Το Admin">
        <ul className="space-y-1">
          <li><b className="text-white">Απόψε</b> — η βραδιά, Πρόβα, Οδηγός.</li>
          <li><b className="text-white">Παίκτριες</b> — απόψε (και ποιες είναι συνδεδεμένες), Αιτήσεις, Bachelorette, Κάρτες παικτριών.</li>
          <li><b className="text-white">Περιεχόμενο</b> — Κείμενα, 🧭 Φωτογραφίες · όλες οι θέσεις, Site, Φόρμες.</li>
          <li><b className="text-white">Σύστημα</b> — Ρυθμίσεις, Αντίγραφα, Προχωρημένα (QR, φώτα, ήχος, δώρα, ειδοποιήσεις, στατιστικά, προσκλήσεις, διοργανώσεις, όλες οι θέσεις φωτογραφιών, εκδόσεις, παρτίδες, υγεία).</li>
        </ul>
        <p>Στο κινητό: οι 4 ενότητες είναι στην κάτω μπάρα, οι καρτέλες κάθε ενότητας από πάνω, 🔎 αναζήτηση σε όλο το Admin πάνω δεξιά.</p>
      </Block>

      <Block n={23} title="Αν κάτι δεν πάει καλά">
        <ul className="space-y-2">{TROUBLESHOOTING.map((t) => <li key={t.q}><b className="text-white">{t.q}</b><div>{t.a}</div></li>)}</ul>
      </Block>
      {q && <p className="a2-muted">Δεν βλέπεις αυτό που ψάχνεις; Δοκίμασε μια άλλη λέξη ή σβήσε την αναζήτηση.</p>}
    </div>
    </GuideQuery.Provider>
    </GuideAll.Provider>
  );
}
