import React, { useEffect, useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import * as CG from '@/lib/continentGames';
import { kickActive } from '@/lib/kickoff';
import { dgameBlocking } from '@/lib/digitalGames';
import * as V21 from '@/lib/v21Cards';
import { phoneArt } from '@/lib/movieArt';
import { ALL_GAMES, SCENARIOS, DYN_GAMES, contGameOf, gamesForAct, VILLA_ZONES, GAME_GROUPS } from '@/data/modes/continentGames';
import { bankOf } from '@/data/modes/guide23'; // 23.0.0

// 21.0.0 · Tablet: τα 12 παιχνίδια των Ηπείρων 2–5 (αρχή → μέση → τέλος, χρονόμετρο, μετρητές, αποτελέσματα).

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Πρόταση ρόλων (η διοργανώτρια αλλάζει ελεύθερα).
function suggestRoles(def, cg, players) {
  const ids = players.map((p) => p.id);
  const by = (fn) => [...ids].sort((a, b) => fn(b) - fn(a));
  const st = (id) => E.statsOf(cg, id);
  let order = [...ids];
  if (def.id === 'g21') order = by((id) => st(id).loot).reverse(); // στόχος = με τη μεγαλύτερη λεία (μπαίνει 2η)
  if (['g22', 'g4b'].includes(def.id)) order = by((id) => st(id).wanted * 100 + st(id).loot);
  if (def.id === 'g5c') order = by((id) => st(id).zones * 100 + st(id).loot);
  const keys = Object.keys(def.roles);
  const out = {};
  keys.forEach((k, i) => { if (!def.roles[k].optional && order[i]) out[k] = order[i]; });
  if (def.id === 'g21' && order.length >= 2) { out.t = order[order.length - 1]; out.p = order[0] === out.t ? order[1] : order[0]; }
  return out;
}

export default function ContGamesControl({ cg, up, players, log, polls = {}, rehearsal = false }) {
  const act = E.currentAct(cg);
  const [all, setAll] = useState(false);
  const [pick, setPick] = useState('');
  const [roles, setRoles] = useState({});
  const [zone, setZone] = useState('');
  const [cutter, setCutter] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const now = Date.now();
  const g = cg.cgame;
  // 23.1.0 · Σφιχτός / Ξεκούραστος Ρυθμός (48h/72h): στις πράξεις της μέρας 1 βασικό παιχνίδι (+1 κάρτα ή γρήγορη δοκιμασία)·
  // τα βαριά (τριπλέτες hogtie, διπλά εντάλματα) μένουν στις βραδινές πράξεις κορύφωσης.
  const heavyAct = !!act.night || ['marathon_4h', 'villa_takeover'].includes(act.continent);
  const fullList = all ? ALL_GAMES.filter((x) => x.group !== 'scenario') : gamesForAct(act.continent, cg.format, cg.act || 0);
  const base = !all && cg.pace === 'relaxed' && cg.format !== 'quick' && !heavyAct ? fullList.slice(0, 1) : fullList;
  // Upgrade 2.0 §4 · τα δυναμικά παιχνίδια της ηπείρου φαίνονται πάντα (προαιρετικά, δεν μπαίνουν στη σταθερή σειρά)
  const list = all ? base : [...base, ...DYN_GAMES.filter((x) => x.conts.includes(act.continent) && !base.some((y) => y.id === x.id))];
  const busy = kickActive(cg) || dgameBlocking(cg) || V21.vcardActive(cg) || (cg.wheel && !cg.wheel.done) || (cg.trial && !cg.trial.done) || !!cg.game || (cg.duel && cg.duel.phase !== 'reveal') || (cg.gold && !cg.gold.result);

  // ---------- Σε εξέλιξη / αποτέλεσμα ----------
  if (g && !contGameOf(g.id)) {
    // 22.7.0 · άγνωστο παιχνίδι (π.χ. παλιά βραδιά) → μόνο κλείσιμο, όχι κρασάρισμα
    return <Panel title="🎮 Παιχνίδι που δεν υπάρχει πια"><Btn onClick={() => up((c) => CG.clearContGame(c))}>✓ ΚΛΕΙΣΙΜΟ ΠΑΙΧΝΙΔΙΟΥ</Btn></Panel>;
  }
  if (g) {
    const def = contGameOf(g.id);
    const left = CG.secsLeft(g, now);
    const part = CG.partOf(g, def, now);
    const round = CG.roundOf(g, def, now);
    const sug = CG.suggestedOutcome(g, def);
    const ctrl = g.control && g.control.until > now ? Math.ceil((g.control.until - now) / 1000) : 0;
    const inter = def.interfere ? (polls?.tgint && Number(polls.tgint.at) === Number(g.at) ? polls.tgint.list || [] : []) : null;
    return (
      <Panel title={`🎮 ${def.no} · ${def.title}`}>
        {phoneArt(def.photo) && <img src={phoneArt(def.photo)} alt="" className="mb-2 max-h-40 w-full rounded-xl object-cover" />} {/* 22.5.1 · η φωτογραφία του παιχνιδιού και στο Tablet */}
        <div className="flex flex-wrap items-center gap-3">
          <b className="show-led text-3xl tabular-nums">{g.outcome ? '00:00' : fmt(left)}</b>
          {g.scale && g.scale !== 1 && <span className="text-xs opacity-60">πρόβα · χρόνος ×{g.scale}</span>}
          {part && <span className="rounded-full bg-white/10 px-3 py-1 text-sm">{part[2]}</span>}
          {def.rounds && <span className="rounded-full bg-white/10 px-3 py-1 text-sm">{def.rounds.label} {round + 1}/{def.rounds.n}</span>}
          {g.zone && <span className="rounded-full bg-amber-500/20 px-3 py-1 text-sm">🏰 {g.zone}</span>}
        </div>
        <div className="mt-2 text-sm">{Object.entries(def.roles).filter(([k]) => g.roles[k]).map(([k, r]) => <span key={k} className="mr-3"><span className="opacity-60">{r.label}:</span> <b>{nameOf(g.roles[k])}</b></span>)}</div>
        {/* 23.1.0 · «Τώρα στο πάτωμα»: στήσιμο σε 10″ και κανόνας νίκης, χωρίς ολόκληρες παραγράφους εν ώρα δράσης */}
        <div className="mt-2 space-y-0.5 rounded-xl border border-white/10 bg-black/30 p-2 text-[13px]">
          <div><b className="text-[color:var(--pg-f7e3a8,#F7E3A8)]">Στήσιμο σε 10″:</b> {def.setup}</div>
          <div><b className="text-[color:var(--pg-f7e3a8,#F7E3A8)]">Κανόνας νίκης:</b> {def.outcomes.map((o) => o.label).join(' · ')}</div>
          <div className="text-xs opacity-60">Κουμπιά τέλους: ακριβώς από κάτω ↓</div>
        </div>
        {!g.outcome && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {g.pausedAt
              ? <Btn color="bg-emerald-600" onClick={() => up((c) => CG.resumeGame(c))}>▶ ΣΥΝΕΧΕΙΑ</Btn>
              : <Btn color="bg-amber-500" onClick={() => up((c) => CG.pauseGame(c))}>⏸️ ΠΑΥΣΗ</Btn>}
            {g.pausedAt && phoneArt('v23_safety_pause') && <img src={phoneArt('v23_safety_pause')} alt="" className="max-h-32 w-full rounded-xl object-cover" />}
            {g.pausedAt && <span className="text-sm font-bold text-amber-300">Ο χρόνος έχει παγώσει · στην TV: «⏸️ ΠΑΥΣΗ ΣΚΗΝΗΣ»</span>}
          </div>
        )}
        <button type="button" onClick={() => setShowRules((v) => !v)} className="mt-1 text-xs underline opacity-70">{showRules ? 'Απόκρυψη πλήρων οδηγιών' : 'Πλήρεις οδηγίες (αρχή · μέση · τέλος)'}</button>
        {showRules && <div className="mt-1 space-y-1 rounded-xl bg-black/30 p-2 text-xs"><p><b>Στήσιμο:</b> {def.setup}</p><p><b>Αρχή:</b> {def.start}</p><p><b>Μέση:</b> {def.middle}</p><p><b>Τέλος:</b> {def.end}</p></div>}
        {g.outcome ? (
          <div className="mt-3 space-y-2">
            <div className="rounded-2xl bg-emerald-900/40 p-3 font-bold">✓ {def.outcomes.find((o) => o.id === g.outcome)?.label} · λύθηκαν όλα τα δεσίματα του παιχνιδιού</div>
            <Btn onClick={() => up((c) => CG.clearContGame(c))}>✓ ΚΛΕΙΣΙΜΟ ΠΑΙΧΝΙΔΙΟΥ</Btn>
            {def.rematch && <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" onClick={() => { const r = Object.fromEntries(Object.entries(def.rematch).map(([k, from]) => [k, g.roles[from]])); up((c) => CG.startContGame(CG.clearContGame(c), def.id, r, players, { scale: g.scale || 1 })); log(`🎮 ${def.no}: 2η παρτίδα, αντίστροφοι ρόλοι`); }}>↺ 2η ΠΑΡΤΙΔΑ · ΑΝΤΙΣΤΡΟΦΟΙ ΡΟΛΟΙ</Btn>}
          </div>
        ) : (
          <>
            {def.counter && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-sm">{def.counter.label}: <b className="text-lg">{g.count}{def.counter.max ? `/${def.counter.max}` : ''}</b></span>
                {def.counter.duo ? def.counter.duo.map((r) => (
                  <Btn key={r} color="bg-[color:var(--pg-7a1840,#7A1840)]" onClick={() => up((c) => CG.hit(c, players, Date.now(), r))}>{def.counter.unit} +1 {nameOf(g.roles[r])} ({(g.counts || {})[r] || 0})</Btn>
                )) : <Btn color="bg-[color:var(--pg-7a1840,#7A1840)]" disabled={def.counter.max && g.count >= def.counter.max} onClick={() => up((c) => CG.hit(c, players))}>{def.counter.unit} +1 {def.id === 'g21' ? 'ΕΠΙΤΥΧΙΑ ΛΗΣΤΕΙΑΣ' : def.id === 'g4a' ? 'ΣΥΛΛΗΨΗ' : def.id === 'r1' ? 'ΠΙΑΣΙΜΟ' : ''}</Btn>}
                {!def.counter.fx && <Btn disabled={g.count <= 0} onClick={() => up((c) => CG.unhit(c))}>−1</Btn>}
                {ctrl > 0 && <span className="font-bold text-[color:var(--pg-e0577f,#E0577F)]">⏱ έλεγχος {ctrl}″</span>}
              </div>
            )}
            {def.penalties && (
              <div className="mt-3 flex flex-wrap gap-2">
                {def.penalties.map(([r, label, d], i) => { const ids = [].concat(r).map((x) => g.roles[x]).filter(Boolean); return ids.length > 0 && <Btn key={i} color={Object.values(d).some((v) => v < 0) ? 'bg-rose-700' : 'bg-emerald-700'} onClick={() => up((c) => CG.penalty(c, i, players))}>{label} · {ids.map(nameOf).join(' & ')}</Btn>; })}
              </div>
            )}
            {def.rounds && (
              <div className="mt-3 space-y-2">
                {Array.from({ length: def.rounds.n }).map((_, i) => {
                  const r = (g.rounds || [])[i] || {};
                  return (
                    <div key={i} className={`flex flex-wrap items-center gap-2 rounded-xl px-2 py-1 text-sm ${i === round ? 'bg-white/10' : ''}`}>
                      <span>Γύρος {i + 1}:</span>
                      <select className="ui-input !w-auto" value={r.tickler || ''} disabled={r.ok != null} onChange={(e) => up((c) => CG.setTickler(c, i, e.target.value))}>
                        <option value="">— ποια γαργαλάει (κρυφά) —</option>
                        {players.filter((p) => p.id !== g.roles.b).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      {r.ok == null ? <>
                        <Btn color="bg-emerald-600" disabled={!r.tickler} onClick={() => up((c) => CG.roundResult(c, i, true, players))}>✓ ΤΗ ΒΡΗΚΕ</Btn>
                        <Btn color="bg-red-600" disabled={!r.tickler} onClick={() => up((c) => CG.roundResult(c, i, false, players))}>✗ ΛΑΘΟΣ</Btn>
                      </> : <b>{r.ok ? '✓ σωστά (+2)' : `✗ λάθος (+2 Λεία ${nameOf(r.tickler)})`}</b>}
                    </div>
                  );
                })}
              </div>
            )}
            {def.choice && <div className="mt-2 rounded-xl bg-white/5 p-2 text-sm">❓ Πριν το χρονόμετρο, η δεμένη διαλέγει (στο κινητό της φαίνεται η ερώτηση): <b>{def.choice}</b></div>}
            {def.bank && <QuestionBank ids={def.bank} />}
            {def.dayAlt && def.dayAlt.formats.includes(cg.format) && <DayRoulette alt={def.dayAlt} />}
            {def.extend && <Btn className="mt-2" disabled={g.extended} onClick={() => up((c) => CG.extendGame(c))}>⏱ +{def.extend}″ ΕΝΤΑΣΗΣ{g.extended ? ' ✓' : ''}</Btn>}
            {def.decisions && (
              <div className="mt-2 space-y-1 rounded-xl bg-white/5 p-2 text-sm">
                <div className="font-semibold">🗳️ Οι 3 αποφάσεις της δεμένης (καταχωρούνται με το «Ολοκλήρωσε»)</div>
                {def.decisions.map(([k, label]) => (
                  <label key={k} className="flex items-center justify-between gap-2"><span>{label}</span>
                    <select className="ui-input !w-auto" value={(g.decisions || {})[k] || ''} onChange={(e) => up((c) => CG.setDecision(c, k, e.target.value))}>
                      <option value="">—</option>
                      {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            )}
            {inter && (
              <div className="mt-2 rounded-xl bg-white/5 p-2 text-sm">
                <div className="font-semibold">📱 Παρεμβολές από τα κινητά ({inter.length})</div>
                {inter.slice(-5).reverse().map((x) => <div key={x.t + x.pid}>{nameOf(x.pid)}: {(def.interfere.find(([k]) => k === x.kind) || [])[1]}</div>)}
              </div>
            )}
            <div className="mt-3 text-sm font-semibold">Τέλος{left > 0 ? ' (ή νωρίτερα αν λύγισε / ολοκλήρωσε)' : ' — ο χρόνος έληξε'}:</div>
            {def.outcomes.some((o) => o.needs === 'cutter') && (
              <label className="mt-1 flex items-center gap-2 text-sm">{def.outcomes.find((o) => o.needs === 'cutter')?.cutterLabel || 'Αντίπαλη που την έκοψε'}:
                <select className="ui-input !w-auto" value={cutter} onChange={(e) => setCutter(e.target.value)}>
                  <option value="">—</option>
                  {players.filter((p) => !Object.values(g.roles).includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            )}
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {def.outcomes.map((o) => (
                <Btn key={o.id} color={o.tone === 'win' ? 'bg-emerald-600' : o.tone === 'lose' ? 'bg-red-600' : 'bg-amber-500'}
                  disabled={(o.needs === 'cutter' && !cutter) || (o.zoneTo && !g.roles[o.zoneTo])}
                  className={sug === o.id ? 'ring-4 ring-[color:var(--pg-e8c26b,#E8C26B)]' : ''}
                  onClick={() => { up((c) => CG.endContGame(c, o.id, { cutter }, players)); log(`🎮 ${def.no}: ${o.label}`); }}>{sug === o.id ? '★ ' : ''}{o.label}</Btn>
              ))}
            </div>
            <Btn className="mt-2" onClick={() => { if (window.confirm('ΣΤΟΠ: διακοπή χωρίς πόντους — λύνονται αμέσως όλα τα δεσίματα.')) up((c) => CG.abortContGame(c)); }}>🛑 ΣΤΟΠ · ΔΙΑΚΟΠΗ</Btn>
          </>
        )}
      </Panel>
    );
  }

  // ---------- Επιλογή & έναρξη ----------
  const def = contGameOf(pick);
  const choose = (id) => { const d = contGameOf(id); setPick(id); setRoles(d ? suggestRoles(d, cg, players) : {}); setZone(d?.zone ? CG.freeZone(cg) : ''); setCutter(''); };
  const ok = def && Object.entries(def.roles).every(([k, r]) => r.optional || roles[k]) && (() => { const v = Object.values(roles).filter(Boolean); return new Set(v).size === v.length; })();
  return (
    <Panel title={`🎮 Παιχνίδια ηπείρου · ${act.info?.name || ''}`}>
      <label className="flex items-center gap-2 text-xs opacity-75"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Δείξε τα παιχνίδια όλων των ηπείρων</label>
      
      {[...GAME_GROUPS.map(([grp, label]) => [label, (grp === 'scenario' ? SCENARIOS : list.filter((x) => (x.group || 'cont') === grp))])].filter(([, l]) => l.length).map(([label, l]) => (
      <div key={label} className="mt-2">
      <div className="text-xs font-semibold opacity-70">{label}</div>
      <div className="mt-1 grid gap-2 sm:grid-cols-3">
        {l.map((d) => {
          const played = (cg.cgamesPlayed || []).filter((x) => x.id === d.id).length;
          return <button key={d.id} type="button" onClick={() => choose(d.id)} className={`rounded-2xl border px-3 py-2 text-left text-sm ${pick === d.id ? 'border-[color:var(--pg-e8c26b,#E8C26B)] bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)]' : 'border-white/15 bg-white/5'}`}><b>{d.no}</b> {d.title}<div className="text-xs opacity-60">{fmt(d.secs)}{played ? ` · παίχτηκε ${played}×` : ''}</div></button>;
        })}
      </div>
      </div>
      ))}
      {def && (
        <div className="mt-3 space-y-2 rounded-2xl bg-black/30 p-3 text-sm">
          <div className="font-bold">{def.card.title}</div>
          <p className="text-xs opacity-80"><b>Στήσιμο:</b> {def.setup}</p>
          {Object.entries(def.roles).map(([k, r]) => (
            <label key={k} className="flex items-center justify-between gap-2">
              <span>{r.label}{r.optional ? ' (προαιρετικά)' : ''}</span>
              <select className="ui-input !w-auto" value={roles[k] || ''} onChange={(e) => setRoles((x) => ({ ...x, [k]: e.target.value }))}>
                <option value="">—</option>
                {players.map((p) => <option key={p.id} value={p.id}>{p.name} · {E.statsOf(cg, p.id).points}π · {E.statsOf(cg, p.id).loot}Λ{E.statsOf(cg, p.id).wanted ? ` · ★${E.statsOf(cg, p.id).wanted}` : ''}</option>)}
              </select>
            </label>
          ))}
          {def.zone && (
            <label className="flex items-center justify-between gap-2"><span>🏰 Ζώνη Βίλας (+3 στο φινάλε)</span>
              <select className="ui-input !w-auto" value={zone} onChange={(e) => setZone(e.target.value)}>
                {VILLA_ZONES.map((z) => <option key={z} value={z}>{z}{(cg.villaZones || {})[z] ? ` · ${nameOf(cg.villaZones[z])}` : ' · ελεύθερη'}</option>)}
              </select>
            </label>
          )}
          <Btn color="bg-emerald-600" disabled={!ok || busy || cg.status !== 'active'} onClick={() => { up((c) => CG.startContGame(c, def.id, roles, players, { zone, scale: rehearsal ? 0.25 : 1 })); log(`🎮 ${def.no} ${def.title}`); setPick(''); }}>▶ ΕΝΑΡΞΗ · {fmt(def.secs)}</Btn>
          {cg.status !== 'active' && <p className="text-xs opacity-60">Ξεκινά όσο τρέχει πράξη.</p>}
          {busy && <p className="text-xs opacity-60">Περιμένει να τελειώσει η σκηνή που παίζει τώρα.</p>}
        </div>
      )}
    </Panel>
  );
}

// 23.0.0 · Question Bank του Πλήρους Οδηγού: μία τυχαία ερώτηση/πρόκληση για να τη διαβάσεις δυνατά.
// 23.1.0 · Ρουλέτα Μέρας / Πρωινού: κλήρωση 1–12 από την ελαφριά λίστα (48h & 72h)
function DayRoulette({ alt }) {
  const [n, setN] = useState(0);
  return (
    <div className="mt-2 rounded-xl bg-amber-500/10 p-2 text-sm">
      {phoneArt('v23_day_roulette') && <img src={phoneArt('v23_day_roulette')} alt="" className="mb-2 max-h-40 w-full rounded-xl object-cover" />}
      <div className="flex flex-wrap items-center gap-2"><b>{alt.label}</b><Btn color="bg-amber-500" onClick={() => setN(1 + Math.floor(Math.random() * alt.list.length))}>🎲 Κλήρωση 1–12</Btn></div>
      {n > 0 && <div className="mt-1"><b>{n}.</b> {alt.list[n - 1]}</div>}
    </div>
  );
}

function QuestionBank({ ids }) {
  const banks = ids.map(bankOf).filter(Boolean);
  const [pick, setPick] = React.useState(null);
  const roll = (b) => setPick({ label: b.label, photo: b.photo, text: b.list[Math.floor(Math.random() * b.list.length)] || '' });
  return (
    <div className="mt-2 space-y-2 rounded-xl bg-white/5 p-2 text-sm">
      <div className="font-semibold">📋 Τράπεζα Ερωτήσεων</div>
      <div className="flex flex-wrap gap-1.5">{banks.map((b) => <button key={b.id} type="button" className="ui-btn ui-btn--sm" onClick={() => roll(b)}>🎲 {b.label}</button>)}</div>
      {pick && phoneArt(pick.photo) && <img src={phoneArt(pick.photo)} alt="" className="max-h-40 w-full rounded-xl object-cover" />}
      {pick && <div className="rounded-lg bg-black/40 p-2"><span className="opacity-60">{pick.label}:</span> {pick.text}</div>}
    </div>
  );
}
