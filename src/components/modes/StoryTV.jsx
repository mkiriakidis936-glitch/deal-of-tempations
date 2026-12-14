// 34.0.0 · Η εγκεκριμένη σκηνή στην TV: τίτλος, αφήγηση, φωνή και μουσικό σήμα.
import { useEffect, useState } from 'react';

function sting() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [220, 277, 330, 440].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const t = ctx.currentTime + i * 0.18;
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      o.start(t); o.stop(t + 1.3);
    });
    setTimeout(() => ctx.close(), 2500);
  } catch { /* χωρίς ήχο */ }
}

export default function StoryTV({ scene, muted, stopped }) {
  const [done, setDone] = useState(0);
  const at = scene?.at;
  const show = !!scene && !stopped && done !== at && Date.now() - at < 60000;
  useEffect(() => {
    if (!show) return undefined;
    if (!muted) {
      sting();
      if (window.speechSynthesis) {
        const u = new SpeechSynthesisUtterance(`${scene.title}. ${scene.text}`);
        u.lang = 'el-GR';
        window.speechSynthesis.speak(u);
      }
    }
    const t = setTimeout(() => setDone(at), 25000);
    return () => { clearTimeout(t); window.speechSynthesis?.cancel(); };
  }, [at, show, muted]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  return (
    <div role="status" className="fixed inset-0 z-[300] flex flex-col items-center justify-center gap-6 bg-gradient-to-b from-black via-neutral-950 to-purple-950 p-12 text-center text-white">
      <p className="tracking-[0.4em] text-amber-300">{scene.stage.toLocaleUpperCase('el')} · {scene.role}</p>
      {scene.image && <img src={scene.image} alt="" className="max-h-[38vh] rounded-3xl" />}
      <h2 className="text-6xl font-black">{scene.title}</h2>
      <p className="max-w-4xl whitespace-pre-line text-3xl leading-snug">{scene.text}</p>
    </div>
  );
}
