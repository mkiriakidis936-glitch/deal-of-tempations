import React, { lazy, Suspense, useEffect, useState } from 'react';
import { loadScreenSettings, subscribeScreenSettings, settingsFor, testActive, pingScreen, DEFAULT_SCREEN, TEST_SECS } from '@/lib/screens';
import ScreenWallpaper from '@/components/shared/ScreenWallpaper'; // 26.1.0
import { ART } from '@/data/brandArt';
import { seasonNow } from '@/lib/season'; // 26.1.1 · ☀️ φωτεινό θέμα Tablet & TV
const ScreenTestPattern = lazy(() => import('@/components/shared/ScreenTestPattern')); // μόνο όταν ζητηθεί δοκιμή

// 32.9.0 · Release 3.0 RC · 🖥️ Πλαίσιο κάθε οθόνης του παιχνιδιού (TV, TV 2, Control, Tablet, Κονσόλα, κινητά).
// • Ζουμ / περιστροφή / περιθώριο (Admin → Οθόνες): η σελίδα ανοίγει μέσα σε πλαίσιο (iframe) με δικό του μέγεθος,
//   άρα όλα τα μεγέθη της (vw/vh) μένουν σωστά — σαν η οθόνη να είχε αυτή την ανάλυση.
// • Πλήρης οθόνη με το πρώτο άγγιγμα · κρυφός δείκτης ποντικιού · δοκιμαστική εικόνα από μακριά · σήμα «είμαι ανοιχτή».
// Μέσα σε άλλη σελίδα (πλαίσιο ζουμ/περιστροφής, προεπισκόπηση Control Panel, πρόβα, TV 2): καμία ρύθμιση, κανένα σήμα.
const EMBED = (() => { try { return typeof window !== 'undefined' && window.self !== window.top; } catch { return true; } })();
const INNER = EMBED;
const OWN_FRAME = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('scrframe') === '1';
const isDefault = (s) => s.zoom === DEFAULT_SCREEN.zoom && s.rotate === 0 && s.margin === 0;

function useViewport() {
  const [vp, setVp] = useState(() => (typeof window === 'undefined' ? { w: 0, h: 0 } : { w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); };
  }, []);
  return vp;
}

// Πού και πόσο μεγάλο μπαίνει το πλαίσιο ώστε, αφού περιστραφεί και μεγεθυνθεί, να γεμίζει σωστά την οθόνη.
export function frameBox(s, vw, vh) {
  const m = Math.round((Math.min(vw, vh) * s.margin) / 100);
  const aw = Math.max(1, vw - 2 * m);
  const ah = Math.max(1, vh - 2 * m);
  const side = s.rotate === 90 || s.rotate === 270;
  const z = s.zoom / 100;
  const w = Math.round((side ? ah : aw) / z);
  const h = Math.round((side ? aw : ah) / z);
  return { w, h, z, left: Math.round((vw - w) / 2), top: Math.round((vh - h) / 2) };
}

