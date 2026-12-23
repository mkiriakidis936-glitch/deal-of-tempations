// 20.1.0 · Deal Configurator (Admin → Παιχνίδι → Cinematic → DEAL) + Banker Studio + Επιλογή κάρτας από το κινητό.
import React, { useEffect, useState } from 'react';
import { fetchOverrides, patchOverrides } from '@/lib/media';
import { applyMediaOverrides } from '@/data/brandArt';
import { DOND_BOXES, DOND_OFFERS } from '@/data/modes/movieGames';
import { CASE_KINDS, DEAL_TYPES, DP_DEFAULTS, ROUNDS_FOR, setDealPlus } from '@/lib/dealPlus';
import { setCardPick } from '@/lib/cardPick';
import { DealPlusTV } from '@/components/modes/DealPlusTV';

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const LOOKS = [['gold', 'Χρυσό συμβόλαιο'], ['black', 'Μαύρο'], ['red', 'Κόκκινο']];

export default function DealConfigurator() {
  const [c, setC] = useState(DP_DEFAULTS);
  const [pick, setPick] = useState({ enabled: false, count: 3 });
  const [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    let alive = true;
    fetchOverrides().then((a) => {
      if (!alive) return;
      const v = a?.value || {};
      setC({ ...DP_DEFAULTS, ...(v.dealPlus || {}), banker: { ...DP_DEFAULTS.banker, ...(v.dealPlus?.banker || {}) }, contract: { ...DP_DEFAULTS.contract, ...(v.dealPlus?.contract || {}) } });
      setPick({ enabled: !!v.cardPick?.enabled, count: v.cardPick?.count || 3 });
    }).catch((e) => setNote(e.message));
    return () => { alive = false; };
  }, []);
  const patch = (o) => setC((x) => ({ ...x, ...o }));
  const bank = (o) => setC((x) => ({ ...x, banker: { ...x.banker, ...o } }));
  async function save() {
    setBusy(true); setNote('');
    try {
      const all = await patchOverrides((cur) => ({ ...cur, dealPlus: c, cardPick: pick }));
      applyMediaOverrides(all); setDealPlus(c); setCardPick(pick);
      setNote('Αποθηκεύτηκε · οι οθόνες το παίρνουν στην επόμενη φόρτωση. Ισχύει από το επόμενο DEAL που ξεκινά.');
    } catch (e) { setNote(e.message || 'Δεν αποθηκεύτηκε'); } finally { setBusy(false); }
  }
  const demo = preview && {
    pid: 'p', status: preview === 'pending' ? 'offer' : preview === 'final' ? 'final' : 'offer', offer: c.banker.offers[0] || DOND_OFFERS[0], offer2: c.banker.offers[1] || DOND_OFFERS[1], offerAt: 1, round: 0, myBox: 3, boxes: [],
    dp: { type: c.type, keys: 0, unlocked: [], votes: {}, perks: [], look: c.look, contract: c.contract, finalOptions: c.finalOptions, pending: preview === 'pending' ? { kind: 'unlock', no: 5, q: c.riddles[0]?.q || '23 + 19 = ;' } : null },
  };
  return <div className="ca-pane">
    {note && <p className="ca-note">{note}</p>}
    <h2>💼 DEAL SIGNATURE EDITION</h2>
    <div className="ca-row">
      <label><input type="checkbox" checked={c.enabled} onChange={(e) => patch({ enabled: e.target.checked })} /> Ενεργό (κλειστό = Κλασικό Deal όπως ήταν)</label>
      <label>Βαλίτσες <select value={c.count} onChange={(e) => patch({ count: +e.target.value })}>{Object.keys(ROUNDS_FOR).map((n) => <option key={n} value={n}>{n} · γύροι {ROUNDS_FOR[n].join('-')}</option>)}</select></label>
      <label>Τύπος DEAL <select value={c.type} onChange={(e) => patch({ type: e.target.value })}>{Object.entries(DEAL_TYPES).map(([k, [n, d]]) => <option key={k} value={k}>{n} — {d}</option>)}</select></label>
      <label>Εμφάνιση <select value={c.look} onChange={(e) => patch({ look: e.target.value })}>{LOOKS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
    </div>
    <h3>Ειδικές βαλίτσες (πόσες, 0–3)</h3>
    <div className="ca-row">{Object.entries(CASE_KINDS).map(([k, [i, n, d]]) => <label key={k} title={d}>{i} {n} <input type="number" min={0} max={3} style={{ width: 56 }} value={c.cases?.[k] || 0} onChange={(e) => patch({ cases: { ...c.cases, [k]: Math.max(0, Math.min(3, +e.target.value || 0)) } })} /></label>)}</div>
    <div className="ca-grid">
      <label>Γρίφοι (Locked Case / Escape Deal) · μία γραμμή «ερώτηση = απάντηση»<textarea rows={4} value={(c.riddles || []).map((r) => `${r.q} = ${r.a}`).join('\n')} onChange={(e) => patch({ riddles: lines(e.target.value).map((l) => { const i = l.lastIndexOf('='); return i > 0 ? { q: l.slice(0, i).trim(), a: l.slice(i + 1).trim() } : null; }).filter(Boolean) })} /></label>
      <label>Ρόλοι (Role Case) · ένας ανά γραμμή<textarea rows={4} value={(c.roles || []).join('\n')} onChange={(e) => patch({ roles: lines(e.target.value) })} /></label>
      <label>Περιοχές χάρτη (Travel Case) · μία ανά γραμμή<textarea rows={4} value={(c.travel || []).join('\n')} onChange={(e) => patch({ travel: lines(e.target.value) })} /></label>
      <label>The Final Deal · επιλογές (μία ανά γραμμή)<textarea rows={4} value={(c.finalOptions || []).join('\n')} onChange={(e) => patch({ finalOptions: lines(e.target.value) })} /></label>
    </div>
    <h3>📜 The Contract</h3>
    <div className="ca-row">
      <label>Τίτλος <input value={c.contract.title} onChange={(e) => patch({ contract: { ...c.contract, title: e.target.value } })} /></label>
      <label>Συμφωνία στο Contract Case <input value={c.contract.exchange} onChange={(e) => patch({ contract: { ...c.contract, exchange: e.target.value } })} /></label>
    </div>
    <h3>Περιεχόμενα βαλιτσών (κενό = όπως είναι)</h3>
    <div className="ca-grid">{DOND_BOXES.map((b) => <label key={b.label}>{b.label}<input value={c.labels?.[b.label] || ''} onChange={(e) => patch({ labels: { ...c.labels, [b.label]: e.target.value } })} /></label>)}</div>
    <h2>☎️ BANKER STUDIO</h2>
    <div className="ca-grid">
      <label>Όνομα <input value={c.banker.name} onChange={(e) => bank({ name: e.target.value })} /></label>
      <label>Φωτογραφία (URL αρχείου) <input value={c.banker.photo} onChange={(e) => bank({ photo: e.target.value })} /></label>
      <label>Φωνή (URL ήχου) <input value={c.banker.voice} onChange={(e) => bank({ voice: e.target.value })} /></label>
      <label>Αντίδραση σε ΣΥΜΦΩΝΙΑ <input value={c.banker.reactions.deal} onChange={(e) => bank({ reactions: { ...c.banker.reactions, deal: e.target.value } })} /></label>
      <label>Αντίδραση σε ΟΧΙ ΣΥΜΦΩΝΙΑ <input value={c.banker.reactions.nodeal} onChange={(e) => bank({ reactions: { ...c.banker.reactions, nodeal: e.target.value } })} /></label>
      <label>Μηνύματα κλήσης (ένα ανά γύρο, ανά γραμμή)<textarea rows={4} value={(c.banker.messages || []).join('\n')} onChange={(e) => bank({ messages: lines(e.target.value) })} /></label>
      <label>Λίστα προσφορών στο Tablet (κενό = οι τρέχουσες)<textarea rows={5} value={(c.banker.offers || []).join('\n')} onChange={(e) => bank({ offers: lines(e.target.value).map((x) => x.slice(0, 120)) })} /></label>
    </div>
    {c.banker.photo && <img src={c.banker.photo} alt="" style={{ maxHeight: 120, borderRadius: 12 }} />}
    {c.banker.voice && <audio src={c.banker.voice} controls />}
    <h2>🎴 ΕΠΙΛΟΓΗ ΚΑΡΤΑΣ ΑΠΟ ΤΟ ΚΙΝΗΤΟ</h2>
    <div className="ca-row">
      <label><input type="checkbox" checked={pick.enabled} onChange={(e) => setPick({ ...pick, enabled: e.target.checked })} /> Ενεργό (Tablet: «📱 Να διαλέξει από το κινητό» · πρόβα: στα τετράγωνα κάρτας)</label>
      <label>Κλειστές κάρτες <select value={pick.count} onChange={(e) => setPick({ ...pick, count: +e.target.value })}>{[2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
    </div>
    <h3>Προεπισκόπηση TV</h3>
    <div className="ca-row">{[['offer', 'The Contract'], ['pending', 'Locked Case'], ['final', 'The Final Deal']].map(([k, l]) => <button key={k} aria-pressed={preview === k} onClick={() => setPreview(preview === k ? '' : k)}>{l}</button>)}</div>
    {demo && <div style={{ position: 'relative', width: 960, maxWidth: '100%', height: 540, overflow: 'hidden', borderRadius: 16, background: '#0b0a0e' }}><div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: 'scale(.5)', transformOrigin: '0 0' }}><DealPlusTV d={demo} name="Παίκτρια" now={Date.now()} banker={c.banker} /></div></div>}
    <p className="ca-note">Με ενεργό, η πρόβα και το Simulator Pro παίζουν το DEAL με αυτές τις ρυθμίσεις.</p>
    <div className="ca-row"><button disabled={busy} onClick={save}>💾 Αποθήκευση</button></div>
  </div>;
}
