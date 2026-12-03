import { useEffect } from 'react';
import { movieArt } from '@/lib/movieArt';

// 20.0.4 · ΣΟΥΙΤΑ σε ΟΛΗ την εφαρμογή: πίσω από κάθε σελίδα (Admin, Tablet, κινητά, site, φόρμες) φαίνεται
// η σουίτα των φωτογραφιών (σκοτεινή, θολή, πίσω από βελούδο) — όχι μόνο στην TV.
const CANDIDATES = ['bg_tv_standby', 'bg_phone_waiting', 'site_hero', 'tv_waiting', 'bg_tablet_console'];
export default function SuiteBackdrop() {
  useEffect(() => {
    let tries = 0;
    const set = () => {
      const url = CANDIDATES.map((id) => movieArt(id)).find(Boolean);
      if (url) { document.documentElement.style.setProperty('--suite-photo', `url("${url}")`); return true; }
      return false;
    };
    if (set()) return undefined;
    const t = setInterval(() => { tries += 1; if (set() || tries > 30) clearInterval(t); }, 2000);
    return () => clearInterval(t);
  }, []);
  return null;
}
