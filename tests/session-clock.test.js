import test from 'node:test';
import assert from 'node:assert/strict';
import { clockSample,olderSnapshot,syncClock,sessionNow } from '../src/lib/sessionClock.js';
test('11.5 · διόρθωση απόκλισης και χαμένη σύνδεση',async t=>{
  assert.equal(clockSample(0,3000,1234),null);
  assert.equal(clockSample(100,200,1000).offset,850);
  assert.equal(clockSample(1000,1200,900).offset,-200);
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({now:Date.now()+5000})}));
  await syncClock('',true);
  assert.ok(Math.abs(sessionNow()-Date.now()-5000)<100);
});
test('11.5 · το παλιό στιγμιότυπο δεν αντικαθιστά το νέο',()=>{
  const a={id:'a',updated_date:'2026-03-02'},b={id:'a',updated_date:'2026-03-01'};
  assert.ok(olderSnapshot(a,b));
  assert.ok(!olderSnapshot(b,a) && !olderSnapshot(a,{...b,id:'b'}));
});
