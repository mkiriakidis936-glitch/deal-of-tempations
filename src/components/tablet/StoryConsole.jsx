import React, { useEffect, useRef, useState } from 'react';
import { selfieById } from '@/lib/selfies'; // 11.0.1 · πρόσωπο αντί για αρχικό
import { watchCamera } from '@/lib/liveCamera';
import { sayPatch } from '@/lib/djDeck';
import { scanOf, scanClaim, scanOpenBox, scanReveal } from '@/lib/scan'; // 5.0 · 👣 Scanner
import { scanById } from '@/data/scanCatalog';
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

// 5.0 · Η κονσόλα όπως στην εικόνα 1: πάνω μπάρα LIVE, «Πρόταση σκηνής για έγκριση», Πολυκάμερα, Wardrobe & Restraint Tracker
// με ετικέτες ανά παίκτρια και «Λύσιμο / ΣΤΟΠ» σε κάθε μία, κάτω μπάρα.
const CHIP = { Wanted: 'r', wristsBound: 'y', anklesBound: 'y', blindfoldActive: 'r', shoeLeftOff: 'y', shoeRightOff: 'y', sockLeftOff: 'y', sockRightOff: 'y' };
const CHIP_EL = { Wanted: 'WANTED', wristsBound: 'ΔΕΜΕΝΟΙ ΚΑΡΠΟΙ', anklesBound: 'ΔΕΜΕΝΑ ΠΟΔΙΑ', blindfoldActive: 'ΜΑΣΚΑ ΥΠΝΟΥ', shoeLeftOff: 'ΑΡ. ΠΑΠΟΥΤΣΙ ΕΚΤΟΣ', shoeRightOff: 'ΔΕΞ. ΠΑΠΟΥΤΣΙ ΕΚΤΟΣ', sockLeftOff: 'ΑΡ. ΚΑΛΤΣΑ ΕΚΤΟΣ', sockRightOff: 'ΔΕΞ. ΚΑΛΤΣΑ ΕΚΤΟΣ' };
const clock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600); const m = Math.floor((t % 3600) / 60); const x = t % 60; return [h, m, x].map((n) => String(n).padStart(2, '0')).join(':'); };

function CamTile({ sessionCode, cam, n, program, onCut, disabled }) {
  const v = useRef(null);
  const [status, setStatus] = useState(cam ? 'connecting' : 'off');
  useEffect(() => {
    if (!cam || !sessionCode) return undefined;
    return watchCamera({ sessionCode, camId: cam.camId, onStatus: setStatus, onStream: (s) => { if (v.current) v.current.srcObject = s; } });
  }, [sessionCode, cam?.camId]);
  return (
    <button type="button" className={`dc-cam${program ? ' is-program' : ''}`} disabled={disabled || !cam} onClick={() => cam && onCut(cam)}>
      {cam ? <video ref={v} muted playsInline autoPlay /> : <span className="dc-cam__off">Χωρίς κάμερα</span>}
      <span className="dc-cam__l">CAM {n}{program ? ' [LIVE]' : ''}{cam ? ` · ${cam.label || ''}` : ''}{cam && status !== 'live' ? ' · σύνδεση…' : ''}</span>
    </button>
  );
}

