import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { request } from '@/api/apiClient';
import { FormShell, Section, Field, TextInput, TextArea, ChoiceGroup, Scale, Toggle, ConsentCheck, FooterBar, SuccessScreen } from '@/components/forms/FormKit';
import { NAIL_COLORS } from '@/data/modes/campaignContent';
import { VIP_WANTS, VIP_SECRETS_MAX, VIP_SHOES, VIP_SOCKS } from '@/data/vipContent';
import { movieArt } from '@/lib/movieArt';

// 29.0.0 · 💎 VIP πρόσκληση από την αρχή: προσωπική (με το όνομά της), μαύρο-χρυσό, φάκελος με σφραγίδα που ανοίγει.
// Η φόρμα: στοιχεία, ό,τι χρειάζεται το παιχνίδι, «τι θέλω να μου τύχει ΟΠΩΣΔΗΠΟΤΕ», μυστικά για τις άλλες, 18+ & ΣΤΟΠ.
const VIP_CSS = `
@keyframes vipSeal { 0%{transform:scale(1)} 50%{transform:scale(1.08) rotate(-4deg)} 100%{transform:scale(0) rotate(40deg);opacity:0} }
@keyframes vipFlap { from{transform:rotateX(0)} to{transform:rotateX(180deg)} }
@keyframes vipCard { from{transform:translateY(40px);opacity:0} to{transform:none;opacity:1} }
@keyframes vipShine { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
.vip-gold{background:linear-gradient(90deg,var(--pg-b8892b,#B8892B),var(--pg-f7e3a8,#F7E3A8),var(--pg-e8c26b,#E8C26B),var(--pg-f7e3a8,#F7E3A8),var(--pg-b8892b,#B8892B));background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:vipShine 6s linear infinite}
`;

