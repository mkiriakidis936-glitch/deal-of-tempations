import { trackShow, resumeDesk } from './showDesk.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { stopAllSounds } from '@/data/soundLibrary';
import { timerStart, timerLeft, timerAdd, timerPause, timerResume } from '@/lib/modeTimer';
import { applyDelta, undoLast } from '@/lib/modeUndo';
import { randomExitCode } from '@/lib/consent';
import { withCustomSounds, GAME_SOUNDS } from '@/lib/gameSounds';
import { applyOutputToContext } from '@/lib/avDevices';

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const result = [...(arr || [])];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const uid = () => Math.random().toString(36).slice(2, 8);

let gameStopActive = false;
const gameStopListeners = new Set();

export const isGameStopActive = () => gameStopActive;

export function setGameStopActive(active) {
  gameStopActive = !!active;
  if (gameStopActive) {
    stopAllSounds();
    audioCtx?.suspend().catch(() => {});
    try { window.speechSynthesis?.cancel(); } catch { /* δεν υποστηρίζεται */ }
    try { navigator.vibrate?.(0); } catch { /* δεν υποστηρίζεται */ }
  } else if (audioCtx?.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  gameStopListeners.forEach((listener) => listener(gameStopActive));
}

export function fmt(sec) {
  const s = Math.max(0, Math.ceil(sec || 0));
  // Πάνω από 1 ώρα (π.χ. Villa 48h): ώρες:λεπτά:δευτερόλεπτα.
  if (s >= 3600) return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// ---------- Συγχρονισμένο χρονόμετρο: βλ. modeTimer.js (καθαρές συναρτήσεις) ----------
export { timerStart, timerLeft, timerAdd, timerPause, timerResume };

export function useGameStopState() {
  const [paused, setPaused] = useState(gameStopActive);
  useEffect(() => {
    const listener = (value) => setPaused(value);
    gameStopListeners.add(listener);
    return () => gameStopListeners.delete(listener);
  }, []);
  return paused;
}

export function useTick(active = true, ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    let id = null;
    const start = () => { if (id === null) id = setInterval(() => set((n) => n + 1), ms); };
    const stop = () => { if (id !== null) { clearInterval(id); id = null; } };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
      else { set((n) => n + 1); start(); }
    };
    if (document.visibilityState !== 'hidden') start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => { stop(); document.removeEventListener('visibilitychange', onVisibility); };
  }, [active, ms]);
}

// Τοπικό αντίστροφο για μικρές δοκιμασίες (π.χ. 30″ ποινή) — δεν γράφεται στη βάση.
export function useLocalCountdown(seconds, running, onDone) {
  const [left, setLeft] = useState(seconds);
  const [paused, setPaused] = useState(gameStopActive);
  const remainingRef = useRef(seconds);
  const doneRef = useRef(onDone);
  const completedRef = useRef(false);
  doneRef.current = onDone;

  useEffect(() => {
    const listener = (value) => setPaused(value);
    gameStopListeners.add(listener);
    return () => gameStopListeners.delete(listener);
  }, []);

  useEffect(() => {
    remainingRef.current = seconds;
    completedRef.current = false;
    setLeft(seconds);
  }, [seconds]);

  useEffect(() => {
    if (!running) {
      completedRef.current = false;
      return undefined;
    }
    remainingRef.current = seconds;
    completedRef.current = false;
    setLeft(seconds);
    return undefined;
  }, [running, seconds]);

  useEffect(() => {
    if (!running || paused || completedRef.current) return undefined;
    let last = Date.now();
    const i = setInterval(() => {
      const now = Date.now();
      remainingRef.current = Math.max(0, remainingRef.current - (now - last) / 1000);
      last = now;
      setLeft(remainingRef.current);
      if (remainingRef.current <= 0 && !completedRef.current) {
        completedRef.current = true;
        clearInterval(i);
        doneRef.current?.();
      }
    }, 100);
    return () => clearInterval(i);
  }, [running, paused, seconds]);

  return left;
}

