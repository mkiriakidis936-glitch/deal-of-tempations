import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildMediaManifest } from '@/lib/mediaManifest';
import { setEntryValue } from '@/components/admin/AdminMediaMap';
import { uploadMedia, downloadNamedMedia } from '@/lib/media';
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from '@/lib/mediaKind';
import { buildThemes, withHistory } from '@/lib/photoThemes';
import { coverStyle } from '@/lib/photoFit';

// 32.9.4 · «🎬 Χάρτης πρόβας & έλεγχος»: όλες οι φωτογραφίες με τη σειρά της βραδιάς (ανά ενότητα),
// πρόοδος ανά ενότητα, «Τοίχος οθονών» στα πραγματικά κάδρα, ✓ Εγκρίθηκε, prompt για ό,τι λείπει,
// διπλότυπα και ⬇ όλα τα media σε zip με τα σωστά ονόματα.

// Η σειρά της βραδιάς (ανά ενότητα). Ό,τι δεν είναι εδώ μπαίνει στο τέλος.
export const NIGHT_ORDER = [
  'Ταυτότητα, Site & φόρμες', '🆕 v21', '🎬 Στούντιο', '🖼️ Φόντα οθονών', '🎬 Πράξεις', '🌍 Σκηνικά ηπείρων', '🗺️ Χάρτης & εικονίδια',
  '🗺️ Ήπειρος 1', '🗺️ Ήπειρος 2', '🗺️ Ήπειρος 3', '🗺️ Ήπειρος 4', '🗺️ Ήπειρος 5',
  '💅 Χρώμα νυχιών', '👠 Παπούτσια', '⛓️ Γύροι & δοκιμασίες', '🎡 Ποινές τροχού', '🎲 Παιχνίδια & Γεγονότα', '🎴 Κάρτες παιχνιδιού', 'Φάση',
  '👥 Ομαδικές & Μυστικό Κουτί', '🎮 Release 2.0 & 3.0', '🎬 DEAL OF TEMPATIONS', '🎰 Slot Arena', '💎 VIP',
  '👰 Bachelorette — Site & Φόρμες', '👰 Bachelorette — Ξεκίνημα', '👰 Bachelorette — Πράξη 1', '👰 Bachelorette — Τράπουλα', '👰 Bachelorette — 5 Παιχνίδια',
  '👰 Bachelorette — Κάρτες & Στιγμές', '👰 Bachelorette — Πράξη 2', '👰 Bachelorette — Τροχός Ποινών', '👰 Bachelorette — Ανακρίσεις 18+',
  '👰 Bachelorette — Κρυμμένος Θησαυρός', '👰 Bachelorette — Κλέφτες & Αστυνόμοι', '👰 Bachelorette — Πράξη 3', '👰 Bachelorette — Karaoke & Σαγιονάρες',
  '👰 Bachelorette — Glam Party 18+', '👰 Bachelorette — Βραδινές Σκηνές', '👰 Bachelorette — Πράξη 4', '👰 Bachelorette — Σκηνή TV', '👰 Bachelorette — Φινάλε',
  '🎬 Βίντεο 4.0', // 33.1.1 · και τα 10 βίντεο εδώ, ώστε να μετράνε ίδια με το «Όλες οι θέσεις»
];
export const nightRank = (group = '') => { const i = NIGHT_ORDER.findIndex((g) => group === g || group.startsWith(g)); return i < 0 ? NIGHT_ORDER.length : i; };
export const approvedKey = (url = '') => String(url).split('?')[0];
const thumb = (url) => url; // 33.1.3 · πάντα το αρχικό αρχείο

