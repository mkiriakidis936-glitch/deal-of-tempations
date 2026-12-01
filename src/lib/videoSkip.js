// 13.4.0 · «⏭ Παράλειψη» στο Tablet: κρατά την ώρα της παράλειψης (state.skipVideoAt).
// Ό,τι βίντεο δοκιμασίας/κάρτας ξεκίνησε ΠΡΙΝ από εκείνη την ώρα δεν παίζει άλλο στην TV.
export const VIDEO_TAKE_MS = 15500;

export const isSkipped = (at, skipAt) => !!at && Number(skipAt || 0) >= Number(at);

// Παίζει τώρα βίντεο δοκιμασίας/κάρτας στην TV (ξεκίνησε τα τελευταία 15,5″ και δεν παραλείφθηκε);
export function takeVideoActive(state, { trialVideo = () => '', cardVideo = () => '' } = {}, now = Date.now()) {
  const cg = state?.mg?.cg;
  if (!cg) return false;
  const skipAt = state?.skipVideoAt;
  const live = (x) => !!x?.at && now - x.at >= 0 && now - x.at < VIDEO_TAKE_MS && !isSkipped(x.at, skipAt);
  return (live(cg.trial) && !!trialVideo(cg.trial.id)) || (live(cg.card) && !!cardVideo(cg.card.id));
}
