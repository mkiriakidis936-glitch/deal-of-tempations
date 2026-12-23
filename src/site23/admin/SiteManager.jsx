// 23.7 · WEBSITE MANAGEMENT · σελίδες & ενότητες (σύρσιμο), μενού, εμπειρίες, FAQ, επικοινωνία, προεπισκόπηση σε συσκευές,
// πρόχειρο, σύγκριση με τη δημόσια έκδοση, δημοσίευση με δική σου ενέργεια, ιστορικό και επαναφορά.
import React, { useEffect, useState } from 'react';
import { listMedia } from '@/lib/media';
import { appApi } from '@/api/apiClient';
import { SECTION_TYPES, EXPERIENCE_KINDS, TEMPLATE_KINDS, newExperience, diff } from '../model';
import { loadDraft, loadLive, saveDraft, publish, loadHistory, restore } from '../store';
import '../site23.css';

const DEVICES = [['desktop', 'Desktop', 1440, 900], ['macbook', 'MacBook', 1280, 800], ['tablet', 'Tablet', 820, 1180], ['iphone', 'iPhone', 390, 844], ['android', 'Android', 412, 915]];
const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const move = (arr, from, to) => { const a = [...arr]; const [x] = a.splice(from, 1); a.splice(to, 0, x); return a; };

function DragList({ items, render, onMove }) {
  const [drag, setDrag] = useState(-1);
  return <ol className="s23a-drag">{items.map((it, i) => <li key={it.id || i} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag >= 0 && drag !== i) onMove(drag, i); setDrag(-1); }} className={drag === i ? 'is-drag' : ''}><span className="s23a-grip" aria-hidden="true">⠿</span>{render(it, i)}<span className="s23a-ud"><button type="button" disabled={!i} onClick={() => onMove(i, i - 1)} aria-label="Πάνω">▲</button><button type="button" disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)} aria-label="Κάτω">▼</button></span></li>)}</ol>;
}
export function MediaPick({ value = [], onChange, multi = true, kind = 'image' }) {
  const [all, setAll] = useState(null), [open, setOpen] = useState(false), [q, setQ] = useState('');
  useEffect(() => { if (open && !all) listMedia().then(setAll).catch(() => setAll([])); }, [open, all]);
  const list = (all || []).filter((m) => (kind === 'any' || m.kind === kind) && (!q || m.name.toLowerCase().includes(q.toLowerCase()))).slice(0, 120);
  const vals = Array.isArray(value) ? value : value ? [value] : [];
  const toggle = (u) => onChange(multi ? (vals.includes(u) ? vals.filter((x) => x !== u) : [...vals, u]) : u);
  return <div className="s23a-media">
    <div className="s23a-thumbs">{vals.map((u) => <span key={u}>{kind === 'video' ? '🎬' : <img src={u} alt="" />}<button type="button" onClick={() => onChange(multi ? vals.filter((x) => x !== u) : '')} aria-label="Αφαίρεση">✕</button></span>)}<button type="button" onClick={() => setOpen(!open)}>{open ? 'Κλείσιμο βιβλιοθήκης' : '＋ Από τη βιβλιοθήκη'}</button></div>
    {open && <><input placeholder="Αναζήτηση…" value={q} onChange={(e) => setQ(e.target.value)} />{!all ? <p>…</p> : <div className="s23a-lib">{list.map((m) => <button key={m.url} type="button" className={vals.includes(m.url) ? 'is-on' : ''} onClick={() => toggle(m.url)} title={m.name}>{m.kind === 'image' ? <img src={m.url} alt="" loading="lazy" /> : <span>🎬 {m.name}</span>}</button>)}</div>}</>}
  </div>;
}

