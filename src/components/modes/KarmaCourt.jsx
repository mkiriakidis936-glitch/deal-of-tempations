import React, { useState } from 'react';
import * as G from '@/lib/movieGamesEngine';
import { statsOf, canPayTokens } from '@/lib/campaignEngine';
import { selfieById } from '@/lib/selfies';
import { useTick } from '@/lib/modeKit';

// 34.1.2 · ⚖️ Πτώση Κάρμα, 💸 Πρόστιμο & Δικαστήριο — Tablet (γυαλί + ελαφρύ 3D), κινητό (κάρτα που γυρίζει), TV (κινούμενο 3D).

const Face = ({ pid, name, cls = 'dx-ph' }) => {
  const url = pid ? selfieById(pid) : '';
  return url ? <img src={url} alt="" className={cls} /> : <span className={cls}>{(name || '?').slice(0, 1)}</span>;
};

function Scale({ r, big = false }) {
  const tot = r.guilty + r.innocent;
  const g = tot ? (r.guilty / tot) * 100 : 50;
  return (
    <div className={`dx-scale ${big ? 'dx-tv-scale' : ''}`}>
      <i className="g" style={{ width: `${g}%` }}>{big && r.guilty ? r.guilty : ''}</i>
      <i className="a" style={{ width: `${100 - g}%` }}>{big && r.innocent ? r.innocent : ''}</i>
    </div>
  );
}

const verdictLabel = (v) => (v === 'guilty' ? 'ΕΝΟΧΗ' : v === 'innocent' ? 'ΑΘΩΑ' : 'ΙΣΟΨΗΦΙΑ');

// ---------- Tablet ----------
export function KarmaTablet({ cg, target, up, log, nameOf }) {
  useTick(!!cg.kcourt, 1000);
  const [burst, setBurst] = useState(null);
  const st = target ? statsOf(cg, target) : null;
  const again = !!st && st.flags?.karmaAct === (cg.act || 0);
  const fire = (id, text, minus = true) => setBurst({ id, text, minus, k: Date.now() });
  const court = cg.kcourt;
  const r = G.courtResult(cg);
  const left = G.courtLeft(cg);
  const B = ({ id }) => (burst?.id === id ? <span key={burst.k} className={`gx-burst ${burst.minus ? 'is-minus' : ''}`}>{burst.text}</span> : null);
  return (
    <div className="mvg-glass mvg-3d space-y-3 p-3">
      <div className="flex items-center gap-3">
        <div className="font-bold">⚖️ Πτώση Κάρμα · 💸 Πρόστιμο · Δικαστήριο</div>
        {target && <span className="dx-badge3d ml-auto"><Face pid={target} name={nameOf(target)} /> {nameOf(target)} · {st.points} π.{st.flags?.noVote ? ' · 🚫 ψήφος' : ''}</span>}
      </div>

      {/* Δικαστήριο */}
      <div className="mvg-glass space-y-2 p-3">
        {!court ? (
          <button type="button" className="dx-key dx-key--dark w-full" disabled={!target} onClick={() => { up((c) => G.openCourt(c, target)); log(`⚖️ Δικαστήριο: ${nameOf(target)}`); }}>
            <span className="text-lg">⚖️ ΔΙΚΑΣΤΗΡΙΟ {G.COURT_SECS}″</span><small>ψηφίζουν οι υπόλοιπες από το κινητό · φαίνεται στην TV</small>
          </button>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="dx-gavel text-2xl">🔨</span>
              <b className="text-lg">{nameOf(court.pid)}</b>
              <span className="ml-auto text-2xl font-black tabular-nums">{left ? `${left}″` : verdictLabel(r.verdict)}</span>
            </div>
            <Scale r={r} />
            <div className="flex justify-between text-sm"><span>🔴 Ένοχη {r.guilty}</span><span>Αθώα {r.innocent} 🟢</span></div>
            <button type="button" className="dx-key dx-key--dark w-full" onClick={() => up((c) => G.closeCourt(c))}>✕ ΚΛΕΙΣΙΜΟ ΔΙΚΑΣΤΗΡΙΟΥ</button>
          </>
        )}
      </div>

      {/* Πτώση Κάρμα */}
      <div className="grid grid-cols-2 gap-2">
        {[['wanted', '⚖️ ΚΑΡΜΑ', '+ ⭐ Καταζητούμενη', '+1 Καταζητούμενη'], ['vote', '⚖️ ΚΑΡΜΑ', '+ 🚫 χάνει ψήφο', 'χάνει την ψήφο/επιλογή στον επόμενο γύρο']].map(([m, a, b, txt]) => (
          <button key={m} type="button" className="dx-key dx-key--amber" disabled={!target}
            onClick={() => { up((c) => G.karmaDrop(c, target, Date.now(), m)); log(`⚖️ Πτώση Κάρμα: ${nameOf(target)} (${again ? '−2' : '−1'} πόντοι, ${txt})`); fire(`k_${m}`, again ? '−2' : '−1'); }}>
            <B id={`k_${m}`} /><span>{a} {again ? '−2' : '−1'}</span><small>{b}</small>
          </button>
        ))}
      </div>
      {st?.flags?.noVote && (
        <button type="button" className="dx-key dx-key--gold w-full" disabled={!canPayTokens(cg, target, 1)}
          onClick={() => { up((c) => G.buyBackVote(c, target)); log(`🪙 ${nameOf(target)} εξαγόρασε την ψήφο της με 1 Token`); fire('buy', '−1 🪙'); }}>
          <B id="buy" /><span>🪙 ΕΞΑΓΟΡΑ ΨΗΦΟΥ</span><small>1 Token · έχει {st.tokens}</small>
        </button>
      )}

      {/* Πρόστιμο */}
      <div className="grid grid-cols-2 gap-2">
        {G.FINE_OPTIONS.map((o) => (
          <button key={o.id} type="button" className="dx-key dx-key--red" disabled={!target}
            onClick={() => { up((c) => G.fine(c, target, Date.now(), o.id)); log(`💸 Πρόστιμο: ${nameOf(target)} (${o.log})`); fire(`f_${o.id}`, o.id === 'points' ? '−2' : o.id === 'wanted' ? '+1 ⭐' : '💸'); }}>
            <B id={`f_${o.id}`} /><span>💸 ΠΡΟΣΤΙΜΟ</span><small>{o.label}</small>
          </button>
        ))}
      </div>
      {!target && <div className="text-xs opacity-70">Διάλεξε πρώτα παίκτρια.</div>}
    </div>
  );
}

