import { vgSfx } from '@/lib/modeKit';
// 29.4.0 · Ομάδα Α — «Εφαρμογή, όχι σελίδα» για TV, Tablet και κινητό.
//  · πλήρης οθόνη στο πρώτο άγγιγμα (χωρίς μπάρες του browser· στο iPhone: «Προσθήκη στην οθόνη Αφετηρίας» → manifest fullscreen)
//  · σταθερή οθόνη: η σελίδα δεν κυλάει / δεν «αναπηδά», χωρίς τράβηγμα για ανανέωση
//  · χωρίς ζουμ (pinch / διπλό πάτημα) και χωρίς επιλογή κειμένου
//  · προσανατολισμός: TV & Tablet οριζόντια, κινητό κάθετο (όπου το επιτρέπει ο browser)
import { useEffect } from 'react';

const VIEWPORT_GAME = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
const ORIENT = { tv: 'landscape', tablet: 'landscape', phone: 'portrait' };

export const gameClass = (kind) => ['dot-game', `dot-game--${kind}`];

export function enterFullscreen(kind) {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
        try { window.screen?.orientation?.lock?.(ORIENT[kind] || 'any').catch(() => {}); } catch { /* χωρίς κλείδωμα */ }
      }).catch(() => {});
    } else if (el.webkitRequestFullscreen && !document.webkitFullscreenElement) {
      el.webkitRequestFullscreen();
    }
  } catch { /* ο browser δεν το επιτρέπει */ }
}

export function useGameScreen(kind = 'phone', { enabled = true } = {}) {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return undefined;
    const html = document.documentElement;
    const cls = gameClass(kind);
    html.classList.add(...cls);
    const meta = document.querySelector('meta[name="viewport"]');
    const prevViewport = meta?.getAttribute('content');
    if (meta) meta.setAttribute('content', VIEWPORT_GAME);
    // 8.0.1 · ΔΕΝ ανοίγει πια μόνη της σε πλήρη οθόνη με το πρώτο άγγιγμα. Πλήρης οθόνη μόνο αν το θέλεις:
    // Admin → Οθόνες & Φώτα → Οθόνες → «πλήρης οθόνη με άγγιγμα» για τη συγκεκριμένη οθόνη (ή το κουμπί της TV).
    const onFirst = () => {};
    // Χωρίς ζουμ με δύο δάχτυλα (iOS Safari αγνοεί το user-scalable)
    const noGesture = (e) => e.preventDefault();
    document.addEventListener('gesturestart', noGesture, { passive: false });
    // Χωρίς ζουμ με διπλό πάτημα
    let lastTouch = 0;
    const noDoubleTap = (e) => {
      const now = Date.now();
      if (now - lastTouch < 320 && !e.target.closest?.('input, textarea, select')) e.preventDefault();
      lastTouch = now;
    };
    document.addEventListener('touchend', noDoubleTap, { passive: false });
    // 31.0.0 · μπλιπ video game σε κάθε κουμπί (κινητό & Tablet)
    const onBtn = (e) => { if (kind !== 'tv' && e.target.closest?.('button:not(:disabled), .ui-btn, .bach-btn')) { try { vgSfx.blip(); } catch { /* */ } } };
    document.addEventListener('pointerdown', onBtn, true);
    return () => {
      html.classList.remove(...cls);
      if (meta && prevViewport) meta.setAttribute('content', prevViewport);
      window.removeEventListener('pointerdown', onFirst, { capture: true });
      document.removeEventListener('gesturestart', noGesture);
      document.removeEventListener('touchend', noDoubleTap);
      document.removeEventListener('pointerdown', onBtn, true);
    };
  }, [kind, enabled]);
}
