import React, { useState } from 'react';
import * as E from '@/lib/campaignEngine';
import { storyProposals, nextProposal, approveProposal, rejectProposal } from '@/lib/storyEngine';
import { VALUE_LABELS, STATE_LABELS } from '@/data/modes/campaignContent';

// 33.3.0 · Αλλαγή κατάστασης με ένα πάτημα (κάθε πάτημα = επόμενη τιμή)
const QUICK = {
  shoeL: ['on', 'off'], shoeR: ['on', 'off'], sockL: ['on', 'off', 'sleep'], sockR: ['on', 'off', 'sleep'], flipflops: ['no', 'on', 'tied'],
  hands: ['free', 'cuffs_front', 'cuffs_back', 'tied_front', 'tied_back', 'tied_up', 'hogtie', 'chair', 'sofa', 'bed'], feet: ['free', 'tied', 'toes', 'tiptoe', 'hogtie', 'chair', 'sofa', 'bed'],
};
const nextOf = (list, v) => list[(list.indexOf(v) + 1) % list.length];

// 34.0.0 · Εικόνα 2 του PDF «DEAL OF TEMPATIONS»: η κονσόλα της διοργανώτριας στο Tablet.
// Πάνω: «DEAL OF TEMPATIONS · TABLET ΔΙΟΡΓΑΝΩΤΡΙΑΣ / ΣΚΗΝΟΘΕΤΗΣ - LIVE STORY ENGINE» και γραμμή πράξης · ΚΩΔΙΚΟΣ · LIVE ONLINE.
// Αριστερά: ΠΡΟΤΑΣΗ ΣΚΗΝΗΣ (STORY ENGINE) με ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ (ΠΡΟΒΟΛΗ ΣΤΗΝ TV) / ΑΛΛΑΓΗ ΠΡΟΤΑΣΗΣ.
// Δεξιά: ΚΑΤΑΣΤΑΣΗ ΠΑΙΚΤΡΙΩΝ (Wardrobe & Restraint Tracker) και το κόκκινο «ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ».
// Κάτω: ΠΑΙΧΝΙΔΙΑ · ΤΡΟΧΟΙ · MYSTERY BOX · SOUNDDECK · LIVE COMMENTS.
const BAR = ['#E0357F', '#E8A93B', '#9B5CF6', '#30D158', '#3FA9F5', '#FF6B3D', '#F4A7B9', '#7BD3C4'];

// Η φυσική/οπτική κατάσταση της παίκτριας σε μία φράση: «1 παπούτσι εκτός», «Μάσκα ύπνου», «Δεμένοι καρποί»…
export function wearText(st) {
  const s = st.state || {};
  const out = [];
  const shoes = ['shoeL', 'shoeR'].filter((k) => s[k] === 'off').length;
  if (shoes) out.push(shoes === 1 ? '1 παπούτσι εκτός' : '2 παπούτσια εκτός');
  const socks = ['sockL', 'sockR'].filter((k) => s[k] === 'off' || s[k] === 'sleep').length;
  if (socks) out.push(socks === 1 ? '1 κάλτσα εκτός' : '2 κάλτσες εκτός');
  if (s.mask) out.push('Μάσκα ύπνου');
  if (s.hands && s.hands !== 'free') out.push(['tied_front', 'tied_back', 'tied_up'].includes(s.hands) ? 'Δεμένοι καρποί' : VALUE_LABELS[s.hands] || s.hands);
  if (s.feet && s.feet !== 'free' && s.feet !== s.hands) out.push(`Πόδια: ${VALUE_LABELS[s.feet] || s.feet}`);
  if (s.flipflops === 'on' || s.flipflops === 'tied') out.push(s.flipflops === 'tied' ? 'Σαγιονάρες δεμένες' : 'Σαγιονάρες');
  if (s.outfit === 'pajamas') out.push('Πιτζάμες');
  return out.length ? out.join(', ') : 'Ελεύθερη';
}

