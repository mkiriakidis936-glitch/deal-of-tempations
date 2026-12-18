import { lkOfferText, lkReactTitle, LK_DUR, LK_TV } from '../data/modes/lockdown.js';
import { inspectList } from './auditContent.js';
import { COLLECTIONS } from './modesContentStore.js';
const modules = import.meta.glob('../data/**/*.js', {eager:true});
export function auditLibrary() {
  const seen = new WeakSet(), results = [];
  function visit(label,data) {
    if (!data || typeof data !== 'object' || seen.has(data)) return;
    seen.add(data);
    if (Array.isArray(data)) {
      const rows = data === LK_TV.offer ? [data[0],lkOfferText(40)] : data === LK_TV.reaction ? [lkReactTitle(LK_DUR.reaction),data[1]] : data;
      results.push(...inspectList(label,rows));
      return;
    }
    if (Object.getPrototypeOf(data) !== Object.prototype) return;
    const entries = Object.entries(data);
    const items = entries.filter(([,v])=>!Array.isArray(v) && typeof v !== 'function');
    if (items.length) results.push(...inspectList(label,items.map(([name,value])=>({name,value}))));
    for (const [k,v] of entries) if (Array.isArray(v)) visit(label+' · '+k,v);
  }
  for(const c of COLLECTIONS) visit(c.label,c.arr);
  for(const [file,exports] of Object.entries(modules)) for(const [key,value] of Object.entries(exports)) {
    visit(file.split('/').pop().slice(0,-3)+' · '+key,value);
  }
  return results;
}
