import ShowAdvice from '@/components/modes/ShowAdvice';
import { sessionNow } from '@/lib/sessionClock';
import React, { useEffect, useState } from 'react';
import { request } from '@/api/apiClient';
import { useGameSession } from '@/hooks/useGameSession';
import { consentOf } from '@/lib/consent';
import ScaledFrame from '@/components/shared/ScaledFrame';
import LiveConsole from '@/components/admin2/LiveConsole';

// 10.0.0 · 🎛️ Control Room: μία σελίδα για όλη τη βραδιά.
//  · πάνω η κονσόλα παραγωγής (παίκτριες, βαθμολογία, TV1, κάμερες, τρέχουσα/επόμενη σκηνή, ΣΤΟΠ, ήχοι)
//  · Κεντρική ΠΑΥΣΗ / ΣΥΝΕΧΕΙΑ, TV 2 & TV 3, φώτα, 🤖 Αυτόματος σκηνοθέτης, ⭐ στιγμές, έλεγχος συνδέσεων & σφάλματα
const ONLINE_MS = 45_000;
const AUTO_ROWS = [
  ['entry', '✨ Είσοδος παίκτριας', 'Όνομα & φωτογραφία στην TV, χειροκρότημα, χρυσό φως (με το check-in ή το κουμπί «✨»)'],
  ['act', '🎬 Αλλαγή πράξης', 'Ανακοίνωση ηπείρου στην TV, τύμπανα, φώτα της ηπείρου και 10″ αντίστροφη μέτρηση'],
  ['rules', '📜 Κάρτες κανόνων', '3 κάρτες «πώς παίζεται» στην TV, την πρώτη φορά που ξεκινά κάθε παιχνίδι (Θάρρος ή Αλήθεια, Μπιρ πονγκ, Μάντεψε, Deal or No Deal, Κορίτσια)'],
  ['draw', '🎲 Κλήρωση / Τροχός / Ζάρι', 'Φώτα κλήρωσης (το animation, ο ήχος και η μέτρηση παίζουν πάντα)'],
  ['trial', '🎯 Δοκιμασία / Κάρτα', 'Φώτα δοκιμασίας (οδηγίες στην TV και επιλογές στο κινητό παίζουν πάντα)'],
  ['win', '🏆 Νίκη', 'Κομφετί, ήχος «Πάρτι», χρυσό φως · η βαθμολογία ενημερώνεται πάντα'],
  ['finale', '👑 Φινάλε', 'Χρυσά φώτα στη στέψη (κατάταξη, στέψη και ανασκόπηση παίζουν πάντα)'],
];
const LIGHTS = [['gold', '💡 Χρυσή'], ['red', '🔥 Κόκκινη'], ['neon', '🌙 Νέον'], ['normal', '☀️ Κανονικό'], ['off', '⛔ Blackout']];
const rehearsalCode = () => { try { const r = JSON.parse(localStorage.getItem('dot_rehearsal_run') || 'null'); return r?.code && !r.archived ? String(r.code) : ''; } catch { return ''; } };
const camOK = (mg, ...pids) => pids.filter(Boolean).every((pid) => !consentOf(mg, pid).optOuts.includes('camera'));

