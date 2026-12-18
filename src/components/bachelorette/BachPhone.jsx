import { bachCardPhoto } from '@/components/bachelorette/BachTV'; // 11.7.0 · 🃏
import React, { useState } from 'react';
import { request } from '@/api/apiClient';
import * as B from '@/lib/bacheloretteEngine';
import { useTick } from '@/lib/modeKit';
import { HUNT, COPS, KUMPARA_TITLE, PASS_POINTS, TICKLE_LEVELS, limitOf } from '@/data/bachelorette';
import { phoneArt } from '@/lib/movieArt';
import { BACH_CSS, BachArt, MissionsMeter, WeddingCountdown, fmtSecs, accentStyle } from '@/components/bachelorette/BachUi';
import { PANTIES_COLORS, PANTIES_STYLES } from '@/data/bachGlam'; // 29.0.0
import * as R4 from '@/lib/release4'; // 4.0.0 · 👰 Η νύφη κάνει κουμάντο

// 24.0.0 · Bachelorette Edition — κινητό παίκτριας. Μπαίνει ΠΑΝΩ από την κάρτα του παιχνιδιού (CampaignMobile).
// Νύφη: 👑 + Βέτο · Κουμπάρα της βραδιάς: 💐 + Άλλοθι · όλες: ψήφοι, «Βρέθηκε», «Ολοκληρώθηκε», ΠΑΣΟ (−2).
// Το ΣΤΟΠ μένει το μόνιμο κόκκινο κουμπί του app (κάτω μπάρα).
// 4.0.0 · 👰 Κάρτες της νύφης: διαλέγει κάρτα (και παίκτρια όπου χρειάζεται) και στέλνει.
function BrideCmds({ cg, me, players, send }) {
  const [pick, setPick] = useState('');
  const [to, setTo] = useState('');
  const left = R4.brideCmdsLeft(cg);
  const busy = cg.bach.cmd && !cg.bach.cmd.done;
  const def = R4.brideCmdOf(pick);
  return (
    <div className="space-y-2 rounded-2xl bg-black/30 p-3">
      <div className="bach-kicker">👑 Κάνε κουμάντο · {left} για αυτή την πράξη</div>
      <div className="grid grid-cols-2 gap-2">
        {R4.BRIDE_CMDS.map((c) => <button key={c.id} type="button" disabled={!left || busy} className={`bach-btn ${pick === c.id ? '' : 'bach-btn--ghost'}`} onClick={() => setPick(c.id)}>{c.icon} {c.title}</button>)}
      </div>
      {def?.target && (
        <select className="ui-input w-full" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Σε ποια">
          <option value="">— σε ποια —</option>
          {players.filter((p) => p.id !== me.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      )}
      <button type="button" className="bach-btn bach-btn--ok w-full" disabled={!def || !left || busy || (def.target && !to)} onClick={() => { send('bachx', Date.now(), def.target ? `cmd_${def.id}:${to}` : `cmd_${def.id}`); setPick(''); setTo(''); }}>👑 Στείλε στην TV</button>
      {busy && <div className="text-[13px] opacity-75">Περιμένει να εκτελεστεί το προηγούμενο κουμάντο.</div>}
    </div>
  );
}

export default function BachPhone({ state, me, sessionCode = '' }) {
  useTick(true, 500);
  const [sent, setSent] = useState({});
  const [err, setErr] = useState('');
  const cg = state?.mg?.cg;
  if (!cg?.bach || !me?.id) return null;
  const b = cg.bach;
  const players = state.players || [];
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const stopped = !!(state.mg?.stop || state.stopActive);
  const bride = B.isBride(cg, me.id);
  const kum = B.isKumparaNight(cg, me.id);
  const l = b.live && !b.live.outcome ? b.live : null;
  const send = async (kind, at, choice) => {
    const key = `${kind}:${at}:${kind === 'bachx' || kind === 'bachp' ? choice : ''}`;
    if (sent[key] || stopped) return;
    setErr(''); setSent((s) => ({ ...s, [key]: choice }));
    try { navigator.vibrate?.(20); } catch { /* χωρίς δόνηση */ }
    try { await request('POST', '/api/entities/poll', { sessionCode, playerId: me.id, kind, at, choice }); }
    catch (e) { setErr(e?.message || 'Δεν στάλθηκε.'); setSent((s) => ({ ...s, [key]: undefined })); }
  };
  const myVote = l?.vote ? (state.polls?.bach && Number(state.polls.bach.at) === Number(l.vote.at) ? state.polls.bach.votes?.[me.id] : undefined) || sent[`bach:${l.vote.at}:`] : undefined;
  const lim = B.limitsOf(cg, me.id);
  const left = B.liveSecondsLeft(cg);
  const h = b.hunt;
  const c = b.cops;
  const arrest = B.copsCurrentArrest(c);
  const art = phoneArt(B.bachSlot(cg)) || phoneArt('bach_tv_background');
  const foundAt = h ? Number(h.roundAt || h.at) + (h.item || 0) : 0; // μοναδικό ανά γύρο & στοιχείο
  const fin = B.finaleScene(b);

  return (
    <section className="bach-skin bach-card space-y-3" style={accentStyle(cg)}>
      <style>{BACH_CSS}</style>
      <div className="flex items-center gap-3">
        <span className="text-4xl">{bride ? '👑' : kum ? '💐' : '🥂'}</span>
        <div className="min-w-0 flex-1">
          <div className="bach-kicker">👰 Bachelorette{b.brideName ? ` της ${b.brideName}` : ''}</div>
          <div className={`text-[19px] font-black ${bride ? 'bach-bride' : ''}`}>{bride ? 'Είσαι η Νύφη' : kum ? KUMPARA_TITLE : 'Καλεσμένη'}{c?.roles?.[me.id] ? ` · ${c.roles[me.id] === 'thief' ? '🦹 Κλέφτης' : '👮 Αστυνόμος'}` : ''}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5"><WeddingCountdown cg={cg} />{b.kumparaNight && !kum && <span className="bach-chip">💐 {nameOf(b.kumparaNight)}</span>}</div>
      <MissionsMeter cg={cg} />
      {/* 4.0.0 · 👰 Η νύφη κάνει κουμάντο: μόνο η νύφη, 2 κάρτες ανά πράξη */}
      {bride && !stopped && <BrideCmds cg={cg} me={me} players={players} send={send} />}
      {b.cmd && !b.cmd.done && (b.cmd.target === me.id || !b.cmd.target) && !bride && (
        <div className="rounded-2xl bg-black/30 p-3 text-center"><div className="bach-kicker">👑 Κουμάντο της νύφης</div><div className="text-2xl">{R4.brideCmdOf(b.cmd.id)?.icon}</div><b>{R4.brideCmdOf(b.cmd.id)?.title}</b><div className="text-[15px]">{R4.brideCmdOf(b.cmd.id)?.text}</div></div>
      )}

      {art && <img src={art} alt="" className="max-h-[46vh] w-full rounded-2xl object-cover" />}
      {/* 29.0.0 · 👙 Drop Your Panties: κρυφή δήλωση του κομματιού σου (μόνο το Tablet βλέπει ποια δήλωσε τι) */}
      {b.panties && !stopped && <PantiesDecl b={b} me={me} state={state} send={send} />}
      {/* Ό,τι τρέχει τώρα */}
      {l && (
        <div className="rounded-2xl bg-black/30 p-3">
          {bachCardPhoto(l.ref) && !l.hidden && <img src={bachCardPhoto(l.ref)} alt="" className="mb-2 w-full rounded-xl object-cover" style={{ aspectRatio: '16 / 9' }} />}
          <div className="bach-kicker">{l.icon} {l.title}</div>
          {l.hidden ? <div className="mt-1 text-[15px] opacity-90">🎙️ Η ερώτηση έρχεται — κοίτα την TV.</div> : l.ref === 'who_said' ? <div className="mt-1 text-[17px] font-bold italic">«{l.text}»</div> : <div className="mt-1 text-[15px] opacity-90">{l.text}</div>}
          {l.secs > 0 && <div className="show-led mt-1 text-3xl tabular-nums">{fmtSecs(left)}{l.frozenLeft != null ? ' ⏸' : ''}</div>}
          {l.pid === me.id && <div className="mt-2 rounded-xl bg-white/10 px-3 py-2 text-[15px] font-bold">⭐ Είναι για ΣΕΝΑ{l.exec ? ` · με την ${nameOf(l.exec)}` : ''}</div>}
          {l.ref === 'veil' && l.data?.toucher === me.id && <div className="mt-2 rounded-xl bg-white/15 px-3 py-2 text-[15px] font-black">🔒 Εσύ πλησιάζεις τη νύφη αυτόν τον γύρο — μόνο σε ό,τι επιτρέπουν τα όριά της. Σιωπή! 🤫</div>}
          {l.vote?.kind === 'who' && l.vote.open && l.ref === 'glam_panties' && l.data?.owner === me.id ? (
            <div className="mt-2 text-[15px] font-bold">🤫 Είναι το δικό σου — μην προδοθείς! Αν δεν το βρει καμία, παίρνεις +2.</div>
          ) : l.vote?.kind === 'who' && l.vote.open && (l.data?.by === me.id ? (
            <div className="mt-2 text-[15px] font-bold">✍️ Εσύ το έγραψες — μην προδοθείς! Αν πέσουν έξω, παίρνεις +1.</div>
          ) : myVote ? <div className="mt-2 text-[15px]">Ψήφισες: <b>{nameOf(typeof myVote === 'object' ? myVote.c : myVote)}</b> — κοίτα την TV!</div> : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {players.filter((p) => p.id !== me.id).map((p) => <button key={p.id} type="button" className="bach-btn bach-btn--ghost" onClick={() => send('bach', l.vote.at, p.id)}>{p.name}</button>)}
            </div>
          ))}
          {l.vote?.kind === 'honest' && l.vote.open && !bride && (myVote ? <div className="mt-2 text-[15px]">Ψήφισες: <b>{l.ref === 'n8' ? (myVote === 'yes' ? '👑 Ναι' : '😈 Όχι ακόμη') : myVote === 'yes' ? 'Ειλικρινής' : 'Μπλόφα'}</b></div> : (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" className="bach-btn bach-btn--ok" onClick={() => send('bach', l.vote.at, 'yes')}>{l.ref === 'n8' ? '👑 Ναι!' : '✅ Ειλικρινής'}</button>
              <button type="button" className="bach-btn bach-btn--no" onClick={() => send('bach', l.vote.at, 'no')}>{l.ref === 'n8' ? '😈 Όχι ακόμη' : '🤥 Μπλόφα'}</button>
            </div>
          ))}
          {l.ref === 'groom_or_ex' && bride && <div className="mt-2 text-[15px] font-bold">🤵 Απάντησε δυνατά και ειλικρινά — η παρέα κρίνει.</div>}
          {l.pid === me.id && l.ref !== 'who_said' && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" className="bach-btn bach-btn--ok" disabled={!!sent[`bachx:${l.at}:done`] || !!l.selfDone} onClick={() => send('bachx', l.at, 'done')}>{l.selfDone || sent[`bachx:${l.at}:done`] ? '✓ Στάλθηκε' : '✅ Ολοκληρώθηκε'}</button>
              <button type="button" className="bach-btn bach-btn--pass" disabled={!!sent[`bachx:${l.at}:pass`]} onClick={() => send('bachx', l.at, 'pass')}>⏭ ΠΑΣΟ (−{PASS_POINTS})</button>
            </div>
          )}
          {bride && !b.vetoUsed && l.pid === me.id && (
            <button type="button" className="bach-btn bach-btn--veto mt-2 w-full" disabled={!!sent[`bachx:${l.at}:veto`]} onClick={() => send('bachx', l.at, 'veto')}>🔄 Βέτο (1 φορά τη βραδιά) — δεν το θέλω</button>
          )}
        </div>
      )}
      {b.live?.outcome && b.live.ref === 'who_said' && b.live.data?.revealed && Date.now() - (b.live.doneAt || 0) < 15000 && (
        <div className="rounded-2xl bg-black/30 p-3 text-[15px]">✍️ Το έγραψε: <b>{b.live.data.by ? nameOf(b.live.data.by) : b.live.data.byName || 'μια φίλη'}</b>{b.live.data.by && myVote ? ((typeof myVote === 'object' ? myVote.c : myVote) === b.live.data.by ? ' · ✅ +2' : ' · ❌ −1') : ''}</div>
      )}

      {/* Κρυμμένος Θησαυρός */}
      {h && h.phase !== 'over' && (
        <div className="rounded-2xl bg-black/30 p-3">
          <div className="bach-kicker">{HUNT.icon} {HUNT.title} · Γύρος {h.round + 1}</div>
          {h.phase === 'ready' && <div className="text-[15px]">Περιμένετε τη διοργανώτρια για την εκκίνηση του Γύρου 1.</div>}
          {h.phase === 'search' && (
            <>
              <div className="mt-1 text-[17px] font-bold">🧩 «{B.huntItem(h)?.clue}»</div>
              <div className="show-led mt-1 text-2xl tabular-nums">{fmtSecs(B.huntLeft(h))}</div>
              <button type="button" className="bach-btn mt-2 w-full" disabled={!!sent[`bachx:${foundAt}:found`] || stopped} onClick={() => send('bachx', foundAt, 'found')}>🗝️ Βρέθηκε!</button>
              <div className="mt-1 text-xs opacity-70">Ψάξε χωρίς σπρωξίματα, μακριά από κλειστούς/ιδιωτικούς χώρους.</div>
            </>
          )}
          {['trial', 'found'].includes(h.phase) && <div className="text-[15px]">✅ Βρέθηκε από {nameOf(h.finds?.[`${h.round}:${h.item}`])} — ο χρόνος πάγωσε.</div>}
          {['roundEnd', 'between'].includes(h.phase) && <div className="text-[15px]">🏁 Τέλος γύρου.</div>}
        </div>
      )}

      {/* Κλέφτες & Αστυνόμοι */}
      {c && c.phase !== 'over' && c.roles?.[me.id] && (
        <div className="rounded-2xl bg-black/30 p-3">
          <div className="bach-kicker">{COPS.icon} {COPS.title} · Γύρος {c.round + 1}</div>
          <div className="mt-1 text-[16px] font-bold">{c.roles[me.id] === 'thief' ? `🦹 ${COPS.rounds[c.round]?.thiefMission}` : c.phase === 'prep' ? '👮 Αναμονή 00:15 — ετοιμάσου για έλεγχο μόλις ηχήσει η TV.' : '👮 Εντόπισε και «συνέλαβε» με καθαρό άγγιγμα στον ώμο ή στο χέρι — χωρίς βία.'}</div>
          {['prep', 'chase', 'interrogation'].includes(c.phase) && <div className="show-led mt-1 text-2xl tabular-nums">{fmtSecs(B.copsLeft(c))}{c.frozenLeft != null ? ' ⏸' : ''}</div>}
          {arrest?.thief === me.id && B.copsNeedsCarry(cg) && <div className="mt-2 space-y-1 text-center"><BachArt slot="bach_cr_souvla" icon="🍢" className="mx-auto h-40 w-full rounded-2xl" /><b>🍢 ΣΟΥΒΛΑ ΩΣ ΤΗ ΖΩΝΗ ΑΝΑΚΡΙΣΗΣ</b><div className="text-sm">{B.COPS_SOUVLA_TEXT}</div></div>} {/* 32.9.2 */}
          {kum && arrest && c.alibiRound !== c.round && (
            <button type="button" className="bach-btn bach-btn--veto mt-2 w-full" disabled={!!sent[`bachx:${arrest.at}:alibi`]} onClick={() => send('bachx', arrest.at, 'alibi')}>💐 Άλλοθι — ακύρωσε τη σύλληψη της {nameOf(arrest.thief)}</button>
          )}
        </div>
      )}

      {/* Ξεκίνημα */}
      {[1, 2].includes(b.kick?.stage) && b.kick.q && !b.kick.q.done && b.kick.q.pid === me.id && (
        <div className="rounded-2xl bg-black/30 p-3"><div className="bach-kicker">🚪 Ερώτηση για ΣΕΝΑ</div><div className="mt-1 text-[17px] font-bold">«{b.kick.q.text}»</div><div className="text-xs opacity-70">Απάντησε δυνατά — η διοργανώτρια το καταχωρεί.</div></div>
      )}
      {fin === 'crown' && <div className="rounded-2xl bg-black/30 p-3 text-center text-[18px] font-black">🏆 Νικήτρια της Βραδιάς: {nameOf(b.finale.winner)}</div>}
      {fin === 'queen' && <div className="rounded-2xl bg-black/30 p-3 text-center text-[18px] font-black">👑 Βασίλισσα της Νύχτας: {b.brideName || nameOf(b.brideId)}</div>}
      {fin === 'sparklers' && <div className="rounded-2xl bg-black/30 p-3 text-center text-[18px] font-black">🎇 Βεγγαλικά! Κοίτα την TV.</div>}

      {/* Όρια & ασφάλεια (μόνο τα δικά μου) */}
      <details className="rounded-2xl bg-black/20 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">🛡️ Τα όριά μου & ασφάλεια</summary>
        <div className="mt-2 space-y-1">
          <div>{lim.no.length ? `⛔ ${lim.no.map((x) => limitOf(x)?.label || x).join(' · ')}` : '✅ Χωρίς δηλωμένα «όχι»'}</div>
          <div>🪶 Γαργάλημα: {TICKLE_LEVELS[lim.tickle ?? 2]}{lim.noAlcohol ? ' · 🧃 Χωρίς αλκοόλ' : ' · 🧃 Μπορείς πάντα να ζητήσεις χωρίς αλκοόλ'}</div>
          <div className="opacity-75">🛑 Το ΣΤΟΠ (κάτω) σταματά τα πάντα αμέσως · ⏭ ΠΑΣΟ = −{PASS_POINTS}{bride ? ` · 🔄 Βέτο: ${b.vetoUsed ? 'χρησιμοποιήθηκε' : 'διαθέσιμο (1)'}` : ''}</div>
        </div>
      </details>
      {err && <div className="text-sm text-[#FF8FA3]">{err}</div>}
    </section>
  );
}