// Θέματα (κινητό + TV) με τη σειρά της βραδιάς.
export function reviewThemes(entries) {
  // 33.1.1 · + τα 10 «Βίντεο 4.0» (μόνο TV): ίδια μέτρηση με το «🧭 Όλες οι θέσεις»
  const vids = entries.filter((e) => e.kind === 'video' && /^tv4_/.test(e.filename || '')).map((e, i) => ({ key: `vid::${e.id}`, group: '🎬 Βίντεο 4.0', title: e.label, tv: e, phone: null, order: i }));
  return [...buildThemes(entries), ...vids].sort((a, b) => nightRank(a.group) - nightRank(b.group) || a.order - b.order);
}
// URL που υπάρχουν σε περισσότερες από μία θέσεις.
export function duplicateUrls(entries) {
  const n = new Map();
  for (const e of entries) if (e.url && e.status === 'ok' && e.url.startsWith('/media/')) n.set(approvedKey(e.url), (n.get(approvedKey(e.url)) || 0) + 1);
  return new Set([...n].filter(([, c]) => c > 1).map(([u]) => u));
}
// Τα αρχεία για το zip: μόνο ανεβασμένα, με το όνομα της θέσης.
export const zipList = (entries) => entries.filter((e) => e.url && e.status === 'ok' && e.url.startsWith('/media/') && e.filename).map((e) => ({ url: approvedKey(e.url), name: e.filename }));

