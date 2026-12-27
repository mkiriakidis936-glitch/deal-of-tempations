import React, { useEffect, useRef, useState } from 'react';
import MediaSpot from '@/components/shared/MediaSpot';
import { ART, PHOTO, MODE_MEDIA, HEIST_PHOTOS, PAJAMA_PHOTOS, DEFAULTS } from '@/data/brandArt';
import { SITE_EVENTS, getSiteContent } from '@/data/siteContent';
import SiteVault3D from '@/components/three/SiteVault3D'; // 13.2.0
import { isVideoUrl } from '@/lib/mediaKind';

// ------------------------------------------------------------------
// Το νέο /site: κινηματογραφική βιτρίνα. Όλα τα κείμενα έρχονται από
// Admin → Site & Σενάριο και όλα τα media από το MODE MEDIA CENTER.
// ------------------------------------------------------------------

export const SITE_MODE_IDS = { movie: 'deal_movie', classic: 'classic', pedi_glam: 'pedi_glam', heist: 'arrest_heist', lockdown: 'lockdown', marathon4h: 'marathon_4h', villa: 'villa_takeover' };

const imageFor = (ev) => {
  const modeId = SITE_MODE_IDS[ev];
  const media = MODE_MEDIA[modeId] || {};
  return media.hero || media.cover || ''; // 5.0 · μόνο οι δικές σου φωτογραφίες (Admin → Site & Φόρμες), ποτέ παλιές προεπιλογές
};

// 32.9.0 · σταθερά, χωρίς να φορτώνεται το μητρώο των modes (θα κατέβαινε το περιεχόμενο του παιχνιδιού).
const factsFor = () => ['Μία βραδιά · 48h · 72h', '3–10 παίκτριες', '18+'];

// 32.9.0 · Το Site δείχνει ΜΟΝΟ τις δικές του φωτογραφίες (Admin → Site / Ταυτότητα / εξώφυλλο & γκαλερί της Ταινίας).
// ΠΟΤΕ φωτογραφίες από τις θέσεις του παιχνιδιού (δοκιμασίες, ήπειροι, κάρτες): δεν αποκαλύπτουν τίποτα από το παιχνίδι.
const isPhoto = (u) => typeof u === 'string' && !!u && !isVideoUrl(u);
export function sitePhotoPool() {
  const out = [];
  const add = (u) => { if (isPhoto(u) && !out.includes(u)) out.push(u); };
  const movie = MODE_MEDIA.deal_movie || {};
  [movie.hero, movie.cover].forEach(add);
  (movie.gallery || []).forEach(add);
  [PHOTO.siteHero, PHOTO.siteHero2].forEach(add); // 5.0 · μόνο οι δικές σου φωτογραφίες
  return out;
}

// Εικόνα που κρύβεται αν σβήστηκε από τον server (καμία «σπασμένη» θέση στο Site).
function SafeImg({ src, className = '', alt = '', fallback = '' }) {
  const [cur, setCur] = useState(src || fallback);
  useEffect(() => { setCur(src || fallback); }, [src, fallback]);
  if (!cur) return null;
  return <img src={cur} alt={alt} loading="lazy" decoding="async" className={className} onError={() => setCur(cur !== fallback && fallback ? fallback : '')} />;
}

