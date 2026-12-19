import React from 'react';
import { suggestShow } from '@/lib/showDesk';
import { MINI_GAMES } from '@/lib/miniGames';
import { contGameOf } from '@/data/modes/continentGames';
import { cardOf, trialOf } from '@/data/modes/campaignContent';
const label = key => {
  const [type,id] = key.split('/');
  const def = type==='mini' ? MINI_GAMES.find(x=>x.id===id) : type==='cgame' ? contGameOf(id) : type==='card' ? cardOf(id) : type==='trial' ? trialOf(id) : null;
  return def?.title||def?.name||id;
};
export default function ShowAdvice({cg,players,timer}) {
  const a=suggestShow(cg,players,timer);
  if (!a) return null;
  const games=Object.entries(cg.desk?.games||{}).sort((a,b)=>b[1]-a[1]);
  return <div style={{fontSize:14,lineHeight:1.55,marginTop:6}}>
    {a.hint && <div style={{borderLeft:'3px solid #e8c26b',paddingLeft:9}}><b>Πρόταση σκηνοθέτη</b> · {a.hint}</div>}
    <details>
      <summary style={{cursor:'pointer'}}>Ρυθμός πράξης · {a.quiet}′ χωρίς αλλαγή · {a.left==null?'Χωρίς χρονόμετρο':a.left+'′ μέχρι το φινάλε'}</summary>
      <div>Διαφορά κορυφής {a.gap} · Περισσότερη αναμονή {a.idle?.p.name} {a.idle?.mins}′</div>
      <div style={{maxHeight:125,overflow:'auto'}}>{games.map(([k,n])=><div key={k}>{label(k)} × {n}</div>)}</div>
    </details>
  </div>;
}
