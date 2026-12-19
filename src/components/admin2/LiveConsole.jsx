import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useGameSession } from '@/hooks/useGameSession';
import { request } from '@/api/apiClient';
import { directorNext } from '@/lib/director';
import { hostLive, hostStamp, hostRanking } from '@/lib/hostRemote';
import { useTick } from '@/lib/modeKit';
import { currentAct } from '@/lib/campaignEngine';
import { turnPid } from '@/lib/movieBoardEngine';
import { syncSelfies, selfieById } from '@/lib/selfies';
import { totalRemainingSeconds } from '@/components/shared/GameDurationClock';
import ScaledFrame from '@/components/shared/ScaledFrame';
import SoundDeck from '@/components/modes/SoundDeck';
import LiveCameraControl from '@/components/tablet/LiveCameraControl';

// 8.0.0 · Admin → Απόψε, όταν παίζει παρτίδα: κονσόλα παραγωγής σε 3 στήλες (Παίκτριες · LIVE TV & κάμερες · Stage control).
// Όπως η Κονσόλα στο κινητό: ΔΕΝ γράφει το σκορ· στέλνει εντολές και τις εκτελεί το Tablet (πρέπει να είναι ανοιχτό).
// Εξαίρεση: MUTE ALL, Ήχοι TV και κάμερες, που γράφονται απευθείας (δεν αγγίζουν το σκορ).
const ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';
const STATUS = { active: 'ΣΤΟΝ ΑΕΡΑ', transition: 'ΑΝΑΜΕΣΑ ΣΕ ΠΡΑΞΕΙΣ', standby: 'ΔΙΑΛΕΙΜΜΑ', finale: 'ΦΙΝΑΛΕ' };
const up = (x) => String(x || '').toLocaleUpperCase('el');
const hms = (s) => (s == null ? '—' : [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':'));
const WHEELS = [[1, 'ΤΡΟΧΟΣ 1'], [2, 'ΤΡΟΧΟΣ 2'], [3, 'ΤΡΟΧΟΣ 3'], [4, 'ΤΡΟΧΟΣ 4 · ΣΟΥΙΤΑ']];

