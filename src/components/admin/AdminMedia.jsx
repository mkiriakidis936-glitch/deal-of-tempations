import ExperienceLibrary from '@/experience/Library';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { appApi, request } from '@/api/apiClient';
import ComicPanel from '@/components/comic/ComicPanel';
import ComicButton from '@/components/comic/ComicButton';
const PhotoThemes = React.lazy(() => import('@/components/admin/PhotoThemes')); // 29.2.0 · 📸 Ανά θέμα · 26.1.0 φορτώνει μόνο όταν το ανοίξεις
import { ART, DEFAULTS, applyMediaOverrides } from '@/data/brandArt';
import { IMAGE_SLOTS, PHOTO_SPOTS, PHOTO_SPOT_IDS, VIDEO_SLOTS, MODE_COVER_SLOTS, GALLERIES, SURFACES } from '@/data/mediaSlots';
import { MEDIA_MODES } from '@/data/modes/modeRegistry';
import SeasonCard from '@/components/admin/SeasonCard'; // 23.3.0
import { otherSeasonMedia, summerName } from '@/lib/season';
import { extraPhotosOf } from '@/lib/extraPhotos'; // 25.0.3
import { promptOf, copyableName, NO_PROMPT, noPrompt } from '@/lib/mediaShape'; // 25.0.1
import AdminMediaMap from '@/components/admin/AdminMediaMap';
import PenaltyPhotoApproval from '@/components/admin/PenaltyPhotoApproval';
import MediaSlotPreview from '@/components/admin/MediaSlotPreview';
const MediaReview = React.lazy(() => import('@/components/admin/MediaReview')); // 32.9.4 · 26.1.0 lazy
import { FilmPreview } from '@/components/modes/NightFilm'; // 33.3.0 · ▶ Δες την ταινία
import { manifestArt } from '@/lib/nightFilm';
import { buildMediaManifest, isSoundEntry } from '@/lib/mediaManifest';
import { setGallerySlot } from '@/lib/mediaManifestCore';
import { MEDIA_KEY, fetchOverrides, uploadMedia, listMedia, deleteMedia, deleteAllMedia } from '@/lib/media';
import StorageUsage from '@/components/admin/StorageUsage';
import { loadWardrobe, saveWardrobe } from '@/lib/giftWardrobe'; // 32.7.0 · καθαρισμός για τις τελικές φωτογραφίες
import { focalOf } from '@/lib/photoFit';

import { MEDIA_ACCEPT, VIDEO_ACCEPT, isVideoUrl as isVideoFile } from '@/lib/mediaKind';
const containsUrl = (value, url) => typeof value === 'string'
  ? value === url
  : Array.isArray(value)
    ? value.some((item) => containsUrl(item, url))
    : !!value && typeof value === 'object'
      ? Object.values(value).some((item) => containsUrl(item, url))
      : false;
const removeUrl = (value, url) => {
  if (typeof value === 'string') return value === url ? undefined : value;
  if (Array.isArray(value)) return value.map((item) => removeUrl(item, url)).filter((item) => item !== undefined);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, POSITIONAL_LISTS.has(key) && Array.isArray(item) ? emptySlotOf(item, url) : removeUrl(item, url)]).filter(([, item]) => item !== undefined));
  return value;
};
// 13.4.1 · Λίστες όπου η θέση έχει σημασία (Gallery 1–6 κάθε mode, heist_01…, pajama_01…): το σβησμένο αρχείο
// αφήνει ΚΕΝΗ θέση· οι υπόλοιπες δεν μετακινούνται (πριν «ανέβαιναν» μία θέση και άλλαζε η σειρά).
const POSITIONAL_LISTS = new Set(['gallery', 'heistPhotos', 'pajamaPhotos']);
const emptySlotOf = (list, url) => {
  const next = list.map((item) => (item === url ? '' : item));
  while (next.length && !next[next.length - 1]) next.pop();
  return next;
};
const mb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

let activeVideoThumb = null;
const videoThumbListeners = new Set();
const setActiveVideoThumb = (id) => {
  activeVideoThumb = id;
  videoThumbListeners.forEach((listener) => listener());
};

