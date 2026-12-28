import React, { useEffect, useState } from 'react';
import { appApi, request } from '@/api/apiClient';
import { FORMATS } from '@/data/modes/campaignContent';
import { squareJpeg } from '@/lib/selfies'; // 6.2.0 · 📷 φωτογραφία ανά παίκτρια
import * as K from '@/lib/kickoff'; // 8.1.0
import { STAGES } from '@/data/modes/kickoffContent';
import { hostLive } from '@/lib/hostRemote';
import { turnPid } from '@/lib/movieBoardEngine';
import { currentAct } from '@/lib/campaignEngine';
import { GAMES } from '@/data/modes/movieGames'; // 26.0.0

// 22.0.0 · Νέο Admin → ΠΑΙΚΤΡΙΕΣ → Απόψε: ό,τι δήλωσε κάθε παίκτρια της παρτίδας στη φόρμα (νύχια, παπούτσια, κάλτσες, διάρκεια, υγεία).

const SHOES = { sneakers: '👟 Αθλητικά', heels: '👠 Τακούνια', boots: '🥾 Μποτάκια', flats: '🥿 Μπαλαρίνες', flipflops: '🩴 Σαγιονάρες' };
const SCALE = (v) => (v ? `${'●'.repeat(Math.max(1, Math.min(5, Number(v))))}${'○'.repeat(5 - Math.max(1, Math.min(5, Number(v))))} ${v}/5` : '—'); // 26.0.0
const favOf = (m) => ((m.favGames || []).map((g) => GAMES.find((x) => x.id === g)?.name || g).join(', ') || '—');
const SOCKS = { short: '🧦 Κοντές', long: '🧦 Ψηλές', fluffy: '☁️ Χνουδωτές', none: '⭕ Χωρίς' };

const ONLINE_MS = 45000;
// 24.2.0 · Ποιες είναι συνδεδεμένες τώρα (heartbeat κινητού) — μεταφέρθηκε από το παλιό «Παίκτριες & ρόλοι».
function usePresence(sessionCode) {
  const [presence, setPresence] = useState({});
  useEffect(() => {
    if (!sessionCode) { setPresence({}); return undefined; }
    let alive = true;
    request('GET', `/api/entities/player-presence/${encodeURIComponent(sessionCode)}`)
      .then((data) => { if (alive) setPresence(Object.fromEntries((data.players || []).map((item) => [item.playerId, item.lastSeenAt]))); })
      .catch(() => {});
    const unsubscribe = appApi.entities.PlayerPresence.subscribe((event) => {
      if (!alive || event?.data?.sessionCode !== sessionCode || !event.data.playerId) return;
      setPresence((current) => ({ ...current, [event.data.playerId]: Number(event.data.lastSeenAt) || Date.now() }));
    });
    const expiry = window.setInterval(() => {
      setPresence((current) => Object.fromEntries(Object.entries(current).filter(([, t]) => Date.now() - Number(t) <= ONLINE_MS)));
    }, 5000);
    return () => { alive = false; unsubscribe?.(); window.clearInterval(expiry); };
  }, [sessionCode]);
  return presence;
}

// 6.2.0 · Φωτογραφία ανά παίκτρια από το Admin: ίδιος δρόμος με το selfie του κινητού (state.selfies) →
// φαίνεται αμέσως σε Tablet, TV και κινητό αντί για το αρχικό του ονόματος.
function PlayerPhoto({ session, p }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const url = done || session?.state?.selfies?.[p.id] || '';
  const onFile = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setBusy(true); setErr('');
    try { const image = await squareJpeg(f); const r = await request('POST', '/api/entities/selfie', { sessionCode: session.sessionCode, playerId: p.id, image }); if (r?.url) setDone(r.url); } catch (x) { setErr(x.message || 'Δεν ανέβηκε'); }
    setBusy(false);
  };
  return (
    <label className="flex cursor-pointer items-center gap-2" title="Ανέβασε φωτογραφία">
      <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-xl bg-white/10 text-lg">{url ? <img src={url} alt="" className="h-full w-full object-cover" /> : '📷'}</span>
      <span className="text-xs">{busy ? 'Ανεβαίνει…' : err || (url ? 'Αλλαγή' : 'Ανέβασμα')}</span>
      <input type="file" accept="image/*" hidden onChange={onFile} disabled={busy} />
    </label>
  );
}

