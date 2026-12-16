// 5.0 · 🔇 MUTE ALL από το Tablet: σιωπή σε ΟΛΕΣ τις οθόνες (TV, TV 2, Tablet, Control, κινητά).
// Το state.muteAll διαβάζεται από το useGameSession σε κάθε οθόνη· εδώ κόβονται ήχοι, φωνή και κάθε <audio>/<video>.
let observer = null;
export const isMutedAll = () => typeof window !== 'undefined' && !!window.__dotMuteAll;
const muteMedia = (on) => {
  try {
    document.querySelectorAll('audio,video').forEach((m) => {
      if (on && !m.muted) { m.muted = true; m.dataset.dotMuted = '1'; }
      if (!on && m.dataset.dotMuted === '1') { m.muted = false; delete m.dataset.dotMuted; }
    });
  } catch { /* */ }
};
export function applyMuteAll(on) {
  if (typeof window === 'undefined') return;
  const was = !!window.__dotMuteAll;
  window.__dotMuteAll = !!on;
  if (on) {
    muteMedia(true);
    try { window.speechSynthesis?.cancel(); } catch { /* */ }
    if (!observer && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => muteMedia(true));
      observer.observe(document.body, { childList: true, subtree: true });
    }
  } else {
    observer?.disconnect(); observer = null;
    if (was) muteMedia(false);
  }
}