function VideoThumb({ src, className = '', objectPosition = '50% 50%', onLoad, onError }) {
  const id = useId();
  const [active, setActive] = useState(false);
  useEffect(() => {
    const sync = () => setActive(activeVideoThumb === id);
    videoThumbListeners.add(sync);
    sync();
    return () => {
      videoThumbListeners.delete(sync);
      if (activeVideoThumb === id) setActiveVideoThumb(null);
    };
  }, [id]);
  // Πριν το πάτημα: πρώτο καρέ ως εικόνα (#t=0.1, δουλεύει και στο iPhone) + κουμπί ▶.
  if (!active) return (
    <button type="button" onClick={() => setActiveVideoThumb(id)} aria-label="Αναπαραγωγή βίντεο"
      className={`relative flex items-center justify-center overflow-hidden bg-black ${className}`}>
      <video src={`${src}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70" />
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-2xl text-white ring-1 ring-white/40">▶</span>
    </button>
  );
  // Με το πάτημα το βίντεο ξεκινά αμέσως (με ήχο, αφού το ζήτησε ο χρήστης).
  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      <video src={src} controls autoPlay playsInline preload="auto" onLoadedData={onLoad} onError={onError}
        ref={(el) => { if (el && el.paused && !el.dataset.started) { el.dataset.started = '1'; el.play().catch(() => { el.muted = true; el.play().catch(() => {}); }); } }}
        style={{ objectPosition }} className="h-full w-full object-contain" />
      <button type="button" onClick={() => setActiveVideoThumb(null)}
        className="absolute right-1 top-1 rounded bg-black/80 px-2 py-1 text-[10px] text-white">Κλείσιμο</button>
    </div>
  );
}

// 15.15.0 · Κάδρο φωτογραφίας: «Αυτόματα» αναγνωρίζει το θέμα (πόδια, χέρια, σαγιονάρες, χειροπέδες, γαργάλημα, φόντο)
// από τη θέση/όνομα. Τα «Κοντινό» κάνουν zoom ακριβώς εκεί (3η τιμή = μεγέθυνση).
const FOCAL_OPTIONS = [
  { v: '', label: 'Κάδρο: αυτόματα (προτείνεται)' },
  { v: '50% 50%', label: 'Κάδρο: ολόκληρη, κέντρο' },
  { v: '50% 15%', label: 'Κάδρο: πάνω (πρόσωπα)' },
  { v: '50% 90%', label: 'Κάδρο: κάτω (πόδια)' },
  { v: '50% 88% 1.5', label: 'Κοντινό: πέλματα / δάχτυλα' },
  { v: '50% 80% 1.3', label: 'Κοντινό: πόδια / σαγιονάρες' },
  { v: '50% 55% 1.4', label: 'Κοντινό: χέρια / χειροπέδες' },
  { v: '50% 25% 1.4', label: 'Κοντινό: πρόσωπο' },
  { v: '0% 50%', label: 'Κάδρο: αριστερά' },
  { v: '100% 50%', label: 'Κάδρο: δεξιά' },
];

function Thumb({ src, video, audio, className = '', objectPosition = '50% 50%', onLoad, onError }) {
  if (!src) return <div className={`bg-black/40 ${className}`} />;
  if (audio) return <div className={`bg-black/30 flex flex-col items-center justify-center gap-2 p-2 ${className}`}><span className="text-3xl" aria-hidden="true">🎵</span><audio src={src} controls preload="none" onCanPlay={onLoad} onError={onError} className="w-full" /></div>;
  if (video) return <VideoThumb src={src} className={className} objectPosition={objectPosition} onLoad={onLoad} onError={onError} />;
  return <img src={src} alt="" loading="lazy" decoding="async" onLoad={onLoad} onError={onError} style={{ objectPosition }} data-focal="own" className={`object-cover ${className}`} />;
}

// 25.0.0 · Καθαρισμός των παλιών καλοκαιρινών: μένουν μόνο όσα ανέβηκαν με όνομα «…_summer».
// Πρώτα δείχνει τη λίστα· με «Ναι» τα βγάζει από τις καλοκαιρινές θέσεις και σβήνει από τον server όσα αρχεία δεν χρησιμοποιούν οι χειμερινές.
const isMediaUrl = (v) => typeof v === 'string' && /^(\/|https?:)/.test(v) && /\.(jpe?g|png|webp|gif|mp4|webm|mov|svg)(\?|$)/i.test(v);
// Ο server γράφει «<χρόνος>-<τυχαίο>-<όνομα σε 40 χαρακτήρες>»: «summer» στο όνομα = καλοκαιρινή· αν το όνομα κόπηκε στους 40, κρατιέται.
const isSummerFile = (u) => { const base = decodeURIComponent(String(u).split('?')[0].split('/').pop() || '').replace(/\.[a-z0-9]+$/i, ''); const slug = base.split('-').slice(2).join('-'); return /summer/i.test(base) || slug.length >= 40; };
function cleanSummer(node, out, winterUsed = '') {
  if (Array.isArray(node)) return node.map((x) => cleanSummer(x, out, winterUsed));
  if (node && typeof node === 'object') { const o = {}; for (const [k, v] of Object.entries(node)) o[k] = cleanSummer(v, out, winterUsed); return o; }
  if (isMediaUrl(node) && (!isSummerFile(node) || winterUsed.includes(node))) { out.push(node); return ''; } // παλιά = χωρίς «summer» ή ίδια με χειμερινή
  return node;
}
const winterJson = (ov) => { const { summer: _s, ...winter } = ov || {}; return JSON.stringify(winter); };
function SummerCleanup({ ov, library, media365, busy, onSave }) {
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState('');
  const scan = () => { const out = []; cleanSummer(ov.summer || {}, out, winterJson(ov)); setList([...new Set(out)]); setMsg(''); };
  const run = async () => {
    const used = winterJson(ov); const out = []; const summer = cleanSummer(ov.summer || {}, out, used);
    await onSave({ ...ov, summer });
    let n = 0;
    for (const u of new Set(out)) { if (used.includes(u) || media365.includes(u)) continue; /* ό,τι δείχνει πρόγραμμα 365 μένει στον server */ const f = library.find((x) => x.url === u); if (f) { try { await deleteMedia(f.name); n++; } catch { /* συνεχίζει */ } } }
    setList(null); setMsg(`✓ Καθάρισαν ${new Set(out).size} παλιές καλοκαιρινές · σβήστηκαν ${n} αρχεία από τον server (όσα χρησιμοποιούν οι χειμερινές ή τα προγράμματα 365 έμειναν).`);
  };
  return <div className="rounded-2xl border border-[#FF9F0A]/40 bg-[#FF9F0A]/10 p-3 text-sm">
    <div className="font-black">🧹 Παλιά καλοκαιρινά στον server</div>
    <div className="mt-1 text-xs text-foreground/70">Φεύγουν όσα δεν ανέβηκαν με όνομα «…_summer» και όσα είναι ίδια με χειμερινή φωτογραφία. Οι χειμερινές δεν πειράζονται.</div>
    {!list && <button type="button" disabled={busy} className="a2-btn mt-2" onClick={scan}>Δες ποια είναι</button>}
    {list && (list.length ? <>
      <div className="mt-2 max-h-40 overflow-auto rounded-xl bg-black/30 p-2 text-[11px]">{list.map((u) => <div key={u} className="truncate">{decodeURIComponent(u.split('/').pop())}</div>)}</div>
      <div className="mt-2 flex gap-2"><button type="button" disabled={busy} className="a2-btn a2-btn--gold" onClick={run}>Ναι, διαγραφή {list.length}</button><button type="button" className="a2-btn" onClick={() => setList(null)}>Άκυρο</button></div>
    </> : <div className="mt-2 text-xs">✓ Δεν υπάρχουν παλιά καλοκαιρινά.</div>)}
    {msg && <div className="mt-2 text-xs text-[#7BE495]">{msg}</div>}
  </div>;
}

// 25.0.1 · 📋 Τι λείπει: για κάθε αρχείο prompts πόσες φωτογραφίες έγιναν (❄️ κανονικές · ☀️ καλοκαιρινές) και ποιες λείπουν.
function MissingByPrompts({ ov, library, onJump }) {
  const rows = useMemo(() => {
    const winter = buildMediaManifest(ov, library).filter((e) => e.need !== 'inactive' && e.filename && !isSoundEntry(e)); // 27.0.1 · χωρίς ήχους
    const summer = buildMediaManifest(ov.summer || {}, library).filter((e) => e.need !== 'inactive' && e.filename && !isSoundEntry(e)).map((e) => ({ ...e, filename: summerName(e.filename), status: e.status === 'default' ? 'missing' : e.status }));
    const by = new Map();
    for (const [layer, list] of [['winter', winter], ['summer', summer]]) for (const e of list) {
      const p = promptOf(e.filename) || (noPrompt(e, layer) ? { file: NO_PROMPT, n: 0 } : null); if (!p) continue;
      const key = `${layer}:${p.file}`;
      const r = by.get(key) || { key, file: p.file, title: p.file === NO_PROMPT ? 'Χωρίς αριθμό prompt' : p.file, layer, total: 0, ok: 0, miss: [] }; r.total++;
      if (e.status === 'ok') r.ok++; else r.miss.push({ n: p.n, name: copyableName(e.filename), label: e.label });
      by.set(key, r);
    }
    return [...by.values()].filter((r) => r.total).sort((a, b) => (b.total - b.ok) - (a.total - a.ok) || a.file.localeCompare(b.file));
  }, [ov, library]);
  const done = rows.reduce((n, r) => n + r.ok, 0), all = rows.reduce((n, r) => n + r.total, 0);
  const save = (r) => { const txt = [`${r.title} · λείπουν ${r.miss.length} από ${r.total}`, '', ...r.miss.sort((a, b) => a.n - b.n).map((x) => `${x.n ? `#${x.n} · ` : ''}${x.name} · ${x.label}`)].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = `ΛΕΙΠΟΥΝ_${r.file === NO_PROMPT ? `ΧΩΡΙΣ_ΑΡΙΘΜΟ_${r.layer === 'summer' ? 'ΚΑΛΟΚΑΙΡΙ' : 'ΧΕΙΜΩΝΑΣ'}` : r.file}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  return <ComicPanel className="bg-card">
    <div className="font-heading text-xl text-primary">📋 Τι λείπει</div>
    <p className="mt-1 text-sm">Έφτιαξες <b className="text-[#7BE495]">{done}</b> · λείπουν <b className="text-[#FF8A80]">{all - done}</b> · σύνολο {all}</p>
    <div className="mt-3 grid gap-2">
      {rows.map((r) => <div key={r.key} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/40 px-3 py-2">
        <div className="min-w-0"><div className="truncate text-sm font-black">{r.layer === 'summer' ? '☀️' : '❄️'} {r.title}</div>
          <div className="mt-1 h-1.5 w-56 max-w-full rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-[#7BE495]" style={{ width: `${Math.round((r.ok / r.total) * 100)}%` }} /></div></div>
        <div className="flex items-center gap-2 text-xs"><span className={r.miss.length ? 'text-[#FF8A80]' : 'text-[#7BE495]'}>{r.ok}/{r.total}{r.miss.length ? ` · λείπουν ${r.miss.length}` : ' · ✓ όλες'}</span>
          {r.miss.length > 0 && <button type="button" className="a2-btn" onClick={() => save(r)}>⬇ Ποιες λείπουν</button>}
          <button type="button" className="a2-btn a2-btn--gold" onClick={() => onJump(r)}>→ Θέσεις</button></div>
      </div>)}
      {!rows.length && <p className="text-xs">Δεν βρέθηκαν αρχεία prompts.</p>}
    </div>
  </ComicPanel>;
}

// 25.0.2 · 🖼️ Οι φωτογραφίες μου: όλες όσες ανέβηκαν, μεγάλες, πρώτα οι πιο πρόσφατες· φίλτρα, πλήρης οθόνη με ← →,
// θέση / οθόνη / αριθμός prompt κάτω από κάθε μία, «Αντικατάσταση» (ανοίγει τη θέση της) και «Διαγραφή».
const DAY = 86400000;
const SCREEN_LABEL = { site: '🌐 Site', forms: '📝 Φόρμες', tablet: '📟 Tablet', mobile: '📱 Κινητό', tv: '📺 TV', memories: '💌 Αναμνήσεις', admin: '🔧 Admin' };
function MyPhotos({ ov, library, media365, onReplace, onRemove, busy }) {
  const [f, setF] = useState('all');
  const [open, setOpen] = useState(-1);
  const now = Date.now();
  const today = new Date().setHours(0, 0, 0, 0); // από τα μεσάνυχτα, όχι «τελευταίες 24 ώρες»
  const slots = useMemo(() => {
    const m = new Map();
    const add = (e, summer) => { if (!e.url || e.need === 'inactive') return; if (!m.has(e.url)) m.set(e.url, []); m.get(e.url).push({ ...e, summer, filename: summer ? summerName(e.filename || '') : e.filename }); };
    buildMediaManifest(ov, library).filter((e) => e.status === 'ok').forEach((e) => add(e, false));
    buildMediaManifest(ov.summer || {}, library).filter((e) => e.status === 'ok').forEach((e) => add(e, true));
    return m;
  }, [ov, library]);
  // Χωρίς θέση στον Χάρτη αλλά σε χρήση αλλού (Site, ήχος & εικόνα, περιεχόμενο, πρόγραμμα 365, ιστορικό, γκαλερί): να μη φαίνεται για σβήσιμο.
  const [extra, setExtra] = useState(null); // null = δεν φορτώθηκε ακόμα → τίποτα δεν γράφει «Χωρίς θέση»
  useEffect(() => {
    Promise.all([appApi.entities.AppSetting.filter({}, { limit: 500 }), appApi.entities.GameContent.filter({}, { limit: 1000 })])
      .then(([a, b]) => setExtra(JSON.stringify([(a.items || []).filter((x) => x.key !== 'media_overrides'), b.items || []]))).catch(() => {});
  }, [library.length]);
  const all = useMemo(() => {
    const rest = JSON.stringify({ ...ov, libraryCategories: undefined, libraryFocalPoints: undefined, librarySurfaces: undefined, extraPhotos: undefined });
    const waiting = new Set(ov.extraPhotos || []);
    return library.filter((x) => x.kind === 'image' && !/^(snap|look|public)-/.test(x.name)) /* όχι όσες έστειλαν παίκτριες & καλεσμένοι */ .map((x) => { const where = slots.get(x.url) || []; return { ...x, at: x.modified || 0, where, waiting: !where.length && waiting.has(x.url), elsewhere: !where.length && (!media365 || extra === null || media365.includes(x.url) || rest.includes(x.url) || extra.includes(x.url)) }; }).sort((a, b) => b.at - a.at);
  }, [ov, library, slots, media365, extra]);
  const FILTERS = [
    ['all', 'Όλες', () => true],
    ['winter', '❄️ Κανονικές', (x) => x.where.some((e) => !e.summer)],
    ['summer', '☀️ Καλοκαιρινές', (x) => x.where.some((e) => e.summer) || /summer/i.test(x.name)],
    ['today', 'Σήμερα', (x) => x.at >= today],
    ['week', 'Αυτή την εβδομάδα', (x) => now - x.at < 7 * DAY],
    ['none', '📺 Στην Αναμονή', (x) => x.waiting], // 25.0.3 · μόνο όσες φαίνονται πράγματι εκεί
  ];
  const list = all.filter(FILTERS.find(([id]) => id === f)[2]);
  const cur = open >= 0 ? list[open] : null;
  useEffect(() => {
    if (!cur) return undefined;
    const k = (e) => { if (e.key === 'Escape') setOpen(-1); if (e.key === 'ArrowRight') setOpen((i) => Math.min(list.length - 1, i + 1)); if (e.key === 'ArrowLeft') setOpen((i) => Math.max(0, i - 1)); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [cur, list.length]);
  const clean = (n) => String(n).replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '');
  const info = (x) => <div className="mt-1 space-y-0.5 text-[11px] leading-snug text-white/75">
    <div className="truncate font-mono text-[color:var(--pg-e8c26b,#E8C26B)]">{clean(x.name)}</div>
    {x.where.length ? x.where.slice(0, 3).map((e) => { const p = promptOf(e.filename); return <div key={e.id + String(e.summer)} className="truncate">{e.summer ? '☀️' : '❄️'} {e.label} · {(e.surfaces || []).map((s) => SCREEN_LABEL[s] || s).join(' ')}{p ? ` · #${p.n} ${p.file}` : ''}</div>; }) : x.waiting ? <div className="text-[#7BE495]">📺 Φαίνεται στην Αναμονή (TV & κινητά)</div> : x.elsewhere ? <div className="text-[#7BE495]">Σε χρήση αλλού (Site, 365, γκαλερί ή ιστορικό)</div> : <div className="text-[#FF9F0A]">Χωρίς θέση</div>}
    {x.where.length > 3 && <div>+{x.where.length - 3} ακόμα θέσεις</div>}
  </div>;
  return <><ComicPanel className="bg-card">
    <div className="font-heading text-xl text-primary">🖼️ Οι φωτογραφίες μου</div>
    <p className="mt-1 text-sm">Ανέβηκαν <b>{all.length}</b> · σήμερα <b className="text-[#7BE495]">{all.filter((x) => x.at >= today).length}</b></p>
    <div className="mt-3 flex flex-wrap gap-2">{FILTERS.map(([id, label, fn]) => <button key={id} type="button" className={`a2-btn${f === id ? ' a2-btn--gold' : ''}`} onClick={() => { setF(id); setOpen(-1); }}>{label} ({all.filter(fn).length})</button>)}</div>
    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {list.map((x, i) => <div key={x.url} className="overflow-hidden rounded-2xl border border-white/10 bg-black/40">
        <button type="button" className="block w-full bg-black" onClick={() => setOpen(i)}><img src={x.url} alt="" loading="lazy" className="block aspect-[4/3] w-full object-contain" /></button>
        <div className="p-2">{info(x)}</div>
      </div>)}
      {!list.length && <p className="text-xs">Καμία φωτογραφία εδώ.</p>}
    </div>
  </ComicPanel>
    {/* έξω από το πλαίσιο και πάνω από το μενού, όπως οι άλλες πλήρεις οθόνες */}
    {cur && <div role="dialog" aria-modal="true" aria-label="Προβολή φωτογραφίας" className="fixed inset-0 z-[200] flex flex-col bg-black/95 p-3 text-white">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-xs text-white/60">{open + 1}/{list.length}</span>
        {cur.where.length > 0 && <button type="button" className="a2-btn" disabled={busy} onClick={() => { const e = cur.where[0]; setOpen(-1); onReplace(e); }}>↺ Αντικατάσταση</button>}
        <button type="button" className="a2-btn" disabled={busy} onClick={() => { onRemove(cur); setOpen(-1); }}>🗑 Διαγραφή</button>
        <button type="button" className="a2-btn" onClick={() => setOpen(Math.max(0, open - 1))}>←</button>
        <button type="button" className="a2-btn" onClick={() => setOpen(Math.min(list.length - 1, open + 1))}>→</button>
        <button type="button" className="a2-btn a2-btn--gold" onClick={() => setOpen(-1)}>✕</button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center py-3"><img src={cur.url} alt="" className="max-h-full max-w-full object-contain" /></div>
      <div className="mx-auto w-full max-w-3xl">{info(cur)}</div>
    </div>}
  </>;
}

export default function AdminMedia() {
  const [rec, setRec] = useState(null);
  const [ov, setOv] = useState({});
  const [library, setLibrary] = useState([]);
  const [libReady, setLibReady] = useState(false); // 25.0.3
  const [libraryFilter, setLibraryFilter] = useState('all');
  const [libraryKindFilter, setLibraryKindFilter] = useState('all');
  const [librarySearch, setLibrarySearch] = useState('');
  const [film, setFilm] = useState(false); // 33.3.0
  // 33.3.0 · από την αναζήτηση του Admin: ανοίγει «Όλες οι θέσεις» φιλτραρισμένο στο αρχείο
  const [searchQ] = useState(() => { try { const v = sessionStorage.getItem('a2_media_q') || ''; sessionStorage.removeItem('a2_media_q'); return v; } catch { return ''; } });
  const [section, setSection] = useState('missing'); // 25.0.1 · πρώτα «📋 Τι λείπει»
  const [mediaMore, setMediaMore] = useState(false); // 25.0.0
  const [jump, setJump] = useState(''); // 25.0.1 · «📋 Τι λείπει» → θέσεις ενός αρχείου prompts
  const [jumpQ, setJumpQ] = useState(''); // 25.0.2 · «🖼️ Οι φωτογραφίες μου» → «Αντικατάσταση» ανοίγει τη θέση της // 29.2.0 · πρώτα «Ανά θέμα» (τι λείπει)
  useEffect(() => { if (searchQ) setSection('map'); }, [searchQ]); // 33.3.0
  const [surfaceFilter, setSurfaceFilter] = useState('all');
  const [fileLoadStatus, setFileLoadStatus] = useState({});
  const [libraryStatusFilter, setLibraryStatusFilter] = useState('all');
  // Κατηγορίες βιβλιοθήκης: μία ανά mode + Site + TV. Οι παλιές τιμές μεταφράζονται αυτόματα.
  const LIBRARY_CATEGORIES = [
    ...MEDIA_MODES.map((mode) => ({ id: mode.id, label: `${mode.icon || '🎮'} ${mode.name}` })),
    { id: 'site', label: '🌐 Site & φόρμες' },
    { id: 'tv', label: '📺 TV' },
    { id: 'uncategorized', label: 'Χωρίς κατηγορία' },
  ];
  const LEGACY_CATEGORY = { heist: 'arrest_heist', branding: 'site', pajama: 'uncategorized' };
  const categoryOf = (url) => {
    const raw = ov.libraryCategories?.[url] || 'uncategorized';
    const mapped = LEGACY_CATEGORY[raw] || raw;
    return LIBRARY_CATEGORIES.some((item) => item.id === mapped) ? mapped : 'uncategorized';
  };
  const showSurface = (...ids) => surfaceFilter === 'all' || ids.includes(surfaceFilter);
  const [busy, setBusy] = useState(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState(null);
  const target = useRef(null);
  const libraryOne = useRef(null);
  const directInputs = useRef({});

  const refreshLibrary = useCallback(async () => {
    try { setLibrary(await listMedia({ force: true })); setLibReady(true); } catch (e) { setMsg({ ok: false, text: e.message }); }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetchOverrides();
        setRec(r);
        setOv(r?.value || {});
      } catch { setMsg({ ok: false, text: 'Δεν φορτώθηκαν οι ρυθμίσεις.' }); }
      refreshLibrary();
    })();
  }, [refreshLibrary]);

  const save = async (next) => {
    const galleryIds = ['heistPhotos', 'pajamaPhotos', 'siteVideos'];
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => (k.startsWith('clearAll') ? !!v : (Array.isArray(v) ? (v.length > 0 || galleryIds.includes(k)) : v))));
    const record = rec?.id ? rec : await fetchOverrides();
    if (record?.id) {
      if (!rec?.id) setRec(record);
      await appApi.entities.AppSetting.update(record.id, { value: clean });
    }
    else setRec(await appApi.entities.AppSetting.create({ key: MEDIA_KEY, value: clean }));
    applyMediaOverrides(clean);
    setOv(clean);
  };

  // 25.1.0 · αλλάζει μόνο τα πεδία που πείραξες, πάνω στα πιο πρόσφατα (άλλη καρτέλα του Admin μπορεί να έσωσε κάτι στο μεταξύ).
  const saveChanged = async (next) => {
    const fresh = (await fetchOverrides())?.value || {};
    const merged = { ...fresh };
    for (const k of new Set([...Object.keys(ov), ...Object.keys(next)])) {
      if (JSON.stringify(next[k]) !== JSON.stringify(ov[k])) {
        if (next[k] === undefined) delete merged[k]; else merged[k] = next[k];
      }
    }
    await save(merged);
  };

  const [media365, setMedia365] = useState(null);
  useEffect(() => { request('POST', '/api/365', { op: 'media' }).then((l) => setMedia365(Array.isArray(l) ? l : null)).catch(() => {}); }, [library]);
  // 25.0.3 · Κάθε φωτογραφία που ανεβαίνει φαίνεται: όσες δεν είναι σε θέση που φαίνεται → Αναμονή (TV & κινητά).
  const [otherText, setOtherText] = useState(null);
  useEffect(() => {
    Promise.all([
      appApi.entities.AppSetting.filter({}, { limit: 500 }).then((r) => r.items || []),
      appApi.entities.GameContent?.filter?.({}, { limit: 1000 }).then((r) => r.items || []).catch(() => []) || [],
    ]).then(([settings, content]) => setOtherText(JSON.stringify([settings.filter((s) => s.key !== MEDIA_KEY), content]))).catch(() => {});
  }, [library.length]);
  useEffect(() => {
    if (!libReady || !rec?.id || otherText == null || !media365) return;
    const extra = extraPhotosOf(buildMediaManifest(ov, library), buildMediaManifest(ov.summer || {}, library), library, ov, otherText, media365);
    if (JSON.stringify(extra) === JSON.stringify(ov.extraPhotos || [])) return;
    saveChanged({ ...ov, extraPhotos: extra }).catch(() => {});
  }, [libReady, library, ov, rec?.id, otherText, media365]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (id, fn, okText = 'Αποθηκεύτηκε ✓') => {
    setBusy(id); setMsg(null);
    try { await fn(); setMsg({ ok: true, text: okText }); return true; }
    catch (e) { setMsg({ ok: false, text: e.message }); return false; }
    finally { setBusy(null); setProgress(0); }
  };

  const pick = (id, mode, ref, index, surface = surfaceFilter) => { target.current = { id, mode, index, surface }; ref.current?.click(); };

  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    const t = target.current;
    if (!files.length || !t || t.mode !== 'library') return;
    await run('library-upload', async () => {
      const urls = [];
      const failed = [];
      for (let i = 0; i < files.length; i++) {
        try {
          const uploaded = await uploadMedia(files[i], (p) => setProgress((i + p) / files.length));
          urls.push(uploaded.url);
        } catch (err) {
          failed.push(`${files[i].name}: ${err.message}`);
        }
      }
      if (urls.length) {
        const fresh = (await fetchOverrides())?.value || {};
        const librarySurfaces = { ...(fresh.librarySurfaces || {}) };
        for (const url of urls) if (t.surface && t.surface !== 'all' && t.surface !== 'preview') librarySurfaces[url] = t.surface;
        await save({ ...fresh, librarySurfaces });
        await refreshLibrary();
      }
      if (failed.length) throw new Error(`Ανέβηκαν ${urls.length}/${files.length}. Απέτυχαν: ${failed.join(' · ')}`);
    }, 'Τα αρχεία προστέθηκαν στην κεντρική βιβλιοθήκη ✓');
  };

  const reset = (id) => run(id, () => { const { [id]: _, ...rest } = ov; if (PHOTO_SPOT_IDS.includes(id) || IMAGE_SLOTS.some((slot) => slot.id === id)) return saveChanged({ ...rest, [id]: DEFAULTS[id], emptySlots: (ov.emptySlots || []).filter((slot) => slot !== id) }); if (MODE_COVER_SLOTS.some((slot) => slot.id === id)) return saveChanged({ ...rest, [id]: DEFAULTS[id], emptyModeCovers: (ov.emptyModeCovers || []).filter((slot) => slot !== id) }); return saveChanged(rest); }, 'Επαναφορά στο αρχικό ✓');
  const listOf = (id) => Array.isArray(ov[id]) ? ov[id] : ((id === 'siteVideos' && (ov.clearAllVideos || ov.clearAllMedia)) || ((id === 'heistPhotos' || id === 'pajamaPhotos') && (ov.clearAllPhotos || ov.clearAllMedia)) ? [] : (DEFAULTS[id] || []));
  const setList = (id, list) => run(id, () => saveChanged({ ...ov, [id]: list }));
  // 13.4.1 · Οι γκαλερί Heist/Pajama έχουν αριθμημένες θέσεις (heist_01…): μπορεί να υπάρχουν κενές ('') ανάμεσα.
  // Η μετακίνηση ανταλλάσσει με την επόμενη ΓΕΜΑΤΗ θέση και η αφαίρεση αδειάζει τη θέση χωρίς να μετακινεί τις υπόλοιπες.
  const numbered = (id) => id === 'heistPhotos' || id === 'pajamaPhotos';
  const move = (id, i, d) => {
    const l = [...listOf(id)];
    let j = i + d;
    while (j >= 0 && j < l.length && !l[j]) j += d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    setList(id, l);
  };
  const remove = (id, i) => setList(id, numbered(id) ? setGallerySlot(listOf(id), i, '') : listOf(id).filter((_, k) => k !== i));
  const firstFilled = (list) => list.findIndex(Boolean);
  const lastFilled = (list) => list.length - 1 - [...list].reverse().findIndex(Boolean);

  // 13.3.0 · Για κάθε αρχείο: σε ποιες θέσεις έχει μπει (ίδιος κατάλογος με τον Χάρτη media).
  const allSlots = React.useMemo(() => buildMediaManifest(ov, library), [ov, library]); // 24.1.0 · για το ζευγάρι Κινητό/TV στην Προβολή
  const slotsByUrl = React.useMemo(() => {
    const m = new Map();
    for (const e of allSlots) if (e.url && e.need !== 'inactive') { if (!m.has(e.url)) m.set(e.url, []); m.get(e.url).push(e); }
    return m;
  }, [allSlots]);
  // Φωτογραφίες των προγραμμάτων 365. Όσο δεν έχουν διαβαστεί, κανένα αρχείο δεν προτείνεται για σβήσιμο.
  const otherMedia = React.useMemo(() => ({ season: otherSeasonMedia(ov, section === 'summer' ? 'summer' : 'winter'), plans365: media365 || library.map((f) => f.url) }), [ov, section, media365, library]); // ό,τι δείχνει η άλλη εποχή δεν προτείνεται για σβήσιμο
  const [filePreview, setFilePreview] = useState(null);
  const isUsed = (url) => Object.entries(ov).some(([k, v]) => !['libraryCategories', 'libraryFocalPoints', 'librarySurfaces'].includes(k) && containsUrl(v, url)) || !media365 || media365.includes(url);
  const getFileSurfaces = (url) => {
    const found = new Set();
    const manual = ov.librarySurfaces?.[url];
    if (manual && SURFACES.some((s) => s.id === manual)) found.add(manual);
    for (const slot of PHOTO_SPOTS) if (containsUrl(ov[slot.id], url)) (slot.surfaces || []).forEach((s) => found.add(s));
    for (const slot of VIDEO_SLOTS) if (containsUrl(ov[slot.id], url)) (slot.surfaces || ['tv']).forEach((s) => found.add(s));
    for (const slot of IMAGE_SLOTS) if (containsUrl(ov[slot.id], url)) (slot.surfaces || []).forEach((s) => found.add(s));
    for (const slot of MODE_COVER_SLOTS) if (containsUrl(ov[slot.id], url)) (slot.surfaces || ['tablet', 'forms']).forEach((s) => found.add(s));
    for (const gallery of GALLERIES) if (containsUrl(ov[gallery.id], url)) (gallery.surfaces || ['site']).forEach((s) => found.add(s));
    for (const media of Object.values(ov.modeMedia || {})) {
      if (containsUrl(media.hero, url)) ['site', 'tablet'].forEach((s) => found.add(s));
      if (containsUrl(media.cover, url)) ['tablet', 'forms'].forEach((s) => found.add(s));
      if (containsUrl(media.sections, url)) found.add('tablet');
      if (containsUrl(media.gallery, url) || containsUrl(media.trailer, url)) found.add('site');
      if (containsUrl(media.intro, url)) found.add('tv');
    }
    return [...found];
  };
  const setLibrarySurface = (url, surface) => run(`surface-${url}`, () => {
    const librarySurfaces = { ...(ov.librarySurfaces || {}) };
    if (surface === 'auto') delete librarySurfaces[url]; else librarySurfaces[url] = surface;
    return saveChanged({ ...ov, librarySurfaces });
  }, 'Η κατηγορία εφαρμογής αποθηκεύτηκε ✓');
  const setLibraryCategory = (url, category) => run(`category-${url}`, () => saveChanged({ ...ov, libraryCategories: { ...(ov.libraryCategories || {}), [url]: category } }), 'Η κατηγορία αποθηκεύτηκε ✓');
  const setLibraryFocalPoint = (url, focalPoint) => run(`focal-${url}`, () => saveChanged({ ...ov, libraryFocalPoints: { ...(ov.libraryFocalPoints || {}), [url]: focalPoint } }), 'Το σημείο εστίασης αποθηκεύτηκε ✓');
  const uploadDirectToSlot = async (slotId, file, apply, successText = 'Το αρχείο ανέβηκε και συνδέθηκε απευθείας στο σημείο.') => {
    if (!file) return;
    await run(`direct-upload-${slotId}`, async () => {
      const uploaded = await uploadMedia(file, setProgress);
      if (!uploaded?.url) throw new Error('Ο server δεν επέστρεψε σύνδεσμο για το αρχείο.');
      const fresh = (await fetchOverrides())?.value || {};
      await save(apply(uploaded.url, fresh));
      await refreshLibrary();
    }, successText);
  };
  const directUploadControl = (slotId, accept, apply, label = 'Ανέβασμα αρχείου εδώ') => (
    <>
      <input ref={(element) => { directInputs.current[slotId] = element; }} type="file" accept={accept} hidden disabled={!!busy}
        onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; uploadDirectToSlot(slotId, file, apply); }} />
      <ComicButton size="sm" disabled={!!busy} onClick={() => directInputs.current[slotId]?.click()}>{label}</ComicButton>
    </>
  );


  const removeFile = (f) => {
    const used = isUsed(f.url);
    const q = used
      ? `Το «${f.name}» θα διαγραφεί οριστικά από το σύστημα και από ΟΛΑ τα σημεία όπου χρησιμοποιείται. Δεν θα παραμείνουν συνδέσεις. Συνέχεια;`
      : `Οριστική διαγραφή του «${f.name}» από το σύστημα; Συνέχεια;`;
    if (!window.confirm(q)) return;
    return run(f.name, async () => {
      const next = used ? (removeUrl(ov, f.url) || {}) : { ...ov };
      if (Array.isArray(next.gameMediaAssignments)) {
        next.gameMediaAssignments = next.gameMediaAssignments.filter((item) => item?.url !== f.url);
      }
      for (const key of ['libraryCategories', 'librarySurfaces', 'libraryFocalPoints']) {
        if (next[key]) { const values = { ...next[key] }; delete values[f.url]; next[key] = values; }
      }
      if (used || ['libraryCategories', 'librarySurfaces', 'libraryFocalPoints'].some((key) => ov[key]?.[f.url] !== undefined)) await saveChanged(next);

      const avResult = await appApi.entities.AppSetting.filter({ key: 'av_control_room_v1' }, { limit: 1 });
      const avRecord = avResult.items?.[0];
      if (avRecord?.id) {
        const avValue = avRecord.value || {};
        const metadata = { ...(avValue.metadata || {}) };
        delete metadata[f.url];
        const queue = (avValue.queue || []).filter((item) => item?.url !== f.url);
        const removedIndex = (avValue.queue || []).findIndex((item) => item?.url === f.url);
        let queueIndex = Number.isInteger(avValue.queueIndex) ? avValue.queueIndex : -1;
        if (removedIndex >= 0) {
          if (queueIndex === removedIndex) queueIndex = -1;
          else if (queueIndex > removedIndex) queueIndex -= 1;
        }
        await appApi.entities.AppSetting.update(avRecord.id, { value: { ...avValue, metadata, queue, queueIndex } });
      }

      const cueResult = await appApi.entities.ProductionCue.filter({ source: f.url }, { limit: 1000 });
      for (const cue of cueResult.items || []) {
        if (cue?.id) await appApi.entities.ProductionCue.update(cue.id, {
          active: false,
          source: '',
          mediaItemId: null,
          playbackCommand: 'stop',
          commandAt: Date.now(),
        });
      }

      await deleteMedia(f.name);
      await refreshLibrary();
    }, 'Το αρχείο διαγράφηκε οριστικά από παντού ✓');
  };


  // 13.0.0 · Διαγραφή όλων των αχρησιμοποίητων (δεν είναι σε καμία θέση/γκαλερί/Site).
  const removeUnused = (files) => {
    const total = files.reduce((s, f) => s + (f.size || 0), 0);
    if (!window.confirm(`Οριστική διαγραφή ${files.length} αρχείων που δεν χρησιμοποιούνται πουθενά (${mb(total)}); Συνέχεια;`)) return;
    return run('unused', async () => {
      for (const f of files) { try { await deleteMedia(f.name); } catch { /* συνεχίζει */ } }
      await refreshLibrary();
    }, `Σβήστηκαν ${files.length} αχρησιμοποίητα αρχεία · ελευθερώθηκαν ${mb(total)} ✓`);
  };

  // 32.7.1 · 🧹 Καθαρισμός για τις ΤΕΛΙΚΕΣ φωτογραφίες: σβήνει ΟΛΕΣ τις φωτογραφίες από τον server και αδειάζει ΟΛΕΣ τις θέσεις
  // (TV, Tablet, κινητά, Site, γκαλερί, Ντουλάπα δώρων, Αναμνήσεις). Ο χρήστης ζήτησε να φύγουν και της Ντουλάπας & των Αναμνήσεων.
  const clearForFinal = async () => {
    let wardrobe; let memories;
    try {
      wardrobe = await loadWardrobe(); // αν αποτύχει → σταματά (δεν σβήνει τίποτα)
      memories = await appApi.entities.SessionArchive.filter({}, { limit: 500 }).then((r) => r.items || []);
    } catch { return setMsg({ ok: false, text: 'Δεν φορτώθηκαν Ντουλάπα/Αναμνήσεις — δεν έγινε καθαρισμός.' }); }
    const photos = library.filter((f) => f.kind === 'image');
    const gifts = wardrobe.list.filter((g) => g.photo).length;
    const mem = memories.reduce((n, m) => n + (m.memoryPhotos || []).length, 0);
    if (!window.confirm(`🧹 ΚΑΘΑΡΙΣΜΟΣ ΓΙΑ ΤΙΣ ΤΕΛΙΚΕΣ ΦΩΤΟΓΡΑΦΙΕΣ\n\nΘα διαγραφούν οριστικά ΟΛΕΣ οι ${photos.length} φωτογραφίες από τον server (και οι selfie των παικτριών) και θα αδειάσουν ΟΛΕΣ οι θέσεις (TV, Tablet, κινητά, Site, γκαλερί), μαζί και ${gifts} της Ντουλάπας δώρων και ${mem} των Αναμνήσεων.\n\nΣυνέχεια;`)) return;
    if (!window.confirm('Τελευταία επιβεβαίωση: η διαγραφή ΔΕΝ αναιρείται. Σίγουρα;')) return;
    const cleared = await clearMedia('image', { force: true });
    if (!cleared) return; // αν απέτυχε το σβήσιμο, Ντουλάπα & Αναμνήσεις μένουν ως έχουν (το μήνυμα λάθους μένει)
    try {
      if (wardrobe.id && gifts) await saveWardrobe(wardrobe.id, wardrobe.list.map((g) => (g.photo ? { ...g, photo: '' } : g)));
      for (const m of memories.filter((x) => (x.memoryPhotos || []).length)) await appApi.entities.SessionArchive.update(m.id, { memoryPhotos: [] });
      setMsg({ ok: true, text: `🧹 Καθαρίστηκαν όλα: ${photos.length} φωτογραφίες, όλες οι θέσεις, Ντουλάπα (${gifts}) & Αναμνήσεις (${mem}) ✓` });
    } catch (e) { setMsg({ ok: false, text: `Οι φωτογραφίες σβήστηκαν, αλλά δεν άδειασαν Ντουλάπα/Αναμνήσεις: ${e.message}` }); }
  };

  const clearMedia = (kind, { force = false, keepUrls = null } = {}) => {
    const label = kind === 'image' ? 'Όλες τις φωτογραφίες' : kind === 'video' ? 'Όλα τα βίντεο' : kind === 'audio' ? 'Όλους τους ήχους' : 'Όλα τα πολυμέσα';
    if (!force && !window.confirm(`ΠΡΟΣΟΧΗ: Θα διαγραφούν οριστικά ${label} από τη βιβλιοθήκη και από ΟΛΑ τα σημεία χρήσης, μαζί και από την Αίθουσα ελέγχου ήχου & εικόνας. Συνέχεια;`)) return;
    return run(`clear-${kind}`, async () => {
      const deletedUrls = new Set(library.filter((file) => (kind === 'all' || file.kind === kind) && !keepUrls?.has(file.url)).map((file) => file.url));
      const pruneFileMap = (map = {}) => Object.fromEntries(Object.entries(map).filter(([url]) => !deletedUrls.has(url)));
      const nextModeMedia = Object.fromEntries(Object.entries(ov.modeMedia || {}).map(([modeId, media]) => [modeId, {
        ...media,
        ...(kind === 'image' || kind === 'all' ? {
          hero: '',
          cover: '',
          sections: (media.sections || []).map((item) => ({ ...item, image: '' })),
          gallery: [],
          cards: (media.cards || []).map((item) => ({ ...item, image: '' })),
        } : {}),
        ...(kind === 'video' || kind === 'all' ? { trailer: '', intro: '', sections: (media.sections || []).map((item) => (deletedUrls.has(item?.image) || kind === 'all' ? { ...item, image: '' } : item)) } : {}),
      }]));
      const next = {
        ...ov,
        modeMedia: nextModeMedia,
        ...(kind === 'video' || kind === 'all' ? {
          agent: undefined,
          ...Object.fromEntries(VIDEO_SLOTS.map(({ id }) => [id, undefined])),
          siteVideos: [],
          ...Object.fromEntries(PHOTO_SPOT_IDS.map((id) => [id, typeof ov[id] === 'string' && !isVideoFile(ov[id]) && kind === 'video' ? ov[id] : undefined])),
        } : {}),
        ...(kind === 'image' || kind === 'all' ? {
          ...Object.fromEntries(Object.keys(ART).map((id) => [id, undefined])),
          ...Object.fromEntries(MODE_COVER_SLOTS.map(({ id }) => [id, undefined])),
          emptyModeCovers: MODE_COVER_SLOTS.map(({ id }) => id),
          heistPhotos: [],
          pajamaPhotos: [],
          gameModePhotos: Object.fromEntries(Object.entries(ov.gameModePhotos || {}).map(([modeId, urls]) => [modeId, (urls || []).filter((url) => !deletedUrls.has(url))])),
          ...Object.fromEntries(PHOTO_SPOT_IDS.map((id) => [id, kind === 'image' && isVideoFile(ov[id]) ? ov[id] : undefined])),
          clearAllPhotos: true,
        } : {}),
        gameMediaAssignments: (ov.gameMediaAssignments || []).filter((item) => !deletedUrls.has(item?.url)),
        ...(kind === 'all' ? { clearAllPhotos: true, clearAllVideos: true, clearAllMedia: true, emptySlots: PHOTO_SPOT_IDS } : {}),
        ...(kind === 'video' ? { clearAllVideos: true } : {}),
        libraryCategories: pruneFileMap(ov.libraryCategories),
        librarySurfaces: pruneFileMap(ov.librarySurfaces),
        libraryFocalPoints: pruneFileMap(ov.libraryFocalPoints),
      };
      await saveChanged(next);

      const avResult = await appApi.entities.AppSetting.filter({ key: 'av_control_room_v1' }, { limit: 1 });
      const avRecord = avResult.items?.[0];
      if (avRecord?.id) {
        const avValue = avRecord.value || {};
        const oldQueue = avValue.queue || [];
        const queue = oldQueue.filter((item) => !deletedUrls.has(item?.url));
        const oldIndex = Number.isInteger(avValue.queueIndex) ? avValue.queueIndex : -1;
        const currentDeleted = oldIndex >= 0 && deletedUrls.has(oldQueue[oldIndex]?.url);
        const removedBefore = oldIndex >= 0 ? oldQueue.slice(0, oldIndex).filter((item) => deletedUrls.has(item?.url)).length : 0;
        const queueIndex = currentDeleted ? -1 : oldIndex < 0 ? -1 : oldIndex - removedBefore;
        const metadata = Object.fromEntries(Object.entries(avValue.metadata || {}).filter(([url]) => !deletedUrls.has(url)));
        await appApi.entities.AppSetting.update(avRecord.id, { value: { ...avValue, metadata, queue, queueIndex } });
      }

      await Promise.all([...deletedUrls].map(async (url) => {
        const cueResult = await appApi.entities.ProductionCue.filter({ source: url }, { limit: 1000 });
        await Promise.all((cueResult.items || []).filter((cue) => cue?.id).map((cue) => appApi.entities.ProductionCue.update(cue.id, {
          active: false,
          source: '',
          mediaItemId: null,
          playbackCommand: 'stop',
          commandAt: Date.now(),
        })));
      }));

      if (keepUrls) { // 32.7.0 · ένα-ένα, ώστε να μείνουν όσα κρατάμε
        for (const f of library.filter((x) => deletedUrls.has(x.url))) { try { await deleteMedia(f.name); } catch { /* συνεχίζει */ } }
      } else await deleteAllMedia(kind);
      await refreshLibrary();
    }, keepUrls ? `🧹 Καθαρίστηκε: σβήστηκαν οι φωτογραφίες και άδειασαν όλες οι θέσεις · έμειναν ${keepUrls.size} (Ντουλάπα & Αναμνήσεις) ✓` : `${label}: οριστική διαγραφή από παντού ολοκληρώθηκε ✓`);
  };

  const Progress = ({ id }) => busy === id ? (
    <div className="h-2 rounded bg-black/40 overflow-hidden mt-2">
      <div className="h-full bg-primary transition-all" style={{ width: `${Math.max(5, progress * 100)}%` }} />
    </div>
  ) : null;

  return (
    <div className="space-y-3">
      <ExperienceLibrary ov={ov} library={library} save={saveChanged} refresh={refreshLibrary}/>
      <input ref={libraryOne} type="file" accept={MEDIA_ACCEPT} hidden onChange={onFiles} />
      {/* 33.3.0 · ▶ Όλες οι φωτογραφίες μία-μία με τη σειρά της βραδιάς (❌ λείπει όπου δεν υπάρχει) */}
      <div className="flex justify-end"><button type="button" className="a2-btn a2-btn--gold" onClick={() => setFilm(true)}>▶ Δες την ταινία</button></div>
      {film && (() => { const w = manifestArt(buildMediaManifest(ov, library)); const sm = manifestArt(buildMediaManifest(ov.summer || {}, library).filter((e) => e.status === 'ok')); return <FilmPreview art={w} summerArt={(id) => sm(id) || w(id)} onClose={() => setFilm(false)} />; })()}{/* 25.0.1 · και η ταινία της Summer Edition */}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-6" role="tablist" aria-label="Ενότητες πολυμέσων">
        {[
          { id: 'mine', label: '🖼️ Οι φωτογραφίες μου', hint: 'Όλες όσες ανέβηκαν · πρώτα οι νέες · ❄️ & ☀️' }, // 25.0.2
          { id: 'missing', label: '📋 Τι λείπει', hint: 'Ανά αρχείο prompts · ❄️ & ☀️ · ποιες λείπουν' }, // 25.0.1
          { id: 'theme', label: '📸 Ανά θέμα', hint: 'Πρώτα όσα λείπουν · κινητό & TV · παλιές & νέες εκδόσεις' },
          { id: 'summer', label: '☀️ Καλοκαιρινές', hint: 'Summer Edition · εποχή · ανέβασμα «…_summer»' }, // 23.3.2
          { id: 'library', label: '🗂️ Αρχεία', hint: 'Όλα τα αρχεία του server · διαγραφή' },
          { id: 'more', label: '⋯ Περισσότερα', hint: 'Χάρτης πρόβας · Όλες οι θέσεις · Γκαλερί' }, // 25.0.0
          ...((mediaMore || ['review', 'map', 'galleries'].includes(section)) ? [
            { id: 'review', label: '🎬 Χάρτης πρόβας', hint: 'Σειρά βραδιάς · Τοίχος οθονών · έγκριση · prompts · zip' }, // 32.9.4
            { id: 'map', label: '🧭 Όλες οι θέσεις', hint: 'Ανέβασμα σε κάθε θέση · τι λείπει · πού φαίνεται' },
            { id: 'galleries', label: '📸 Γκαλερί', hint: 'Φωτογραφίες με σειρά' },
          ] : []),
        ].map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={section === item.id} onClick={() => { if (item.id === 'more') { setMediaMore(!mediaMore); return; } setJump(''); setJumpQ(''); setSection(item.id); if (item.id !== 'site') setSurfaceFilter('all'); }}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left sm:block ${section === item.id ? 'border-primary bg-primary/15' : 'border-border bg-secondary/40'}`}>
            <div className="text-sm font-black">{item.label}</div><div className="text-[11px] text-foreground/55 sm:mt-0.5">{item.hint}</div>
          </button>
        ))}
      </div>

      {section === 'mine' && <MyPhotos ov={ov} library={library} media365={media365} busy={!!busy} onRemove={removeFile} onReplace={(e) => { setJump(''); setJumpQ(e.filename || e.label || ''); setSection(e.summer ? 'summer' : 'map'); }} />}
      {section === 'missing' && <MissingByPrompts ov={ov} library={library} onJump={(r) => { setJump(r.file); setSection(r.layer === 'summer' ? 'summer' : 'map'); }} />}
      <React.Suspense fallback={<p className="a2-muted">Φόρτωση…</p>}>
      {section === 'review' && <MediaReview ov={ov} library={library} busy={!!busy} onSave={saveChanged} onRefresh={refreshLibrary} />}
      {section === 'theme' && <PhotoThemes ov={ov} library={library} busy={!!busy} onSave={saveChanged} onRefresh={refreshLibrary} />}
      </React.Suspense>

      {(section === 'map' || section === 'summer') && (
        <>
          <SeasonCard ov={ov} busy={!!busy} onSave={saveChanged} layer={section === 'summer' ? 'summer' : 'winter'} setLayer={(l) => { setJump(''); setJumpQ(''); setSection(l === 'summer' ? 'summer' : 'map'); }} total={allSlots.filter((e) => e.need !== 'inactive' && e.kind !== 'audio' && e.group !== 'sounds').length} />{/* 23.3.0 · Summer Edition */}
          {section === 'map' && <PenaltyPhotoApproval ov={ov} busy={!!busy} onSave={saveChanged} />}
          {section === 'summer' && <SummerCleanup ov={ov} library={library} media365={media365 || []} busy={!!busy || !media365} onSave={saveChanged} />}
          {section === 'summer'
            ? <AdminMediaMap key={`summer:${jump}:${jumpQ}`} initialPfile={jump} layer="summer" other={otherMedia} ov={ov.summer || {}} fullOv={ov} onSaveFull={saveChanged} library={library} busy={!!busy} onSave={(next) => saveChanged({ ...ov, summer: next })} onRefresh={refreshLibrary} initialQ={jumpQ || (jump ? '' : searchQ)} />
            : <AdminMediaMap key={`winter:${jump}:${jumpQ}`} initialPfile={jump} other={otherMedia} ov={ov} library={library} busy={!!busy} onSave={saveChanged} onRefresh={refreshLibrary} initialQ={jumpQ || (jump ? '' : searchQ)} />}
        </>
      )}

      {section === 'library' && (<>
      <ComicPanel className="bg-card">
        <div className="font-heading text-xl text-primary">🗂️ Βιβλιοθήκη πολυμέσων 3.0</div>
        <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); target.current = { id: 'library', mode: 'library', surface: surfaceFilter }; onFiles({ target: { files: [...(e.dataTransfer?.files || [])], value: '' } }); }} className={`mt-3 rounded-xl border-2 border-dashed p-5 text-center text-sm font-bold transition-colors ${dragging ? 'border-primary bg-primary/15' : 'border-border/70 bg-secondary/40'}`}>Σύρε εδώ πολλά αρχεία για ανέβασμα</div>
        <p className="text-xs font-body text-foreground/70 mt-1">
          Διαχείριση φωτογραφιών, γραφικών SVG και ήχων με κατηγορίες, αναζήτηση και προεπισκόπηση. Οι φωτογραφίες μικραίνουν αυτόματα.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <ComicButton size="sm" disabled={!!busy} onClick={clearForFinal}>🧹 Καθαρισμός για τις τελικές φωτογραφίες</ComicButton>
          <ComicButton size="sm" variant="dark" disabled={!!busy} onClick={() => clearMedia('image')}>🗑 Διαγραφή όλων των φωτογραφιών</ComicButton>
          <ComicButton size="sm" variant="dark" disabled={!!busy} onClick={() => clearMedia('all')}>🗑 Διαγραφή όλων των πολυμέσων</ComicButton>
        </div>
        <StorageUsage library={library} isUsed={isUsed} onRemove={removeFile} onRemoveUnused={removeUnused} busy={!!busy} />
        {msg && <div className={`mt-2 text-sm font-bold ${msg.ok ? 'text-green-400' : 'text-red-400'}`}>{msg.text}</div>}
      </ComicPanel>

      </>)}
      {section === 'galleries' && (
      <>
      {GALLERIES.filter((g) => !g.retired && g.kind !== 'video' && showSurface(...(g.surfaces || ['site']))).map((g) => {
        const video = g.kind === 'video';
        const list = listOf(g.id);
        const requiredCount = g.requiredCount || 0;
        return (
          <ComicPanel key={g.id} className="bg-card space-y-3">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div className="font-heading text-lg">{video ? '🎞️' : '📸'} {g.label.toUpperCase()} ({requiredCount ? `${list.filter(Boolean).length}/${requiredCount}` : list.filter(Boolean).length})</div>
                <div className="text-[11px] text-foreground/60">{g.where}</div>
              </div>
              {!requiredCount && (
                <div className="flex gap-2 flex-wrap">
                  {ov[g.id] && <ComicButton size="sm" variant="dark" disabled={!!busy} onClick={() => reset(g.id)}>↩︎ Αρχικά</ComicButton>}
                </div>
              )}
            </div>
            <Progress id={g.id} />
            {!requiredCount && directUploadControl(`gallery-${g.id}`, video ? VIDEO_ACCEPT : 'image/*', (url, base) => { const cur = Array.isArray(base[g.id]) ? base[g.id] : listOf(g.id); const hole = numbered(g.id) ? cur.findIndex((item) => !item) : -1; return { ...base, [g.id]: hole >= 0 ? setGallerySlot(cur, hole, url) : [...cur, url] }; }, video ? 'Ανέβασμα βίντεο εδώ' : 'Ανέβασμα εικόνας εδώ')}
            {requiredCount ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {Array.from({ length: requiredCount }, (_, index) => {
                  const src = list[index] || '';
                  const file = library.find((item) => item.url === src);
                  const canAdd = index === list.length;
                  return (
                    <div key={index} className="border-2 border-border/40 rounded-lg p-2 bg-secondary/40 space-y-2">
                      <div className="text-xs font-bold">{g.id === 'heistPhotos' ? `heist_${String(index + 1).padStart(2, '0')}.jpg` : `pajama_${String(index + 1).padStart(2, '0')}.jpg`}</div>
                      <Thumb src={src} className="w-full aspect-[4/3] rounded" />
                      <div className="text-[10px] text-foreground/60 break-all">{file?.name || (src ? 'Αρχείο συνδεδεμένο' : 'Δεν έχει συνδεθεί εικόνα')}</div>
                      {canAdd && directUploadControl(`required-gallery-${g.id}-${index}`, 'image/*', (url, base) => { const next = [...(Array.isArray(base[g.id]) ? base[g.id] : list)]; next[index] = url; return { ...base, [g.id]: next }; }, 'Ανέβασμα απευθείας εδώ')}
                      {src && <ComicButton size="sm" variant="dark" disabled={!!busy} onClick={() => remove(g.id, index)}>Αφαίρεση θέσης</ComicButton>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <>
                {!list.some(Boolean) && <div className="text-xs text-foreground/60">Δεν υπάρχει κανένα ακόμα.</div>}
                <div className={`grid gap-2 ${video ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'}`}>
                  {list.map((src, i) => !src ? null : (
                    <div key={`${src}-${i}`} className="border-2 border-border/40 rounded overflow-hidden bg-secondary/40">
                      {numbered(g.id) && <div className="bg-black/70 px-2 py-1 text-[11px] font-mono text-white/80">{g.id === 'heistPhotos' ? 'heist' : 'pajama'}_{String(i + 1).padStart(2, '0')}</div>}
                      <Thumb video={video} src={src} className={`w-full ${video ? 'aspect-video' : 'aspect-[4/5]'}`} />
                      <div className="grid grid-cols-3 text-white text-base bg-black/70">
                        <button disabled={!!busy || i === firstFilled(list)} onClick={() => move(g.id, i, -1)} className="py-2.5 disabled:opacity-30" aria-label="Πίσω">◀</button>
                        <button disabled={!!busy} onClick={() => remove(g.id, i)} className="py-2.5 text-red-400" aria-label="Αφαίρεση">🗑</button>
                        <button disabled={!!busy || i === lastFilled(list)} onClick={() => move(g.id, i, 1)} className="py-2.5 disabled:opacity-30" aria-label="Μπροστά">▶</button>
                      </div>
                      {video && (
                        <select aria-label={`Πού εμφανίζεται το βίντεο ${i + 1}`} value={ov.videoPlacements?.[src] || 'site'} disabled={!!busy}
                          onChange={(e) => { const placement = e.target.value; run(`placement-${i}`, () => saveChanged({ ...ov, videoPlacements: { ...(ov.videoPlacements || {}), [src]: placement } }), 'Η θέση του βίντεο αποθηκεύτηκε ✓'); }}
                          className="w-full bg-background px-2 py-2 text-[11px]">
                          <option value="site">📍 Αρχική Site</option>
                          {MEDIA_MODES.filter((mode) => mode.id === 'deal_movie').map((mode) => <option key={mode.id} value={mode.id}>📍 DEAL OF TEMPATIONS (Site + Tablet)</option>)}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </ComicPanel>
        );
      })}
      </>
      )}

      {section === 'library' && (<>

      {filePreview && <MediaSlotPreview url={filePreview.url} name={filePreview.name.replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '')} entries={slotsByUrl.get(filePreview.url) || []} all={allSlots} onClose={() => setFilePreview(null)} />}
      {surfaceFilter !== 'preview' && (
      <section className="space-y-3 rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4 text-[color:var(--pg-f5f1e8,#F5F1E8)] sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold">🗂️ Αρχεία <span className="font-normal text-white/50">· {library.length}</span></h3>
          <button type="button" disabled={!!busy} onClick={() => pick('library', 'library', libraryOne, undefined, surfaceFilter)} className="h-10 shrink-0 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 text-sm font-bold text-black">＋ Ανέβασμα</button>
        </div>
        <input type="search" value={librarySearch} onChange={(e) => setLibrarySearch(e.target.value)} placeholder="Αναζήτηση αρχείων…" className="h-11 w-full rounded-full border border-white/10 bg-black/40 px-4 text-sm" />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: 'all', label: 'Όλα' }, { id: 'image', label: '🖼️ Εικόνες' }, { id: 'audio', label: '🎵 Ήχοι' }].map((kind) => (
            <button key={kind.id} type="button" onClick={() => setLibraryKindFilter(kind.id)} aria-pressed={libraryKindFilter === kind.id}
              className={`h-9 shrink-0 rounded-full px-4 text-xs font-semibold ${libraryKindFilter === kind.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-[color:var(--pg-1c1820,#1c1820)] text-white/80'}`}>{kind.label}</button>
          ))}
          {[{ id: 'unused', label: 'Αχρησιμοποίητα' }, { id: 'broken', label: '⚠ Σφάλματα' }].map((item) => (
            <button key={item.id} type="button" onClick={() => setLibraryStatusFilter(libraryStatusFilter === item.id ? 'all' : item.id)} aria-pressed={libraryStatusFilter === item.id}
              className={`h-9 shrink-0 rounded-full px-4 text-xs font-semibold ${libraryStatusFilter === item.id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-[color:var(--pg-1c1820,#1c1820)] text-white/80'}`}>{item.label}</button>
          ))}
        </div>
        <select value={libraryFilter} onChange={(e) => setLibraryFilter(e.target.value)} aria-label="Ομάδα αρχείων" className="h-10 w-full rounded-full border border-white/10 bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm sm:w-72">
          <option value="all">Όλες οι ομάδες</option>
          {LIBRARY_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        {!library.length && <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-white/55">Δεν έχεις ανεβάσει ακόμα αρχεία.</div>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {library.filter((f) => (libraryKindFilter === 'all' || f.kind === libraryKindFilter || (libraryKindFilter === 'image' && f.kind === 'graphic')) && (libraryFilter === 'all' || categoryOf(f.url) === libraryFilter) && (surfaceFilter === 'all' || getFileSurfaces(f.url).includes(surfaceFilter)) && (libraryStatusFilter === 'all' || (libraryStatusFilter === 'unused' && !isUsed(f.url)) || (libraryStatusFilter === 'broken' && fileLoadStatus[f.url] === 'error')) && f.name.toLowerCase().includes(librarySearch.toLowerCase())).map((f) => {
            const status = fileLoadStatus[f.url] === 'error' ? { text: '⚠ Σφάλμα', cls: 'bg-[#FF453A]/20 text-[#FF8A80]' } : isUsed(f.url) ? { text: 'Σε χρήση', cls: 'bg-[#30D158]/15 text-[#7BE495]' } : { text: 'Αχρησιμοποίητο', cls: 'bg-white/10 text-white/60' };
            const kindLabel = f.kind === 'video' ? 'Βίντεο' : f.kind === 'audio' ? 'Ήχος' : f.kind === 'graphic' ? 'Γραφικό' : 'Εικόνα';
            return (
              <div key={f.name} className="admin-media-library-card overflow-hidden rounded-2xl bg-black/30">
                <button type="button" onClick={() => setFilePreview(f)} title="Προβολή: πού μπαίνει" aria-label={`Προβολή: ${f.name}`} className="relative block w-full">
                <span className="absolute bottom-1 right-1 z-[1] rounded-md bg-black/70 px-1.5 text-[11px]">🔍</span>
                <Thumb video={f.kind === 'video'} audio={f.kind === 'audio'} src={f.url} objectPosition={(ov.libraryFocalPoints?.[f.url] || '').split(' ').slice(0, 2).join(' ') || focalOf(f.url).pos} className="aspect-square w-full"
                  onLoad={() => setFileLoadStatus((v) => ({ ...v, [f.url]: 'ok' }))} onError={() => setFileLoadStatus((v) => ({ ...v, [f.url]: 'error' }))} />
                </button>
                <div className="space-y-1.5 p-2.5">
                  <div className="line-clamp-2 break-all text-xs font-semibold" title={f.name}>{f.name.replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '').replace(/^\d{10,}-/, '')}</div>
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="text-white/50">{kindLabel} · {mb(f.size)}</span>
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${status.cls}`}>{status.text}</span>
                  </div>
                  {(slotsByUrl.get(f.url) || []).length > 0 && (
                    <ul className="space-y-0.5 text-[10px] leading-snug text-[#7BE495]">
                      {slotsByUrl.get(f.url).slice(0, 3).map((e) => <li key={e.id} className="line-clamp-2">📍 {e.groupLabel.replace(/^\S+\s/, '')} · {e.label}</li>)}
                      {slotsByUrl.get(f.url).length > 3 && <li>+{slotsByUrl.get(f.url).length - 3} ακόμα</li>}
                    </ul>
                  )}
                  <details className="text-xs">
                    <summary className="cursor-pointer list-none py-1 text-[color:var(--pg-e8c26b,#E8C26B)]">Ρυθμίσεις ›</summary>
                    <div className="space-y-1.5 pt-1">
                      <select value={categoryOf(f.url)} disabled={!!busy} onChange={(e) => setLibraryCategory(f.url, e.target.value)} aria-label="Ομάδα αρχείου" className="h-9 w-full rounded-xl bg-[color:var(--pg-1c1820,#1c1820)] px-2 text-xs">
                        {LIBRARY_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                      <select value={ov.librarySurfaces?.[f.url] || 'auto'} disabled={!!busy} onChange={(e) => setLibrarySurface(f.url, e.target.value)} aria-label="Πού εμφανίζεται" className="h-9 w-full rounded-xl bg-[color:var(--pg-1c1820,#1c1820)] px-2 text-xs">
                        <option value="auto">Οθόνη: αυτόματα</option>
                        {SURFACES.map((surface) => <option key={surface.id} value={surface.id}>Οθόνη: {surface.label}</option>)}
                      </select>
                      {(f.kind === 'image' || f.kind === 'graphic') && (
                        <select value={FOCAL_OPTIONS.some((o) => o.v === (ov.libraryFocalPoints?.[f.url] || '')) ? (ov.libraryFocalPoints?.[f.url] || '') : ''} disabled={!!busy} onChange={(e) => setLibraryFocalPoint(f.url, e.target.value)} aria-label="Κάδρο φωτογραφίας" className="h-9 w-full rounded-xl bg-[color:var(--pg-1c1820,#1c1820)] px-2 text-xs">
                          {FOCAL_OPTIONS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
                        </select>
                      )}
                      <button type="button" disabled={!!busy} onClick={() => removeFile(f)} className="h-9 w-full rounded-xl bg-[#FF453A]/15 text-xs font-semibold text-[#FF8A80]">🗑 Διαγραφή αρχείου</button>
                    </div>
                  </details>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}
      </>)}
    </div>
  );
}