export default function StoryConsole({ cg, up, players, sessionCode, log, stopped, toggleStop, onNav, mirror, guide = null, plan = null, runPlan = null, more = false, camera = null, cameras = [], updateState = null, muted = false, onMute = null, scanCfg = {} }) {
  const [open, setOpen] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const act = E.currentAct(cg);
  const p = storyProposals(cg, players);
  const nameOf = (id) => players.find((x) => x.id === id)?.name || '—';
  const releaseAll = () => {
    const bound = players.filter((pl) => wearText(E.statsOf(cg, pl.id)) !== 'Ελεύθερη').map((pl) => pl.name);
    up((c) => E.logLine(players.reduce((acc, pl) => E.releaseAll(acc, pl.id), c), `🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ${bound.length ? ` · ${bound.join(', ')}` : ''}`));
    if (!stopped) toggleStop?.();
    log?.('🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ');
  };
  const releaseOne = (pl) => { up((c) => E.logLine(E.releaseAll(c, pl.id), `🔓 Λύσιμο / ΣΤΟΠ · ${pl.name}`)); log?.(`🔓 Λύσιμο / ΣΤΟΠ · ${pl.name}`); };
  const cut = (c) => { if (camera?.live) updateState?.({ camera: { ...camera, camId: c.camId, label: c.label, presenter: !!c.presenter, auto: false, at: Date.now() } }); };
  const auto = () => { if (camera?.live) updateState?.({ camera: { ...camera, auto: !camera.auto } }); };
  const say = () => { const t = window.prompt('Τι να πει η TV;'); if (t) updateState?.(sayPatch(t)); };
  const cams = Array.from({ length: Math.max(6, cameras.length) }, (_, i) => cameras[i] || null).slice(0, 6);
  const NAV = [['games', '🎮', 'ΠΑΙΧΝΙΔΙΑ'], ['wheels', '🎡', 'ΤΡΟΧΟΙ'], ['mystery', '📦', 'MYSTERY BOX'], ['newgames', '🎲', 'ΝΕΑ 18+'], ['sound', '🔊', 'ΗΧΟΙ'], ['comments', '💬', 'ΣΧΟΛΙΑ'], ['film', '🎞️', 'ΤΑΙΝΙΑ'], ['more', more ? '✕' : '⋯', more ? 'ΛΙΓΟΤΕΡΑ' : 'ΠΕΡΙΣΣΟΤΕΡΑ']];
  return (
    <section className="dc-root" aria-label="Tablet διοργανώτριας">
      <header className="dc-top">
        <div><div className="dc-brand">DEAL OF TEMPATIONS</div><div className="dc-sub">ΚΟΝΣΟΛΑ ΣΚΗΝΟΘΕΣΙΑΣ · LIVE</div></div>
        <div className="dc-mid">
          <div className="dc-live">● LIVE · {clock(now - (cg.startedAt || now))}</div>
          <div className="dc-sub">ΠΡΑΞΗ {act.index + 1} · {String(act.info.name || '').toLocaleUpperCase('el')}</div>
          {sessionCode && <div className="dc-sub dc-sub--s">ΚΩΔΙΚΟΣ {sessionCode}</div>}
        </div>
        <div className="dc-host">👤 HOST CONTROL</div>
      </header>

      <div className="dc-panel dc-approve">
        <div className="dc-panel__h">☑ ΠΡΟΤΑΣΗ ΣΚΗΝΗΣ ΓΙΑ ΕΓΚΡΙΣΗ</div>
        <div className="dc-approve__b">
          <div className="dc-approve__t">
            {p ? (<><b>{p.current.scene}</b><span>{p.headline} · {p.current.text}</span></>)
              : guide ? (<><b>{guide.icon} {guide.title}</b><span>{guide.text}</span></>)
                : (<><b>Αναμονή</b><span>Μόλις τελειώσει η επόμενη δοκιμασία, εδώ έρχεται η πρόταση για την επόμενη σκηνή.</span></>)}
          </div>
          <div className="dc-approve__k">
            {p || !plan ? (
              <button type="button" className="dc-btn dc-btn--ok" disabled={!p || mirror} onClick={() => up((c) => approveProposal(c, players))}>✅ ΕΓΚΡΙΣΗ ΣΚΗΝΗΣ</button>
            ) : (
              <button type="button" className="dc-btn dc-btn--ok" disabled={mirror} onClick={() => runPlan?.(plan)}>▶ ΕΠΟΜΕΝΟ: {plan.label}</button>
            )}
            <button type="button" className="dc-btn dc-btn--no" disabled={!p || mirror} onClick={() => up((c) => rejectProposal(c, players))}>✕ ΑΠΟΡΡΙΨΗ</button>
            <button type="button" className="dc-btn" disabled={!p || mirror || (p && p.options.length < 2)} onClick={() => up((c) => nextProposal(c))}>↻ ΑΛΛΗ</button>
          </div>
        </div>
      </div>

      <div className="dc-grid">
        <div className="dc-panel">
          <div className="dc-panel__h">🎥 ΠΟΛΥΚΑΜΕΡΑ</div>
          <div className="dc-camtools">
            <span className={`dc-tag ${camera?.live ? 'g' : ''}`}>{camera?.live ? `PROGRAM · ${camera.label || ''}` : 'ΚΑΜΙΑ ΚΑΜΕΡΑ ΣΤΗΝ TV'}</span>
            <span className="flex gap-1">
              <button type="button" className={`dc-btn dc-btn--s${!camera?.fade ? ' is-on' : ''}`} disabled={mirror || !camera?.live} onClick={() => updateState?.({ camera: { ...camera, fade: false } })}>CUT</button>
              <button type="button" className={`dc-btn dc-btn--s${camera?.fade ? ' is-on' : ''}`} disabled={mirror || !camera?.live} onClick={() => updateState?.({ camera: { ...camera, fade: true } })}>FADE</button>
              <button type="button" className={`dc-btn dc-btn--s${camera?.auto ? ' is-on' : ''}`} disabled={mirror || !camera?.live} onClick={auto}>AUTO</button>
            </span>
          </div>
          <div className="dc-cams">
            {cams.map((c, i) => <CamTile key={c?.camId || `e${i}`} sessionCode={sessionCode} cam={c} n={i + 1} program={!!c && camera?.live && camera.camId === c.camId} onCut={cut} disabled={mirror} />)}
          </div>
          <div className="dc-camrow">
            {cams.map((c, i) => <button key={i} type="button" className={`dc-btn dc-btn--s${c && camera?.camId === c.camId ? ' is-on' : ''}`} disabled={mirror || !c} onClick={() => c && cut(c)}>CAM {i + 1}</button>)}
          </div>
        </div>

        <div className="dc-panel">
          <div className="dc-panel__h">👚 WARDROBE &amp; RESTRAINT TRACKER</div>
          <div className="dc-players">
            {players.map((pl, i) => {
              const st = E.statsOf(cg, pl.id);
              const flags = techFlags(st);
              return (
                <div key={pl.id} className="dc-pl" style={{ '--bar': BAR[i % BAR.length] }}>
                  <div className="dc-pl__top" role="button" tabIndex={0} onClick={() => !mirror && setOpen(open === pl.id ? '' : pl.id)}>
                    <span className="dc-pl__av">{(pl.photoUrl || selfieById(pl.id)) ? <img src={pl.photoUrl || selfieById(pl.id)} alt="" /> : String(pl.name || '?')[0]}</span>
                    <b>ΠΑΙΚΤΡΙΑ {i + 1} · {nameOf(pl.id).toLocaleUpperCase('el')} {open === pl.id ? '▴' : '▾'}</b>
                    <span className="dc-tag">{E.isJailed(cg, pl.id) ? '⛓️ ΦΥΛΑΚΗ' : 'ΣΤΟ ΠΑΙΧΝΙΔΙ'}</span>
                  </div>
                  <div className="dc-chips">
                    {flags.filter((f) => f !== 'Wanted').map((f) => <span key={f} className={`dc-tag ${CHIP[f] || 'y'}`}>{CHIP_EL[f] || f}</span>)}
                    {st.state?.flipflops === 'on' && <span className="dc-tag y">ΣΑΓΙΟΝΑΡΕΣ</span>}
                    {st.state?.flipflops === 'tied' && <span className="dc-tag y">ΣΑΓΙΟΝΑΡΕΣ ΔΕΜΕΝΕΣ</span>}
                    <span className="dc-tag g">ΛΕΙΑ: {st.loot}</span>
                    <span className="dc-tag g">TOKEN: {st.tokens}</span>
                    {st.wanted > 0 && <span className="dc-tag r">WANTED +{st.wanted}</span>}
                    {(() => { const sc = scanOf(cg, pl.id); const it = sc && scanById(sc.pick); return it ? <span className="dc-tag g">👣 ΦΟΡΑΕΙ: {it.name.toLocaleUpperCase('el')}</span> : null; })()}
                    {(() => { const sc = scanOf(cg, pl.id); return sc && !sc.claimed && !mirror ? <button type="button" className="dc-tag y" onClick={() => up((c) => scanClaim(c, pl.id, players, scanCfg))}>✅ ΗΡΘΕ ΜΕ ΑΥΤΑ · ΔΩΡΟ</button> : null; })()}
                    {(cg.scanBox || []).includes(pl.id) && cg.status === 'active' && !mirror && <button type="button" className="dc-tag y" onClick={() => up((c) => scanOpenBox(c, pl.id, players))}>📦 ΚΟΥΤΙ ΔΩΡΟ</button>}
                  </div>
                  {open === pl.id && (
                    <div className="sc-quick">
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
                    </div>
                  )}
                  <button type="button" className="dc-btn dc-btn--stop" disabled={mirror} onClick={() => releaseOne(pl)}>[ 🔓 ΛΥΣΙΜΟ / ΣΤΟΠ ]</button>
                </div>
              );
            })}
          </div>
          <button type="button" className="sc-stop" disabled={mirror} onClick={releaseAll}><span>[🔓 ΛΥΣΙΜΟ ΟΛΩΝ / ΣΤΟΠ]</span></button>
        </div>
      </div>

      <nav className="dc-bar">
        {NAV.map(([id, icon, label]) => <button key={id} type="button" onClick={() => onNav?.(id)}><span aria-hidden="true">{icon}</span> {label}</button>)}
        <span className="dc-bar__sp" />
        <button type="button" disabled={mirror || !onMute} onClick={() => onMute?.()}>{muted ? '🔊 ΗΧΟΣ ΠΑΝΤΟΥ' : '🔇 MUTE ALL'}</button>
        <button type="button" disabled={mirror || !(cg.scans || []).length} onClick={() => up((c) => scanReveal(c))}>👣 STYLE REVEAL</button>
        <button type="button" disabled={mirror || !updateState} onClick={say}>🎙️ ΠΕΣ ΣΤΗΝ TV</button>
        <button type="button" className={`dc-bar__stop${stopped ? ' is-stop' : ''}`} disabled={mirror} onClick={() => toggleStop?.()}>{stopped ? '▶ ΣΥΝΕΧΕΙΑ' : '🛑 ΣΤΟΠ'}</button>
        <button type="button" disabled={mirror || !plan} onClick={() => plan && runPlan?.(plan)}>⏭ ΕΠΟΜΕΝΟ</button>
      </nav>
    </section>
  );
}
