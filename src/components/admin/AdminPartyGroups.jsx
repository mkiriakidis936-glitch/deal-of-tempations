// 34.3.0 · Link παρέας και ποια συμπλήρωσε / εκκρεμεί / εγκρίθηκε.
import { useEffect, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { FORMATS } from '@/data/modes/campaignContent';
import { newGroup, cleanGroup, VIBES, groupLink, groupStatus } from '@/lib/partyGroup';

const LABEL = { approved: '✅ Εγκρίθηκε', pending: '🕓 Περιμένει έγκριση', missing: '✉️ Δεν συμπλήρωσε' };
const KEY = 'dot_party_groups';
const field = 'w-full rounded-xl bg-black/30 p-3';

export default function AdminPartyGroups() {
  const [groups, setGroups] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } });
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(groups)); } catch { /* μόνο μνήμη */ } }, [groups]);
  const load = () => appApi.entities.PajamaIntake.list('-created_date', 500).then((r) => { setRecords(r?.items || (Array.isArray(r) ? r : [])); setError(''); }).catch(() => setError('Δεν φορτώθηκαν οι αιτήσεις.'));
  useEffect(() => { load(); }, []);
  const edit = (code, patch) => setGroups((all) => all.map((g) => (g.group === code ? { ...g, ...patch } : g)));
  // Κωδικοί που ήρθαν από αιτήσεις αλλά φτιάχτηκαν σε άλλη συσκευή.
  const known = new Set(groups.map((g) => g.group));
  const extra = [...new Set(records.map((r) => cleanGroup(r.partyGroup)).filter((c) => c && !known.has(c)))].map((group) => ({ group }));

  return (
    <details className="mb-4 rounded-2xl border border-white/10 p-4">
      <summary className="cursor-pointer font-bold">👯 Κωδικοί παρέας</summary>
      <div className="mt-3 flex gap-2">
        <button type="button" className="ui-btn" onClick={() => setGroups((g) => [{ group: newGroup(), date: '', format: 'h48', names: '' }, ...g])}>+ Νέα παρέα</button>
        <button type="button" className="ui-btn" onClick={load}>Ανανέωση</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {[...groups, ...extra].map((g) => {
        const rows = groupStatus(records, g.group, (g.names || '').split('\n'));
        const link = groupLink(window.location.origin, g);
        return (
          <div key={g.group} className="mt-3 space-y-2 rounded-xl bg-white/5 p-3">
            <b>{g.group}</b>
            {known.has(g.group) && (
              <>
                <input type="date" aria-label="Ημερομηνία βραδιάς" className={field} value={g.date} onChange={(e) => edit(g.group, { date: e.target.value })} />
                <select aria-label="Διάρκεια" className={field} value={g.format} onChange={(e) => edit(g.group, { format: e.target.value })}>
                  {Object.values(FORMATS).map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
                <select aria-label="Ύφος βραδιάς" className={field} value={g.vibe || ''} onChange={(e) => edit(g.group, { vibe: e.target.value })}>
                  <option value="">Ύφος: όποιο να ’ναι</option>
                  {Object.entries(VIBES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
                <textarea aria-label="Καλεσμένες, μία ανά γραμμή" placeholder="Καλεσμένες που περιμένεις, μία ανά γραμμή" rows={3} className={field} value={g.names} onChange={(e) => edit(g.group, { names: e.target.value })} />
                <input readOnly aria-label="Link πρόσκλησης" className={field} value={link} onFocus={(e) => e.target.select()} />
                <button type="button" className="ui-btn" onClick={() => navigator.clipboard?.writeText(link).catch(() => setError('Αντίγραψε το link με το χέρι.'))}>📋 Αντιγραφή link</button>
              </>
            )}
            {rows.map((r, i) => <div key={i} className="flex justify-between gap-2 text-sm"><span>{r.name}</span><span>{LABEL[r.state]}</span></div>)}
          </div>
        );
      })}
    </details>
  );
}