// ---------- Ήχοι (WebAudio, χωρίς αρχεία) ----------
let audioCtx = null;
// 23.3.0 · Upgrade 2.0 / 8α: ένταση των ήχων της TV από το Tablet (mg.tvVolume) · ένας κοινός κόμβος έντασης.
let modeLevel = 1;
let masterNode = null;
function master(c) {
  if (!masterNode || masterNode.context !== c) { masterNode = c.createGain(); masterNode.connect(c.destination); }
  masterNode.gain.value = modeLevel;
  return masterNode;
}
export function setModeVolume(v) {
  modeLevel = Math.max(0, Math.min(1, Number(v)));
  if (masterNode) masterNode.gain.value = modeLevel;
}
export function unlockModeAudio() {
  try { ac(); } catch { /* χωρίς WebAudio */ }
}
function ac() {
  if (!audioCtx) { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); applyOutputToContext(audioCtx); }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}
let musicLevel=1,musicBus=null,musicTrack=null;
export function setMusicVolume(v){
 musicLevel=Math.max(0,Math.min(1,v));
 if(musicBus)musicBus.gain.value=musicLevel;
 if(musicTrack)musicTrack.a.volume=musicLevel*musicTrack.volume;
}
function musicMaster(ctx){
 if(!musicBus||musicBus.context!==ctx){musicBus=ctx.createGain();musicBus.gain.value=musicLevel;musicBus.connect(ctx.destination);}
 return musicBus;
}
function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, music=false) {
  if (typeof window !== 'undefined' && window.__dotMuteAll) return; // 5.0 · MUTE ALL
  try {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t = c.currentTime + when;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(music?musicMaster(c):master(c));
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch { /* ο browser μπλόκαρε τον ήχο */ }
}
function sweep(from, to, dur, type = 'sine', vol = 0.15, when = 0) {
  try {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    const t = c.currentTime + when;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master(c));
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch { /* ο browser μπλόκαρε τον ήχο */ }
}
const chord = (notes, dur, type, vol, when = 0) => notes.forEach((f) => tone(f, dur, type, vol, when));

// Τηλεοπτικά stingers για την TV: σύντομα, χωρίς αρχεία, ελάχιστη CPU.
// 31.0.0 · Ήχοι video game: κουμπί (μπλιπ), βήμα πιονιού, πόντοι (fanfare)
export const vgSfx = {
  blip() { tone(880, 0.06, 'square', 0.06); tone(1320, 0.05, 'square', 0.045, 0.04); },
  step() { tone(523, 0.07, 'triangle', 0.09); tone(784, 0.06, 'triangle', 0.06, 0.05); },
  score() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.06, i * 0.08)); tone(1568, 0.35, 'triangle', 0.08, 0.34); },
};

