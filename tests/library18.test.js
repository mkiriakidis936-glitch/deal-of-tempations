import {createServer} from 'vite';
import test from 'node:test';
import assert from 'node:assert/strict';
import {collectHistory} from '../src/library/history.js';

test('Library uses dated play events and ignores rehearsal',()=>{
 const row=at=>({state:{mg:{cg:{cgamesPlayed:[{id:'tg1',at}]}}}});
 const rehearsal=row(200);
 rehearsal.state.rehearsal=true;
 const h=collectHistory(new Map(),[row(10),row(5),rehearsal,row(null)]);
 assert.deepEqual([...h],[['game:tg1',10]]);
});

test('Library entries launch independently with correct cards and wheel selections',async t=>{
const iv=globalThis.setInterval;
t.mock.method(globalThis,'setInterval',(...args)=>iv(...args).unref());
const v=await createServer({configFile:false,resolve:{alias:{'@':process.cwd()+'/src'}},server:{middlewareMode:true,hmr:false,watch:null},cacheDir:'/tmp/library18cache-'+process.pid,optimizeDeps:{noDiscovery:true},logLevel:'error'});
try{
globalThis.window={addEventListener(){},location:{search:'',pathname:'/',origin:'http://localhost'},matchMedia:()=>({matches:false})};globalThis.document={addEventListener(){},documentElement:{style:{setProperty(){}}}};
const {entries,openLibrary}=await v.ssrLoadModule('/src/library/bridge.js');
const {createStudio}=await v.ssrLoadModule('/src/simulator/studio.js');
const rows=entries({}, {}, [], []);
assert.ok(rows.length>=657);
assert.ok(rows.find(r=>r.key==='event:lock').search.includes('heels-fog'));
assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
assert.equal(rows.filter(r=>r.kind==='wheel').length,53); // 25.0.1 · +9 στάσεις 4ου Τροχού · 26.1.2 · + Δοκός
assert.equal(rows.filter(r=>r.kind==='tower').length,120);
const errors=[];
for(const count of [1,4])for(const r of rows){
try{
const s=createStudio(()=>{});
openLibrary(s,r,r.acts[0],Math.max(count,r.min||0));
if(r.key==='route:vip')assert.ok(s.row.s.cg.vip);
if(!s.snapshot)throw Error('missing');
if(r.kind==='tower'&&s.row.s.tower.cards[0]!==r.d.id)throw Error('tower mismatch')
}catch(e){errors.push([r.key,e.message])}}
assert.deepEqual(errors,[])
}finally{await v.close();delete globalThis.window;delete globalThis.document;}
});
