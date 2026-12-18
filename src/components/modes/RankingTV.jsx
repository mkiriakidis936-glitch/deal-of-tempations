import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { selfieById } from '@/lib/selfies';
import { movieArt } from '@/lib/movieArt'; // 11.1.0
import * as E from '@/lib/campaignEngine';

// 8.1.0 · TV «ΒΑΘΜΟΛΟΓΙΑ & ΚΑΤΑΤΑΞΗ» (όπως η εικόνα): μετάλλιο θέσης (χρυσό/ασημί/χάλκινο), φωτογραφία, όνομα,
// «1η ΘΕΣΗ», Λεία · Token · Wanted, πόσους πόντους πήρε στην πράξη που έκλεισε και το σκορ.
const CSS = `
.rk{position:absolute;left:300px;right:300px;top:150px;bottom:130px;display:flex;flex-direction:column;align-items:center;gap:16px;color:#fff;z-index:5}
.rk h1{margin:0;font:900 76px/1 Arial;letter-spacing:2px;background:linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 60%,var(--pg-b8892b,#B8892B));-webkit-background-clip:text;background-clip:text;color:transparent}
.rk h2{margin:0 0 10px;font:600 32px Arial;letter-spacing:.12em;color:var(--pg-f7e3a8,#F7E3A8)}
.rk__rows{display:flex;flex-direction:column;gap:14px;width:100%;flex:1;justify-content:center}
.rk__r{display:flex;align-items:center;gap:26px;padding:12px 34px 12px 22px;border-radius:20px;border:2px solid rgba(255,255,255,.14);background:linear-gradient(90deg,rgba(40,30,44,.92),rgba(18,13,22,.9))}
.rk__r.m1{border-color:var(--pg-e8c26b,#E8C26B);background:linear-gradient(90deg,rgba(120,92,36,.55),rgba(30,22,16,.92));box-shadow:0 0 30px rgba(232,194,107,.3)}
.rk__r.m2{border-color:#c9ced8;background:linear-gradient(90deg,rgba(120,126,140,.45),rgba(24,26,32,.92))}
.rk__r.m3{border-color:#c8875a;background:linear-gradient(90deg,rgba(140,80,46,.45),rgba(30,18,14,.92))}
.rk__medal{width:96px;height:96px;flex:none;display:grid;place-items:center;font:900 48px Georgia,serif;color:#2a1a06;clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)}
.rk__r.m1 .rk__medal{background:linear-gradient(180deg,#fff1c4,#e8c26b 50%,#a87a22)}
.rk__r.m2 .rk__medal{background:linear-gradient(180deg,#ffffff,#c9ced8 50%,#7b8190)}
.rk__r.m3 .rk__medal{background:linear-gradient(180deg,#ffd3b0,#c8875a 50%,#7a4422)}
.rk__r.m0 .rk__medal{background:linear-gradient(180deg,#4a4452,#25212b);color:var(--pg-f7e3a8,#F7E3A8)}
.rk__id{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.rk__id b{font:900 46px Arial;letter-spacing:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rk__r.m1 .rk__id b{color:var(--pg-f7e3a8,#F7E3A8)}
.rk__pos{align-self:flex-start;padding:4px 14px;border-radius:10px;border:2px solid rgba(255,255,255,.25);font:800 24px Arial;color:rgba(255,255,255,.85)}
.rk__r.m1 .rk__pos{border-color:var(--pg-e8c26b,#E8C26B);color:var(--pg-f7e3a8,#F7E3A8)}
.rk__mid{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:320px}
.rk__chip{padding:6px 18px;border-radius:12px;border:2px solid rgba(255,255,255,.2);font:800 28px Arial;background:rgba(0,0,0,.25)}
.rk__mid small{font:600 22px Arial;letter-spacing:.06em;color:rgba(255,255,255,.7)}
.rk__sc{display:flex;flex-direction:column;align-items:flex-end;min-width:220px}
.rk__sc b{font:900 86px/1 Arial;font-variant-numeric:tabular-nums}
.rk__r.m1 .rk__sc b{color:var(--pg-f7e3a8,#F7E3A8)}
.rk__sc small{font:700 24px Arial;letter-spacing:.1em;color:rgba(255,255,255,.75)}
.rk__d{font:800 26px Arial;color:#30d158}.rk__d.neg{color:#ff6b6b}
.rk__mimg{width:72px;height:72px;object-fit:contain;flex-shrink:0}
.rk__face{position:relative;display:inline-flex;flex-shrink:0}
.rk__frame{position:absolute;inset:-22%;width:144%;height:144%;object-fit:contain;pointer-events:none}
`;
export default function RankingTV({ cg, players = [], act }) {
  const rank = E.ranking(cg, players, { final: cg.status === 'finale' || !!cg.finalLock }).slice(0, 6);
  const gained = (pid) => cg.actGain?.[pid] || 0; // πόντοι που πήρε στην πράξη που έκλεισε
  const ord = (i) => `${i + 1}η ΘΕΣΗ`;
  return (
    <StudioCanvas>
      <style>{CSS}</style>
      <StudioSet />
      <LogoPlate a="ΚΑΤΑΤΑΞΗ" b="" />
      <div className="rk">
        <h1>ΒΑΘΜΟΛΟΓΙΑ & ΚΑΤΑΤΑΞΗ</h1>
        <h2>{act ? `ΠΡΑΞΗ ${act.index + 1} · ` : ''}ΚΑΤΑΣΤΑΣΗ ΠΑΙΚΤΡΙΩΝ</h2>
        <div className="rk__rows">
          {rank.map((p, i) => {
            const st = E.statsOf(cg, p.id);
            const g = gained(p.id);
            return (
              <div key={p.id} className={`rk__r m${i < 3 ? i + 1 : 0}`}>
                {i < 3 && movieArt(`medal_${i + 1}`) ? <img className="rk__mimg" src={movieArt(`medal_${i + 1}`)} alt="" /> : <div className="rk__medal">{i + 1}</div>}
                <span className="rk__face"><Face photo={selfieById(p.id)} name={p.name} size={rank.length > 4 ? 84 : 104} />{i === 0 && act?.continent && movieArt(`frame_${act.continent}`) && <img className="rk__frame" src={movieArt(`frame_${act.continent}`)} alt="" />}</span>
                <div className="rk__id"><b>{String(p.name || '').toLocaleUpperCase('el')}</b><span className="rk__pos">{ord(i)}</span></div>
                <div className="rk__mid"><span className="rk__chip">💰 {st.loot || 0} · 🪙 {st.tokens || 0} · ★ {st.wanted || 0}</span><small>ΛΕΙΑ · TOKEN · WANTED</small></div>
                <div className="rk__sc">{g !== 0 && <span className={`rk__d${g < 0 ? ' neg' : ''}`}>{g > 0 ? '▲ +' : '▼ '}{g}</span>}<b>{p.score}</b><small>ΠΟΝΤΟΙ</small></div>
              </div>
            );
          })}
        </div>
      </div>
    </StudioCanvas>
  );
}
