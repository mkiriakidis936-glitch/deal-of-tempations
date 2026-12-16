import React, { useEffect, useMemo, useState } from 'react';
import ComicPanel from '@/components/comic/ComicPanel';
import ComicButton from '@/components/comic/ComicButton';
import AdminSettingVersionHistory from '@/components/admin/AdminSettingVersionHistory';
import CardPreviewPair, { cardFromItem } from '@/components/admin/CardPreviewPair';
import { cardArt, trialArt, movieArt } from '@/lib/movieArt';
import { trialOf } from '@/data/modes/campaignContent';
import { v21CardOf, CARD_KINDS } from '@/data/modes/v21Cards';
import { saveAdminSettingVersion } from '@/lib/adminVersionHistory';
import { NEW_MODES } from '@/data/modes/modeRegistry';
import { COLLECTIONS, defaultsOf, fetchModesRecord, saveModesContent, modeOfCollection } from '@/lib/modesContentStore';

// 27.0.0 · Κάρτες παιχνιδιού: η προεπισκόπηση είναι ακριβώς ό,τι βγαίνει στο κινητό και στην TV (ίδια επικεφαλίδα και εικόνα).
const movieCardPreview = (item) => ({ ...cardFromItem(item, '🎴 Κάρτα · Μαρία'), mobileKicker: '🎴 Κάρτα για σένα', image: cardArt(item?.id) || undefined, tvImage: cardArt(item?.id, true) || undefined, reward: undefined });
// 28.0.0 · και οι δοκιμασίες και οι κάρτες Οδηγού (Ανατροπής, Δράσης, Ληστείας, Γεγονότα) δείχνουν ό,τι βγαίνει στο παιχνίδι.
const trialPreview = (item) => {
  const t = trialOf(item?.id) || {};
  const icon = t.icon || '⛓️';
  return { ...cardFromItem(item, `${icon} Δοκιμασία · Μαρία`), icon, mobileKicker: `${icon} Δοκιμασία για σένα`, image: trialArt(item?.id) || undefined, tvImage: trialArt(item?.id, true) || undefined, reward: undefined };
};
const v21Preview = (item) => {
  const c = v21CardOf(item?.id);
  if (!c) return null;
  const kind = CARD_KINDS[c.kind] || {};
  const photo = (c.photo && movieArt(c.photo)) || movieArt(kind.photo);
  const tvPhoto = (c.photo && (movieArt(`${c.photo}_tv`) || movieArt(c.photo))) || movieArt(`${kind.photo}_tv`) || movieArt(kind.photo);
  return { title: item.name || c.name, text: item.text || c.text, kicker: `${kind.icon || '🃏'} ${c.no} · ${c.type || kind.label || ''}`, icon: kind.icon, image: photo || undefined, tvImage: tvPhoto || undefined };
};
const V21_COLS = ['v23_twist_cards', 'v23_action_cards', 'v23_heist_cards', 'v23_event_cards'];
const gamePreview = (colId, item) => (colId === 'movie_cards' ? movieCardPreview(item) : colId === 'movie_trials' ? trialPreview(item) : V21_COLS.includes(colId) ? v21Preview(item) : null);

const inp = 'w-full px-3 py-2 rounded-lg border-2 border-border bg-background text-foreground font-body text-sm';
const ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';
const SITE_IDS = { deal_movie: 'movie', pedi_glam: 'pedi_glam', pedi_extended: 'pedi_extended', lockdown: 'lockdown', marathon_4h: 'marathon4h', villa_takeover: 'villa' };