export const tvSfx = withCustomSounds('tv', {
  dice() { [0, 0.07, 0.14, 0.21, 0.3].forEach((w, i) => tone(1200 + i * 140, 0.04, 'square', 0.05, w)); tone(523, 0.25, 'triangle', 0.14, 0.42); },
  loot() { tone(1318, 0.09, 'triangle', 0.13, 0.5); tone(1760, 0.22, 'triangle', 0.13, 0.6); },
  card() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, i * 0.07)); },
  market() { sweep(220, 110, 0.6, 'sawtooth', 0.08); chord([220, 262, 311], 0.5, 'triangle', 0.06, 0.15); },
  arrest() { [0, 0.45, 0.9].forEach((w) => { sweep(700, 1100, 0.22, 'square', 0.06, w); sweep(1100, 700, 0.22, 'square', 0.06, w + 0.22); }); tone(70, 0.6, 'sine', 0.3); },
  truth() { chord([523, 659, 784], 0.5, 'triangle', 0.09); chord([659, 784, 1047], 0.8, 'triangle', 0.09, 0.35); },
  lie() { chord([392, 466], 0.4, 'sawtooth', 0.07); chord([311, 370], 0.9, 'sawtooth', 0.07, 0.35); tone(60, 0.7, 'sine', 0.25, 0.35); },
  alert() { [0, 0.3, 0.6].forEach((w) => tone(880, 0.18, 'square', 0.07, w)); },
  tickle() { [0, 0.12, 0.24, 0.36].forEach((w, i) => tone(1400 + (i % 2) * 300, 0.08, 'sine', 0.07, w)); },
  finale() { [0, 0.25, 0.5, 0.75, 1, 1.15, 1.3, 1.45].forEach((w) => tone(90, 0.12, 'sine', 0.25, w)); chord([392, 494, 587], 1.2, 'triangle', 0.08, 1.6); },
  winner() { chord([523, 659, 784], 0.3, 'triangle', 0.1); chord([587, 740, 880], 0.3, 'triangle', 0.1, 0.25); chord([659, 831, 988, 1319], 1.1, 'triangle', 0.1, 0.5); },
  crown() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.16)); chord([523, 659, 784, 1047], 1.6, 'triangle', 0.09, 0.7); },
  round() { tone(440, 0.15, 'triangle', 0.1); tone(660, 0.3, 'triangle', 0.1, 0.15); },
  golden() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.5, 'sine', 0.08, i * 0.09)); sweep(400, 1600, 0.8, 'triangle', 0.05, 0.1); },
  confess() { tone(330, 0.9, 'sine', 0.12); tone(415, 0.9, 'sine', 0.08, 0.3); },
  weather() { [523, 659, 784, 659].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.18)); },
  dossier() { tone(196, 0.5, 'sawtooth', 0.06); tone(233, 0.5, 'sawtooth', 0.06, 0.5); tone(185, 0.9, 'sawtooth', 0.06, 1); },
  news() { [0, 0.12, 0.24].forEach((w) => tone(1568, 0.08, 'square', 0.05, w)); tone(784, 0.4, 'triangle', 0.1, 0.4); },
  drama() { tone(55, 2.2, 'sine', 0.3); sweep(110, 220, 2, 'sawtooth', 0.04); tone(880, 0.6, 'sine', 0.05, 1.8); },
});