// 8.1.0 · Κάρτες παικτριών (όπως η εικόνα): #, ΕΝΕΡΓΗ/ΑΝΑΜΟΝΗ, φωτογραφία, πόντοι, Wanted, Λεία & Token,
// παπούτσια/κάλτσες που έμειναν (στο Ξεκίνημα), φάση, κινητό, και «Προφίλ» με ό,τι δήλωσε στη φόρμα.
function RosterCards({ session, players, online }) {
  const [open, setOpen] = useState(null);
  const cg = session?.state?.mg?.cg;
  const up = (x) => String(x || '').toLocaleUpperCase('el');
  let live = null; let turn = null; let act = null;
  try { live = cg ? hostLive(cg) : null; turn = cg ? turnPid(cg) : null; act = cg ? currentAct(cg) : null; } catch { /* */ }
  const stage = cg?.kick && cg.kick.stage !== 'done' ? STAGES[cg.kick.stage] : null;
  const phase = stage ? stage.title : act ? `ΠΡΑΞΗ ${act.index + 1} · ${up(act.info?.name || '')}` : 'ΧΩΡΙΣ ΠΑΙΧΝΙΔΙ';
  const total = players.reduce((n, p) => n + (cg?.players?.[p.id]?.points || 0), 0);
  return (
    <section className="a2-roster">
      <header className="a2-roster__h">
        <h3>ΠΑΙΚΤΡΙΕΣ ({players.length}) — ΠΛΗΡΗΣ ΚΑΤΑΣΤΑΣΗ & ΣΚΟΡ</h3>
        <span className="a2-roster__chip">ΣΥΝΟΛΙΚΟΙ ΠΟΝΤΟΙ: <b>{total}</b></span>
        <span className="a2-roster__chip">ΕΝΕΡΓΗ ΦΑΣΗ: <b>{phase}</b></span>
      </header>
      <div className="a2-roster__grid">
        {players.map((p, i) => {
          const st = cg?.players?.[p.id] || {};
          const on = !!cg && (live?.pid === p.id || (!live && turn === p.id) || cg.kick?.q?.pid === p.id);
          const photo = session?.state?.selfies?.[p.id] || p.photoUrl || '';
          const m = p.movieProfile || {};
          const kick = cg?.kick && cg.kick.stage !== 'done';
          const shoes = kick ? K.piecesLeft(cg, p.id, 1) : null; const socks = kick ? K.piecesLeft(cg, p.id, 2) : null;
          return (
            <article key={p.id} className={`a2-rc${on ? ' is-on' : ''}`}>
              <div className="a2-rc__top"><span className="a2-rc__no">#{String(i + 1).padStart(2, '0')}</span><span className={`a2-rc__st${on ? ' is-on' : ''}`}>{on ? '● ΕΝΕΡΓΗ' : 'ΑΝΑΜΟΝΗ'}</span></div>
              <div className="a2-rc__ph" style={photo ? { backgroundImage: `url("${photo}")` } : undefined}>{photo ? '' : up(p.name || '?')[0]}</div>
              <h4>{up(p.name || '—')}</h4>
              <small className="a2-rc__sub">ΠΑΙΚΤΡΙΑ{m.age ? ` · ${m.age} ΕΤΩΝ` : ''}</small>
              <div className="a2-rc__score"><b>{st.points || 0} ΠΟΝΤΟΙ</b><span>WANTED: ★ {st.wanted || 0}</span></div>
              <div className="a2-rc__bag">ΛΕΙΑ {st.loot || 0} · TOKEN {st.tokens || 0}</div>
              {kick && (
                <div className="a2-rc__shoes">
                  <small>ΤΟΥ ΕΜΕΙΝΑΝ: <b>{shoes} ΠΑΠΟΥΤΣΙΑ · {socks} ΚΑΛΤΣΕΣ</b></small>
                  <div>{[0, 1].map((k) => <i key={`s${k}`} className={k < shoes ? '' : 'is-off'}>👟</i>)}{[0, 1].map((k) => <i key={`c${k}`} className={k < socks ? '' : 'is-off'}>🧦</i>)}</div>
                </div>
              )}
              <div className="a2-rc__phase">{on && stage ? `${stage.title} (ΕΝ ΕΞΕΛΙΞΕΙ)` : phase}</div>
              <div className="a2-rc__foot">
                <button type="button" className={`a2-btn${on ? ' a2-btn--gold' : ''}`} onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? 'ΚΛΕΙΣΙΜΟ' : 'ΠΡΟΦΙΛ'}</button>
                <span className={`a2-rc__net${online(p.id) ? ' is-on' : ''}`} title={online(p.id) ? 'Στο κινητό' : 'Εκτός'}><i /><i /><i /><i /></span>
              </div>
              {open === p.id && (
                <dl className="a2-rc__prof">
                  <dt>Νύχια</dt><dd>{p.nailColor || '—'}</dd>
                  <dt>Παπούτσια</dt><dd>{SHOES[m.shoeType] || m.shoeType || '—'}{m.shoeSize ? ` · ${m.shoeSize}` : ''}</dd>
                  <dt>Κάλτσες</dt><dd>{SOCKS[m.sockType] || m.sockType || '—'}</dd>
                  <dt>Υγεία</dt><dd>{m.health || '—'}</dd>
                  <dt>Γαργάλημα</dt><dd>{SCALE(p.ticklish)}</dd>
                  <dt>Ευαισθησία πελμάτων</dt><dd>{SCALE(p.footSensitivity)}</dd>
                  <dt>Αγαπημένα παιχνίδια</dt><dd>{favOf(m)}</dd>
                </dl>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function PlayersTonight({ activeSession, onNavigate }) {
  const players = Array.isArray(activeSession?.state?.players) ? activeSession.state.players : [];
  const presence = usePresence(activeSession?.sessionCode);
  const online = (id) => !!(presence[id] && Date.now() - Number(presence[id]) <= ONLINE_MS);
  if (!activeSession) return <div className="a2-page"><div className="a2-card"><p className="a2-muted">Δεν υπάρχει παρτίδα. Οι παίκτριες εμφανίζονται εδώ μόλις μπουν από το κινητό.</p></div></div>;
  return (
    <div className="a2-page">
      <div className="a2-intro"><p>Οι {players.length} παίκτριες της παρτίδας <b>{activeSession.sessionCode}</b> και ό,τι δήλωσαν στη φόρμα · <b>{players.filter((p) => online(p.id)).length}</b> συνδεδεμένες τώρα. Το πλήρες ιστορικό της καθεμιάς είναι στις «Κάρτες παικτριών».</p></div>
      {players.length > 0 && <RosterCards session={activeSession} players={players} online={online} />}
      {players.length === 0 ? <div className="a2-card"><p className="a2-muted">Καμία ακόμα.</p></div> : (
        <div className="a2-table-wrap">
          <table className="a2-table">
            <thead><tr><th>Φωτογραφία</th><th>Παίκτρια</th><th>Κινητό</th><th>Νύχια ποδιών</th><th>Παπούτσια</th><th>Νούμερο</th><th>Κάλτσες</th><th>Διάρκεια</th><th>Υγεία / σημειώσεις</th><th>Γαργάλημα</th><th>Ευαισθησία πελμάτων</th><th>Αγαπημένα παιχνίδια</th></tr></thead>
            <tbody>
              {players.map((p) => {
                const m = p.movieProfile || {};
                return (
                  <tr key={p.id}>
                    <td data-label="Φωτογραφία"><PlayerPhoto session={activeSession} p={p} /></td>
                    <td className="a2-table__name">{p.name || '—'}</td>
                    <td data-label="Κινητό">{online(p.id) ? '● Συνδεδεμένη' : '○ Εκτός σύνδεσης'}</td>
                    <td data-label="Νύχια ποδιών">{p.nailColor || '—'}</td>
                    <td data-label="Παπούτσια">{SHOES[m.shoeType] || m.shoeType || '—'}</td>
                    <td data-label="Νούμερο">{m.shoeSize || '—'}</td>
                    <td data-label="Κάλτσες">{SOCKS[m.sockType] || m.sockType || '—'}</td>
                    <td data-label="Διάρκεια">{FORMATS[m.format]?.label || '—'}</td>
                    <td data-label="Υγεία / σημειώσεις">{m.health || '—'}</td>
                    <td data-label="Γαργάλημα">{SCALE(p.ticklish)}</td>
                    <td data-label="Ευαισθησία πελμάτων">{SCALE(p.footSensitivity)}</td>
                    <td data-label="Αγαπημένα παιχνίδια">{favOf(m)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <button type="button" className="a2-btn" onClick={() => onNavigate('history')}>Κάρτες παικτριών (ιστορικό) ›</button>
    </div>
  );
}
