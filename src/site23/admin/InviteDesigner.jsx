// 23.4.2 · INVITATION DESIGNER · πρότυπα προσκλήσεων με φόντο, φωτογραφία, χρώματα, λογότυπο, γραμματοσειρά, κείμενο, μουσική,
// animation ανοίγματος, κουμπιά, προσωπικά στοιχεία και προεπισκόπηση σε κινητό και υπολογιστή. Αποθηκεύεται στο πρόχειρο του Site.
import React, { useEffect, useState } from 'react';
import { TEMPLATE_KINDS, OPEN_ANIMS, FONTS, FIELDS, newTemplate } from '../model';
import { loadDraft, saveDraft } from '../store';
import Invitation from '../Invitation';
import { DEMO_ME } from '../Me';
import { MediaPick } from './SiteManager';
import '../site23.css';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

export default function InviteDesigner() {
  const [c, setC] = useState(null), [sel, setSel] = useState('classic'), [view, setView] = useState('mobile'), [k, setK] = useState(0), [note, setNote] = useState('');
  useEffect(() => { loadDraft().then(setC).catch((e) => setNote(e.message)); }, []);
  if (!c) return <div className="ca-pane"><p>{note || '…'}</p></div>;
  const t = c.templates.find((x) => x.id === sel) || c.templates[0];
  const set = (o) => setC((x) => ({ ...x, templates: x.templates.map((y) => (y.id === t.id ? { ...y, ...o } : y)) }));
  const save = async () => { setNote(''); try { await saveDraft(c); setNote('Αποθηκεύτηκε στο πρόχειρο του Site · ισχύει μετά τη δημοσίευση (Site → Δημοσίευση).'); } catch (e) { setNote(e.message); } };
  return <div className="ca-pane s23a">
    <div className="ca-row">{c.templates.map((x) => <button key={x.id} aria-pressed={sel === x.id} onClick={() => setSel(x.id)}>{x.name}</button>)}
      <button onClick={() => { const id = 'custom' + Date.now().toString(36); setC((x) => ({ ...x, templates: [...x.templates, { ...newTemplate('custom'), id, name: 'Νέο πρότυπο' }] })); setSel(id); }}>＋ Δικό σου πρότυπο</button>
      <button onClick={save}>💾 Αποθήκευση</button>{note && <span className="ca-note">{note}</span>}</div>
    <div className="s23a-split">
      <div className="ca-grid">
        <label>Όνομα <input value={t.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Είδος <select value={t.kind} onChange={(e) => set({ kind: e.target.value })}>{TEMPLATE_KINDS.map(([kk, l]) => <option key={kk} value={kk}>{l}</option>)}</select></label>
        <label>Χρώμα φόντου <input type="color" value={t.bg} onChange={(e) => set({ bg: e.target.value })} /></label>
        <label>Χρυσό / έμφαση <input type="color" value={t.gold} onChange={(e) => set({ gold: e.target.value })} /></label>
        <label>Χρώμα κειμένου <input type="color" value={t.ink} onChange={(e) => set({ ink: e.target.value })} /></label>
        <label>Γραμματοσειρά <select value={t.font} onChange={(e) => set({ font: e.target.value })}>{FONTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label><input type="checkbox" checked={t.logo} onChange={(e) => set({ logo: e.target.checked })} /> Λογότυπο</label>
        <label>Κείμενο λογότυπου <input value={t.logoText} onChange={(e) => set({ logoText: e.target.value })} /></label>
        <label>Τίτλος ({'{name}'} = όνομα) <input value={t.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label>Κείμενο ({'{name}'}, {'{experience}'}, {'{date}'})<textarea rows={4} value={t.text} onChange={(e) => set({ text: e.target.value })} /></label>
        <label>Κουμπί φακέλου <input value={t.button} onChange={(e) => set({ button: e.target.value })} /></label>
        <label>Animation ανοίγματος <select value={t.anim} onChange={(e) => set({ anim: e.target.value })}>{OPEN_ANIMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label>Κουμπιά · «κείμενο = σύνδεσμος»<textarea rows={2} value={(t.buttons || []).map((b) => `${b.label} = ${b.href}`).join('\n')} onChange={(e) => set({ buttons: lines(e.target.value).map((l) => { const [label, ...h] = l.split('='); return { label: label.trim(), href: h.join('=').trim() }; }).filter((b) => b.label && b.href) })} /></label>
        <fieldset style={{ gridColumn: '1/-1' }}><legend>Προσωπικά στοιχεία στην πρόσκληση</legend>{FIELDS.map(([f, l]) => <label key={f}><input type="checkbox" checked={(t.fields || []).includes(f)} onChange={(e) => set({ fields: e.target.checked ? [...(t.fields || []), f] : (t.fields || []).filter((x) => x !== f) })} /> {l}</label>)}</fieldset>
        <div style={{ gridColumn: '1/-1' }}><small>Φόντο (εικόνα)</small><MediaPick value={t.bgImage} multi={false} onChange={(v) => set({ bgImage: v })} /></div>
        <div style={{ gridColumn: '1/-1' }}><small>Φωτογραφία</small><MediaPick value={t.photo} multi={false} onChange={(v) => set({ photo: v })} /></div>
        <div style={{ gridColumn: '1/-1' }}><small>Μουσική</small><MediaPick value={t.music} multi={false} kind="any" onChange={(v) => set({ music: v })} /></div>
        {c.templates.length > 1 && <div className="ca-row"><button onClick={() => { setC((x) => ({ ...x, templates: x.templates.filter((y) => y.id !== t.id) })); setSel(c.templates[0].id); }}>🗑 Διαγραφή προτύπου</button></div>}
      </div>
      <div>
        <div className="ca-row">{[['mobile', '📱 Κινητό'], ['desktop', '🖥 Υπολογιστής']].map(([v, l]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{l}</button>)}<button onClick={() => setK(k + 1)}>↻ Ξανά από τον φάκελο</button></div>
        <div className={`s23a-invprev is-${view}`}><Invitation key={k + t.id + t.anim} t={t} v={{ ...DEMO_ME, location: 'Τοποθεσία', instructions: 'Προσωπικές οδηγίες της διοργανώτριας.', duration: 'Διάρκεια' }} /></div>
      </div>
    </div>
  </div>;
}