// 19.0.0 · ΗΧΟΣ ΣΤΟΥΝΤΙΟ — πλούσιοι ήχοι τηλεπαιχνιδιού χωρίς αρχεία: τύμπανα πριν την αποκάλυψη, χειροκρότημα,
// μουσικό σήμα, κύμβαλο, τηλέφωνο του Banker, «χτύπημα» αποκάλυψης. Αν ανέβει δικό σου αρχείο (studio.*), παίζει εκείνο.
let noiseBuf = null;
let reverbNode = null;
function noise() {
  const c = ac();
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
// μικρή «αίθουσα» (reverb) για να ακούγεται σαν στούντιο
function room() {
  const c = ac();
  if (reverbNode && reverbNode.context === c) return reverbNode;
  const len = Math.floor(c.sampleRate * 1.6);
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  const conv = c.createConvolver(); conv.buffer = ir;
  const wet = c.createGain(); wet.gain.value = 0.28;
  conv.connect(wet); wet.connect(master(c));
  reverbNode = conv;
  return conv;
}
function out(node, dry = 1) {
  const c = ac();
  const g = c.createGain(); g.gain.value = dry;
  node.connect(g); g.connect(master(c));
  try { node.connect(room()); } catch { /* χωρίς reverb */ }
}
function burst({ when = 0, dur = 0.08, vol = 0.3, freq = 1500, q = 1, type = 'bandpass' } = {}) {
  try {
    const c = ac();
    const src = c.createBufferSource(); src.buffer = noise();
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    const t = c.currentTime + when;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); out(g);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  } catch { /* ο browser μπλόκαρε τον ήχο */ }
}
function brass(freq, dur, vol = 0.06, when = 0) {
  try {
    const c = ac();
    const t = c.currentTime + when;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(2600, t + 0.08); f.frequency.exponentialRampToValueAtTime(900, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g); out(g, 0.9);
    [-7, 0, 6].forEach((det) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det; o.connect(f); o.start(t); o.stop(t + dur + 0.05); });
  } catch { /* ο browser μπλόκαρε τον ήχο */ }
}
function kick(when = 0, vol = 0.5) {
  try {
    const c = ac(); const t = c.currentTime + when;
    const o = c.createOscillator(); const g = c.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); out(g); o.start(t); o.stop(t + 0.55);
  } catch { /* ο browser μπλόκαρε τον ήχο */ }
}
export const studioSfx = withCustomSounds('studio', {
  // ταμπούρο που δυναμώνει (τύμπανα πριν την αποκάλυψη)
  drumroll(sec = 2) {
    const n = Math.floor(sec / 0.045);
    for (let i = 0; i < n; i += 1) burst({ when: i * 0.045, dur: 0.06, vol: 0.05 + 0.25 * (i / n), freq: 1800, q: 0.8 });
    kick(sec, 0.55); burst({ when: sec, dur: 1.4, vol: 0.22, freq: 7000, q: 0.5, type: 'highpass' });
  },
  // χειροκρότημα κοινού (εκατοντάδες «παλαμάκια» + ζητωκραυγή)
  applause(sec = 3.5) {
    const claps = Math.floor(sec * 70);
    for (let i = 0; i < claps; i += 1) {
      const w = Math.random() * sec;
      const env = Math.min(1, w / 0.35) * Math.min(1, (sec - w) / 1.2);
      burst({ when: w, dur: 0.03 + Math.random() * 0.03, vol: 0.05 + Math.random() * 0.1 * env, freq: 900 + Math.random() * 1800, q: 1.4 });
    }
    burst({ when: 0, dur: sec, vol: 0.05, freq: 600, q: 0.3 });
  },
  cymbal() { burst({ dur: 2.2, vol: 0.28, freq: 8000, q: 0.4, type: 'highpass' }); burst({ dur: 0.9, vol: 0.18, freq: 4500, q: 0.6 }); },
  // μουσικό σήμα της εκπομπής (χάλκινα + τύμπανο)
  jingle() {
    const seq = [[392, 0], [523, 0.16], [659, 0.32], [784, 0.48]];
    seq.forEach(([f, w]) => brass(f, 0.22, 0.05, w));
    [523, 659, 784, 1047].forEach((f) => brass(f, 1.3, 0.035, 0.68));
    kick(0.68, 0.5); burst({ when: 0.68, dur: 1.6, vol: 0.2, freq: 8000, q: 0.4, type: 'highpass' });
  },
  // σύντομο «χτύπημα» αποκάλυψης
  hit() { kick(0, 0.6); brass(196, 0.7, 0.05); brass(294, 0.7, 0.04); burst({ dur: 1.1, vol: 0.16, freq: 7000, q: 0.4, type: 'highpass' }); },
  // δραματική πτώση (παγίδα / κακό νέο)
  sad() { brass(392, 0.35, 0.05); brass(370, 0.35, 0.05, 0.35); brass(349, 0.35, 0.05, 0.7); brass(330, 1.2, 0.05, 1.05); },
  // τηλέφωνο του Banker (παλιό κουδούνι, 2 χτυπήματα)
  phone() { [0, 1.6].forEach((w) => { for (let i = 0; i < 18; i += 1) { tone(1250, 0.035, 'square', 0.05, w + i * 0.05); tone(1680, 0.035, 'square', 0.035, w + i * 0.05 + 0.025); } }); },
  // βαλίτσα ανοίγει (σφύριγμα + κλικ)
  whoosh() { try { const c = ac(); const t = c.currentTime; const src = c.createBufferSource(); src.buffer = noise(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(4000, t + 0.5); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); src.connect(f); f.connect(g); out(g); src.start(t); src.stop(t + 0.7); } catch { /* */ } },
  // «τικ» του ταμπλό που τρέχει
  tick(high = false) { tone(high ? 2100 : 1500, 0.025, 'square', 0.05); },
  buzzer() { tone(140, 0.7, 'sawtooth', 0.14); tone(146, 0.7, 'square', 0.08); },
});

