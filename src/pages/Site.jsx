import {Ballot} from '@/experience365/Live';
import '@/tower/tower.css';
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { appApi } from '@/api/apiClient';
import {
  SiteTopBar, SiteHeroV2, MysterySection, HowItWorks,
  GallerySection, FaqSection, FinalCta, StorySection, InfoSection,
  MobileBookBar, SiteFooter, SITE_MODE_IDS, CalendarSection,
} from '@/components/site/SiteV2';
import { getSiteContent, SITE_EVENTS, SITE_HOME_ID } from '@/data/siteContent';
import { PHOTO, MODE_MEDIA } from '@/data/brandArt';
import { isVideoUrl } from '@/lib/mediaKind';
import '@/design/site26.css';
import './site163.css'; // 26.0.0 · υπερσύγχρονο Site
import BachSiteCard from '@/components/bachelorette/BachSiteCard'; // 24.0.0 · Bachelorette Edition
import Site23 from '@/site23/Site23'; // 23.0.0 · The Experience Website
import { loadLive, loadDraft } from '@/site23/store';

const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (document.querySelector('.s26-top')?.getBoundingClientRect().height || 72) - 10, behavior: 'smooth' });
};

// 26.0.0 · φως που ακολουθεί τον δείκτη πάνω στις κάρτες (μόνο ποντίκι, όχι αφή)
const spotlight = (e) => {
  if (e.pointerType !== 'mouse') return;
  const card = e.target.closest?.('.s26-spot');
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${e.clientX - r.left}px`);
  card.style.setProperty('--my', `${e.clientY - r.top}px`);
};

export default function Site() {
  // 23.0.0 · Το νέο Experience Website εμφανίζεται όταν δημοσιευτεί ενεργό από το Admin (ή ως προεπισκόπηση πρόχειρου).
  const [params23] = useSearchParams();
  const [v23, setV23] = useState(undefined);
  useEffect(() => { const draft = params23.get('draft') === '1'; (draft ? loadDraft() : loadLive()).then((c) => setV23(c)).catch(() => setV23(null)); /* 25.0.0 · ένα μόνο site: πάντα το Experience Website */ }, [params23.get('draft')]); // eslint-disable-line react-hooks/exhaustive-deps
  if(params23.get('summer365'))return <Ballot token={params23.get('summer365')}/>;
  if (v23 === undefined) return <div className="dot-site s26 min-h-screen" />;
  if (v23) return <Site23 content={v23} />;
  return <SiteClassic />;
}

function SiteClassic() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const evParam = params.get('event');
  const isHome = !SITE_EVENTS.some((event) => event.id === evParam);
  const ev = isHome ? 'movie' : evParam;
  const c = getSiteContent(ev);
  const [globalDate, setGlobalDate] = useState('');
  const eventDate = c.date || globalDate;
  const modeId = SITE_MODE_IDS[ev];
  // 15.3.0 · Site = ελαφριά βιτρίνα (PDF Version 15): μόνο στατική εικόνα στο hero — ποτέ αυτόματο βίντεο.
  const stillOnly = (src) => (src && !isVideoUrl(src) ? src : '');
  // 32.9.5 · 2 κεντρικά φόντα: εναλλάσσονται κάθε 8″ (μόνο όταν υπάρχουν και τα δύο)
  const [heroTick, setHeroTick] = useState(0);
  useEffect(() => { if (!PHOTO.siteHero2) return undefined; const t = setInterval(() => setHeroTick((n) => n + 1), 8000); return () => clearInterval(t); }, []);
  const heroSrcRaw = isHome
    ? (heroTick % 2 && stillOnly(PHOTO.siteHero2) && stillOnly(PHOTO.siteHero) ? stillOnly(PHOTO.siteHero2) : stillOnly(PHOTO.siteHero) || stillOnly(PHOTO.siteHero2)) || MODE_MEDIA.deal_movie?.hero || ''
    : (MODE_MEDIA[modeId]?.hero || MODE_MEDIA[modeId]?.cover || stillOnly(PHOTO.siteHero) || '');

  const heroSrc = stillOnly(heroSrcRaw) || ''; // 5.0 · χωρίς παλιές φωτογραφίες

  useEffect(() => {
    appApi.entities.AppSetting.filter({ key: 'event_date' }, { limit: 1 })
      .then(({ items }) => { if (items?.[0]?.value) setGlobalDate(items[0].value); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const title = isHome ? 'DEAL OF TEMPATIONS — Η ιδιωτική βραδιά-παιχνίδι' : `${(c.titleLines || []).join(' ')} — DEAL OF TEMPATIONS`;
    document.title = title;
  }, [isHome, c.titleLines]);

  const openEvent = (id) => {
    setParams(id === 'home' ? {} : { event: id });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  // Κράτηση: πάντα στη σωστή φόρμα του mode (ποτέ σε σελίδα που ζητά σύνδεση).
  const book = (id = ev) => navigate(getSiteContent(id).cta?.path || '/forms');
  const bookFromHome = () => book('movie'); // 5.0 · κατευθείαν στην αίτηση

  if (isHome) {
    // Η Αρχική επεξεργάζεται από το Admin → Ιστοσελίδα → Αρχική.
    const h = getSiteContent(SITE_HOME_ID);
    const homeCta = h.cta?.label || 'Κλείσε θέση';
    return (
      <div className="dot-site s26 min-h-screen overflow-x-clip text-white" onPointerMove={spotlight}>
        <SiteTopBar isHome onHome={() => openEvent('home')} onBook={bookFromHome} />
        <SiteHeroV2
          overline={h.overline}
          titleLines={h.titleLines}
          tagline={h.tagline}
          image={heroSrc}
          slot="siteHero"
          primary={homeCta}
          onPrimary={bookFromHome}
          secondary="Η εμπειρία"
          secondaryHref="#mystery"
          onSecondary={(e) => { e.preventDefault(); scrollToId('mystery'); }}
          facts={[{ value: '18+', label: 'μόνο ενήλικες' }, { value: '100%', label: 'ιδιωτικό' }, ...(h.price ? [{ value: h.price, label: h.priceNote || 'ανά άτομο' }] : [])]}
        />
        {/* 32.9.0 · τίποτα από το παιχνίδι (ήπειροι, οθόνες, δοκιμασίες) δεν φαίνεται στο Site.
            Premium: 6 ενότητες — Κεντρική · Η εμπειρία · Πώς λειτουργεί · Ασφάλεια · Απορίες · Κράτηση.
            (Κυλιόμενες λέξεις, Πώς παίζεται, 3 οθόνες, σύνδεσμος ταινίας και γκαλερί βγήκαν· ο κώδικάς τους μένει στο SiteV2.)
            Το ημερολόγιο φαίνεται μόνο όταν έχει ημερομηνίες. */}
        <MysterySection onBook={book} />
        <GallerySection eventId="movie" />
        <BachSiteCard />
        <button type="button" className="bt-choice" style={{width:'min(94%,900px)',margin:'32px auto'}} onClick={()=>navigate('/forms?mode=deal_movie&experience=tower')}><small>−1　　 0　　 1　　 R</small><strong>THE BLACK TOWER</strong><span>Τέσσερις όροφοι. Μία τελική στάση.　 Κράτηση →</span></button>
        <CalendarSection items={[...(h.calendar||[])]} onBook={book} />
        <HowItWorks />
        <FaqSection items={h.faq} />
        <FinalCta title={h.finalTitle} text={h.finalText} label={h.finalLabel || 'Διάλεξε εμπειρία'} onClick={bookFromHome} />
        <SiteFooter onHome={() => openEvent('home')} />
        <MobileBookBar label={homeCta} onClick={bookFromHome} />
      </div>
    );
  }

  // Τα κεφαλαία ελληνικά δεν έχουν τόνους: το προεπιλεγμένο «ΚΛΕΙΣΕ ΘΕΣΗ» γράφεται σωστά «Κλείσε θέση».
  const ctaLabel = !c.cta?.label || c.cta.label === 'ΚΛΕΙΣΕ ΘΕΣΗ' ? 'Κλείσε θέση' : c.cta.label;
  return (
    <div key={ev} className="dot-site s26 min-h-screen overflow-x-clip text-white" onPointerMove={spotlight}>
      <SiteTopBar onHome={() => openEvent('home')} onBook={() => book()} />
      <SiteHeroV2
        overline={c.overline}
        titleLines={c.titleLines}
        tagline={c.tagline}
        image={heroSrc}
        primary={ctaLabel}
        onPrimary={() => book()}
        secondary="Το παιχνίδι"
        secondaryHref="#story"
        onSecondary={(e) => { e.preventDefault(); scrollToId('story'); }}
        eventDate={eventDate}
      />
      {/* 5.0 · ίδια σειρά με την αρχική: μυστήριο με φωτογραφίες → γκαλερί → το παιχνίδι → πρακτικά → Bachelorette → απορίες */}
      <MysterySection onBook={() => book()} />
      <GallerySection eventId={ev} />
      <StorySection c={c} />
      <InfoSection c={c} eventDate={eventDate} />
      {ev === 'movie' && <BachSiteCard />}
      <FaqSection items={c.faq} />
      <FinalCta title={<>Έτοιμη για το <span className="dot-gold-text">{(c.titleLines || []).join(' ')}</span>;</>} text={c.participation} label={ctaLabel} onClick={() => book()} />
      <SiteFooter onHome={() => openEvent('home')} />
      <MobileBookBar label={ctaLabel} onClick={() => book()} />
    </div>
  );
}
