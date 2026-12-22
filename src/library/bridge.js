import {availableScenes,buildScene} from '@/components/admin2/ScenePicker';
import {catalog} from './catalog';
import {sample} from './launch';
import {defaults} from '@/simulator/studio';
import {trialArt,cardArt,wheelPhoto,actTvArt,actPhoneArt,deckPhoto,phoneArt,tvArtOf,DG_PHOTO} from '@/lib/movieArt';
import {pictures} from '@/lib/photoShow';
import {prepare,frameIds} from '@/experience/art';
import {livePhoto} from '@/data/bachelorette';
import {applyMediaOverrides} from '@/data/brandArt';
import {applyModesContent} from '@/lib/modesContentStore';
import {byId} from '@/tower/core';

function images(row,ov){
 const {d,kind,key}=row,id=d.id,urls=new Map();
 function put(url,where){
  if(typeof url!=='string'||!url||!(/^(https?:\/\/|\/(?!\/)|data:image\/|\.\/)/i.test(url)))return;
  if(!urls.has(url))urls.set(url,new Set());
  urls.get(url).add(where);
 }
 const series=ov.photoShow;
 if(series?.enabled)for(const p of pictures(series,kind==='act'?'act:'+d.title:key))put(p.url,'Photo Studio');
 for(const tv of [false,true]){
  const art=tv?tvArtOf:phoneArt;
  const screen=tv?'TV':'Tablet / Κινητό';
  let url=art(d.photo);
  if(kind==='act')url=tv?actTvArt(d):actPhoneArt(d);
  if(kind==='trial')url=trialArt(id,tv);
  if(kind==='wheel')url=wheelPhoto(id,tv);
  if(kind==='card')url=cardArt(id,tv);
  if(kind==='deck')url=url||deckPhoto('DYN_EVENT_CARDS',id)||deckPhoto('DYN_COMBO_CARDS',id)||art(row.deckKind?.photo);
  if(kind==='tower')url=art(id);
  if(kind==='team'||kind==='box')url=art('tt_'+id)||deckPhoto('TEAM',id);
  if(kind==='mini'||kind==='party')url=art('gx_mini_'+id);
  if(kind==='event')url=art(DG_PHOTO[id==='panel'?'hpanel':id]||'gx_'+(id==='endur'?'endurance':id));
  if(row.formats?.includes('bach'))url=url||art(livePhoto({ref:id,kind:({night:'scene',bride:'card',btrial:'trial'})[kind]||kind}));
  if(kind==='factory')for(const c of row.cards)for(const u of frameIds(c,tv,0))put(u,screen);
  put(url,screen);
  for(const c of row.cards)if(c?.photo)put(art(c.photo),screen);
 }
 return [...urls].map(([url,labels])=>({url,label:[...labels].join(' · ')}));
}
export function entries(ov,modes,custom,files){
 applyMediaOverrides(ov);
 applyModesContent(modes);
 const scenes=availableScenes(),known=new Set(files?.map(f=>f.url));
 const factory=custom.filter(g=>Array.isArray(g?.cards)).map(prepare);
 return catalog(scenes,factory,ov).map(row=>{
  const photos=images(row,ov).map(p=>({...p,missing:!!files&&p.url.startsWith('/media/')&&!known.has(p.url.split('?')[0])}));
  return {...row,selection:scenes[row.index],photos};
 });
}
export function openLibrary(s,row,act,count){
 const cfg={...defaults,count}, format=act?.format||'quick',i=act?.i||0;
 if(row.route){
  const kind=row.route==='villa'?'hotel':row.route;
  s.start({...cfg,kind,libraryVip:kind==='vip'},row.kind==='factory'?row.d:undefined);
  if(row.kind==='tower'){
   const at=s.rows.findIndex(r=>r.s.tower?.cards?.includes(row.d.id));
   if(at<0||!byId[row.d.id])throw Error('Δεν βρέθηκε η κάρτα στην προσομοίωση.');
   s.go(at);
  }
  return;
 }
 let a;
 if(row.selection){
  const state=buildScene(row.index,format,i,row.selection,count);
  const c=state.mg.cg;
  if(row.kind==='game'&&c.cgame?.id!==row.d.id||row.kind==='deck'&&c.vcard?.id!==row.d.id||row.kind==='wheel'&&c.wheel?.itemId!==row.d.id)throw Error('Η επιλεγμένη σκηνή δεν άνοιξε.');
  a={kind:'scene',players:state.players,side:state,cg:c,now:Date.now()};
 }else a=sample(row,format,i,count);
 if(a.cg?.actStartedAt&&row.kind!=='act')a.cg={...a.cg,actStartedAt:a.now-8000};
 s.reset(a,[{s:a,label:row.title,at:0}],{...cfg,kind:'scene',base:a.now,libraryClock:true,mode:'manual'});
}
