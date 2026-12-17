import React, { useEffect, useState } from 'react';
import { screenSnapshot } from '@/lib/displayLayout';
import { QRCodeSVG } from 'qrcode.react';
import { SCREENS, ZOOMS, ROTATES, MARGINS, TEST_SECS, settingsFor, loadScreenSettings, subscribeScreenSettings, saveScreenSettings, loadPresence, testActive } from '@/lib/screens';

// 32.9.0 · Release 3.0 RC · Admin → 🖥️ Οθόνες: οι έξτρα οθόνες του παιχνιδιού σε ένα σημείο.
// Σύνδεσμοι + QR · ρυθμίσεις ανά οθόνη (ζουμ, περιστροφή, περιθώριο, πλήρης οθόνη, δείκτης) · δοκιμαστική εικόνα · ποιες είναι συνδεδεμένες.
const ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';
const ago = (ms) => (ms < 20000 ? 'τώρα' : `πριν ${Math.round(ms / 1000)}″`);
const pill = 'rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white';
const sel = 'rounded-xl border border-white/10 bg-[color:var(--pg-1c1820,#1c1820)] px-2 py-1.5 text-sm text-white';
const MAC_TIPS = [
  'MacBook ως TV (HDMI): σύνδεσε το καλώδιο → Ρυθμίσεις συστήματος → Οθόνες → η TV «Επέκταση» (όχι κατοπτρισμός). Άνοιξε το /tv στο Chrome/Safari, σύρε το παράθυρο στην TV και πάτα πλήρη οθόνη (Ctrl+Cmd+F).',
  'MacBook ως Control Panel ή αντί για Tablet: άνοιξε το /control ή το / στην οθόνη του MacBook. Το ζουμ εδώ ρυθμίζει μόνο αυτή την οθόνη.',
  'Για να μη σβήνει: Ρυθμίσεις συστήματος → Οθόνη κλειδώματος → «Ποτέ» όσο είναι στην πρίζα.',
];