export default function ScreenFrame({ screen, children }) {
  const [all, setAll] = useState(null); // null = φορτώνει
  const [now, setNow] = useState(Date.now());
  const vp = useViewport();

  useEffect(() => {
    if (INNER) return undefined;
    let alive = true;
    const done = setTimeout(() => alive && setAll((a) => a || {}), 2500); // χωρίς απάντηση → κανονική σελίδα
    loadScreenSettings().then((rec) => alive && setAll(rec?.value || {})).catch(() => alive && setAll({}));
    const off = subscribeScreenSettings((v) => alive && setAll(v || {}));
    return () => { alive = false; clearTimeout(done); off?.(); };
  }, []);

  // Σήμα «η οθόνη είναι ανοιχτή» κάθε 15″ (μόνο το εξωτερικό παράθυρο).
  useEffect(() => {
    if (INNER) return undefined;
    pingScreen(screen);
    const t = setInterval(() => pingScreen(screen), 15000);
    const onFull = () => pingScreen(screen);
    document.addEventListener('fullscreenchange', onFull);
    return () => { clearInterval(t); document.removeEventListener('fullscreenchange', onFull); };
  }, [screen]);

  // 26.1.1 · ☀️ Summer: φωτεινό θέμα σε Tablet & TV (όπως στο Admin)
  useEffect(() => {
    if (!(screen === 'tablet' || /^tv\d?$/.test(screen))) return undefined;
    const set = (v) => document.body.classList.toggle('is-summer', v === 'summer');
    set(seasonNow());
    const f = (e) => set(e.detail);
    window.addEventListener('dot:season', f);
    return () => { window.removeEventListener('dot:season', f); document.body.classList.remove('is-summer'); };
  }, [screen]);
  const s = settingsFor(all, screen);
  const testing = testActive(all, screen, now);
  useEffect(() => {
    if (!all?.test) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [all?.test]);

  // Πλήρης οθόνη με το πρώτο άγγιγμα/κλικ.
  useEffect(() => {
    if (INNER || !s.tapFull) return undefined;
    const go = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); };
    window.addEventListener('pointerdown', go);
    return () => window.removeEventListener('pointerdown', go);
  }, [s.tapFull]);
  // Μέσα στο πλαίσιο: το άγγιγμα ζητά πλήρη οθόνη από το εξωτερικό παράθυρο.
  useEffect(() => {
    if (!OWN_FRAME) return undefined;
    const go = () => { try { const d = window.parent.document; if (!d.fullscreenElement && d.documentElement.dataset.tapfull === '1') d.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* άλλο origin */ } };
    window.addEventListener('pointerdown', go);
    return () => window.removeEventListener('pointerdown', go);
  }, []);
  useEffect(() => {
    if (INNER) return undefined;
    const el = document.documentElement;
    el.dataset.tapfull = s.tapFull ? '1' : '0';
    el.classList.toggle('scr-nocursor', s.hideCursor);
    return () => el.classList.remove('scr-nocursor');
  }, [s.tapFull, s.hideCursor]);

  // 26.1.0 · ταπετσαρία πίσω από ΟΛΕΣ τις σελίδες του Tablet και της TV (όπως στο κινητό)· ☀️ = η καλοκαιρινή της
  const wall = screen === 'tablet' ? ART.wallpaperTablet : /^tv\d?$/.test(screen) ? ART.wallpaperTv : '';
  const withWall = (c) => (wall ? <><ScreenWallpaper src={wall} />{c}</> : c);
  if (INNER) return withWall(children);
  if (all === null) return <div style={{ position: 'fixed', inset: 0, background: '#000' }} />;
  const overlay = testing ? <Suspense fallback={null}><ScreenTestPattern screen={screen} settings={s} secsLeft={Math.max(0, Math.ceil((Number(all.test.until) - now) / 1000))} total={TEST_SECS} /></Suspense> : null;
  if (isDefault(s)) return withWall(<>{children}{overlay}</>);

  const b = frameBox(s, vp.w, vp.h);
  const url = new URL(window.location.href);
  url.searchParams.set('scrframe', '1');
  if (s.hideCursor) url.searchParams.set('scrcur', '0');
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden' }}>
      <iframe
        title="screen"
        src={`${url.pathname}${url.search}${url.hash}`}
        allow="autoplay; fullscreen; camera; microphone; clipboard-write; screen-wake-lock"
        style={{ position: 'absolute', left: b.left, top: b.top, width: b.w, height: b.h, border: 0, background: '#000', transform: `rotate(${s.rotate}deg) scale(${b.z})`, transformOrigin: '50% 50%' }}
      />
      {overlay}
    </div>
  );
}

// Κρυφός δείκτης ποντικιού και μέσα στο πλαίσιο.
if (OWN_FRAME && typeof document !== 'undefined' && new URLSearchParams(window.location.search).get('scrcur') === '0') document.documentElement.classList.add('scr-nocursor');
