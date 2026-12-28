import React, { useEffect, useMemo, useRef, useState } from 'react';
import { appApi, getToken } from '@/api/apiClient';
import { MEDIA_KEY, fetchOverrides, listMedia } from '@/lib/media';
import { auditLibrary } from '@/lib/auditLibrary';
import { buildMediaManifest } from '@/lib/mediaManifest';
import { safeFix, setTextFixes } from '@/lib/textFixes';
import { expectedShape } from '@/lib/mediaShape';
import { scenes } from './ScenePicker';
import { NAV_ITEMS, TOOLS } from '@/pages/Admin';

// 25.1.0 · 🩺 Έλεγχοι εφαρμογής: 1) Ορθογραφία (με έγκριση κάθε διόρθωσης) 2) Εμφάνιση κειμένων
// 3) Ποιότητα εικόνων 4) Κουμπιά & σύνδεσμοι. Δεν αλλάζει τίποτα μόνο του.
const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const box = 'rounded-2xl border border-white/10 bg-black/30 p-4 space-y-3';
const btn = 'a2-btn';
const gold = 'a2-btn a2-btn--gold';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function saveOv(patch) {
  const r = await fetchOverrides();
  const value = { ...(r?.value || {}), ...patch(r?.value || {}) };
  if (r?.id) await appApi.entities.AppSetting.update(r.id, { value });
  else await appApi.entities.AppSetting.create({ key: MEDIA_KEY, value });
  return value;
}

export default function AppChecks() {
  const [tab, setTab] = useState('spell');
  const T = [['spell', '🔤 Ορθογραφία'], ['text', '📐 Εμφάνιση κειμένων'], ['img', '🖼️ Ποιότητα εικόνων'], ['btn', '🔘 Κουμπιά & σύνδεσμοι']];
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2">{T.map(([id, l]) => <button key={id} type="button" className={tab === id ? gold : btn} onClick={() => setTab(id)}>{l}</button>)}</div>
    {tab === 'spell' && <Spell />}
    {tab === 'text' && <Pages mode="text" />}
    {tab === 'img' && <Images />}
    {tab === 'btn' && <Pages mode="btn" />}
  </div>;
}

