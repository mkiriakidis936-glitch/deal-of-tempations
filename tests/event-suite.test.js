import test from 'node:test';
import assert from 'node:assert/strict';
import {eligible} from '../src/lib/intakeRoster.js';

const entries = [
  {id:1,dotEventId:'a',roomCode:'DOT1'},
  {id:2,dotEventId:'b',roomCode:'DOT1'},
  {id:3,dotEventId:'a',roomCode:'DOT2'},
  {id:4,sessionCode:'DOT1'},
  {id:5,roomCode:'DOT1'},
  {id:6},
  {id:7,dotEventId:'a',rehearsal:true},
  {id:8,dotEventId:'a',approvalStatus:'rejected'},
  {id:9,dotEventId:'a'},
  {id:10,rejected:true},
];
test('Ενιαίο Tablet με παλιές και νέες εγγραφές',()=>{
  assert.deepEqual(eligible(entries).map(x=>x.id),[1,2,3,4,5,6,9]);
});
