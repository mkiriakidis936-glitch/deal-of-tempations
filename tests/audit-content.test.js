import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectList,normalized} from '../src/lib/auditContent.js';
import {GOLDEN_QS} from '../src/data/modes/showExtras11.js';
import {TEN_BY_ACT,ALL_GAMES} from '../src/data/modes/continentGames.js';
test('11.4 · ερωτήσεις, κωδικοί και παραπομπές πράξεων',()=>{
  assert.equal(normalized('Ήλιος'),normalized('ΗΛΙΟΣ'));
  assert.ok(inspectList('Χρυσή',GOLDEN_QS).every(x=>!x.issues.length));
  assert.ok(Object.values(TEN_BY_ACT).flat(2).every(id=>ALL_GAMES.some(g=>g.id===id)));
  assert.equal(inspectList('x',[{id:'a'},{id:'a',text:' ',secs:-1}])[1].issues.length,3);
  assert.ok(inspectList('x',[{q:'q',o:['a','b','a','c'],a:4}])[0].issues.length);
});
