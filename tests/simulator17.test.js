import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// 11.2.0 · Πλήρης πρόβα με ΟΛΑ (και τα νέα 10.x/11.x) σε κάθε τύπο βραδιάς · διορθώσεις ελέγχου.
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src');
registerHooks({ resolve(spec, ctx, next) {
  if (spec.startsWith('@/')) {
    const base = path.join(SRC, spec.slice(2));
    for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return next(pathToFileURL(c).href, ctx);
  }
  return next(spec, ctx);
} });
const {begin,plan,locate,final,campaigns}=await import('../src/simulator/engine.js');
for(const kind of [...campaigns,'tower','parallel','roulette','collapse','cards','hotel','connection','game','floor','voice','scratch','casting','review']){
 test('Simulator · '+kind,()=>{
  const rows=plan(begin(kind,4,Date.now()));
  assert.ok(rows.length>1);
  assert.equal(locate(rows,rows.at(-1).at),rows.length-1);
  assert.ok(rows.every((r,i)=>!i||r.at>rows[i-1].at));
  if(kind==='cards')assert.equal(new Set(rows.map(r=>r.s.tower.cards[0])).size,120);
  else assert.ok(final(rows.at(-1).s));
 });
}
