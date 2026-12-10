import React, { useEffect, useMemo, useState } from 'react';
import { appApi } from '@/api/apiClient';
import { BACH_CARD_TITLE, BACH_SUMMARY, BACH_COLORS, FORMAT_CHOICES, DEFAULT_MISSIONS_TARGET, LIMITS, MIN_PLAYERS, MAX_PLAYERS } from '@/data/bachelorette';
import { groupIntakes, groupToConfig, BACH_FORM_TYPE } from '@/lib/bachIntake';
import { BACH_CSS, BachArt, SafetyLegend } from '@/components/bachelorette/BachUi';

// 24.0.0 · Tablet → Νέα βραδιά → 4η επιλογή «Bachelorette» (δίπλα σε Γρήγορο σετ, 48h, 72h).
// Φορτώνει την ομάδα που έφτιαξαν οι φόρμες (Admin → Παίκτριες → 👰 Bachelorette) ή στήνεται χειροκίνητα.
// onStart(format, cfg) → το παιχνίδι ξεκινά κανονικά και πάνω της ανοίγει το cg.bach.
export default function BachSetup({ players = [], stopped = false, onStart }) {
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState(null);
  const [groupId, setGroupId] = useState('');
  const [cfg, setCfg] = useState({ brideId: '', kumparaId: '', groomName: '', weddingDate: '', color: BACH_COLORS[0].hex, missionsTarget: DEFAULT_MISSIONS_TARGET, format: 'quick' });
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }));

  useEffect(() => {
    if (!open || groups) return;
    appApi.entities.PajamaIntake.filter({ formType: BACH_FORM_TYPE }, { sort: '-created_date', limit: 300 })
      .then((d) => setGroups(groupIntakes(d?.items || d || [])))
      .catch(() => setGroups([]));
  }, [open, groups]);

  const group = useMemo(() => (groups || []).find((g) => g.id === groupId) || null, [groups, groupId]);
  const fromGroup = useMemo(() => groupToConfig(group, players), [group, players]);
  useEffect(() => {
    if (!group) return;
    setCfg((c) => ({
      ...c,
      brideId: fromGroup.brideId || c.brideId,
      kumparaId: fromGroup.kumparaId || c.kumparaId,
      groomName: fromGroup.groomName || c.groomName,
      weddingDate: fromGroup.weddingDate || c.weddingDate,
      color: BACH_COLORS.find((x) => x.id === fromGroup.color || x.hex === fromGroup.color)?.hex || c.color,
      format: 'quick', // 32.1.0 · μόνο 1 βράδυ
    }));
  }, [groupId]);  

  const tooFew = players.length < MIN_PLAYERS;
  const tooMany = players.length > MAX_PLAYERS;
  const start = () => {
    if (!cfg.brideId) return;
    onStart?.('quick', {
      ...fromGroup,
      brideId: cfg.brideId,
      kumparaId: cfg.kumparaId || null,
      brideName: players.find((p) => p.id === cfg.brideId)?.name || fromGroup.brideName,
      groomName: cfg.groomName, weddingDate: cfg.weddingDate, color: cfg.color, missionsTarget: cfg.missionsTarget,
    });
  };

  return (
    <div className="bach-skin mvg-glass mvg-3d space-y-3 p-4" style={{ '--bach-accent': cfg.color }}>
      <style>{BACH_CSS}</style>
      <div className="flex gap-3">
        <BachArt slot="bach_site_card" icon="👰" className="h-24 w-24 shrink-0 rounded-2xl" />
        <div className="min-w-0">
          <div className="bach-kicker">4η επιλογή · Bachelorette Edition</div>
          <div className="text-lg font-bold">{BACH_CARD_TITLE}</div>
          <p className="text-sm opacity-75">{BACH_SUMMARY}</p>
        </div>
      </div>
      {!open ? (
        <button type="button" className="bach-btn w-full" disabled={!players.length || stopped} onClick={() => setOpen(true)}>👰 Στήσε Bachelorette</button>
      ) : (
        <div className="space-y-3">
          <label className="block text-sm">
            <span className="font-semibold">Ομάδα από τις φόρμες</span>
            <select className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">— χωρίς ομάδα (χειροκίνητα) —</option>
              {(groups || []).map((g) => <option key={g.id} value={g.id}>{g.brideName ? `👑 ${g.brideName}` : g.id} · {g.records.length} φόρμες{g.weddingDate ? ` · γάμος ${g.weddingDate}` : ''}</option>)}
            </select>
            {groups === null && <span className="text-xs opacity-60">Φόρτωση φορμών…</span>}
          </label>
          {group && (
            <div className="rounded-xl bg-black/30 p-2 text-xs opacity-85">
              {Object.keys(fromGroup.limits).length}/{group.records.length} φόρμες βρήκαν παίκτρια με το ίδιο όνομα · {fromGroup.secrets.length} μυστικά/ιστορίες (κρυφά από τη νύφη)
              {group.records.length > Object.keys(fromGroup.limits).length && ' · όσες δεν ταιριάζουν μπαίνουν χωρίς όρια — έλεγξε ότι μπήκαν με το ίδιο όνομα.'}
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-sm"><span className="font-semibold">👑 Η Νύφη</span>
              <select className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2" value={cfg.brideId} onChange={(e) => set('brideId', e.target.value)}>
                <option value="">— διάλεξε —</option>
                {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="text-sm"><span className="font-semibold">💐 Η Κουμπάρα (που έκλεισε)</span>
              <select className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2" value={cfg.kumparaId} onChange={(e) => set('kumparaId', e.target.value)}>
                <option value="">— καμία / δεν παίζει —</option>
                {players.filter((p) => p.id !== cfg.brideId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="text-sm"><span className="font-semibold">🤵 Ο Γαμπρός</span>
              <input className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2" value={cfg.groomName} onChange={(e) => set('groomName', e.target.value)} placeholder="όνομα / παρατσούκλι" />
            </label>
            <label className="text-sm"><span className="font-semibold">💍 Ημερομηνία γάμου</span>
              <input type="date" className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2" value={cfg.weddingDate} onChange={(e) => set('weddingDate', e.target.value)} />
            </label>
          </div>
          <div className="text-sm">
            <div className="font-semibold">🎨 Χρώμα bachelorette της παρέας</div>
            <div className="mt-1 flex flex-wrap gap-2">
              {BACH_COLORS.map((c) => (
                <button key={c.id} type="button" title={c.label} aria-label={c.label} aria-pressed={cfg.color === c.hex} onClick={() => set('color', c.hex)}
                  className="h-9 w-9 rounded-full" style={{ background: c.hex, boxShadow: cfg.color === c.hex ? '0 0 0 3px #fff' : '0 0 0 1px rgba(255,255,255,.3)' }} />
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm"><span className="font-semibold">👑 Στόχος «Αποστολές Νύφης»</span>
            <input type="number" min={1} max={30} className="w-20 rounded-xl bg-black/40 px-3 py-2" value={cfg.missionsTarget} onChange={(e) => set('missionsTarget', Number(e.target.value) || DEFAULT_MISSIONS_TARGET)} />
          </label>
          {cfg.brideId && group && fromGroup.limits[cfg.brideId]?.no?.length > 0 && (
            <div className="rounded-xl bg-black/30 p-2 text-xs">⛔ Όρια νύφης: {fromGroup.limits[cfg.brideId].no.map((n) => LIMITS.find((l) => l.id === n)?.label || n).join(' · ')}</div>
          )}
          <SafetyLegend compact />
          {(tooFew || tooMany) && <div className="rounded-xl bg-amber-500/15 p-2 text-xs text-amber-200">Το Bachelorette είναι για {MIN_PLAYERS}–{MAX_PLAYERS} παίκτριες· τώρα είναι {players.length}.</div>}
          <div className="grid gap-2 sm:grid-cols-3">
            {/* 32.1.0 · Η Bachelorette παίζεται ΜΟΝΟ σε 1 βράδυ */}
            {FORMAT_CHOICES.filter((f) => f.id === 'quick').map((f) => (
              <button key={f.id} type="button" className={`bach-btn ${cfg.format === f.id ? '' : 'bach-btn--ghost'}`} onClick={() => set('format', f.id)}>{f.icon} {f.label}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" className="bach-btn bach-btn--ghost" onClick={() => setOpen(false)}>Άκυρο</button>
            <button type="button" className="bach-btn flex-1" disabled={!cfg.brideId || stopped || !players.length} onClick={start}>▶ Ξεκίνα το Bachelorette</button>
          </div>
        </div>
      )}
    </div>
  );
}
