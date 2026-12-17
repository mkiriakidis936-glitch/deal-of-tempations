import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { selfieById } from '@/lib/selfies';
import * as T from '@/lib/tournament';
import { FinaleChampionTV } from '@/components/modes/FinaleCrown';
import { movieArt } from '@/lib/movieArt'; // 5.0 · φόντο τουρνουά

// 34.0.0 · PDF #5: αυτόματη παρουσίαση του Πρωταθλήματος στην TV — ζευγάρια της φάσης, αποτέλεσμα κάθε αγώνα,
// πίνακας πρωταθλήματος (ποια περνάει παρακάτω) και στέψη με το κύπελλο (ίδια σκηνή με τον Τελικό Πρωταθλήματος, εικ. 13).
const CSS = `
.tt{position:absolute;inset:0;color:#fff;font-family:"Arial Black",Arial,sans-serif}
.tt__h{position:absolute;left:60px;right:60px;top:150px;text-align:center;font-size:54px;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.04em;text-shadow:0 4px 18px rgba(0,0,0,.6)}
.tt__res{position:absolute;left:60px;right:60px;top:225px;text-align:center;font-size:40px;color:#30D158;animation:tt-in .6s ease-out both}
.tt__m{position:absolute;left:90px;width:1060px;top:300px;bottom:70px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.tt__row{display:grid;grid-template-columns:1fr 90px 1fr;align-items:center;gap:14px;animation:tt-in .6s ease-out both}
.tt__side{display:flex;align-items:center;gap:16px;padding:14px 20px;border-radius:18px;background:rgba(10,6,16,.82);border:3px solid rgba(232,194,107,.5);font-size:32px;min-width:0}
.tt__side span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tt__side.is-win{border-color:#30D158;box-shadow:0 0 30px rgba(48,209,88,.5)}.tt__side.is-out{opacity:.4}
.tt__vs{text-align:center;font-size:40px;color:var(--pg-f6d27a,#f6d27a)}
.tt__tab{position:absolute;right:80px;width:600px;top:300px;padding:20px 24px;border-radius:20px;background:rgba(10,6,16,.86);border:3px solid var(--pg-e8c26b,#E8C26B)}
.tt__tab h4{margin:0 0 10px;text-align:center;font-size:30px;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.08em}
.tt__tr{display:grid;grid-template-columns:40px 1fr 120px 70px;gap:8px;padding:8px 0;border-top:1px solid rgba(255,255,255,.1);font-size:26px}
.tt__tr.is-q{color:#9CF0B4}.tt__tr b{color:var(--pg-f6d27a,#f6d27a);text-align:right}
@keyframes tt-in{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
`;

