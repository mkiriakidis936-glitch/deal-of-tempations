// 20.0.0 · Admin → Παιχνίδι → 🎬 Cinematic: Ρυθμίσεις (20.1.7) · Card Designer (20.2.5) · Memory Studio (20.5).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { fetchOverrides, patchOverrides, listMedia } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { fetchModesRecord } from '@/lib/modesContentStore';
import { entries as libraryEntries } from '@/library/bridge';
import { DEFAULTS, LOOKS, TRANSITIONS, OPENING_STAGES, CARD_STYLES, REVEALS, TIMER_STYLES, setCinema, cinema } from './config';
import Card3D from './Card3D';
import { Transition, Timer } from './Cinema';
import * as M from './memory';
import './cx.css';
import './cinema-admin.css';
import DealConfigurator from './DealConfigurator'; // 20.1.0

const PRES = { opening: 'Grand Opening', transitions: 'Μεταβάσεις', players: 'Παρουσίαση παικτριών', scoreboard: 'Τηλεοπτική βαθμολογία', cards3d: 'Τρισδιάστατες κάρτες', deal3d: 'Deal Experience', arena: 'Challenge Arena' };
const PROJECTS_KEY = 'dot_memory_projects_19';

function Settings({ cfg, save, busy }) {
  const [c, set] = useState(cfg);
  const [demo, setDemo] = useState(null);
  useEffect(() => set(cfg), [cfg]);
  const patch = (p) => set((x) => ({ ...x, ...p }));
  return <div className="ca-pane">
    <div className="ca-grid">
      <label><input type="checkbox" checked={c.enabled !== false} onChange={(e) => patch({ enabled: e.target.checked })} /> Cinematic ενεργό</label>
      <label>Ποιότητα γραφικών <select value={c.quality} onChange={(e) => patch({ quality: e.target.value })}><option value="high">Υψηλή</option><option value="light">Ελαφριά (παλαιότερες TV & κινητά)</option></select></label>
      <label>Ταχύτητα μεταβάσεων <select value={c.speed} onChange={(e) => patch({ speed: +e.target.value })}><option value={0.6}>Γρήγορα</option><option value={1}>Κανονικά</option><option value={1.5}>Αργά</option></select></label>
      <label>Διάταξη τηλεοπτικών πληροφοριών <select value={c.tvInfo} onChange={(e) => patch({ tvInfo: e.target.value })}><option value="full">Πλήρης</option><option value="compact">Συμπαγής</option><option value="minimal">Ελάχιστη</option></select></label>
      <label><input type="checkbox" checked={c.usePhotos !== false} onChange={(e) => patch({ usePhotos: e.target.checked })} /> Χρήση των υπαρχόντων φωτογραφιών</label>
      <label>Χρονόμετρο (προεπιλογή) <select value={c.timers?.default || 'ring'} onChange={(e) => patch({ timers: { ...c.timers, default: e.target.value } })}>{Object.entries(TIMER_STYLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
    </div>
    <h4>Ενεργές παρουσιάσεις</h4>
    <div className="ca-row">{Object.entries(PRES).map(([k, l]) => <label key={k}><input type="checkbox" checked={c.presentations?.[k] !== false} onChange={(e) => patch({ presentations: { ...c.presentations, [k]: e.target.checked } })} /> {l}</label>)}</div>
    <h4>Grand Opening · στάδια</h4>
    <div className="ca-row">{OPENING_STAGES.map(([k, l]) => <label key={k}><input type="checkbox" checked={(c.opening || []).includes(k)} onChange={(e) => patch({ opening: e.target.checked ? OPENING_STAGES.map((x) => x[0]).filter((x) => x === k || (c.opening || []).includes(x)) : (c.opening || []).filter((x) => x !== k) })} /> {l}</label>)}</div>
    <h4>Οπτική ταυτότητα & μετάβαση ανά ήπειρο / εμπειρία</h4>
    <table className="ca-table"><tbody>{Object.entries(LOOKS).map(([k, L]) => <tr key={k}><td><span className="ca-swatch" style={{ background: `linear-gradient(90deg,${L.b},${L.a})` }} /> {L.name}</td><td className="ca-muted">{L.mood}</td>
      <td><select value={c.transitions?.[k] || L.fx} onChange={(e) => patch({ transitions: { ...c.transitions, [k]: e.target.value } })}>{Object.entries(TRANSITIONS).map(([t, l]) => <option key={t} value={t}>{l}</option>)}</select></td>
      <td><button onClick={() => setDemo({ kind: c.transitions?.[k] || L.fx, at: Date.now(), label: L.name.toLocaleUpperCase('el'), look: L })}>Προεπισκόπηση</button></td></tr>)}</tbody></table>
    <h4>Προεπισκόπηση animation</h4>
    <div className="ca-row">{Object.entries(TRANSITIONS).map(([k, l]) => <button key={k} onClick={() => setDemo({ kind: k, at: Date.now(), label: l.toLocaleUpperCase('el') })}>{l}</button>)}</div>
    <div className="ca-row"><span>Χρονόμετρα:</span>{Object.keys(TIMER_STYLES).map((s) => <Timer key={s} until={Date.now() + 9000} total={10} style={s} compact />)}</div>
    {demo && <div className="ca-demo"><Transition {...demo} /></div>}
    <div className="ca-row">
      <button className="ca-gold" disabled={busy} onClick={() => save(c)}>Αποθήκευση</button>
      <button disabled={busy || !cfg.previous} onClick={() => save({ ...cfg.previous, previous: null })}>Επαναφορά της προηγούμενης εμφάνισης</button>
      <button disabled={busy} onClick={() => set({ ...DEFAULTS })}>Προεπιλογές</button>
    </div>
  </div>;
}

function Designer({ cfg, save, busy, rows }) {
  const cats = useMemo(() => [...new Set(rows.filter((r) => ['trial', 'card', 'deck', 'wheel', 'tower', 'bachdeck', 'btrial', 'dilemma', 'team', 'factory'].includes(r.kind)).map((r) => r.category))], [rows]);
  const [cat, setCat] = useState('default');
  const [cards, setCards] = useState(cfg.cards || {});
  const [face, setFace] = useState(true);
  useEffect(() => setCards(cfg.cards || {}), [cfg]);
  const look = { style: 'gold', font: 'Georgia', photo: 'top', timer: true, reveal: 'flip', border: 2, ...(cards.default || {}), ...(cards[cat] || {}) };
  const set = (p) => setCards((x) => ({ ...x, [cat]: { ...look, ...p } }));
  const sample = rows.find((r) => r.category === cat) || rows.find((r) => r.kind === 'trial');
  const d = sample?.d || {};
  const props = { category: cat, kicker: cat === 'default' ? 'ΚΑΡΤΑ' : cat, title: sample?.title || 'Τίτλος κάρτας', text: d.text || d.desc || 'Πλήρες κείμενο της κάρτας.', photo: sample?.photos?.find((p) => !p.missing)?.url || '', seconds: sample?.seconds || d.secs || 60, points: d.win != null ? '+' + d.win : '', look: { ...look, palette: CARD_STYLES[look.style] || CARD_STYLES.gold } };
  return <div className="ca-pane">
    <div className="ca-row"><select value={cat} onChange={(e) => setCat(e.target.value)}><option value="default">Όλες οι τράπουλες (προεπιλογή)</option>{cats.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      <span className="ca-muted">{cards[cat] ? 'Δική της εμφάνιση' : 'Ακολουθεί την προεπιλογή'}</span></div>
    <div className="ca-grid">
      <label>Εμφάνιση <select value={look.style} onChange={(e) => set({ style: e.target.value })}>{Object.entries(CARD_STYLES).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}</select></label>
      <label>Γραμματοσειρά <select value={look.font} onChange={(e) => set({ font: e.target.value })}>{['Georgia', 'Arial', 'Trebuchet MS', 'Times New Roman', 'Verdana'].map((f) => <option key={f}>{f}</option>)}</select></label>
      <label>Περίγραμμα <input type="range" min="0" max="8" value={look.border} onChange={(e) => set({ border: +e.target.value })} /></label>
      <label>Θέση φωτογραφίας <select value={look.photo} onChange={(e) => set({ photo: e.target.value })}><option value="top">Πάνω</option><option value="bottom">Κάτω</option><option value="none">Χωρίς</option></select></label>
      <label><input type="checkbox" checked={look.timer} onChange={(e) => set({ timer: e.target.checked })} /> Εμφάνιση χρονομέτρου</label>
      <label>Εφέ αποκάλυψης <select value={look.reveal} onChange={(e) => set({ reveal: e.target.value })}>{Object.entries(REVEALS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
    </div>
    <div className="ca-row"><button onClick={() => setFace(!face)}>{face ? 'Πίσω όψη' : 'Μπροστινή όψη'}</button>
      <button disabled={cat === 'default'} onClick={() => setCards((x) => { const n = { ...x }; delete n[cat]; return n; })}>Επιστροφή στην προεπιλογή</button>
      <button onClick={() => setCards((x) => Object.fromEntries([...Object.entries(x).filter(([k]) => k === 'default'), ['default', look]]))}>Εφαρμογή σε όλες τις τράπουλες</button></div>
    <div className="ca-previews">{[['TV', 520], ['Tablet', 380], ['Κινητό', 260]].map(([l, w]) => <figure key={l}><Card3D {...props} width={w} open={face} reveal={look.reveal} /><figcaption>{l}</figcaption></figure>)}</div>
    <p className="ca-muted">Το περιεχόμενο, οι ρόλοι και η βαθμολογία των καρτών δεν τροποποιούνται από τον σχεδιαστή εμφάνισης. Η εμφάνιση ισχύει σε όλη την τράπουλα.</p>
    <button className="ca-gold" disabled={busy} onClick={() => save({ ...cfg, cards })}>Αποθήκευση εμφάνισης</button>
  </div>;
}

function Memory() {
  const [sessions, setSessions] = useState([]), [sid, setSid] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const [items, setItems] = useState([]), [vertical, setVertical] = useState(false), [track, setTrack] = useState(''), [audio, setAudio] = useState([]), [photos, setPhotos] = useState([]);
  const [projects, setProjects] = useState([]), [projectId, setProjectId] = useState(''), [rec, setRec] = useState(null);
  const [pick, setPick] = useState(null), [mine, setMine] = useState({});
  const abort = useRef(null), cv = useRef(null), raf = useRef(0);
  useEffect(() => {
    appApi.entities.GameSession.filter({}, { limit: 40, sort: '-created_date' }).then((r) => setSessions(r.items || [])).catch(() => {});
    listMedia({ force: true }).then((f) => { setAudio(f.filter((x) => /\.(mp3|wav|m4a|aac|ogg)$/i.test(x.name))); setPhotos(f.filter((x) => String(x.kind || '').startsWith('image'))); }).catch(() => {});
    appApi.entities.AppSetting.filter({ key: PROJECTS_KEY }, { limit: 1 }).then((r) => { setRec(r.items?.[0] || null); setProjects(r.items?.[0]?.value || []); }).catch(() => {});
  }, []);
  const session = sessions.find((s) => s.id === sid);
  const n = useMemo(() => (session ? M.nightOf(session) : null), [session]);
  async function go(label, fn) { if (busy) return; setBusy(true); setNote(label + '…'); try { const r = await fn(); setNote(typeof r === 'string' ? r : label + ' · έτοιμο'); } catch (e) { setNote(e.message || 'Απέτυχε'); } finally { setBusy(false); } }
  const move = (i, d) => setItems((x) => { const a = [...x]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const upd = (i, p) => setItems((x) => x.map((it, k) => (k === i ? { ...it, ...p } : it)));
  function preview() {
    cancelAnimationFrame(raf.current);
    const c = cv.current; if (!c || !items.length) return;
    c.width = vertical ? 360 : 640; c.height = vertical ? 640 : 360;
    const r = M.filmRenderer(c, items), total = M.filmLength(items), t0 = performance.now();
    const loop = () => { const el = performance.now() - t0; r.draw(Math.min(el, total)); if (el < total) raf.current = requestAnimationFrame(loop); };
    loop();
  }
  async function saveProject() {
    const proj = { id: projectId || Math.random().toString(36).slice(2), name: (n?.title || 'Έργο') + ' · ' + new Date().toLocaleString('el-GR', { dateStyle: 'short', timeStyle: 'short' }), sid, items, vertical, track, at: Date.now() };
    const list = [proj, ...projects.filter((p) => p.id !== proj.id)].slice(0, 30);
    if (rec?.id) await appApi.entities.AppSetting.update(rec.id, { value: list }); else setRec(await appApi.entities.AppSetting.create({ key: PROJECTS_KEY, value: list }));
    setProjects(list); setProjectId(proj.id); return 'Αποθηκεύτηκε το έργο';
  }
  return <div className="ca-pane">
    <div className="ca-row"><select value={sid} onChange={(e) => { setSid(e.target.value); setItems([]); }}><option value="">Παρτίδα…</option>{sessions.map((s) => <option key={s.id} value={s.id}>{s.sessionCode} · {new Date(s.created_date).toLocaleDateString('el-GR')} · {(s.state?.players || []).filter((p) => p && !p.bot).length} παίκτριες</option>)}</select>
      {note && <span className="ca-note">{note}</span>}</div>
    {!n ? <p className="ca-muted">Διάλεξε παρτίδα. Το Memory Studio χρησιμοποιεί μόνο το πραγματικό ιστορικό και τις φωτογραφίες της.</p> : <>
      <p className="ca-muted">{n.title} · {n.players.length} παίκτριες · {n.moments.length} στιγμές · {n.highlights.length} σημαντικά γεγονότα</p>
      <h4>20.5.1 · Δημιουργία αναμνηστικών</h4>
      <div className="ca-row">
        <button disabled={busy} onClick={() => go('Αφίσα', async () => M.savePng(await M.poster(n), 'Poster.png'))}>Κινηματογραφική αφίσα · PNG</button>
        <button disabled={busy} onClick={() => go('Εξώφυλλο', async () => M.savePng(await M.magazine(n), 'Cover.png'))}>Εξώφυλλο · PNG</button>
        <button disabled={busy} onClick={() => go('Εξώφυλλο', async () => M.savePdf([await M.magazine(n)], 'Cover.pdf'))}>Εξώφυλλο · PDF</button>
        <button disabled={busy} onClick={() => go('Αφίσα νικήτριας', async () => M.savePng(await M.winnerPoster(n), 'Winner.png'))}>Αφίσα νικήτριας · PNG</button>
        <button disabled={busy} onClick={() => go('Εισιτήριο', async () => M.savePng(await M.ticket(n, null), 'Ticket.png'))}>Εισιτήριο · PNG</button>
        <button disabled={busy} onClick={() => go('Άλμπουμ', () => M.album(n, 'pdf', null, setNote))}>Άλμπουμ βραδιάς · PDF</button>
        <button disabled={busy} onClick={() => go('Άλμπουμ', () => M.album(n, 'zip', null, setNote))}>Άλμπουμ βραδιάς · ZIP</button>
      </div>
      <table className="ca-table"><tbody>{n.players.map((p) => <tr key={p.id}><td>{p.name}</td>
        <td><button disabled={busy} onClick={() => go('Κάρτα', async () => M.savePng(await M.playerCard(n, p), `Card-${p.name}.png`))}>Κάρτα συμμετοχής</button>
          <button disabled={busy} onClick={() => go('Εισιτήριο', async () => M.savePdf([await M.ticket(n, p)], `Ticket-${p.name}.pdf`))}>Εισιτήριο · PDF</button>
          <button disabled={busy} onClick={() => setPick(pick === p.id ? null : p.id)}>Προσωπικό άλμπουμ</button>
          <button disabled={busy} onClick={() => go('Μοντάζ', async () => { setItems(await M.montage(n, { player: p })); return 'Προσωπική ταινία στο χρονολόγιο'; })}>Προσωπική ταινία</button></td></tr>)}</tbody></table>
      {pick && <div className="ca-pick"><p>Διάλεξε υλικό για {n.players.find((p) => p.id === pick)?.name}:</p>
        <div className="ca-thumbs">{n.moments.map((u) => <label key={u}><input type="checkbox" checked={(mine[pick] || []).includes(u)} onChange={(e) => setMine((m) => ({ ...m, [pick]: e.target.checked ? [...(m[pick] || []), u] : (m[pick] || []).filter((x) => x !== u) }))} /><img src={u} alt="" loading="lazy" /></label>)}</div>
        <div className="ca-row"><button disabled={busy || !(mine[pick] || []).length} onClick={() => go('Άλμπουμ', () => M.album(n, 'pdf', { name: n.players.find((p) => p.id === pick)?.name, moments: mine[pick] }, setNote))}>PDF</button>
          <button disabled={busy || !(mine[pick] || []).length} onClick={() => go('Άλμπουμ', () => M.album(n, 'zip', { name: n.players.find((p) => p.id === pick)?.name, moments: mine[pick] }, setNote))}>ZIP</button></div></div>}
      <h4>20.5.2 · Αυτόματο μοντάζ</h4>
      <div className="ca-row"><button disabled={busy} onClick={() => go('Μοντάζ', async () => { setItems(await M.montage(n)); return 'Ταινία βραδιάς στο χρονολόγιο'; })}>Ταινία βραδιάς</button>
        <button disabled={busy} onClick={() => go('Trailer', async () => { setItems(await M.montage(n, { short: true })); return 'Trailer στο χρονολόγιο'; })}>Trailer</button>
        <select value={projectId} onChange={(e) => { const p = projects.find((x) => x.id === e.target.value); setProjectId(e.target.value); if (p) { setItems(p.items); setVertical(p.vertical); setTrack(p.track); } }}><option value="">Αποθηκευμένα έργα…</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
    </>}
    {items.length > 0 && <>
      <h4>20.5.3 · Επεξεργασία ταινίας · {Math.round(M.filmLength(items) / 1000)}″</h4>
      <ol className="ca-timeline">{items.map((it, i) => <li key={it.id || i}>
        {it.url ? <img src={it.url} alt="" /> : <span className="ca-txt">Τ</span>}
        <input value={it.url ? it.caption || '' : it.text || ''} placeholder={it.url ? 'Κείμενο πάνω στην εικόνα' : 'Κείμενο'} onChange={(e) => upd(i, it.url ? { caption: e.target.value } : { text: e.target.value })} />
        <input type="number" min="1" max="20" value={it.secs} onChange={(e) => upd(i, { secs: Math.max(1, Math.min(20, +e.target.value || 3)) })} />
        <select value={it.transition || 'dissolve'} onChange={(e) => upd(i, { transition: e.target.value })}>{Object.entries(M.TRANSITIONS_FILM).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button onClick={() => move(i, -1)}>↑</button><button onClick={() => move(i, 1)}>↓</button><button onClick={() => setItems(items.filter((_, k) => k !== i))}>✕</button>
      </li>)}</ol>
      <div className="ca-row">
        <button onClick={() => setItems([...items, { id: Math.random().toString(36).slice(2), text: 'Νέο κείμενο', secs: 3, transition: 'dissolve' }])}>+ Κείμενο</button>
        <select value="" onChange={(e) => e.target.value && setItems([...items, { id: Math.random().toString(36).slice(2), url: e.target.value, secs: 3, transition: 'dissolve' }])}><option value="">+ Φωτογραφία από τη βιβλιοθήκη…</option>{photos.slice(0, 400).map((f) => <option key={f.url} value={f.url}>{f.name}</option>)}</select>
        <select value={track} onChange={(e) => setTrack(e.target.value)}><option value="">Χωρίς μουσική</option>{audio.map((f) => <option key={f.url} value={f.url}>{f.name}</option>)}</select>
        <label><input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} /> Κατακόρυφη (9∶16)</label>
      </div>
      <canvas ref={cv} className="ca-preview" width={640} height={360} />
      <div className="ca-row">
        <button onClick={preview}>▶ Προεπισκόπηση</button>
        <button disabled={busy} onClick={() => go('Αποθήκευση', saveProject)}>Αποθήκευση έργου</button>
        <button className="ca-gold" disabled={busy} onClick={() => go('Εξαγωγή', async () => { abort.current = new AbortController(); const ext = await M.exportMovie(items, { vertical, track, name: 'Deal-of-Tempations', signal: abort.current.signal, progress: setNote }); return 'Η ταινία κατέβηκε · ' + ext; })}>Εξαγωγή {vertical ? '9∶16' : '16∶9'}</button>
        {busy && <button onClick={() => abort.current?.abort()}>Ακύρωση</button>}
      </div>
      <p className="ca-muted">Η εφαρμογή δεν στέλνει υλικό σε κανέναν. Τα αρχεία κατεβαίνουν μόνο σε αυτόν τον υπολογιστή.</p>
    </>}
  </div>;
}

export default function CinemaAdmin() {
  const [tab, setTab] = useState('settings');
  const [cfg, setCfg] = useState(cinema());
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all([fetchOverrides(), fetchModesRecord(), appApi.entities.AppSetting.filter({ key: 'admin_factory_v15' }, { limit: 1 }), listMedia({ force: false }).catch(() => null)]).then(([a, b, c, files]) => {
      if (!alive) return;
      setCfg({ ...DEFAULTS, ...(a?.value?.cinema || {}) });
      setRows(libraryEntries(a?.value || {}, b?.value || {}, c.items?.[0]?.value || [], files));
    }).catch((e) => setNote(e.message));
    return () => { alive = false; };
  }, []);
  async function save(next) {
    setBusy(true); setNote('');
    try {
      const prev = { ...cfg }; delete prev.previous;
      const value = { ...next, previous: next.previous === null ? null : prev };
      const all = await patchOverrides((cur) => ({ ...cur, cinema: value }));
      applyMediaOverrides(all); setCinema(value); setCfg(value); setNote('Αποθηκεύτηκε · οι οθόνες το παίρνουν στην επόμενη φόρτωση.');
    } catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); }
  }
  return <section className="ca20">
    <header><h1>🎬 CINEMATIC</h1><nav>{[['settings', 'Ρυθμίσεις'], ['designer', 'Card Designer'], ['memory', 'Memory Studio'], ['deal', '💼 Deal Configurator']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</nav>{note && <span className="ca-note">{note}</span>}</header>
    {tab === 'settings' && <Settings cfg={cfg} save={save} busy={busy} />}
    {tab === 'designer' && <Designer cfg={cfg} save={save} busy={busy} rows={rows} />}
    {tab === 'memory' && <Memory />}
    {tab === 'deal' && <DealConfigurator />}
  </section>;
}
