// 34.4.0 · Έλεγχος πριν την έναρξη: τίποτα δεν γράφεται στη βάση.
import { useEffect, useRef, useState } from 'react';
import { WHEELS } from '@/data/modes/movieGames';

const MANUAL = ['Η TV ανοίγει στο /tv και φαίνεται ολόκληρη', 'Ένα κινητό μπήκε στο /play με τον κωδικό', 'Το κουμπί 🙈 έκρυψε όλες τις οθόνες', 'Όλες ξέρουν τη λέξη ασφαλείας και το ΣΤΟΠ', 'Υπάρχει ψαλίδι ασφαλείας εύκαιρο για τα δεσίματα'];
const ping = async (url) => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); };

export default function AdminDeviceCheck() {
  const [result, setResult] = useState({});
  const [ticks, setTicks] = useState({});
  const video = useRef(null);
  const stream = useRef(null);
  const stopCamera = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => stopCamera, []);
  const set = (id, ok, note) => setResult((r) => ({ ...r, [id]: { ok, note } }));
  const run = async (id, fn) => { try { set(id, true, await fn()); } catch (e) { set(id, false, e.message || 'Απέτυχε'); } };

  const checks = [
    ['server', 'Server & βάση', async () => { await ping('/api/privacy'); return 'Απαντά'; }],
    ['sound', 'Ήχος', async () => {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      const o = ctx.createOscillator(); o.frequency.value = 440; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.6);
      return 'Ακούστηκε ήχος; Αν όχι, δες την ένταση.';
    }],
    ['voice', 'Ελληνική φωνή', async () => {
      const synth = window.speechSynthesis;
      if (!synth) throw new Error('Δεν υποστηρίζεται.');
      const u = new SpeechSynthesisUtterance('Η βραδιά ξεκινά.'); u.lang = 'el-GR'; synth.speak(u);
      return synth.getVoices().some((v) => v.lang.startsWith('el')) ? 'Υπάρχει ελληνική φωνή' : 'Δεν βρέθηκε σίγουρα ελληνική φωνή';
    }],
    ['camera', 'Κάμερα & μικρόφωνο', async () => {
      stopCamera();
      stream.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      video.current.srcObject = stream.current;
      return 'Δουλεύουν';
    }],
    ['wheels', 'Τροχοί', async () => {
      const bad = WHEELS.filter((w) => !w.items?.length || w.items.some((i) => !i.id || !i.title));
      if (bad.length) throw new Error(`Κενά: ${bad.map((w) => w.title).join(', ')}`);
      return `${WHEELS.length} Τροχοί πλήρεις`;
    }],
  ];
  const done = checks.filter(([id]) => result[id]?.ok).length + MANUAL.filter((m) => ticks[m]).length;

  return (
    <details className="mb-4 rounded-2xl border border-white/10 p-4">
      <summary className="cursor-pointer font-bold">✅ Λίστα πριν την έναρξη · {done}/{checks.length + MANUAL.length}</summary>
      <p className="mt-2 text-sm text-white/60">Ελέγχει τη συσκευή που κρατάς τώρα. Τρέξε τον και στην TV.</p>
      {checks.map(([id, label, fn]) => (
        <div key={id} className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="ui-btn" onClick={() => run(id, fn)}>{result[id] ? (result[id].ok ? '✓' : '✗') : '▶'} {label}</button>
          <span className="text-sm">{result[id]?.note}</span>
        </div>
      ))}
      <video ref={video} autoPlay muted playsInline className="mt-2 w-48 rounded-xl" />
      <button type="button" className="ui-btn" onClick={() => { stopCamera(); if (video.current) video.current.srcObject = null; }}>Κλείσε την κάμερα</button>
      {MANUAL.map((m) => (
        <label key={m} className="mt-2 flex items-center gap-2"><input type="checkbox" checked={!!ticks[m]} onChange={(e) => setTicks((t) => ({ ...t, [m]: e.target.checked }))} /> {m}</label>
      ))}
    </details>
  );
}