// 28.0.0 · 🎧 DJ Κονσόλα: ήχοι που πατάς στο Tablet και παίζουν αμέσως στην TV (χωρίς αρχεία· με δικό σου αρχείο αν το ανεβάσεις).
export const djSfx = withCustomSounds('dj', {
  airhorn() { [0, 0.28, 0.56].forEach((w) => { tone(466, 0.24, 'sawtooth', 0.16, w); tone(470, 0.24, 'square', 0.08, w); tone(932, 0.24, 'sawtooth', 0.05, w); }); tone(466, 0.9, 'sawtooth', 0.16, 0.84); tone(470, 0.9, 'square', 0.08, 0.84); },
  ooh() { sweep(330, 220, 1.3, 'sine', 0.14); sweep(415, 277, 1.3, 'sine', 0.1); sweep(494, 330, 1.3, 'triangle', 0.06); burst({ dur: 1.3, vol: 0.05, freq: 700, q: 2 }); },
  wow() { sweep(220, 440, 0.5, 'sine', 0.13); sweep(440, 330, 0.9, 'sine', 0.13, 0.5); sweep(277, 554, 0.5, 'triangle', 0.07); },
  suspense() { [0, 0.5, 1, 1.5, 2, 2.4, 2.8, 3.1].forEach((w) => tone(65, 0.35, 'sine', 0.3, w)); sweep(220, 330, 3.2, 'sawtooth', 0.035); tone(880, 0.7, 'sine', 0.04, 3.1); },
  rimshot() { kick(0, 0.4); burst({ when: 0.18, dur: 0.07, vol: 0.3, freq: 2500, q: 1 }); burst({ when: 0.36, dur: 0.06, vol: 0.25, freq: 3200, q: 1 }); burst({ when: 0.62, dur: 0.9, vol: 0.2, freq: 8000, q: 0.5, type: 'highpass' }); },
  scratch() { sweep(900, 180, 0.18, 'sawtooth', 0.1); sweep(180, 1100, 0.16, 'sawtooth', 0.1, 0.18); sweep(1100, 120, 0.35, 'sawtooth', 0.1, 0.34); },
  correct() { tone(784, 0.14, 'triangle', 0.16); tone(1047, 0.14, 'triangle', 0.16, 0.12); tone(1568, 0.4, 'triangle', 0.14, 0.24); },
  wrong() { tone(150, 0.9, 'sawtooth', 0.16); tone(155, 0.9, 'square', 0.08); },
  party() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'square', 0.06, i * 0.11)); kick(0, 0.5); kick(0.44, 0.5); burst({ when: 0.78, dur: 1.2, vol: 0.2, freq: 8000, q: 0.4, type: 'highpass' }); },
});

// 28.0.0 · 🎞️ Μουσική του μοντάζ (τίτλοι τέλους): δικό σου αρχείο σε λούπα, αλλιώς απαλές συγχορδίες. Επιστρέφει stop().
export function startMontageMusic(volume = 0.55) {
  const url = GAME_SOUNDS['music.montage'];
  if (url) {
    try {
      const a = new Audio(url); a.loop = true; musicTrack={a,volume}; a.volume = volume*musicLevel; a.play().catch(() => {});
      return () => { try { a.pause(); } catch { /* */ } };
    } catch { return () => {}; }
  }
  const prog = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
  let i = 0;
  const step = () => {
    if (gameStopActive) return;
    const [a, b, c] = prog[i % prog.length];
    [a,b,c].forEach(f=>tone(f,2.6,'triangle',0.035,0,true)); tone(a / 2, 2.6, 'sine', 0.07,0,true);
    [0, 0.6, 1.2, 1.8].forEach((w, k) => tone([c * 2, b * 2, a * 2, b * 2][k], 0.5, 'sine', 0.025, w,true));
    i += 1;
  };
  step();
  const id = setInterval(step, 2400);
  return () => clearInterval(id);
}

