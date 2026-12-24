// 19.0.0 · DIRECTOR'S DESK — ό,τι εμφανίζουν οι συσκευές όταν η διοργανώτρια πατήσει «ΜΕΤΑΔΟΣΗ».
// TV / TV 2 / TV 3: κάρτα, φωτογραφία, ανακοίνωση, δοκιμή εικόνας και ήχος. Κινητά & θεατές: ειδοποιήσεις με επιβεβαίωση.
import React, { useEffect, useRef, useState } from 'react';
import { request } from '@/api/apiClient';
import './cast.css';
import Card3D from '@/cinema/Card3D'; // 20.2
import { on as cinemaOn } from '@/cinema/config';

export const msgFor = (m, { pid, screen, team = [] } = {}) => {
  if (!m || !m.id) return false;
  const to = String(m.to || '');
  if (screen) return to === screen || (to === 'tvall' && /^tv/.test(screen)) || to === 'devices';
  if (!pid) return false;
  return to === 'all' || to === 'devices' || to === 'p:' + pid || (to.startsWith('team:') && to.slice(5).split(',').includes(pid)) || team.includes(to);
};
export function deskAck(sessionCode, msgId, stage, who = {}) {
  if (!sessionCode || !msgId) return Promise.resolve();
  return request('POST', '/api/entities/desk-ack', { sessionCode, msgId, stage, ...who }).catch(() => {});
}
const seen = (k) => { try { return sessionStorage.getItem(k) === '1'; } catch { return false; } };
const mark = (k) => { try { sessionStorage.setItem(k, '1'); } catch { /* χωρίς storage */ } };

// Ήχος από το Desk (αρχεία ήχου του server), με ένταση ανά έξοδο και σταδιακή έναρξη/λήξη.
// Ο τελευταίος ήχος ανά οθόνη: δεν ξαναπαίζει όταν η TV αλλάζει παιχνίδι.
const played = {};
function useDeskSound(sound, screen, volume, muted) {
  const ref = useRef(null);
  useEffect(() => {
    if (!sound?.id || sound.id === played[screen] || !(sound.targets || []).includes(screen)) return;
    played[screen] = sound.id;
    const cur = ref.current;
    const fadeOut = (a, ms) => { if (!a) return; const v0 = a.volume, t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = v0 * (1 - k); if (k < 1) requestAnimationFrame(step); else a.pause(); }; step(); };
    if (sound.stop) { fadeOut(cur, sound.fade ? 1500 : 150); ref.current = null; return; }
    if (muted || !sound.url) return;
    fadeOut(cur, 300);
    const a = new Audio(sound.url);
    const target = Math.max(0, Math.min(1, volume));
    a.volume = sound.fade ? 0 : target;
    a.play().catch(() => {});
    if (sound.fade) { const t0 = performance.now(); const up = () => { const k = Math.min(1, (performance.now() - t0) / 1500); a.volume = target * k; if (k < 1) requestAnimationFrame(up); }; up(); }
    ref.current = a;
  }, [sound?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ref.current) ref.current.volume = muted ? 0 : Math.max(0, Math.min(1, volume)); }, [volume, muted]);
  useEffect(() => () => ref.current?.pause(), []);
}

