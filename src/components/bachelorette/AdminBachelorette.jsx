import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { appApi, request } from '@/api/apiClient';
import { groupIntakes, BACH_FORM_TYPE } from '@/lib/bachIntake';
import { listBrideBooks, downloadBook, downloadBookPdf } from '@/lib/bachBook';
import { BACH_CARD_TITLE, BACH_COLORS, LIMITS, TICKLE_LEVELS, FORMAT_CHOICES, ROLES, BACH_PHOTOS } from '@/data/bachelorette';

// 24.0.0 · Admin → Παίκτριες → 👰 Bachelorette: κάθε βραδιά ως ενιαία ομάδα (Νύφη · Κουμπάρα · Καλεσμένες),
// κάρτα νύφης, μήτρα ορίων, εμφάνιση/χώρος, μυστικά (κρυφά από τη νύφη), σύνδεσμοι, έγκριση όλων, ημερομηνία & «Βιβλία της Νύφης».
const hexOf = (id) => BACH_COLORS.find((c) => c.id === id || c.hex === id)?.hex || '';
const days = (d) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return null; const [y, m, dd] = d.split('-').map(Number); const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((new Date(y, m - 1, dd) - t) / 864e5); };
const limitLabel = (id) => LIMITS.find((l) => l.id === id)?.label || id;

