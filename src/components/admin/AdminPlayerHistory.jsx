import React, { useEffect, useMemo, useState } from 'react';
import { appApi, request } from '@/api/apiClient';
import { modeDisplayName } from '@/data/gameConfig';
import { GAMES } from '@/data/modes/movieGames';

// 12.3 · Κάρτα παίκτριας: προτιμήσεις της Ταινίας (από τη φόρμα). 22.2.0 · χωρίς όρια.
const SHOE = { sneakers: 'Αθλητικά', heels: 'Τακούνια', boots: 'Μποτάκια', flats: 'Μπαλαρίνες', flipflops: 'Σαγιονάρες' };
const SOCK = { short: 'Κοντές', long: 'Ψηλές', fluffy: 'Χνουδωτές', none: 'Χωρίς' };
const FORMAT = { quick: 'Γρήγορο σετ', h48: '48 ώρες', h72: '72 ώρες' };
function movieInfo(app) {
  const m = app?.movieProfile;
  if (!m) return null;
  return {
    prefs: [m.format && `Ροή: ${FORMAT[m.format] || m.format}`, m.shoeType && `Παπούτσια: ${SHOE[m.shoeType] || m.shoeType}${m.shoeSize ? ` (${m.shoeSize})` : ''}`, m.sockType && `Κάλτσες: ${SOCK[m.sockType] || m.sockType}`, (m.favGames || []).length ? `Παιχνίδια: ${m.favGames.map((g) => GAMES.find((x) => x.id === g)?.name || g).join(', ')}` : ''].filter(Boolean),
    health: m.health || '',
  };
}
import { AdminAvatar } from '@/components/admin/AdminGameUI';
import * as CE from '@/lib/campaignEngine';

// Ιστορικό παικτριών: βραδιές, νίκες, αγαπημένο mode, τελευταία βραδιά και οι προτιμήσεις της πιο πρόσφατης αίτησης.
const keyOf = (name) => String(name || '').trim().toLocaleLowerCase('el-GR');


// Παλιές βραδιές της Ταινίας αρχειοθετήθηκαν με 0 πόντους (οι πόντοι διαβάζονταν από λάθος σημείο).
// Τους ξαναβγάζουμε από το τελευταίο αντίγραφο της βραδιάς (GameSessionSnapshot) — μόνο για εμφάνιση.
async function fillOldMovieStats(archives) {
  const old = archives.filter((arc) => (arc.playerNames || []).length && !(arc.playerNames || []).some((n) => Number((arc.stats || {})[n]?.points) > 0));
  if (!old.length) return archives;
  const fixed = new Map();
  await Promise.all(old.map(async (arc) => {
    try {
      const { items } = await appApi.entities.GameSessionSnapshot.filter({ sessionCode: arc.sessionCode }, { sort: '-created_date', limit: 5 });
      const st = (items || []).map((x) => x.state).find((x) => x?.mg?.cg);
      if (!st) return;
      const cg = st.mg.cg;
      const stats = { ...(arc.stats || {}) };
      (st.players || []).forEach((p) => {
        const s = CE.statsOf(cg, p.id);
        stats[p.name] = { ...(stats[p.name] || {}), points: CE.finalScore(cg, p.id), loot: s.loot, tokens: s.tokens, zones: s.zones,
          mvp: Object.values(cg.mvps || {}).filter((id) => id === p.id).length, actWins: Object.values(cg.conquered || {}).filter((c) => c?.winner === p.id).length };
      });
      fixed.set(arc.id, stats);
    } catch { /* χωρίς αντίγραφο: μένει όπως είναι */ }
  }));
  return archives.map((arc) => (fixed.has(arc.id) ? { ...arc, stats: fixed.get(arc.id) } : arc));
}

