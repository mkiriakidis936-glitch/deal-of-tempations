import {begin,plan,final} from '../simulator/engine.js'
import {start,step,view,current} from '../experience365/engine.js'
import {advance,simulation} from '../experience365/runtime.js'
import {inner,automatic} from './rounds.js'

self.onmessage=({data:{kind,count,result,program}})=>{
 let steps=0,rejoined=0,scene='',end=false
 try{
  if(kind==='program'){
   const ps=Array.from({length:count},(_,i)=>({id:'sim'+i,name:'Π'+(i+1)}))
   let s=start(program,ps),session=simulation(program,ps)
   function doIt(a,id=null){
    const res=advance(s,a,id,session,true);s=res.s;session=res.session;steps++
    if(id){
     const projection=JSON.stringify(view(s,id))
     s=JSON.parse(JSON.stringify(s))
     if(projection!==JSON.stringify(view(s,id)))throw Error('Επανασύνδεση · άλλαξε η προβολή')
     let rejected=false
     try{step(s,a,id)}catch{rejected=true}
     if(!rejected)throw Error('Διπλή ψήφος')
     rejoined++
    }
   }
   while(s.phase!=='end'){
    const x=current(s);scene=x.title
    if(steps>100000)throw Error('Δεν ολοκληρώθηκε η διαδρομή')
    for(const frame of inner(s,session,result)){session=frame;steps++}
    doIt(...automatic(s,result))
   }
   end=true
  }else{
   const rows=plan(begin(kind,count,1700000000000),result,17,{partial:true})
   steps=rows.length;scene=rows.at(-1)?.label
   if(rows.stopped)throw Error(rows.stopped)
   end=final(rows.at(-1).s)
  }
  self.postMessage({end,scene,steps,rejoined})
 }catch(e){self.postMessage({end:false,scene,steps,rejoined,error:e.message})}
}
