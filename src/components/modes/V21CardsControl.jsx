import React, { useEffect, useState } from 'react';
import { Panel, Btn } from '@/components/modes/ModeShell';
import * as E from '@/lib/campaignEngine';
import * as V from '@/lib/v21Cards';
import * as CG from '@/lib/continentGames';
import { kickActive } from '@/lib/kickoff';
import { dgameBlocking } from '@/lib/digitalGames';
import { V21_CARDS, CARD_KINDS, v21CardOf } from '@/data/modes/v21Cards';

// 21.0.0 · Tablet: Κάρτες Διαλόγου, Ανατροπών, Εντάλματος, Ληστείας, Άμυνας, Wanted Level → TV & κινητά.

export default function V21CardsControl({ cg, up, players, log, polls = {}, rehearsal = false }) {
  const [pick, setPick] = useState('');
  const [roles, setRoles] = useState({});
  const [potTo, setPotTo] = useState('');
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const now = Date.now();
  const v = cg.vcard;
  const busy = kickActive(cg) || dgameBlocking(cg) || CG.cgameActive(cg) || (cg.wheel && !cg.wheel.done) || (cg.trial && !cg.trial.done) || !!cg.game;
  const opts = (_k) => players.map((p) => <option key={p.id} value={p.id}>{p.name} · {E.statsOf(cg, p.id).points}π · {E.statsOf(cg, p.id).loot}Λ · {E.statsOf(cg, p.id).tokens}T{E.statsOf(cg, p.id).wanted ? ` · ★${E.statsOf(cg, p.id).wanted}` : ''}</option>);

  if (v) {
    const card = v21CardOf(v.id);
    const left = v.until && !v.outcome ? Math.max(0, Math.ceil((v.until - now) / 1000)) : null;
    const allyN = polls?.ally && Number(polls.ally.at) === Number(v.at) ? Object.keys(polls.ally.votes || {}).length : 0;
    const riskYes = polls?.risk2 && Number(polls.risk2.at) === Number(v.at) ? Object.entries(polls.risk2.votes || {}).filter(([, c]) => c === 'yes').map(([pid]) => pid) : [];
    return (
      <Panel title={`${CARD_KINDS[card.kind].icon} ${card.no} · ${card.name}`}>
        <div className="font-bold">{card.title}</div>
        <p className="mt-1 text-sm opacity-85">{card.text}</p>
        {left != null && <div className="mt-2 text-2xl font-black tabular-nums">⏱ {left}″</div>}
        {Object.entries(card.roles).map(([k, r]) => (
          <label key={k} className="mt-2 flex items-center justify-between gap-2 text-sm"><span>{r.label}</span>
            {v.outcome || !r.optional ? <b>{nameOf(v.roles[k])}</b> : (
              <select className="ui-input !w-auto" value={v.roles[k] || ''} onChange={(e) => up((c) => V.setCardRole(c, k, e.target.value))}><option value="">—</option>{opts(k)}</select>
            )}
          </label>
        ))}
        {card.pot && !v.outcome && (
          <div className="mt-2 space-y-1 rounded-xl bg-white/5 p-2 text-sm">
            <div className="font-semibold">Ακάλυπτη λεία → κοινό έπαθλο ({cg.pot || 0} Λεία)</div>
            <div className="flex flex-wrap gap-2">{players.filter((p) => E.statsOf(cg, p.id).loot > 0).map((p) => <Btn key={p.id} onClick={() => up((c) => V.lootToPot(c, p.id))}>{p.name} ({E.statsOf(cg, p.id).loot})</Btn>)}</div>
            <div className="flex flex-wrap items-center gap-2">Απονομή κοινού επάθλου σε:
              <select className="ui-input !w-auto" value={potTo} onChange={(e) => setPotTo(e.target.value)}><option value="">—</option>{opts()}</select>
              <Btn disabled={!potTo || !(cg.pot > 0)} onClick={() => up((c) => V.awardPot(c, potTo, players))}>💰 ΑΠΟΝΟΜΗ</Btn>
            </div>
          </div>
        )}
        {card.poll === 'ally' && !v.outcome && <p className="mt-2 text-sm">🤫 Μυστικές επιλογές συμμάχου από τα κινητά: <b>{allyN}/{players.length}</b></p>}
        {card.poll === 'risk2' && !v.outcome && (
          <div className="mt-2 space-y-1 rounded-xl bg-white/5 p-2 text-sm">
            <div className="font-semibold">Δήλωσαν συμμετοχή: {riskYes.length ? riskYes.map(nameOf).join(', ') : '—'}</div>
            {riskYes.map((pid) => (
              <div key={pid} className="flex items-center gap-2">{nameOf(pid)}: {v.risk?.[pid] ? <b>{v.risk[pid] === 'win' ? '✓ νίκη (διπλάσια)' : '✗ ήττα (−4)'}</b> : <>
                <Btn color="bg-emerald-600" onClick={() => up((c) => V.riskResult(c, pid, true, players))}>ΝΙΚΗ</Btn>
                <Btn color="bg-red-600" onClick={() => up((c) => V.riskResult(c, pid, false, players))}>ΗΤΤΑ</Btn>
              </>}</div>
            ))}
          </div>
        )}
        {v.outcome ? (
          <div className="mt-3 space-y-2">
            <div className="rounded-2xl bg-emerald-900/40 p-3 font-bold">✓ {card.outcomes.find((o) => o.id === v.outcome)?.label}</div>
            <Btn onClick={() => up((c) => V.clearCard(c))}>✓ ΚΛΕΙΣΙΜΟ ΚΑΡΤΑΣ</Btn>
          </div>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {card.outcomes.map((o) => (
              <Btn key={o.id} color={o.tone === 'win' ? 'bg-emerald-600' : o.tone === 'lose' ? 'bg-red-600' : 'bg-amber-500'} disabled={!V.outcomeReady(card, v, cg, o) || (o.game && busy)}
                onClick={() => {
                  up((c) => {
                    let out = V.endCard(c, o.id, players, polls);
                    if (o.game && out !== c) {
                      const r = Object.fromEntries(Object.entries(o.game.map).map(([gk, ck]) => [gk, c.vcard.roles[ck]]).filter(([, pid]) => pid));
                      out = CG.startContGame(V.clearCard(out), o.game.id, r, players, { skipOnStart: true, scale: rehearsal ? 0.25 : 1 });
                    }
                    return out;
                  });
                  log(`🃏 ${card.name}: ${o.label}`);
                }}>{o.label}</Btn>
            ))}
          </div>
        )}
        {!v.outcome && <Btn className="mt-2" onClick={() => { if (window.confirm('Ακύρωση κάρτας χωρίς αποτέλεσμα;')) up((c) => V.abortCard(c)); }}>✕ ΑΚΥΡΩΣΗ ΚΑΡΤΑΣ</Btn>}
      </Panel>
    );
  }

  const card = v21CardOf(pick);
  const cont = E.currentAct(cg)?.continent;
  const choose = (id) => { const c = v21CardOf(id); setPick(id); setRoles(c ? V.autoRoles(c, cg, players) : {}); };
  const ok = card && Object.entries(card.roles).every(([k, r]) => r.optional || roles[k]) && (() => { const x = Object.values(roles).filter(Boolean); return new Set(x).size === x.length; })();
  return (
    <Panel title="🃏 Κάρτες (Δράσης · Διαλόγου · Ανατροπών · Εντάλματος · Ληστείας · Άμυνας · Wanted · Γεγονότα 18+ · Συνδυαστικές)">
      {Object.entries(CARD_KINDS).map(([kind, k]) => (
        <div key={kind} className="mt-2">
          <div className="text-xs font-semibold opacity-70">{k.icon} {k.label}</div>
          <div className="mt-1 flex flex-wrap gap-2">
            {/* Upgrade 2.0 §4 · γεγονότα/combo: πρώτα όσα ταιριάζουν στην ήπειρο της πράξης, τα άλλα αχνά */}
            {V21_CARDS.filter((c) => c.kind === kind).sort((x, y) => Number(!!x.conts && !x.conts.includes(cont)) - Number(!!y.conts && !y.conts.includes(cont))).map((c) => <button key={c.id} type="button" onClick={() => choose(c.id)} className={`rounded-full border px-3 py-1.5 text-sm ${pick === c.id ? 'border-[color:var(--pg-e8c26b,#E8C26B)] bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)]' : 'border-white/15 bg-white/5'} ${c.conts && !c.conts.includes(cont) ? 'opacity-45' : ''}`}>{c.conts && c.conts.includes(cont) ? '★ ' : ''}{c.name}</button>)}
          </div>
        </div>
      ))}
      {card && (
        <div className="mt-3 space-y-2 rounded-2xl bg-black/30 p-3 text-sm">
          <div className="font-bold">{card.title}</div>
          <p className="text-xs opacity-80">{card.text}</p>
          {Object.entries(card.roles).filter(([, r]) => !r.optional).map(([k, r]) => (
            <label key={k} className="flex items-center justify-between gap-2"><span>{r.label}</span>
              <select className="ui-input !w-auto" value={roles[k] || ''} onChange={(e) => setRoles((x) => ({ ...x, [k]: e.target.value }))}><option value="">—</option>{opts(k)}</select>
            </label>
          ))}
          <Btn color="bg-emerald-600" disabled={!ok || busy || cg.status !== 'active'} onClick={() => { up((c) => V.startCard(c, card.id, roles, players, Date.now(), rehearsal ? 0.25 : 1)); log(`🃏 ${card.name}`); setPick(''); }}>📤 ΑΠΟΣΤΟΛΗ ΣΕ TV & ΚΙΝΗΤΑ</Btn>
          {cg.status !== 'active' && <p className="text-xs opacity-60">Στέλνεται όσο τρέχει πράξη.</p>}
        </div>
      )}
    </Panel>
  );
}
