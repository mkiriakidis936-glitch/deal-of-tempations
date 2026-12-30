import React, { useEffect } from 'react';
import { pingScreen } from '@/lib/screens';
import ScreenWallpaper from '@/components/shared/ScreenWallpaper'; // 26.1.0
import { ART } from '@/data/brandArt';
import { seasonNow } from '@/lib/season'; // 26.1.1 · ☀️ φωτεινό θέμα Tablet & TV
// Πλαίσιο κάθε οθόνης του παιχνιδιού: σήμα «είμαι ανοιχτή» (Συσκευές & QR), ☀️ θέμα και ταπετσαρία.
// 28.0.0 · Οι ρυθμίσεις «Οθόνες» (ζουμ, περιστροφή, περιθώριο, δοκιμαστική εικόνα) αφαιρέθηκαν.
const INNER = (() => { try { return typeof window !== 'undefined' && window.self !== window.top; } catch { return true; } })();

export default function ScreenFrame({ screen, children }) {
  useEffect(() => {
    if (INNER) return undefined;
    pingScreen(screen);
    const t = setInterval(() => pingScreen(screen), 15000);
    const onFull = () => pingScreen(screen);
    document.addEventListener('fullscreenchange', onFull);
    return () => { clearInterval(t); document.removeEventListener('fullscreenchange', onFull); };
  }, [screen]);
  useEffect(() => {
    if (!(screen === 'tablet' || /^tv\d?$/.test(screen))) return undefined;
    const set = (v) => document.body.classList.toggle('is-summer', v === 'summer');
    set(seasonNow());
    const f = (e) => set(e.detail);
    window.addEventListener('dot:season', f);
    return () => { window.removeEventListener('dot:season', f); document.body.classList.remove('is-summer'); };
  }, [screen]);
  const wall = screen === 'tablet' ? ART.wallpaperTablet : /^tv\d?$/.test(screen) ? ART.wallpaperTv : '';
  return wall ? <><ScreenWallpaper src={wall} />{children}</> : children;
}