export default function AdminBachelorette() {
  const [records, setRecords] = useState(null);
  const [books, setBooks] = useState([]);
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    try {
      const d = await appApi.entities.PajamaIntake.filter({ formType: BACH_FORM_TYPE }, { sort: '-created_date', limit: 500 });
      setRecords(d?.items || d || []);
    } catch (e) { setRecords([]); setMsg(e?.message || 'Δεν φορτώθηκαν οι φόρμες.'); }
    listBrideBooks().then(setBooks).catch(() => setBooks([]));
  }, []);
  useEffect(() => { load(); }, [load]);
  const groups = useMemo(() => groupIntakes(records || []), [records]);

  const approveAll = async (g) => {
    setMsg('Έγκριση…');
    let n = 0;
    for (const r of g.records.filter((x) => !x.approved)) {
      try { await request('POST', `/api/entities/intake-approvals/PajamaIntake/${encodeURIComponent(r.id)}`, {}); n += 1; } catch { /* συνεχίζει με τις υπόλοιπες */ }
    }
    setMsg(`✅ Εγκρίθηκαν ${n} — φεύγει το email «Είσαι στη λίστα της Νύφης ✨».`);
    load();
  };
  const setDate = async (g, value) => {
    if (!value) return;
    const iso = new Date(value).toISOString();
    for (const r of g.records) { try { await appApi.entities.PajamaIntake.update(r.id, { calendarDate: iso }); } catch { /* */ } }
    setMsg('📅 Ορίστηκε η βραδιά — η υπενθύμιση φεύγει ~1 μέρα πριν.');
    load();
  };
  const dropSecret = async (r, i) => {
    const secrets = (r.secrets || []).filter((_, j) => j !== i);
    await appApi.entities.PajamaIntake.update(r.id, { secrets });
    load();
  };
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); setMsg('🔗 Αντιγράφηκε.'); } catch { setMsg(text); } };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-f4a7b9,#F4A7B9)_40%,transparent)] p-4" style={{ background: 'linear-gradient(135deg,var(--pg-3a1530,#3A1530),var(--pg-24101f,#24101F))' }}>
        <div className="text-xs font-bold uppercase tracking-[0.2em] text-[color:var(--pg-f4a7b9,#F4A7B9)]">Bachelorette Edition</div>
        <div className="text-xl font-black text-white">{BACH_CARD_TITLE}</div>
        <p className="mt-1 text-sm text-white/75">Φόρμα: <code>/bachelorette</code> (Δρόμος Α — Νύφη · Δρόμος Β — Κουμπάρα · σύνδεσμος καλεσμένων). Στο Tablet: Νέα βραδιά → <b>👰 Στήσε Bachelorette</b> → διάλεξε την ομάδα. Τίποτα δεν ξαναπληκτρολογείται.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="rounded-full bg-[color:var(--pg-f4a7b9,#F4A7B9)] px-4 py-2 text-sm font-bold text-black" onClick={() => copy(`${window.location.origin}/bachelorette`)}>🔗 Αντιγραφή συνδέσμου φόρμας</button>
          <button type="button" className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white" onClick={load}>↻ Ανανέωση</button>
        </div>
      </div>
      {msg && <div className="rounded-xl bg-white/10 px-3 py-2 text-sm">{msg}</div>}
      {records === null && <div className="text-sm opacity-70">Φόρτωση…</div>}
      {records && !groups.length && <div className="rounded-2xl bg-white/5 p-4 text-sm opacity-80">Καμία φόρμα Bachelorette ακόμη.</div>}

      {groups.map((g) => {
        const d = days(g.weddingDate);
        const all = [g.bride, g.kumpara, ...g.guests].filter(Boolean);
        const color = hexOf(g.color);
        const expanded = open === g.id;
        const base = window.location.origin;
        const brideQ = g.brideName ? `&bride=${encodeURIComponent(g.brideName)}` : '';
        return (
          <div key={g.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[color:var(--pg-121214,#121214)]">
            <button type="button" onClick={() => setOpen(expanded ? '' : g.id)} className="flex w-full flex-wrap items-center gap-3 p-4 text-left">
              <span className="rounded-full px-2 py-0.5 text-[11px] font-black text-black" style={{ background: color || 'var(--pg-f4a7b9,#F4A7B9)' }}>👰 Bachelorette</span>
              <span className="text-lg font-black text-white">👑 {g.brideName || '—'}</span>
              <span className="text-xs text-white/60">{FORMAT_CHOICES.find((f) => f.id === g.format)?.label || g.format}</span>
              {d != null && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">💍 {d >= 0 ? `${d} μέρες ως τον γάμο` : 'ο γάμος έγινε'}</span>}
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">📝 {all.length}{g.guestsWanted ? `/${g.guestsWanted}` : ''} φόρμες · ✅ {g.approved}</span>
              {g.pool === 'yes' && <span title="Πισίνα" className="text-lg">🏊</span>}
              {g.pool === 'no' && <span title="Χωρίς πισίνα" className="text-lg opacity-60">🚫🏊</span>}
              {g.surprise && <span title="Έκπληξη για τη νύφη" className="text-lg">🎁</span>}
              {g.noAlcohol && <span title="Κάποια θέλει χωρίς αλκοόλ" className="text-lg">🧃</span>}
              {color && <span title="Χρώμα bachelorette" className="h-5 w-5 rounded-full ring-1 ring-white/40" style={{ background: color }} />}
              <span className="ml-auto text-xs text-white/50">{g.id}</span>
            </button>
            {expanded && (
              <div className="space-y-4 border-t border-white/10 p-4 text-sm text-white">
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="rounded-full bg-[#30D158] px-4 py-2 font-bold text-black disabled:opacity-40" disabled={!g.pending} onClick={() => approveAll(g)}>✅ Έγκριση όλων ({g.pending})</button>
                  <label className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1">📅 Βραδιά <input type="datetime-local" className="min-w-0 bg-transparent text-[16px]" onChange={(e) => setDate(g, e.target.value)} /></label>
                  {/* 34.0.0 · Εικόνα 6: ο σύνδεσμος φέρνει έτοιμα Νύφη & ημερομηνία· μετά την έγκριση γράφει «ΕΓΚΕΚΡΙΜΕΝΗ ΒΡΑΔΙΑ» */}
                  <button type="button" className="rounded-full border border-white/20 px-3 py-2" onClick={() => copy(`${base}/forms?mode=bachelorette&group=${g.id}&role=guest${brideQ}${(g.eventDate || g.weddingDate) ? `&date=${String(g.eventDate || g.weddingDate).slice(0, 10)}` : ''}${g.approved > 0 ? '&ok=1' : ''}`)}>🔗 Σύνδεσμος καλεσμένων</button>
                  <button type="button" className="rounded-full border border-white/20 px-3 py-2" onClick={() => copy(`${base}/bachelorette?group=${g.id}&role=bride`)}>👑 Σύνδεσμος νύφης</button>
                </div>

                {g.bride && (
                  <section className="rounded-2xl p-3" style={{ background: 'rgba(243,223,174,.08)', boxShadow: 'inset 0 0 0 1px rgba(243,223,174,.45)' }}>
                    <div className="font-black text-[color:var(--pg-f3dfae,#F3DFAE)]">👑 Κάρτα της Νύφης · {g.bride.name}</div>
                    <div className="mt-1 text-xs opacity-85">💍 Γάμος: {g.bride.weddingDate || g.weddingDate || '—'} · 🤵 {g.bride.groomName || g.groomName || '—'}{g.bride.relationYears ? ` · μαζί ${g.bride.relationYears}` : ''}</div>
                    <div className="mt-1">{(g.bride.limitsNo || []).length ? `⛔ ${(g.bride.limitsNo || []).map(limitLabel).join(' · ')}` : '✅ Χωρίς δηλωμένα «όχι»'}</div>
                    {g.bride.limitsText && <div className="opacity-85">📝 «Τι δεν θέλει να γίνει»: {g.bride.limitsText}</div>}
                    <div className="opacity-80">🪶 {TICKLE_LEVELS[Math.max(0, (Number(g.bride.ticklish) || 3) - 1)]} · 🦶 {g.bride.footSensitivity || 3}/5{g.bride.noAlcohol ? ' · 🧃 χωρίς αλκοόλ' : ''}{g.bride.health ? ` · 🩺 ${g.bride.health}` : ''}</div>
                  </section>
                )}

                <section className="overflow-x-auto">
                  <div className="mb-1 font-bold">👗 Εμφάνιση & χώρος</div>
                  <table className="w-full min-w-[680px] text-xs">
                    <thead><tr className="text-left opacity-70"><th className="p-1">Παίκτρια</th><th className="p-1">Ρόλος / σχέση</th><th className="p-1">Ρούχα</th><th className="p-1">Παπούτσια</th><th className="p-1">Μαγιό</th><th className="p-1">Πιτζάμες</th><th className="p-1">Νύχια</th><th className="p-1">Χρώμα</th><th className="p-1">Φόρμα</th></tr></thead>
                    <tbody>
                      {all.map((r) => (
                        <tr key={r.id} className="border-t border-white/10">
                          <td className="p-1 font-semibold">{ROLES[r.bachRole]?.icon} {r.name}<span className="block opacity-60">{r.email}</span></td>
                          <td className="p-1">{ROLES[r.bachRole]?.label}{r.relation ? ` · ${r.relation}` : ''}</td>
                          <td className="p-1">{r.outfit || '—'}{r.dressCode ? <span className="block opacity-70">dress code: {r.dressCode}</span> : null}</td>
                          <td className="p-1">{r.shoes || '—'}{r.shoeSize ? ` (${r.shoeSize})` : ''}{r.socks ? ` · κάλτσες ${r.socks}` : ''}</td>
                          <td className="p-1">{r.swimsuit ? '👙' : '—'}</td>
                          <td className="p-1">{r.pajamas || '—'}</td>
                          <td className="p-1">{r.nailColor || '—'}</td>
                          <td className="p-1">{hexOf(r.bachColor) ? <span className="inline-block h-4 w-4 rounded-full align-middle" style={{ background: hexOf(r.bachColor) }} /> : '—'}</td>
                          {/* 34.0.0 · κατάσταση φόρμας: Υποβλήθηκε → Αναμονή έγκρισης → Εγκρίθηκε */}
                          <td className="p-1 whitespace-nowrap">{r.approved ? <span className="rounded-full bg-[#30D158]/25 px-2 py-0.5 font-bold text-[#9CF0B4]">✅ Εγκρίθηκε</span> : <span className="rounded-full bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_20%,transparent)] px-2 py-0.5 font-bold text-[color:var(--pg-e8c26b,#E8C26B)]">📝 Υποβλήθηκε · ⏳ Αναμονή έγκρισης</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-1 text-xs opacity-70">{g.pool === 'yes' ? '🏊 Ο χώρος έχει πισίνα' : g.pool === 'no' ? 'Χωρίς πισίνα' : 'Πισίνα: δεν δηλώθηκε'}{g.surprise ? ' · 🎁 Έκπληξη για τη νύφη' : ''}{g.eventDate ? ` · ζητούμενη ημερομηνία ${g.eventDate}` : ''}</div>
                </section>

                <section className="overflow-x-auto">
                  <div className="mb-1 font-bold">🛡️ Μήτρα ορίων & ασφάλειας</div>
                  <table className="w-full min-w-[680px] text-xs">
                    <thead><tr><th className="p-1 text-left">Παίκτρια</th>{LIMITS.map((l) => <th key={l.id} title={l.label} className="p-1">{l.icon}</th>)}<th className="p-1">🪶</th><th className="p-1">🧃</th></tr></thead>
                    <tbody>{all.map((r) => (
                      <tr key={r.id} className="border-t border-white/10"><td className="p-1">{ROLES[r.bachRole]?.icon} {r.name}</td>{LIMITS.map((l) => <td key={l.id} className="p-1 text-center">{(r.limitsNo || []).includes(l.id) ? '⛔' : '·'}</td>)}<td className="p-1 text-center">{r.ticklish || 3}</td><td className="p-1 text-center">{r.noAlcohol ? '✓' : ''}</td></tr>
                    ))}</tbody>
                  </table>
                  {all.filter((r) => r.limitsText).map((r) => <div key={r.id} className="text-xs opacity-85">📝 <b>{r.name}</b>: «{r.limitsText}»</div>)}
                </section>

                <details className="rounded-2xl bg-white/5 p-3">
                  <summary className="cursor-pointer font-bold">🤫 Μυστικά & ιστορίες (κρυφά από τη νύφη) · {all.reduce((n, r) => n + (r.secrets || []).length, 0)}</summary>
                  <p className="mt-1 text-xs opacity-70">Έλεγξέ τα πριν μπουν στο «Ποια το είπε;» και στο «Βιβλίο της Νύφης». Ό,τι δεν θέλεις, σβήσ' το.</p>
                  {all.filter((r) => r.bachRole !== 'bride').flatMap((r) => (r.secrets || []).map((s, i) => (
                    <div key={`${r.id}${i}`} className="mt-1 flex items-start gap-2 rounded-xl bg-black/30 p-2">
                      <span className="min-w-0 flex-1">«{s}» <span className="opacity-60">— {r.name}</span></span>
                      <button type="button" className="min-h-[44px] px-3 text-sm underline" onClick={() => dropSecret(r, i)}>σβήσιμο</button>
                    </div>
                  )))}
                </details>
              </div>
            )}
          </div>
        );
      })}

      <section className="space-y-2 rounded-2xl border border-white/10 bg-[color:var(--pg-121214,#121214)] p-4 text-white">
        <div className="font-bold">📖 Βιβλία της Νύφης (αρχείο)</div>
        {!books.length && <div className="text-sm opacity-60">Κανένα ακόμη — αποθηκεύεται από το Tablet στο Φινάλε.</div>}
        {books.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1">👰 <b>{b.brideName}</b>{b.savedAt ? ` · ${new Date(b.savedAt).toLocaleDateString('el-GR')}` : ''} · 👑 Νικήτρια: {b.winner?.name || '—'} · 💐 {b.kumpara || '—'} · {(b.moments || []).length} στιγμές</span>
            <button type="button" className="rounded-full bg-[color:var(--pg-f4a7b9,#F4A7B9)] px-3 py-1 text-xs font-bold text-black" onClick={() => downloadBookPdf(b).catch((e) => window.alert(`Δεν έγινε PDF: ${e?.message || 'σφάλμα'}`))}>📕 PDF</button>
            <button type="button" className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold" onClick={() => downloadBook(b)}>⬇️ HTML</button>
          </div>
        ))}
      </section>

      <details className="rounded-2xl border border-white/10 bg-[color:var(--pg-121214,#121214)] p-4 text-sm text-white">
        <summary className="cursor-pointer font-bold">🖼️ Εικόνες του Bachelorette (προαιρετικές)</summary>
        <p className="mt-1 text-xs opacity-70">Ανεβαίνουν από Περιεχόμενο → Όλες οι θέσεις → «👰 Bachelorette». Χωρίς εικόνα, οι οθόνες δείχνουν emoji και το χρώμα της βραδιάς.</p>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">{BACH_PHOTOS.map(([g, id, l]) => <li key={id} className="rounded-lg bg-white/5 px-2 py-1"><code className="text-[11px] opacity-70">{id}</code> · {g} · {l}</li>)}</ul>
      </details>
    </div>
  );
}
