// A frame starts with an empty document. Install the local transports before importing any application code.
export function mountDevice(frame,device){
 const w=frame.contentWindow,d=w.document;
 if(d.URL!=='about:srcdoc'||w.__sim17)return;
 const storage=()=>{
  const keys=new Map();
  return {getItem:k=>keys.get(String(k))??null,setItem:(k,v)=>keys.set(String(k),String(v)),removeItem:k=>keys.delete(String(k)),clear:()=>keys.clear(),key:i=>Array.from(keys.keys())[i]??null,get length(){return keys.size}};
 };
 for(const name of ['sessionStorage','localStorage'])Object.defineProperty(w,name,{value:storage()});
 w.sessionStorage.setItem('dotSplash',1);
 const id=device.id;
 if(id)w.localStorage.setItem('dot_player_SIM17',id);
 const DateClass=w.Date;
 w.Date=class extends DateClass{
  constructor(...a){super(...(a.length?a:[device.now()]))}
  static now(){return device.now()}
 };
 w.__sim17=device;
 w.open=()=>null;
 Object.defineProperty(w.navigator,'vibrate',{value:()=>false});
 device.inspect=()=>({
  rendered:!!d.getElementById('root')?.innerText.trim()&&!/^Φόρτωση…$/.test(d.getElementById('root').innerText.trim()),
  failedImages:[...d.images].filter(el=>el.currentSrc&&el.complete&&!el.naturalWidth).length,
  buttons:d.querySelectorAll('button:not(:disabled)').length,
  // 19.0.0 · ποιες φωτογραφίες εμφανίστηκαν πραγματικά, σε τι μέγεθος, αν κόβονται και πόσο άργησαν
  images:[...d.images].filter(el=>el.currentSrc&&el.getBoundingClientRect().width>40).map(el=>{
   const r=el.getBoundingClientRect(),fit=w.getComputedStyle(el).objectFit;
   const ratio=el.naturalWidth&&el.naturalHeight?el.naturalWidth/el.naturalHeight:0,box=r.height?r.width/r.height:0;
   const t=w.performance.getEntriesByName(el.currentSrc)[0];
   return {src:el.currentSrc,ok:el.complete&&!!el.naturalWidth,natural:el.naturalWidth+'×'+el.naturalHeight,shown:Math.round(r.width)+'×'+Math.round(r.height),
    cropped:fit==='cover'&&ratio&&box&&Math.abs(ratio-box)/box>0.08,ms:t?Math.round(t.duration):null};
  })
 });
 // 19.0.0 · Τεχνικός έλεγχος: προσωρινή αποτυχία φόρτωσης φωτογραφιών και επαναφορά
 device.breakImages=()=>{for(const el of d.images){if(!el.dataset.simSrc){el.dataset.simSrc=el.getAttribute('src')||'';el.setAttribute('src','/__sim_missing__.jpg')}}};
 device.fixImages=()=>{for(const el of d.images){if(el.dataset.simSrc!=null){el.setAttribute('src',el.dataset.simSrc);delete el.dataset.simSrc}}};
 for(const event of ['pointerdown','keydown','change','click','submit'])d.addEventListener(event,()=>device.interact(),true);
 w.fetch=async (input,opts={})=>{
  const u=new URL(input.url||input,location.origin);
  const method=opts.method||input.method||'GET';
  let data;
  try{data=JSON.parse(opts.body||'{}')}catch{data={}}
  try{
   const value=await device.request(method,u.pathname,data);
   return new w.Response(JSON.stringify(value??{}),{headers:{'Content-Type':'application/json'}});
  }catch(e){return new w.Response(JSON.stringify({error:e.message}),{status:409})}
 };
 w.addEventListener('error',e=>{
  if(e.target?.tagName==='IMG')device.note('Εικόνα εκτός σύνδεσης · '+e.target.src.slice(0,120));
  else if(e.message)device.note(e.message);
 },true);
 w.addEventListener('unhandledrejection',e=>device.note(String(e.reason)));
 d.addEventListener('click',e=>{
  const a=e.target.closest?.('a');
  if(!a||!a.href||a.getAttribute('href')?.startsWith('#'))return;
  e.preventDefault();
  const url=new URL(a.href);
  if(['/forms','/site'].includes(url.pathname))device.navigate?.(url.pathname+url.search);
 },true);
 d.addEventListener('submit',e=>e.preventDefault(),true);
 for(const l of document.querySelectorAll('link[rel=stylesheet]')){
  const link=d.createElement('link');link.rel='stylesheet';link.href=l.href;d.head.append(link);
 }
 const script=d.createElement('script');script.type='module';
 script.src=document.querySelector('script[type=module][src]').src;
 script.onerror=()=>device.note('Αποτυχία φόρτωσης εφαρμογής');
 d.body.append(script);
}
export const frameDoc='<!doctype html><html lang="el"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; form-action \'none\'; frame-src \'none\'; object-src \'none\'; worker-src \'none\'"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#100e14;color:white"><div id="root"></div></body></html>';