// Εμφάνιση με κίνηση όταν το στοιχείο μπαίνει στην οθόνη (σέβεται το «λιγότερη κίνηση»).
function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setShown(true); return undefined; }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`dot-reveal ${shown ? 'is-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>{children}</Tag>;
}

const Kicker = ({ children, className = '' }) => (
  <div className={`show-lower text-[13px] uppercase tracking-[0.16em] ${className}`}><span>{children}</span></div>
);

const SectionTitle = ({ kicker, title, text, center = false }) => (
  <Reveal className={`mb-8 sm:mb-12 ${center ? 'mx-auto max-w-2xl text-center' : 'max-w-3xl'}`}>
    {kicker && <Kicker>{kicker}</Kicker>}
    <h2 className="mt-4 font-display text-[clamp(2rem,6vw,4rem)] leading-[0.95] tracking-tight text-white">{title}</h2>
    {text && <p className="mt-4 text-base leading-relaxed text-white/65 sm:text-lg">{text}</p>}
  </Reveal>
);

function PrimaryButton({ children, onClick, href, className = '' }) {
  const cls = `group relative inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-8 text-base font-bold text-black shadow-[0_10px_40px_-10px_rgba(232,194,107,0.7)] transition-transform active:scale-[0.97] ${className}`;
  const inner = <><span className="relative z-10">{children}</span><span className="relative z-10 transition-transform group-hover:translate-x-1">→</span><span className="dot-shine absolute inset-0" aria-hidden="true" /></>;
  return href ? <a href={href} onClick={onClick} className={cls}>{inner}</a> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

const GhostButton = ({ children, onClick, href }) => (
  <a href={href || '#'} onClick={onClick} className="inline-flex h-14 items-center justify-center rounded-full border border-white/25 bg-white/5 px-7 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/10">{children}</a>
);

// ------------------------------------------------------------------ Πλοήγηση
export function SiteTopBar({ isHome, onHome, onBook }) {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState('');
  const links = isHome
    ? [['#mystery', 'Η εμπειρία'], ['#gallery', 'Γκαλερί'], ['#how', 'Πώς λειτουργεί'], ['#faq', 'Απορίες']]
    : [['#story', 'Το παιχνίδι'], ['#flow', 'Ροή'], ['#gallery', 'Γκαλερί'], ['#faq', 'Απορίες']];
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      let cur = '';
      for (const [href] of links) { const el = document.querySelector(href); if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = href; }
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <header className="s26-top fixed inset-x-0 top-0 z-50" data-scrolled={scrolled ? '1' : '0'} style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <div className="s26-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      <nav className="s26-nav mx-auto flex h-14 max-w-6xl items-center gap-3 px-2 sm:h-16 sm:gap-4 sm:px-3" aria-label="Κύρια πλοήγηση">
        <a href="/site" onClick={(e) => { e.preventDefault(); onHome(); }} className="mr-auto flex min-w-0 items-center gap-2.5 pl-1">
          <img src={ART.emblem} alt="" className="h-9 w-9 shrink-0 rounded-full ring-1 ring-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)]" />
          <span className="truncate font-display text-[13px] tracking-[0.22em] text-[color:var(--pg-f7e3a8,#F7E3A8)] sm:text-base">DEAL OF TEMPATIONS</span>
        </a>
        <div className="hidden items-center gap-1 text-sm md:flex">
          {links.map(([href, label]) => <a key={href} href={href} className="s26-link" aria-current={active === href ? 'true' : undefined}>{label}</a>)}
        </div>
        <button type="button" onClick={onBook} className="s26-cta h-10 shrink-0 rounded-full px-5 text-sm font-bold text-black active:scale-95">Κλείσε θέση</button>
      </nav>
    </header>
  );
}

// ------------------------------------------------------------------ Hero
export function SiteHeroV2({ overline, titleLines = [], tagline, image, slot, facts = [], primary, onPrimary, secondary, secondaryHref, onSecondary, eventDate }) {
  return (
    <section id="top" className="s26-hero relative flex min-h-[100svh] items-end overflow-hidden">
      <div className="absolute inset-0">
        <MediaSpot src={image} slot={slot} eager alt="" className="dot-kenburns h-full w-full object-cover" fallback={<div className="h-full w-full bg-[radial-gradient(ellipse_at_top,#3a2a10,#000_70%)]" />} />
        {/* 11.0.0 · Σκηνή game show πάνω στη φωτογραφία: μωβ τόνος, προβολείς, πάτωμα LED */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, var(--pg-07060a,#07060a) 0%, rgba(15,13,19,.72) 45%, rgba(40,32,22,.25) 100%)' }} />
        <div className="show-stage absolute inset-0" style={{ background: 'transparent' }} aria-hidden="true" />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(50% 50% at 15% 100%, rgba(194, 48, 94,.35), transparent 70%), radial-gradient(40% 50% at 90% 10%, rgba(247,227,168,.25), transparent 70%)' }} />
        {/* 13.2.0 · 3D θησαυροφυλάκιο που ανοίγει με την κύλιση (δεξιά στο desktop, πίσω από το κείμενο στο κινητό) */}
        <SiteVault3D className="pointer-events-none absolute hidden sm:block sm:right-[-4vw] sm:top-[6vh] sm:h-[80vh] sm:w-[60vw] sm:opacity-90" />
      </div>
      <div className="relative mx-auto w-full max-w-7xl px-4 pb-14 pt-32 sm:px-6 sm:pb-20">
        <Reveal><Kicker>{overline}</Kicker></Reveal>
        <Reveal as="h1" delay={80} className="mt-5 font-display text-[clamp(3.2rem,13vw,9.5rem)] leading-[0.86] tracking-tight text-white">
          {titleLines.map((line, i) => <span key={line + i} className={`block ${i === titleLines.length - 1 ? 'dot-gold-text' : ''}`}>{line}</span>)}
        </Reveal>
        {tagline && <Reveal as="p" delay={160} className="mt-6 max-w-xl text-lg leading-relaxed text-white/80 sm:text-xl">{tagline}</Reveal>}
        {eventDate && <Reveal delay={200} className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur">📅 {eventDate}</Reveal>}
        <Reveal delay={240} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <PrimaryButton onClick={onPrimary}>{primary}</PrimaryButton>
          {secondary && <GhostButton href={secondaryHref} onClick={onSecondary}>{secondary}</GhostButton>}
        </Reveal>
        {facts.length > 0 && (
          <Reveal delay={320} className="s26-facts mt-10 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
            {facts.map((fact) => <div key={fact.label || fact} className="s26-fact text-xs text-white/60 sm:text-sm"><span className="block font-display text-xl text-white sm:text-2xl">{fact.value || fact}</span>{fact.label}</div>)}
          </Reveal>
        )}
      </div>
      <a href="#experiences" className="s26-cue" aria-label="Συνέχεια προς τα κάτω"><span /></a>
    </section>
  );
}

export function Marquee({ words }) {
  const row = [...words, ...words];
  return (
    <div className="show-ticker relative overflow-hidden py-4" aria-hidden="true">
      <div className="dot-marquee flex w-max gap-10 whitespace-nowrap font-display text-xl tracking-wide text-white sm:text-2xl">
        {row.map((word, i) => <span key={i} className="flex shrink-0 items-center gap-10 whitespace-nowrap">{word}<span className="text-[color:var(--pg-e8c26b,#E8C26B)]">★</span></span>)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Εμπειρίες (αφίσες)
// 32.9.0 · ΕΝΑ παιχνίδι: μόνο η μεγάλη κάρτα — καμία ήπειρος, κανένα «τι υπάρχει μέσα» (τίποτα δεν προδίδεται).
// 5.0 · Το μυστήριο: τρεις φωτογραφίες σε ίσα κουτιά, μία φράση η καθεμία, τίποτα από τους κανόνες.
export const MYSTERY = [ // 25.0.0 · και στο Experience Website
  ['Κανείς δεν ξέρει τους κανόνες', 'Τους μαθαίνεις τη στιγμή που ξεκινά το παιχνίδι.'],
  ['Κάθε επιλογή έχει τίμημα', 'Θα δεχτείς; Θα αρνηθείς; Η παρέα παρακολουθεί.'],
  ['Στο τέλος, μόνο μία', 'Μία παίκτρια στέφεται νικήτρια της βραδιάς.'],
];
export function MysterySection({ onBook }) {
  const pool = sitePhotoPool();
  const pics = pool.slice(1, 4).length === 3 ? pool.slice(1, 4) : pool.slice(0, 3);
  return (
    <section id="mystery" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Η εμπειρία" title={<>Ό,τι συμβαίνει, <span className="dot-gold-text">μένει μυστικό</span></>} text="Μια ιδιωτική βραδιά-παιχνίδι για παρέες 3 έως 10 γυναικών, σε σπίτι ή βίλα. Μία βραδιά ή μαραθώνιος 48 και 72 ωρών." />
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-6">
          {MYSTERY.map(([t, x], i) => (
            <Reveal key={t} delay={i * 100} className="s26-spot group relative overflow-hidden rounded-[28px] bg-[color:var(--pg-120d0a,#120D0A)] ring-1 ring-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_25%,transparent)]">
              <div className="relative aspect-[4/5] overflow-hidden">
                {pics[i] ? <img src={pics[i]} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" />
                  : <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#3a2a10,#000_70%)]" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <h3 className="font-display text-2xl leading-tight text-white sm:text-3xl">{t}</h3>
                  <p className="mt-2 text-sm text-white/75">{x}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 text-center"><button type="button" onClick={() => onBook('movie')} className="s26-cta h-12 rounded-full px-8 font-bold text-black active:scale-95">Κλείσε θέση</button></div>
      </div>
    </section>
  );
}

export function ExperiencesRail({ onOpen, onBook }) {
  const event = SITE_EVENTS[0] || { id: 'movie' };
  const c = getSiteContent(event.id);
  const facts = factsFor(event.id);
  const pool = sitePhotoPool();
  const hero = imageFor(event.id);
  return (
    <section id="experiences" className="relative py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-24 mx-auto h-[380px] max-w-5xl rounded-full bg-[color:color-mix(in_srgb,var(--pg-c2305e,#C2305E)_10%,transparent)] blur-[120px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Η εμπειρία" title={<>Μία βραδιά, <span className="dot-gold-text">μία νικήτρια</span></>} text="Ό,τι γίνεται μέσα στο παιχνίδι το ανακαλύπτεις μόνο εκεί." />
        <Reveal>
          <article className="s26-spot group relative grid overflow-hidden rounded-[32px] bg-[color:var(--pg-120d0a,#120D0A)] ring-1 ring-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_30%,transparent)] shadow-[0_50px_140px_-50px_rgba(232,194,107,.45)] lg:grid-cols-[1.25fr_1fr]">
            <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[460px]">
              {/* θολό φόντο + ολόκληρη η αφίσα (κάθετη ή οριζόντια, χωρίς άσχημο κόψιμο) */}
              <SafeImg src={hero} fallback={pool[0]} className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <SafeImg src={hero} fallback={pool[0]} className="absolute inset-0 h-full w-full object-contain transition-transform [transition-duration:1600ms] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[color:var(--pg-120d0a,#120D0A)] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[color:var(--pg-120d0a,#120D0A)]" />
              <div className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)] backdrop-blur">🎬 Το παιχνίδι</div>
            </div>
            <div className="relative flex flex-col justify-center p-6 sm:p-10">
              <h3 className="font-display text-4xl leading-[0.95] text-white sm:text-5xl">{(c.titleLines || [c.tab || 'DEAL OF TEMPATIONS']).join(' ')}</h3>
              <p className="mt-4 text-white/75">{c.tagline}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">{facts.map((f) => <span key={f} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85">{f}</span>)}</div>
              <div className="mt-7 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => onBook(event.id)} className="h-12 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] font-bold text-black active:scale-[0.97]">Κλείσε θέση</button>
                <button type="button" onClick={() => onOpen(event.id)} className="h-12 rounded-full border border-white/25 bg-white/5 font-semibold text-white active:scale-[0.97]">Δες την εμπειρία</button>
              </div>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Πώς λειτουργεί
export function HowItWorks() {
  const steps = [
    { n: '01', title: 'Κάνεις αίτηση', text: 'Συμπληρώνεις την αίτηση συμμετοχής σε 3 λεπτά.' },
    { n: '02', title: 'Παίρνεις πρόσκληση', text: 'Αν εγκριθεί, λαμβάνεις την πρόσκλησή σου με ημερομηνία, χώρο και ό,τι χρειάζεται.' },
    { n: '03', title: 'Έρχεσαι', text: 'Μόνο με το κινητό σου. Όλα τα υπόλοιπα σε περιμένουν εκεί.' },
  ];
  return (
    <section id="how" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Πώς λειτουργεί" title={<>Τρία βήματα ως <span className="dot-gold-text">τη βραδιά</span></>} />
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-6">
          {steps.map((step, i) => (
            <Reveal key={step.n} delay={i * 100} className="s26-spot relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-6 sm:p-8">
              <div className="font-display text-6xl leading-none text-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_25%,transparent)]">{step.n}</div>
              <h3 className="mt-4 text-xl font-bold text-white">{step.title}</h3>
              <p className="mt-2 text-white/65">{step.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Γκαλερί με μεγέθυνση
export function GallerySection({ eventId }) {
  const modeId = SITE_MODE_IDS[eventId];
  const modeGallery = (id) => (MODE_MEDIA[id]?.gallery || []).filter(Boolean);
  // Γκαλερί του Admin: του mode αν υπάρχει· αλλιώς η Heist γκαλερί (Arrest Heist) ή η Pajama γκαλερί (modes με πιτζάμες).
  const fallback = modeId === 'arrest_heist' ? HEIST_PHOTOS : ['lockdown', 'marathon_4h', 'villa_takeover'].includes(modeId) ? PAJAMA_PHOTOS : [];
  const base = modeId
    ? (modeGallery(modeId).length ? modeGallery(modeId) : fallback.filter(Boolean))
    : sitePhotoPool().slice(0, 16);
  // 8.1.1 · Το Site έχει πια μόνο το DEAL OF TEMPATIONS: οι γκαλερί Heist/Pajama, η εικόνα «Βραδιά Ληστείας» και το
  // εξώφυλλο Pedi Glam μπαίνουν στη γκαλερί του — μόνο όσες ανέβασες εσύ (όχι οι παλιές προεπιλεγμένες).
  const own = (u) => u && u !== DEFAULTS.photoHeistNight && u !== DEFAULTS.photoGame && u !== DEFAULTS.photoSlippers && u !== DEFAULTS.heistNight;
  const extra = (!modeId || modeId === 'deal_movie')
    ? [...HEIST_PHOTOS, ...PAJAMA_PHOTOS, ART.heistNight, MODE_MEDIA.pedi_glam?.cover !== DEFAULTS.modeCover_pedi_glam ? MODE_MEDIA.pedi_glam?.cover : ''].filter(own)
    : [];
  const allPhotos = [...new Set([...base, ...extra])];
  // 15.8.0 · φωτογραφίες που σβήστηκαν από τον server δεν αφήνουν άδεια κουτιά
  const [broken, setBroken] = useState([]);
  const photos = allPhotos.filter((u) => isPhoto(u) && !broken.includes(u));
  const [open, setOpen] = useState(-1);
  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % photos.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, photos.length]);
  if (!photos.length) return null;
  return (
    <section id="gallery" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Γκαλερί" title={<>Η <span className="dot-gold-text">ατμόσφαιρα</span></>} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {photos.map((src, i) => (
            <Reveal key={src + i} delay={(i % 6) * 60} className="">
              <button type="button" onClick={() => setOpen(i)} className="relative block aspect-[4/3] w-full overflow-hidden rounded-[20px] ring-1 ring-white/10" aria-label={`Μεγέθυνση φωτογραφίας ${i + 1}`}>
                <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBroken((b) => [...b, src])} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
              </button>
            </Reveal>
          ))}
        </div>
      </div>
      {open >= 0 && (
        <div role="dialog" aria-modal="true" aria-label="Φωτογραφία" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4" onClick={() => setOpen(-1)}>
          <img src={photos[open]} alt="" className="max-h-[86vh] max-w-full rounded-2xl object-contain" />
          <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(-1); }} aria-label="Κλείσιμο" className="absolute right-4 top-4 h-11 w-11 rounded-full bg-white/10 text-xl text-white">✕</button>
          {photos.length > 1 && <>
            <button type="button" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + photos.length) % photos.length); }} aria-label="Προηγούμενη" className="absolute left-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-white/10 text-2xl text-white">‹</button>
            <button type="button" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % photos.length); }} aria-label="Επόμενη" className="absolute right-3 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-white/10 text-2xl text-white">›</button>
          </>}
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ Ασφάλεια
// ------------------------------------------------------------------ Απορίες
export function FaqSection({ items }) {
  const [open, setOpen] = useState(0);
  if (!items?.length) return null;
  return (
    <section id="faq" className="py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionTitle center kicker="Απορίες" title="Ό,τι θες να ξέρεις" />
        <div className="divide-y divide-white/10 rounded-[28px] border border-white/10 bg-white/[0.03]">
          {items.map((item, i) => (
            <div key={item.q}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-7">
                <span className="text-base font-semibold text-white sm:text-lg">{item.q}</span>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-transform ${open === i ? 'rotate-45' : ''}`}>+</span>
              </button>
              <div className={`grid transition-all duration-300 ${open === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                <p className="overflow-hidden px-5 pb-5 text-white/65 sm:px-7">{item.a}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Τελικό CTA
export function FinalCta({ title, text, label, onClick }) {
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-24">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] p-8 text-center sm:p-16">
        {sitePhotoPool()[0] && <img src={sitePhotoPool()[0]} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
        <div className="absolute inset-0 bg-gradient-to-br from-[#2a1f08]/95 via-black/85 to-[#3a0d1a]/80" />
        <div className="relative">
          <Kicker>Κλειστή λίστα · λίγες θέσεις</Kicker>
          <h2 className="mx-auto mt-5 max-w-3xl font-display text-[clamp(2.2rem,7vw,4.5rem)] leading-[0.95] text-white">{title}</h2>
          {text && <p className="mx-auto mt-4 max-w-xl text-white/70">{text}</p>}
          <div className="mt-8"><PrimaryButton onClick={onClick}>{label}</PrimaryButton></div>
        </div>
      </Reveal>
    </section>
  );
}

// ------------------------------------------------------------------ Σελίδα εμπειρίας
export function StorySection({ c }) {
  return (
    <section id="story" className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <SectionTitle kicker={c.scenarioKicker || 'Το παιχνίδι'} title={c.scenarioTitle} />
          <div className="space-y-5 text-lg leading-relaxed text-white/75">{(c.scenario || []).map((p) => <Reveal as="p" key={p}>{p}</Reveal>)}</div>
        </div>
        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {(c.highlights || []).map((h, i) => (
            <Reveal key={h} delay={i * 70} className="flex items-center gap-4 rounded-[22px] border border-white/10 bg-white/[0.04] p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] font-display text-black">{i + 1}</span>
              <span className="text-lg font-semibold text-white">{h}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function InfoSection({ c, eventDate }) {
  const info = (c.info || []).map((item) => ({ ...item, text: String(item.text || '').replace('{date}', eventDate || 'Ανακοινώνεται με την πρόσκληση') }));
  if (!info.length) return null;
  const icons = ['📅', '📍', '👗', '🎒'];
  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {info.map((item, i) => (
          <Reveal key={item.title} delay={i * 70} className="rounded-[24px] bg-white/[0.04] p-6 ring-1 ring-white/10">
            <div className="text-2xl">{icons[i] || '✦'}</div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">{item.title}</div>
            <div className="mt-1 text-white/85">{item.text}</div>
          </Reveal>
        ))}
      </div>
      {c.participation && <Reveal as="p" className="mx-auto mt-8 max-w-3xl px-4 text-center text-white/60">{c.participation}</Reveal>}
    </section>
  );
}

// ------------------------------------------------------------------ Σταθερό κουμπί στο κινητό
export function MobileBookBar({ label, onClick }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 p-3 transition-transform duration-300 md:hidden ${shown ? 'translate-y-0' : 'translate-y-full'}`} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
      <div className="s26-dock"><button type="button" onClick={onClick} className="s26-cta h-14 w-full rounded-full text-base font-bold text-black">{label} →</button></div>
    </div>
  );
}