// ---------- 1. Ορθογραφία ----------
const GREEK = /[\u0370-\u03FF\u1F00-\u1FFF]+/gu;
const isText = (s) => typeof s === 'string' && /[\u0370-\u03FF\u1F00-\u1FFF]/.test(s) && !/^(https?:|\/|data:)/.test(s);
function strings(v, out, seen = new WeakSet()) {
  if (typeof v === 'string') { if (isText(v)) out.push(v); return; }
  if (!v || typeof v !== 'object' || seen.has(v)) return;
  seen.add(v);
  for (const x of Array.isArray(v) ? v : Object.values(v)) strings(x, out, seen);
}
async function collectTexts() {
  const src = [];
  for (const r of auditLibrary()) { const a = []; strings(r.data, a); a.forEach((t) => src.push([r.label, t])); }
  const [settings, content] = await Promise.all([
    appApi.entities.AppSetting.filter({}, { limit: 500 }).then((r) => r.items || []).catch(() => []),
    appApi.entities.GameContent.filter({}, { limit: 1000 }).then((r) => r.items || []).catch(() => []),
  ]);
  for (const s of settings) { if (s.key === MEDIA_KEY) continue; const a = []; strings(s.value, a); a.forEach((t) => src.push([`Ρυθμίσεις · ${s.key}`, t])); }
  for (const c of content) { const a = []; strings(c.data, a); a.forEach((t) => src.push([`Περιεχόμενο · ${c.category}`, t])); }
  return src;
}
function Spell() {
  const [st, setSt] = useState(''); const [prog, setProg] = useState(0);
  const [found, setFound] = useState(null); const [ov, setOv] = useState({});
  const [pick, setPick] = useState({}); const [q, setQ] = useState(''); const [lim, setLim] = useState(40);
  const worker = useRef(null);
  useEffect(() => { fetchOverrides().then((r) => setOv(r?.value || {})).catch(() => {}); return () => worker.current?.terminate(); }, []);
  const fixes = ov.textFixes || {}; const ignore = useMemo(() => new Set(ov.textIgnore || []), [ov.textIgnore]);
  const run = async () => {
    setFound(null); setProg(0); setSt('Συλλογή κειμένων…');
    const src = await collectTexts();
    const words = new Map();
    for (const [label, t] of src) for (const w of t.match(GREEK) || []) {
      if (w.length < 3 || w === w.toLocaleUpperCase('el-GR')) continue; // τα κεφαλαία γράφονται χωρίς τόνο: το λεξικό τα έβγαζε όλα λάθος
      const e = words.get(w) || { n: 0, label, ctx: t };
      e.n += 1; words.set(w, e);
    }
    const list = [...words.keys()];
    setSt(`Φόρτωση λεξικού… (${list.length} λέξεις σε ${src.length} κείμενα)`);
    worker.current?.terminate();
    const wk = new Worker(new URL('../../lib/spellWorker.js', import.meta.url), { type: 'module' });
    worker.current = wk;
    const call = (msg) => new Promise((res, rej) => { wk.onmessage = (e) => (e.data.type === 'error' ? rej(new Error(e.data.error)) : res(e.data)); wk.postMessage(msg); });
    try {
      await call({ type: 'init', base: API || window.location.origin, token: getToken() });
      const bad = {};
      for (let i = 0; i < list.length; i += 300) {
        setSt('Έλεγχος λέξεων…'); setProg(Math.round((i / list.length) * 100));
        const r = await call({ type: 'check', id: i, words: list.slice(i, i + 300) });
        Object.assign(bad, r.out);
      }
      setProg(100);
      setFound(Object.entries(bad).map(([w, sug]) => ({ w, sug, ...words.get(w) })).sort((a, b) => b.n - a.n));
      setSt('');
    } catch (e) { setSt(e.message); }
  };
  const approve = async (w, to) => {
    if (!safeFix(w, to, fixes)) { setSt(`Η διόρθωση «${w}» → «${to}» δεν γίνεται: η σωστή γραφή δεν πρέπει να περιέχει ξανά την ίδια λέξη.`); return; }
    setSt('');
    const v = await saveOv((o) => ({ textFixes: { ...(o.textFixes || {}), [w]: to } }));
    setOv(v); setTextFixes(v.textFixes);
  };
  const skip = async (w) => setOv(await saveOv((o) => ({ textIgnore: [...new Set([...(o.textIgnore || []), w])] })));
  const undo = async (w) => { const v = await saveOv((o) => { const f = { ...(o.textFixes || {}) }; delete f[w]; return { textFixes: f }; }); setOv(v); setTextFixes(v.textFixes); };
  const rows = (found || []).filter((r) => !fixes[r.w] && !ignore.has(r.w) && (!q || r.w.includes(q) || r.ctx.includes(q)));
  const ctxOf = (r) => { const i = r.ctx.indexOf(r.w); return (i > 40 ? '…' : '') + r.ctx.slice(Math.max(0, i - 40), i + r.w.length + 40) + (i + r.w.length + 40 < r.ctx.length ? '…' : ''); };
  return <section className={box}>
    <p className="text-sm">Ελέγχει όλα τα κείμενα (κάρτες, δοκιμασίες, Site, φόρμες, ρυθμίσεις). Κάθε διόρθωση γίνεται μόνο όταν την εγκρίνεις και τότε ισχύει παντού (οθόνες, κινητά, Site και φωνή TV).</p>
    <button type="button" className={gold} onClick={run} disabled={!!st && !found}>{found ? 'Νέος έλεγχος' : 'Έλεγχος ορθογραφίας'}</button>
    {st && <p role="status">{st}{prog ? ` · ${prog}%` : ''}</p>}
    {found && <>
      <p role="status">Πιθανά λάθη: <b>{rows.length}</b> · εγκρίθηκαν {Object.keys(fixes).length} · αγνοήθηκαν {ignore.size}</p>
      <input className="ui-input" placeholder="Αναζήτηση λέξης…" value={q} onChange={(e) => { setQ(e.target.value); setLim(40); }} />
      <div className="space-y-2">{rows.slice(0, lim).map((r) => <div key={r.w} className="rounded-xl bg-white/5 p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2"><b className="text-[#FF8A80]">{r.w}</b><small className="opacity-70">{r.n}× · {r.label}</small></div>
        <div className="mt-1 opacity-80">{ctxOf(r)}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {r.sug.map((s) => <button key={s} type="button" className={pick[r.w] === s ? gold : btn} onClick={() => setPick({ ...pick, [r.w]: s })}>{s}</button>)}
          <input className="ui-input w-40" placeholder="ή γράψε τη σωστή" value={pick[r.w] && !r.sug.includes(pick[r.w]) ? pick[r.w] : ''} onChange={(e) => setPick({ ...pick, [r.w]: e.target.value })} />
          <button type="button" className={gold} disabled={!pick[r.w]?.trim()} onClick={() => approve(r.w, pick[r.w].trim())}>✓ Έγκριση</button>
          <button type="button" className={btn} onClick={() => skip(r.w)}>Είναι σωστό</button>
        </div>
      </div>)}</div>
      {rows.length > lim && <button type="button" className={btn} onClick={() => setLim(lim + 40)}>Άλλα 40</button>}
    </>}
    {Object.keys(fixes).length > 0 && <div className="space-y-1"><h4 className="font-bold">Εγκεκριμένες διορθώσεις</h4>{Object.entries(fixes).map(([a, b]) => <div key={a} className="flex items-center gap-2 text-sm" data-no-textfix=""><span className="line-through opacity-70">{a}</span> → <b>{b}</b><button type="button" className={btn} onClick={() => undo(a)}>Αναίρεση</button></div>)}</div>}
  </section>;
}

