import {active,Live,Director} from '@/factory/Show';
import {Tower} from '@/tower/Tower';
import React, { useEffect, useRef, useState } from 'react';
import { useGameSession } from '@/hooks/useGameSession';
import { followSession } from '@/lib/activeSession';
import { request } from '@/api/apiClient';

import { useTick } from '@/lib/modeKit';
import { directorNext } from '@/lib/director';
import { currentAct } from '@/lib/campaignEngine';
import * as E from '@/lib/campaignEngine';
import { MINI_GAMES, miniOf } from '@/lib/miniGames';
import { trialOf, cardOf } from '@/data/modes/campaignContent';
import { TV2_VIEWS, tv2Views, setTv2View } from '@/lib/tv2'; // 32.5.0

import { fitPreview } from '@/lib/displayLayout';

// 31.1.0 · Κέντρο παραγωγής — ανεξάρτητο από το Tablet (υπολογιστής): όλα της βραδιάς σε μία οθόνη,
// με ζωντανή προεπισκόπηση TV και κάθε κινητού και τα χειριστήρια πάνω σε κάθε προεπισκόπηση.
// Οι εντολές παιχνιδιού πάνε στο Tablet (όπως το /host) — το Tablet πρέπει να είναι ανοιχτό στη βραδιά.

function Frame({ src, w, h, scale, title }) {
  const wrapper = useRef(null);
  const [available, setAvailable] = useState(w * scale);
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return undefined;
    const measure = () => setAvailable(el.clientWidth || w * scale);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [w, scale]);
  const fitted = fitPreview(w, h, available, scale);
  return (
    <div className="v8-preview-wrap" ref={wrapper} style={{ maxWidth: w * scale }}>
      <div className="v8-preview-label"><span>{title}</span><span>{w} × {h}</span></div>
      <div className="cp-frame v8-preview-frame" style={{ width: fitted.width, height: fitted.height }}>
        <iframe title={title} src={src} style={{ width: w, height: h, transform: `scale(${fitted.scale})`, transformOrigin: '0 0', border: 0 }} />
      </div>
    </div>
  );
}

