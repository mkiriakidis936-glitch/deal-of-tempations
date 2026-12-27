import React from 'react';
import * as E from '@/lib/campaignEngine';
import { selfieById } from '@/lib/selfies';
import { MISSION_BONUS, missionText } from '@/lib/partyExtras';
import { Confetti } from '@/components/modes/MovieGameUI';
import { TvBackdrop } from '@/components/shared/ScreenArt'; // 23.3.5 · «Όλες δεμένες · Φινάλε»

// 34.0.0 · Φινάλε όπως στις εικόνες 4 και 13 του PDF «DEAL OF TEMPATIONS».
//  · FinaleCountdownTV: αντίστροφη μέτρηση πριν τη στέψη.
//  · FinaleCrownTV (εικόνα 4): «ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΣΤΕΨΗ ΝΙΚΗΤΡΙΑΣ» — νικήτρια με στέμμα, τρόπαιο, 2η/3η, REPLAY 5 στιγμών Paparazzi,
//    βραβείο «Το look της βραδιάς» και αποκάλυψη μυστικών στόχων.
//  · FinaleChampionTV (εικόνα 13): «ΤΕΛΙΚΟΣ ΠΡΩΤΑΘΛΗΜΑΤΟΣ» — πρωταθλήτρια, κύπελλο βραδιάς, 2η/3η/4η θέση.
const up = (s = '') => String(s).toLocaleUpperCase('el').normalize('NFD').replace(/[̀-ͯ]/g, '');
const CSS = `
.fc{position:absolute;inset:0;isolation:isolate;overflow:hidden;color:#fff;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;
  background:radial-gradient(80% 70% at 50% 40%, #8a1630 0%, #5a0d22 55%, #2c0612 100%)}
.fc__head{position:absolute;left:60px;right:60px;top:36px;height:92px;display:flex;align-items:center;justify-content:center;font-size:46px;color:var(--pg-f6d27a,#f6d27a);
  background:linear-gradient(90deg,rgba(60,8,20,.2),rgba(90,15,35,.95),rgba(60,8,20,.2));border-top:3px solid var(--pg-d6a743,#d6a743);border-bottom:3px solid var(--pg-d6a743,#d6a743);letter-spacing:.01em;text-shadow:0 3px 12px rgba(0,0,0,.6)}
.fc__win{position:absolute;left:340px;right:420px;top:190px;height:300px;display:flex;align-items:center;gap:30px}
.fc__ring{position:relative;flex:none;width:270px;height:270px;border-radius:50%;padding:10px;background:conic-gradient(#fff1bf,var(--pg-d6a743,#d6a743),#8a6420,var(--pg-f6d27a,#f6d27a),#fff1bf);box-shadow:0 0 50px rgba(246,210,122,.8)}
.fc__ring>span{display:block;width:100%;height:100%;border-radius:50%;background:#3a0a18 center/cover;display:grid;place-items:center;font-size:110px}
.fc__crown{position:absolute;left:50%;top:-78px;transform:translateX(-50%);font-size:100px;filter:drop-shadow(0 6px 14px rgba(0,0,0,.6))}
.fc__plate{flex:1;padding:26px 34px;border-radius:18px;border:3px solid var(--pg-d6a743,#d6a743);background:linear-gradient(90deg,rgba(80,12,30,.95),rgba(110,20,40,.85));box-shadow:0 0 30px rgba(214,167,67,.45)}
.fc__plate small{display:block;font-size:34px;color:var(--pg-f6d27a,#f6d27a)}
.fc__plate b{display:block;font-size:56px;line-height:1.1}
.fc__plate i{display:block;margin-top:10px;font-style:normal;font-size:30px;color:var(--pg-f6d27a,#f6d27a)}
.fc__cup{position:absolute;right:120px;top:170px;font-size:250px;filter:drop-shadow(0 0 50px rgba(246,210,122,.85))}
.fc__pl{position:absolute;top:560px;height:140px;display:flex;align-items:center;gap:20px;padding:0 34px 0 16px;border-radius:70px;font-size:36px;border:3px solid var(--pc);background:linear-gradient(90deg,rgba(40,10,24,.92),rgba(80,18,38,.85))}
.fc__pl .ph{width:118px;height:118px;border-radius:50%;background:#3a0a18 center/cover;border:5px solid var(--pc);display:grid;place-items:center;font-size:50px}
.fc__film{position:absolute;left:300px;width:820px;top:760px;height:240px;padding:54px 22px 22px;border-radius:14px;border:3px solid var(--pg-d6a743,#d6a743);background:#140508}
.fc__film>b{position:absolute;left:0;top:0;padding:8px 22px;border-radius:12px 0 12px 0;background:linear-gradient(180deg,var(--pg-f6d27a,#f6d27a),#c9973a);color:#2a1206;font-size:26px}
.fc__film>div{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;height:100%;border-top:10px dotted #2a1a10;border-bottom:10px dotted #2a1a10;padding:6px 0}
.fc__film img{width:100%;height:100%;object-fit:cover;border-radius:4px}
.fc__aw{position:absolute;left:1180px;width:520px;height:110px;display:flex;align-items:center;gap:18px;padding:0 20px 0 12px;border-radius:14px;border:3px solid var(--pg-d6a743,#d6a743);background:linear-gradient(90deg,rgba(80,12,30,.95),rgba(110,20,40,.8));font-size:26px;color:var(--pg-f6d27a,#f6d27a);line-height:1.2}
.fc__aw span{flex:none;width:86px;height:86px;border-radius:50%;display:grid;place-items:center;font-size:46px;background:radial-gradient(circle,#ffe9a6,#c9973a)}
.fc2{position:absolute;inset:0;isolation:isolate;overflow:hidden;color:#fff;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;
  background:radial-gradient(60% 50% at 50% 30%, rgba(255,220,140,.35), transparent 70%), linear-gradient(180deg,#4a1a10,#2a0c08 60%,#1a0604)}
.fc2__beam{position:absolute;top:-40px;width:180px;height:820px;background:linear-gradient(180deg,rgba(255,240,200,.45),transparent);filter:blur(6px);transform-origin:top center}
.fc2__head{position:absolute;left:60px;right:60px;top:30px;height:84px;display:flex;align-items:center;justify-content:center;font-size:42px;color:var(--pg-f6d27a,#f6d27a);background:rgba(70,12,16,.92);border-top:3px solid var(--pg-d6a743,#d6a743);border-bottom:3px solid var(--pg-d6a743,#d6a743)}
.fc2__face{position:absolute;left:50%;top:210px;transform:translateX(-50%);width:300px;height:300px;border-radius:50%;padding:10px;background:conic-gradient(#fff1bf,var(--pg-d6a743,#d6a743),#8a6420,var(--pg-f6d27a,#f6d27a),#fff1bf);box-shadow:0 0 60px rgba(246,210,122,.85)}
.fc2__face>span{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#3a0a18 center/cover;font-size:120px}
.fc2__crown{position:absolute;left:50%;top:110px;transform:translateX(-50%);font-size:120px}
.fc2__cup{position:absolute;left:560px;top:250px;font-size:200px;filter:drop-shadow(0 0 40px rgba(246,210,122,.8))}
.fc2__laurel{position:absolute;top:300px;font-size:150px;opacity:.9}
.fc2__col{position:absolute;left:0;right:0;top:538px;bottom:128px;display:flex;flex-direction:column;align-items:center;gap:12px}
.fc2__plate{position:relative;max-width:1280px;padding:12px 30px;text-align:center;border-radius:16px;border:3px solid var(--pg-d6a743,#d6a743);background:linear-gradient(180deg,rgba(90,15,30,.95),rgba(60,10,20,.95))}
.fc2__plate b{display:block;font-size:44px;color:var(--pg-f6d27a,#f6d27a)}
.fc2__plate small{display:block;margin-top:4px;font-size:26px;color:var(--pg-f6d27a,#f6d27a)}
.fc2__rows{position:relative;width:820px;display:grid;gap:8px}
.fc2__rows div{padding:6px 0;text-align:center;font-size:30px;border-top:2px solid rgba(214,167,67,.6);border-bottom:2px solid rgba(214,167,67,.6);background:rgba(50,10,16,.6)}
.fc2__rows em{font-style:normal;color:var(--pg-f6d27a,#f6d27a)}
.fc2__foot{position:absolute;left:60px;right:60px;bottom:34px;height:80px;display:flex;align-items:center;justify-content:center;font-size:36px;color:var(--pg-f6d27a,#f6d27a);background:rgba(70,12,16,.92);border-top:3px solid var(--pg-d6a743,#d6a743);border-bottom:3px solid var(--pg-d6a743,#d6a743)}
.fcd{position:absolute;inset:0;display:grid;place-items:center;color:var(--pg-f6d27a,#f6d27a);font-family:"Arial Black",Arial,sans-serif;background:radial-gradient(60% 60% at 50% 50%,#6a1228,#1c0409)}
.fcd b{display:block;font-size:420px;line-height:1;text-shadow:0 0 80px rgba(246,210,122,.8);animation:fcd-pop 1s ease-out both}
.fcd small{display:block;font-size:56px;text-align:center;letter-spacing:.2em}
@keyframes fcd-pop{0%{transform:scale(2);opacity:0}30%{opacity:1}100%{transform:scale(1)}}
`;
const photoOf = (players, id) => selfieById(id) || '';
const Ph = ({ url, name, cls = '' }) => <span className={cls} style={url ? { backgroundImage: `url(${url})` } : undefined}>{url ? '' : (name || '?').slice(0, 1)}</span>;