export default function ControlRoom({ activeSession }) {
  // 10.0.1 · χωρίς αληθινή βραδιά: η πρόβα που τρέχει (Admin → Απόψε → Πρόβα)
  const [rcode, setRcode] = useState(() => rehearsalCode());
  useEffect(() => { const t = setInterval(() => setRcode(rehearsalCode()), 3000); return () => clearInterval(t); }, []);
  const code = activeSession?.sessionCode || rcode || '';
  const isRehearsal = !activeSession?.sessionCode && !!rcode;
  const { session, state, joinByCode, updateState } = useGameSession({ autoLoad: false });
  const [presence, setPresence] = useState({});
  const [tv, setTv] = useState(null);
  const [lights, setLights] = useState(null);
  const [health, setHealth] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [simple,setSimple]=useState(false);
  const [news, setNews] = useState(''); // 11.0.0 · 📰
  const [tablet, setTablet] = useState(null); // 11.2.0 · είναι ανοιχτό το Tablet (η «μηχανή» της βραδιάς);
  const [, tick] = useState(0);

  useEffect(() => { if (code) joinByCode(code); }, [code, joinByCode]);
  useEffect(() => {
    if (!code) return undefined;
    let alive = true;
    const load = () => {
      request('GET', `/api/entities/player-presence/${encodeURIComponent(code)}`)
        .then((d) => { if (alive) setPresence(Object.fromEntries((d.players || []).map((p) => [p.playerId, Number(p.lastSeenAt)]))); }).catch(() => {});
      request('GET', `/api/entities/tv-presence/${encodeURIComponent(code)}`).then((d) => { if (alive) setTv(!!d?.online); }).catch(() => alive && setTv(null));
      request('GET', `/api/entities/tablet-beat/${encodeURIComponent(code)}`).then((d) => { if (alive) setTablet(!!d?.on); }).catch(() => alive && setTablet(null));
      request('GET', '/api/lights/status').then((d) => { if (alive) setLights(d); }).catch(() => alive && setLights(null));
      request('GET', '/api/admin/health').then((d) => { if (alive) setHealth(d); }).catch(() => alive && setHealth({ down: true }));
      tick((x) => x + 1);
    };
    load();
    const i = setInterval(load, 10_000);
    return () => { alive = false; clearInterval(i); };
  }, [code]);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(''), 2500); return () => clearTimeout(t); }, [note]);

  if (!code) return <div className="a2-card"><p className="a2-muted">Δεν παίζει βραδιά ούτε πρόβα. Ξεκίνα από το Tablet (ή Απόψε → Πρόβα) και η Control Room ανοίγει εδώ.</p></div>;
  const online = (id) => presence[id] && Date.now() - presence[id] <= ONLINE_MS;
  const players = (state?.players || []).filter(Boolean);
  const mg = state?.mg || {};
  const auto = state?.autoDir || {};
  const paused = state?.suiteStop;
  const run = async (fn, ok) => { if (busy) return; setBusy(true); try { await fn(); if (ok) setNote(ok); } catch (e) { setNote(e?.message || 'Δεν έγινε.'); } finally { setBusy(false); } };
  const snaps = (state?.snaps || []).slice(-12).reverse();
  const kept = state?.keptMoments || [];
  const isKept = (url) => kept.some((m) => m.url === url);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  const lightsOn = !!lights && lights.auth?.type !== 'none' && !lights.auth?.expired;
  const errs = (health?.errors || []).filter((e) => Date.now() - (e.at || 0) < 3600_000);
  const onCount = players.filter((p) => online(p.id)).length;
  const checks = [
    ['Server & βάση', health?.down ? 'bad' : health?.db?.ok === false ? 'bad' : health ? 'ok' : 'wait', health?.down ? 'δεν απαντά' : health?.db?.ok === false ? 'η βάση δεν απαντά' : health ? `${health.db?.latencyMs ?? '—'} ms` : '…'],
    ['Tablet (τρέχει το παιχνίδι)', tablet ? 'ok' : tablet === false ? 'bad' : 'wait', tablet ? 'ανοιχτό' : tablet === false ? 'κλειστό — άνοιξε το Tablet' : '…'],
    ['TV', tv ? 'ok' : tv === false ? 'bad' : 'wait', tv ? 'ανοιχτή' : tv === false ? 'κλειστή — άνοιξε /tv' : '…'],
    ['Κινητά παικτριών', !players.length ? 'wait' : onCount === players.length ? 'ok' : onCount ? 'warn' : 'bad', `${onCount}/${players.length} συνδεδεμένα`],
    ['Φώτα', lightsOn ? (lights.enabled ? 'ok' : 'warn') : 'warn', lightsOn ? (lights.enabled ? 'συνδεδεμένα · αυτόματα ON' : 'συνδεδεμένα · αυτόματα OFF') : 'δεν έχουν συνδεθεί'],
    ['Κάμερες', (state?.cameras || []).length ? 'ok' : 'warn', `${(state?.cameras || []).length} συνδεδεμένες`],
    ['Σφάλματα (1 ώρα)', errs.length ? 'warn' : 'ok', errs.length ? `${errs.length}` : 'κανένα'],
  ];

  return (
    <div className="cr">
      <LiveConsole code={code} online={online} />
      {note && <div className="cr__note" role="status">{note}</div>}
      <div className="cr__bar">
        {isRehearsal && <span className="cr__reh">🧪 ΠΡΟΒΑ · {code}<small>Φαίνεται στην τηλεόραση όσο δεν παίζει αληθινή βραδιά</small></span>}
        <button type="button" className={`cr__pause${paused ? ' is-on' : ''}`} disabled={busy || isRehearsal} title={isRehearsal ? 'Στην πρόβα: ΣΤΟΠ από την κονσόλα' : ''} onClick={() => {
          if (paused && !window.confirm(`Επιβεβαιώνεις ότι είναι ασφαλές να συνεχιστεί η παρτίδα ${code};`)) return;
          run(() => request('POST', '/api/entities/suite/stop', { code, resume: !!paused, at: paused?.at }), paused ? '▶ Συνέχεια' : '⏸ Κεντρική παύση');
        }}>{paused ? '▶ RESUME · ΣΥΝΕΧΕΙΑ' : '⏸ PAUSE · ΚΕΝΤΡΙΚΗ ΠΑΥΣΗ'}<small>{paused ? 'παγωμένο ρολόι & σίγαση' : 'παγώνει το ρολόι, σίγαση σε όλες τις οθόνες'}</small></button>
        <div className="cr__links">{[['/tv', 'TV 1'], ['/tv2', 'TV 2'], ['/tv3', 'TV 3'], ['/', 'Tablet'], ['/host', 'Host'], ['/control', 'Control'], [`/play`, 'Κινητά']].map(([p, l]) => <a key={p} href={`${p}?code=${encodeURIComponent(code)}`} target="_blank" rel="noreferrer">{l}</a>)}</div>
      </div>

      <section className="cr__card">
        <div className="cr__btns">
          <button type="button" aria-pressed={simple} onClick={()=>setSimple(!simple)}>{simple?'Όλα τα εργαλεία':'Απλή προβολή'}</button>
          <button type="button" disabled={!session||busy} onClick={()=>run(()=>updateState({autoNewsOff:!state.autoNewsOff}))}>Αυτόματα δελτία · {state?.autoNewsOff?'Κλειστά':'Ανοιχτά'}</button>
          <button type="button" disabled={!session||busy} onClick={()=>run(()=>updateState({newsMuted:!state.newsMuted}))}>Ήχος δελτίων · {state?.newsMuted?'Κλειστός':'Ανοιχτός'}</button>
        </div>
        {!mg.directorOff && !paused && <ShowAdvice cg={mg.cg} players={players} timer={mg.timer}/>}
        {simple && <div>Tablet {tablet?.on?'✓':'—'} · TV {tv?'✓':'—'} · Κινητά {onCount}/{players.length}</div>}
      </section>
      <div className="cr__grid" style={simple?{display:'none'}:undefined}>
        <section className="cr__card"><h3>📺 TV 2 · ΒΑΘΜΟΛΟΓΙΑ, ΧΑΡΤΗΣ, ΧΡΟΝΟΜΕΤΡΑ</h3><ScaledFrame title="TV 2" src={`/tv2?code=${encodeURIComponent(code)}`} w={1920} h={1080} /></section>
        <section className="cr__card"><h3>🎥 TV 3 · ΚΑΜΕΡΕΣ & ΣΤΙΓΜΕΣ</h3><ScaledFrame title="TV 3" src={`/tv3?code=${encodeURIComponent(code)}`} w={1920} h={1080} /></section>

        <section className="cr__card">
          <h3>📱 ΚΙΝΗΤΑ & ✨ ΕΙΣΟΔΟΣ</h3>
          {players.map((p) => (
            <div key={p.id} className="cr__row">
              <span className={`cr__dot${online(p.id) ? ' is-on' : ''}`} /><b>{p.name}</b>
              <small>{online(p.id) ? 'στο κινητό' : presence[p.id] ? `εκτός · ${Math.round((Date.now() - presence[p.id]) / 60000)}′` : 'δεν μπήκε'}</small>
              <button type="button" disabled={auto.entry === false || !session} title="ΚΑΛΩΣ ΗΡΘΕΣ στην TV" onClick={() => run(() => updateState({ entry: { pid: p.id, at: Date.now() } }), `✨ ${p.name} στην TV`)}>✨</button>
            </div>
          ))}
          {!players.length && <p className="a2-muted">Δεν υπάρχουν παίκτριες ακόμα.</p>}
        </section>

        <section className="cr__card">
          <h3>💡 ΦΩΤΙΣΜΟΣ</h3>
          {lightsOn ? (
            <>
              <div className="cr__btns">{LIGHTS.map(([k, l]) => <button key={k} type="button" disabled={busy} onClick={() => run(() => request('POST', '/api/lights/test', { scene: k }), l)}>{l}</button>)}</div>
              <label className="cr__sw"><span>Αυτόματα φώτα με το παιχνίδι</span><input type="checkbox" role="switch" checked={!!lights.enabled} disabled={busy} onChange={(e) => run(async () => { await request('POST', '/api/lights/settings', { enabled: e.target.checked }); setLights((x) => ({ ...x, enabled: e.target.checked })); })} /></label>
              <p className="a2-muted">Σκηνές ανά δωμάτιο και ένταση: Οθόνες & Φώτα → Φώτα.</p>
            </>
          ) : <p className="a2-muted">Τα φώτα δεν έχουν συνδεθεί (Οθόνες & Φώτα → Φώτα).</p>}
        </section>

        {/* 11.2.0 · ⏱ ώρα έναρξης: η αντίστροφη μέτρηση του trailer στην TV (και χωρίς διοργάνωση με ημερομηνία) */}
        <section className="cr__card">
          <h3>⏱ ΩΡΑ ΕΝΑΡΞΗΣ · TRAILER TV</h3>
          <p className="a2-muted">{state?.startAt ? `Η TV μετρά αντίστροφα ως ${new Date(state.startAt).toLocaleString('el-GR', { dateStyle: 'medium', timeStyle: 'short' })}.` : 'Δεν έχει οριστεί ώρα: το trailer παίζει χωρίς αντίστροφη μέτρηση.'}</p>
          <div className="cr__btns">
            <input type="datetime-local" aria-label="Ώρα έναρξης" defaultValue={state?.startAt ? new Date(Date.parse(state.startAt) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} key={state?.startAt || 'none'} onChange={(e) => { const t = Date.parse(e.target.value); if (t) run(() => updateState({ startAt: new Date(t).toISOString() }), '⏱ Ορίστηκε η ώρα έναρξης'); }} />
            {state?.startAt && <button type="button" disabled={busy} onClick={() => run(() => updateState({ startAt: null }), 'Χωρίς αντίστροφη μέτρηση')}>✕ Χωρίς ώρα</button>}
          </div>
        </section>

        <section className="cr__card">
          <h3>⭐ ΧΡΥΣΗ ΕΡΩΤΗΣΗ · 🎲 ΓΕΓΟΝΟΣ ΗΠΕΙΡΟΥ</h3>
          <p className="a2-muted">Μία φορά σε κάθε πράξη. Η Χρυσή ερώτηση πάει σε TV & κινητά (20″) — η πρώτη σωστή κερδίζει διπλούς πόντους. Το γεγονός διαλέγεται τυχαία από τα γεγονότα της ηπείρου.</p>
          <div className="cr__btns">
            <button type="button" disabled={busy || !session || tablet === false} onClick={() => run(() => request('POST', '/api/entities/host-cmd', { sessionCode: code, action: 'golden' }), '⭐ Στάλθηκε στο Tablet')}>⭐ Χρυσή ερώτηση</button>
            {mg.cg?.golden && !mg.cg.golden.done && Date.now() <= mg.cg.golden.until && <button type="button" disabled={busy} onClick={() => run(() => request('POST', '/api/entities/host-cmd', { sessionCode: code, action: 'goldenEnd' }), 'Έκλεισε')}>■ Κλείσε την</button>}
            <button type="button" disabled={busy || !session || tablet === false} onClick={() => run(() => request('POST', '/api/entities/host-cmd', { sessionCode: code, action: 'twist' }), '🎲 Στάλθηκε στο Tablet')}>🎲 Γεγονός ηπείρου</button>
          </div>
          {tablet === false && <p className="cr__warn">📟 Το Tablet της βραδιάς δεν είναι ανοιχτό. Άνοιξέ το: εκεί τρέχει το παιχνίδι και εκεί γίνονται αυτές οι εντολές.</p>}
          <small className="a2-muted">{mg.cg?.golden?.act === (mg.cg?.act || 0) ? '✓ Η Χρυσή ερώτηση έγινε σε αυτή την πράξη · ' : ''}{mg.cg?.twist?.act === (mg.cg?.act || 0) ? '✓ Το γεγονός έγινε σε αυτή την πράξη' : ''}</small>
        </section>

        <section className="cr__card">
          <h3>📰 BREAKING NEWS</h3>
          <p className="a2-muted">Το κείμενό σου στην κάτω μπάρα της TV για 20″, με ήχο.</p>
          <form className="cr__news" onSubmit={(e) => { e.preventDefault(); const t = news.trim().slice(0, 140); if (!t || !session) return; run(() => updateState({ breaking: { text: t, at: sessionNow() }, ...(!state.newsMuted ? {dj: { id: 'airhorn', at: Date.now() }} : {}) }), '📰 Στην TV'); setNews(''); }}>
            <input value={news} onChange={(e) => setNews(e.target.value)} maxLength={140} placeholder="π.χ. Η Μαρία μόλις έχασε το παπούτσι της!" aria-label="Κείμενο Breaking news" />
            <button type="submit" disabled={busy || !news.trim() || !session}>📰 Στείλε</button>
          </form>
        </section>

        <section className="cr__card cr__wide">
          <h3>🤖 ΑΥΤΟΜΑΤΟΣ ΣΚΗΝΟΘΕΤΗΣ</h3>
          <div className="cr__auto">
            {AUTO_ROWS.map(([id, l, d]) => (
              <label key={id} className="cr__sw is-row"><span><b>{l}</b><small>{d}</small></span>
                <input type="checkbox" role="switch" checked={auto[id] !== false} disabled={!session} onChange={(e) => updateState({ autoDir: { ...auto, [id]: e.target.checked } })} /></label>
            ))}
            <div className="cr__sw is-row is-fixed"><span><b>⛔ STOP</b><small>Παύση παιχνιδιού, σίγαση και ασφαλές λευκό φως — πάντα ενεργό, δεν κλείνει</small></span><em>ΠΑΝΤΑ</em></div>
          </div>
        </section>

        <section className="cr__card cr__wide">
          <h3>⭐ ΣΤΙΓΜΕΣ · {kept.length}/30 ΣΤΟ ΑΛΜΠΟΥΜ</h3>
          <p className="a2-muted">Οι φωτογραφίες Paparazzi της βραδιάς. «⭐ Κράτα» = μπαίνει στο ιδιωτικό άλμπουμ της βραδιάς (Αρχείο → Αναμνήσεις) και στην TV 3. Δεν κρατιέται αν η παίκτρια έχει δηλώσει «Χωρίς φωτογραφίες».</p>
          <div className="cr__moms">
            {snaps.map((m) => {
              const ok = camOK(mg, m.by, m.trial?.pid);
              const on = isKept(m.url);
              return (
                <div key={m.url} className={`cr__mom${on ? ' is-on' : ''}`}>
                  <img src={m.url} alt="" />
                  <small>{nameOf(m.trial?.pid) || '—'} · από {nameOf(m.by) || '—'}</small>
                  <button type="button" disabled={!session || (!on && (!ok || kept.length >= 30))} onClick={() => updateState({ keptMoments: on ? kept.filter((k) => k.url !== m.url) : [...kept, { url: m.url, pid: m.trial?.pid || null, by: m.by || null, at: Date.now() }] })}>
                    {on ? '✓ Στο άλμπουμ' : ok ? '⭐ Κράτα' : '🚫 Χωρίς συναίνεση'}
                  </button>
                </div>
              );
            })}
            {!snaps.length && <p className="a2-muted">Δεν υπάρχουν ακόμα φωτογραφίες Paparazzi.</p>}
          </div>
        </section>

        <section className="cr__card cr__wide">
          <h3>🛠️ ΕΛΕΓΧΟΣ ΣΥΝΔΕΣΕΩΝ</h3>
          <div className="cr__checks">{checks.map(([l, lv, t]) => <div key={l} className={`cr__chk is-${lv}`}><b>{l}</b><span>{t}</span></div>)}</div>
          {errs.length > 0 && (
            <details className="cr__errs"><summary>Αναφορά σφαλμάτων ({errs.length})</summary>
              {errs.slice(0, 15).map((e, i) => <div key={`${e.at}-${i}`}><span>{new Date(e.at).toLocaleTimeString('el-GR')}</span><b>{e.source}{e.path ? ` · ${e.path}` : ''}</b>{e.message}</div>)}
            </details>
          )}
        </section>
      </div>
    </div>
  );
}