function Envelope({ inv, onOpen }) {
  const [opening, setOpening] = useState(false);
  const open = () => { if (opening) return; setOpening(true); try { navigator.vibrate?.(30); } catch { /* */ } setTimeout(onOpen, 1400); };
  const art = movieArt('vip_invite_envelope');
  const pageBg = movieArt('invite_poster_bg'); // 32.9.5 · φόντο πρόσκλησης
  return (
    <div className="vip-envelope163 flex min-h-[100dvh] items-center justify-center bg-black p-5 text-white" style={{ backgroundImage: `radial-gradient(circle at 50% 30%, rgba(232,194,107,.18), transparent 60%)${pageBg ? `, linear-gradient(rgba(0,0,0,.62), rgba(0,0,0,.62)), url("${pageBg}")` : ''}`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <style>{VIP_CSS}</style>
      <div className="w-full max-w-md text-center">
        <div className="text-[11px] font-bold uppercase tracking-[0.35em] text-[color:var(--pg-e8c26b,#E8C26B)]">💎 VIP · Αποκλειστική πρόσκληση</div>
        <div className="vip-gold mt-2 font-display text-[clamp(2rem,9vw,3rem)] leading-none">{inv.guestName ? `Για την ${inv.guestName}` : 'VIP Invitation'}</div>
        <button type="button" onClick={open} aria-label="Άνοιξε τον φάκελο" className="relative mx-auto mt-8 block w-full max-w-sm" style={{ perspective: 900 }}>
          <div className="relative overflow-hidden rounded-[22px]" style={{ aspectRatio: '1.5 / 1', background: art ? `center/cover url("${art}")` : 'linear-gradient(145deg,#15100a,#050403)', border: '1.5px solid rgba(232,194,107,.7)', boxShadow: '0 30px 90px rgba(0,0,0,.8), 0 0 60px rgba(232,194,107,.18)' }}>
            <div className="absolute inset-x-0 top-0 h-1/2 origin-top" style={{ background: 'linear-gradient(180deg,#1d150b,#0d0905)', clipPath: 'polygon(0 0,100% 0,50% 100%)', borderBottom: '1px solid rgba(232,194,107,.5)', animation: opening ? 'vipFlap .8s .5s forwards' : 'none' }} />
            <div className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-display text-3xl text-black" style={{ background: 'radial-gradient(circle at 35% 30%,var(--pg-f7e3a8,#F7E3A8),var(--pg-b8892b,#B8892B) 70%,#7a5a17)', boxShadow: '0 6px 20px rgba(0,0,0,.6)', animation: opening ? 'vipSeal .6s forwards' : 'none' }}>D</div>
          </div>
        </button>
        <div className="mt-6 text-sm text-white/70">{opening ? 'Ανοίγει…' : 'Άγγιξε τη σφραγίδα για να ανοίξει'}</div>
        {inv.eventDate && <div className="mt-2 text-[color:var(--pg-f7e3a8,#F7E3A8)]">🗓️ {inv.eventDate}</div>}
      </div>
    </div>
  );
}

export default function VIPInvitationPage() {
  const { token } = useParams();
  const [inv, setInv] = useState(null);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: '', email: '', phone: '', nailColor: '', shoeType: 'sneakers', shoeSize: '', sockType: 'short', pajamaStyle: '', bringsOwnSlippers: true, slipperType: '', ticklish: 3, footSensitivity: 3, health: '', wants: [], wantsText: '', secrets: [''], safeWord: '' });
  const [adult, setAdult] = useState(false);
  const [stopOk, setStopOk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [sendErr, setSendErr] = useState('');
  useEffect(() => {
    if(token==='preview'&&window.frameElement?.dataset?.dotPreview==='1'){setInv({guestName:'Δοκιμή',eventDate:'',note:''});return;}
    request('GET', `/api/entities/vip-invitations/${encodeURIComponent(token)}`)
      .then((d) => { setInv(d); setF((x) => ({ ...x, name: d.guestName || '' })); })
      .catch((e) => setError(e?.message || 'Η πρόσκληση δεν βρέθηκε ή δεν είναι πλέον ενεργή.'));
  }, [token]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggleWant = (id) => set('wants', f.wants.includes(id) ? f.wants.filter((x) => x !== id) : [...f.wants, id]);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim());
  const canStep0 = f.name.trim() && emailOk;
  const canSend = canStep0 && adult && stopOk && f.safeWord.trim().length >= 2 && !saving;
  const image = movieArt('vip_invite_card') || movieArt('vip_invite_envelope');

  if (error) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-black p-6 text-center text-white">
        <div><div className="text-5xl">🔒</div><div className="mt-3 font-display text-2xl text-[color:var(--pg-f7e3a8,#F7E3A8)]">Η πρόσκληση δεν είναι διαθέσιμη</div><p className="mt-2 text-white/65">{error}</p></div>
      </div>
    );
  }
  if (!inv) return <div className="flex min-h-[100dvh] items-center justify-center bg-black text-[color:var(--pg-e8c26b,#E8C26B)]">💎</div>;
  if (!opened) return <Envelope inv={inv} onOpen={() => setOpened(true)} />;
  if (done) return <SuccessScreen name={f.name} modeName="💎 VIP · DEAL OF TEMPATIONS" image={image} text="Η VIP φόρμα σου στάλθηκε κρυφά. Θα μπεις στο παιχνίδι μόλις η διοργανώτρια την εγκρίνει. Από το ίδιο link μπορείς να την αλλάξεις μέχρι τότε." />;

  const submit = async () => {
    if (!canSend) return;
    setSaving(true); setSendErr('');
    try {
      await request('POST', `/api/entities/vip-invitations/${encodeURIComponent(token)}/submit`, { ...f, secrets: f.secrets.filter((s) => s.trim()), adultConfirmed: true, stopConfirmed: true });
      setDone(true);
    } catch (e) { setSendErr(e?.message || 'Δεν στάλθηκε. Δοκίμασε ξανά.'); }
    setSaving(false);
  };
  const steps = ['Εσύ', 'Για το παιχνίδι', '💎 Οπωσδήποτε', 'ΣΤΟΠ & αποστολή'];
  return (
    <FormShell background={movieArt('invite_poster_bg')} image={image} kicker="💎 VIP · χωρίς όρια" title={inv.guestName ? `${inv.guestName}, καλώς ήρθες` : 'VIP πρόσκληση'} subtitle={inv.note || `Μια βραδιά μόνο για λίγες.${inv.eventDate ? ` ${inv.eventDate}.` : ''}`} steps={steps} step={step}
      footer={step < 3
        ? <FooterBar onBack={step ? () => setStep(step - 1) : null} onNext={() => setStep(step + 1)} nextLabel="Συνέχεια →" disabled={step === 0 && !canStep0} hint={step === 0 && !canStep0 ? 'Όνομα και σωστό email' : ''} />
        : <FooterBar onBack={() => setStep(2)} onNext={submit} nextLabel="💎 Αποστολή" disabled={!canSend} busy={saving} hint={!canSend ? '18+, ΣΤΟΠ και η λέξη σου' : ''} />}>
      <style>{VIP_CSS}</style>
      {step === 0 && (
        <Section icon="👤" title="Τα στοιχεία σου" hint={inv.submittedAt ? 'Έχεις ήδη στείλει τη φόρμα — αν στείλεις ξανά, αντικαθιστά την προηγούμενη.' : 'Μόνο η διοργανώτρια τα βλέπει.'}>
          <Field label="Όνομα (όπως θα σε φωνάζουμε)" required input><TextInput value={f.name} maxLength={80} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Email" required input><TextInput type="email" inputMode="email" value={f.email} maxLength={200} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field>
          <Field label="Κινητό" input><TextInput type="tel" inputMode="tel" value={f.phone} maxLength={25} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" placeholder="π.χ. 69xxxxxxxx" /></Field>
        </Section>
      )}
      {step === 1 && (
        <Section icon="👠" title="Για το παιχνίδι" hint="Νύχια, παπούτσια, κάλτσες, πιτζάμα — το παιχνίδι τα χρησιμοποιεί.">
          <Field label="Χρώμα νυχιών ποδιών"><ChoiceGroup cols={3} size="sm" options={NAIL_COLORS.map((c) => ({ id: c, label: c }))} value={f.nailColor} onChange={(v) => set('nailColor', v)} /></Field>
          <Field label="Παπούτσια που θα φορέσεις"><ChoiceGroup cols={3} size="sm" options={VIP_SHOES} value={f.shoeType} onChange={(v) => set('shoeType', v)} /></Field>
          <Field label="Νούμερο" input><TextInput value={f.shoeSize} maxLength={10} inputMode="numeric" onChange={(e) => set('shoeSize', e.target.value)} placeholder="π.χ. 38" /></Field>
          <Field label="Κάλτσες"><ChoiceGroup cols={4} size="sm" options={VIP_SOCKS} value={f.sockType} onChange={(v) => set('sockType', v)} /></Field>
          <Field label="Πιτζάμα" input><TextInput value={f.pajamaStyle} maxLength={120} onChange={(e) => set('pajamaStyle', e.target.value)} placeholder="π.χ. μαύρο σατέν" /></Field>
          <Toggle label="Φέρνω δικές μου σαγιονάρες / παντόφλες" checked={f.bringsOwnSlippers} onChange={(v) => set('bringsOwnSlippers', v)} />
          <Field label={f.bringsOwnSlippers ? 'Ποιες;' : 'Νούμερο για σαγιονάρα'} input><TextInput value={f.slipperType} maxLength={120} onChange={(e) => set('slipperType', e.target.value)} /></Field>
          <Scale label="Πόσο γαργαλιέσαι;" icon="🪶" value={f.ticklish} onChange={(v) => set('ticklish', v)} />
          <Scale label="Ευαισθησία στις πατούσες" icon="🦶" value={f.footSensitivity} onChange={(v) => set('footSensitivity', v)} />
          <Field label="Υγεία (αλλεργίες, τραυματισμοί που πρέπει να ξέρουμε)" input><TextArea value={f.health} maxLength={400} onChange={(e) => set('health', e.target.value)} /></Field>
        </Section>
      )}
      {step === 2 && (
        <>
          <Section icon="💎" title="Τι θέλω να μου τύχει ΟΠΩΣΔΗΠΟΤΕ" hint="Διάλεξε όσα θέλεις — η διοργανώτρια τα βλέπει στο Tablet.">
            <div className="grid grid-cols-1 gap-2">
              {VIP_WANTS.map((w) => <Toggle key={w.id} label={`${w.icon} ${w.label}`} checked={f.wants.includes(w.id)} onChange={() => toggleWant(w.id)} />)}
            </div>
            <Field label="Κάτι ακόμα που θέλεις οπωσδήποτε;" input><TextArea value={f.wantsText} maxLength={600} onChange={(e) => set('wantsText', e.target.value)} /></Field>
          </Section>
          <Section icon="🤫" title="Μυστικά για τις άλλες" hint={`Έως ${VIP_SECRETS_MAX}. Θα βγουν στην TV ως «Ποια το είπε;» — χωρίς το όνομά σου.`}>
            {f.secrets.map((t, i) => (
              <Field key={i} label={`Μυστικό ${i + 1}`} input><TextArea value={t} maxLength={400} onChange={(e) => set('secrets', f.secrets.map((x, k) => (k === i ? e.target.value : x)))} placeholder="π.χ. Η Μαρία έχει…" /></Field>
            ))}
            {f.secrets.length < VIP_SECRETS_MAX && <button type="button" className="text-sm text-[color:var(--pg-f7e3a8,#F7E3A8)] underline" onClick={() => set('secrets', [...f.secrets, ''])}>+ ακόμα ένα μυστικό</button>}
          </Section>
        </>
      )}
      {step === 3 && (
        <Section icon="🛑" title="ΣΤΟΠ & αποστολή" hint="Χωρίς όρια — αλλά το ΣΤΟΠ ισχύει ΠΑΝΤΑ.">
          <Field label="Η δική σου λέξη ΣΤΟΠ" required hint="Αν την πεις, όλα σταματούν αμέσως." input><TextInput value={f.safeWord} maxLength={40} onChange={(e) => set('safeWord', e.target.value)} placeholder="π.χ. καρπούζι" /></Field>
          <ConsentCheck checked={adult} onChange={setAdult}>Είμαι 18 ετών και άνω.</ConsentCheck>
          <ConsentCheck checked={stopOk} onChange={setStopOk}>Ξέρω ότι το ΣΤΟΠ (η λέξη μου ή το κόκκινο κουμπί στο κινητό) σταματά τα πάντα αμέσως, χωρίς ποινή.</ConsentCheck>
          {sendErr && <p role="alert" className="text-sm text-[#FF8A80]">{sendErr}</p>}
        </Section>
      )}
    </FormShell>
  );
}