export const FINALE_COUNT_MS = 5000;
export function FinaleCountdownTV({ at, now }) {
  const n = Math.max(1, Math.ceil((FINALE_COUNT_MS - (now - at)) / 1000));
  return (
    <div className="fcd"><style>{CSS}</style><div><small>ΑΝΤΙΣΤΡΟΦΗ ΜΕΤΡΗΣΗ</small><b key={n}>{n}</b><small>ΜΕΓΑΛΟ ΦΙΝΑΛΕ</small></div></div>
  );
}

// Τα Paparazzi της βραδιάς: πρώτα όσα τραβήχτηκαν σε δοκιμασία, μετά τα πιο πρόσφατα.
const replay = (snaps = []) => [...snaps].filter((s) => s?.url).sort((a, b) => (b.trial ? 1 : 0) - (a.trial ? 1 : 0) || (b.at || 0) - (a.at || 0)).slice(0, 5);

export function FinaleCrownTV({ cg, rank, players, snaps = [], extras = [], badges = {} }) {
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const [top, second, third] = rank;
  const shots = replay(snaps);
  const look = extras.find((x) => x.id === 'look');
  const badge = !look && Object.entries(badges).flatMap(([pid, list]) => list.filter((b) => b.id !== 'queen').map((b) => ({ ...b, pid })))[0];
  const rv = cg.missionReveal;
  const winners = rv ? (rv.order || []).filter((id) => rv.results?.[id]) : [];
  return (
    <div className="fc">
      <TvBackdrop slot="ola5_demenes_3" dim={0.55} />
      <style>{CSS}</style>
      <Confetti count={90} />
      <div className="fc__head">DEAL OF TEMPATIONS · ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΣΤΕΨΗ ΝΙΚΗΤΡΙΑΣ</div>
      {top && (
        <div className="fc__win">
          <div className="fc__ring"><span className="fc__crown">👑</span><Ph url={photoOf(players, top.id)} name={top.name} /></div>
          <div className="fc__plate">
            <small>👑 ΝΙΚΗΤΡΙΑ:</small>
            <b>{up(top.name)} · {top.score} ΠΟΝΤΟΙ · {E.statsOf(cg, top.id).loot} ΛΕΙΑ</b>
            {cg.bigPrize ? <i className="mvg-tv"><span className="mvg-sheen mvg-title3d gx-takeover-card" style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 12 }}><span className="gx-bob" style={{ display: 'inline-block' }}>🎁</span> ΜΕΓΑΛΟ ΔΩΡΟ: {up(cg.bigPrize)}</span></i> : <i>🏆 ΤΡΟΠΑΙΟ ΒΡΑΔΙΑΣ</i>}
          </div>
        </div>
      )}
      <div className="fc__cup">🏆</div>
      {second && <div className="fc__pl" style={{ left: 420, '--pc': '#c9ced8' }}><Ph cls="ph" url={photoOf(players, second.id)} name={second.name} /><span>🥈 2η ΘΕΣΗ: {up(second.name)}<br />({second.score} ΠΟΝΤΟΙ)</span></div>}
      {third && <div className="fc__pl" style={{ left: 1040, '--pc': '#c98a4b' }}><Ph cls="ph" url={photoOf(players, third.id)} name={third.name} /><span>🥉 3η ΘΕΣΗ: {up(third.name)}<br />({third.score} ΠΟΝΤΟΙ)</span></div>}
      {shots.length > 0 && (
        <div className="fc__film"><b>📷 REPLAY {shots.length} ΣΤΙΓΜΩΝ PAPARAZZI</b><div>{shots.map((s, i) => <img key={s.url + i} src={s.url} alt="" />)}</div></div>
      )}
      {(look || badge) && <div className="fc__aw" style={{ top: 760 }}><span>{look ? '💅' : badge.icon}</span><div>ΒΡΑΒΕΙΟ: {up(look ? look.title : badge.title)}<br />({up(nameOf(look ? look.pid : badge.pid))})</div></div>}
      {winners.length > 0 && <div className="fc__aw" style={{ top: 890 }}><span>🕵️</span><div>ΑΠΟΚΑΛΥΨΗ ΜΥΣΤΙΚΩΝ ΣΤΟΧΩΝ:<br />{winners.slice(0, 2).map((id) => `${up(nameOf(id))} +${MISSION_BONUS}`).join(' · ')} (ΕΠΙΤΥΧΙΑ!)</div></div>}
    </div>
  );
}

