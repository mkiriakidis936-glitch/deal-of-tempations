import React, { useEffect, useRef, useState } from 'react';
import { VIDEOS_OFF } from '@/data/lightMedia'; // χωρίς βίντεο
import MediaSpot from '@/components/shared/MediaSpot';
import { ART, PHOTO, FILM, MODE_COVERS, MODE_MEDIA, HEIST_PHOTOS, PAJAMA_PHOTOS, videosFor } from '@/data/brandArt';
import { SITE_EVENTS, getSiteContent } from '@/data/siteContent';
import { modeMeta, durationLabel } from '@/data/modes/modeRegistry';
import { MODE_GUIDE, SAFETY_RULES } from '@/data/modes/modeGuide';
import SiteVault3D from '@/components/three/SiteVault3D'; // 13.2.0
import { CONTINENTS } from '@/data/modes/campaignContent';
import { contArt, movieArt } from '@/lib/movieArt';
import { STAGES } from '@/data/modes/kickoffContent'; // 21.1.0 · «Πώς παίζεται»
import { TEN_GAMES, SCENARIOS } from '@/data/modes/continentGames';
import { FORMATS } from '@/data/modes/campaignContent';
import { isVideoUrl } from '@/lib/mediaKind';

// ------------------------------------------------------------------
// Το νέο /site: κινηματογραφική βιτρίνα. Όλα τα κείμενα έρχονται από
// Admin → Site & Σενάριο και όλα τα media από το MODE MEDIA CENTER.
// ------------------------------------------------------------------

export const SITE_MODE_IDS = { movie: 'deal_movie', classic: 'classic', pedi_glam: 'pedi_glam', heist: 'arrest_heist', lockdown: 'lockdown', marathon4h: 'marathon_4h', villa: 'villa_takeover' };

const imageFor = (ev) => {
  const modeId = SITE_MODE_IDS[ev];
  const media = MODE_MEDIA[modeId] || {};
  return media.hero || media.cover || MODE_COVERS[`modeCover_${modeId}`] || (ev === 'heist' ? ART.heistNight : '') || ART.poster;
};

const factsFor = (ev) => {
  const meta = modeMeta(SITE_MODE_IDS[ev]);
  if (!meta) return ['2 ομάδες', '4–10 παίκτριες', '18+'];
  const hours = durationLabel(meta);
  return [hours, `${meta.min}–${meta.max} παίκτριες`, '18+'];
};

// 15.8.0 · Το Site ΠΟΤΕ άδειο: κάθε θέση παίρνει την καλύτερη διαθέσιμη φωτογραφία — πρώτα όσες ανέβηκαν
// στο Admin (Ταινία, ήπειροι, γκαλερί), μετά οι ενσωματωμένες φωτογραφίες της εφαρμογής.
const isPhoto = (u) => typeof u === 'string' && !!u && !isVideoUrl(u);
export function sitePhotoPool() {
  const out = [];
  const add = (u) => { if (isPhoto(u) && !out.includes(u)) out.push(u); };
  const movie = MODE_MEDIA.deal_movie || {};
  (movie.sections || []).forEach((x) => add(x?.image));
  [movie.hero, movie.cover].forEach(add);
  (movie.gallery || []).forEach(add);
  CONTINENTS.forEach((c) => { const m = MODE_MEDIA[c.id] || {}; [m.hero, m.cover, ...(m.gallery || [])].forEach(add); });
  [...HEIST_PHOTOS, ...PAJAMA_PHOTOS].forEach(add);
  [ART.group, ART.heist5, ART.heist1, ART.heist3, ART.heist7, ART.heist8, ART.heist10, ART.heist2, ART.heist4, ART.heist6, ART.heist9, ART.heistNight, ART.poster].forEach(add);
  return out;
}
const continentPhoto = (c, i, pool) => {
  const m = MODE_MEDIA[c.id] || {};
  return [contArt('card', c.id), contArt('hero', c.id), m.hero, m.cover].find(isPhoto) || pool[(i * 2 + 1) % Math.max(pool.length, 1)] || ART.poster;
};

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
  const cls = `group relative inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-[#E8C26B] px-8 text-base font-bold text-black shadow-[0_10px_40px_-10px_rgba(232,194,107,0.7)] transition-transform active:scale-[0.97] ${className}`;
  const inner = <><span className="relative z-10">{children}</span><span className="relative z-10 transition-transform group-hover:translate-x-1">→</span><span className="dot-shine absolute inset-0" aria-hidden="true" /></>;
  return href ? <a href={href} onClick={onClick} className={cls}>{inner}</a> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

