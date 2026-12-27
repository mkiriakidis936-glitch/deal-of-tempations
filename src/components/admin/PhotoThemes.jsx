import React, { useEffect, useMemo, useRef, useState } from 'react';
import { shownName } from '@/lib/mediaShape'; // 25.0.1
import { buildMediaManifest, SURFACE_LABELS } from '@/lib/mediaManifest';
import { setEntryValue } from '@/components/admin/AdminMediaMap';
import { uploadMedia } from '@/lib/media';
import { IMAGE_ACCEPT } from '@/lib/mediaKind';
import { ALL_V21_PHOTOS, PHOTO_ALIAS } from '@/data/modes/v21Media';
import { MODE_MEDIA } from '@/data/brandArt';
import { sectionUrl } from '@/components/admin2/photoSlotsCore';
import { buildThemes, sortThemes, borrowedThemes, versionsOf, withHistory, dropFromHistory, SURFACES, slotsOf, slotStats, themeStateOn } from '@/lib/photoThemes';

// 29.2.0 · «📸 Ανά θέμα» — η προεπισκόπηση που ζήτησε ο χρήστης: τι μπαίνει πού και τι λείπει ακριβώς.
// Πρώτα όσα λείπουν · κινητό & TV δίπλα-δίπλα · ανέβασμα / αλλαγή / αφαίρεση πάνω στη θέση ·
// όλες οι εκδόσεις (παλιές & νέες) κάθε θέσης — πατάς όποια θέλεις να είναι ενεργή · δανεικά με «Δώσε δική της».
// Γράφει στις ίδιες ρυθμίσεις (setEntryValue) που διαβάζουν TV, Tablet, κινητά και το «Όλες οι θέσεις».

const STATUS = {
  ok: ['✓ Ανέβηκε', 'text-green-400'],
  default: ['⚠️ Παλιά ενσωματωμένη', 'text-yellow-300'],
  missing: ['✕ Λείπει', 'text-red-400'],
  broken: ['⚠ Σβήστηκε από τον server', 'text-red-400'],
};
const STATE_BADGE = [['Λείπει', 'bg-red-500/20 text-red-300 border-red-500/40'], ['Λείπει προαιρετική', 'bg-yellow-500/15 text-yellow-200 border-yellow-500/40'], ['Πλήρες', 'bg-green-500/15 text-green-300 border-green-500/40']];
const wideOf = (e, tvSide) => tvSide || !(e.surfaces || []).some((s) => s === 'mobile');

