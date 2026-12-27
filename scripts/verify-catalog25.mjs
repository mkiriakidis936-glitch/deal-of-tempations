import {catalog} from '../src/library/catalog.js'
import {V21_CARDS} from '../src/data/modes/v21Cards.js'
import {nativeRef} from '../src/experience365/runtime.js'
import {WHEELS} from '../src/data/modes/movieGames.js'
import {X_GAMES} from '../src/data/modes/xGames.js'
import {TRIALS,MOVIE_CARDS} from '../src/data/modes/campaignContent.js'
import {inner} from '../src/v25/rounds.js'
import {blank,start} from '../src/experience365/engine.js'
import {advance,simulation} from '../src/experience365/runtime.js'
import {ALL_GAMES} from '../src/data/modes/continentGames.js'
const ps=Array.from({length:Number(process.argv[2]||7)},(_,i)=>({id:String.fromCharCode(97+i),name:'P'+i}))
const rows=catalog([{kind:'kick'},{kind:'film'},...[['special',X_GAMES],['deck',V21_CARDS],['game',ALL_GAMES],['trial',TRIALS],['card',MOVIE_CARDS]].flatMap(([kind,list])=>list.map(d=>({kind,d}))),...WHEELS.flatMap(w=>w.items.map(d=>({kind:'wheel',d,w})))])
let failed=0
for(const {key:ref,kind,wheel,min,maxPlayers} of rows){
 if(!nativeRef(ref)||ps.length<min||maxPlayers&&ps.length>maxPlayers)continue
 const x={id:'a',kind:kind==='trial'?'trial':'game',title:'a',ref,native:true,secret:'QA',original:{},wheel},p={...blank(),items:[x]}
 try{
 let r=advance(start(p,ps),{op:'go',player:'a',rival:'b'},null,simulation(p,ps),true),n=0
 if(kind==='trial'){r=advance(r.s,{op:'outcome',winner:'a'},null,r.session,true);n++}
 else for(const session of inner(r.s,r.session,'win')){r.session=session;n++}
 if(!n)throw Error('No rounds')
 console.log(ref,n)
 }catch(e){failed++;console.log('FAIL',ref,e.message)}
}
process.exitCode=failed?1:0