function Frame({ e, tv, approved, dup, onApprove, onUpload, busy, prompt, wall }) {
  const input = useRef(null);
  const [copied, setCopied] = useState(false);
  if (!e) return <div className="flex items-center justify-center rounded-xl border border-dashed border-border/40 p-2 text-[11px] text-foreground/40">— χωρίς {tv ? 'TV' : 'κινητό'} —</div>;
  const broken = e.status === 'broken'; // 33.1.3 · η θέση δείχνει αρχείο που δεν υπάρχει πια στον server
  const url = e.url && e.status !== 'missing' && !broken ? e.url : '';
  const ok = url && approved.has(approvedKey(url));
  const copy = async () => { try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* αγνόησε */ } };
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <b className="text-foreground/70">{tv ? '📺 TV 16:9' : '📱 Κινητό'}</b>
        <span className={url ? (e.status === 'default' ? 'text-yellow-300' : 'text-green-400') : 'text-red-400'}>{url ? (e.status === 'default' ? '◐ Ενσωματωμένη' : '✓') : broken ? '⚠ Σβήστηκε — ξανανέβασέ τη' : '✕ Λείπει'}</span>
      </div>
      <button type="button" disabled={busy} onClick={() => input.current?.click()} title={url ? 'Πάτα για αλλαγή' : 'Πάτα για ανέβασμα'}
        className={`relative block w-full overflow-hidden rounded-xl border bg-black/50 ${tv ? 'aspect-video' : 'aspect-[4/5]'} ${url ? (ok ? 'border-green-500' : 'border-border') : 'border-dashed border-red-500/60'}`}>
        {url && e.kind === 'video' ? <video src={`${url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
          : url ? <img src={thumb(url)} alt="" loading="lazy" className="h-full w-full object-cover" style={coverStyle(url, e.filename)} />
          : <span className="absolute inset-0 flex flex-col items-center justify-center text-xs font-bold text-red-300"><span className="text-2xl">＋</span>Ανέβασμα</span>}
        {wall && url && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pb-1.5 pt-6 text-left text-[11px] font-black leading-tight text-white">{e.label}</span>}
        {dup && <span className="absolute left-1 top-1 rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-black">⧉ Διπλότυπη</span>}
        {busy && <span className="absolute inset-0 flex items-center justify-center bg-black/70 text-xs font-black">Ανέβασμα…</span>}
      </button>
      {url && <button type="button" disabled={busy} onClick={() => onApprove(url)} className={`w-full rounded-lg px-2 py-1 text-[11px] font-black ${ok ? 'bg-green-500 text-black' : 'border border-border'}`}>{ok ? '✓ Εγκρίθηκε' : 'Έγκριση'}</button>}
      {!url && prompt && <button type="button" onClick={copy} className="w-full rounded-lg bg-primary px-2 py-1 text-[11px] font-black text-black">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή prompt'}</button>}
      {!url && !wall && prompt && <details className="text-[10px] text-foreground/60"><summary className="cursor-pointer">Prompt</summary><p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap">{prompt}</p></details>}
      <div className="truncate font-mono text-[9px] text-foreground/45" title={e.filename}>{e.filename}</div>
      <input ref={input} type="file" accept={e.kind === 'video' ? VIDEO_ACCEPT : IMAGE_ACCEPT} hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) onUpload(e, f); }} />
    </div>
  );
}

export default function MediaReview({ ov = {}, library = [], busy = false, onSave, onRefresh }) {
  const [view, setView] = useState('map'); // map | wall
  const [filter, setFilter] = useState('all'); // all | missing | unseen | dup
  const [group, setGroup] = useState('all');
  const [busyId, setBusyId] = useState('');
  const [msg, setMsg] = useState(null);
  const [prompts, setPrompts] = useState({});
  const [zipping, setZipping] = useState(false);
  useEffect(() => { import('@/data/mediaPrompts.json').then((m) => setPrompts(m.default || m)).catch(() => {}); }, []);

  const entries = useMemo(() => buildMediaManifest(ov, library), [ov, library]);
  const themes = useMemo(() => reviewThemes(entries), [entries]);
  const dups = useMemo(() => duplicateUrls(entries), [entries]);
  const approved = useMemo(() => new Set(Array.isArray(ov.photoOk) ? ov.photoOk : []), [ov.photoOk]);
  const slotsOf = (t) => [t.phone, t.tv].filter(Boolean);
  const has = (e) => e && e.url && e.status !== 'missing' && e.status !== 'broken';
  const promptOf = (e) => (e ? prompts[String(e.filename || '').replace(/\.(jpe?g|png|mp4)$/i, '')] || '' : '');

  const groups = [...new Set(themes.map((t) => t.group))];
  const progress = groups.map((g) => { const s = themes.filter((t) => t.group === g).flatMap(slotsOf); return { g, ok: s.filter(has).length, seen: s.filter((e) => has(e) && approved.has(approvedKey(e.url))).length, total: s.length }; });
  const all = themes.flatMap(slotsOf);
  const total = { ok: all.filter(has).length, seen: all.filter((e) => has(e) && approved.has(approvedKey(e.url))).length, total: all.length };

  const pass = (t) => {
    const s = slotsOf(t);
    if (filter === 'missing') return s.some((e) => !has(e));
    if (filter === 'unseen') return s.some((e) => has(e) && !approved.has(approvedKey(e.url)));
    if (filter === 'dup') return s.some((e) => has(e) && dups.has(approvedKey(e.url)));
    return true;
  };
  const shown = themes.filter((t) => (group === 'all' || t.group === group) && pass(t));

  const save = async (next, ok) => { try { await onSave(next); if (ok) setMsg({ ok: true, text: ok }); } catch (err) { setMsg({ ok: false, text: err.message || 'Δεν αποθηκεύτηκε.' }); } };
  const onApprove = async (url) => {
    const next = new Set(approved); const k = approvedKey(url);
    if (next.has(k)) next.delete(k); else next.add(k);
    setBusyId(`ok:${k}`);
    try { await save({ ...ov, photoOk: [...next] }); } finally { setBusyId(''); }
  };
  const onUpload = async (e, file) => {
    setBusyId(e.id); setMsg(null);
    try {
      // Βίντεο 4.0: ανεβαίνει με το όνομα της θέσης (tv4_…), αλλιώς ο server δεν το κρατά
      const named = e.kind === 'video' ? new File([file], e.filename.replace(/\.[a-z0-9]+$/i, '') + (file.name.match(/\.[a-z0-9]+$/i)?.[0] || '.mp4'), { type: file.type }) : file;
      const up = await uploadMedia(named);
      if (!up?.url) throw new Error('Ο server δεν επέστρεψε σύνδεσμο.');
      await save(setEntryValue(withHistory(ov, e, up.url), e, up.url), 'Αποθηκεύτηκε ✓');
      onRefresh?.();
    } catch (err) { setMsg({ ok: false, text: err.message || 'Το ανέβασμα απέτυχε.' }); } finally { setBusyId(''); }
  };
  const downloadZip = async () => {
    setZipping(true); setMsg(null);
    try {
      const blob = await downloadNamedMedia(zipList(entries));
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'DEAL_OF_TEMPATIONS_MEDIA.zip'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (err) { setMsg({ ok: false, text: err.message || 'Το zip απέτυχε.' }); } finally { setZipping(false); }
  };

  const Bar = ({ ok, seen, total: t }) => (
    <div className="h-1.5 w-full overflow-hidden rounded bg-black/40">
      <div className="h-full bg-green-500" style={{ width: `${t ? (seen / t) * 100 : 0}%`, float: 'left' }} />
      <div className="h-full bg-primary" style={{ width: `${t ? ((ok - seen) / t) * 100 : 0}%`, float: 'left' }} />
    </div>
  );

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-lg font-black">🎬 Χάρτης πρόβας & έλεγχος φωτογραφιών</div>
          <div className="text-xs text-foreground/60">Με τη σειρά της βραδιάς · TV 16:9 και κινητό δίπλα-δίπλα · ✓ ανέβηκε {total.ok}/{total.total} · ✓ εγκρίθηκαν {total.seen}</div>
        </div>
        <button type="button" disabled={zipping || busy} onClick={downloadZip} className="rounded-xl border border-border px-3 py-2 text-xs font-black disabled:opacity-50">{zipping ? 'Ετοιμάζεται…' : '⬇ Όλα τα media σε zip'}</button>
      </div>
      <Bar {...total} />

      <div className="flex flex-wrap gap-1.5">
        {[['map', '📋 Χάρτης πρόβας'], ['wall', '🖼️ Τοίχος οθονών']].map(([id, l]) => (
          <button key={id} type="button" onClick={() => setView(id)} className={`rounded-lg px-3 py-1.5 text-xs font-black ${view === id ? 'bg-primary text-black' : 'border border-border'}`}>{l}</button>
        ))}
        <span className="mx-1 border-l border-border" />
        {[['all', 'Όλα'], ['missing', '✕ Λείπουν'], ['unseen', '👁 Δεν έχω δει'], ['dup', `⧉ Διπλότυπα (${dups.size})`]].map(([id, l]) => (
          <button key={id} type="button" onClick={() => setFilter(id)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filter === id ? 'bg-secondary ring-1 ring-primary' : 'border border-border'}`}>{l}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {progress.map((p) => (
          <button key={p.g} type="button" onClick={() => setGroup(group === p.g ? 'all' : p.g)} className={`rounded-xl px-2.5 py-1.5 text-left ${group === p.g ? 'bg-primary/15 ring-1 ring-primary' : 'bg-secondary/40'}`}>
            <div className="flex justify-between gap-2 text-[11px]"><span className="truncate font-bold">{p.g}</span><span className={p.ok === p.total ? 'text-green-400' : 'text-foreground/60'}>{p.ok}/{p.total}</span></div>
            <Bar {...p} />
          </button>
        ))}
      </div>

      {msg && <div className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? 'bg-green-500/15 text-green-300' : 'bg-red-500/15 text-red-300'}`}>{msg.text}</div>}

      {view === 'map' ? (
        <div className="space-y-2">
          {shown.map((t, i) => (
            <div key={t.key}>
              {(i === 0 || shown[i - 1].group !== t.group) && <div className="mt-3 text-xs font-black uppercase tracking-wide text-primary">{t.group}</div>}
              <div className="grid grid-cols-[1fr_minmax(0,9rem)_minmax(0,14rem)] items-start gap-3 rounded-2xl bg-secondary/30 p-2.5">
                <div className="min-w-0">
                  <div className="font-bold">{t.title}</div>
                  <div className="text-[11px] text-foreground/60">{t.tv?.where || t.phone?.where || ''}</div>
                </div>
                {[t.phone, t.tv].map((e, k) => (
                  <Frame key={k} e={e} tv={k === 1} approved={approved} dup={has(e) && dups.has(approvedKey(e.url))} onApprove={onApprove} onUpload={onUpload} busy={!!busyId || busy} prompt={promptOf(e)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {shown.flatMap((t) => [t.tv, t.phone].filter(Boolean).map((e) => (
            <Frame key={e.id} wall e={e} tv={e === t.tv} approved={approved} dup={has(e) && dups.has(approvedKey(e.url))} onApprove={onApprove} onUpload={onUpload} busy={!!busyId || busy} prompt={promptOf(e)} />
          )))}
        </div>
      )}
      {!shown.length && <div className="py-6 text-center text-sm text-foreground/50">Τίποτα σε αυτό το φίλτρο.</div>}
    </section>
  );
}
