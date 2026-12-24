import React, { useMemo, useState } from 'react';
import { STAGES, STAGE1_QUESTIONS, STAGE2_QUESTIONS, CAPTURE_CARDS, DUEL_CARDS, FINAL_CARD, FREE_CARD } from '@/data/modes/kickoffContent';
import { CONT_GAMES, SCENARIOS, ROUND_GAMES, TEN_GAMES } from '@/data/modes/continentGames';
import { V21_CARDS, CARD_KINDS } from '@/data/modes/v21Cards';
import { ROULETTE_TESTS, RADAR_MISSIONS, HEIST_AMOUNT } from '@/lib/digitalGames';
import { CONTINENTS } from '@/data/modes/campaignContent';
import { VILLA_ZONES } from '@/data/modes/continentGames';
import { PhotoProvider, PhotoPair, PhotoMessage } from '@/components/admin2/photoSlots';

// 22.0.0 · Νέο Admin → ΠΑΙΧΝΙΔΙ: όλο το παιχνίδι σε ένα σημείο — κάθε θέμα με το κείμενό του (όπως βγαίνει στην TV)
// και τις φωτογραφίες του (TV & κινητό) μαζί, με ανέβασμα πάνω στο θέμα.

const fmt = (s) => `${String(Math.floor((s || 0) / 60)).padStart(2, '0')}:${String((s || 0) % 60).padStart(2, '0')}`;
const contName = (id) => CONTINENTS.find((c) => c.id === id)?.name || '';

const TABS = [
  ['kick', '🚪 Το Ξεκίνημα'],
  ['ten', '🎬 Τα 10 παιχνίδια'],
  ['cont', '🌍 Παιχνίδια ηπείρων'],
  ['scenario', '⛓️ Σενάρια'],
  ['round', '🔁 Παιχνίδια γύρων'],
  ['cards', '🃏 Κάρτες'],
  ['digital', '📱 Ψηφιακά'],
  ['finale', '🏆 Φινάλε'],
];

function Item({ no, title, meta, slot, children, search }) {
  const [open, setOpen] = useState(false);
  if (search && !`${no} ${title} ${meta || ''}`.toLocaleLowerCase('el-GR').includes(search)) return null;
  return (
    <article className="a2-item">
      <button type="button" className="a2-item__head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {no && <span className="a2-item__no">{no}</span>}
        <span className="a2-item__title">{title}</span>
        {meta && <span className="a2-item__meta">{meta}</span>}
        <span className="a2-item__chev" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="a2-item__body">
          <div className="a2-item__text">{children}</div>
          {slot && <PhotoPair slot={slot} />}
        </div>
      )}
    </article>
  );
}

const Row = ({ k, children }) => (children ? <p className="a2-row"><b>{k}</b> {children}</p> : null);

function GameItem({ g, search }) {
  return (
    <Item no={g.no} title={g.title} meta={`⏱ ${fmt(g.secs)}${g.cont ? ` · ${contName(g.cont)}` : ''}`} slot={g.photo} search={search}>
      {g.card && <div className="a2-tvcard"><div className="a2-tvcard__t">{g.card.title}</div><div>{g.card.text}</div></div>}
      <Row k="Ρόλοι:">{Object.values(g.roles || {}).map((r) => r.label + (r.optional ? ' (προαιρετικά)' : '')).join(' · ')}</Row>
      <Row k="Στήσιμο:">{g.setup}</Row>
      <Row k="Αρχή:">{g.start}</Row>
      <Row k="Μέση:">{g.middle}</Row>
      <Row k="Τέλος:">{g.end}</Row>
      {g.outcomes?.length > 0 && <Row k="Αποτελέσματα στο Tablet:">{g.outcomes.map((o) => o.label).join(' · ')}</Row>}
    </Item>
  );
}

function Questions({ list }) {
  return (
    <ol className="a2-qs">
      {list.map(([q, a], i) => <li key={i}><span className={a === 'T' ? 'a2-ok' : 'a2-miss'}>{a === 'T' ? 'Σωστό' : 'Λάθος'}</span> {q}</li>)}
    </ol>
  );
}

