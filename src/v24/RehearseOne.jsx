// 24.0.0 · Simulator Pro → 🎬 Πρόβα με ένα κουμπί: όλη η βραδιά σε ≈5 λεπτά (εικονικό ρολόι, εικονικές παίκτριες) + αναφορά.
import React, { useEffect, useRef, useState } from 'react';
import { fetchOverrides, listMedia } from '@/lib/media';
import { buildMediaManifest } from '@/lib/mediaManifest';
import { FORMATS } from '@/data/modes/campaignContent';
import { night } from '@/night/night';
import { world, activePlan } from '@/world/config';
import { escapeLinks } from '@/escape/store';
import { loadEscapeFull } from '@/escape/secret';
import { validate, simulate } from '@/escape/engine';
import { createRun, advance, progress, report, REAL_MS } from './rehearse';
import { movieArt } from '@/lib/movieArt'; // 23.2.0

const ICON = { ok: '✅', warn: '🟠', bad: '⛔', info: 'ℹ️' };
const BATCH_MS = 250;

export default function RehearseOne() {
  const [format, setFormat] = useState('quick'), [n, setN] = useState(4);
  const [run, setRun] = useState(null), [, force] = useState(0), [rep, setRep] = useState(null), [err, setErr] = useState('');
  const timer = useRef(null), started = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const finish = async (r) => {
    try {
      const [ov, assets, rooms] = await Promise.all([fetchOverrides().catch(() => null), listMedia().catch(() => null), loadEscapeFull().catch(() => [])]);
      const media = ov ? buildMediaManifest(ov?.[0]?.value || ov?.value || {}, assets) : null;
      setRep(report(r, { media, night: night(), world: { enabled: !!world().enabled, plan: activePlan(world()) }, escape: { rooms: rooms || [], links: escapeLinks() || {}, validate, simulate }, art: (slot) => movieArt(slot) || movieArt(`${slot}_tv`) }));
    } catch (e) { setErr(e.message || String(e)); }
  };
  const start = () => {
    clearTimeout(timer.current); setRep(null); setErr('');
    const r = createRun({ n, format }); setRun(r); started.current = Date.now();
    const per = Math.max(20, Math.ceil(r.expected / (REAL_MS / BATCH_MS)));
    const loop = () => {
      advance(r, per); force((x) => x + 1);
      if (r.done) { finish(r); return; }
      timer.current = setTimeout(loop, BATCH_MS);
    };
    loop();
  };
  const stop = () => { clearTimeout(timer.current); if (run && !run.done) { run.done = true; force((x) => x + 1); finish(run); } };
  const running = run && !run.done;
  const areas = rep ? [...new Set(rep.map((x) => x.area))] : [];
  return <div className="s19-page">
    <section className="s19-card">
      <h3>🎬 Πρόβα με ένα κουμπί</h3>
      <p>Τρέχει όλη τη βραδιά με εικονικές παίκτριες σε περίπου 5 λεπτά και στο τέλος δείχνει ό,τι λείπει: φωτογραφίες, ρυθμίσεις, Escape και χρόνους ανά πράξη. Δεν αγγίζει αληθινή βραδιά.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label>Μορφή <select value={format} disabled={running} onChange={(e) => setFormat(e.target.value)}>{Object.values(FORMATS).map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
        <label>Παίκτριες <input type="number" min={2} max={10} value={n} disabled={running} onChange={(e) => setN(Math.max(2, Math.min(10, +e.target.value || 4)))} style={{ width: 60 }} /></label>
        {!running ? <button type="button" onClick={start}>▶ Πρόβα όλης της βραδιάς</button> : <button type="button" onClick={stop}>■ Διακοπή</button>}
      </div>
      {run && <div style={{ marginTop: 10 }}>
        <progress value={progress(run)} max={1} style={{ width: '100%' }} />
        <small>{running ? 'Σε εξέλιξη' : 'Τέλος'} · πράξη {(run.cg.act || 0) + 1} · {run.cg.status} · βήματα {run.steps} · πραγματικός χρόνος {Math.round((Date.now() - started.current) / 1000)}″{run.labels.length ? ` · ${run.labels[run.labels.length - 1]}` : ''}</small>
      </div>}
      {err && <p>⛔ {err}</p>}
    </section>
    {rep && areas.map((a) => <section key={a} className="s19-card">
      <h3>{a} · {rep.filter((x) => x.area === a && x.level === 'bad').length ? '⛔' : rep.filter((x) => x.area === a && x.level === 'warn').length ? '🟠' : '✅'}</h3>
      <ul>{rep.filter((x) => x.area === a).map((x, i) => <li key={i}>{ICON[x.level]} {x.text}</li>)}</ul>
    </section>)}
  </div>;
}
