import {floors} from '@/tower/core';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { appApi, request } from '@/api/apiClient';
import { NEW_MODES as ALL_NEW_MODES, durationLabel } from '@/data/modes/modeRegistry';
import { isPlayableMode, MOVIE_MODE_ID, MOVIE_CONTINENT_MODE_IDS } from '@/data/gameConfig';

// 15.0.0 · Στη φόρμα μόνο ό,τι ξεκινά (η Ταινία)· τα υπόλοιπα είναι πλέον ήπειροι της.
const NEW_MODES = ALL_NEW_MODES.filter((m) => isPlayableMode(m.id));
import { movieArt } from '@/lib/movieArt'; // 21.0.0
import CustomFormQuestions from '@/components/forms/CustomFormQuestions';
import { GAMES } from '@/data/modes/movieGames';
import { FORMATS } from '@/data/modes/campaignContent';
import { FormShell, Section, Field, TextInput, TextArea, ChoiceGroup, Scale, Toggle, ConsentCheck, FooterBar, SuccessScreen, formImageFor } from '@/components/forms/FormKit';
import { sitePhotoPool } from '@/components/site/SiteV2'; // 5.0

const NAIL_COLORS = [
  { id: 'Red', label: 'Κόκκινο', icon: '🔴' }, { id: 'Pink', label: 'Ροζ', icon: '🩷' }, { id: 'White', label: 'Άσπρο', icon: '⚪' }, { id: 'Black', label: 'Μαύρο', icon: '⚫' },
  { id: 'Nude', label: 'Nude', icon: '🤎' }, { id: 'French', label: 'Γαλλικό', icon: '💅' }, { id: 'Blue', label: 'Μπλε', icon: '🔵' }, { id: 'Purple', label: 'Μωβ', icon: '🟣' },
  { id: 'Green', label: 'Πράσινο', icon: '🟢' }, { id: 'Orange', label: 'Πορτοκαλί', icon: '🟠' }, { id: 'Gold', label: 'Χρυσό', icon: '✨' }, { id: 'Silver', label: 'Ασημί', icon: '🤍' }, { id: 'None', label: 'Χωρίς', icon: '⭕' },
  // 21.0.0 · για να μην αποκαλύπτεται εκ των προτέρων· η διοργανώτρια ελέγχει μόνο στο Στάδιο 3
  { id: 'Hidden', label: 'Δεν θέλω να πω', icon: '🤫' },
];
const MOVIE_FORMATS = Object.values(FORMATS).map((f) => ({ id: f.id, label: f.label, icon: '🎬' }));
const SHOES = [{ id: 'sneakers', label: 'Αθλητικά', icon: '👟' }, { id: 'heels', label: 'Τακούνια', icon: '👠' }, { id: 'boots', label: 'Μποτάκια', icon: '🥾' }, { id: 'flats', label: 'Μπαλαρίνες', icon: '🥿' }, { id: 'flipflops', label: 'Σαγιονάρες', icon: '🩴' }];
const SOCKS = [{ id: 'short', label: 'Κοντές', icon: '🧦' }, { id: 'long', label: 'Ψηλές', icon: '🧦' }, { id: 'fluffy', label: 'Χνουδωτές', icon: '☁️' }, { id: 'none', label: 'Χωρίς', icon: '⭕' }];

