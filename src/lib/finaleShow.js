// 34.6.0 · Grand Finale Show: ό,τι βλέπει η TV σε κάθε βήμα.
import { ranking, finalWinner } from './campaignEngine.js';
import { missionText, missionProgress } from './partyExtras.js';

export const STEPS = [['count', '⏱ Αντίστροφη'], ['finalists', '🌟 Φιναλίστ'], ['recap', '🎞 Αναδρομή'], ['secrets', '🕵️ Αποστολές'], ['trophy', '🏆 Τρόπαιο']];
export const setShow = (cg, step, now = Date.now()) => ({ ...cg, show: step ? { step, at: now } : null });

export function showData(cg, players = []) {
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const step = cg.show?.step;
  if (step === 'finalists') {
    // Αλφαβητικά, ώστε να μη φαίνεται η σειρά πριν τη στέψη.
    return { title: 'Οι φιναλίστ', lines: ranking(cg, players).slice(0, 3).map((p) => nameOf(p.id)).sort((a, b) => a.localeCompare(b, 'el')) };
  }
  if (step === 'recap') {
    const scenes = (cg.story?.history || []).slice(-6).map((h) => h.title);
    const log = (cg.log || []).filter((l) => /^(🎬|📦|👑|🏆|✅)/u.test(l.text)).slice(0, 6).map((l) => l.text).reverse();
    return { title: 'Οι στιγμές της βραδιάς', lines: scenes.length ? scenes : log };
  }
  if (step === 'secrets') {
    return { title: 'Τι έκρυβαν', lines: players.filter((p) => cg.missions?.[p.id]).map((p) =>
      `${p.name}: ${missionText(cg.missions[p.id], nameOf)} — ${missionProgress(cg, p.id, players).label}`) };
  }
  if (step === 'trophy') {
    if (cg.status !== 'finale') return { title: 'Το τρόπαιο περιμένει', lines: ['Πρώτα η τελική ψηφοφορία.'] };
    const w = finalWinner(cg, players);
    const id = typeof w === 'string' ? w : w?.id || w?.pid;
    return { title: id ? nameOf(id) : 'Ισοπαλία: ακόμα κρίνεται', lines: [], trophy: !!id };
  }
  return { title: '', lines: [] };
}