export const sfx = withCustomSounds('sfx', {
  alarm() { [0, 0.4, 0.8, 1.2].forEach((w, i) => tone(i % 2 ? 440 : 660, 0.34, 'sawtooth', 0.12, w)); },
  horn() { tone(180, 0.9, 'sawtooth', 0.2); tone(185, 0.9, 'square', 0.1); },
  click(high) { tone(high ? 2600 : 1500, 0.03, 'square', high ? 0.14 : 0.06); },
  ok() { tone(660, 0.12, 'triangle', 0.16); tone(880, 0.22, 'triangle', 0.16, 0.12); },
  fail() { tone(220, 0.4, 'sawtooth', 0.16); },
  buzz(ms = 200) { try { navigator.vibrate?.(ms); } catch { /* δεν υποστηρίζεται */ } },
});

// Beat για το «DJ player»: kick + hi-hat, ρυθμός ρυθμιζόμενος.
export function startBeat(bpm = 110) {
  let step = 0;
  const ms = (60 / bpm / 2) * 1000;
  const i = setInterval(() => {
    if (step % 4 === 0) { tone(120, 0.18, 'sine', 0.35); tone(60, 0.22, 'sine', 0.3); }
    if (step % 2 === 1) tone(5000, 0.04, 'square', 0.03);
    if (step % 8 === 6) tone(300, 0.08, 'triangle', 0.1);
    step += 1;
  }, ms);
  return () => clearInterval(i);
}

// Παραμορφωμένος «ψίθυρος» για τα ASMR clues (speech synthesis του browser).
export function whisper(text) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.pitch = 0.4;
    u.rate = 0.65;
    u.volume = 0.35;
    window.speechSynthesis.cancel();
    if (!window.__dotMuteAll) window.speechSynthesis.speak(u); // 5.0 · MUTE ALL
  } catch { /* χωρίς υποστήριξη ομιλίας */ }
}