// Φόρμα συμμετοχής για τα διαθέσιμα νέα modes: η καλεσμένη διαλέγει ένα ή περισσότερα.
export default function ModeForm() {
  const [params] = useSearchParams();
  const tower=params.get('experience')==='tower';
  const [groupSummer, setGroupSummer] = useState(false); // 26.0.0 · και από την κράτηση της παρέας
  const summer=params.get('edition')==='summer'||groupSummer; // 25.0.0 · Summer Edition
  const rawFirst = params.get('mode');
  const first = MOVIE_CONTINENT_MODE_IDS.includes(rawFirst) ? MOVIE_MODE_ID : rawFirst;
  const sessionCode = params.get('sessionCode') || params.get('code') || '';
  const groupCode = /^DOT-[A-Z0-9]{6}$/.test(params.get('group') || '') ? params.get('group') : ''; // 23.0.0 · κοινός σύνδεσμος παρέας
  const [form, setForm] = useState({
    name: '',
    // 15.3.0 · Μία μόνο εμπειρία (η Ταινία): επιλέγεται μόνη της — η φόρμα ξεκινά κατευθείαν από τα στοιχεία.
    mode: NEW_MODES.some((m) => m.id === first) ? first : (NEW_MODES.length === 1 ? NEW_MODES[0].id : ''),
    adult: false,
    pajamaStyle: '',
    nailColor: 'Pink',
    bringsOwnSlippers: true,
    slipperType: '',
    footSensitivity: 3,
    ticklish: 3,
    safeWordConfirmed: false,
    customAnswers: {},
    email: '', phone: '',
    movieFormat: 'h48', shoeType: 'sneakers', shoeSize: '', sockType: 'short', health: '', favGames: [],
  });
  // 23.1.0 · «Ξανά μαζί»: με τον προσωπικό σύνδεσμο της προηγούμενης φοράς, η φόρμα έρχεται συμπληρωμένη (18+ και λέξη ασφαλείας ξανά από την ίδια).
  const prefill = params.get('prefill') || '';
  useEffect(() => {
    if (!prefill) return;
    request('GET', `/api/site23/prefill/${encodeURIComponent(prefill)}`).then((p) => {
      const mp = p.movieProfile || {};
      setForm((f) => ({ ...f, ...Object.fromEntries(['name', 'email', 'phone', 'pajamaStyle', 'slipperType'].filter((k) => typeof p[k] === 'string').map((k) => [k, p[k]])),
        ...(typeof p.bringsOwnSlippers === 'boolean' ? { bringsOwnSlippers: p.bringsOwnSlippers } : {}),
        ...(p.footSensitivity ? { footSensitivity: Number(p.footSensitivity) } : {}), ...(p.ticklish ? { ticklish: Number(p.ticklish) } : {}),
        ...(p.nailColor ? { nailColor: NAIL_COLORS.find((c) => c.label === p.nailColor || c.id === p.nailColor)?.id || f.nailColor } : {}),
        ...(mp.format && mp.format !== 'tower' && !groupCode ? { movieFormat: mp.format } : {}), /* 25.1.0 · με νέα κράτηση μετρά η διάρκειά της */ ...(mp.shoeType ? { shoeType: mp.shoeType } : {}), ...(mp.shoeSize ? { shoeSize: String(mp.shoeSize) } : {}),
        ...(mp.sockType ? { sockType: mp.sockType } : {}), ...(typeof mp.health === 'string' ? { health: mp.health } : {}), ...(Array.isArray(mp.favGames) ? { favGames: mp.favGames } : {}) }));
    }).catch(() => {});
  }, [prefill]);
  // 25.1.0 · Η διάρκεια (Γρήγορο / 48h / 72h) έρχεται αυτόματα από την εμπειρία της κράτησης· αλλάζει χειροκίνητα.
  useEffect(() => {
    if (!groupCode) return;
    request('GET', `/api/site23/group/${encodeURIComponent(groupCode)}`).then((g) => {
      if (g?.format && g.format !== 'tower' && MOVIE_FORMATS.some((x) => x.id === g.format)) setForm((f) => ({ ...f, movieFormat: g.format }));
      if (g?.edition === 'summer') setGroupSummer(true);
    }).catch(() => {});
  }, [groupCode]);
  const single = NEW_MODES.length === 1;
  const [step, setStep] = useState((first && NEW_MODES.some((m) => m.id === first)) || single ? 1 : 0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [customQuestionsValid, setCustomQuestionsValid] = useState(true);
  const [customCount, setCustomCount] = useState(0);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const selectMode = (id) => set('mode', id);
  const has = (...ids) => ids.includes(form.mode);
  const pajamaish = has('pedi_glam', 'pedi_extended', 'lockdown', 'marathon_4h', 'villa_takeover', 'deal_movie');
  const movie = has('deal_movie');
  const toggleIn = (k, id) => setForm((f) => ({ ...f, [k]: f[k].includes(id) ? f[k].filter((x) => x !== id) : [...f[k], id] }));
  // Επικοινωνία: email + κινητό για να επικοινωνήσει η διοργανώτρια (χωρίς αυτόματα email).
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const canSend = form.name.trim() && emailOk && NEW_MODES.some((m) => m.id === form.mode) && form.adult && form.safeWordConfirmed && customQuestionsValid && !saving;

  async function submit() {
    if (!canSend) return;
    setSaving(true);
    setError('');
    try {
      await appApi.entities.PajamaIntake.create({
        formType: 'modes',
        ...(sessionCode ? { sessionCode: sessionCode.trim().toUpperCase() } : {}),
        ...(groupCode ? { groupCode } : {}),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
        preferredModes: [form.mode],
        adultConfirmed: true,
        pajamaStyle: form.pajamaStyle,
        // 15.8.0 · αποθηκεύεται στα ελληνικά (όπως τα χρώματα του παιχνιδιού) — όχι «Pink»/«Red»
        nailColor: NAIL_COLORS.find((c) => c.id === form.nailColor)?.label || form.nailColor,
        bringsOwnSlippers: form.bringsOwnSlippers,
        slipperType: form.slipperType,
        footSensitivity: Number(form.footSensitivity),
        ticklish: Number(form.ticklish),
        ...(movie ? {
          movieProfile: {
            format: tower?'tower':form.movieFormat, shoeType: form.shoeType, shoeSize: form.shoeSize, sockType: form.sockType, health: form.health,
            favGames: form.favGames,
          },
        } : {}),
        safeWordConfirmed: true,
        customAnswers: form.customAnswers,
        approved: false,
      });
      setSaved(true);
    } catch (e) {
      console.error(e);
      setError(e?.status === 409 || e?.status === 400 ? e.message : 'Δεν στάλθηκε. Δοκίμασε ξανά σε λίγο.');
    }
    setSaving(false);
  }

  const selectedMode = NEW_MODES.find((m) => m.id === form.mode);
  const image = formImageFor(form.mode || first || 'lockdown');

  if (saved) return <SuccessScreen name={form.name.trim()} modeName={selectedMode?.name} image={image} />;

  // 6.0.0 · ΣΤ13: μία ενότητα ανά οθόνη, σαν app (παλιά: ['Στοιχεία', 'Δηλώσεις'] σε 2 μεγάλες σελίδες)
  const PAGES = [...(single ? [] : ['mode']), 'me', ...(pajamaish ? ['look'] : []), ...(movie ? ['game'] : []), 'prefs', 'consent'];
  const PAGE_LABEL = { mode: 'Εμπειρία', me: 'Στοιχεία', look: 'Εμφάνιση', game: 'Παιχνίδι', prefs: 'Προτιμήσεις', consent: 'Δηλώσεις' };
  const pi = Math.min(Math.max(0, single ? step - 1 : step), PAGES.length - 1);
  const page = PAGES[pi];
  const last = pi === PAGES.length - 1;
  const stepValid = page === 'mode' ? !!selectedMode : page === 'me' ? form.name.trim().length > 0 && emailOk : page === 'consent' ? canSend : true;
  const next = () => {
    if (!last) { setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); } else submit();
  };

  return (
    <FormShell
      image={image}
      kicker="Αίτηση συμμετοχής · 18+"
      title={tower?'THE BLACK TOWER':selectedMode ? selectedMode.name : 'Διάλεξε εμπειρία'}
      subtitle={tower?'4 όροφοι · 6–8 διαδρομές · Reception':selectedMode ? `${durationLabel(selectedMode)} · ${selectedMode.min}–${selectedMode.max} παίκτριες` : 'Μία εμπειρία ανά αίτηση.'}
      // 15.8.0 · ένα παιχνίδι (η Ταινία): χωρίς βήμα «Εμπειρία» στην πρόοδο — 2 βήματα, όχι «2 από 3»
      steps={PAGES.map((x) => PAGE_LABEL[x])}
      step={pi}
      footer={(
        <FooterBar
          onBack={step > (single ? 1 : 0) ? () => setStep(step - 1) : undefined}
          onNext={next}
          nextLabel={!last ? 'Συνέχεια' : 'Αποστολή αίτησης'}
          disabled={!stepValid}
          busy={saving}
          hint={page === 'consent' && !canSend ? 'Επιβεβαίωσε τις δύο δηλώσεις για να στείλεις.' : error || ''}
        />
      )}
    >
      {/* 6.2.0 · φωτογραφία ανά σελίδα της φόρμας (form_me / form_look / form_game / form_prefs / form_consent) */}
      {movieArt(`form_${page}`) && <img src={movieArt(`form_${page}`)} alt="" className="w-full rounded-2xl object-cover" style={{ aspectRatio: '16 / 10' }} />}
      {page === 'mode' && (
        <Section title="Ποια εμπειρία θέλεις;" hint="Επίλεξε ακριβώς μία.">
          <div className="grid gap-3">
            {NEW_MODES.map((m) => {
              const on = form.mode === m.id;
              return (
                <button key={m.id} type="button" role="radio" aria-checked={on} onClick={() => selectMode(m.id)}
                  className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${on ? 'border-[color:var(--pg-e8c26b,#E8C26B)] bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_12%,transparent)] shadow-[0_0_0_1px_#E8C26B]' : 'border-white/10 bg-white/[0.03]'}`}>
                  <img src={formImageFor(m.id)} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-white">{m.icon} {m.name}</div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-white/55">{m.desc}</div>
                    <div className="mt-1 text-[11px] font-semibold text-[color:var(--pg-e8c26b,#E8C26B)]">{durationLabel(m)} · {m.min}–{m.max} παίκτριες</div>
                  </div>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs ${on ? 'border-[color:var(--pg-e8c26b,#E8C26B)] bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'border-white/30'}`}>{on ? '✓' : ''}</span>
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {['me', 'look', 'game'].includes(page) && (
        <>
          {/* 5.0 · ίδια γλώσσα με το Site: μυστήριο με φωτογραφίες */}
          {page === 'me' && !movieArt('form_me') && sitePhotoPool().length >= 3 && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">{sitePhotoPool().slice(1, 4).concat(sitePhotoPool()).slice(0, 3).map((u) => <img key={u} src={u} alt="" className="aspect-[4/5] w-full rounded-2xl object-cover" />)}</div>
              <p className="text-center text-sm text-white/70">Οι κανόνες μένουν μυστικό μέχρι να ξεκινήσει. Η αίτηση παίρνει 3 λεπτά.</p>
            </div>
          )}
          {page === 'me' && <Section icon="👤" title="Τα στοιχεία σου">
            <Field label="Όνομα ή ψευδώνυμο" required input>
              <TextInput value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="π.χ. Μαρία" autoComplete="given-name" />
            </Field>
            <Field label="Email (εδώ έρχεται η επιβεβαίωση)" required input>
              <TextInput type="email" inputMode="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="π.χ. maria@gmail.com" autoComplete="email" />
            </Field>
            {form.email.trim() && !emailOk && <p className="text-sm text-[#FF6B6B]">Έλεγξε το email.</p>}
            <Field label="Κινητό (προαιρετικό)" input>
              <TextInput type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="π.χ. 69xxxxxxxx" autoComplete="tel" />
            </Field>
          </Section>}
          {page === 'look' && (
            <Section icon="🩴" title="Η εμφάνισή σου">
              <Field label={summer ? 'Μαγιό (χρώμα / σχέδιο)' : 'Πιτζάμες (χρώμα / σχέδιο)'} input>
                <TextInput value={form.pajamaStyle} onChange={(e) => set('pajamaStyle', e.target.value)} placeholder="π.χ. ροζ σατέν με αστεράκια" />
              </Field>
              <Field label="Χρώμα / στυλ νυχιών ποδιών" hint="Αν δεν θέλεις να φανεί από πριν, διάλεξε «Δεν θέλω να πω» — το βλέπει μόνο η διοργανώτρια όταν χρειαστεί.">
                {(movieArt('v21_start_form_nails') || movieArt('v21_start_form_nails_tv')) && (
                  <picture>{/* 22.4.0 · μεγάλη οθόνη: η 16:9 · κινητό: η κάθετη */}
                    {movieArt('v21_start_form_nails_tv') && <source media="(min-width: 768px)" srcSet={movieArt('v21_start_form_nails_tv')} />}
                    <img src={movieArt('v21_start_form_nails') || movieArt('v21_start_form_nails_tv')} alt="" className="mb-2 max-h-40 w-full rounded-2xl object-cover md:max-h-64" />
                  </picture>
                )}
                <ChoiceGroup cols={4} size="sm" options={NAIL_COLORS} value={form.nailColor} onChange={(v) => set('nailColor', v)} />
              </Field>
              <Toggle label="Φέρνω τις δικές μου παντόφλες" checked={form.bringsOwnSlippers} onChange={(v) => set('bringsOwnSlippers', v)} />
              <Field label={form.bringsOwnSlippers ? 'Τι παντόφλες;' : 'Νούμερο παντόφλας'} input>
                <TextInput value={form.slipperType} onChange={(e) => set('slipperType', e.target.value)} placeholder={form.bringsOwnSlippers ? 'π.χ. fluffy ροζ' : 'π.χ. 38'} />
              </Field>
            </Section>
          )}
          {page === 'game' && (
            <Section icon="🎬" title="Για το παιχνίδι" hint="Ροή, παπούτσια & κάλτσες (βγαίνουν ένα-ένα στο παιχνίδι) και τα παιχνίδια που θες.">
              {!tower&&<Field label="Ποια ροή προτιμάς;">
                <ChoiceGroup cols={3} size="sm" options={MOVIE_FORMATS} value={form.movieFormat} onChange={(v) => set('movieFormat', v)} />
              </Field>}
              <Field label="Τι παπούτσια θα φοράς;">
                <ChoiceGroup cols={3} size="sm" options={SHOES} value={form.shoeType} onChange={(v) => set('shoeType', v)} />
              </Field>
              <Field label="Νούμερο παπουτσιού" input>
                <TextInput value={form.shoeSize} onChange={(e) => set('shoeSize', e.target.value)} placeholder="π.χ. 38" inputMode="numeric" />
              </Field>
              <Field label="Τι κάλτσες θα φοράς;">
                <ChoiceGroup cols={4} size="sm" options={SOCKS} value={form.sockType} onChange={(v) => set('sockType', v)} />
              </Field>
              <Field label={tower?"Ποιοι όροφοι σε ενδιαφέρουν;":"Σε ποια παιχνίδια θες να πρωταγωνιστήσεις;"}>
                <div className="grid grid-cols-2 gap-2">
                  {(tower?Object.entries(floors).map(([id,f])=>({id,icon:f.label,name:f.name})):GAMES).map((g) => (
                    <button key={g.id} type="button" onClick={() => toggleIn('favGames', g.id)} aria-pressed={form.favGames.includes(g.id)}
                      className={`rounded-2xl border px-3 py-3 text-left text-sm font-semibold ${form.favGames.includes(g.id) ? 'border-[color:var(--pg-e8c26b,#E8C26B)] bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)]' : 'border-white/15 bg-white/5'}`}>{g.icon} {g.name}</button>
                  ))}
                </div>
              </Field>
            </Section>
          )}
        </>
      )}

      {['prefs', 'consent'].includes(page) && (
        <>
          {page === 'prefs' && <Section icon="🎚️" title="Οι προτιμήσεις σου" hint="Μας βοηθούν να διαλέξουμε τις σωστές δοκιμασίες για σένα.">
            <Scale label="Ευαισθησία πελμάτων" icon="🦶" value={form.footSensitivity} onChange={(v) => set('footSensitivity', v)} />
            <Scale label="Πόσο γαργαλιέσαι" icon="🪶" value={form.ticklish} onChange={(v) => set('ticklish', v)} />
          </Section>}
          {page === 'prefs' && movie && (
            <Section icon="🩺" title="Υγεία">
              <Field label="Υγεία, αλλεργίες ή κάτι που πρέπει να ξέρουμε" input>
                <TextArea value={form.health} onChange={(e) => set('health', e.target.value)} placeholder="π.χ. αλλεργία σε λάτεξ" />
              </Field>
            </Section>
          )}
          {/* Η ενότητα φαίνεται μόνο όταν το Admin έχει προσθέσει ερωτήσεις — αλλιώς έμενε κενή επικεφαλίδα. */}
          <div hidden={!customCount || page !== 'consent'}>
            <Section icon="📝" title="Επιπλέον ερωτήσεις">
              <CustomFormQuestions formType="modes" value={form.customAnswers} onChange={(value) => set('customAnswers', value)} onValidityChange={setCustomQuestionsValid} onCount={setCustomCount} className="space-y-3" />
            </Section>
          </div>
          {page === 'consent' && <Section icon="✅" title="Δηλώσεις">
            <ConsentCheck checked={form.adult} onChange={(v) => set('adult', v)}>Είμαι <b>18 ετών ή μεγαλύτερη</b>, συμμετέχω με τη θέλησή μου και αποδέχομαι τους <a href="/terms" target="_blank" rel="noreferrer" className="underline" onClick={(e) => e.stopPropagation()}>Όρους Χρήσης</a> και την <a href="/privacy" target="_blank" rel="noreferrer" className="underline" onClick={(e) => e.stopPropagation()}>Πολιτική Απορρήτου</a>.</ConsentCheck>
            <ConsentCheck checked={form.safeWordConfirmed} onChange={(v) => set('safeWordConfirmed', v)}>Ξέρω ότι μπορώ να πω <b>ΣΤΟΠ</b> οποιαδήποτε στιγμή και όλα σταματούν αμέσως.</ConsentCheck>
          </Section>}
        </>
      )}
    </FormShell>
  );
}
