import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { listMedia, uploadMedia } from '@/lib/media';
import { SLOT_SOURCES, MODE_SOURCES, MOVIE_DEFAULTS } from '@/lib/moviePage';
import { QRCodeSVG } from 'qrcode.react';

// 14.0.0 · Admin → 🎬 Η Ταινία: πλήρης διαχείριση της σελίδας /movie.
const field = 'mt-1 w-full rounded-xl bg-[#1c1820] px-3 py-2.5 text-[15px] text-white';
const SOURCES = [...SLOT_SOURCES, ...MODE_SOURCES];
const uid = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function AdminMovie() {
  const [cfg, setCfg] = useState(null);
  const [lib, setLib] = useState([]);
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const url = `${window.location.origin}/movie`;
  useEffect(() => {
    request('GET', '/api/movie/admin').then(setCfg).catch((e) => setMsg({ ok: false, text: e.message }));
    listMedia().then((r) => setLib((r?.items || r || []).filter((f) => ['video', 'image', 'graphic'].includes(f.kind)))).catch(() => {});
  }, []);
  if (!cfg) return <p className="text-white/60">{msg?.text || 'Φόρτωση…'}</p>;
  const set = (patch) => setCfg((c) => ({ ...c, ...patch }));
  const setV = (i, patch) => set({ videos: cfg.videos.map((v, j) => (j === i ? { ...v, ...patch } : v)) });
  const move = (i, d) => { const v = [...cfg.videos]; const j = i + d; if (j < 0 || j >= v.length) return; [v[i], v[j]] = [v[j], v[i]]; set({ videos: v }); };
  const save = async (password) => {
    setBusy(true); setMsg(null);
    try { const r = await request('PUT', '/api/movie/admin', { config: cfg, ...(password !== undefined ? { password } : {}) }); setCfg(r); setPw(''); setMsg({ ok: true, text: 'Αποθηκεύτηκε ✓ — η σελίδα άλλαξε αμέσως.' }); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy(false);
  };
  const upload = async (file, onUrl) => { if (!file) return; setBusy(true); try { const r = await uploadMedia(file); if (r?.url) onUrl(r.url); } catch (e) { setMsg({ ok: false, text: e.message }); } setBusy(false); };
  const videosLib = lib.filter((f) => f.kind === 'video');
  const imagesLib = lib.filter((f) => f.kind !== 'video');
  const ImagePick = ({ value, onChange, label }) => (
    <label className="block text-[13px] text-white/70">{label}
      <div className="mt-1 flex gap-2">
        <select className={field} value={value || ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">— αυτόματα —</option>
          {imagesLib.map((f) => <option key={f.url} value={f.url}>{f.name}</option>)}
        </select>
        <label className="ui-btn ui-btn--sm shrink-0 cursor-pointer">⬆<input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0], onChange)} /></label>
      </div>
      {value && <img src={value} alt="" className="mt-2 h-24 rounded-xl object-cover" />}
    </label>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4 text-white">
      <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#141117] p-4">
        <QRCodeSVG value={url} size={96} bgColor="transparent" fgColor="#E8C26B" />
        <div className="min-w-0 flex-1">
          <div className="text-lg font-bold">🎬 Σελίδα βίντεο</div>
          <code className="mt-1 block truncate text-sm text-[#E8C26B]">{url}</code>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href="/movie" target="_blank" rel="noreferrer" className="ui-btn ui-btn--sm">Άνοιγμα ↗</a>
            <button type="button" className="ui-btn ui-btn--sm" onClick={() => navigator.clipboard?.writeText(url)}>Αντιγραφή</button>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-[#E8C26B]" checked={cfg.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Ενεργή</label>
      </section>

      <section className="grid gap-3 rounded-2xl bg-[#141117] p-4 sm:grid-cols-2">
        {[['title', 'Τίτλος'], ['subtitle', 'Υπότιτλος'], ['tagline', 'Μικρή φράση πάνω από τον τίτλο'], ['credits', 'Κείμενο στο τέλος']].map(([k, l]) => (
          <label key={k} className="block text-[13px] text-white/70">{l}<input className={field} value={cfg[k] || ''} onChange={(e) => set({ [k]: e.target.value })} /></label>
        ))}
        <label className="block text-[13px] text-white/70 sm:col-span-2">Περιγραφή<textarea rows={3} className={field} value={cfg.description || ''} onChange={(e) => set({ description: e.target.value })} /></label>
        <ImagePick label="Αφίσα / φόντο" value={cfg.poster} onChange={(v) => set({ poster: v })} />
        <ImagePick label="Εικόνα προεπισκόπησης (WhatsApp/Viber)" value={cfg.ogImage} onChange={(v) => set({ ogImage: v })} />
        <label className="block text-[13px] text-white/70">Χρώμα 1<input type="color" className="mt-1 h-10 w-full rounded-xl bg-[#1c1820]" value={cfg.accent} onChange={(e) => set({ accent: e.target.value })} /></label>
        <label className="block text-[13px] text-white/70">Χρώμα 2<input type="color" className="mt-1 h-10 w-full rounded-xl bg-[#1c1820]" value={cfg.accent2} onChange={(e) => set({ accent2: e.target.value })} /></label>
        <label className="block text-[13px] text-white/70">Κουμπί — κείμενο<input className={field} value={cfg.ctaLabel || ''} onChange={(e) => set({ ctaLabel: e.target.value })} /></label>
        <label className="block text-[13px] text-white/70">Κουμπί — σύνδεσμος<input className={field} value={cfg.ctaUrl || ''} placeholder="/site" onChange={(e) => set({ ctaUrl: e.target.value })} /></label>
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
          {[['autoplayNext', 'Αυτόματα το επόμενο βίντεο'], ['showChapters', 'Λίστα κεφαλαίων'], ['show3d', '3D φόντο']].map(([k, l]) => (
            <label key={k} className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#E8C26B]" checked={cfg[k] !== false} onChange={(e) => set({ [k]: e.target.checked })} />{l}</label>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl bg-[#141117] p-4">
        <div className="flex items-center justify-between"><div className="text-lg font-bold">Βίντεο (με τη σειρά που παίζουν)</div><span className="text-xs text-white/50">{cfg.videos.length ? `${cfg.videos.length} βίντεο` : 'Άδειο = βίντεο πριν τη βραδιά → βίντεο παιχνιδιού → τρέιλερ (όσα έχουν αρχείο)'}</span></div>
        {cfg.videos.map((v, i) => (
          <div key={v.id} className="grid gap-2 rounded-2xl bg-black/30 p-3 sm:grid-cols-[1fr_1fr_auto]">
            <select className={field} value={v.src} onChange={(e) => setV(i, { src: e.target.value })}>
              <optgroup label="Θέσεις media (ακολουθούν κάθε αλλαγή αρχείου)">{SOURCES.map((s) => <option key={s.src} value={s.src}>{s.title}</option>)}</optgroup>
              <optgroup label="Αρχεία βιβλιοθήκης">{videosLib.map((f) => <option key={f.url} value={f.url}>{f.name}</option>)}</optgroup>
            </select>
            <input className={field} placeholder="Τίτλος (κενό = αυτόματος)" value={v.title || ''} onChange={(e) => setV(i, { title: e.target.value })} />
            <div className="flex gap-1">
              <button type="button" className="ui-btn ui-btn--sm" onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="ui-btn ui-btn--sm" onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="ui-btn ui-btn--sm" onClick={() => set({ videos: cfg.videos.filter((_, j) => j !== i) })}>✕</button>
            </div>
            <input className={`${field} sm:col-span-3`} placeholder="Περιγραφή (προαιρετικά)" value={v.desc || ''} onChange={(e) => setV(i, { desc: e.target.value })} />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="ui-btn ui-btn--sm" onClick={() => set({ videos: [...cfg.videos, { id: uid(), src: 'slot:gameMovieVideo', title: '', desc: '' }] })}>+ Βίντεο</button>
          <label className="ui-btn ui-btn--sm cursor-pointer">⬆ Ανέβασμα νέου<input type="file" accept="video/*" hidden onChange={(e) => upload(e.target.files?.[0], (u) => set({ videos: [...cfg.videos, { id: uid(), src: u, title: '', desc: '' }] }))} /></label>
          {!cfg.videos.length && <button type="button" className="ui-btn ui-btn--sm" onClick={() => set({ videos: ['slot:preMovieVideo', 'slot:gameMovieVideo'].map((src) => ({ id: uid(), src, title: '', desc: '' })) })}>Ξεκίνα με τα 2 βασικά βίντεο</button>}
        </div>
      </section>

      <section className="space-y-2 rounded-2xl bg-[#141117] p-4">
        <div className="text-lg font-bold">🔐 Κωδικός προβολής {cfg.hasPassword ? '· ενεργός' : '· χωρίς κωδικό (δημόσια)'}</div>
        <div className="flex flex-wrap gap-2">
          <input type="password" className={`${field} max-w-xs`} placeholder="Νέος κωδικός (≥4)" value={pw} onChange={(e) => setPw(e.target.value)} />
          <button type="button" disabled={busy || pw.trim().length < 4} className="ui-btn" onClick={() => save(pw)}>Ορισμός κωδικού</button>
          {cfg.hasPassword && <button type="button" disabled={busy} className="ui-btn" onClick={() => save(null)}>Αφαίρεση κωδικού</button>}
        </div>
      </section>

      {msg && <p className={`rounded-xl p-3 text-sm ${msg.ok ? 'bg-emerald-500/20' : 'bg-[#ff2d55]/20'}`}>{msg.text}</p>}
      <div className="sticky bottom-3 flex gap-2">
        <button type="button" disabled={busy} onClick={() => save()} className="h-12 flex-1 rounded-full bg-[#E8C26B] font-bold text-black disabled:opacity-50">💾 Αποθήκευση</button>
        <button type="button" onClick={() => setCfg({ ...MOVIE_DEFAULTS, hasPassword: cfg.hasPassword })} className="h-12 rounded-full bg-[#1c1820] px-5 text-sm font-semibold">Προεπιλογές</button>
      </div>
    </div>
  );
}