export default function LiveConsole({ code, online = () => false }) {
  const { session, state, joinByCode, updateState } = useGameSession({ autoLoad: false });
  const [note, setNote] = useState(null);
  const [panel, setPanel] = useState('');
  const sentRef = useRef(null);
  useTick(true, 1000);
  useEffect(() => { if (code) joinByCode(code); }, [code, joinByCode]);
  useEffect(() => { if (state) syncSelfies(state); }, [state]);

  const mg = state?.mg || {};
  const cg = mg.cg;
  const players = (state?.players || []).filter(Boolean);
  const stamp = hostStamp(mg);
  useEffect(() => {
    const s = sentRef.current;
    if (!s) return;
    if (stamp !== s.stamp) { sentRef.current = null; setNote({ text: '✓ Έγινε', tone: 'ok' }); return; }
    if (Date.now() - s.at > 5000) { sentRef.current = null; setNote({ text: 'Το Tablet δεν απάντησε. Είναι ανοιχτό στη βραδιά;', tone: 'bad' }); }
  });
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), note.tone === 'bad' ? 6000 : 1600); return () => clearTimeout(t); }, [note]);

  const send = async (action, arg) => {
    if (!session?.sessionCode) return;
    sentRef.current = { stamp, at: Date.now() };
    try { await request('POST', '/api/entities/host-cmd', { sessionCode: session.sessionCode, action, arg }); }
    catch (e) { sentRef.current = null; setNote({ text: e?.status === 429 ? 'Μισό λεπτό 🙂' : 'Δεν στάλθηκε — έλεγξε τη σύνδεση.', tone: 'bad' }); }
  };

  if (!session || !cg) return null;
  let act = null; try { act = currentAct(cg); } catch { /* */ }
  const next = directorNext({ cg, players, polls: state?.polls || {} });
  const live = hostLive(cg);
  const rank = hostRanking(cg, players);
  const turn = (() => { try { return turnPid(cg); } catch { return null; } })();
  const stopped = !!mg.stop || !!state?.stopActive;
  const onCount = players.filter((p) => online(p.id)).length;
  const total = totalRemainingSeconds(state);
  const flash = (cg.log || [])[0];
  const two = (n) => String(n).padStart(2, '0');
  const toggle = (id) => setPanel((p) => (p === id ? '' : id));

  return (
    <section className="a2-live a2-wide" aria-label="Κονσόλα παραγωγής">
      <header className="a2-live__top">
        {state?.rehearsal && <span className="a2-live__badge">● ΠΡΟΒΑ</span>}
        <div className="a2-live__meta"><b>ΠΑΡΤΙΔΑ: {session.sessionCode}</b><small>{act ? `ΠΡΑΞΗ ${two(act.index + 1)}/${two(act.total)}${act.info?.name ? ` · ${up(act.info.name)}` : ''}` : ''} · {STATUS[cg.status] || cg.status}</small></div>
        <div className="a2-live__clock" title="Συνολικός χρόνος">{hms(total)}</div>
        <button type="button" className={`a2-live__stop${stopped ? ' is-on' : ''}`} onClick={() => send('stop')}>{stopped ? '▶ ΣΥΝΕΧΕΙΑ' : '■ ΣΤΟΠ'}</button>
        <span className="a2-live__on">● LIVE</span>
      </header>
      {note && <div className={`a2-live__note ${note.tone === 'bad' ? 'is-bad' : ''}`} role="status">{note.text}</div>}

      <div className="a2-live__cols">
        <div className="a2-live__col">
          <h3>ΠΑΙΚΤΡΙΕΣ</h3>
          {rank.map((p) => {
            const photo = p.photoUrl || selfieById(p.id);
            const on = live?.pid === p.id || (!live && turn === p.id);
            const st = cg.players?.[p.id] || {};
            return (
              <div key={p.id} className={`a2-live__p${on ? ' is-on' : ''}`}>
                <span className="a2-live__ph" style={photo ? { backgroundImage: `url("${photo}")` } : undefined}>{photo ? '' : String(p.name || '?')[0]}</span>
                <div className="a2-live__pi">
                  <b>{p.name}</b>
                  <small>{p.score} ΠΟΝΤΟΙ · Λεία {st.loot || 0} · Token {st.tokens || 0}</small>
                  <small className={online(p.id) ? 'is-ok' : ''}>{online(p.id) ? '● στο κινητό' : '○ εκτός'}</small>
                </div>
                <span className={`a2-live__pill${on ? ' is-on' : ''}`}>{on ? '● ΕΝΕΡΓΗ' : 'ΑΝΑΜΟΝΗ'}</span>
                <span className="a2-live__pm">
                  <button type="button" aria-label={`−1 ${p.name}`} onClick={() => send('points', { pid: p.id, delta: -1 })}>−</button>
                  <button type="button" aria-label={`+1 ${p.name}`} onClick={() => send('points', { pid: p.id, delta: 1 })}>+</button>
                </span>
              </div>
            );
          })}
        </div>

        <div className="a2-live__col">
          <h3>LIVE TV & ΚΑΜΕΡΕΣ</h3>
          <div className="a2-live__tv">
            <span className="a2-live__tag">LIVE TV PREVIEW · PGM</span>
            <ScaledFrame title="TV" src={`/tv?code=${encodeURIComponent(session.sessionCode)}&embed=1&preview=1`} w={1920} h={1080} allow="autoplay; fullscreen" />
            {flash?.text && <div className="a2-live__flash">{flash.text}</div>}
          </div>
          <LiveCameraControl sessionCode={session.sessionCode} camera={state?.camera} cameras={state?.cameras || []} updateState={updateState} />
        </div>

        <div className="a2-live__col">
          <h3>STAGE CONTROL · ΔΙΑΧΕΙΡΙΣΗ ΠΑΙΧΝΙΔΙΟΥ</h3>
          <div className="a2-live__stage">{live ? live.title : next ? next.label : 'Οι παίκτριες παίζουν…'}{live?.left != null ? ` · ⏱ ${live.left}″` : ''}</div>
          <div className="a2-live__k">ΕΠΟΜΕΝΟ</div>
          {next?.kind === 'flow'
            ? <button type="button" className="a2-live__b is-gold" disabled={stopped} onClick={() => send('director', { key: next.key })}>▷ ΕΝΑΡΞΗ / ΜΕΤΑΒΑΣΗ<small>{next.label}</small></button>
            : <p className="a2-muted">{next ? `⏳ Περιμένει εσένα στο Tablet: ${next.label}` : 'Δεν χρειάζεται κάτι από εσένα τώρα.'}</p>}
          <div className="a2-live__k">TRIGGER CONTROLS</div>
          {live?.kind === 'card' && live.opts.length ? (
            <div className="a2-live__grid">{live.opts.map((label, i) => <button key={label} type="button" className="a2-live__b" disabled={stopped} onClick={() => send('card', { opt: i })}>{label}</button>)}</div>
          ) : (
            <div className="a2-live__grid">
              <button type="button" className="a2-live__b is-ok" disabled={!live || stopped} onClick={() => send(live.kind, { outcome: 'win' })}>✓ ΣΩΣΤΟ</button>
              <button type="button" className="a2-live__b is-bad" disabled={!live || stopped} onClick={() => send(live.kind, { outcome: 'lose' })}>✕ ΛΑΘΟΣ</button>
              {live?.kind === 'trial' && <button type="button" className="a2-live__b" disabled={stopped} onClick={() => send('trial', { outcome: 'pass' })}>⏭ ΠΑΣΟ</button>}
            </div>
          )}
          <div className="a2-live__grid">
            <button type="button" className="a2-live__b" disabled={!(cg.undo || []).length} onClick={() => send('undo')}>↶ ΑΝΑΙΡΕΣΗ</button>
            <button type="button" className={`a2-live__b${state?.muteAll ? ' is-bad' : ''}`} onClick={() => updateState({ muteAll: !state?.muteAll })}>{state?.muteAll ? '🔊 ΗΧΟΣ ON' : '🔇 MUTE ALL'}</button>
            <button type="button" className="a2-live__b" disabled={cg.status === 'finale'} onClick={() => send('standby')}>{cg.status === 'standby' ? '▶ ΤΕΛΟΣ ΔΙΑΛΕΙΜΜΑΤΟΣ' : '⏸ ΔΙΑΛΕΙΜΜΑ'}</button>
          </div>
          <div className="a2-live__k">ΤΡΟΧΟΙ{turn ? ` · για ${players.find((p) => p.id === turn)?.name || ''}` : ''}</div>
          <div className="a2-live__grid">{WHEELS.map(([id, l]) => <button key={id} type="button" className="a2-live__b" disabled={stopped || cg.status !== 'active'} onClick={() => send('wheel', { opt: id })}>{l}</button>)}</div>
        </div>
      </div>

      {panel === 'log' && <div className="a2-live__panel"><h3>ΙΣΤΟΡΙΚΟ</h3>{(cg.log || []).slice(0, 30).map((l, i) => <div key={`${l.t}-${i}`} className="a2-live__logl"><span>{new Date(l.t).toLocaleTimeString('el-GR')}</span>{l.text}</div>)}</div>}
      {panel === 'sound' && <div className="a2-live__panel"><SoundDeck state={state} updateState={updateState} openSignal={1} /></div>}
      {panel === 'qr' && (
        <div className="a2-live__panel a2-live__qrs">
          {[['📱 Κινητά', `/play?code=${session.sessionCode}`], ['📺 TV', `/tv?code=${session.sessionCode}`], ['📟 Tablet', `/?code=${session.sessionCode}`]].map(([l, path]) => (
            <div key={l}><QRCodeSVG value={`${ORIGIN}${path}`} size={140} level="M" includeMargin /><b>{l}</b></div>
          ))}
        </div>
      )}
      <footer className="a2-live__bar">
        <a className="a2-live__bb" href={`/tv?code=${encodeURIComponent(session.sessionCode)}`} target="_blank" rel="noreferrer">📺 TV OUT</a>
        <span className="a2-live__bb">⚡ ΣΥΝΔΕΣΕΙΣ ({onCount}/{players.length})</span>
        <button type="button" className={`a2-live__bb${panel === 'log' ? ' is-on' : ''}`} onClick={() => toggle('log')}>🕘 ΙΣΤΟΡΙΚΟ</button>
        <button type="button" className={`a2-live__bb${panel === 'sound' ? ' is-on' : ''}`} onClick={() => toggle('sound')}>🔊 ΗΧΟΙ TV</button>
        <button type="button" className={`a2-live__bb${panel === 'qr' ? ' is-on' : ''}`} onClick={() => toggle('qr')}>▦ QR CODE</button>
        <a className="a2-live__bb" href={`/?code=${encodeURIComponent(session.sessionCode)}`} target="_blank" rel="noreferrer">🎬 ΣΚΗΝΟΘΕΤΗΣ (Tablet)</a>
      </footer>
    </section>
  );
}