export default function TournamentTV({ cg, players, nameOf, emblems = {} }) {
  const t = cg.tour;
  const nm = (id) => T.tourName(cg, id, nameOf, emblems);
  if (t.phase === 'done' && t.last?.type === 'champion') {
    const rank = T.tourStandings(cg).map((id) => ({ id, name: nm(id), score: t.table?.[id]?.pts || 0 }));
    return <StudioCanvas tone="gold"><FinaleChampionTV cg={cg} rank={rank} players={players} title="TOURNAMENT · ΤΕΛΙΚΟΣ ΠΡΩΤΑΘΛΗΜΑΤΟΣ · ΚΥΠΕΛΛΟ ΝΙΚΗΤΡΙΑΣ" foot="ΠΡΟΚΡΙΜΑΤΙΚΑ · ΗΜΙΤΕΛΙΚΟΙ · ΤΕΛΙΚΟΣ · ΚΥΠΕΛΛΟ" loot={false} /></StudioCanvas>;
  }
  const matches = T.tourMatches(cg).filter((m) => !m.bye);
  const res = t.last?.type === 'result' ? t.matches.find((m) => m.id === t.last.mid) : null;
  const winner = res ? (res.winner === 'a' ? res.a : res.b) : null;
  const table = T.tourTable(cg);
  const qualN = t.entrants.length >= 4 ? 4 : 2;
  const side = (m, s) => {
    const id = s === 'a' ? m.a : m.b;
    const cls = m.winner ? (m.winner === s ? 'is-win' : 'is-out') : '';
    return <div className={`tt__side ${cls}`}>{!String(id).startsWith('team:') && <Face photo={selfieById(id)} name={nm(id)} size={64} />}<span>{nm(id)}</span></div>;
  };
  return (
    <StudioCanvas tone="gold">
      <style>{CSS}</style>
      <StudioSet />
      {movieArt('tour_stage') && <div style={{ position: 'absolute', inset: 0, backgroundImage: `url("${movieArt('tour_stage')}")`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.5 }} />}
      <LogoPlate />
      <div className="tt">
        <div className="tt__h">🏆 ΠΡΩΤΑΘΛΗΜΑ · {T.TOUR_PHASES[t.phase]}</div>
        {winner && <div className="tt__res" key={t.at}>✅ ΝΙΚΗ: {String(nm(winner)).toLocaleUpperCase('el')}</div>}
        <div className="tt__m" style={t.phase === 'final' || t.phase === 'semi' ? { left: 300, width: 1320 } : undefined}>
          {matches.map((m, i) => <div key={m.id} className="tt__row" style={{ animationDelay: `${i * 0.25}s` }}>{side(m, 'a')}<div className="tt__vs">VS</div>{side(m, 'b')}</div>)}
        </div>
        {t.phase === 'qual' && (
          <div className="tt__tab">
            <h4>ΠΙΝΑΚΑΣ ΠΡΩΤΑΘΛΗΜΑΤΟΣ</h4>
            {table.slice(0, 8).map((r, i) => <div key={r.id} className={`tt__tr ${i < qualN ? 'is-q' : ''}`}><span>{i + 1}.</span><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nm(r.id)}{i < qualN ? ' ✓' : ''}</span><span>{r.w}Ν {r.l}Η</span><b>{r.pts}</b></div>)}
          </div>
        )}
      </div>
    </StudioCanvas>
  );
}

