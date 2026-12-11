// 4.0.0 · 🎧 Σήματα MIDI προς το Traktor Pro (Web MIDI, Chrome/Edge στο MacBook του DJ).
// Κάθε γεγονός του παιχνιδιού → Note On (κανάλι 1, velocity 127) και Note Off μετά από 120ms.
// Στο Mac: Audio MIDI Setup → IAC Driver → «Η συσκευή είναι συνδεδεμένη» → διαλέγεις «IAC Driver Bus 1» εδώ.
import { useEffect, useRef, useState } from 'react';
import { DJ_EVENTS, DJ_MIDI_KEY, djEvents } from './release4.js';

const load = () => { try { return { enabled: false, outputId: '', channel: 1, ...(JSON.parse(localStorage.getItem(DJ_MIDI_KEY) || '{}') || {}) }; } catch { return { enabled: false, outputId: '', channel: 1 }; } };
const save = (cfg) => { try { localStorage.setItem(DJ_MIDI_KEY, JSON.stringify(cfg)); } catch { /* χωρίς storage */ } };

export const midiSupported = () => typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
export const noteOf = (eventId) => DJ_EVENTS.find((e) => e.id === eventId)?.note ?? null;
// Τα bytes του μηνύματος (για τεστ): Note On 0x90 | (κανάλι−1)
export const noteOnBytes = (note, channel = 1) => [0x90 | ((Math.max(1, Math.min(16, channel)) - 1) & 0x0f), note & 0x7f, 127];
export const noteOffBytes = (note, channel = 1) => [0x80 | ((Math.max(1, Math.min(16, channel)) - 1) & 0x0f), note & 0x7f, 0];

export function useDjMidi({ cg, stop = false }) {
  const [cfg, setCfg] = useState(load);
  const [outputs, setOutputs] = useState([]);
  const [status, setStatus] = useState(midiSupported() ? 'idle' : 'unsupported');
  const [last, setLast] = useState(null); // { id, at }
  const access = useRef(null);
  const prev = useRef({ cg: null, stop: false });

  const update = (patch) => setCfg((c) => { const n = { ...c, ...patch }; save(n); return n; });
  const connect = async () => {
    if (!midiSupported()) { setStatus('unsupported'); return; }
    try {
      const a = await navigator.requestMIDIAccess({ sysex: false });
      access.current = a;
      const list = () => setOutputs([...a.outputs.values()].map((o) => ({ id: o.id, name: o.name })));
      list();
      a.onstatechange = list;
      setStatus('ready');
    } catch { setStatus('denied'); }
  };
  useEffect(() => { if (cfg.enabled) connect(); }, [cfg.enabled]);

  const send = (eventId) => {
    const note = noteOf(eventId);
    const out = access.current?.outputs?.get?.(cfg.outputId);
    if (note == null || !out) return false;
    try {
      out.send(noteOnBytes(note, cfg.channel));
      setTimeout(() => { try { out.send(noteOffBytes(note, cfg.channel)); } catch { /* */ } }, 120);
      setLast({ id: eventId, at: Date.now() });
      return true;
    } catch { return false; }
  };

  // Γεγονότα της βραδιάς → νότες
  useEffect(() => {
    const p = prev.current;
    if (cfg.enabled && status === 'ready' && cfg.outputId && p.cg) djEvents(p.cg, cg, { stop, prevStop: p.stop }).forEach(send);
    prev.current = { cg, stop };
  }, [cg, stop]);

  return { cfg, update, outputs, status, connect, send, last };
}
