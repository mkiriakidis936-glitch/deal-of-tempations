// 28.0.0 · 🌍 Η ΤΑΙΝΙΑ · 11 χάρτης · 13 φάκελος καταζητούμενης · 14 τίτλοι ιδιοκτησίας
import React, { useState } from 'react';
import WorldMap from '@/components/modes/WorldMap';
import { contArt } from '@/lib/movieArt';
import { selfieById } from '@/lib/selfies';
import { statsOf } from '@/lib/campaignEngine';
import { WANTED_LEVELS } from '@/data/modes/campaignContent';
import { MONO_BOARD } from '@/lib/boardGames';
import { mapInfo, personalPath, mapOnTv, toggleMapTv } from './worldmap.js';
import { dossierOf, KINDS } from './dossier.js';
import { titlesOf, titlesOfPlayer } from './titles.js';
import './movie28.css';

const hm = (at) => (at ? new Date(at).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' }) : '');
const HOW = { bail: 'εγγύηση', escape: 'απόδραση', time: 'τέλος ποινής' };

// ---------- 11 · Χάρτης ----------
function MapView({ cg, players, nameOf, sel, onSel, big = false }) {
  const info = mapInfo(cg, players);
  const conquered = Object.fromEntries(Object.entries(cg?.conquered || {}).map(([k, v]) => [k, v]));
  const cur = info.find((c) => c.current);
  return (
    <div className={big ? 'm28-map is-tv' : 'm28-map'}>
      <WorldMap active={cur?.id || null} conquered={conquered} className={big ? 'm28-map__svg is-tv' : 'm28-map__svg'} zoom={sel || null} />
      <div className="m28-conts">
        {info.map((c) => (
          <button key={c.id} type="button" className={`m28-cont${c.current ? ' is-now' : ''}${sel === c.id ? ' is-sel' : ''}`} onClick={() => onSel?.(sel === c.id ? '' : c.id)}>
            {contArt('icon', c.id) && <img src={contArt('icon', c.id)} alt="" />}
            <b>{c.no}. {c.name}</b>
            <small>{c.current ? '📍 τώρα · ' : ''}{c.visits ? `✔ ${c.visits} πράξ.` : 'καμία επίσκεψη'}{c.owner ? ` · 🏠 ${nameOf(c.owner)}` : ''}</small>
            {c.pawns.length > 0 && <small>👥 {c.pawns.map(nameOf).join(', ')}</small>}
            {c.jailed.length > 0 && <small>⛓️ {c.jailed.map(nameOf).join(', ')}</small>}
            {c.warrants.length > 0 && <small>🚨 {c.warrants.map(nameOf).join(', ')}</small>}
            {(sel === c.id || big) && c.activities.length > 0 && <small className="m28-acts">🎯 {c.activities.slice(0, big ? 3 : 12).join(' · ')}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
export function MapTablet({ cg, up, players, nameOf, mirror }) {
  const [sel, setSel] = useState('');
  return (
    <div className="space-y-2">
      <MapView cg={cg} players={players} nameOf={nameOf} sel={sel} onSel={setSel} />
      {!mirror && <button type="button" className="ui-btn" onClick={() => up((c) => toggleMapTv(c, !mapOnTv(c)))}>{mapOnTv(cg) ? '✕ Κλείσιμο χάρτη στην TV' : '📺 Ο χάρτης στην TV'}</button>}
    </div>
  );
}
export const mapTvVisible = (cg) => mapOnTv(cg);
export function MapTV({ cg, players, nameOf }) {
  return <div className="m28-tv"><div className="m28-tv__k">🌍 Ο ΧΑΡΤΗΣ ΤΗΣ ΒΡΑΔΙΑΣ</div><MapView cg={cg} players={players} nameOf={nameOf} big /></div>;
}
export function MapAdminPreview() {
  const nameOf = (id) => id;
  return <MapView cg={{}} players={[]} nameOf={nameOf} />;
}
export function PathPhone({ cg, me }) {
  const p = personalPath(cg, me.id);
  return (
    <div className="m28-phone">
      <div>📍 Τώρα: <b>{p.now || '—'}</b>{p.jailed ? ' · ⛓️ Φυλακή' : ''}{p.warrant ? ' · 🚨 Ένταλμα' : ''}</div>
      {p.done.length > 0 && <ol>{p.done.map((x) => <li key={x.act}>Πράξη {x.act} · {x.name}{x.won ? ' · 🏆' : ''}</li>)}</ol>}
      {p.owned.length > 0 && <div>🏠 {p.owned.join(' · ')}</div>}
    </div>
  );
}

// ---------- 13 · Φάκελος καταζητούμενης ----------
function Dossier({ cg, pid, nameOf }) {
  const f = dossierOf(cg, pid);
  const st = statsOf(cg, pid);
  return (
    <div className="m28-file">
      <div className="m28-file__h">{selfieById(pid) && <img src={selfieById(pid)} alt="" />}<div><b>{nameOf(pid)}</b><small>⭐ {st.wanted}/3 · {WANTED_LEVELS[st.wanted]?.label || ''}{cg.mostWanted === pid ? ' · 🎯 Καταζητούμενη' : ''}</small></div></div>
      <Sec t="🚨 Ενεργά εντάλματα" list={f.active} row={(w) => `${hm(w.at)} · ${w.reason}`} />
      <Sec t="📁 Προηγούμενα εντάλματα" list={f.past} row={(w) => `${hm(w.at)} · ${w.reason}${w.closedAt ? ` · έληξε ${hm(w.closedAt)}` : ''}`} />
      <Sec t={KINDS.arrest} list={f.arrests} row={(e) => `${hm(e.at)} · Πράξη ${(e.act || 0) + 1}${e.wheel ? ` · ${e.wheel}ος Τροχός` : ''}`} />
      <Sec t={KINDS.court} list={f.court} row={(e) => `${hm(e.at)} · ${e.verdict === 'guilty' ? 'Ένοχη' : e.verdict === 'innocent' ? 'Αθώα' : 'Ισοπαλία'} (${e.guilty}–${e.innocent})`} />
      <Sec t={KINDS.fine} list={f.fines} row={(e) => `${hm(e.at)} · ${e.what}`} />
      <Sec t="🔒 Φυλακή & αποφυλάκιση" list={f.jail} row={(e) => `${hm(e.at)} · ${e.kind === 'jail' ? `Φυλακή · ${e.reason || ''}` : `Αποφυλάκιση · ${HOW[e.how] || e.how || ''}`}`} />
    </div>
  );
}
function Sec({ t, list, row }) {
  return <div className="m28-sec"><b>{t}</b>{list.length ? <ul>{list.map((x, i) => <li key={i}>{row(x)}</li>)}</ul> : <small>—</small>}</div>;
}
export function DossierTablet({ cg, players, nameOf }) {
  const [pid, setPid] = useState(players[0]?.id || '');
  return (
    <div className="space-y-2">
      <select className="ui-input" value={pid} onChange={(e) => setPid(e.target.value)}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      {pid && <Dossier cg={cg} pid={pid} nameOf={nameOf} />}
    </div>
  );
}
export const DossierPhone = ({ cg, me, nameOf }) => <Dossier cg={cg} pid={me.id} nameOf={nameOf} />;

// ---------- 14 · Τίτλοι ιδιοκτησίας ----------
function Title({ t, nameOf }) {
  return (
    <div className="m28-title">
      {contArt('hero', t.cont) && <img src={contArt('hero', t.cont)} alt="" />}
      <b>{t.no}. {t.name}</b>
      <small>🏠 {t.owner ? nameOf(t.owner) : 'Ελεύθερο'} · 🪙 {t.price} · 🎡 {t.wheel}ος Τροχός</small>
      <small>👣 Επισκέψεις αντιπάλων: {t.visits.length}{t.visits.length ? ` (${t.visits.map((v) => nameOf(v.pid)).join(', ')})` : ''}</small>
      {t.history.length > 0 && <small>📜 {t.history.map((h) => `${nameOf(h.pid)} ${hm(h.at)}`).join(' → ')}</small>}
    </div>
  );
}
export const TitlesTable = ({ cg, nameOf }) => <div className="m28-titles">{titlesOf(cg, MONO_BOARD).map((t) => <Title key={t.cont} t={t} nameOf={nameOf} />)}</div>;
export function TitlesPhone({ cg, me, nameOf }) {
  const list = titlesOfPlayer(cg, MONO_BOARD, me.id);
  return list.length ? <div className="m28-titles">{list.map((t) => <Title key={t.cont} t={t} nameOf={nameOf} />)}</div> : <small>Δεν έχεις ακόμα τίτλο ιδιοκτησίας.</small>;
}