export default function AdminPlayerHistory() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [withApps, setWithApps] = useState(false);

  const load = () => {
    const list = (entity) => appApi.entities[entity].filter({}, { sort: '-created_date', limit: 1000 }).then((r) => (r.items || []).map((item) => ({ ...item, _entity: entity }))).catch(() => []);
    return Promise.all([list('PlayerProfile'), list('SessionArchive'), list('Achievement'), list('PlayerIntake'), list('PajamaIntake'), list('VIPInvitationSubmission')])
      .then(async ([profiles, archives, awards, ...apps]) => setData({ profiles, archives: await fillOldMovieStats(archives), awards, apps: apps.flat() }));
  };
  useEffect(() => { load(); }, []);

  const deleteApp = (app) => {
    if (app._entity === 'VIPInvitationSubmission') return request('DELETE', `/api/entities/vip-submissions/${app.id}`);
    if (app._entity === 'PlayerIntake') return request('DELETE', `/api/entities/player-intakes/${app.id}`);
    return appApi.entities[app._entity].delete(app.id);
  };

  // Σβήνει το ιστορικό για τα ονόματα που δίνονται (ή για όλες, όταν names = null):
  // προφίλ (βραδιές/νίκες), το όνομα από κάθε αρχειοθετημένη βραδιά και —αν το ζητήσεις— τις αιτήσεις.
  async function wipe(names, includeApps) {
    const keys = names ? new Set(names.map(keyOf)) : null;
    const hit = (name) => !!keyOf(name) && (!keys || keys.has(keyOf(name)));
    setBusy(true); setMsg('');
    let profiles = 0; let nights = 0; let apps = 0;
    try {
      for (const p of data.profiles.filter((p) => hit(p.playerName))) { await appApi.entities.PlayerProfile.delete(p.id); profiles += 1; }
      for (const arc of data.archives) {
        const list = arc.playerNames || [];
        const kept = list.filter((name) => !hit(name));
        if (kept.length === list.length && !hit(arc.winner)) continue;
        await appApi.entities.SessionArchive.update(arc.id, { playerNames: kept, ...(hit(arc.winner) ? { winner: '' } : {}) });
        nights += 1;
      }
      if (includeApps) {
        for (const app of data.apps.filter((a) => hit(a.displayName || a.name))) { await deleteApp(app); apps += 1; }
      }
      setMsg(`Καθαρίστηκε ✓ — ${profiles} προφίλ, ${nights} βραδιές ενημερώθηκαν${includeApps ? `, ${apps} αιτήσεις διαγράφηκαν` : ''}.`);
      setOpen('');
      await load();
    } catch (e) {
      setMsg(`Η διαγραφή σταμάτησε: ${e.message || 'σφάλμα'}. Πάτα ξανά για να συνεχίσει.`);
      await load();
    } finally { setBusy(false); }
  }

  function deleteOne(r) {
    if (!window.confirm(`Οριστική διαγραφή του ιστορικού της «${r.name}»;\n\n• Σβήνονται βραδιές, νίκες και αγαπημένο mode.\n• Το όνομά της βγαίνει από τις αρχειοθετημένες βραδιές.\n• Διαγράφονται και οι ${r.apps.length} αιτήσεις της (με τα στοιχεία επικοινωνίας).\n\nΔεν αναιρείται.`)) return;
    wipe([r.name], true);
  }
  function deleteAll() {
    if (!window.confirm(`Οριστική διαγραφή ΟΛΟΥ του ιστορικού παικτριών (${rows.length} παίκτριες);\n\n• Σβήνονται όλα τα προφίλ (βραδιές, νίκες).\n• Τα ονόματα βγαίνουν από όλες τις αρχειοθετημένες βραδιές.${withApps ? '\n• Διαγράφονται ΚΑΙ ΟΛΕΣ οι αιτήσεις (και οι εκκρεμείς στο Εισερχόμενα).' : '\n• Οι αιτήσεις ΜΕΝΟΥΝ στο Εισερχόμενα.'}\n\nΔεν αναιρείται.`)) return;
    wipe(null, withApps);
  }

  const rows = useMemo(() => {
    if (!data) return [];
    const map = new Map();
    const row = (name) => {
      const k = keyOf(name);
      if (!k) return null;
      if (!map.has(k)) map.set(k, { name: String(name).trim(), nights: 0, wins: 0, modes: {}, last: '', apps: [], awards: [], tot: { points: 0, loot: 0, mvp: 0, actWins: 0 }, history: [] });
      return map.get(k);
    };
    data.archives.forEach((arc) => (arc.playerNames || []).forEach((name) => {
      const r = row(name); if (!r) return;
      r.nights += 1;
      if (keyOf(arc.winner) === keyOf(name)) r.wins += 1;
      if (arc.mode) r.modes[arc.mode] = (r.modes[arc.mode] || 0) + 1;
      const date = arc.eventDate || arc.created_date || '';
      if (date > r.last) r.last = date;
      // 23.3.0 · Upgrade 2.0 / 9α–9β: σύνολα σε όλες τις βραδιές και η λίστα των βραδιών της (μόνο ανάγνωση).
      const st = (arc.stats || {})[name] || {};
      ['points', 'loot', 'mvp', 'actWins'].forEach((key) => { r.tot[key] += Number(st[key]) || 0; });
      r.history.push({ date, code: arc.sessionCode, mode: arc.mode, winner: arc.winner, points: st.points, won: keyOf(arc.winner) === keyOf(name), highlights: arc.highlights || [] });
    }));
    data.profiles.forEach((p) => { const r = row(p.playerName); if (r) { r.nights = Math.max(r.nights, p.totalSessions || 0); r.wins = Math.max(r.wins, p.totalWins || 0); } });
    data.apps.forEach((app) => { const r = row(app.displayName || app.name); if (r) r.apps.push(app); });
    (data.awards || []).forEach((a) => { const k = keyOf(a.playerName); if (k && map.has(k)) map.get(k).awards.push(a); });
    return [...map.values()].map((r) => {
      const fav = Object.entries(r.modes).sort((a, b) => b[1] - a[1])[0]?.[0];
      const latest = [...r.apps].sort((a, b) => String(b.created_date || '').localeCompare(String(a.created_date || '')))[0];
      const wanted = latest ? (latest.preferredModes?.length ? latest.preferredModes : [latest.vipGameMode || latest.gameMode].filter(Boolean)) : [];
      return { ...r, fav, latest, wanted, movie: movieInfo(latest), nail: latest?.nailColor || '', pajama: latest?.pajamaStyle || '', slipper: latest?.slipperType || '', contact: latest?.contact || latest?.phone || latest?.email || '' };
    }).sort((a, b) => b.nights - a.nights || b.wins - a.wins || a.name.localeCompare(b.name, 'el'));
  }, [data]);

  const shown = rows.filter((r) => !q || keyOf(r.name).includes(keyOf(q)));
  if (!data) return <div className="text-white/60">Φόρτωση…</div>;
  return (
    <div className="mx-auto max-w-4xl space-y-4 text-white">
      <p className="text-[15px] text-white/60">Η κάρτα κάθε παίκτριας: βραδιές, νίκες, βραβεία, αγαπημένο mode, οι προτιμήσεις της πιο πρόσφατης αίτησης — έτοιμα για την επόμενη πρόσκληση και για τη βραδιά.</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Αναζήτηση ονόματος…" className="h-11 w-full rounded-xl bg-[color:var(--pg-141117,#141117)] px-4 text-[15px]" />
      {msg && <div role="status" className="rounded-xl bg-[color:var(--pg-1c1820,#1c1820)] px-3 py-2 text-sm">{msg}</div>}
      <div className="overflow-hidden rounded-2xl bg-[color:var(--pg-141117,#141117)]">
        {shown.length === 0 && <div className="p-4 text-white/55">Δεν υπάρχουν παίκτριες ακόμα.</div>}
        {shown.map((r) => (
          <div key={r.name} className="border-b border-white/10 last:border-0">
            <button type="button" onClick={() => setOpen(open === r.name ? '' : r.name)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
              <AdminAvatar name={r.name} size={40} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.name}</span><span className="text-[13px] text-white/55">{r.nights} βραδιές · {r.wins} νίκες{r.awards.length ? ` · 🏅 ${r.awards.length}` : ''}{r.fav ? ` · ❤️ ${modeDisplayName(r.fav)}` : ''}{(r.limits?.length || r.movie?.no?.length || r.movie?.wheelNo?.length) ? ' · ⚠️ όρια' : ''}</span></span>
              <span className="text-white/40">{open === r.name ? '−' : '›'}</span>
            </button>
            {open === r.name && (
              <div className="space-y-1.5 px-4 pb-4 text-sm text-white/80">
                {r.last && <div>Τελευταία βραδιά: {new Date(r.last).toLocaleDateString('el-GR')}</div>}
                {/* 23.3.0 · Upgrade 2.0 / 9α: σύνολα σε όλες τις βραδιές */}
                {(r.tot.points || r.tot.loot || r.tot.mvp || r.tot.actWins) > 0 && <div className="rounded-xl bg-white/5 p-2.5">📊 Σύνολα: <b>{r.tot.points}</b> πόντοι · <b>{r.tot.loot}</b> λεία · <b>{r.tot.mvp}</b>× MVP · <b>{r.tot.actWins}</b> νίκες πράξεων · <b>{r.wins}</b> νίκες βραδιάς</div>}
                {/* 23.3.0 · 9β: οι βραδιές της, με τις στιγμές κάθε βραδιάς */}
                {r.history.length > 0 && (
                  <details className="rounded-xl bg-white/5 p-2.5">
                    <summary className="cursor-pointer font-semibold text-[color:var(--pg-f7e3a8,#F7E3A8)]">🗂️ Οι βραδιές της ({r.history.length})</summary>
                    {[...r.history].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 20).map((h, i) => (
                      <details key={i} className="mt-1">
                        <summary className="cursor-pointer">{h.date ? new Date(h.date).toLocaleDateString('el-GR') : '—'} · {h.code} · {modeDisplayName(h.mode)}{h.won ? ' · 👑 νικήτρια' : h.winner ? ` · νίκησε: ${h.winner}` : ''}{h.points != null ? ` · ${h.points} πόντοι` : ''}</summary>
                        {h.highlights.length > 0 ? <ul className="ml-4 list-disc text-[13px] text-white/70">{h.highlights.slice(0, 10).map((x, j) => <li key={j}>{x}</li>)}</ul> : <div className="ml-4 text-[13px] text-white/50">Χωρίς καταγεγραμμένες στιγμές.</div>}
                      </details>
                    ))}
                  </details>
                )}
                {r.wanted.length > 0 && <div>Ζήτησε: {r.wanted.map(modeDisplayName).join(', ')}</div>}
                                {r.movie?.health && <div className="rounded-xl bg-white/5 p-2.5 text-white/80">🩺 Υγεία/αλλεργίες: {r.movie.health}</div>}
                {((r.movie?.prefs.length || 0) > 0 || r.nail || r.pajama || r.slipper) && (
                  <div className="rounded-xl bg-white/5 p-2.5">
                    <div className="font-semibold text-[color:var(--pg-f7e3a8,#F7E3A8)]">✨ Προτιμήσεις</div>
                    <div>{[...(r.movie?.prefs || []), r.nail && `Νύχια: ${r.nail}`, r.pajama && `Πιτζάμες: ${r.pajama}`, r.slipper && `Παντόφλες: ${r.slipper}`].filter(Boolean).join(' · ')}</div>
                  </div>
                )}
                {r.awards.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">{r.awards.slice(0, 12).map((a, i) => <span key={a.id || i} className="rounded-full bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)] px-2.5 py-1 text-[12px] text-[color:var(--pg-f7e3a8,#F7E3A8)]">{a.icon || '🏅'} {a.achievementName || a.achievementId}</span>)}</div>
                )}
                {r.contact && <div>Επικοινωνία: {r.contact}</div>}
                <div className="text-white/45">{r.apps.length} αιτήσεις · τελευταία: {r.latest?.approved ? '✓ εγκεκριμένη' : 'σε αναμονή'}</div>
                <button type="button" disabled={busy} onClick={() => deleteOne(r)} className="mt-2 h-10 rounded-full bg-[#FF453A]/15 px-4 text-sm font-semibold text-[#FF8A80] disabled:opacity-50">🗑 Διαγραφή ιστορικού της {r.name}</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-[#FF453A]/30 bg-[#FF453A]/5 p-4">
          <div className="font-semibold text-[#FF8A80]">Καθαρισμός όλου του ιστορικού</div>
          <label className="flex items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={withApps} onChange={(e) => setWithApps(e.target.checked)} /> Να διαγραφούν και όλες οι αιτήσεις (και όσες περιμένουν στο Εισερχόμενα)</label>
          <button type="button" disabled={busy} onClick={deleteAll} className="h-11 rounded-full bg-[#FF453A] px-5 font-bold text-white disabled:opacity-50">{busy ? 'Διαγραφή…' : '🗑 Διαγραφή όλου του ιστορικού'}</button>
        </div>
      )}
    </div>
  );
}
