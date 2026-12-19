// Preserve the whole Unicode stem so similar long filenames do not collapse into a single slot.
export const photoKey=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 .replace(/\.[a-z0-9]{2,5}$/i,'').replace(/\s*\(\d+\)$|[ _-]+(?:copy|αντιγραφο)(?:[ _-]+\d+)?$/i,'')
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function photoMatcher(entries){
 const names=new Map(),titles=new Map();
 function add(map,label,row){
  const k=photoKey(label);
  if(!k)return;
  if(!map.has(k))map.set(k,new Set());
  map.get(k).add(row);
 }
 for(const row of entries){
  if(row.need==='inactive'||['audio','video'].includes(row.kind))continue;
  for(const name of [row.filename,...(row.aliases||[])])add(names,name,row);
  add(titles,row.label,row);
 }
 return file=>{
  const k=photoKey(file);
  const hits=names.get(k)||titles.get(k);
  return hits?.size===1?[...hits][0]:null;
 };
}