// ---------- Context παιχνιδιού: όλα ζουν στο state.mg ----------
export function useModeCtx(state, updateState) {
  const players = state.players || [];
  const mg = state.mg || {};
  const mgRef = useRef(mg);
  mgRef.current = mg;

  const playersRef = useRef(players);
  playersRef.current = players;
  const setMg = useCallback((patch) => {
    const next = { ...mgRef.current, ...(typeof patch === 'function' ? patch(mgRef.current) : patch) };
    if (next.cg && next.cg !== mgRef.current.cg) next.cg = trackShow(mgRef.current.cg,next.cg,playersRef.current);
    mgRef.current = next;
    return updateState({ mg: next });
  }, [updateState]);

  const log = useCallback((text) => {
    const prev = mgRef.current.log || [];
    return setMg({ log: [{ t: Date.now(), text }, ...prev].slice(0, 40) });
  }, [setMg]);

  const addTokens = useCallback((id, n) => setMg((cur) => applyDelta(cur, 'tokens', id, n)), [setMg]);

  const addScore = useCallback((id, n) => setMg((cur) => applyDelta(cur, 'scores', id, n)), [setMg]);

  // Αναίρεση της τελευταίας αλλαγής tokens/score (για λάθος πάτημα της διοργανώτριας).
  const undo = useCallback(() => {
    const result = undoLast(mgRef.current);
    if (!result) return null;
    setMg(result.patch);
    return result.entry;
  }, [setMg]);

  const centralStopped = !!state.stopActive;
  const stopped = !!mg.stop || centralStopped;
  const pauseRef = useRef({ active: false, at: null, timerWasRunning: false });

  // Ένα ενιαίο pause lifecycle: το χρονόμετρο και οι προθεσμίες αποστολών
  // παγώνουν μία φορά, ανεξάρτητα από το αν το STOP ήρθε από Tablet ή Mobile.
  useEffect(() => {
    if (stopped && !pauseRef.current.active) {
      const at = Date.now();
      const current = mgRef.current;
      pauseRef.current = { active: true, at, timerWasRunning: !!current.timer?.endsAt };
      if (current.timer?.endsAt) setMg({ timer: timerPause(current.timer), pauseAt: at });
      return;
    }

    if (!stopped && pauseRef.current.active) {
      const pausedFor = Math.max(0, Date.now() - (pauseRef.current.at || Date.now()));
      const current = mgRef.current;
      const missions = { ...(current.missions || {}) };
      Object.keys(missions).forEach((id) => {
        if (missions[id]?.status === 'active' && missions[id].expiresAt) {
          missions[id] = { ...missions[id], expiresAt: missions[id].expiresAt + pausedFor };
        }
      });
      const next = {
        ...current,
        timer: pauseRef.current.timerWasRunning ? timerResume(current.timer) : current.timer,
        missions,
        pauseAt: null,
        ...(current.cg?.desk ? { cg: {...current.cg,desk:resumeDesk(current.cg.desk,pausedFor)} } : {}),
        ...(current.startedAt ? { startedAt: current.startedAt + pausedFor } : {}),
        ...(current.actStartedAt ? { actStartedAt: current.actStartedAt + pausedFor } : {}),
        ...(current.morningTimer ? { morningTimer: current.morningTimer + pausedFor } : {}),
      };
      mgRef.current = next;
      updateState({ mg: next });
      pauseRef.current = { active: false, at: null, timerWasRunning: false };
    }
  }, [stopped, setMg, updateState]);

  const toggleStop = useCallback(() => {
    if (centralStopped) return;
    const cur = mgRef.current;
    if (cur.stop) {
      const pausedFor = Math.max(0, Date.now() - (cur.stopAt || Date.now()));
      setMg({ stop: false, stopBy: null });
      updateState({
        gamePausedMs: (state.gamePausedMs || 0) + (state.gamePausedAt ? Date.now() - state.gamePausedAt : pausedFor),
        gamePausedAt: null,
      });
    } else {
      const stopAt = Date.now();
      setMg({ stop: true, stopAt });
      updateState({ gamePausedAt: state.gamePausedAt || stopAt });
    }
  }, [setMg, centralStopped, updateState, state.gamePausedMs, state.gamePausedAt]);

  const nameOf = useCallback((id) => players.find((p) => p.id === id)?.name || '—', [players]);

  return { players, mg, setMg, log, addTokens, addScore, undo, toggleStop, nameOf, centralStopped, stopped: !!mg.stop || centralStopped };
}

export function initialMg(modeId, extra = {}) {
  const base = {
    modeId,
    phase: 'play',
    actIndex: 0,
    stop: false,
    tokens: {},
    scores: {},
    log: [],
    missions: {},
    alcoholFree: !!extra.alcoholFree,
    startedAt: Date.now(),
  };
  // Ψηφιακά modes: consent check-in πριν ξεκινήσει το παιχνίδι + τυχαίος Exit Code ανά συνεδρία.
  // 22.2.0 · Η Ταινία (deal_movie) παίζεται χωρίς όρια: κανένα check-in ορίων.
  if (['pedi_glam', 'pedi_extended', 'lockdown', 'marathon_4h', 'villa_takeover'].includes(modeId) || String(modeId || '').startsWith('custom_')) base.consentRequired = true;
  if (modeId === 'lockdown') base.exitCode = extra.exitCode || randomExitCode();
  // Νέες παρτίδες: εισαγωγή με κανόνες σε Tablet/TV/κινητά πριν την πρώτη φάση.
  if (['lockdown', 'marathon_4h', 'villa_takeover', 'deal_movie'].includes(modeId)) base.briefingRequired = true;
  return base;
}

// Αν είναι ενεργό το alcoholFree, τα «σφηνάκια» γίνονται χυμό-σφηνάκια.
export const drinkText = (text, alcoholFree) => (alcoholFree ? String(text).replace(/σφηνάκια?/gi, 'χυμό-σφηνάκι') : text);
