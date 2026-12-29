import React, { useState } from 'react';
import { downloadNightBookPdf } from '@/lib/nightBook'; // 27.0.0
import ComicPanel from '@/components/comic/ComicPanel';
import ComicButton from '@/components/comic/ComicButton';
import { GAME_MODES, RETIRED_GAME_MODES, INTENSITY_LEVELS } from '@/data/gameConfig';
import { calculateMostWanted } from '@/lib/gameLogic';
import { listSnapshots, restoreSnapshot } from '@/lib/sessionSnapshots';
import { photoFor } from '@/lib/openPhotos'; // 27.1.2

// 23.3.0 · Upgrade 2.0 / 7β: φίλτρα παρτίδων (μόνο ανάγνωση).
const sessionKind = (s) => {
  const st = s.state || {};
  if (st.rehearsal || st.mg?.rehearsal) return 'rehearsal';
  if (Number(st.stage ?? 0) >= 3 || st.mg?.movieWinner || st.mg?.finishedAll) return 'done';
  return 'open';
};
export function filterSessions(sessions = [], { q = '', mode = '', kind = '', from = '' } = {}) {
  const needle = q.trim().toLowerCase();
  const since = from ? Date.parse(from) : 0;
  return sessions.filter((s) => {
    const st = s.state || {};
    if (mode && (st.mode || s.mode) !== mode) return false;
    if (kind && sessionKind(s) !== kind) return false;
    if (since && (Date.parse(s.created_date || '') || 0) < since) return false;
    if (needle && !String(s.sessionCode || '').toLowerCase().includes(needle) && !(st.players || []).some((p) => String(p.name || '').toLowerCase().includes(needle))) return false;
    return true;
  });
}

// 23.3.0 · Upgrade 2.0 / 7α: κινήσεις της βραδιάς (ημερολόγιο Ταινίας + γενικό), με αναζήτηση.
function SessionLog({ state }) {
  const [q, setQ] = React.useState('');
  const all = [...(state.mg?.cg?.log || []), ...(state.mg?.log || [])].filter((l) => l?.text).sort((a, b) => (b.t || 0) - (a.t || 0));
  if (!all.length) return null;
  const rows = q ? all.filter((l) => l.text.toLowerCase().includes(q.toLowerCase())) : all;
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-xs font-bold">🎬 Κινήσεις βραδιάς ({all.length}):</div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Αναζήτηση…" aria-label="Αναζήτηση στις κινήσεις" className="rounded bg-background/10 px-2 py-0.5 text-xs" />
      </div>
      <div className="max-h-48 overflow-y-auto space-y-0.5 text-xs bg-background/5 rounded p-2">
        {rows.slice(0, 150).map((l, i) => (
          <div key={i} className="truncate"><span className="text-foreground/40 tabular-nums">{l.t ? new Date(l.t).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }) : ''}</span> {l.text}</div>
        ))}
      </div>
    </div>
  );
}

