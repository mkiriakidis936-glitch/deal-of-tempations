import React from 'react';
import * as E from '@/lib/campaignEngine';
import { villaOf, villaLight, villaProgress } from '@/lib/villa';
import { teamsOf, teamName } from '@/lib/teamGames';

// 34.0.0 · PDF #6 στην TV: φωτισμός που δένει με τη στιγμή, σκηνικό (γιρλάντα φώτων) που ανάβει σταδιακά με τις πράξεις,
// χρυσό πλαίσιο στο φινάλε, ο χώρος όπου γίνεται η δράση (📍) και τα σύμβολα των ομάδων με το ποια έχει το πάνω χέρι.
const CSS = `
.vl-tint{position:fixed;inset:0;z-index:40;pointer-events:none;mix-blend-mode:soft-light;transition:background 1.2s}
.vl-tint.is-pulse{animation:vl-pulse 2.4s ease-in-out infinite}
@keyframes vl-pulse{0%,100%{opacity:.55}50%{opacity:1}}
.vl-garland{position:fixed;left:0;right:0;top:0;height:3.2vh;z-index:41;pointer-events:none;display:flex;justify-content:space-around;align-items:flex-start}
.vl-garland i{width:.9vh;height:1.3vh;margin-top:1vh;border-radius:50% 50% 45% 45%;background:#3a2a20;transition:background .8s, box-shadow .8s}
.vl-garland i.on{background:#ffd98a;box-shadow:0 0 1.2vh #ffcf5a}
.vl-garland i.on:nth-child(3n){background:#ff8ad0;box-shadow:0 0 1.2vh #ff5fd2}
.vl-garland i.on:nth-child(4n){background:#8ae8ff;box-shadow:0 0 1.2vh #3ee6e0}
.vl-frame{position:fixed;inset:0;z-index:41;pointer-events:none;box-shadow:inset 0 0 0 .7vh #e8c26b, inset 0 0 6vh rgba(255,207,90,.45);animation:vl-pulse 3s ease-in-out infinite}
.vl-top{position:fixed;left:50%;top:3.4vh;transform:translateX(-50%);z-index:42;pointer-events:none;display:flex;gap:1vh;align-items:center;font-family:"Arial Black",Arial,sans-serif}
.vl-pill{padding:.5vh 1.4vh;border-radius:999px;background:rgba(8,6,12,.82);border:.25vh solid rgba(232,194,107,.7);color:#fff;font-size:1.7vh;white-space:nowrap}
.vl-pill.is-lead{border-color:#30D158;box-shadow:0 0 1.6vh rgba(48,209,88,.6)}
`;

export default function VillaTVLayer({ state, cg, players = [] }) {
  const v = villaOf(state);
  if (!cg) return null;
  const light = villaLight(v, cg, { night: E.isNight?.(cg) });
  const acts = E.actsOf(cg).length || 1;
  const progress = cg.status === 'finale' ? 1 : villaProgress(cg, acts);
  const bulbs = 28;
  const lit = Math.round(progress * bulbs);
  const finale = cg.status === 'finale' && v.finaleScene;
  // Ομάδες: άθροισμα ζωντανού σκορ των μελών → ποια έχει το πάνω χέρι
  const rank = E.ranking(cg, players);
  const scoreOf = (pid) => rank.find((p) => p.id === pid)?.score || 0;
  const teams = teamsOf(cg).map((t) => ({ id: t.id, score: t.pids.reduce((a, pid) => a + scoreOf(pid), 0) }));
  const lead = teams.length >= 2 ? [...teams].sort((a, b) => b.score - a.score)[0] : null;
  const leadTie = lead && teams.filter((t) => t.score === lead.score).length > 1;
  const showTeams = teams.length >= 2 && cg.status !== 'finale';
  return (
    <>
      <style>{CSS}</style>
      {light?.color && <div className={`vl-tint ${light.pulse ? 'is-pulse' : ''}`} style={{ background: `radial-gradient(ellipse at 50% 40%, rgba(${light.color},.35), rgba(${light.color},.18) 60%, rgba(${light.color},.08))` }} />}
      {v.decor && <div className="vl-garland" style={{ opacity: 0.35 + progress * 0.65 }}>{Array.from({ length: bulbs }, (_, i) => <i key={i} className={i < lit ? 'on' : ''} />)}</div>}
      {finale && <div className="vl-frame" />}
      {(v.room || showTeams) && (
        <div className="vl-top">
          {v.room && <span className="vl-pill">📍 {v.room.toLocaleUpperCase('el')}</span>}
          {showTeams && teams.map((t) => <span key={t.id} className={`vl-pill ${!leadTie && lead?.id === t.id ? 'is-lead' : ''}`}>{v.emblems[t.id] || '🛡️'} {teamName(t.id).toLocaleUpperCase('el')} · {t.score}{!leadTie && lead?.id === t.id ? ' ▲' : ''}</span>)}
        </div>
      )}
    </>
  );
}
