import { FORMATS } from '../data/modes/campaignContent.js';

// A recovered session may have the campaign format but no top-level duration.
export function webDuration(state, fallback = 0) {
  const saved = Number(state?.gameDurationMinutes);
  if (Number.isFinite(saved) && saved > 0) return saved;
  const format = state?.mg?.cg?.format;
  return (state?.mode === 'deal_movie' && FORMATS[format]?.minutes) || fallback;
}