function Slot({ e, tvSide, ov, library, busyId, onPick, onUpload, onRemove, onForget, prompts = {} }) {
  const input = useRef(null);
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false); // 32.9.4
  if (!e) return <div className="rounded-xl border border-dashed border-border/50 p-3 text-xs text-foreground/40 flex items-center justify-center">— χωρίς {tvSide ? 'TV' : 'κινητό'} —</div>;
  const wide = wideOf(e, tvSide);
  const working = busyId === e.id;
  const versions = versionsOf(e, { ov, library });
  const shown = showAll ? versions : versions.slice(0, 5);
  const [label, cls] = e.borrowed && !e.url ? ['🔗 Δανεική', 'text-sky-300'] : (STATUS[e.status] || STATUS.missing);
  const img = (e.status === 'broken' ? '' : e.url) || e.borrowed?.url || ''; // 33.1.3 · σβησμένο αρχείο → όχι σπασμένη εικόνα
  const hist = ov?.photoHistory?.[e.id] || [];
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <b className="text-foreground/80">{tvSide ? '📺 TV 16:9' : wide ? '🖼️ Θέση' : '📱 Κινητό & Tablet'}</b>
        <span className={`font-bold ${cls}`}>{label}</span>
      </div>
      <button type="button" disabled={!!busyId} onClick={() => input.current?.click()}
        className={`relative block w-full overflow-hidden rounded-xl border ${e.url ? 'border-border' : e.borrowed ? 'border-sky-500/50 border-dashed' : 'border-red-500/60 border-dashed'} bg-black/40 ${wide ? 'aspect-video' : 'aspect-[9/16] max-h-[420px] mx-auto'}`}
        title={e.url ? 'Πάτα για αλλαγή' : 'Πάτα για ανέβασμα'}>
        {img ? <img src={img} alt="" loading="lazy" className={`h-full w-full object-cover ${!e.url && e.borrowed ? 'opacity-50' : ''}`} />
          : <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-sm font-bold text-red-300"><span className="text-3xl">＋</span>Ανέβασμα</span>}
        {!e.url && e.borrowed && <span className="absolute left-2 top-2 rounded bg-sky-600/90 px-2 py-0.5 text-[10px] font-black">🔗 από {e.borrowed.from}</span>}
        {working && <span className="absolute inset-0 flex items-center justify-center bg-black/70 text-sm font-black">Ανέβασμα…</span>}
      </button>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={!!busyId} onClick={() => input.current?.click()} className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-black text-black disabled:opacity-50">{e.url ? '⬆ Νέα φωτογραφία' : e.borrowed ? '⬆ Δώσε δική της' : '⬆ Ανέβασμα'}</button>
        {e.url && <button type="button" disabled={!!busyId} onClick={() => onRemove(e)} className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-bold disabled:opacity-50">{e.borrowed ? '↩ Πίσω στη δανεική' : 'Αφαίρεση'}</button>}
      </div>
      {versions.length > (e.url ? 1 : 0) && (
        <div className="rounded-lg bg-secondary/40 p-1.5">
          <div className="mb-1 text-[10px] font-bold text-foreground/60">🕘 Εκδόσεις ({versions.length}) · πάτα όποια θέλεις ενεργή</div>
          <div className="flex flex-wrap gap-1.5">
            {shown.map((u) => (
              <span key={u} className="relative">
                <button type="button" disabled={!!busyId || u === e.url} onClick={() => onPick(e, u)}
                  className={`block overflow-hidden rounded-md border-2 ${u === e.url ? 'border-primary' : 'border-transparent hover:border-foreground/40'} ${wide ? 'h-12 w-20' : 'h-20 w-12'}`}
                  title={u === e.url ? 'Ενεργή' : 'Κάν’ την ενεργή'}>
                  <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
                {u === e.url && <span className="absolute -top-1.5 -right-1.5 rounded-full bg-primary px-1 text-[9px] font-black text-black">✓</span>}
                {u !== e.url && hist.includes(u) && <button type="button" onClick={() => onForget(e, u)} title="Βγάλ’ την από τις εκδόσεις (το αρχείο μένει στα Αρχεία)" className="absolute -top-1.5 -right-1.5 rounded-full bg-black/80 px-1 text-[9px]">✕</button>}
              </span>
            ))}
            {versions.length > 5 && <button type="button" onClick={() => setShowAll((v) => !v)} className="text-[10px] font-bold text-primary">{showAll ? 'λιγότερες' : `+${versions.length - 5}`}</button>}
          </div>
        </div>
      )}
      {!e.url && prompts[String(e.filename || '').replace(/\.(jpe?g|png)$/i, '')] && ( // 32.9.4 · το prompt της θέσης
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(prompts[String(e.filename || '').replace(/\.(jpe?g|png)$/i, '')]); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* αγνόησε */ } }}
          className="w-full rounded-lg border border-primary px-2 py-1 text-[11px] font-black text-primary">{copied ? '✓ Αντιγράφηκε' : '📋 Αντιγραφή prompt'}</button>
      )}
      <div className="truncate font-mono text-[10px] text-foreground/50" title={e.filename}>{shownName(e.filename)}</div>
      <input ref={input} type="file" accept={IMAGE_ACCEPT} hidden onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) onUpload(e, f); }} />
    </div>
  );
}