function SectionEdit({ s, set }) {
  return <div className="ca-grid">
    <label>Τίτλος <input value={s.title || ''} onChange={(e) => set({ title: e.target.value })} /></label>
    <label>Κείμενο<textarea rows={3} value={s.text || ''} onChange={(e) => set({ text: e.target.value })} /></label>
    {['hero', 'photos', 'trailer'].includes(s.type) && <div style={{ gridColumn: '1/-1' }}><small>Φωτογραφίες {s.type === 'hero' ? '(εξώφυλλο)' : s.type === 'trailer' ? '(εικόνα πριν το βίντεο)' : ''}</small><MediaPick value={s.photos} onChange={(v) => set({ photos: v })} /></div>}
    {s.type === 'trailer' && <div style={{ gridColumn: '1/-1' }}><small>Trailer (βίντεο από το Memory Studio, ανεβασμένο στη βιβλιοθήκη)</small><MediaPick value={s.video} multi={false} kind="video" onChange={(v) => set({ video: v })} /></div>}
    {s.type === 'buttons' && <label style={{ gridColumn: '1/-1' }}>Κουμπιά · «κείμενο = σύνδεσμος» (ένα ανά γραμμή)<textarea rows={3} value={(s.buttons || []).map((b) => `${b.label} = ${b.href}`).join('\n')} onChange={(e) => set({ buttons: lines(e.target.value).map((l) => { const [label, ...h] = l.split('='); return { label: label.trim(), href: h.join('=').trim() }; }).filter((b) => b.label && b.href) })} /></label>}
  </div>;
}