export default function AdminScreens({ sessionCode = '' }) {
  const [rec, setRec] = useState(null);
  const [all, setAll] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState('');
  const [presence, setPresence] = useState({ now: Date.now(), screens: [] });
  const [presErr, setPresErr] = useState('');
  const [presenceLoaded, setPresenceLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    loadScreenSettings().then((r) => { if (!alive) return; setRec(r); setAll(r?.value || {}); }).catch((e) => setMsg(e.message || 'Δεν φορτώθηκαν οι ρυθμίσεις.'));
    const off = subscribeScreenSettings((v) => alive && setAll(v || {}));
    return () => { alive = false; off?.(); };
  }, []);
  useEffect(() => {
    let alive = true;
    const load = () => loadPresence().then((d) => { if (alive) { setPresence(d || { now: Date.now(), screens: [] }); setPresErr(''); setPresenceLoaded(true); } }).catch((e) => alive && setPresErr(e.message || 'Δεν φορτώθηκε η κατάσταση.'));
    load();
    const t = setInterval(load, 5000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const save = async (next, note = 'Αποθηκεύτηκε ✓ — ισχύει αμέσως στις ανοιχτές οθόνες.') => {
    setBusy(true); setMsg('');
    try { await saveScreenSettings(next); setAll(next); if (!rec) setRec({}); setMsg(note); }
    catch (e) { setMsg(e.message || 'Η αποθήκευση απέτυχε.'); }
    finally { setBusy(false); }
  };
  const setOne = (id, patch) => save({ ...all, [id]: { ...settingsFor(all, id), ...patch } });
  const reset = (id) => { const next = { ...all }; delete next[id]; save(next, 'Επαναφορά ✓'); };
  const test = (screen) => save({ ...all, test: { screen, at: Date.now(), until: Date.now() + TEST_SECS * 1000 } }, `🧪 Δοκιμαστική εικόνα για ${TEST_SECS}″ ✓`);
  const stopTest = () => { const next = { ...all }; delete next.test; save(next, 'Η δοκιμαστική εικόνα σταμάτησε.'); };
  const url = (path) => `${ORIGIN}${path}${sessionCode ? `?code=${encodeURIComponent(sessionCode)}` : ''}`;
  const freshScreens = screenSnapshot(presence.screens, presence.now);
  const live = (id) => freshScreens.filter((x) => x.screen === id);
  const activeCount = SCREENS.filter((sc) => live(sc.id).length > 0).length;
  const unknown = !presenceLoaded || !!presErr;

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-white">
      <section className="rounded-3xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_30%,transparent)] bg-[color:var(--pg-17140c,#17140C)] p-5">
        <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[color:var(--pg-e8c26b,#E8C26B)]">🖥️ Εξωτερικές οθόνες</div>
        <p className="mt-2 text-sm text-white/70">Όλες οι έξτρα οθόνες του παιχνιδιού: σύνδεσμος & QR, ρυθμίσεις για κάθε μία, δοκιμαστική εικόνα και ποιες είναι ανοιχτές τώρα.{sessionCode ? <> Κωδικός βραδιάς: <b className="font-mono text-[color:var(--pg-e8c26b,#E8C26B)]">{sessionCode}</b>.</> : ' Δεν υπάρχει ενεργή βραδιά: οι σύνδεσμοι ανοίγουν την τρέχουσα όταν ξεκινήσει.'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={pill} disabled={busy} onClick={() => test('all')}>🧪 Δοκιμαστική εικόνα σε ΟΛΕΣ ({TEST_SECS}″)</button>
          {all.test && <button type="button" className={pill} disabled={busy} onClick={stopTest}>■ Σταμάτημα δοκιμής</button>}
          {msg && <span className="self-center text-xs text-white/75" role="status">{msg}</span>}
        </div>
      </section>

      <section className="v8-display-summary" aria-label="Κατάσταση οθονών">
        <div><small>ΤΥΠΟΙ ΟΘΟΝΩΝ ONLINE</small><strong>{unknown ? '—' : `${activeCount}/${SCREENS.length}`}</strong></div>
        <div><small>ΣΥΣΚΕΥΕΣ</small><strong>{unknown ? '—' : freshScreens.length}</strong></div>
        <div><small>ΤΕΛΕΥΤΑΙΟΣ ΕΛΕΓΧΟΣ</small><strong>{unknown ? '—' : new Date(presence.now).toLocaleTimeString('el-GR')}</strong></div>
        {unknown && <p role="status">{presErr ? 'Η κατάσταση δεν είναι διαθέσιμη. Επόμενος έλεγχος αυτόματα.' : 'Αναμονή δεδομένων…'}</p>}
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        {SCREENS.map((sc) => {
          const s = settingsFor(all, sc.id);
          const on = live(sc.id);
          const link = url(sc.path);
          const testLink = `${ORIGIN}/screen-test?screen=${sc.id}`;
          return (
            <section key={sc.id} className="space-y-3 rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4 ring-1 ring-white/10">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[17px] font-semibold">{sc.icon} {sc.label}</h3>
                  <p className="text-xs text-white/55">{sc.desc}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${!unknown && on.length ? 'bg-[#5FC9A0]/20 text-[#A8E6CF]' : 'bg-white/10 text-white/50'}`}>{unknown ? '— Άγνωστη' : on.length ? `● ${on.length} ανοιχτή${on.length > 1 ? 'ς' : ''}` : '○ Χωρίς σήμα'}</span>
              </div>
              {!unknown && on.length > 0 && (
                <ul className="space-y-1 text-xs text-white/70">
                  {on.map((d) => <li key={d.device}>• {d.kind || 'Συσκευή'} · {d.w}×{d.h}{d.dpr && d.dpr !== 1 ? ` @${d.dpr}x` : ''}{d.full ? ' · πλήρης οθόνη' : ''} · {ago(presence.now - d.seenAt)}</li>)}
                </ul>
              )}
              <div className="truncate font-mono text-[12px] text-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_90%,transparent)]">{link}</div>
              <div className="flex flex-wrap gap-1.5">
                <a className={pill} href={link} target="_blank" rel="noreferrer">Άνοιγμα ↗</a>
                <button type="button" className={pill} onClick={async () => { try { if (!navigator.clipboard) throw new Error('clipboard'); await navigator.clipboard.writeText(link); setMsg('Αντιγράφηκε ✓'); } catch { window.prompt('Αντίγραψε:', link); } }}>Αντιγραφή</button>
                <button type="button" className={pill} aria-expanded={qr === sc.id} onClick={() => setQr(qr === sc.id ? '' : sc.id)}>QR</button>
                <button type="button" className={pill} disabled={busy} onClick={() => test(sc.id)}>🧪 Δοκιμαστική εικόνα</button>
                <a className={pill} href={testLink} target="_blank" rel="noreferrer">🧪 Σελίδα δοκιμής ↗</a>
              </div>
              {qr === sc.id && <div className="inline-block rounded-2xl bg-white p-3"><QRCodeSVG value={link} size={168} level="M" /></div>}
              {testActive(all, sc.id) && <div className="text-xs text-[color:var(--pg-f3d49b,#F3D49B)]">🧪 Η δοκιμαστική εικόνα φαίνεται τώρα σε αυτή την οθόνη.</div>}
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                <label className="space-y-1"><span className="block text-xs text-white/60">Ζουμ</span>
                  <select className={sel} value={s.zoom} disabled={busy} onChange={(e) => setOne(sc.id, { zoom: Number(e.target.value) })}>{ZOOMS.map((z) => <option key={z} value={z}>{z}%</option>)}</select></label>
                <label className="space-y-1"><span className="block text-xs text-white/60">Περιστροφή</span>
                  <select className={sel} value={s.rotate} disabled={busy} onChange={(e) => setOne(sc.id, { rotate: Number(e.target.value) })}>{ROTATES.map((r) => <option key={r} value={r}>{r === 0 ? 'Καμία' : `${r}°`}</option>)}</select></label>
                <label className="space-y-1"><span className="block text-xs text-white/60">Περιθώριο (αν κόβει η TV)</span>
                  <select className={sel} value={s.margin} disabled={busy} onChange={(e) => setOne(sc.id, { margin: Number(e.target.value) })}>{MARGINS.map((m) => <option key={m} value={m}>{m === 0 ? 'Κανένα' : `${m}%`}</option>)}</select></label>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={s.tapFull} disabled={busy} onChange={(e) => setOne(sc.id, { tapFull: e.target.checked })} /> Πλήρης οθόνη με το πρώτο άγγιγμα</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={s.hideCursor} disabled={busy} onChange={(e) => setOne(sc.id, { hideCursor: e.target.checked })} /> Κρυφός δείκτης ποντικιού</label>
                {all[sc.id] && <button type="button" className="text-xs text-white/60 underline" disabled={busy} onClick={() => reset(sc.id)}>Επαναφορά</button>}
              </div>
            </section>
          );
        })}
      </div>

      <section className="space-y-2 rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4 ring-1 ring-white/10">
        <h3 className="text-[17px] font-semibold">💻 MacBook</h3>
        <ul className="space-y-1.5 text-sm text-white/70">{MAC_TIPS.map((t) => <li key={t}>• {t}</li>)}</ul>
        {presErr && <p className="text-xs text-[#FF8A9C]">{presErr}</p>}
        <p className="text-xs text-white/45">Η κατάσταση ανανεώνεται κάθε 5″. Μια οθόνη φαίνεται «ανοιχτή» όταν έστειλε σήμα το τελευταίο λεπτό.</p>
      </section>
    </div>
  );
}