export default function PhotoThemes({ ov = {}, library = [], busy = false, onSave, onRefresh }) {
  const [group, setGroup] = useState('all');
  const [view, setView] = useState('missing'); // missing | all | complete | borrowed
  const [surface, setSurface] = useState('all'); // 29.3.0 · all | site | forms | promo | tablet | mobile | tv | memories
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState('');
  const [msg, setMsg] = useState(null);
  const [prompts, setPrompts] = useState({}); // 32.9.4
  useEffect(() => { import('@/data/mediaPrompts.json').then((m) => setPrompts(m.default || m)).catch(() => {}); }, []);

  const themes = useMemo(() => {
    const own = sortThemes(buildThemes(buildMediaManifest(ov, library)));
    const urlOf = (id) => { const saved = ov?.modeMedia?.deal_movie?.sections; const hit = Array.isArray(saved) ? saved.find((s) => s?.id === id) : null; return hit?.image || ''; };
    const lent = borrowedThemes(ALL_V21_PHOTOS, PHOTO_ALIAS, (id) => urlOf(id) || '').map((t) => ({
      ...t,
      phone: { ...t.phone, borrowed: { ...t.phone.borrowed, url: sectionUrl(ov, t.phone.borrowed.from, MODE_MEDIA.deal_movie?.sections) } },
      tv: { ...t.tv, borrowed: { ...t.tv.borrowed, url: sectionUrl(ov, t.tv.borrowed.from, MODE_MEDIA.deal_movie?.sections) } },
    }));
    return [...own, ...lent];
  }, [ov, library]);
  const stats = slotStats(themes, surface);
  const onSurface = (t) => slotsOf(t, surface).length > 0;
  const stateOf = (t) => themeStateOn(t, surface);

  const [limit, setLimit] = useState(24);
  useEffect(() => { setLimit(24); }, [group, view, surface, q]);
  const needle = q.trim().toLocaleLowerCase('el-GR');
  const textOf = (t) => `${t.title} ${t.base} ${t.group} ${t.phone?.where || ''} ${t.tv?.where || ''}`.toLocaleLowerCase('el-GR');
  const inView = (t) => onSurface(t) && (view === 'borrowed' ? t.borrowed : !t.borrowed && (view === 'all' || (view === 'missing' ? stateOf(t) < 2 : stateOf(t) === 2)));
  const pool = sortThemes(themes.filter(inView).map((t) => ({ ...t, state: t.borrowed ? t.state : stateOf(t) })));
  const groups = [...new Set(pool.map((t) => t.group))];
  const shown = pool.filter((t) => (group === 'all' || t.group === group) && (!needle || textOf(t).includes(needle)));
  const countOf = (g) => { const l = themes.filter((t) => t.group === g && onSurface(t)).flatMap((t) => slotsOf(t, surface)); return `${l.filter((e) => e.url).length}/${l.length}`; };

  const write = async (e, url, extra = (o) => o) => {
    setBusyId(e.id); setMsg(null);
    try {
      const base = withHistory(ov, e, url);
      await onSave(extra(setEntryValue(base, e, url)));
      setMsg({ ok: true, text: url ? 'Αποθηκεύτηκε ✓ — TV, Tablet και κινητά την παίρνουν σε λίγα δευτερόλεπτα.' : 'Η φωτογραφία βγήκε από τη θέση ✓ (μένει στις Εκδόσεις)' });
    } catch (err) { setMsg({ ok: false, text: err.message || 'Δεν αποθηκεύτηκε.' }); }
    finally { setBusyId(''); }
  };
  const onUpload = async (e, file) => {
    setBusyId(e.id); setMsg(null);
    try {
      const up = await uploadMedia(file);
      if (!up?.url) throw new Error('Ο server δεν επέστρεψε σύνδεσμο.');
      await write(e, up.url);
      onRefresh?.();
    } catch (err) { setMsg({ ok: false, text: err.message || 'Το ανέβασμα απέτυχε.' }); setBusyId(''); }
  };
  const onPick = (e, url) => write(e, url);
  const onRemove = (e) => { if (window.confirm(e.borrowed ? 'Να γυρίσει στη δανεική φωτογραφία;' : 'Να βγει η φωτογραφία από αυτή τη θέση; (μένει στις Εκδόσεις)')) write(e, ''); };
  const onForget = async (e, url) => { setBusyId(e.id); try { await onSave(dropFromHistory(ov, e.id, url)); } finally { setBusyId(''); } };

  const own = themes.filter((t) => !t.borrowed && onSurface(t));
  const VIEWS = [
    ['missing', `🔴 Λείπουν (${own.filter((t) => stateOf(t) < 2).length})`],
    ['all', `Όλα (${own.length})`],
    ['complete', `✓ Πλήρη (${own.filter((t) => stateOf(t) === 2).length})`],
    // 33.1.2 · τα «Δανεικά» δεν φαίνονται (δεν χρειάζονται φωτογραφία· δείχνουν ήδη ανεβασμένη)
  ];
  const surfCount = (s) => { const st = slotStats(themes, s); return { n: st.total, have: st.ok + st.builtIn }; };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card p-3 space-y-3">
        <div className="font-heading text-xl text-primary">📸 Φωτογραφίες ανά θέμα</div>
        <p className="text-xs text-foreground/70">Κάθε θέμα με το <b>κινητό</b> και την <b>TV</b> δίπλα-δίπλα. Πάτα πάνω στη φωτογραφία για ανέβασμα ή αλλαγή. Οι παλιές μένουν στις <b>🕘 Εκδόσεις</b>: πάτα όποια θέλεις να είναι ενεργή.</p>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Οθόνη">
          {['all', ...SURFACES].map((s) => {
            const c = surfCount(s);
            if (s !== 'all' && !c.n) return null;
            return <button key={s} type="button" role="tab" aria-selected={surface === s} onClick={() => { setSurface(s); setGroup('all'); }} className={`rounded-xl border px-3 py-2 text-xs font-black ${surface === s ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-secondary/40'}`}>{s === 'all' ? '🧭 Όλες οι οθόνες' : SURFACE_LABELS[s] || s} <span className="text-foreground/60">{c.have}/{c.n}</span></button>;
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 text-center">
          <div className="rounded-xl bg-secondary/40 p-2"><div className="text-xl font-black">{stats.total}</div><div className="text-[11px] text-foreground/60">φωτογραφίες{surface !== 'all' ? ` · ${SURFACE_LABELS[surface] || surface}` : ''}</div></div>
          <div className="rounded-xl bg-secondary/40 p-2"><div className="text-xl font-black text-green-400">{stats.ok}</div><div className="text-[11px] text-foreground/60">ανέβηκαν</div></div>
          <div className="rounded-xl bg-secondary/40 p-2"><div className="text-xl font-black text-yellow-300">{stats.builtIn}</div><div className="text-[11px] text-foreground/60">ενσωματωμένες</div></div>
          <div className="rounded-xl bg-secondary/40 p-2"><div className={`text-xl font-black ${stats.needed ? 'text-red-400' : 'text-green-400'}`}>{stats.needed}</div><div className="text-[11px] text-foreground/60">λείπουν (απαραίτητες)</div></div>
          <div className="rounded-xl bg-secondary/40 p-2"><div className="text-xl font-black text-orange-300">{stats.optional}</div><div className="text-[11px] text-foreground/60">λείπουν (προαιρετικές)</div></div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {VIEWS.map(([id, label]) => <button key={id} type="button" onClick={() => { setView(id); setGroup('all'); }} className={`rounded-xl border px-3 py-1.5 text-xs font-black ${view === id ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-secondary/40'}`}>{label}</button>)}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Αναζήτηση (π.χ. hogtie, τροχός, glam, όνομα αρχείου)…" className="h-10 w-full rounded-xl border border-border bg-secondary/40 px-3 text-sm" />
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => setGroup('all')} className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${group === 'all' ? 'border-primary text-primary' : 'border-border'}`}>Όλες οι ομάδες <small>{pool.length}</small></button>
          {groups.map((g) => <button key={g} type="button" onClick={() => setGroup(g)} className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${group === g ? 'border-primary text-primary' : 'border-border'}`}>{g} <small className="text-foreground/50">{countOf(g)}</small></button>)}
        </div>
        {msg && <div className={`text-sm font-bold ${msg.ok ? 'text-green-400' : 'text-red-400'}`} role="status">{msg.text}</div>}
      </div>

      {shown.length === 0 && <div className="rounded-2xl border border-border bg-card p-4 text-sm font-bold text-green-400">✓ Τίποτα εδώ{view === 'missing' ? ' — δεν λείπει καμία φωτογραφία' : ''}.</div>}

      <div className="grid gap-3 xl:grid-cols-2">
        {shown.slice(0, limit).map((t) => {
          const showPhone = t.phone && (surface === 'all' || (t.phone.surfaces || []).includes(surface));
          const showTv = t.tv && (surface === 'all' || (t.tv.surfaces || []).includes(surface));
          const pair = showPhone && showTv;
          const where = t.phone?.where || t.tv?.where || '';
          const surf = [...new Set([...(t.phone?.surfaces || []), ...(t.tv?.surfaces || [])])].map((s) => SURFACE_LABELS[s] || s).join(' · ');
          const [badge, badgeCls] = t.borrowed ? ['🔗 Δανεικό', 'bg-sky-500/15 text-sky-200 border-sky-500/40'] : STATE_BADGE[t.state];
          return (
            <article key={t.key} className="rounded-2xl border border-border bg-card p-3 space-y-2">
              <header className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-foreground/50">{t.group}</div>
                  <div className="font-heading text-base leading-tight">{t.title}</div>
                  <div className="text-[11px] text-foreground/60">{surf}{where ? ` — ${where}` : ''}</div>
                </div>
                <span className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-black ${badgeCls}`}>{badge}</span>
              </header>
              <div className={pair ? 'grid grid-cols-[1fr_1.7fr] gap-3 items-start' : 'grid grid-cols-1'}>
                {showPhone && <Slot e={t.phone} tvSide={false} ov={ov} library={library} busyId={busyId || (busy ? 'x' : '')} onPick={onPick} onUpload={onUpload} onRemove={onRemove} onForget={onForget} prompts={prompts} />}
                {showTv && <Slot e={t.tv} tvSide ov={ov} library={library} busyId={busyId || (busy ? 'x' : '')} onPick={onPick} onUpload={onUpload} onRemove={onRemove} onForget={onForget} prompts={prompts} />}
              </div>
            </article>
          );
        })}
      </div>
      {shown.length > limit && <button type="button" className="a2-btn" onClick={()=>setLimit(n=>n+24)}>Περισσότερα θέματα · {limit} από {shown.length}</button>}
    </div>
  );
}