// ---------- 2 & 4. Σελίδες σε κρυφό παράθυρο: εμφάνιση κειμένων / κουμπιά ----------
const SKIPTAG = new Set(['SCRIPT', 'STYLE', 'SVG', 'PATH', 'IFRAME', 'VIDEO', 'IMG', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'CANVAS']);
const snip = (el) => (el.textContent || el.getAttribute?.('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 80);
function scanText(doc, win, fixed) {
  const out = []; const vw = win.innerWidth; const vh = win.innerHeight; const leaves = [];
  for (const el of doc.body.querySelectorAll('*')) {
    if (SKIPTAG.has(el.tagName.toUpperCase()) || el.closest('[aria-hidden="true"]')) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 1)) continue;
    const cs = win.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const t = snip(el);
    if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(cs.overflowX)) out.push(['✂️ Κομμένο οριζόντια', t]);
    else if (el.scrollHeight > el.clientHeight + 3 && /hidden|clip/.test(cs.overflowY)) out.push(['✂️ Κομμένο κάθετα', t]);
    if (fixed && (r.right > vw + 2 || r.left < -2 || r.bottom > vh + 2 || r.top < -2)) out.push(['📺 Βγαίνει έξω από την οθόνη', t]);
    if (leaves.length < 350) leaves.push([el, r, t]);
  }
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
    const [a, ra, ta] = leaves[i]; const [b, rb, tb] = leaves[j];
    if (a.contains(b) || b.contains(a)) continue;
    const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left); const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
    if (w <= 0 || h <= 0) continue;
    if (w * h > 0.25 * Math.min(ra.width * ra.height, rb.width * rb.height)) out.push(['🔀 Επικάλυψη κειμένων', `${ta} ⟷ ${tb}`]);
  }
  return out;
}
const ROUTES = (() => {
  const raw = Object.values(import.meta.glob('/src/App.jsx', { query: '?raw', import: 'default', eager: true }))[0] || '';
  return [...raw.matchAll(/path="([^"]+)"/g)].map((m) => m[1]).filter((p) => p !== '*').map((p) => new RegExp(`^${p.replace(/:[^/]+/g, '[^/]+')}/?$`));
})();
const HANDLERS = ['onClick', 'onPointerDown', 'onPointerUp', 'onMouseDown', 'onMouseUp', 'onTouchStart', 'onTouchEnd', 'onKeyDown', 'onChange'];
const propsOf = (el) => { const k = Object.keys(el).find((x) => x.startsWith('__reactProps$')); return k ? el[k] : null; };
const hasHandler = (el) => { for (let e = el, i = 0; e && i < 5; e = e.parentElement, i++) { const p = propsOf(e); if (p && HANDLERS.some((h) => typeof p[h] === 'function')) return true; } return false; };
function scanButtons(doc, win) {
  const out = [];
  for (const el of doc.querySelectorAll('button, [role="button"], a')) {
    const cs = win.getComputedStyle(el); const r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 2 || r.height < 2) continue;
    const t = snip(el) || el.getAttribute('title') || '(χωρίς κείμενο)';
    if (el.tagName === 'A') {
      const href = el.getAttribute('href');
      if (!href || href === '#') { if (!hasHandler(el)) out.push(['🔘 Σύνδεσμος χωρίς λειτουργία', t]); continue; }
      let u; try { u = new URL(href, win.location.href); } catch { out.push(['⚠️ Λάθος σύνδεσμος', `${t} · ${href}`]); continue; }
      if (u.origin === win.location.origin && !/^\/(api|media|assets|uploads)\//.test(u.pathname) && !/\.[a-z0-9]{2,5}$/i.test(u.pathname) && !ROUTES.some((re) => re.test(u.pathname))) out.push(['🚫 Οδηγεί σε σελίδα που δεν υπάρχει', `${t} · ${u.pathname}`]);
      continue;
    }
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    if (el.tagName === 'BUTTON' && (el.type === 'submit' || el.type === 'reset') && el.form) continue;
    if (el.closest('label, summary, details > summary')) continue;
    if (!hasHandler(el)) out.push(['🔘 Κουμπί που δεν κάνει τίποτα', t]);
  }
  return out;
}
const PAGES = () => {
  const p = [];
  for (const [path, label] of [['/site', 'Site'], ['/forms', 'Φόρμες'], ['/bachelorette', 'Bachelorette']]) { p.push({ group: 'Site & φόρμες', label: `${label} · υπολογιστής`, src: path, w: 1440, h: 900 }); p.push({ group: 'Site & φόρμες', label: `${label} · κινητό`, src: path, w: 390, h: 844 }); }
  scenes.forEach((s, i) => { for (const [scr, w, h] of [['tv', 1920, 1080], ['phone', 390, 844]]) p.push({ group: 'Σκηνές παιχνιδιού', label: `${s.title} · ${scr === 'tv' ? 'TV' : 'Κινητό'}`, src: `/admin/scene?scene=${i}&format=quick&act=0&result=-1&screen=${scr}&who=0&news=`, w, h, fixed: true }); });
  const ids = [...new Set([...NAV_ITEMS.flatMap((n) => (n.parts || [n]).map((x) => x.id)), ...TOOLS.map((t) => t.id)])].filter((id) => id !== 'checks');
  ids.forEach((id) => p.push({ group: 'Admin', label: `Admin · ${id}`, src: `/admin?tab=${id}`, w: 1440, h: 900, admin: id }));
  return p;
};
function Pages({ mode }) {
  const all = useMemo(PAGES, []);
  const groups = [...new Set(all.map((p) => p.group))].filter((g) => mode === 'btn' || g !== 'Admin');
  const [grp, setGrp] = useState(groups[0]);
  const [res, setRes] = useState([]); const [run, setRun] = useState(false); const [at, setAt] = useState(0);
  const stop = useRef(false); const frame = useRef(null);
  const list = all.filter((p) => p.group === grp);
  const go = async () => {
    stop.current = false; setRun(true); setRes([]);
    for (let i = 0; i < list.length && !stop.current; i++) {
      const p = list[i]; setAt(i + 1);
      const f = frame.current; f.style.width = `${p.w}px`; f.style.height = `${p.h}px`;
      await new Promise((ok) => { f.onload = ok; f.src = p.src; setTimeout(ok, 12000); });
      await wait(p.fixed ? 2600 : 1800);
      let found = [];
      try {
        const doc = f.contentDocument; const win = f.contentWindow;
        found = mode === 'text' ? scanText(doc, win, p.fixed) : scanButtons(doc, win);
        if (mode === 'btn' && p.admin && p.admin !== 'dashboard' && doc.querySelector('.a2-content .a2-launch')) found.unshift(['🚫 Η καρτέλα ανοίγει την αρχική αντί για τη δική της', p.admin]);
      } catch (e) { found = [['⚠️ Δεν διαβάστηκε η σελίδα', e.message]]; }
      const uniq = [...new Map(found.map((x) => [x.join('|'), x])).values()];
      if (uniq.length) setRes((r) => [...r, { p, found: uniq }]);
    }
    setRun(false); f0();
  };
  const f0 = () => { if (frame.current) frame.current.src = 'about:blank'; };
  const total = res.reduce((n, r) => n + r.found.length, 0);
  return <section className={box}>
    <p className="text-sm">{mode === 'text' ? 'Ανοίγει κάθε οθόνη στο πραγματικό της μέγεθος (TV 1920×1080, κινητό 390×844, υπολογιστής) και βρίσκει κομμένους τίτλους, επικαλύψεις και κείμενα που δεν χωράνε.' : 'Ανοίγει κάθε οθόνη και βρίσκει κουμπιά που δεν κάνουν τίποτα, συνδέσμους σε σελίδες που δεν υπάρχουν και καρτέλες του Admin που δεν ανοίγουν. Δεν πατά κανένα κουμπί.'}</p>
    <div className="flex flex-wrap gap-2">{groups.map((g) => <button key={g} type="button" disabled={run} className={grp === g ? gold : btn} onClick={() => { setGrp(g); setRes([]); }}>{g} ({all.filter((p) => p.group === g).length})</button>)}</div>
    <div className="flex flex-wrap gap-2">{!run ? <button type="button" className={gold} onClick={go}>▶ Έλεγχος · {list.length} οθόνες</button> : <button type="button" className={btn} onClick={() => { stop.current = true; }}>■ Διακοπή</button>}</div>
    {(run || at > 0) && <p role="status">{run ? `Οθόνη ${at}/${list.length} · ${list[at - 1]?.label || ''}` : `Τέλος · ${at}/${list.length} οθόνες`} · ευρήματα: <b>{total}</b></p>}
    <div className="max-h-[60vh] space-y-2 overflow-auto">{res.map((r) => <details key={r.p.src + r.p.w} className="rounded-xl bg-white/5 p-3 text-sm" open={res.length < 6}>
      <summary className="cursor-pointer font-bold">{r.p.label} · {r.found.length}</summary>
      <ul className="mt-2 space-y-1">{r.found.map((x, i) => <li key={i}><b>{x[0]}</b> · {x[1]}</li>)}</ul>
      <a className="mt-2 inline-block underline" href={r.p.src} target="_blank" rel="noreferrer">Άνοιγμα</a>
    </details>)}</div>
    {!run && at > 0 && !res.length && <p className="text-[#7BE495]">✓ Δεν βρέθηκε πρόβλημα.</p>}
    <div aria-hidden="true" style={{ position: 'fixed', left: -30000, top: 0, overflow: 'hidden', pointerEvents: 'none' }}><iframe ref={frame} title="Έλεγχος" data-dot-preview="1" style={{ border: 0, width: 1440, height: 900 }} /></div>
  </section>;
}

