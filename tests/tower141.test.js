import {test} from 'node:test';
import assert from 'node:assert/strict';
import {step,initTower,rehearsalCommand} from '../src/tower/core.js';
for(const total of [6,7,8]) test('Tower rehearsal '+total,()=>{
 let t=initTower([{id:'a'},{id:'b'},{id:'c'}],total);
 const phases=new Set();
 for(let i=0;i<100;i++){
   phases.add(t.phase);
   const cmd=rehearsalCommand(t);
   if(!cmd) break;
   const next=step(t,cmd,1000,()=>0.5);
   assert.equal(step(next,cmd),next);
   t=next;
 }
 assert.equal(t.phase,'done');
 assert.equal(t.ride,total);
 for(const p of ['fall','blackout','opening','card','closing','reception','final'])assert.ok(phases.has(p));
});
