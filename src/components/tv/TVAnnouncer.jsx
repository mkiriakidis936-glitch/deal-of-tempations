import { useEffect, useRef, useState } from 'react';
import { announceKey, announcerLine, leadLine } from '@/lib/announcer';
import { ranking } from '@/lib/campaignEngine';
import { spokenName } from '@/lib/pronounce'; // 25.1.0
import { fixText } from '@/lib/textFixes'; // 25.1.0

// 12.0.0 · Φωνή εκφωνητή στην TV (ελληνική φωνή της συσκευής). Κλειστή από προεπιλογή.
// 28.0.0 · Φωνή παρουσιαστή: λέει και κάρτες, δοκιμασίες, ανατροπές, Μάχη, Εχθρό, στέψη και ό,τι γράψεις στο Tablet («Πες στην TV»).
export function greekVoice() {
  try {
    const voices = window.speechSynthesis?.getVoices?.() || [];
    return voices.find((v) => /^el(-|_|$)/i.test(v.lang)) || null;
  } catch { return null; }
}
// Αν η συσκευή δεν δίνει λίστα φωνών (π.χ. Android TV), δοκιμάζει με γλώσσα el-GR· αν δίνει λίστα χωρίς ελληνική, σιωπά.
export function speakGreek(text, { rate = 1.02, pitch = 0.9, volume=1 } = {}) {
  try {
    const synth = window.speechSynthesis;
    if (!synth || !text) return 'none';
    const voices = synth.getVoices?.() || [];
    const voice = greekVoice();
    if (!voice && voices.length) return 'no-greek';
    const u = new SpeechSynthesisUtterance(fixText(text)); // 25.1.0 · και η φωνή με τις διορθώσεις
    if (voice) u.voice = voice;
    u.lang = voice?.lang || 'el-GR'; u.rate = rate; u.pitch = pitch; u.volume = Math.min(1,Math.max(0,volume));
    synth.cancel(); synth.speak(u);
    return 'ok';
  } catch { return 'none'; }
}

export default function TVAnnouncer({ cg, players = [], enabled, muted, volume=1, say = null }) {
  const prev = useRef(null);
  const prevLead = useRef(null);
  const saidAt = useRef(say?.at || 0);
  const [noVoice, setNoVoice] = useState(0);
  const speak = (line) => { if (volume>0 && speakGreek(line,{volume}) === 'no-greek') setNoVoice(Date.now()); };
  useEffect(() => { // φωνές που φορτώνουν αργότερα (Chrome)
    try { window.speechSynthesis?.getVoices?.(); window.speechSynthesis?.addEventListener?.('voiceschanged', () => {}); } catch { /* */ }
  }, []);
  useEffect(() => {
    if (!cg) return;
    const before = prev.current;
    prev.current = announceKey(cg);
    const nameOf = (id) => spokenName(players.find((p) => p.id === id)?.name || ''); // 25.1.0 · προφορά από το Admin
    let rank = [];
    try { rank = ranking(cg, players, { final: cg.status === 'finale' }); } catch { /* */ }
    const leader = rank[0]?.id || null;
    const lastLead = prevLead.current;
    prevLead.current = leader;
    if (!enabled || muted || !before) return;
    const line = announcerLine(before, cg, nameOf, leader ? nameOf(leader) : null)
      || (cg.status === 'active' ? leadLine(lastLead, leader, nameOf) : null);
    if (line) speak(line);
  });
  // «Πες στην TV»: ό,τι γράφει η διοργανώτρια στο Tablet (και η δοκιμή φωνής).
  useEffect(() => {
    if (!say?.at || say.at === saidAt.current) return;
    saidAt.current = say.at;
    if (muted || Date.now() - say.at > 15000) return;
    speak(say.text);
  }, [say?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (muted) { try { window.speechSynthesis?.cancel(); } catch { /* */ } } }, [muted]);
  useEffect(() => { if (!noVoice) return undefined; const t = setTimeout(() => setNoVoice(0), 8000); return () => clearTimeout(t); }, [noVoice]);
  if (!noVoice) return null;
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-black/80 px-5 py-2 text-sm text-white/85">
      🎙️ Αυτή η TV δεν έχει ελληνική φωνή — η φωνή παρουσιαστή δεν ακούγεται.
    </div>
  );
}