// 23.3.0 · Upgrade 2.0 / 1γ: αντίγραφα της παρτίδας στον server, με «Επαναφορά».
function SessionSnapshots({ session }) {
  const [list, setList] = React.useState(null);
  const [busy, setBusy] = React.useState('');
  const load = () => listSnapshots(session.sessionCode).then(setList).catch(() => setList([]));
  React.useEffect(() => { load(); }, [session.sessionCode]);  
  async function restore(snap) {
    if (!confirm(`Επαναφορά της ${session.sessionCode} στο «${snap.label}» (${new Date(snap.created_date).toLocaleString('el-GR')});\nΠρώτα κρατιέται στιγμιότυπο της τωρινής κατάστασης. Καλύτερα με το Tablet σε Διάλειμμα.`)) return;
    setBusy(snap.id);
    try { await restoreSnapshot(session, snap); window.alert('Έγινε επαναφορά.'); load(); }
    catch (e) { window.alert(e.message || 'Η επαναφορά απέτυχε.'); }
    finally { setBusy(''); }
  }
  if (list === null) return <div className="text-xs opacity-60">Φόρτωση στιγμιότυπων…</div>;
  return (
    <div>
      <div className="text-xs font-bold mb-1">💾 Στιγμιότυπα βραδιάς · αναίρεση ({list.length}):</div>
      {list.length === 0 ? <div className="text-xs opacity-60">Κανένα ακόμα (γίνεται αυτόματα σε κάθε κλείσιμο πράξης).</div> : (
        <div className="max-h-40 overflow-y-auto space-y-1 text-xs bg-background/5 rounded p-2">
          {list.map((snap) => (
            <div key={snap.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{new Date(snap.created_date).toLocaleString('el-GR')} · {snap.label}</span>
              <ComicButton variant="yellow" size="sm" disabled={!!busy} onClick={() => restore(snap)}>{busy === snap.id ? '⏳' : '↩ Επαναφορά'}</ComicButton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const MODE_NAMES = Object.fromEntries([...GAME_MODES, ...RETIRED_GAME_MODES].map((m) => [m.id, m.name]));
const INT_NAMES = Object.fromEntries(INTENSITY_LEVELS.map((i) => [i.id, `${i.icon} ${i.name}`]));
const STAGE_NAMES = { 0: 'Στάδιο 0', 1: 'Στάδιο 1', 2: 'Στάδιο 2', 3: 'Στάδιο 3' };

export default function AdminSessions({ activeSession, sessions, loading, onSelect, onDelete, onRestart }) {
  const [expanded, setExpanded] = useState(null);
  const [filters, setFilters] = useState({ q: '', mode: '', kind: '', from: '' }); // 23.3.0 · 7β
  const setF = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  function handleRestart(s) {
    if (!confirm(`Ολικό restart συνεδρίας ${s.sessionCode}; Θα μηδενιστούν ποινές, θέσεις, ιστορικό και ενεργή κάρτα (οι παίκτριες και η ρύθμιση παραμένουν).`)) return;
    onRestart && onRestart(s);
  }

  async function handleDeleteCurrent() {
    if (sessions.length === 0) return;
    const current = activeSession;
    if(!current)return;
    if (!confirm(`Διαγραφή ΤΡΕΧΟΥΣΑΣ συνεδρίας ${current.sessionCode}; Αμετάκλητο.`)) return;
    try { await onDelete(current.id); }
    catch (error) { window.alert(error.message || 'Η διαγραφή της συνεδρίας απέτυχε.'); }
  }

  if (loading) {
    return <ComicPanel className="bg-card text-center py-8"><div className="font-heading text-2xl comic-pulse">Φόρτωση...</div></ComicPanel>;
  }

  if (sessions.length === 0) {
    return (
      <ComicPanel className="bg-card text-center py-8">
        <div className="text-4xl mb-2">📭</div>
        <div className="font-heading text-xl">Δεν υπάρχουν συνεδρίες</div>
        <div className="text-sm text-foreground/60 mt-1">Δημιούργησε νέο παιχνίδι από το Tablet (/) για να ξεκινήσεις.</div>
      </ComicPanel>
    );
  }

  return (
    <div className="space-y-2">
      {activeSession && <ComicPanel className="bg-destructive/20 border-2 border-destructive/40 flex items-center justify-between flex-wrap gap-2">
        <div className="text-sm">
          <div className="font-heading text-lg">⚡ Τρέχουσα συνεδρία</div>
          <div className="text-xs text-foreground/70">{activeSession.sessionCode} — {STAGE_NAMES[(activeSession.state || {}).stage] || '—'}</div>
        </div>
        <ComicButton variant="red" size="sm" onClick={handleDeleteCurrent}>
          🗑️ Διαγραφή τρέχουσας
        </ComicButton>
      </ComicPanel>}
      {/* 23.3.0 · Upgrade 2.0 / 7β: φίλτρα */}
      <ComicPanel className="bg-card flex flex-wrap items-center gap-2 text-xs">
        <input value={filters.q} onChange={setF('q')} placeholder="Κωδικός ή όνομα παίκτριας" aria-label="Αναζήτηση παρτίδας" className="rounded bg-background/10 px-2 py-1" />
        <select value={filters.mode} onChange={setF('mode')} aria-label="Mode" className="rounded bg-background/10 px-2 py-1">
          <option value="">Όλα τα modes</option>
          {[...new Set(sessions.map((x) => x.state?.mode || x.mode).filter(Boolean))].map((m) => <option key={m} value={m}>{MODE_NAMES[m] || m}</option>)}
        </select>
        <select value={filters.kind} onChange={setF('kind')} aria-label="Κατάσταση" className="rounded bg-background/10 px-2 py-1">
          <option value="">Όλες</option><option value="open">Ανοιχτές</option><option value="done">Ολοκληρωμένες</option><option value="rehearsal">Πρόβες</option>
        </select>
        <label className="flex items-center gap-1">Από <input type="date" value={filters.from} onChange={setF('from')} className="rounded bg-background/10 px-2 py-1" /></label>
        <span className="opacity-60">{filterSessions(sessions, filters).length}/{sessions.length}</span>
      </ComicPanel>
      {filterSessions(sessions, filters).map((s) => {
        const state = s.state || {};
        const players = state.players || [];
        const mostWanted = calculateMostWanted(players);
        const isExpanded = expanded === s.id;
        return (
          <ComicPanel key={s.id} className="bg-card">
            <div
              className="flex items-center justify-between gap-2 cursor-pointer"
              onClick={() => setExpanded(isExpanded ? null : s.id)}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {photoFor(s.sessionCode) && <img src={photoFor(s.sessionCode)} alt="" loading="lazy" className="h-12 w-20 shrink-0 rounded-lg object-cover" />}{/* 27.1.2 · μικρή φωτογραφία ανά παρτίδα */}
                <div className="font-heading text-lg bg-background text-primary px-2 py-0.5 rounded">{s.sessionCode}</div>
                <div className="text-xs">
                  <span className="font-bold">{MODE_NAMES[state.mode || s.mode] || state.mode || '—'}</span>
                  {' · '}
                  <span>{INT_NAMES[state.intensity || s.intensity] || state.intensity || '—'}</span>
                  {' · '}
                  <span>{STAGE_NAMES[state.stage] || `Στάδιο ${state.stage}`}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="bg-tarot-wine/30 px-2 py-0.5 rounded-full font-bold">👥 {players.length}</span>
                {mostWanted && <span className="bg-destructive/30 px-2 py-0.5 rounded-full font-bold">⭐ {mostWanted.name}</span>}
                <span>{isExpanded ? '▲' : '▼'}</span>
              </div>
            </div>

            {isExpanded && (
              <div className="mt-3 pt-3 border-t-2 border-border/10 space-y-3">
                {/* 27.0.0 · Βιβλίο της Βραδιάς (PDF) για κανονική βραδιά της Ταινίας */}
                {state.mg?.cg && !state.mg.cg.bach && (
                  <button type="button" className="a2-btn a2-btn--gold" onClick={() => downloadNightBookPdf(state.mg.cg, players, { winnerId: state.mg.movieWinner, code: s.code || state.code || '', snaps: state.snaps || [] }).catch(() => {})}>📕 Βιβλίο της Βραδιάς (PDF)</button>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {players.map((p) => (
                    <div key={p.id} className="comic-panel-sm p-2 text-xs">
                      <div className="font-bold truncate">{p.name}</div>
                      <div className="flex justify-between text-foreground/60">
                        <span>Ποινή: {p.penaltyStep || 0}</span>
                        <span>🎟️ {p.tokens || 0}</span>
                      </div>
                      <div className="flex justify-between text-foreground/60">
                        <span>${(p.bounty || 0).toLocaleString()}</span>
                        {p.role && <span>🎭</span>}
                        {p.team && <span className="font-bold">{p.team}</span>}
                      </div>
                    </div>
                  ))}
                </div>

                {state.history && state.history.length > 0 && (
                  <div>
                    <div className="text-xs font-bold mb-1">📜 Ιστορικό ({state.history.length} συμβάντα):</div>
                    <div className="max-h-32 overflow-y-auto space-y-0.5 text-xs bg-background/5 rounded p-2">
                      {state.history.slice(0, 15).map((h, i) => (
                        <div key={i} className="truncate">
                          <span className="text-foreground/40">#{state.history.length - i}</span>{' '}
                          <span className="font-bold">{h.type}</span>
                          {h.player && ` — ${h.player}`}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <SessionLog state={state} />

                <SessionSnapshots session={s} />

                <div className="flex gap-2 flex-wrap">
                  <ComicButton variant="magenta" size="sm" onClick={() => onSelect(s)}>
                    ✏️ Επεξεργασία παικτριών
                  </ComicButton>
                  <ComicButton variant="yellow" size="sm" onClick={() => handleRestart(s)}>
                    🔄 Ολικό ΕΠΑΝΕΚΚΙΝΗΣΗ
                  </ComicButton>
                  <ComicButton
                    variant="red"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Διαγραφή συνεδρίας ${s.sessionCode};`)) Promise.resolve(onDelete(s.id)).catch((error) => window.alert(error.message || 'Η διαγραφή της συνεδρίας απέτυχε.'));
                    }}
                  >
                    🗑️ Διαγραφή
                  </ComicButton>
                </div>
              </div>
            )}
          </ComicPanel>
        );
      })}
    </div>
  );
}