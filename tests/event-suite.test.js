import test from 'node:test';
import assert from 'node:assert/strict';
import {forEvent} from '../src/lib/intakeRoster.js';

const event = {id:'a',room_code:'DOT1'};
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
test('Η διοργάνωση ελέγχει και το ID και τον διαθέσιμο κωδικό χώρου',()=>{
  assert.deepEqual(forEvent(entries,event).map(x=>x.id),[1,9]);
  assert.deepEqual(forEvent(entries,{id:'b',room_code:'DOT1'}).map(x=>x.id),[2]);
});
test('Η παλιά αναζήτηση με κωδικό δεν τραβάει οργανωμένες βραδιές',()=>{
  assert.deepEqual(forEvent(entries,null,'DOT1').map(x=>x.id),[4,5]);
});
test('Η κενή επιλογή δείχνει μόνο αδέσμευτες συμμετοχές',()=>{
  assert.deepEqual(forEvent(entries,null).map(x=>x.id),[6]);
});