// ---------- 3. Ποιότητα εικόνων ----------
// Το σχήμα κάθε θέσης όπως το ξέρει και ο Χάρτης φωτογραφιών: 16:9, 4:3, 4:5 ή κάθετη 9:16 (θέση κινητού με δική της έκδοση TV).
const ratioOf = (e, list) => {
  const s = `${e.id} ${e.filename}`; const want = expectedShape(e, list);
  if (/_4x3/i.test(s)) return 4 / 3;
  if (/_4x5/i.test(s)) return 4 / 5;
  return want === 'wide' || /_tv\b|_tv\.|tv$/i.test(s) ? 16 / 9 : want === 'tall' ? 9 / 16 : 0;
};
const RATIO_NAME = (r) => (r === 4 / 3 ? '4:3' : r === 4 / 5 ? '4:5' : r > 1 ? '16:9' : '9:16');
function analyse(url) {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      const w = im.naturalWidth; const h = im.naturalHeight;
      const k = Math.min(1, 400 / Math.max(w, h)); const cw = Math.max(1, Math.round(w * k)); const ch = Math.max(1, Math.round(h * k));
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, cw, ch);
      const d = x.getImageData(0, 0, cw, ch).data; const g = new Float32Array(cw * ch);
      for (let i = 0; i < cw * ch; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      let s = 0; let s2 = 0; let n = 0;
      for (let yy = 1; yy < ch - 1; yy++) for (let xx = 1; xx < cw - 1; xx++) { const i = yy * cw + xx; const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - cw] - g[i + cw]; s += l; s2 += l * l; n++; }
      ok({ w, h, sharp: n ? s2 / n - (s / n) ** 2 : 0 });
    };
    im.onerror = () => ok(null);
    im.src = url;
  });
}
function Images() {
  const [res, setRes] = useState(null); const [st, setSt] = useState(''); const [only, setOnly] = useState(true);
  const run = async () => {
    setRes(null); setSt('Φόρτωση φωτογραφιών…');
    const [lib, r] = await Promise.all([listMedia({ force: true }), fetchOverrides()]);
    const ov = r?.value || {};
    const slot = new Map();
    for (const list of [buildMediaManifest(ov, lib), buildMediaManifest(ov.summer || {}, lib)]) for (const e of list) if (e.url && e.status === 'ok' && !slot.has(e.url)) slot.set(e.url, { ...e, want: ratioOf(e, list) });
    const waiting = new Set(ov.extraPhotos || []);
    const imgs = lib.filter((f) => f.kind === 'image');
    const out = [];
    for (let i = 0; i < imgs.length; i += 3) {
      setSt(`Έλεγχος ${Math.min(i + 3, imgs.length)}/${imgs.length}…`);
      const part = await Promise.all(imgs.slice(i, i + 3).map(async (f) => {
        const a = await analyse(f.url); const e = slot.get(f.url); const issues = [];
        if (!a) return { f, e, waiting: waiting.has(f.url), issues: ['⚠️ Δεν ανοίγει'] };
        const want = e?.want || 0; const real = a.w / a.h;
        if (a.sharp < 60) issues.push(`🌫️ Θολή (${Math.round(a.sharp)})`);
        if (want && Math.abs(real - want) / want > 0.08) issues.push(`📐 Λάθος αναλογία: ${a.w}×${a.h}, η θέση θέλει ${RATIO_NAME(want)} — θα κοπεί ή θα παραμορφωθεί`);
        const minLong = want > 1 ? 1280 : want ? 1280 : 1000;
        if (Math.max(a.w, a.h) < minLong) issues.push(`🔍 Χαμηλή ανάλυση: ${a.w}×${a.h} (ελάχιστο ${want > 1 ? '1280×720' : want ? '720×1280' : '1000px'})`);
        return { f, e, a, waiting: waiting.has(f.url), issues };
      }));
      out.push(...part);
    }
    setRes(out); setSt('');
  };
  const rows = (res || []).filter((r) => !only || r.issues.length);
  return <section className={box}>
    <p className="text-sm">Ελέγχει κάθε φωτογραφία που έχεις ανεβάσει: θολή, λάθος αναλογία για τη θέση της (παραμόρφωση/κόψιμο) ή χαμηλή ανάλυση.</p>
    <button type="button" className={gold} onClick={run} disabled={!!st}>Έλεγχος εικόνων</button>
    {st && <p role="status">{st}</p>}
    {res && <><p role="status">{res.length} φωτογραφίες · με πρόβλημα: <b>{res.filter((r) => r.issues.length).length}</b></p>
      <label className="text-sm"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Μόνο όσες έχουν πρόβλημα</label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{rows.map((r) => <div key={r.f.url} className="overflow-hidden rounded-xl border border-white/10 bg-black/40 text-[11px]">
        <a href={r.f.url} target="_blank" rel="noreferrer"><img src={r.f.url} alt="" loading="lazy" className="block aspect-[4/3] w-full bg-black object-contain" /></a>
        <div className="space-y-0.5 p-2"><div className="truncate font-mono text-[#E8C26B]">{String(r.f.name).replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '')}</div>
          <div className="truncate opacity-75">{r.e ? r.e.label : r.waiting ? 'Χωρίς θέση · Αναμονή' : 'Χωρίς θέση στον Χάρτη'}{r.a ? ` · ${r.a.w}×${r.a.h}` : ''}</div>
          {r.issues.length ? r.issues.map((x) => <div key={x} className="text-[#FF9F0A]">{x}</div>) : <div className="text-[#7BE495]">✓ Εντάξει</div>}</div>
      </div>)}</div></>}
  </section>;
}