// modeId: δείχνει μόνο τις λίστες ενός mode (Admin → Κάρτες & περιεχόμενο → καρτέλα του mode).
export default function AdminModes({ modeId }) {
  const visible = useMemo(() => COLLECTIONS.filter((c) => (modeId ? modeOfCollection(c) === modeId : modeOfCollection(c) !== 'retired')), [modeId]);
  const modes = modeId ? NEW_MODES.filter((m) => m.id === modeId) : NEW_MODES;
  const [saved, setSaved] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState(visible[0]?.id);
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [q, setQ] = useState('');
  const [gq, setGq] = useState('');
  const norm = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('el');
  const textOfItem = (it) => (typeof it === 'string' ? it : Object.values(it || {}).filter((v) => typeof v === 'string' || typeof v === 'number').join(' '));
  // 12.1: αναζήτηση σε ΟΛΕΣ τις λίστες (π.χ. «παγάκι» → Τροχός 1, κάρτες, κείμενα).
  const globalHits = useMemo(() => {
    const n = norm(gq.trim());
    if (n.length < 2) return [];
    const out = [];
    visible.forEach((c) => {
      const arr = saved[c.id] || c.arr;
      (arr || []).forEach((it, i) => { if (norm(textOfItem(it)).includes(n)) out.push({ col: c, i, title: typeof it === 'string' ? it : (it.title || it.name || it.label || it.where || it.id || '') }); });
    });
    return out.slice(0, 40);
  }, [gq, saved, visible]);
  const col = useMemo(() => COLLECTIONS.find((c) => c.id === sel), [sel]);
  const [cur, setCur] = useState(0); // 5.1.4 · επιλεγμένο στοιχείο

  useEffect(() => {
    fetchModesRecord()
      .then((r) => setSaved(r?.value || {}))
      .catch(() => setMsg({ ok: false, text: 'Δεν φορτώθηκε το αποθηκευμένο περιεχόμενο.' }))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setList(saved[sel] ? JSON.parse(JSON.stringify(saved[sel])) : defaultsOf(sel));
    setMsg(null);
    setCur(0);
  }, [sel, loaded, saved]);

  const groups = useMemo(() => {
    const g = {};
    visible.forEach((c) => { (g[c.group] = g[c.group] || []).push(c); });
    return Object.entries(g);
  }, [visible]);

  // Κρύβεται από τη λίστα: «μόνο χωρίς εικόνα» ή δεν ταιριάζει με το φίλτρο.
  const hiddenItem = (item) => (onlyMissing && !!item?.image) || (!!q.trim() && !norm(textOfItem(item)).includes(norm(q.trim())));
  const setItem = (i, v) => setList((l) => l.map((x, k) => (k === i ? v : x)));
  const move = (i, d) => setList((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n; });

  async function persist(nextAll, okText) {
    setBusy(true);
    setMsg(null);
    try {
      await saveAdminSettingVersion('modes_content', saved);
      await saveModesContent(nextAll);
      setSaved(nextAll);
      setMsg({ ok: true, text: okText });
    } catch (e) { setMsg({ ok: false, text: e.message }); }
    setBusy(false);
  }
  const save = () => {
    const validation = col?.validate?.(list);
    if (validation) { setMsg({ ok: false, text: validation }); return; }
    persist({ ...saved, [sel]: list }, 'Αποθηκεύτηκε ✓ — ενημερώθηκε αμέσως σε Tablet, TV και κινητά.');
  };
  const reset = () => {
    if (!window.confirm('Επαναφορά αυτής της λίστας στα αρχικά του PDF;')) return;
    const { [sel]: _drop, ...rest } = saved;
    persist(rest, 'Επαναφέρθηκαν τα αρχικά ✓');
  };

  const renderField = (item, f, onChange) => {
    const v = item[f.key];
    if (f.type === 'check') {
      return (
        <label key={f.key} className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={!!v} onChange={(e) => onChange({ ...item, [f.key]: e.target.checked })} /> {f.label}
        </label>
      );
    }
    return (
      <label key={f.key} className="block space-y-1">
        <span className="text-[11px] font-bold text-primary/90">{f.label}</span>
        {f.type === 'area' && <textarea rows={3} className={inp} value={v ?? ''} onChange={(e) => onChange({ ...item, [f.key]: e.target.value })} />}
        {f.type === 'image' && <p className="text-xs text-foreground/60">📷 Η φωτογραφία ανεβαίνει μόνο στο Περιεχόμενο → Φωτογραφίες / Όλες οι θέσεις.</p>}
        {f.type === 'text' && <input className={inp} readOnly={!!f.readOnly} value={v ?? ''} onChange={(e) => onChange({ ...item, [f.key]: e.target.value })} />}
        {f.type === 'number' && <input type="number" className={inp} value={v ?? ''} onChange={(e) => onChange({ ...item, [f.key]: e.target.value === '' ? undefined : Number(e.target.value) })} />}
        {f.type === 'select' && (
          <select className={inp} value={v ?? ''} onChange={(e) => onChange({ ...item, [f.key]: e.target.value })}>
            {(typeof f.options === 'function' ? f.options() : f.options).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
          </select>
        )}
      </label>
    );
  };

  return (
    <div className="space-y-3">
      <ComicPanel className="bg-card space-y-3">
        <p className="text-sm text-foreground/70">
          Οι κάρτες, οι ερωτήσεις και οι αποστολές του mode. Ό,τι αλλάξεις εμφανίζεται αμέσως σε Tablet, TV και κινητά· ό,τι δεν αλλάξεις μένει όπως στο αρχικό σενάριο.
        </p>
        <div className="grid sm:grid-cols-2 gap-2">
          {modes.map((m) => (
            <div key={m.id} className="rounded-lg border-2 border-border/40 bg-secondary/40 p-2 text-sm">
              <div className="font-heading">{m.icon} {m.name}</div>
              <div className="text-[11px] opacity-70">Παίκτριες {m.min}-{m.max} · Δραστηριότητες: {m.acts.join(' → ')}</div>
              <div className="text-[11px] mt-1 flex gap-3 flex-wrap">
                <a className="underline" target="_blank" rel="noreferrer" href={`${ORIGIN}/forms?mode=${m.id}`}>📝 Φόρμα</a>
                <a className="underline" target="_blank" rel="noreferrer" href={`${ORIGIN}/site?event=${SITE_IDS[m.id]}`}>🌐 Ιστοσελίδα</a>
              </div>
            </div>
          ))}
        </div>
      </ComicPanel>

      <ComicPanel className="bg-card space-y-2">
        <div className="font-heading text-lg">Λίστα προς επεξεργασία</div>
        <input className={inp} value={gq} onChange={(e) => setGq(e.target.value)} placeholder="🔎 Αναζήτηση σε όλο το περιεχόμενο (π.χ. παγάκι, Καρέκλα, ζάρι)…" aria-label="Αναζήτηση σε όλο το περιεχόμενο" />
        {globalHits.length > 0 && (
          <div className="max-h-56 overflow-auto rounded-lg border border-border/40">
            {globalHits.map((h) => (
              <button key={`${h.col.id}-${h.i}`} type="button" className="block w-full truncate border-b border-border/30 px-3 py-1.5 text-left text-xs last:border-0 hover:bg-white/5" onClick={() => { setSel(h.col.id); setQ(String(h.title).slice(0, 40)); setGq(''); }}>
                <b>{h.col.label}</b> · #{h.i + 1} · {String(h.title).slice(0, 80)}
              </button>
            ))}
          </div>
        )}
        <select className={inp} value={sel} onChange={(e) => setSel(e.target.value)}>
          {groups.map(([g, cs]) => (
            <optgroup key={g} label={g}>
              {cs.map((c) => <option key={c.id} value={c.id}>{c.label}{saved[c.id] ? ' ✎' : ''}</option>)}
            </optgroup>
          ))}
        </select>
        <div className="text-xs opacity-70">{list.length} στοιχεία {saved[sel] ? '· έχει αλλαγές' : '· αρχικό περιεχόμενο'}</div>
        <input className={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Φίλτρο μέσα στη λίστα…" aria-label="Φίλτρο λίστας" />
        {col?.fields?.some((f) => f.type === 'image') && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>📷 Με εικόνα: <b>{list.filter((x) => x?.image).length}/{list.length}</b> — εμφανίζεται στην κάρτα σε TV, Tablet και κινητό.</span>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} /> Μόνο χωρίς εικόνα</label>
          </div>
        )}
        {msg && <div className={`text-sm font-bold ${msg.ok ? 'text-green-400' : 'text-red-400'}`}>{msg.text}</div>}
      </ComicPanel>

      {!loaded && <div className="text-center font-heading comic-pulse">Φόρτωση...</div>}

      {loaded && col && (() => {
        // 5.1.4 · λίστα αριστερά, επεξεργασία + προεπισκόπηση δεξιά, μπάρα «Αποθήκευση» μόνο όταν υπάρχουν αλλαγές
        const base = saved[sel] || defaultsOf(sel);
        const dirty = JSON.stringify(list) !== JSON.stringify(base);
        const ci = Math.min(cur, Math.max(0, list.length - 1));
        const item = list[ci];
        return (
          <>
            <div className="a2-split">
              <ComicPanel className="bg-card a2-split__list">
                {list.map((it, i) => hiddenItem(it) ? null : (
                  <button key={i} type="button" className={`a2-split__row${i === ci ? ' is-on' : ''}`} onClick={() => setCur(i)}>
                    <small>#{i + 1}</small><span>{String(textOfItem(it) || '—').slice(0, 70)}</span>{it?.image ? <i>📷</i> : null}
                  </button>
                ))}
                {!col.fixedItems && <ComicButton size="sm" onClick={() => { setList((l) => [...l, col.strings ? '' : { ...col.blank }]); setCur(list.length); }}>➕ Νέο στοιχείο</ComicButton>}
              </ComicPanel>
              {item !== undefined && (
                <ComicPanel className="bg-card space-y-3 a2-split__edit">
                  <div className="flex items-center justify-between gap-2"><b>#{ci + 1} · {col.label}</b>
                    <span className="flex gap-2">
                      <ComicButton size="sm" variant="dark" disabled={ci === 0} onClick={() => { move(ci, -1); setCur(ci - 1); }}>▲</ComicButton>
                      <ComicButton size="sm" variant="dark" disabled={ci === list.length - 1} onClick={() => { move(ci, 1); setCur(ci + 1); }}>▼</ComicButton>
                      {!col.fixedItems && <ComicButton size="sm" variant="red" onClick={() => { setList((l) => l.filter((_, k) => k !== ci)); setCur(Math.max(0, ci - 1)); }}>🗑</ComicButton>}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {col.strings
                      ? <textarea rows={4} className={inp} value={item} onChange={(e) => setItem(ci, e.target.value)} />
                      : col.fields.map((f) => renderField(item, f, (v) => setItem(ci, v)))}
                  </div>
                  <div className="text-[11px] font-bold opacity-70">ΠΡΟΕΠΙΣΚΟΠΗΣΗ · ΚΙΝΗΤΟ & TV</div>
                  <CardPreviewPair card={gamePreview(col.id, item) || cardFromItem(item, item?.kind ? `${col.label} · ${item.kind}` : col.label)} />
                </ComicPanel>
              )}
            </div>
            <div className={`a2-savebar${dirty ? ' is-on' : ''}`} aria-hidden={!dirty}>
              <span>{dirty ? '✎ Έχεις αλλαγές που δεν αποθηκεύτηκαν' : ''}</span>
              <ComicButton variant="dark" disabled={busy || !dirty} onClick={() => setList(JSON.parse(JSON.stringify(base)))}>Ακύρωση</ComicButton>
              <ComicButton variant="green" disabled={busy || list.length === 0 || !dirty} onClick={save}>💾 Αποθήκευση</ComicButton>
            </div>
            <div className="flex justify-end"><ComicButton size="sm" variant="dark" disabled={busy} onClick={reset}>↩ Επαναφορά αρχικών</ComicButton></div>
          </>
        );
      })()}
      <AdminSettingVersionHistory settingKey="modes_content" onRestore={(value) => { setSaved(value || {}); setList(value?.[sel] || defaultsOf(sel)); }} />
    </div>
  );
}