// 29.0.0 · 👙 Η κρυφή δήλωση: χρώμα & στυλ. Αλλάζει όσες φορές θέλει μέχρι να βγει το κομμάτι της.
function PantiesDecl({ b, me, state, send }) {
  const p = b.panties;
  const saved = state.polls?.bachp && Number(state.polls.bachp.at) === Number(p.openAt) ? state.polls.bachp.decl?.[me.id] : '';
  const [c0, s0] = String(saved || '').split('|');
  const [c, setC] = useState(c0 || '');
  const [st, setSt] = useState(s0 || '');
  const used = (p.used || []).includes(me.id);
  const [okMsg, setOkMsg] = useState('');
  const save = async () => { await send('bachp', p.openAt, `${c}|${st}`); setOkMsg('✓ Αποθηκεύτηκε κρυφά'); };
  return (
    <div className="rounded-2xl bg-black/30 p-3">
      <div className="bach-kicker">👙 Drop Your Panties · μόνο εσύ το βλέπεις</div>
      {used ? <div className="mt-1 text-[15px]">Το κομμάτι σου έχει ήδη βγει στην TV.</div> : (
        <>
          <div className="mt-1 text-[14px] opacity-85">Τι φοράς απόψε; Η παρέα θα προσπαθήσει να μαντέψει σε ποια ανήκει.</div>
          <div className="mt-2 text-[12px] font-bold opacity-70">Χρώμα</div>
          <div className="mt-1 grid grid-cols-3 gap-1.5">{PANTIES_COLORS.map((x) => <button key={x} type="button" className={`bach-btn ${c === x ? '' : 'bach-btn--ghost'}`} style={{ minHeight: 40, fontSize: 13 }} onClick={() => { setC(x); setOkMsg(''); }}>{x}</button>)}</div>
          <div className="mt-2 text-[12px] font-bold opacity-70">Στυλ</div>
          <div className="mt-1 grid grid-cols-2 gap-1.5">{PANTIES_STYLES.map((x) => <button key={x} type="button" className={`bach-btn ${st === x ? '' : 'bach-btn--ghost'}`} style={{ minHeight: 40, fontSize: 13 }} onClick={() => { setSt(x); setOkMsg(''); }}>{x}</button>)}</div>
          <button type="button" className="bach-btn mt-2 w-full" disabled={!c || !st} onClick={save}>{saved ? '🔄 Αλλαγή δήλωσης' : '🤫 Δήλωσε κρυφά'}</button>
          {(okMsg || saved) && <div className="mt-1 text-[13px] opacity-80">{okMsg || `✓ Δήλωσες: ${saved.replace('|', ' · ')}`}</div>}
        </>
      )}
    </div>
  );
}