export default function SiteManager() {
  const [c, setC] = useState(null), [live, setLive] = useState(null), [hist, setHist] = useState([]);
  const [tab, setTab] = useState('pages'), [page, setPage] = useState('home'), [secSel, setSecSel] = useState(''), [expSel, setExpSel] = useState('');
  const [dev, setDev] = useState('iphone'), [w, setW] = useState(0), [stamp, setStamp] = useState(0);
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { Promise.all([loadDraft(), loadLive(), loadHistory()]).then(([d, l, h]) => { setC(d); setLive(l); setHist(h); }).catch((e) => setNote(e.message)); }, []);
  if (!c) return <div className="ca-pane"><p>{note || '…'}</p></div>;
  const patch = (o) => setC((x) => ({ ...x, ...o }));
  const custom = c.custom.find((x) => x.id === page);
  const sections = custom ? custom.sections : c.pages[page] || [];
  const setSections = (list) => (custom ? patch({ custom: c.custom.map((x) => (x.id === page ? { ...x, sections: list } : x)) }) : patch({ pages: { ...c.pages, [page]: list } }));
  const S = sections.find((x) => x.id === secSel);
  const E = c.experiences.find((x) => x.id === expSel);
  const setE = (o) => patch({ experiences: c.experiences.map((x) => (x.id === expSel ? { ...x, ...o } : x)) });
  const run = async (fn, ok) => { setBusy(true); setNote(''); try { await fn(); setNote(ok); } catch (e) { setNote(e?.message || 'Σφάλμα'); } finally { setBusy(false); } };
  const save = () => run(async () => { await saveDraft(c); setStamp(Date.now()); }, 'Πρόχειρο αποθηκεύτηκε.');
  const changes = diff(c, live);
  const pub = () => run(async () => { const me = await appApi.auth.me().catch(() => null); await publish(c, me?.email || 'Admin'); setLive(c); setHist(await loadHistory()); }, 'Δημοσιεύτηκε.');
  const allPages = [...c.menu.map((m) => [m.id, m.label]), ...c.custom.map((x) => [x.id, x.label + ' (δική σου)'])];
  const [, dl, dw, dh] = DEVICES.find((d) => d[0] === dev) || DEVICES[0];
  const width = w || dw;
  return <div className="ca-pane s23a">
    <div className="ca-row">
      <label><input type="checkbox" checked={!!c.enabled} onChange={(e) => patch({ enabled: e.target.checked })} /> Το νέο Site είναι το δημόσιο Site (μετά τη δημοσίευση)</label>
      <button disabled={busy} onClick={save}>💾 Πρόχειρη αποθήκευση</button>
      <button disabled={busy || !changes.length} onClick={pub}>🌐 Δημοσίευση ({changes.length} αλλαγές)</button>
      {note && <span className="ca-note">{note}</span>}
    </div>
    <nav className="ca-row">{[['pages', 'Σελίδες & ενότητες'], ['menu', 'Μενού'], ['exps', 'Εμπειρίες'], ['faq', 'Συχνές ερωτήσεις'], ['contact', 'Επικοινωνία & branding'], ['preview', 'Προεπισκόπηση'], ['publish', 'Σύγκριση & ιστορικό']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</nav>
    {tab === 'menu' && <DragList items={[...c.menu].sort((a, b) => a.order - b.order)} onMove={(a, b) => patch({ menu: move([...c.menu].sort((x, y) => x.order - y.order), a, b).map((m, i) => ({ ...m, order: i })) })} render={(m) => <><input aria-label="Ονομασία" value={m.label} onChange={(e) => patch({ menu: c.menu.map((x) => (x.id === m.id ? { ...x, label: e.target.value } : x)) })} /><label><input type="checkbox" checked={m.visible !== false} onChange={(e) => patch({ menu: c.menu.map((x) => (x.id === m.id ? { ...x, visible: e.target.checked } : x)) })} /> Ορατή</label></>} />}
    {tab === 'pages' && <>
      <div className="ca-row"><label>Σελίδα <select value={page} onChange={(e) => { setPage(e.target.value); setSecSel(''); }}>{allPages.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <button onClick={() => { const id = 'p' + Date.now().toString(36); patch({ custom: [...c.custom, { id, label: 'Νέα σελίδα', menu: true, visible: true, sections: [] }] }); setPage(id); }}>＋ Δημιουργία σελίδας</button>
        {custom && <><input aria-label="Όνομα σελίδας" value={custom.label} onChange={(e) => patch({ custom: c.custom.map((x) => (x.id === page ? { ...x, label: e.target.value } : x)) })} /><label><input type="checkbox" checked={custom.menu} onChange={(e) => patch({ custom: c.custom.map((x) => (x.id === page ? { ...x, menu: e.target.checked } : x)) })} /> Στο μενού</label><label><input type="checkbox" checked={custom.visible !== false} onChange={(e) => patch({ custom: c.custom.map((x) => (x.id === page ? { ...x, visible: e.target.checked } : x)) })} /> Ορατή</label><button onClick={() => { patch({ custom: c.custom.filter((x) => x.id !== page) }); setPage('home'); }}>🗑</button></>}
        <select aria-label="Νέα ενότητα" value="" onChange={(e) => { if (!e.target.value) return; const s = { id: e.target.value + Date.now().toString(36), type: e.target.value, visible: true, title: '', text: '', photos: [], buttons: [] }; setSections([...sections, s]); setSecSel(s.id); }}><option value="">＋ Ενότητα…</option>{SECTION_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      <DragList items={sections} onMove={(a, b) => setSections(move(sections, a, b))} render={(s) => <><button type="button" className="s23a-name" aria-pressed={secSel === s.id} onClick={() => setSecSel(secSel === s.id ? '' : s.id)}>{(SECTION_TYPES.find((t) => t[0] === s.type) || ['', s.type])[1]}{s.title ? ` · ${s.title}` : ''}</button><label><input type="checkbox" checked={s.visible !== false} onChange={(e) => setSections(sections.map((x) => (x.id === s.id ? { ...x, visible: e.target.checked } : x)))} /> Ορατή</label><button type="button" onClick={() => setSections(sections.filter((x) => x.id !== s.id))} aria-label="Διαγραφή">🗑</button></>} />
      {S && <SectionEdit s={S} set={(o) => setSections(sections.map((x) => (x.id === S.id ? { ...x, ...o } : x)))} />}
    </>}
    {tab === 'exps' && <>
      <div className="ca-row">{c.experiences.map((e) => <button key={e.id} aria-pressed={expSel === e.id} onClick={() => setExpSel(e.id)}>{e.visible === false ? '◌ ' : ''}{e.name}</button>)}<select aria-label="Νέα εμπειρία" value="" onChange={(ev) => { if (!ev.target.value) return; const e = newExperience(ev.target.value); patch({ experiences: [...c.experiences, e] }); setExpSel(e.id); }}><option value="">＋ Εμπειρία…</option>{EXPERIENCE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      {E && <div className="ca-grid">
        <label>Ονομασία <input value={E.name} onChange={(e) => setE({ name: e.target.value })} /></label>
        <label>Είδος <select value={E.kind} onChange={(e) => setE({ kind: e.target.value })}>{EXPERIENCE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label><input type="checkbox" checked={E.visible !== false} onChange={(e) => setE({ visible: e.target.checked })} /> Διαθέσιμη / ορατή</label>
        <label>Αναλυτική περιγραφή<textarea rows={4} value={E.desc} onChange={(e) => setE({ desc: e.target.value })} /></label>
        <label>Διάρκεια (κείμενο) <input value={E.duration} onChange={(e) => setE({ duration: e.target.value })} /></label>
        <label>Ημέρες στο ημερολόγιο <select value={E.days} onChange={(e) => setE({ days: +e.target.value })}>{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <label>Ώρες (για το Explorer · 0 = χωρίς) <input type="number" min={0} max={96} value={E.hours || 0} onChange={(e) => setE({ hours: +e.target.value })} /></label>
        <label>Συμμετέχουσες (κείμενο) <input value={E.players} onChange={(e) => setE({ players: e.target.value })} /></label>
        <label>Ελάχιστες <input type="number" min={0} value={E.minPlayers} onChange={(e) => setE({ minPlayers: +e.target.value })} /></label>
        <label>Μέγιστες <input type="number" min={0} value={E.maxPlayers} onChange={(e) => setE({ maxPlayers: +e.target.value })} /></label>
        <label>Παρεχόμενες υπηρεσίες<textarea rows={2} value={E.services} onChange={(e) => setE({ services: e.target.value })} /></label>
        <label>Περιλαμβανόμενα παιχνίδια<textarea rows={2} value={E.games} onChange={(e) => setE({ games: e.target.value })} /></label>
        <label>Διαμονή <input value={E.stay} onChange={(e) => setE({ stay: e.target.value })} /></label>
        <label>Θεματικές (μία ανά γραμμή)<textarea rows={2} value={(E.themes || []).join('\n')} onChange={(e) => setE({ themes: lines(e.target.value) })} /></label>
        <label>Τιμή <input value={E.price} onChange={(e) => setE({ price: e.target.value })} /></label>
        <label><input type="checkbox" checked={!!E.showPrice} onChange={(e) => setE({ showPrice: e.target.checked })} /> Εμφάνιση τιμής</label>
        <label>Σύνδεση με φόρμα <input value={E.form} onChange={(e) => setE({ form: e.target.value })} /></label>
        <label>Σύνδεση με πρόσκληση <select value={E.invite} onChange={(e) => setE({ invite: e.target.value })}>{(c.templates || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}{!c.templates?.length && TEMPLATE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Πρόγραμμα (στην προσωπική σελίδα)<textarea rows={3} value={E.program} onChange={(e) => setE({ program: e.target.value })} /></label>
        <label>Τι να φέρεις (στις υπενθυμίσεις, όταν δεν υπάρχει Packing List της Villa) <input value={E.bring || ''} onChange={(e) => setE({ bring: e.target.value })} /></label>
        <div style={{ gridColumn: '1/-1' }}><b>Teasers πριν τη βραδιά</b> · ένα ξεκλειδώνει τις μέρες που ορίζεις πριν την ημερομηνία
          {(E.teasers || []).map((t, i) => { const upT = (o) => setE({ teasers: E.teasers.map((x, j) => (j === i ? { ...x, ...o } : x)) }); return <div key={i} className="ca-row">
            <label>Μέρες πριν <input type="number" min={0} max={60} value={t.days} onChange={(e) => upT({ days: +e.target.value || 0 })} style={{ width: 60 }} /></label>
            <input aria-label="Κείμενο teaser" placeholder="Κείμενο" value={t.text} onChange={(e) => upT({ text: e.target.value })} style={{ minWidth: 260 }} />
            <MediaPick value={t.media} multi={false} kind="any" onChange={(v) => upT({ media: v })} />
            <button onClick={() => setE({ teasers: E.teasers.filter((_, j) => j !== i) })}>🗑</button>
          </div>; })}
          <button onClick={() => setE({ teasers: [...(E.teasers || []), { days: Math.max(0, 7 - (E.teasers || []).length), text: '', media: '' }] })}>＋ Teaser</button>
        </div>
        <div style={{ gridColumn: '1/-1' }}><small>Εξώφυλλο</small><MediaPick value={E.cover} multi={false} onChange={(v) => setE({ cover: v })} /></div>
        <div style={{ gridColumn: '1/-1' }}><small>Φωτογραφική συλλογή</small><MediaPick value={E.photos} onChange={(v) => setE({ photos: v })} /></div>
        <div className="ca-row"><button onClick={() => { patch({ experiences: c.experiences.filter((x) => x.id !== E.id) }); setExpSel(''); }}>🗑 Διαγραφή εμπειρίας</button></div>
      </div>}
    </>}
    {tab === 'faq' && <div className="s23a-faq">{c.faq.map((q, i) => <div key={i} className="ca-row"><input aria-label="Ερώτηση" value={q.q} onChange={(e) => patch({ faq: c.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} /><textarea aria-label="Απάντηση" rows={2} value={q.a} onChange={(e) => patch({ faq: c.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} /><button onClick={() => patch({ faq: c.faq.filter((_, j) => j !== i) })}>🗑</button></div>)}<button onClick={() => patch({ faq: [...c.faq, { q: '', a: '' }] })}>＋ Ερώτηση</button></div>}
    {tab === 'contact' && <div className="ca-grid">
      <label>Τηλέφωνο <input value={c.contact.phone} onChange={(e) => patch({ contact: { ...c.contact, phone: e.target.value } })} /></label>
      <label>Email <input value={c.contact.email} onChange={(e) => patch({ contact: { ...c.contact, email: e.target.value } })} /></label>
      <label>Instagram <input value={c.contact.instagram} onChange={(e) => patch({ contact: { ...c.contact, instagram: e.target.value } })} /></label>
      <label>Κείμενο επικοινωνίας<textarea rows={2} value={c.contact.text} onChange={(e) => patch({ contact: { ...c.contact, text: e.target.value } })} /></label>
      <label>Τίτλος Site <input value={c.brand.title} onChange={(e) => patch({ brand: { ...c.brand, title: e.target.value } })} /></label>
      <label>Υπέρτιτλος <input value={c.brand.overline} onChange={(e) => patch({ brand: { ...c.brand, overline: e.target.value } })} /></label>
      <label>Υπότιτλος <input value={c.brand.tagline} onChange={(e) => patch({ brand: { ...c.brand, tagline: e.target.value } })} /></label>
      <div style={{ gridColumn: '1/-1' }}><small>Λογότυπο</small><MediaPick value={c.brand.logo} multi={false} onChange={(v) => patch({ brand: { ...c.brand, logo: v } })} /></div>
      <div style={{ gridColumn: '1/-1' }}><small>Κεντρική φωτογραφία</small><MediaPick value={c.brand.hero} multi={false} onChange={(v) => patch({ brand: { ...c.brand, hero: v } })} /></div>
    </div>}
    {tab === 'preview' && <>
      <div className="ca-row">{DEVICES.map(([k, l, ww, hh]) => <button key={k} aria-pressed={dev === k && !w} onClick={() => { setDev(k); setW(0); }}>{l} · {ww}×{hh}</button>)}<label>Άλλη ανάλυση <input type="number" min={320} max={2560} value={w || ''} placeholder="πλάτος" onChange={(e) => setW(+e.target.value || 0)} style={{ width: 90 }} /></label><label>Σελίδα <select value={page} onChange={(e) => setPage(e.target.value)}>{allPages.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label><button disabled={busy} onClick={save}>↻ Αποθήκευση πρόχειρου & ανανέωση</button></div>
      <p className="ca-note">Η προεπισκόπηση δείχνει το αποθηκευμένο πρόχειρο ({dl}).</p>
      <div className="s23a-frame" style={{ width: Math.min(width, 1440) * (width > 900 ? 0.6 : 1) }}><iframe key={stamp + dev + w + page} title="Προεπισκόπηση" src={`/site?draft=1&p=${encodeURIComponent(page)}`} style={{ width, height: dh, transform: width > 900 ? 'scale(.6)' : 'none' }} /></div>
    </>}
    {tab === 'publish' && <div className="s23a-pub">
      <h3>Αλλαγές πρόχειρου σε σχέση με τη δημόσια έκδοση ({changes.length})</h3>
      {changes.length ? <ul>{changes.slice(0, 80).map((x) => <li key={x}>{x}</li>)}</ul> : <p>Το πρόχειρο είναι ίδιο με τη δημόσια έκδοση.</p>}
      <h3>Ιστορικό δημοσιεύσεων</h3>
      {hist.length ? <ul>{hist.map((h) => <li key={h.id}>{new Date(h.at).toLocaleString('el-GR')} · {h.by} <button disabled={busy} onClick={() => run(async () => { await restore(h); setC(await loadDraft()); }, 'Η παλιά έκδοση μπήκε στο πρόχειρο — έλεγξέ την και δημοσίευσε.')}>↺ Επαναφορά στο πρόχειρο</button></li>)}</ul> : <p>Δεν υπάρχουν προηγούμενες εκδόσεις.</p>}
    </div>}
  </div>;
}
