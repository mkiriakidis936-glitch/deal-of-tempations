import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitPreview, screenSnapshot } from '../src/lib/displayLayout.js';
test('preview preserves aspect ratio at normal and narrow sizes', () => {
  const large=fitPreview(1920,1080,960,.34); assert.equal(large.scale,.34); assert.ok(Math.abs(large.width-652.8)<1e-8); assert.ok(Math.abs(large.height-367.2)<1e-8);
  const phone=fitPreview(1920,1080,320,.34); assert.equal(phone.width,320); assert.equal(phone.height,180);
  assert.ok(Math.abs(fitPreview(390,844,100,.42).width-100)<1e-8);
});
test('invalid sizes do not produce invalid CSS',()=>{ for(const w of [0,-1,NaN,Infinity]) assert.deepEqual(fitPreview(w,100,100,.3),{scale:0,width:0,height:0}); });
test('screen snapshot distinguishes expired and future timestamps',()=>{
  const now=100000;const a={screen:'tv',seenAt:99999};const b={screen:'play',seenAt:40001};
  assert.deepEqual(screenSnapshot([a,b,{screen:'tv2',seenAt:40000},{screen:'tablet',seenAt:100001},null,{screen:'host'}],now),[a,b]);
  assert.deepEqual(screenSnapshot(null,now),[]);
});