export default function Control() {
  const { session, state, joinByCode, updateState, lastJoinOffline } = useGameSession({ autoLoad: false });
  const [note, setNote] = useState(null);
  useTick(true, 1000);

  useEffect(() => followSession(joinByCode, lastJoinOffline), [joinByCode, lastJoinOffline]);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), 2500); return () => clearTimeout(t); }, [note]);

  const code = session?.sessionCode || '';
  const mg = state?.mg || {};
  const cg = mg.cg || null;
  const players = (state?.players || []).filter(Boolean);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const rank = cg ? E.ranking(cg, players) : [];
  const scoreOf = (id) => rank.find((r) => r.id === id)?.score ?? 0;
  const act = cg ? currentAct(cg) : null;
  const next = cg ? directorNext({ cg, players, polls: state?.polls }) : null;

  if(active(state,'host'))return <><Director f={state.factory} players={players} send={a=>updateState({factoryCmd:{...a,seq:state.factory.seq}})} onStop={()=>updateState({mg:{...mg,stop:true,stopAt:Date.now()},gamePausedAt:state.gamePausedAt||Date.now()})}/><Live state={state} screen="tv" silent/></>;
    if(state?.tower)return <Tower screen="host" state={{...state,sessionCode:code}} update={updateState}/>;
  const send = async (action, arg) => {
  if (!code) return;
    try { await request('POST', '/api/entities/host-cmd', { sessionCode: code, action, arg }); setNote({ t: '✓ Στάλθηκε στο Tablet', ok: true }); }
    catch (e) { setNote({ t: e?.status === 429 ? 'Μισό λεπτό 🙂' : 'Δεν στάλθηκε — είναι ανοιχτό το Tablet;', ok: false }); }
  };
  const tvFlag = (patch) => updateState?.(patch);

  if (!code) return <div className="cp-page"><h1 className="cp-h">Κέντρο παραγωγής</h1><p>Δεν υπάρχει ενεργή βραδιά. Άνοιξε το Tablet και ξεκίνα βραδιά.</p></div>;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const q = `code=${encodeURIComponent(code)}`;
  const trial = cg?.trial && !cg.trial.done ? cg.trial : null;
  const card = cg?.card && cg.card.pid && !cg.card.done ? cg.card : null;
  const m = cg?.mini;

  return (
    <div className="cp-page">
      <header className="cp-head">
        <h1 className="cp-h">Κέντρο παραγωγής</h1>
        <span className="cp-chip">Κωδικός <b>{code}</b></span>
        {act && <span className="cp-chip">🎬 Πράξη {act.index + 1} · {act.title}</span>}
        {cg && <span className="cp-chip">{cg.status}</span>}
        {note && <span className={`cp-chip ${note.ok ? 'cp-ok' : 'cp-bad'}`}>{note.t}</span>}
      </header>

      <div className="cp-top">
        {/* 📺 TV */}
        <section className="cp-box">
          <h2>📺 TV</h2>
          <Frame title="TV" src={`${origin}/tv?${q}&preview=1`} w={1920} h={1080} scale={0.34} />
          <div className="cp-btns">
            <button type="button" onClick={() => tvFlag({ musicOff: !state?.musicOff })}>{state?.musicOff ? '🎵 Μουσική ON' : '🔇 Μουσική OFF'}</button>
            <button type="button" onClick={() => tvFlag({ mg: { tvSfxOff: !mg.tvSfxOff } })}>{mg.tvSfxOff ? '🔊 Ήχοι TV ON' : '🔈 Ήχοι TV OFF'}</button>
            <button type="button" onClick={() => tvFlag({ announcer: !state?.announcer })}>{state?.announcer ? '🎙️ Παρουσιάστρια OFF' : '🎙️ Παρουσιάστρια ON'}</button>
            <button type="button" className="cp-red" onClick={() => send('stop')}>⛔ ΣΤΟΠ</button>
            <button type="button" onClick={() => send('standby')}>⏸ Διάλειμμα</button>
            <button type="button" onClick={() => send('undo')}>↶ Αναίρεση</button>
            {next?.kind === 'flow' && <button type="button" className="cp-gold" onClick={() => send('director', { key: next.key })}>🎬 {next.label}</button>}
          </div>
          {trial && (
            <div className="cp-btns"><b>⛓️ {trialOf(trial.id)?.title} · {nameOf(trial.pid)}</b>
              <button type="button" className="cp-green" onClick={() => send('trial', { outcome: 'win' })}>✅ Επιτυχία</button>
              <button type="button" className="cp-red" onClick={() => send('trial', { outcome: 'lose' })}>❌ Ποινή</button>
              <button type="button" onClick={() => send('trial', { outcome: 'pass' })}>⏭ Πάσο</button>
            </div>
          )}
          {card && (
            <div className="cp-btns"><b>🎴 {cardOf(card.id)?.title} · {nameOf(card.pid)}</b>
              {cardOf(card.id)?.opts?.length
                ? cardOf(card.id).opts.map((o, i) => <button key={o.label} type="button" onClick={() => send('card', { opt: i })}>{o.label}</button>)
                : <><button type="button" className="cp-green" onClick={() => send('card', { outcome: 'win' })}>✅ Κέρδος</button><button type="button" className="cp-red" onClick={() => send('card', { outcome: 'lose' })}>❌ Ποινή</button></>}
            </div>
          )}
        </section>

        {/* 👑 Σκορ & ημερολόγιο */}
        <section className="cp-box cp-side">
          <h2>👑 Σκορ</h2>
          <ol className="cp-rank">{rank.map((r, i) => <li key={r.id}><span>{i + 1}. {r.name}</span><b>{r.score}</b></li>)}</ol>
          <h2>📜 Ημερολόγιο</h2>
          <ul className="cp-log">{(cg?.log || []).slice(-14).reverse().map((l, i) => <li key={i}>{l.text}</li>)}</ul>
          <h2>📟 Tablet</h2>
          <p className="cp-muted">Οι εντολές εκτελούνται από το Tablet της βραδιάς. {m ? `🎮 Τρέχει: ${miniOf(m.id)?.title} · ${nameOf(m.pid)}${m.done ? ` · ✓ ${m.total}` : ''}` : ''}</p>
          {m && <button type="button" className="cp-red" onClick={() => send('miniEnd')}>Τέλος mini-game</button>}
        </section>
      </div>

      {/* 32.5.0 · 📺 TV 2: 4 μικρές οθόνες — διαλέγεις τι δείχνει η καθεμία */}
      <h2 className="cp-h2">📺 TV 2 · 4 οθόνες <a className="cp-chip" href={`${origin}/tv2?${q}`} target="_blank" rel="noreferrer">Άνοιγμα /tv2</a></h2>
      <div className="cp-tv2">
        {tv2Views(state).map((v, i) => (
          <label key={i} className="cp-box">
            <b>Οθόνη {i + 1} · {['πάνω αριστερά', 'πάνω δεξιά', 'κάτω αριστερά', 'κάτω δεξιά'][i]}</b>
            <select className="ui-input" value={v} onChange={(e) => updateState?.(setTv2View(state, i, e.target.value))}>
              {TV2_VIEWS.filter((x) => x.id !== 'phone').map((x) => <option key={x.id} value={x.id}>{x.icon} {x.label}</option>)}
              {players.filter((p) => !p.bot).map((p) => <option key={p.id} value={`phone:${p.id}`}>📱 Κινητό · {p.name}</option>)}
            </select>
          </label>
        ))}
      </div>
      <Frame title="TV 2" src={`${origin}/tv2?${q}`} w={1920} h={1080} scale={0.34} />

      {/* 📱 Κινητά */}
      <h2 className="cp-h2">📱 Κινητά παικτριών</h2>
      <div className="cp-phones">
        {players.filter((p) => !p.bot).map((p) => (
          <section key={p.id} className="cp-box cp-phone">
            <h3>{p.name} · <b>{scoreOf(p.id)}</b></h3>
            <Frame title={p.name} src={`${origin}/play/preview?${q}&player=${encodeURIComponent(p.id)}`} w={390} h={844} scale={0.42} />
            <div className="cp-btns">
              <button type="button" onClick={() => send('points', { pid: p.id, delta: 1 })}>+1</button>
              <button type="button" onClick={() => send('points', { pid: p.id, delta: -1 })}>−1</button>
              {MINI_GAMES.map((g) => <button key={g.id} type="button" disabled={!!(m && !m.done)} onClick={() => send('mini', { key: g.id, pid: p.id })}>{g.icon}</button>)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