export function DeskCast({ state, sessionCode, screen = 'tv', disabled = false }) {
  const desk = state?.desk || {};
  const cast = desk.cast;
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const volume = desk.vol?.[screen] ?? 1;
  useDeskSound(disabled ? null : desk.sound, screen, volume, !!desk.mute?.[screen] || !!state?.stopActive || !!state?.mg?.stop);
  // ειδοποιήσεις προς TV
  const msg = (desk.msgs || []).filter((m) => msgFor(m, { screen })).at(-1);
  const fresh = msg && Date.now() - (msg.at || 0) < (msg.secs || 20) * 1000;
  useEffect(() => {
    if (disabled || !msg?.id) return;
    const k = 'desk_' + msg.id + '_' + screen;
    if (!seen(k + 'rx')) { mark(k + 'rx'); deskAck(sessionCode, msg.id, 'rx', { screen }); }
    if (fresh && !seen(k + 'sh')) { mark(k + 'sh'); deskAck(sessionCode, msg.id, 'shown', { screen }); }
  }, [msg?.id, fresh, disabled]); // eslint-disable-line react-hooks/exhaustive-deps
  if (disabled) return null;
  const live = cast && cast.kind !== 'clear' && (cast.targets || []).includes(screen) && (!cast.secs || Date.now() - cast.at < cast.secs * 1000);
  return <>
    {live && <div className={'dk-cast dk-' + cast.kind} role="status" aria-live="polite">
      {cast.kind === 'test' ? <div className="dk-test"><div className="dk-bars">{['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f', '#000'].map((c) => <span key={c} style={{ background: c }} />)}</div><b>{screen.toUpperCase()} · ΔΟΚΙΜΗ ΕΙΚΟΝΑΣ</b><small>{new Date().toLocaleTimeString('el-GR')}</small></div> : <>
        {cast.kind === 'card' && cinemaOn('cards3d') ? <Card3D category={cast.kicker} kicker={cast.kicker} title={cast.title} text={cast.text} photo={cast.image} at={cast.at} width={Math.min(760, Math.round(window.innerHeight * 0.62))} /> : <>
        {cast.image && <img src={cast.image} alt="" style={{ objectPosition: cast.pos || '50% 50%' }} />}
        {(cast.title || cast.text) && <div className="dk-copy">{cast.kicker && <small>{cast.kicker}</small>}{cast.title && <h2>{cast.title}</h2>}{cast.text && <p>{cast.text}</p>}</div>}
      </>}</>}
    </div>}
    {fresh && <div className="dk-banner" role="status">{msg.text}</div>}
  </>;
}

// Κινητό παίκτριας: προσωπικές / ομαδικές / γενικές ειδοποιήσεις του Desk.
export function DeskInbox({ state, sessionCode, pid }) {
  const msgs = (state?.desk?.msgs || []).filter((m) => msgFor(m, { pid }));
  const open = msgs.filter((m) => !seen('desk_' + m.id + '_' + pid + 'done'));
  const m = open.at(-1);
  const [, force] = useState(0);
  useEffect(() => {
    for (const x of msgs) { const k = 'desk_' + x.id + '_' + pid; if (!seen(k + 'rx')) { mark(k + 'rx'); deskAck(sessionCode, x.id, 'rx', { playerId: pid }); } }
  }, [msgs.map((x) => x.id).join(','), pid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!m) return;
    const k = 'desk_' + m.id + '_' + pid;
    if (!seen(k + 'sh')) { mark(k + 'sh'); deskAck(sessionCode, m.id, 'shown', { playerId: pid }); }
  }, [m?.id, pid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m || !pid) return null;
  const done = (answer) => { mark('desk_' + m.id + '_' + pid + 'done'); deskAck(sessionCode, m.id, 'answered', { playerId: pid, ...(answer != null ? { answer } : {}) }); force((n) => n + 1); };
  return <div className="dk-inbox" role="dialog" aria-label="Μήνυμα διοργάνωσης">
    <small>✉️ ΜΗΝΥΜΑ ΔΙΟΡΓΑΝΩΣΗΣ</small>
    <p>{m.text}</p>
    <div>{(m.ask?.length ? m.ask : ['OK']).map((o) => <button key={o} type="button" onClick={() => done(m.ask?.length ? o : null)}>{o}</button>)}</div>
  </div>;
}

// Θεατές (/live): απλή ανακοίνωση με επιβεβαίωση εμφάνισης.
export function DeskAudience({ msg, sessionCode }) {
  useEffect(() => {
    if (!msg?.id) return;
    const k = 'desk_' + msg.id + '_live';
    if (!seen(k + 'rx')) { mark(k + 'rx'); deskAck(sessionCode, msg.id, 'rx', { screen: 'live' }); deskAck(sessionCode, msg.id, 'shown', { screen: 'live' }); }
  }, [msg?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!msg?.text || Date.now() - (msg.at || 0) > 60000) return null;
  return <div className="dk-banner is-live" role="status">{msg.text}</div>;
}