const GhostButton = ({ children, onClick, href }) => (
  <a href={href || '#'} onClick={onClick} className="inline-flex h-14 items-center justify-center rounded-full border border-white/25 bg-white/5 px-7 text-base font-semibold text-white backdrop-blur transition-colors hover:bg-white/10">{children}</a>
);

// ------------------------------------------------------------------ Πλοήγηση
export function SiteTopBar({ isHome, onHome, onBook }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const links = isHome
    ? [['#experiences', 'Η εμπειρία'], ['#how', 'Πώς λειτουργεί'], ['#faq', 'Απορίες']]
    : [['#story', 'Το παιχνίδι'], ['#flow', 'Ροή'], ['#gallery', 'Γκαλερί'], ['#faq', 'Απορίες']];
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? 'border-b border-[#8a6a2e]/40 bg-[#0f0d13]/85 backdrop-blur-xl' : 'bg-gradient-to-b from-[#0f0d13]/80 to-transparent'}`} style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:h-20 sm:px-6" aria-label="Κύρια πλοήγηση">
        <a href="/site" onClick={(e) => { e.preventDefault(); onHome(); }} className="mr-auto flex items-center gap-2.5">
          <img src={ART.emblem} alt="" className="h-9 w-9 rounded-full ring-1 ring-[#E8C26B]/40" />
          <span className="font-display text-sm tracking-[0.25em] text-[#F7E3A8] sm:text-base">DEAL OF TEMPATIONS</span>
        </a>
        <div className="hidden items-center gap-6 text-sm text-white/75 md:flex">
          {links.map(([href, label]) => <a key={href} href={href} className="transition-colors hover:text-white">{label}</a>)}
        </div>
        <button type="button" onClick={onBook} className="h-10 rounded-full bg-[#E8C26B] px-5 text-sm font-bold text-black active:scale-95">Κλείσε θέση</button>
      </nav>
    </header>
  );
}

// ------------------------------------------------------------------ Hero
export function SiteHeroV2({ overline, titleLines = [], tagline, image, slot, facts = [], primary, onPrimary, secondary, secondaryHref, onSecondary, eventDate }) {
  return (
    <section id="top" className="relative flex min-h-[100svh] items-end overflow-hidden">
      <div className="absolute inset-0">
        <MediaSpot src={image} slot={slot} eager alt="" className="dot-kenburns h-full w-full object-cover" fallback={<div className="h-full w-full bg-[radial-gradient(ellipse_at_top,#3a2a10,#000_70%)]" />} />
        {/* 11.0.0 · Σκηνή game show πάνω στη φωτογραφία: μωβ τόνος, προβολείς, πάτωμα LED */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, #07060a 0%, rgba(15,13,19,.72) 45%, rgba(40,32,22,.25) 100%)' }} />
        <div className="show-stage absolute inset-0" style={{ background: 'transparent' }} aria-hidden="true" />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(50% 50% at 15% 100%, rgba(255,47,179,.35), transparent 70%), radial-gradient(40% 50% at 90% 10%, rgba(247,227,168,.25), transparent 70%)' }} />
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
          <Reveal delay={320} className="mt-10 grid grid-cols-4 gap-2 border-t border-white/10 pt-6 sm:flex sm:gap-x-10">
            {facts.map((fact) => <div key={fact.label || fact} className="text-xs text-white/60 sm:text-sm"><span className="block font-display text-xl text-white sm:text-2xl">{fact.value || fact}</span>{fact.label}</div>)}
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function Marquee({ words }) {
  const row = [...words, ...words];
  return (
    <div className="show-ticker relative overflow-hidden py-4" aria-hidden="true">
      <div className="dot-marquee flex w-max gap-10 whitespace-nowrap font-display text-xl tracking-wide text-white sm:text-2xl">
        {row.map((word, i) => <span key={i} className="flex shrink-0 items-center gap-10 whitespace-nowrap">{word}<span className="text-[#E8C26B]">★</span></span>)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Εμπειρίες (αφίσες)
// 15.8.0 · ΕΝΑ παιχνίδι: μεγάλη κάρτα της Ταινίας + οι 5 ήπειροί της + τι υπάρχει μέσα (γεμάτο, ποτέ άδειο).
const INSIDE = [
  ['🎲', 'Ταμπλό & ζάρι', 'Ο χάρτης με τις 5 ηπείρους, κινήσεις και στάσεις.'],
  ['💼', 'Deal or No Deal', 'Κουτιά, προσφορές του Τραπεζίτη και το μεγάλο δώρο.'],
  ['💃', "Παιχνίδια για Κορίτσια", 'Βασίλισσα του Γκλαμ, Red/Πράσινη Σημαία, Η Αλήθεια για Εκείνον, Girls\' Night.'],
  ['🎡', 'Τροχοί & κληρώσεις', 'Τροχός ποινών, κλήρωση ονομάτων, ανατροπές.'],
  ['⛓️', 'Δοκιμασίες', 'Χειροπέδες, σχοινί, σαγιονάρες, παπούτσια & κάλτσες.'],
  ['👑', 'Φινάλε', 'Τελική κρίση, νικήτρια και το Μεγάλο Δώρο.'],
];
export function ExperiencesRail({ onOpen, onBook }) {
  const event = SITE_EVENTS[0] || { id: 'movie' };
  const c = getSiteContent(event.id);
  const facts = factsFor(event.id);
  const pool = sitePhotoPool();
  const hero = imageFor(event.id);
  return (
    <section id="experiences" className="relative py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-24 mx-auto h-[380px] max-w-5xl rounded-full bg-[#ff2fb3]/10 blur-[120px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Η εμπειρία" title={<>Μία βραδιά, <span className="dot-gold-text">πέντε ήπειροι</span></>} text="Κλασική, Σύλληψη & Ληστεία, Κλείδωμα με Πιτζάμες 18+, Ληστεία με Πιτζάμες & Σύλληψη και Κατάληψη της Βίλας σε έναν χάρτη — με Deal or No Deal, Παιχνίδια για Κορίτσια, τροχούς και φινάλε." />
        <Reveal>
          <article className="group relative grid overflow-hidden rounded-[32px] bg-[#0d0820] ring-1 ring-[#E8C26B]/30 shadow-[0_50px_140px_-50px_rgba(232,194,107,.45)] lg:grid-cols-[1.25fr_1fr]">
            <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[460px]">
              {/* θολό φόντο + ολόκληρη η αφίσα (κάθετη ή οριζόντια, χωρίς άσχημο κόψιμο) */}
              <SafeImg src={hero} fallback={pool[0]} className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <SafeImg src={hero} fallback={pool[0]} className="absolute inset-0 h-full w-full object-contain transition-transform duration-[1.6s] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d0820] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#0d0820]" />
              <div className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.3em] text-[#E8C26B] backdrop-blur">🎬 Το παιχνίδι</div>
            </div>
            <div className="relative flex flex-col justify-center p-6 sm:p-10">
              <h3 className="font-display text-4xl leading-[0.95] text-white sm:text-5xl">{(c.titleLines || [c.tab || 'DEAL OF TEMPATIONS']).join(' ')}</h3>
              <p className="mt-4 text-white/75">{c.tagline}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">{facts.map((f) => <span key={f} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85">{f}</span>)}</div>
              <div className="mt-7 grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => onBook(event.id)} className="h-12 rounded-full bg-[#E8C26B] font-bold text-black active:scale-[0.97]">Κλείσε θέση</button>
                <button type="button" onClick={() => onOpen(event.id)} className="h-12 rounded-full border border-white/25 bg-white/5 font-semibold text-white active:scale-[0.97]">Δες την εμπειρία</button>
              </div>
            </div>
          </article>
        </Reveal>
        {/* 23.0.0 · Οι άλλες δύο βραδιές που παίζονται αυτόνομα (Η Βραδιά, Πιτζάμες & Πεντικιούρ). */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {SITE_EVENTS.slice(1).map((other) => {
            const oc = getSiteContent(other.id);
            return (
              <Reveal key={other.id}>
                <article className="overflow-hidden rounded-[28px] bg-[#0d0820] ring-1 ring-white/15">
                  <div className="relative aspect-[16/9] overflow-hidden"><SafeImg src={imageFor(other.id)} fallback={pool[0]} className="absolute inset-0 h-full w-full object-cover" /></div>
                  <div className="p-5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#E8C26B]">{oc.overline}</div>
                    <h3 className="mt-1 font-display text-3xl text-white">{(oc.titleLines || [other.label]).join(' ')}</h3>
                    <p className="mt-2 text-sm text-white/75">{oc.tagline}</p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => onBook(other.id)} className="h-11 rounded-full bg-[#E8C26B] font-bold text-black active:scale-[0.97]">Κλείσε θέση</button>
                      <button type="button" onClick={() => onOpen(other.id)} className="h-11 rounded-full border border-white/25 bg-white/5 font-semibold text-white active:scale-[0.97]">Δες την εμπειρία</button>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
      <div className="dot-rail mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:px-6 lg:mx-auto lg:grid lg:max-w-7xl lg:grid-cols-5 lg:overflow-visible">
        {CONTINENTS.map((ct, i) => (
          <Reveal key={ct.id} delay={i * 80} className="w-[62vw] max-w-[260px] shrink-0 snap-center sm:w-[36vw] lg:w-auto lg:max-w-none">
            <article className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[24px] bg-[#111] ring-1 ring-white/10 transition-transform duration-500 hover:-translate-y-1">
              <SafeImg src={continentPhoto(ct, i, pool)} fallback={pool[i % Math.max(pool.length, 1)]} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
              <div className="relative p-4">
                <div className="font-display text-xs tracking-[0.3em] text-[#E8C26B]">ΗΠΕΙΡΟΣ {ct.no}</div>
                <h4 className="mt-1 font-display text-xl leading-none text-white">{ct.name}</h4>
                <p className="mt-1.5 line-clamp-2 text-xs text-white/70">{ct.motif}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-2 gap-3 px-4 sm:px-6 lg:grid-cols-6">
        {INSIDE.map(([icon, title, text], i) => (
          <Reveal key={title} delay={i * 60} className="rounded-[22px] bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-4 ring-1 ring-white/10">
            <div className="text-2xl">{icon}</div>
            <div className="mt-2 text-sm font-bold text-white">{title}</div>
            <p className="mt-1 text-xs leading-relaxed text-white/60">{text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Πώς λειτουργεί
export function HowItWorks() {
  const steps = [
    { n: '01', title: 'Διαλέγεις εμπειρία', text: 'Συμπληρώνεις τη φόρμα σε 3 λεπτά: όνομα, νύχια, παπούτσια, κάλτσες και τα παιχνίδια που θες.' },
    { n: '02', title: 'Παίρνεις έγκριση', text: 'Η διοργανώτρια εγκρίνει τη θέση σου και λαμβάνεις διεύθυνση και τελευταίες λεπτομέρειες.' },
    { n: '03', title: 'Ζεις τη βραδιά', text: 'Μπαίνεις με το κινητό σου. Η TV δείχνει τη δράση, το κινητό τις δικές σου μυστικές αποστολές.' },
  ];
  return (
    <section id="how" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Πώς λειτουργεί" title={<>Τρία βήματα ως <span className="dot-gold-text">τη βραδιά</span></>} />
        <div className="grid gap-4 sm:grid-cols-3 sm:gap-6">
          {steps.map((step, i) => (
            <Reveal key={step.n} delay={i * 100} className="relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-6 sm:p-8">
              <div className="font-display text-6xl leading-none text-[#E8C26B]/25">{step.n}</div>
              <h3 className="mt-4 text-xl font-bold text-white">{step.title}</h3>
              <p className="mt-2 text-white/65">{step.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ 21.1.0 · Πώς παίζεται
// Το Ξεκίνημα (3 στάδια), οι 5 ήπειροι με τα παιχνίδια τους, οι τρεις διάρκειες, τα ψηφιακά και η ασφάλεια.
export function HowToPlaySection() {
  const [open, setOpen] = useState(CONTINENTS[1]?.id || CONTINENTS[0]?.id);
  const games = TEN_GAMES.filter((g) => g.conts.includes(open)); // 22.7.0 · τα 10 σταθερά παιχνίδια
  const digital = [
    ['🎡', 'Ρουλέτα Εντολών', 'Ο τροχός διαλέγει ποια εκτελεί και ποια δέχεται τη δοκιμασία — ή γλιτώνει με Token Ασυλίας.'],
    ['🦹', 'Πάνελ Ληστείας', 'Επίθεση για λεία: η αμυνόμενη διαλέγει από το κινητό της — παράδοση, αντίσταση ή μονομαχία.'],
    ['📡', 'Νυχτερινό Radar', 'Τα φώτα σβήνουν και κάθε παίκτρια παίρνει μυστική αποστολή στο κινητό της.'],
  ];
  return (
    <section id="play" className="relative py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="Πώς παίζεται" title={<>Από το <span className="dot-gold-text">Ξεκίνημα</span> ως τη στέψη</>} text="Όλα τα κανονίζει το Tablet της διοργανώτριας: η TV δείχνει χρονόμετρα και αποτελέσματα, κάθε κινητό τη δική του απόφαση." />

        <Reveal className="mb-12 overflow-hidden rounded-[28px] border border-white/10">
          <SafeImg src="/site/howto_livingroom.jpg" alt="Η παρέα στο σαλόνι: TV με τον χάρτη, Tablet και κινητά" className="aspect-[16/9] w-full object-cover sm:aspect-[21/9]" />
        </Reveal>
        <h3 className="mb-4 text-lg font-bold text-white">🚪 Το Ξεκίνημα · 3 στάδια</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n, i) => (
            <Reveal key={n} delay={i * 100} className="overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.04]">
              <SafeImg src={movieArt(STAGES[n].photo)} alt={STAGES[n].short} className="aspect-[4/3] w-full object-cover" />
              <div className="p-5">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#E8C26B]">Στάδιο {n}</div>
                <div className="mt-1 text-lg font-bold text-white">{STAGES[n].short}</div>
                <p className="mt-2 text-sm text-white/65">{STAGES[n].rule}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <h3 className="mb-4 mt-14 text-lg font-bold text-white">🗺️ 5 ήπειροι · τα παιχνίδια τους</h3>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist">
          {CONTINENTS.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={open === c.id} onClick={() => setOpen(c.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${open === c.id ? 'bg-[#E8C26B] text-black' : 'bg-white/10 text-white/80'}`}>{c.no} · {c.short}</button>
          ))}
        </div>
        {games.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g) => (
              <div key={g.id} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <SafeImg src={movieArt(g.photo)} alt="" className="h-20 w-16 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#E8C26B]">{g.no} · {String(Math.floor(g.secs / 60)).padStart(2, '0')}:{String(g.secs % 60).padStart(2, '0')}</div>
                  <div className="text-sm font-bold leading-snug text-white">{g.title}</div>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-white/60">Η Κλασική ήπειρος είναι το Ξεκίνημα και ο χάρτης: νύχια, πρώτα παπούτσια/κάλτσες, ζάρια και η 1η Καταζητούμενη.</p>}
        <p className="mt-3 text-xs text-white/50">+ {SCENARIOS.length} σενάρια με χρονόμετρο που μπορούν να πέσουν σε κάθε ήπειρο, κάρτες Διαλόγου, Ανατροπών, Εντάλματος, Ληστείας και Άμυνας.</p>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 text-lg font-bold text-white">⏱️ Τρεις διάρκειες</h3>
            <div className="space-y-3">
              {['quick', 'h48', 'h72'].map((k) => FORMATS[k] && (
                <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="font-bold text-white">{FORMATS[k].label}</div>
                  <div className="text-sm text-white/65">{FORMATS[k].text}</div>
                  <div className="mt-1 text-xs text-white/45">{FORMATS[k].acts.map((a) => a.title).join(' → ')}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-bold text-white">📱 Ψηφιακά παιχνίδια</h3>
            <div className="space-y-3">
              {digital.map(([icon, t, d]) => (
                <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><div className="font-bold text-white">{icon} {t}</div><div className="text-sm text-white/65">{d}</div></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Οι 3 οθόνες
export function ThreeScreens() {
  // 15.8.0 · πάντα με φωτογραφία (πριν έμενε μαύρο κενό όταν δεν υπήρχαν εικόνες των παλιών modes)
  const pool = sitePhotoPool();
  // 21.2.0 · αληθινά στιγμιότυπα του app (TV, Tablet, κινητό) — όχι τυχαίες φωτογραφίες
  const tv = '/site/screen_tv.jpg';
  const tablet = '/site/screen_tablet.jpg';
  const phone = '/site/screen_phone.jpg';
  const tvFallback = [contArt('hero', 'classic'), contArt('hero', 'villa_takeover'), ART.group].find(isPhoto) || pool[0];
  const items = [
    { icon: '📺', title: 'Τηλεόραση', text: 'Η σκηνή της βραδιάς: φάσεις, χρονόμετρα, βαθμολογία και η τελετή της νικήτριας.' },
    { icon: '📟', title: 'Tablet', text: 'Η διοργανώτρια σκηνοθετεί τα πάντα: κάρτες, φάσεις, ποινές και ΣΤΟΠ με ένα άγγιγμα.' },
    { icon: '📱', title: 'Το κινητό σου', text: 'Ζάρι, ψηφοφορίες, κωδικοί και μυστικές αποστολές που βλέπεις μόνο εσύ.' },
  ];
  return (
    <section className="relative overflow-hidden py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-x-0 top-1/3 mx-auto h-[420px] max-w-4xl rounded-full bg-[#E8C26B]/10 blur-[120px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle center kicker="Τρεις οθόνες, μία βραδιά" title={<>Σαν <span className="dot-gold-text">τηλεπαιχνίδι</span>, στο σαλόνι σου</>} />
        <Reveal className="relative mx-auto mb-14 max-w-4xl">
          <div className="overflow-hidden rounded-[22px] border-[6px] border-[#141117] bg-black shadow-2xl ring-1 ring-white/10">
            <SafeImg src={tv} fallback={tvFallback || ART.group} className="aspect-video w-full object-cover" />
          </div>
          <div className="absolute -bottom-8 -left-2 w-[34%] overflow-hidden rounded-[18px] border-[5px] border-[#141117] shadow-2xl sm:-left-10">
            <SafeImg src={tablet} fallback={pool[1] || ART.heist5} className="aspect-[4/3] w-full object-cover object-top" />
          </div>
          <div className="absolute -bottom-10 -right-2 w-[18%] overflow-hidden rounded-[22px] border-[5px] border-[#141117] shadow-2xl sm:-right-6">
            <SafeImg src={phone} fallback={pool[2] || ART.heist3} className="aspect-[9/19] w-full object-cover object-top" />
          </div>
        </Reveal>
        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {items.map((item, i) => (
            <Reveal key={item.title} delay={i * 90} className="rounded-[24px] bg-white/[0.04] p-6 ring-1 ring-white/10">
              <div className="text-3xl">{item.icon}</div>
              <h3 className="mt-3 text-lg font-bold text-white">{item.title}</h3>
              <p className="mt-1.5 text-sm text-white/65">{item.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Βίντεο
// 15.3.0 · Η ταινία ΜΟΝΟ στο δικό της link (PDF Version 15): στο Site μια ελαφριά κάρτα-σύνδεσμος, χωρίς βίντεο.
export function MovieLinkSection() {
  return (
    <section id="tainia" className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <a href="/movie" className="group relative flex flex-col items-start gap-3 overflow-hidden rounded-[28px] p-6 ring-1 ring-[#E8C26B]/35 sm:flex-row sm:items-center sm:justify-between sm:p-8"
          style={{ background: 'radial-gradient(120% 140% at 0% 0%, rgba(232,194,107,.22), rgba(17,16,20,1) 60%)' }}>
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.35em] text-[#E8C26B]">DEAL OF TEMPATIONS</div>
            <div className="mt-2 font-display text-3xl text-white sm:text-4xl">🎬 Το βίντεο του παιχνιδιού</div>
            <p className="mt-2 max-w-xl text-sm text-white/70 sm:text-base">Δες ολόκληρο το βίντεο στη δική του σελίδα.</p>
          </div>
          <span className="inline-flex h-12 shrink-0 items-center rounded-full bg-[#E8C26B] px-6 font-bold text-black transition-transform group-hover:translate-x-1">Δες το βίντεο →</span>
        </a>
      </div>
    </section>
  );
}

// 13.3.0 · (δεν χρησιμοποιείται πλέον στο Site από την 15.3.0· μένει για συμβατότητα)
export function GameMovieSection() {
  const src = FILM.gameMovieVideo;
  if (VIDEOS_OFF || !src) return null;
  return (
    <section id="tainia" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle center kicker="DEAL OF TEMPATIONS" title="Το βίντεο του παιχνιδιού" />
        <Reveal className="overflow-hidden rounded-[28px] bg-black ring-1 ring-[#E8C26B]/30 shadow-[0_40px_120px_-40px_rgba(232,194,107,0.45)]">
          <video src={`${src}#t=1`} controls playsInline preload="metadata" className="aspect-video w-full bg-black object-contain" />
        </Reveal>
      </div>
    </section>
  );
}

export function TrailerSection({ eventId, title, kicker }) {
  const modeId = SITE_MODE_IDS[eventId];
  const trailer = modeId ? MODE_MEDIA[modeId]?.trailer : '';
  const homeTrailer = !modeId ? (FILM.siteTrailer || PHOTO.siteTrailer) : '';
  const extra = videosFor(modeId || 'site');
  if (VIDEOS_OFF || (!trailer && !homeTrailer && !extra.length)) return null;
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionTitle center kicker={kicker || 'Το τρέιλερ'} title={title || 'Δες πώς είναι'} />
        {(trailer || homeTrailer) && (
          <Reveal className="overflow-hidden rounded-[28px] bg-black ring-1 ring-white/10 shadow-[0_40px_120px_-40px_rgba(232,194,107,0.35)]">
            {trailer
              ? <video src={`${trailer}#t=0.1`} controls playsInline preload="metadata" className="aspect-video w-full bg-black object-contain" />
              : <MediaSpot src={homeTrailer} slot="siteTrailer" controls alt="" className="aspect-video w-full bg-black object-cover" />}
          </Reveal>
        )}
        {extra.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {extra.map((src) => <video key={src} src={`${src}#t=0.1`} controls playsInline preload="metadata" className="aspect-video w-full rounded-[22px] bg-black object-contain ring-1 ring-white/10" />)}
          </div>
        )}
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
  const allPhotos = modeId
    ? (modeGallery(modeId).length ? modeGallery(modeId) : fallback.filter(Boolean))
    : sitePhotoPool().slice(0, 16);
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
        <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
          {photos.map((src, i) => (
            <Reveal key={src + i} delay={(i % 6) * 60} className="mb-3 break-inside-avoid sm:mb-4">
              <button type="button" onClick={() => setOpen(i)} className="block w-full overflow-hidden rounded-[20px] ring-1 ring-white/10" aria-label={`Μεγέθυνση φωτογραφίας ${i + 1}`}>
                <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBroken((b) => [...b, src])} className="block w-full transition-transform duration-700 hover:scale-105" />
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
export function SafetySection() {
  const badges = [
    { icon: '🛑', title: 'ΣΤΟΠ, πάντα', text: 'Μια λέξη ή ένα κουμπί σταματά τα πάντα, αμέσως.' },
    { icon: '🙅', title: 'Άρνηση, πάντα', text: 'Ό,τι δεν θέλεις, το αρνείσαι. Στο παιχνίδι κοστίζει μόνο πόντους — τίποτε άλλο.' },
    { icon: '📵', title: 'Ό,τι γίνεται, μένει εκεί', text: 'Καμία φωτογραφία ή βίντεο χωρίς ρητή συναίνεση.' },
  ];
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle kicker="18+ · Ασφάλεια" title={<>Τολμηρό. <span className="dot-gold-text">Ποτέ πιεστικό.</span></>} text={SAFETY_RULES.adults} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b, i) => (
            <Reveal key={b.title} delay={i * 80} className="rounded-[24px] border border-white/10 bg-white/[0.03] p-6">
              <div className="text-3xl">{b.icon}</div>
              <h3 className="mt-3 text-lg font-bold text-white">{b.title}</h3>
              <p className="mt-1.5 text-sm text-white/60">{b.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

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
        <img src={ART.group || ART.poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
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
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8C26B] font-display text-black">{i + 1}</span>
              <span className="text-lg font-semibold text-white">{h}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FlowSection({ c, eventId }) {
  const guide = MODE_GUIDE[SITE_MODE_IDS[eventId]];
  const steps = (c.program?.length ? c.program : (guide?.phases || []).map((p, i) => ({ roman: String(i + 1), title: p.title, lines: [p.text] })));
  if (!steps.length) return null;
  return (
    <section id="flow" className="py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionTitle kicker={c.programKicker || 'Ροή'} title={c.programTitle || 'Η ροή της βραδιάς'} text={c.programNote} />
        <ol className="relative space-y-4 border-l border-[#E8C26B]/30 pl-6 sm:pl-10">
          {steps.map((step, i) => (
            <Reveal as="li" key={step.title + i} delay={i * 70} className="relative rounded-[22px] border border-white/10 bg-white/[0.04] p-5 sm:p-6">
              <span className="absolute -left-[37px] top-6 flex h-6 w-6 items-center justify-center rounded-full bg-[#E8C26B] text-[11px] font-black text-black sm:-left-[53px]">{i + 1}</span>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-white">{step.title}</h3>
                {step.meta && <span className="text-xs font-semibold text-[#E8C26B]">{step.meta}</span>}
              </div>
              {step.subtitle && <div className="text-sm text-white/55">{step.subtitle}</div>}
              {(step.lines || []).map((line) => <p key={line} className="mt-2 text-white/70">{line}</p>)}
            </Reveal>
          ))}
        </ol>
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
            <div className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#E8C26B]">{item.title}</div>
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
      <button type="button" onClick={onClick} className="h-14 w-full rounded-full bg-[#E8C26B] text-base font-bold text-black shadow-[0_10px_40px_-6px_rgba(232,194,107,0.6)]">{label}</button>
    </div>
  );
}

export function SiteFooter({ onHome }) {
  return (
    <footer className="border-t border-white/10 px-4 pb-28 pt-12 text-center md:pb-12">
      <a href="/site" onClick={(e) => { e.preventDefault(); onHome(); }} className="font-display text-sm tracking-[0.3em] text-[#F7E3A8]">DEAL OF TEMPATIONS</a>
      <div className="mt-2 text-xs tracking-[0.2em] text-white/40">Η ΙΔΙΩΤΙΚΗ ΒΡΑΔΙΑ-ΠΑΙΧΝΙΔΙ · 18+</div>
      <div className="mt-5 flex justify-center gap-5 text-sm text-white/55">
        <a href="/forms" className="hover:text-white">Φόρμα συμμετοχής</a>
        <a href="/deal" className="hover:text-white">Δήλωση ενδιαφέροντος</a>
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
                  <div className="text-xs font-semibold uppercase tracking-[0.15em] text-[#E8C26B]">{d.toLocaleDateString('el-GR', { month: 'short' })}</div>
                  <div className="font-display text-3xl leading-none text-white">{d.getDate()}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white">{c.tab || (c.titleLines || []).join(' ')}</div>
                  <div className="text-sm text-white/60">{d.toLocaleDateString('el-GR', { weekday: 'long' })} · {d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                <div className={`rounded-full px-3 py-1 text-sm font-semibold ${soldOut ? 'bg-white/10 text-white/50' : left > 0 && left <= 3 ? 'bg-[#FF453A]/15 text-[#FF8A80]' : 'bg-[#30D158]/15 text-[#7BE495]'}`}>
                  {soldOut ? 'Εξαντλήθηκε' : Number(item.seats || 0) > 0 ? `${left} ${left === 1 ? 'θέση' : 'θέσεις'}` : 'Διαθέσιμο'}
                </div>
                <button type="button" disabled={soldOut} onClick={() => onBook(item.event)} className="h-11 rounded-full bg-[#E8C26B] px-5 text-sm font-bold text-black disabled:opacity-30">Κλείσε θέση</button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
