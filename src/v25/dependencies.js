import {edges} from '../experience365/engine.js'
import {minimum,titles,roles} from './games.js'
export function graph(library,plans,files,links){
 const known=new Set(files.map(f=>f.url)), rows=[...library], nodes=new Map(), incoming=new Map(),out=new Map(),missing=new Map()
 const add=(map,key,value)=>{if(!map.has(key))map.set(key,new Set());map.get(key).add(value)}
 const variants=new Map()
 for(const [k,url] of Object.entries(links))if(k.startsWith('original:')){
  const alt=links['summer:'+k.slice(9)]
  if(alt)add(variants,url,alt)
 }
 for(const [i,plan] of plans.entries())for(const x of plan.items){
  const cards=[...(x.cards25||[]),x.original,x.summer,...(x.choices||[])].filter(c=>c&&(c.t||c.m||c.ref||c.label||c.text))
  const photos=new Map()
  for(const c of cards)for(const [url,label] of [[c.m,'Κινητό'],[c.t,'TV']]){
   if(url)photos.set(url,{label,url,missing:url.startsWith('/media/')&&!known.has(url)})
  }
  rows.push({key:'365/'+i+'/'+x.id,scene:x,plan,index:i,title:x.title+' · '+(i?plan.title:'Τρέχον πρόγραμμα'),category:titles[x.kind]||x.kind,roles:roles[x.kind]||[x.roles],min:Math.max(minimum(x),+x.min||0),seconds:x.seconds,needs:[x.props].filter(Boolean),d:x,cards:cards.map(c=>({...c,title:c.label,id:c.ref})),photos:[...photos.values()]})
 }
 for(const r of rows)nodes.set(r.key,r)
 for(const r of rows){
  const connect=k=>{
   if(!k||k===r.key)return
   if(!nodes.has(k)){add(missing,r.key,k);return}
   add(out,r.key,k);add(incoming,k,r.key)
  }
  if(!r.scene&&r.kind!=='act'){
   for(const a of r.acts||[]){
    const k='act:'+a.format+'_'+a.i
    if(nodes.has(k)){add(out,k,r.key);add(incoming,r.key,k)}
   }
  }
  if(r.scene){
   connect(r.scene.ref)
   for(const c of r.scene.cards25||[])connect(c.ref)
   for(const dest of edges(r.plan,r.scene))if(dest!=='end')connect('365/'+r.index+'/'+dest)
   if(r.plan.box?.reveal===r.scene.id)add(incoming,r.key,'Unknown Case · '+r.plan.title)
  }
  for(const c of r.cards||[])if(nodes.has(c?.id))connect(c.id)
  for(const f of r.photos||[]){
   if(f.missing)add(missing,r.key,f.url||f.label)
   for(const alt of variants.get(f.url)||[])if(alt.startsWith('/media/')&&!known.has(alt))add(missing,r.key,alt)
  }
 }
 function impact(key){
  const visited=new Set([key])
  for(const k of visited)for(const id of incoming.get(k)||[])visited.add(id)
  visited.delete(key)
  return [...visited]
 }
 return {rows,nodes,out,missing,impact,variants}
}