// ---------- Κινητό ----------
export function CourtPhone({ cg, me, players = [], sendAction }) {
  const court = cg?.kcourt;
  if (!court || court.pid === me?.id || G.courtLeft(cg) <= 0) return null;
  const name = players.find((p) => p.id === court.pid)?.name || '';
  const mine = court.ballots?.[me.id];
  return (
    <div className={`gx-flip ${mine ? 'is-flipped' : ''}`}>
      <div className="gx-flip-inner">
        <div className="gx-face mvg-glass mvg-3d space-y-3 p-4 text-center">
          <div className="text-xs font-bold uppercase tracking-widest text-white/60">⚖️ Δικαστήριο · ⏱ {G.courtLeft(cg)}″</div>
          <Face pid={court.pid} name={name} cls="mx-auto block h-24 w-24 rounded-full border-4 border-[color:var(--pg-e8c26b,#E8C26B)] object-cover" />
          <div className="text-2xl font-black">{name}</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="dx-key dx-key--red" onClick={() => sendAction('cg_court', { value: 'guilty' })}><span className="text-lg">🔴 ΕΝΟΧΗ</span></button>
            <button type="button" className="dx-key dx-key--dark" style={{ backgroundColor: '#2F9E63' }} onClick={() => sendAction('cg_court', { value: 'innocent' })}><span className="text-lg">🟢 ΑΘΩΑ</span></button>
          </div>
        </div>
        <div className="gx-face gx-face-back mvg-glass flex flex-col items-center justify-center gap-2 p-4 text-center">
          <div className="text-5xl">{mine === 'guilty' ? '🔴' : '🟢'}</div>
          <div className="text-xl font-black">Ψήφισες: {mine === 'guilty' ? 'ΕΝΟΧΗ' : 'ΑΘΩΑ'}</div>
          <div className="text-sm text-white/60">⏱ {G.courtLeft(cg)}″ · πάτα για αλλαγή</div>
          <div className="grid w-full grid-cols-2 gap-2">
            <button type="button" className={`dx-key dx-key--red ${mine === 'guilty' ? 'is-on' : ''}`} onClick={() => sendAction('cg_court', { value: 'guilty' })}>ΕΝΟΧΗ</button>
            <button type="button" className={`dx-key dx-key--dark ${mine === 'innocent' ? 'is-on' : ''}`} style={{ backgroundColor: '#2F9E63' }} onClick={() => sendAction('cg_court', { value: 'innocent' })}>ΑΘΩΑ</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- TV ----------
export function CourtTV({ cg, players = [] }) {
  useTick(!!cg?.kcourt, 500);
  const court = cg?.kcourt;
  if (!court || Date.now() - court.until > 10000) return null;
  const name = players.find((p) => p.id === court.pid)?.name || '';
  const r = G.courtResult(cg);
  const left = G.courtLeft(cg);
  return (
    <div className="mvg-tv dx-tv-over">
      <div className="mvg-glass mvg-sheen gx-takeover-card dx-tv-card space-y-6">
        <div className="mvg-title3d text-4xl font-black tracking-widest">⚖️ ΔΙΚΑΣΤΗΡΙΟ</div>
        <div className="flex items-center justify-center gap-10">
          <span className="dx-gavel" style={{ fontSize: 'clamp(70px,7vw,140px)' }}>🔨</span>
          <div className="mvg-float"><Face pid={court.pid} name={name} cls="dx-tv-face" /></div>
          <div className="dx-tv-big">{left ? `${left}″` : ''}</div>
        </div>
        <div className="dx-tv-name">{name}</div>
        {left > 0 ? (
          <>
            <Scale r={r} big />
            <div className="flex justify-between text-3xl font-black"><span>🔴 ΕΝΟΧΗ</span><span>ΑΘΩΑ 🟢</span></div>
          </>
        ) : (
          <div><span className="dx-stamp" style={{ color: r.verdict === 'guilty' ? '#FF5A5F' : r.verdict === 'innocent' ? '#45D98A' : '#E8C26B' }}>{verdictLabel(r.verdict)}</span>
            <div className="mt-4 text-3xl">Ένοχη {r.guilty} · Αθώα {r.innocent}</div></div>
        )}
      </div>
    </div>
  );
}