// 34.0.0 · Φωτογραφία /tv2: «TOURNAMENT MODE - ΠΡΩΤΑΘΛΗΜΑ» σε ταμπλό (bracket):
// αριστερά τα ζευγάρια των προκριματικών με σκορ → ΗΜΙΤΕΛΙΚΟΣ → ΤΕΛΙΚΟΣ / κύπελλο.
const BR_CSS = `
.br__img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px;margin-bottom:10px;border:2px solid rgba(246,210,122,.5)}
.br{position:absolute;inset:0;display:flex;flex-direction:column;padding:2.2vh 2vw;color:#fff;font-family:"Arial Black",Arial,sans-serif;
  background:radial-gradient(70% 60% at 50% 40%,#2a1640,#0a0614 80%)}
.br__h{text-align:center;font-size:4.4vh;color:var(--pg-f6d27a,#f6d27a);letter-spacing:.05em;text-shadow:0 .4vh 2vh rgba(0,0,0,.6)}
.br__s{text-align:center;font-size:2vh;opacity:.75;margin-bottom:1.6vh}
.br__cols{flex:1;display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:2.4vw;min-height:0}
.br__col{display:flex;flex-direction:column;justify-content:space-around;gap:1.4vh;min-height:0}
.br__col h5{margin:0;text-align:center;font-size:2.2vh;color:var(--pg-5ce1e6,#5ce1e6);letter-spacing:.1em}
.br__m{position:relative;border-radius:1.2vh;overflow:hidden;border:.3vh solid rgba(232,194,107,.55);background:rgba(10,6,16,.85)}
.br__m::after{content:"";position:absolute;right:-2.4vw;top:50%;width:2.4vw;border-top:.3vh solid rgba(232,194,107,.55)}
.br__col:last-child .br__m::after{display:none}
.br__r{display:grid;grid-template-columns:1fr auto;gap:1vw;align-items:center;padding:.8vh 1vw;font-size:2.2vh}
.br__r+.br__r{border-top:1px solid rgba(255,255,255,.12)}
.br__r span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.br__r b{color:var(--pg-f6d27a,#f6d27a);font-variant-numeric:tabular-nums}
.br__r.is-win{background:rgba(48,209,88,.18)}.br__r.is-win span{color:#9CF0B4}.br__r.is-out{opacity:.45}
.br__tbd{opacity:.45;font-size:2vh;text-align:center;padding:1.4vh}
.br__cup{text-align:center;font-size:9vh;line-height:1}
.br__champ{text-align:center;font-size:2.8vh;color:var(--pg-f6d27a,#f6d27a)}
`;
export function TournamentBracket({ cg, nameOf, emblems = {} }) {
  const t = cg?.tour;
  if (!t) return null;
  const nm = (id) => (id ? T.tourName(cg, id, nameOf, emblems) : '—');
  const qual = t.matches.filter((m) => m.phase === 'qual' && !m.bye);
  const lastRound = Math.max(0, ...qual.map((m) => m.round));
  const shownQual = qual.filter((m) => m.round === lastRound);
  const semis = t.matches.filter((m) => m.phase === 'semi');
  const fin = t.matches.find((m) => m.phase === 'final');
  const Match = ({ m }) => (
    <div className="br__m">
      {['a', 'b'].map((s) => {
        const id = s === 'a' ? m.a : m.b;
        const cls = m.winner ? (m.winner === s ? 'is-win' : 'is-out') : '';
        const sc = s === 'a' ? m.sa : m.sb;
        return <div key={s} className={`br__r ${cls}`}><span>{nm(id)}</span><b>{sc != null ? sc : m.winner ? (m.winner === s ? '✓' : '') : ''}</b></div>;
      })}
    </div>
  );
  const Tbd = ({ n }) => Array.from({ length: n }, (_, i) => <div key={i} className="br__m"><div className="br__tbd">ΑΝΑΜΟΝΗ</div></div>);
  const champ = t.phase === 'done' ? t.champion : null;
  return (
    <div className="br">
      <style>{BR_CSS}</style>
      <div className="br__h">TOURNAMENT MODE - ΠΡΩΤΑΘΛΗΜΑ</div>
      <div className="br__s">DEAL OF TEMPATIONS · {T.TOUR_PHASES[t.phase]}{lastRound > 0 ? ` · ΓΥΡΟΣ ${lastRound}` : ''}</div>
      <div className="br__cols">
        {/* 6.2.0 · φωτογραφία ανά γύρο (tour_r1/2/3) πάνω από κάθε στήλη */}
        <div className="br__col">{movieArt('tour_r1') && <img className="br__img" src={movieArt('tour_r1')} alt="" />}<h5>{T.TOUR_PHASES.qual}</h5>{shownQual.length ? shownQual.map((m) => <Match key={m.id} m={m} />) : <Tbd n={2} />}</div>
        <div className="br__col">{movieArt('tour_r2') && <img className="br__img" src={movieArt('tour_r2')} alt="" />}<h5>ΗΜΙΤΕΛΙΚΟΣ</h5>{semis.length ? semis.map((m) => <Match key={m.id} m={m} />) : <Tbd n={2} />}</div>
        <div className="br__col">
          {movieArt('tour_r3') && <img className="br__img" src={movieArt('tour_r3')} alt="" />}
          <h5>ΤΕΛΙΚΟΣ</h5>
          {fin ? <Match m={fin} /> : <Tbd n={1} />}
          <div><div className="br__cup" aria-hidden="true">🏆</div><div className="br__champ">{champ ? `ΠΡΩΤΑΘΛΗΤΡΙΑ: ${nm(champ)}` : 'ΚΥΠΕΛΛΟ ΝΙΚΗΤΡΙΑΣ'}</div></div>
        </div>
      </div>
    </div>
  );
}