export default function GameCatalog() {
  const [tab, setTab] = useState('kick');
  const [q, setQ] = useState('');
  const search = q.trim().toLocaleLowerCase('el-GR');
  const counts = useMemo(() => ({ kick: 3, ten: TEN_GAMES.length, cont: CONT_GAMES.length, scenario: SCENARIOS.length, round: ROUND_GAMES.length, cards: V21_CARDS.length, digital: 3, finale: 3 }), []);

  return (
    <PhotoProvider>
      <div className="a2-page">
        <div className="a2-intro">
          <p>Όλο το παιχνίδι όπως παίζεται: πάτα σε ένα θέμα για να δεις το κείμενό του (αυτό που βγαίνει στην TV) και τις φωτογραφίες του. Η φωτογραφία ανεβαίνει εδώ, πάνω στο θέμα.</p>
          <input className="a2-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Αναζήτηση (π.χ. hogtie, 2.2, Ρουλέτα)…" />
        </div>
        <div className="a2-chips" role="tablist">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className="a2-chip" onClick={() => setTab(id)}>{label} <small>{counts[id]}</small></button>
          ))}
        </div>

        {tab === 'kick' && (
          <div className="a2-list">
            {[1, 2, 3].map((n) => (
              <Item key={n} no={`Στάδιο ${n}`} title={STAGES[n].short} slot={STAGES[n].photo} search={search}>
                <div className="a2-tvcard"><div className="a2-tvcard__t">{STAGES[n].title}</div><div>{STAGES[n].rule}</div></div>
                {n === 1 && <><Row k="Ερωτήσεις Σωστό/Λάθος:">{STAGE1_QUESTIONS.length}</Row><Questions list={STAGE1_QUESTIONS} /></>}
                {n === 2 && <><Row k="Πικάντικες ερωτήσεις Σωστό/Λάθος:">{STAGE2_QUESTIONS.length}</Row><Questions list={STAGE2_QUESTIONS} /></>}
                {n === 3 && (
                  <>
                    {Object.values(CAPTURE_CARDS).map((c) => <div key={c.title} className="a2-tvcard"><div className="a2-tvcard__t">{c.title}</div><div>{c.text}</div></div>)}
                    {[...DUEL_CARDS, FINAL_CARD, FREE_CARD].map((c) => <div key={c.title} className="a2-tvcard"><div className="a2-tvcard__t">{c.title}</div><div>{c.text}</div></div>)}
                  </>
                )}
              </Item>
            ))}
            <Item no="Φόρμα" title="Χρώμα νυχιών ποδιών" meta="Φόρμα συμμετοχής" slot="v21_start_form_nails" search={search}><Row k="">Κάθε κοπέλα δηλώνει στη φόρμα το χρώμα των νυχιών της· αποφασίζει το δέσιμο του Σταδίου 3.</Row></Item>
            <Item no="Στάδιο 3" title="Ίδια νύχια, ίδιο δέσιμο" slot="v21_start_stage3_same_nails" search={search}><Row k="">{CAPTURE_CARDS.same.text}</Row></Item>
            <Item no="Στάδιο 3" title="Αναμέτρηση 1v1 & γαργάλημα" slot="v21_start_stage3_1v1" search={search}><Row k="">{STAGES[3].rule}</Row></Item>
            <Item no="Στάδιο 3" title="Η νικήτρια λύνει μία" slot="v21_start_stage3_untie" search={search}><Row k="">{FREE_CARD.text}</Row></Item>
          </div>
        )}

        {tab === 'ten' && <div className="a2-list">{TEN_GAMES.map((g) => <GameItem key={g.id} g={g} search={search} />)}</div>}
        {tab === 'cont' && <div className="a2-list">{CONT_GAMES.map((g) => <GameItem key={g.id} g={g} search={search} />)}</div>}
        {tab === 'scenario' && <div className="a2-list">{SCENARIOS.map((g) => <GameItem key={g.id} g={g} search={search} />)}</div>}
        {tab === 'round' && <div className="a2-list">{ROUND_GAMES.map((g) => <GameItem key={g.id} g={g} search={search} />)}</div>}

        {tab === 'cards' && (
          <div className="a2-list">
            {Object.entries(CARD_KINDS).map(([kind, k]) => (
              <section key={kind} className="a2-group">
                <h3 className="a2-group__t">{k.icon} {k.label} <small>{V21_CARDS.filter((c) => c.kind === kind).length}</small></h3>
                <Item no="Φωτογραφία" title={`Φωτογραφία για ${k.label}`} slot={k.photo} search={search}><Row k="">Μία φωτογραφία για όλες τις κάρτες αυτού του είδους.</Row></Item>
                {V21_CARDS.filter((c) => c.kind === kind).map((c) => (
                  <Item key={c.id} no={c.no} title={c.name} meta={c.type} search={search}>
                    <div className="a2-tvcard"><div className="a2-tvcard__t">{c.title}</div><div>{c.text}</div></div>
                    {Object.keys(c.roles || {}).length > 0 && <Row k="Ρόλοι:">{Object.values(c.roles).map((r) => r.label).join(' · ')}</Row>}
                    <Row k="Αποτελέσματα στο Tablet:">{c.outcomes.map((o) => o.label).join(' · ')}</Row>
                  </Item>
                ))}
              </section>
            ))}
          </div>
        )}

        {tab === 'digital' && (
          <div className="a2-list">
            <Item no="Ψηφιακό" title="Ρουλέτα Εντολών" slot="v21_d1_command_roulette" search={search}>
              <Row k="">Ο τροχός στην TV διαλέγει εκτελέστρια, στόχο και δοκιμασία. Ο στόχος αποφασίζει στο κινητό: Token Ασυλίας ή δοκιμασία.</Row>
              <Row k="Δοκιμασίες:">{ROULETTE_TESTS.map((t) => t.label).join(' · ')}</Row>
            </Item>
            <Item no="Ψηφιακό" title="Πάνελ Ληστείας" slot="v21_d2_heist_panel" search={search}>
              <Row k="">Η επιτιθέμενη ζητά λεία ή πόντους. Η αμυνόμενη διαλέγει στο κινητό: παράδοση ή μονομαχία (Σενάριο 1, 02:00).</Row>
              <Row k="Ποσό:">{`+${HEIST_AMOUNT.loot} Λεία ή +${HEIST_AMOUNT.points} πόντοι`}</Row>
            </Item>
            <Item no="Ψηφιακό" title="Νυχτερινό Radar" slot="v21_d3_night_radar" search={search}>
              <Row k="">Κάθε κοπέλα παίρνει μυστική αποστολή στο κινητό της.</Row>
              <Row k="Αποστολές:">{RADAR_MISSIONS.join(' · ')}</Row>
            </Item>
            <Item no="5Δ" title="Τελική Αναμέτρηση Ζωνών" slot="v21_d4_final_zone_duel" search={search}>
              <Row k="">Δύο διεκδικήτριες της τελευταίας Ζώνης κάνουν την ίδια δοκιμασία σε 2 λεπτά.</Row>
            </Item>
          </div>
        )}

        {tab === 'finale' && (
          <div className="a2-list">
            <Item no="Φινάλε" title="Ζώνες Βίλας (+3 η καθεμία)" slot="v21_fin_villa_zones" search={search}><Row k="Ζώνες:">{VILLA_ZONES.join(' · ')}</Row></Item>
            <Item no="Φινάλε" title="Ψήφος της Παρέας (+5/+3)" slot="v21_fin_party_vote" search={search}><Row k="">Όλες ψηφίζουν από το κινητό· τα αποτελέσματα βγαίνουν στην TV.</Row></Item>
            <Item no="Φινάλε" title="Στέψη Νικήτριας" slot="v21_fin_crowning" search={search}><Row k="">Νικήτρια είναι όποια έχει τη μεγαλύτερη Τελική Βαθμολογία.</Row></Item>
          </div>
        )}
      </div>
      <PhotoMessage />
    </PhotoProvider>
  );
}