export function FinaleChampionTV({ cg, rank, players, title = 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΤΕΛΙΚΟΣ ΠΡΩΤΑΘΛΗΜΑΤΟΣ · ΣΤΕΨΗ ΝΙΚΗΤΡΙΑΣ', foot = 'ΑΠΟΚΑΛΥΨΗ ΚΡΥΦΩΝ ΑΠΟΣΤΟΛΩΝ · ΤΕΛΙΚΗ ΒΑΘΜΟΛΟΓΙΑ', loot = true }) {
  const top = rank[0];
  return (
    <div className="fc2">
      <TvBackdrop slot="ola5_demenes_3" dim={0.55} />
      <style>{CSS}</style>
      {[-30, -12, 12, 30].map((r, i) => <div key={r} className="fc2__beam" style={{ left: 260 + i * 400, transform: `rotate(${r}deg)` }} />)}
      <Confetti count={110} />
      <div className="fc2__head">{title}</div>
      {top && (
        <>
          <div className="fc2__crown">👑</div>
          <div className="fc2__laurel" style={{ left: 700 }}>🌿</div>
          <div className="fc2__laurel" style={{ right: 700, transform: 'scaleX(-1)' }}>🌿</div>
          <div className="fc2__face"><Ph url={photoOf(players, top.id)} name={top.name} /></div>
          <div className="fc2__cup">🏆</div>
        </>
      )}
      <div className="fc2__col">
      {top && (
          <div className="fc2__plate"><b>🏆 ΠΡΩΤΑΘΛΗΤΡΙΑ: {up(top.name)} · {top.score} ΠΟΝΤΟΙ{loot ? ` · ${E.statsOf(cg, top.id).loot} ΛΕΙΑ` : ''}</b><small>ΚΥΠΕΛΛΟ ΒΡΑΔΙΑΣ &amp; ΤΙΤΛΟΣ ΝΙΚΗΤΡΙΑΣ</small></div>
      )}
      <div className="fc2__rows">
        {rank.slice(1, 4).map((p, i) => <div key={p.id}><em>{i + 2}η ΘΕΣΗ:</em> {up(p.name)} ({p.score} ΠΟΝΤΟΙ)</div>)}
      </div>
      </div>
      <div className="fc2__foot">{foot}</div>
    </div>
  );
}

// 34.0.0 · PDF #7 «Grand Finale 3.0»: τα ενδιάμεσα στάδια με τη σειρά του PDF —
// παρουσίαση φιναλίστ → αναδρομή κορυφαίων στιγμών → αποκάλυψη κρυφών αποστολών → τελική ψηφοφορία.
const STEP_CSS = `
.fs{position:absolute;inset:0;overflow:hidden;color:#fff;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;background:radial-gradient(80% 70% at 50% 40%, #6a1228 0%, #3a0a18 60%, #1c0409 100%)}
.fs__grid{position:absolute;left:120px;right:120px;top:200px;bottom:120px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:40px}
.fs__card{width:360px;padding:22px;text-align:center;border-radius:22px;border:3px solid var(--pg-d6a743,#d6a743);background:linear-gradient(180deg,rgba(90,15,30,.95),rgba(50,8,18,.95));box-shadow:0 0 30px rgba(214,167,67,.35);animation:fs-in .7s ease-out both}
.fs__card .ph{display:grid;place-items:center;width:200px;height:200px;margin:0 auto 14px;border-radius:50%;border:6px solid var(--pg-d6a743,#d6a743);background:#3a0a18 center/cover;font-size:80px}
.fs__card b{display:block;font-size:40px}.fs__card small{display:block;margin-top:6px;font-size:28px;color:var(--pg-f6d27a,#f6d27a)}
.fs__card p{margin:10px 0 0;font:700 24px Arial;color:#fff;opacity:.9}
.fs__shots{position:absolute;left:120px;right:120px;top:200px;bottom:120px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.fs__shots img{width:100%;height:100%;object-fit:cover;border-radius:16px;border:4px solid var(--pg-d6a743,#d6a743);animation:fs-in .8s ease-out both}
.fs__lines{position:absolute;left:300px;right:300px;top:220px;display:grid;gap:18px}
.fs__lines div{padding:18px 28px;border-radius:16px;background:rgba(60,10,20,.85);border-left:8px solid var(--pg-d6a743,#d6a743);font-size:36px;animation:fs-in .7s ease-out both}
.fs__bar{height:22px;margin-top:12px;border-radius:11px;background:rgba(255,255,255,.12);overflow:hidden}.fs__bar i{display:block;height:100%;background:linear-gradient(90deg,var(--pg-f6d27a,#f6d27a),#c9973a)}
@keyframes fs-in{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:none}}
`;
export function FinaleStepTV({ kind, cg, rank, players, snaps = [] }) {
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const head = { finalists: 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΟΙ ΦΙΝΑΛΙΣΤ', moments: 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΟΙ ΚΟΡΥΦΑΙΕΣ ΣΤΙΓΜΕΣ', missions: 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΑΠΟΚΑΛΥΨΗ ΚΡΥΦΩΝ ΑΠΟΣΤΟΛΩΝ', vote: 'ΜΕΓΑΛΟ ΦΙΝΑΛΕ · ΤΕΛΙΚΗ ΨΗΦΟΦΟΡΙΑ' }[kind];
  let body = null;
  if (kind === 'finalists') {
    body = <div className="fs__grid">{rank.slice(0, 4).map((p, i) => <div key={p.id} className="fs__card" style={{ animationDelay: `${i * 0.5}s` }}><Ph cls="ph" url={photoOf(players, p.id)} name={p.name} /><b>{up(p.name)}</b><small>ΦΙΝΑΛΙΣΤ · {p.score} ΠΟΝΤΟΙ</small></div>)}</div>;
  } else if (kind === 'moments') {
    const shots = replay(snaps).slice(0, 6);
    const lines = (cg.log || []).map((l) => (typeof l === 'string' ? l : l?.text)).filter((t) => t && /[🏆👑⭐🔥🔓💼🎯]/u.test(t)).slice(0, 6);
    body = shots.length ? <div className="fs__shots">{shots.map((s, i) => <img key={s.url + i} src={s.url} alt="" style={{ animationDelay: `${i * 0.4}s` }} />)}</div>
      : <div className="fs__lines">{(lines.length ? lines : ['Μια βραδιά που θα μείνει!']).map((t, i) => <div key={i} style={{ animationDelay: `${i * 0.5}s` }}>★ {t}</div>)}</div>;
  } else if (kind === 'missions') {
    const rv = cg.missionReveal;
    const ids = rv?.order?.length ? rv.order : Object.keys(cg.missions || {});
    body = <div className="fs__grid">{ids.slice(0, 6).map((id, i) => { const ok = !!rv?.results?.[id]; return <div key={id} className="fs__card" style={{ animationDelay: `${i * 0.6}s`, borderColor: ok ? '#30D158' : '#d6a743' }}><Ph cls="ph" url={photoOf(players, id)} name={nameOf(id)} /><b>{up(nameOf(id))}</b><p>🕵️ {rv ? (missionText(cg.missions?.[id], nameOf) || '—') : '• • •'}</p><small style={{ color: ok ? '#30D158' : '#f6d27a' }}>{!rv ? 'ΑΝΑΜΟΝΗ ΑΠΟΚΑΛΥΨΗΣ…' : ok ? `+${MISSION_BONUS} (ΕΠΙΤΥΧΙΑ!)` : 'ΔΕΝ ΟΛΟΚΛΗΡΩΘΗΚΕ'}</small></div>; })}</div>;
  } else if (kind === 'vote') {
    const tally = cg.finalTally || [];
    const total = tally.reduce((a, [, n]) => a + n, 0) || 1;
    body = <div className="fs__lines">{tally.length ? tally.slice(0, 5).map(([id, n], i) => <div key={id} style={{ animationDelay: `${i * 0.5}s` }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : '🗳️'} {up(nameOf(id))} · {n} ΨΗΦΟΙ{cg.voteBonuses ? ' · +' + cg.voteBonuses[id] : i === 0 ? ' · +5' : i === 1 ? ' · +3' : ''}<div className="fs__bar"><i style={{ width: `${(n / total) * 100}%` }} /></div></div>) : <div>🗳️ Η ψηφοφορία της παρέας μετράει…</div>}</div>;
  }
  return (
    <div className="fs">
      <style>{CSS}{STEP_CSS}</style>
      <div className="fc__head">{head}</div>
      {body}
    </div>
  );
}

// 34.0.0 · Φωτογραφία «GRAND FINALE 3.0»: «ΜΕΓΑΛΟΣ ΤΕΛΙΚΟΣ - ΣΤΕΨΗ ΝΙΚΗΤΡΙΑΣ» — 3D τρόπαιο που γυρίζει, ΠΡΩΤΑΘΛΗΤΡΙΑ,
// ΤΕΛΙΚΟ ΣΚΟΡ με την ανάλυσή του (ίδιος υπολογισμός με την κατάταξη), πίνακας 4 θέσεων και PAPARAZZI HIGHLIGHTS σε polaroid.
const GF_CSS = `
.gf{position:absolute;inset:0;isolation:isolate;overflow:hidden;color:#fff;font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;background:radial-gradient(70% 60% at 50% 38%,#4a2a08,#1f1204 55%,#0b0602)}
.gf__h{position:absolute;left:0;right:0;top:34px;text-align:center}
.gf__h b{display:block;font-size:54px;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.03em;text-shadow:0 4px 20px rgba(0,0,0,.7)}
.gf__h small{display:block;margin-top:6px;font-size:34px;color:#fff}
.gf__stage{position:absolute;left:50%;top:190px;width:420px;height:420px;margin-left:-210px;perspective:900px}
.gf__cup{position:absolute;inset:0;display:grid;place-items:center;font-size:300px;transform-style:preserve-3d;animation:gf-spin 6s linear infinite;filter:drop-shadow(0 0 50px rgba(246,210,122,.75))}
.gf__base{position:absolute;left:90px;right:90px;bottom:-6px;height:36px;border-radius:50%;background:radial-gradient(closest-side,rgba(246,210,122,.55),transparent)}
.gf__champ{position:absolute;left:0;right:0;top:630px;text-align:center}
.gf__champ b{display:block;font-size:62px;color:var(--pg-f6d27a,#f6d27a)}
.gf__champ span{display:block;margin-top:6px;font-size:36px}
.gf__champ small{display:block;margin-top:8px;font:800 24px Arial;color:var(--pg-f6d27a,#f6d27a);opacity:.9}
.gf__tab{position:absolute;left:70px;top:230px;width:520px;padding:18px 22px;border-radius:20px;background:rgba(20,12,4,.88);border:3px solid var(--pg-d6a743,#d6a743)}
.gf__tab h4{margin:0 0 8px;text-align:center;font-size:28px;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.08em}
.gf__tr{display:grid;grid-template-columns:50px 1fr 140px;align-items:center;gap:10px;padding:12px 4px;border-top:1px solid rgba(255,255,255,.12);font-size:30px}
.gf__tr b{text-align:right;color:var(--pg-f6d27a,#f6d27a);font-variant-numeric:tabular-nums}.gf__tr.is-1{color:#ffe9a6}
.gf__pol{position:absolute;right:60px;top:220px;width:560px;height:640px}
.gf__pol h4{margin:0 0 6px;text-align:center;font-size:28px;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.08em}
.gf__pc{position:absolute;width:240px;padding:12px 12px 40px;background:#fbf7ee;box-shadow:0 14px 30px rgba(0,0,0,.6)}
.gf__pc img{display:block;width:100%;height:200px;object-fit:cover}
.gf__pc span{position:absolute;left:0;right:0;bottom:8px;text-align:center;font:800 18px Arial;color:#3a2a12}
@keyframes gf-spin{from{transform:rotateY(0)}to{transform:rotateY(360deg)}}
`;
export function scoreParts(cg, pid) {
  const s = E.statsOf(cg, pid);
  const mission = cg.missionReveal?.results?.[pid] ? MISSION_BONUS : 0;
  return { points: s.points || 0, loot: s.loot || 0, zones: (s.zones || 0) * 3, continents: E.continentsOf(cg, pid) * E.CONTINENT_POINTS, bonus: (s.bonus || 0) - mission, mission, total: E.finalScore(cg, pid) };
}
export function FinaleGrandTV({ cg, rank, players, snaps = [] }) {
  const top = rank[0];
  const shots = replay(snaps).slice(0, 4);
  const sp = top ? scoreParts(cg, top.id) : null;
  const fmt = (n) => Number(n || 0).toLocaleString('el-GR');
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  return (
    <div className="gf">
      <TvBackdrop slot="ola5_demenes_3" dim={0.55} />
      <style>{GF_CSS}</style>
      <Confetti count={80} />
      <div className="gf__h"><b>DEAL OF TEMPATIONS - GRAND FINALE 3.0</b><small>ΜΕΓΑΛΟΣ ΤΕΛΙΚΟΣ - ΣΤΕΨΗ ΝΙΚΗΤΡΙΑΣ</small></div>
      <div className="gf__stage"><div className="gf__cup" aria-hidden="true">🏆</div><div className="gf__base" /></div>
      {top && (
        <div className="gf__champ">
          <b>ΠΡΩΤΑΘΛΗΤΡΙΑ: {up(top.name)}</b>
          <span>ΤΕΛΙΚΟ ΣΚΟΡ: {fmt(top.score)} (ΠΟΝΤΟΙ + ΛΕΙΑ + ΖΩΝΕΣ ×3 + ΗΠΕΙΡΟΙ ×5 + ΜΠΟΝΟΥΣ + ΜΥΣΤΙΚΟΙ ΣΤΟΧΟΙ)</span>
          <small>{fmt(sp.points)} + {fmt(sp.loot)} + {fmt(sp.zones)} + {fmt(sp.continents)} + {fmt(sp.bonus)} + {fmt(sp.mission)} = {fmt(sp.total)}</small>
        </div>
      )}
      <div className="gf__tab">
        <h4>ΤΕΛΙΚΗ ΚΑΤΑΤΑΞΗ</h4>
        {rank.slice(0, 4).map((p, i) => <div key={p.id} className={`gf__tr${i === 0 ? ' is-1' : ''}`}><span>{['🥇', '🥈', '🥉', '4.'][i]}</span><span>{up(p.name)}</span><b>{fmt(p.score)}</b></div>)}
      </div>
      {shots.length > 0 && (
        <div className="gf__pol">
          <h4>📷 PAPARAZZI HIGHLIGHTS</h4>
          {shots.map((s, i) => (
            <div key={s.url + i} className="gf__pc" style={{ left: (i % 2) * 290 + 10, top: 50 + Math.floor(i / 2) * 290, transform: `rotate(${[-6, 5, 4, -5][i]}deg)` }}>
              <img src={s.url} alt="" /><span>{s.trial?.pid ? up(nameOf(s.trial.pid)) : 'PAPARAZZI'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