// 34.0.0 · Τεχνικά flags κατάστασης δίπλα στο όνομα (όπως στη φωτογραφία του Tracker): Wanted, shoeLeftOff, blindfoldActive, wristsBound…
export function techFlags(st) {
  const s = st.state || {};
  const out = [];
  if (st.wanted > 0) out.push('Wanted');
  if (s.shoeL === 'off') out.push('shoeLeftOff');
  if (s.shoeR === 'off') out.push('shoeRightOff');
  if (s.sockL === 'off' || s.sockL === 'sleep') out.push('sockLeftOff');
  if (s.sockR === 'off' || s.sockR === 'sleep') out.push('sockRightOff');
  if (s.mask) out.push('blindfoldActive');
  if (s.hands && s.hands !== 'free') out.push('wristsBound');
  if (s.feet && s.feet !== 'free') out.push('anklesBound');
  return out;
}

export default function StoryConsole({ cg, up, players, sessionCode, log, stopped, toggleStop, onNav, mirror, guide = null, plan = null, runPlan = null, more = false }) {
  const [open, setOpen] = useState('');
  const act = E.currentAct(cg);
  const p = storyProposals(cg, players);
  const nameOf = (id) => players.find((x) => x.id === id)?.name || '—';
  const releaseAll = () => {
    const bound = players.filter((pl) => wearText(E.statsOf(cg, pl.id)) !== 'Ελεύθερη').map((pl) => pl.name);
    up((c) => E.logLine(players.reduce((acc, pl) => E.releaseAll(acc, pl.id), c), `🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ${bound.length ? ` · ${bound.join(', ')}` : ''}`));
    if (!stopped) toggleStop?.();
    log?.('🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ');
  };
  const NAV = [['games', '🎮', 'ΠΑΙΧΝΙΔΙΑ'], ['wheels', '🎡', 'ΤΡΟΧΟΙ'], ['mystery', '📦', 'MYSTERY BOX'], ['sound', '🔊', 'SOUNDDECK'], ['comments', '💬', 'LIVE COMMENTS'], ['film', '🎞️', 'ΤΑΙΝΙΑ'], ['more', more ? '✕' : '⋯', more ? 'ΛΙΓΟΤΕΡΑ' : 'ΠΕΡΙΣΣΟΤΕΡΑ']];
  return (
    <section className="sc-root" aria-label="Tablet διοργανώτριας">
      <header className="sc-head">
        <div className="sc-head__t">DEAL OF TEMPATIONS · TABLET ΔΙΟΡΓΑΝΩΤΡΙΑΣ</div>
        <div className="sc-head__s">ΣΚΗΝΟΘΕΤΗΣ - LIVE STORY ENGINE</div>
      </header>
      <div className="sc-grid">
        <div className="sc-left">
          <div className="sc-status">
            <span>ΠΡΑΞΗ {act.index + 1}: {act.info.name}</span>
            {sessionCode && <span> · ΚΩΔΙΚΟΣ: <b>{sessionCode}</b></span>}
            <span className="sc-live">LIVE ONLINE</span>
          </div>
          <div className="sc-prop">
            <div className="sc-prop__k">🎬 ΠΡΟΤΑΣΗ ΕΠΟΜΕΝΗΣ ΣΚΗΝΗΣ:</div>
            {p ? (
              <div className="sc-prop__b">
                <div className="sc-prop__h" style={{ fontSize: '1.6em' }}>{p.current.scene}</div>
                <div className="sc-prop__h">{p.headline}</div>
                <div className="sc-prop__t">Πρόταση: {p.current.text}</div>
              </div>
            ) : guide ? (
              <div className="sc-prop__b">
                <div className="sc-prop__k">🧭 ΤΩΡΑ</div>
                <div className="sc-prop__h" style={{ fontSize: '1.6em' }}>{guide.icon} {guide.title}</div>
                <div className="sc-prop__t">{guide.text}</div>
              </div>
            ) : (
              <div className="sc-prop__b"><div className="sc-prop__t">Μόλις τελειώσει η επόμενη δοκιμασία, εδώ έρχεται η πρόταση για την επόμενη σκηνή.</div></div>
            )}
          </div>
          {/* 33.3.0 · ένα χρυσό κουμπί για όλη τη βραδιά: Έγκριση πρότασης ή το σωστό επόμενο βήμα */}
          {p || !plan ? (
            <button type="button" className="sc-ok" disabled={!p || mirror} onClick={() => up((c) => approveProposal(c, players))}>
              <span>✅ ΕΓΚΡΙΣΗ &amp; ΠΡΟΒΟΛΗ ΣΤΗΝ TV</span>
            </button>
          ) : (
            <button type="button" className="sc-ok" disabled={mirror} onClick={() => runPlan?.(plan)}>
              <span>▶ ΕΠΟΜΕΝΟ: {plan.label}</span>
            </button>
          )}
          <button type="button" className="sc-no" disabled={!p || mirror} onClick={() => up((c) => rejectProposal(c, players))}>
            <span>✕ ΑΠΟΡΡΙΨΗ</span>
          </button>
          <button type="button" className="sc-no" style={{ background: '#2a2f45' }} disabled={!p || mirror || (p && p.options.length < 2)} onClick={() => up((c) => nextProposal(c))}>
            <span>↻ ΑΛΛΑΓΗ ΠΡΟΤΑΣΗΣ</span>
          </button>
        </div>
        <div className="sc-right">
          <div className="sc-right__h">ΚΑΤΑΣΤΑΣΗ ΠΑΙΚΤΡΙΩΝ</div>
          <div className="sc-right__s">(WARDROBE &amp; RESTRAINT TRACKER)</div>
          <div className="sc-cards">
            {players.map((pl, i) => {
              const st = E.statsOf(cg, pl.id);
              return (
                <div key={pl.id} className="sc-card" style={{ '--bar': BAR[i % BAR.length], cursor: mirror ? undefined : 'pointer' }}
                  role="button" tabIndex={0} aria-expanded={open === pl.id} onClick={() => !mirror && setOpen(open === pl.id ? '' : pl.id)}>
                  <b>{nameOf(pl.id).toLocaleUpperCase('el')}{E.isJailed(cg, pl.id) ? ' ⛓️' : ''} {open === pl.id ? '▴' : '▾'}</b>
                  <span>[{wearText(st)}] · Λεία: {st.loot} · Token: {st.tokens} · Wanted: {st.wanted > 0 ? `+${st.wanted}` : 0}</span>
                  {open === pl.id && (
                    <div className="sc-quick" onClick={(e) => e.stopPropagation()}>
                      {Object.keys(QUICK).map((k) => (
                        <button key={k} type="button" onClick={() => up((c) => E.setState(c, pl.id, { [k]: nextOf(QUICK[k], E.statsOf(c, pl.id).state?.[k] || QUICK[k][0]), release: k === 'hands' || k === 'feet' }))}>
                          {STATE_LABELS[k] || k}: <b>{VALUE_LABELS[st.state?.[k] || QUICK[k][0]] || st.state?.[k]}</b>
                        </button>
                      ))}
                      <button type="button" onClick={() => up((c) => E.setState(c, pl.id, { mask: !E.statsOf(c, pl.id).state?.mask }))}>Μάσκα ύπνου: <b>{st.state?.mask ? 'Ναι' : 'Όχι'}</b></button>
                      {[['loot', 'Λεία'], ['tokens', 'Token'], ['wanted', 'Wanted']].map(([k, l]) => (
                        <span key={k} className="sc-quick__n">{l}
                          <button type="button" onClick={() => up((c) => E.applyDelta(c, pl.id, { [k]: -1 }))}>−1</button>
                          <button type="button" onClick={() => up((c) => E.applyDelta(c, pl.id, { [k]: 1 }))}>+1</button>
                        </span>
                      ))}
                      <button type="button" onClick={() => up((c) => E.releaseAll(c, pl.id))}>🔓 Λύσιμο</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button type="button" className="sc-stop" disabled={mirror} onClick={releaseAll}>
            <small>Κουμπί:</small><span>[🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ]</span>
          </button>
        </div>
      </div>
      <nav className="sc-nav">
        {NAV.map(([id, icon, label], i) => (
          <React.Fragment key={id}>
            {i > 0 && <span className="sc-nav__dot">·</span>}
            <button type="button" onClick={() => onNav?.(id)}><span aria-hidden="true">{icon}</span> {label}</button>
          </React.Fragment>
        ))}
      </nav>
    </section>
  );
}
