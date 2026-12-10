import React, { useEffect, useState } from 'react';
import * as E from '@/lib/campaignEngine';
import * as BD from '@/lib/movieBoardEngine';
import { teamOfPid, teamName } from '@/lib/teamGames';
import { currentComment } from '@/lib/commentator';
import { STATE_LABELS, VALUE_LABELS } from '@/data/modes/campaignContent';
import { PlayerAvatar, colorOf } from '@/components/modes/MovieGameUI';
import { CLASSES, classOf } from '@/data/modes/classes';
import { SERIES } from '@/data/modes/collection'; // 32.4.0
import { trialOf } from '@/data/modes/campaignContent';
import { teamTrialOf } from '@/data/modes/teamTrials';
import { TvBg, PhoneImg, TvThumb } from '@/components/modes/GxArt'; // 32.6.0
import { commentPhoto } from '@/data/modes/gamePhotos';

// 31.4.0 · Release 2.0 Beta 4: 🆙 LEVEL UP · 🎙️ Σχολιαστής · 🎮 Ο χαρακτήρας μου · ⚡ Power-ups στο κινητό.

function useNow(ms = 500) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export const LEVEL_UP_MS = 12000;

// ---------- TV: μπάρες XP στο κλείσιμο της πράξης ----------
export function LevelUpTV({ cg, players = [] }) {
  const now = useNow(250);
  const L = cg?.levelUp;
  if (!L || now - L.at > LEVEL_UP_MS || now - L.at < 1500) return null;
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const rows = [...L.rows].sort((a, b) => b.xp - a.xp);
  return (
    <div className="vg-lvl">
      <div className="vg-lvl__card">
        <TvBg slot="gx_levelup" />
        <div className="vg-lvl__title">🆙 LEVEL · ΠΡΑΞΗ {(L.act || 0) + 1}</div>
        {rows.map((r) => (
          <div key={r.pid} className={`vg-lvl__row ${r.to > r.from ? 'is-up' : ''}`}>
            <PlayerAvatar name={nameOf(r.pid)} color={colorOf(players, r.pid)} size={44} />
            <b className="vg-lvl__name">{classOf(E.statsOf(cg, r.pid).cls)?.icon || ''} {nameOf(r.pid)}</b>
            <span className="vg-lvl__lv">Lv {r.to}</span>
            <span className="vg-lvl__bar"><i style={{ width: `${r.pct}%` }} /></span>
            <span className="vg-lvl__xp">{r.xp} XP</span>
            {r.to > r.from && <span className="vg-lvl__up">LEVEL UP!</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- TV: συννεφάκι σχολιαστή ----------
export function CommentatorTV({ cg }) {
  const now = useNow(500);
  const c = currentComment(cg, now);
  if (!c) return null;
  return <div key={c.at} className="vg-comment"><TvThumb slot={commentPhoto(c.line)} /><span className="vg-comment__mic">🎙️</span><span className="vg-comment__text">{c.text}</span></div>;
}

// ---------- Κινητό: ο χαρακτήρας μου ----------
export function CharacterCard({ cg, me, players = [], sendAction }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  if (!cg || !me?.id || !cg.players?.[me.id]) return null;
  const s = E.statsOf(cg, me.id);
  const b = E.xpBar(cg, me.id);
  const team = teamOfPid(cg, me.id);
  const inv = BD.invOf(cg, me.id);
  const armed = [cg.board?.shield?.[me.id] && '🛡️ Ασπίδα ενεργή', cg.board?.dice2?.[me.id] && '🎲 Διπλό ζάρι ενεργό'].filter(Boolean);
  const others = players.filter((p) => p.id !== me.id);
  return (
    <div className="ui-card vg-char space-y-3">
      <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <PlayerAvatar name={me.name} color={colorOf(players, me.id)} size={56} />
        <span className="flex-1">
          <b className="block text-lg">{classOf(s.cls) ? `${classOf(s.cls).icon} ` : ''}{me.name} · Lv {b.lv}{classOf(s.cls) ? ` · ${classOf(s.cls).label}` : ''}</b>
          <span className="vg-char__bar"><i style={{ width: `${b.pct}%` }} /></span>
          <small>{b.xp} XP{b.hi != null ? ` / ${b.hi}` : ' · MAX'}{inv.length ? ` · ⚡${inv.length}` : ''}</small>
        </span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {(open || !s.cls) && (
        <div className="space-y-1">
          <PhoneImg slot="gx_class" />
          <b className="text-sm">🎭 Διάλεξε χαρακτήρα</b>
          <div className="grid grid-cols-3 gap-2">
            {CLASSES.map((c) => (
              <button key={c.id} type="button" className={`vg-class ${s.cls === c.id ? 'is-on' : ''}`} style={{ '--cls': c.color }} onClick={() => sendAction('cg_class', { value: c.id })}>
                <span className="text-3xl">{c.icon}</span><small>{c.label}</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {armed.length > 0 && <div className="text-sm font-bold">{armed.join(' · ')}</div>}
      {inv.length > 0 && (
        <div className="space-y-2">
          <PhoneImg slot="gx_powerup" />
          <b className="text-sm">⚡ Power-ups</b>
          {inv.map((id, i) => {
            const p = BD.powerOf(id);
            return (
              <div key={`${id}${i}`} className="vg-pu">
                <div><b>{p.icon} {p.label}</b><div className="text-xs opacity-80">{p.text}</div></div>
                {id === 'steal2' && (
                  <select className="ui-input" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Από ποια">
                    <option value="">— από ποια —</option>
                    {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                )}
                <button type="button" className="ui-btn ui-btn--primary" disabled={id === 'steal2' && !target} onClick={() => sendAction('cg_pu', id === 'steal2' ? { use: id, target } : { use: id })}>ΧΡΗΣΗ</button>
              </div>
            );
          })}
        </div>
      )}
      {open && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>⭐ Πόντοι: <b>{s.points}</b></div>
          <div>💰 Λεία: <b>{s.loot}</b></div>
          <div>🪙 Tokens: <b>{s.tokens}</b></div>
          <div>🚨 Καταζητούμενη: <b>{s.wanted}</b></div>
          <div>🔥 Σερί νικών: <b>{s.streak || 0}</b>{s.double ? ' · x2' : ''}</div>
          <div>👥 {team ? teamName(team.id) : 'Χωρίς ομάδα'}{s.flags?.teamShield ? ' · 🛡️' : ''}</div>
          {/* 32.4.0 · 🃏 Η συλλογή μου */}
          <div className="col-span-2 space-y-1">
            {(s.series || []).length > 0 && <PhoneImg slot="gx_series" />}
            <b>🃏 Η συλλογή μου</b>
            {SERIES.map((ser) => {
              const got = ser.cards.filter((c) => (s.cards || []).includes(c));
              return (
                <div key={ser.id} className={`vg-coll ${got.length === ser.cards.length ? 'is-full' : ''}`}>
                  <span>{ser.icon} {ser.title} · {got.length}/{ser.cards.length}{got.length === ser.cards.length ? ' ✅' : ''}</span>
                  <span className="vg-coll__cards">{ser.cards.map((c) => <i key={c} title={trialOf(c)?.title || teamTrialOf(c)?.title || c} className={(s.cards || []).includes(c) ? 'is-on' : ''}>{(s.cards || []).includes(c) ? (trialOf(c)?.icon || teamTrialOf(c)?.icon || '🃏') : '?'}</i>)}</span>
                </div>
              );
            })}
          </div>
          {Object.keys(STATE_LABELS).map((k) => {
            const v = s.state?.[k];
            const txt = typeof v === 'boolean' ? (v ? 'Ναι' : 'Όχι') : VALUE_LABELS[v] || v || '—';
            return <div key={k}>{STATE_LABELS[k]}: <b>{txt}</b></div>;
          })}
        </div>
      )}
    </div>
  );
}

// ---------- 32.4.0 · TV: 🃏 σειρά καρτών ολοκληρώθηκε ----------
export function SeriesTV({ cg, players = [] }) {
  const now = useNow(300);
  const d = cg?.seriesDone;
  if (!d || now - d.at > 7000) return null;
  const ser = SERIES.find((x) => x.id === d.series);
  const name = players.find((p) => p.id === d.pid)?.name || '';
  return <div className="vg-team"><div className="vg-team__card"><TvBg slot="gx_series" /><div className="vg-team__burst">🃏 {ser?.icon}</div><div className="vg-team__title">ΣΕΙΡΑ ΟΛΟΚΛΗΡΩΘΗΚΕ!</div><div className="vg-team__name">{name} · {ser?.title}</div></div></div>;
}
