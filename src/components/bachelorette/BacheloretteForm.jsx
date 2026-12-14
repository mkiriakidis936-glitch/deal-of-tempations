import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { appApi } from '@/api/apiClient';
import { phoneArt } from '@/lib/movieArt';
import { BACH_CARD_TITLE, BACH_SITE_SUMMARY, BACH_COLORS, ROLES, RELATIONS, FORMAT_CHOICES, LIMITS, MIN_PLAYERS, MAX_PLAYERS, PASS_POINTS } from '@/data/bachelorette';
import { BACH_FORM_TYPE, newGroupCode, validGroupCode } from '@/lib/bachIntake';
import { FormShell, Section, Field, TextInput, TextArea, ChoiceGroup, Scale, Toggle, ConsentCheck, FooterBar, formImageFor } from '@/components/forms/FormKit';

// 24.0.0 · Bachelorette Edition — φόρμα με δύο δρόμους εκκίνησης + σύνδεσμο καλεσμένων (/bachelorette).
//   Δρόμος Α — Η Νύφη · Δρόμος Β — Η Κουμπάρα (που κλείνει) · ?group=BCH-…&role=guest → Καλεσμένη (ή role=bride).
// Ό,τι δηλώνεται περνά στο Admin (ομάδα βραδιάς) και στο Tablet χωρίς ξαναπληκτρολόγηση. Τα μυστικά μένουν κρυφά από τη νύφη.
const NAILS = ['Κόκκινο', 'Ροζ', 'Nude', 'Λευκό', 'Μαύρο', 'Φούξια', 'Γαλλικό', 'Χρυσό', 'Δεν θέλω να πω'].map((x) => ({ id: x, label: x, icon: x === 'Δεν θέλω να πω' ? '🤫' : '💅' }));
const SHOES = [{ id: 'heels', label: 'Τακούνια', icon: '👠' }, { id: 'sneakers', label: 'Αθλητικά', icon: '👟' }, { id: 'sandals', label: 'Πέδιλα', icon: '👡' }, { id: 'flipflops', label: 'Σαγιονάρες', icon: '🩴' }, { id: 'slippers', label: 'Παντόφλες', icon: '🥿' }, { id: 'boots', label: 'Μποτάκια', icon: '🥾' }];
const SOCKS = [{ id: 'short', label: 'Κοντές', icon: '🧦' }, { id: 'long', label: 'Ψηλές', icon: '🧦' }, { id: 'fluffy', label: 'Χνουδωτές', icon: '☁️' }, { id: 'none', label: 'Χωρίς', icon: '⭕' }];
const YESNO = [{ id: 'yes', label: 'Ναι', icon: '✅' }, { id: 'no', label: 'Όχι', icon: '✖️' }, { id: 'unknown', label: 'Δεν ξέρω', icon: '🤷' }];
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function BacheloretteForm() {
  const [params] = useSearchParams();
  const linkGroup = String(params.get('group') || '').toUpperCase();
  const linkRole = params.get('role');
  const linkBride = String(params.get('bride') || '').slice(0, 60);
  const linkDate = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : ''; // 36.0.0 · ημερομηνία γάμου από το λινκ
  const fromLink = validGroupCode(linkGroup) && ['guest', 'bride'].includes(linkRole);
  const startRole = ['bride', 'kumpara'].includes(params.get('start')) ? params.get('start') : '';
  const [role, setRole] = useState(fromLink ? linkRole : startRole);
  const [group] = useState(() => (fromLink ? linkGroup : newGroupCode()));
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState({
    name: '', email: '', phone: '',
    brideName: linkBride, groomName: '', weddingDate: linkDate, relationYears: '', relation: '',
    format: 'quick', guestsWanted: 6, eventDate: '', venuePool: 'unknown', surprise: false, bachColor: BACH_COLORS[0].id, dressCode: '',
    outfit: '', nailColor: 'Ροζ', pajamas: '', shoes: 'heels', shoeSize: '', socks: 'short', swimsuit: false, veil: false, accessories: '',
    secrets: ['', '', '', '', ''],
    limitsNo: [], limitsText: '', ticklish: 3, footSensitivity: 3, noAlcohol: false, health: '',
    adult: false, safeWordConfirmed: false, rulesOk: false,
  });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggleLimit = (id) => setF((x) => ({ ...x, limitsNo: x.limitsNo.includes(id) ? x.limitsNo.filter((y) => y !== id) : [...x.limitsNo, id] }));
  const R = ROLES[role] || null;
  const emailOk = emailRe.test(f.email.trim());
  const secretsFilled = f.secrets.map((s) => s.trim()).filter(Boolean);
  const needSecrets = role === 'kumpara' ? 3 : 0;
  const steps = ['Στοιχεία', role === 'bride' ? 'Γάμος & εμφάνιση' : role === 'kumpara' ? 'Βραδιά & μυστικά' : 'Εμφάνιση & μυστικά', 'Όρια & δηλώσεις'];
  const stepValid = step === 0 ? f.name.trim() && emailOk && (role !== 'kumpara' || f.brideName.trim())
    : step === 1 ? (role !== 'bride' || f.weddingDate) && (role !== 'kumpara' || (secretsFilled.length >= needSecrets && f.guestsWanted >= MIN_PLAYERS && f.guestsWanted <= MAX_PLAYERS)) && (role !== 'guest' || f.relation)
      : f.adult && f.safeWordConfirmed && f.rulesOk;
  const image = phoneArt(ROLES[role]?.photo || 'bach_site_card') || formImageFor('deal_movie');
  const guestLink = useMemo(() => `${window.location.origin}/bachelorette?group=${group}&role=guest${f.brideName || (role === 'bride' ? f.name : '') ? `&bride=${encodeURIComponent((role === 'bride' ? f.name : f.brideName).trim())}` : ''}${f.weddingDate ? `&date=${f.weddingDate}` : ''}`, [group, f.brideName, f.name, role, f.weddingDate]);
  const brideLink = `${window.location.origin}/bachelorette?group=${group}&role=bride`;

  async function submit() {
    setSaving(true); setError('');
    try {
      await appApi.entities.PajamaIntake.create({
        formType: BACH_FORM_TYPE, bachGroup: group, bachRole: role,
        name: f.name.trim(), email: f.email.trim().toLowerCase(), ...(f.phone.trim() ? { phone: f.phone.trim() } : {}),
        brideName: role === 'bride' ? f.name.trim() : f.brideName.trim(),
        ...(role === 'bride' ? { groomName: f.groomName.trim(), weddingDate: f.weddingDate, relationYears: f.relationYears.trim(), bachFormat: f.format } : {}),
        ...(role === 'kumpara' ? { bachFormat: f.format, guestsWanted: Number(f.guestsWanted), eventDate: f.eventDate, venuePool: f.venuePool, surprise: f.surprise, bachColor: f.bachColor, dressCode: f.dressCode.trim(), groomName: f.groomName.trim(), weddingDate: f.weddingDate } : {}),
        ...(role === 'guest' ? { relation: f.relation, bachColor: f.bachColor } : {}),
        outfit: f.outfit.trim(), nailColor: f.nailColor, pajamas: f.pajamas.trim(), shoes: f.shoes, shoeSize: f.shoeSize.trim(), socks: f.socks, swimsuit: f.swimsuit, veil: f.veil, accessories: f.accessories.trim(),
        ...(role !== 'bride' ? { secrets: secretsFilled.slice(0, 5) } : {}),
        limitsNo: f.limitsNo, limitsText: f.limitsText.trim(), ticklish: Number(f.ticklish), footSensitivity: Number(f.footSensitivity), noAlcohol: f.noAlcohol, health: f.health.trim(),
        // για να εμφανίζεται και στις υπάρχουσες Αιτήσεις/κάρτες παικτριών όπως όλες
        preferredModes: ['deal_movie'], pajamaStyle: f.pajamas.trim(), slipperType: f.shoes === 'flipflops' ? 'σαγιονάρες' : '',
        adultConfirmed: true, safeWordConfirmed: true, approved: false,
      });
      setSaved(true);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e?.message || 'Δεν στάλθηκε. Δοκίμασε ξανά σε λίγο.');
    }
    setSaving(false);
  }
  const next = () => { if (step < 2) { setStep(step + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); } else submit(); };

  if (saved) return <BachSuccess role={role} name={f.name.trim()} guestLink={guestLink} brideLink={brideLink} image={image} group={group} />;

  // Επιλογή δρόμου
  if (!R) {
    return (
      <FormShell image={image} kicker="Bachelorette Edition · 18+" title={BACH_CARD_TITLE} subtitle={BACH_SITE_SUMMARY}>
        <Section title="Ποια είσαι;" hint="Διάλεξε τον δρόμο σου. Μετά την αποστολή παίρνεις σύνδεσμο για τις φίλες.">
          {['bride', 'kumpara'].map((id) => (
            <button key={id} type="button" onClick={() => setRole(id)} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 text-left">
              {phoneArt(ROLES[id].photo) ? <img src={phoneArt(ROLES[id].photo)} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" /> : <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#2A2018] text-4xl">{ROLES[id].icon}</span>}
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#F4A7B9]">{ROLES[id].path}</span><span className="block text-lg font-bold">{ROLES[id].icon} {ROLES[id].label}</span><span className="block text-xs text-white/60">{id === 'bride' ? 'Συμπληρώνεις τη δική σου φόρμα και μοιράζεσαι τον σύνδεσμο της παρέας.' : 'Κλείνεις τη βραδιά, στέλνεις 3–5 μυστικά για τη νύφη (μένουν κρυφά) και μοιράζεσαι τον σύνδεσμο.'}</span></span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4A7B9] text-lg font-bold text-black">→</span>
            </button>
          ))}
          <p className="text-center text-xs text-white/50">Καλεσμένη; Άνοιξε τον σύνδεσμο που σου έστειλε η νύφη ή η κουμπάρα.</p>
        </Section>
      </FormShell>
    );
  }

  return (
    <FormShell image={image} kicker={`${R.path} · ${R.icon} ${R.label}`} title={BACH_CARD_TITLE} subtitle={role === 'guest' && (linkBride || f.brideName) ? `Καλεσμένη στο Bachelorette της ${linkBride || f.brideName}` : BACH_SITE_SUMMARY}
      steps={steps} step={step}
      badge={(
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-[#F4A7B9]/50 bg-[#2a0b1d]/80 px-4 py-3">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F4A7B9]">Κωδικός ομάδας</span>
          <span className="font-mono text-xl font-black tracking-[0.12em] text-[#F7E3A8]">{group}</span>
        </div>
      )}
      footer={<FooterBar onBack={step > 0 ? () => setStep(step - 1) : (fromLink ? undefined : () => setRole(''))} onNext={next} nextLabel={step < 2 ? 'Συνέχεια' : 'Αποστολή'} disabled={!stepValid} busy={saving}
        hint={error || (step === 1 && role === 'kumpara' && secretsFilled.length < needSecrets ? `Γράψε τουλάχιστον ${needSecrets} μυστικά/ιστορίες για τη νύφη.` : step === 2 && !stepValid ? 'Επιβεβαίωσε τις δηλώσεις για να στείλεις.' : '')} />}>
      {step === 0 && (
        <Section icon={R.icon} title="Τα στοιχεία σου">
          <Field label="Όνομα ή ψευδώνυμο" required input><TextInput value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="όπως θα μπεις στο παιχνίδι" autoComplete="given-name" /></Field>
          <Field label="Email (εδώ έρχονται «ελήφθη», «είσαι στη λίστα» και υπενθύμιση)" required input><TextInput type="email" inputMode="email" value={f.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field>
          {f.email.trim() && !emailOk && <p className="text-sm text-[#FF6B6B]">Έλεγξε το email.</p>}
          <Field label="Κινητό (προαιρετικό)" input><TextInput type="tel" inputMode="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" /></Field>
          {/* 36.0.0 · Από το λινκ της ομάδας: νύφη & ημερομηνία ήδη συμπληρωμένα */}
          {role === 'guest' && (linkBride || linkDate) && (
            <div className="grid grid-cols-2 gap-2">
              {linkBride && <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-[#F4A7B9]/40"><div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4A7B9]">👰 Νύφη</div><div className="text-lg font-bold">{linkBride} ✓</div></div>}
              {linkDate && <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-[#F4A7B9]/40"><div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4A7B9]">📅 Γάμος</div><div className="text-lg font-bold">{new Date(`${linkDate}T12:00:00`).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' })} ✓</div></div>}
            </div>
          )}
          {role !== 'bride' && !(role === 'guest' && linkBride) && <Field label="Το όνομα της νύφης" required={role === 'kumpara'} input><TextInput value={f.brideName} onChange={(e) => set('brideName', e.target.value)} placeholder="π.χ. Ελένη" /></Field>}
        </Section>
      )}

      {step === 1 && (
        <>
          {role === 'bride' && (
            <Section icon="💍" title="Ο γάμος" hint="Η ημερομηνία γίνεται ζωντανή αντίστροφη μέτρηση στην TV.">
              <Field label="Ημερομηνία γάμου" required input><TextInput type="date" value={f.weddingDate} onChange={(e) => set('weddingDate', e.target.value)} /></Field>
              <Field label="Όνομα / παρατσούκλι γαμπρού" input><TextInput value={f.groomName} onChange={(e) => set('groomName', e.target.value)} /></Field>
              <Field label="Πόσο καιρό είστε μαζί;" input><TextInput value={f.relationYears} onChange={(e) => set('relationYears', e.target.value)} placeholder="π.χ. 4 χρόνια" /></Field>
              <Field label="Τύπος βραδιάς"><ChoiceGroup cols={3} size="sm" options={FORMAT_CHOICES} value={f.format} onChange={(v) => set('format', v)} /></Field>
            </Section>
          )}
          {role === 'kumpara' && (
            <Section icon="💐" title="Η βραδιά" hint="Κλείνει τη βραδιά με βάση τη διαθεσιμότητα της διοργανώτριας.">
              <Field label={`Πόσες παίκτριες (μαζί με τη νύφη · ${MIN_PLAYERS}–${MAX_PLAYERS})`} input><TextInput type="number" min={MIN_PLAYERS} max={MAX_PLAYERS} value={f.guestsWanted} onChange={(e) => set('guestsWanted', Number(e.target.value))} /></Field>
              <Field label="Επιθυμητή ημερομηνία βραδιάς" input><TextInput type="date" value={f.eventDate} onChange={(e) => set('eventDate', e.target.value)} /></Field>
              <Field label="Ημερομηνία γάμου (αν την ξέρεις)" input><TextInput type="date" value={f.weddingDate} onChange={(e) => set('weddingDate', e.target.value)} /></Field>
              <Field label="Ο γαμπρός (όνομα / παρατσούκλι)" input><TextInput value={f.groomName} onChange={(e) => set('groomName', e.target.value)} /></Field>
              <Field label="Διάρκεια"><ChoiceGroup cols={3} size="sm" options={FORMAT_CHOICES} value={f.format} onChange={(v) => set('format', v)} /></Field>
              <Field label="Έχει πισίνα ο χώρος;"><ChoiceGroup cols={3} size="sm" options={YESNO} value={f.venuePool} onChange={(v) => set('venuePool', v)} /></Field>
              <Toggle label="Είναι έκπληξη για τη νύφη" hint="Η νύφη δεν θα πάρει email μέχρι να το αποφασίσεις." checked={f.surprise} onChange={(v) => set('surprise', v)} />
              <Field label="Dress code της παρέας" input><TextInput value={f.dressCode} onChange={(e) => set('dressCode', e.target.value)} placeholder="π.χ. λευκό η νύφη, ροζ όλες οι άλλες" /></Field>
            </Section>
          )}
          {role === 'guest' && (
            <Section icon="🥂" title="Πώς ξέρεις τη νύφη;">
              <ChoiceGroup cols={3} size="sm" options={RELATIONS.map((r) => ({ id: r, label: r }))} value={f.relation} onChange={(v) => set('relation', v)} />
            </Section>
          )}
          {role !== 'bride' && (
            <Section icon="🎨" title="Χρώμα bachelorette" hint="Γίνεται το χρώμα της βραδιάς σε TV, Tablet και κινητά.">
              <div className="flex flex-wrap gap-2">
                {BACH_COLORS.map((c) => <button key={c.id} type="button" aria-label={c.label} title={c.label} aria-pressed={f.bachColor === c.id} onClick={() => set('bachColor', c.id)} className="h-11 w-11 rounded-full" style={{ background: c.hex, boxShadow: f.bachColor === c.id ? '0 0 0 3px #fff' : '0 0 0 1px rgba(255,255,255,.3)' }} />)}
              </div>
            </Section>
          )}
          <Section icon="👗" title="Εμφάνιση & ό,τι φέρνεις" hint="Σαγιονάρες, κάλτσες και παπούτσια μπαίνουν στο παιχνίδι (βγαίνουν ένα-ένα).">
            <Field label="Τι θα φορέσεις" input><TextInput value={f.outfit} onChange={(e) => set('outfit', e.target.value)} placeholder="π.χ. λευκό φόρεμα / τζιν & τοπ" /></Field>
            <Field label="Χρώμα νυχιών ποδιών" hint="«Δεν θέλω να πω» = το βλέπει μόνο η διοργανώτρια όταν χρειαστεί."><ChoiceGroup cols={3} size="sm" options={NAILS} value={f.nailColor} onChange={(v) => set('nailColor', v)} /></Field>
            <Field label="Παπούτσια"><ChoiceGroup cols={3} size="sm" options={SHOES} value={f.shoes} onChange={(v) => set('shoes', v)} /></Field>
            <Field label="Νούμερο παπουτσιού" input><TextInput value={f.shoeSize} onChange={(e) => set('shoeSize', e.target.value)} inputMode="numeric" placeholder="π.χ. 38" /></Field>
            <Field label="Κάλτσες"><ChoiceGroup cols={4} size="sm" options={SOCKS} value={f.socks} onChange={(v) => set('socks', v)} /></Field>
            <Field label="Πιτζάμες (χρώμα / σχέδιο)" input><TextInput value={f.pajamas} onChange={(e) => set('pajamas', e.target.value)} /></Field>
            <Toggle label="Θα φέρω μαγιό" checked={f.swimsuit} onChange={(v) => set('swimsuit', v)} />
            {role === 'bride' && <Toggle label="Θα φορέσω πέπλο / στέκα νύφης" checked={f.veil} onChange={(v) => set('veil', v)} />}
            <Field label="Αξεσουάρ που φέρνεις ή αποδέχεσαι (μάσκα ύπνου, σχοινί, χειροπέδες…)" input><TextInput value={f.accessories} onChange={(e) => set('accessories', e.target.value)} /></Field>
          </Section>
          {role !== 'bride' && (
            <Section icon="🤫" title={role === 'kumpara' ? 'Μυστικά & ιστορίες της νύφης (3–5)' : 'Ένα μυστικό ή ιστορία της νύφης (προαιρετικό)'} hint="Μένουν ΚΡΥΦΑ από τη νύφη. Τροφοδοτούν το «Ποια το είπε;» και το «Βιβλίο της Νύφης».">
              {f.secrets.slice(0, role === 'kumpara' ? 5 : 3).map((s, i) => (
                <Field key={i} label={`${i + 1}.${role === 'kumpara' && i < 3 ? ' *' : ''}`} input>
                  <TextArea value={s} maxLength={400} onChange={(e) => setF((x) => ({ ...x, secrets: x.secrets.map((y, j) => (j === i ? e.target.value : y)) }))} placeholder={i === 0 ? 'π.χ. Στο πρώτο ραντεβού μπέρδεψε το όνομά του…' : ''} />
                </Field>
              ))}
            </Section>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <Section icon="🛡️" title="Τι δεν θέλεις να γίνει" hint="Ό,τι τσεκάρεις ΔΕΝ θα σου ζητηθεί ποτέ. Το βλέπει μόνο η διοργανώτρια και φιλτράρει τις δοκιμασίες σου.">
            <div className="grid grid-cols-2 gap-2">
              {LIMITS.map((l) => {
                const on = f.limitsNo.includes(l.id);
                return <button key={l.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggleLimit(l.id)} className={`rounded-2xl border px-3 py-2.5 text-left text-sm font-semibold ${on ? 'border-[#FF453A] bg-[#FF453A]/15' : 'border-white/12 bg-white/[0.03]'}`}>{on ? '⛔' : l.icon} {l.label}</button>;
              })}
            </div>
            <Field label="Με δικά σου λόγια (προαιρετικό)" input><TextArea value={f.limitsText} onChange={(e) => set('limitsText', e.target.value)} maxLength={500} placeholder="π.χ. όχι γαργάλημα στα πλευρά, όχι ερωτήσεις για τον πρώην" /></Field>
          </Section>
          <Section icon="🎚️" title="Οι προτιμήσεις σου">
            <Scale label="Πόσο γαργαλιέσαι / πόσο αντέχεις" icon="🪶" value={f.ticklish} onChange={(v) => set('ticklish', v)} low="Καθόλου (απαγορεύεται)" high="Ό,τι αντέξω" />
            <Scale label="Ευαισθησία πελμάτων" icon="🦶" value={f.footSensitivity} onChange={(v) => set('footSensitivity', v)} />
            <Toggle label="Χωρίς αλκοόλ" hint="Κάθε σφηνάκι γίνεται μη αλκοολούχο — πάντα ισότιμα." checked={f.noAlcohol} onChange={(v) => set('noAlcohol', v)} />
            <Field label="Υγεία, αλλεργίες ή κάτι που πρέπει να ξέρουμε" input><TextArea value={f.health} onChange={(e) => set('health', e.target.value)} placeholder="π.χ. αλλεργία σε λάτεξ, πρόβλημα στον καρπό" /></Field>
          </Section>
          <Section icon="✅" title="Δηλώσεις">
            <ConsentCheck checked={f.adult} onChange={(v) => set('adult', v)}>Είμαι <b>18 ετών ή μεγαλύτερη</b>, συμμετέχω με τη θέλησή μου και αποδέχομαι τους <a href="/terms" target="_blank" rel="noreferrer" className="underline" onClick={(e) => e.stopPropagation()}>Όρους</a> και την <a href="/privacy" target="_blank" rel="noreferrer" className="underline" onClick={(e) => e.stopPropagation()}>Πολιτική Απορρήτου</a>.</ConsentCheck>
            <ConsentCheck checked={f.safeWordConfirmed} onChange={(v) => set('safeWordConfirmed', v)}>Ξέρω ότι το <b>ΣΤΟΠ</b> σταματά τα πάντα αμέσως — κάθε επαφή, δέσιμο ή δοκιμασία.</ConsentCheck>
            <ConsentCheck checked={f.rulesOk} onChange={(v) => set('rulesOk', v)}>Ξέρω ότι το <b>ΠΑΣΟ</b> κοστίζει μόνο −{PASS_POINTS} πόντους{role === 'bride' ? ', ότι έχω ένα <b>Βέτο</b> για όλη τη βραδιά' : ''} και ότι ό,τι λέγεται στο τραπέζι μένει εκεί (καμία φωτογραφία χωρίς τη συγκατάθεση όλων).</ConsentCheck>
          </Section>
        </>
      )}
    </FormShell>
  );
}

function BachSuccess({ role, name, guestLink, brideLink, image, group }) {
  const [copied, setCopied] = useState('');
  const copy = async (text, which) => { try { await navigator.clipboard.writeText(text); setCopied(which); } catch { setCopied(''); } };
  const share = async (text) => { try { if (navigator.share) await navigator.share({ title: 'Bachelorette — η τελευταία νύχτα πριν το «ναι»', url: text }); else await copy(text, 'guest'); } catch { /* ακύρωση */ } };
  return (
    <div className="dot-site relative flex min-h-screen items-center justify-center overflow-hidden bg-black p-5 text-white">
      {image && <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(244,167,185,0.35),transparent_60%)]" />
      <section className="relative w-full max-w-md space-y-4 rounded-[32px] border border-[#F4A7B9]/40 bg-black/75 p-7 text-center backdrop-blur-xl" role="status">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F4A7B9] text-3xl text-black">✓</div>
        <h1 className="font-display text-3xl">{name ? `Ευχαριστούμε, ${name}!` : 'Στάλθηκε!'}</h1>
        <p className="text-white/75">Η αίτησή σου για το Bachelorette ελήφθη — μόλις εγκριθεί, η διοργανώτρια θα επικοινωνήσει μαζί σου.</p>
        {role !== 'guest' && (
          <div className="space-y-2 rounded-2xl bg-white/[0.05] p-4 text-left">
            <div className="text-sm font-bold text-[#F4A7B9]">🔗 Σύνδεσμος για τις φίλες</div>
            <div className="break-all rounded-xl bg-black/50 px-3 py-2 text-xs">{guestLink}</div>
            <div className="flex gap-2">
              <button type="button" onClick={() => share(guestLink)} className="h-11 flex-1 rounded-full bg-[#F4A7B9] text-sm font-bold text-black">📤 Μοιράσου</button>
              <button type="button" onClick={() => copy(guestLink, 'guest')} className="h-11 flex-1 rounded-full border border-white/20 text-sm font-semibold">{copied === 'guest' ? '✓ Αντιγράφηκε' : 'Αντιγραφή'}</button>
            </div>
            {role === 'kumpara' && (
              <>
                <div className="pt-2 text-sm font-bold text-[#F4A7B9]">👑 Σύνδεσμος για τη νύφη (όταν δεν είναι πια έκπληξη)</div>
                <div className="break-all rounded-xl bg-black/50 px-3 py-2 text-xs">{brideLink}</div>
                <button type="button" onClick={() => copy(brideLink, 'bride')} className="h-11 w-full rounded-full border border-white/20 text-sm font-semibold">{copied === 'bride' ? '✓ Αντιγράφηκε' : 'Αντιγραφή συνδέσμου νύφης'}</button>
              </>
            )}
            <div className="pt-1 text-[11px] text-white/45">Κωδικός βραδιάς: {group}</div>
          </div>
        )}
        <a href="/site" className="inline-flex h-12 items-center justify-center rounded-full border border-white/20 px-6 text-sm font-semibold">Επιστροφή στο site</a>
      </section>
    </div>
  );
}
