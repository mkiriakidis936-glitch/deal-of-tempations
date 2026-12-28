// 26.1.1 · Η ταπετσαρία που ΑΝΕΒΑΣΕΣ (όχι η παλιά ενσωματωμένη) για TV / Tablet — όπως το φόντο του Admin,
// φαίνεται πίσω από όλα: σελίδες, σκηνές του στούντιο, εισαγωγή, κονσόλα. Στο ☀️ η καλοκαιρινή της.
import { ART, DEFAULTS } from '@/data/brandArt';
export const ownWall = (kind) => {
  const k = kind === 'tablet' ? 'wallpaperTablet' : 'wallpaperTv';
  const v = ART[k];
  return v && v !== DEFAULTS[k] ? v : '';
};