export function SiteFooter({ onHome }) {
  return (
    <footer className="border-t border-white/10 px-4 pb-28 pt-12 text-center md:pb-12">
      <a href="/site" onClick={(e) => { e.preventDefault(); onHome(); }} className="font-display text-sm tracking-[0.3em] text-[color:var(--pg-f7e3a8,#F7E3A8)]">DEAL OF TEMPATIONS</a>
      <div className="mt-2 text-xs tracking-[0.2em] text-white/40">Η ΙΔΙΩΤΙΚΗ ΒΡΑΔΙΑ-ΠΑΙΧΝΙΔΙ · 18+</div>
      <div className="mt-5 flex justify-center gap-5 text-sm text-white/55">
        <a href="/forms" className="hover:text-white">Φόρμα συμμετοχής</a>
      </div>
      <div className="mt-3 flex justify-center gap-5 text-xs text-white/40">
        <a href="/terms" className="hover:text-white">Όροι Χρήσης</a>
        <a href="/privacy" className="hover:text-white">Πολιτική Απορρήτου</a>
      </div>
    </footer>
  );
}

// Ημερολόγιο διαθεσιμότητας (Admin → Ιστοσελίδα → Αρχική). Δείχνει μόνο μελλοντικές ημερομηνίες.
export function CalendarSection({ items = [], onBook }) {
  const upcoming = (items || [])
    .filter((item) => item?.date && !Number.isNaN(Date.parse(item.date)) && Date.parse(item.date) > Date.now())
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  if (!upcoming.length) return null;
  return (
    <section id="calendar" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionTitle kicker="Ημερολόγιο" title={<>Οι επόμενες <span className="dot-gold-text">βραδιές</span></>} text="Διάλεξε ημερομηνία και κλείσε θέση πριν γεμίσει." />
        <ul className="mt-8 divide-y divide-white/10 overflow-hidden rounded-[28px] bg-[#111] ring-1 ring-white/10">
          {upcoming.map((item, i) => {
            const c = getSiteContent(item.event);
            const left = Math.max(0, Number(item.seats || 0) - Number(item.booked || 0));
            const soldOut = Number(item.seats || 0) > 0 && left === 0;
            const d = new Date(item.date);
            return (
              <li key={`${item.date}-${i}`} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <div className="w-16 shrink-0 text-center">
                  <div className="text-xs font-semibold uppercase tracking-[0.15em] text-[color:var(--pg-e8c26b,#E8C26B)]">{d.toLocaleDateString('el-GR', { month: 'short' })}</div>
                  <div className="font-display text-3xl leading-none text-white">{d.getDate()}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white">{item.title || c.tab || (c.titleLines || []).join(' ')}</div>
                  <div className="text-sm text-white/60">{d.toLocaleDateString('el-GR', { weekday: 'long' })} · {d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                <div className={`rounded-full px-3 py-1 text-sm font-semibold ${soldOut ? 'bg-white/10 text-white/50' : left > 0 && left <= 3 ? 'bg-[#FF453A]/15 text-[#FF8A80]' : 'bg-[#30D158]/15 text-[#7BE495]'}`}>
                  {soldOut ? 'Εξαντλήθηκε' : Number(item.seats || 0) > 0 ? `${left} ${left === 1 ? 'θέση' : 'θέσεις'}` : 'Διαθέσιμο'}
                </div>
                <button type="button" disabled={soldOut} onClick={() => item.roomCode ? window.location.assign('/deal/'+encodeURIComponent(item.roomCode)) : onBook(item.event)} className="h-11 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-5 text-sm font-bold text-black disabled:opacity-30">Κλείσε θέση</button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
