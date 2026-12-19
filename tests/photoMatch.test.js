import test from 'node:test';
import assert from 'node:assert/strict';
import {photoMatcher} from '../src/lib/photoMatch.js';
test('Photo labels support Greek accents, Mac copy suffixes and original filenames',()=>{
 const row={label:'Η πρώτη πράξη',filename:'act1.jpg',aliases:['scene01.png']};
 const find=photoMatcher([row]);
 for(const s of ['Η_ΠΡΩΤΗ-ΠΡΑΞΗ (2).jpeg','Η πρώτη πράξη αντίγραφο.png','scene01.webp','ACT1.jpg'])assert.equal(find(s),row);
});
test('Do not infer ambiguous, retired or audio slots from titles',()=>{
 const find=photoMatcher([{label:'same'},{label:'same'},{label:'old',need:'inactive'},{label:'sound',kind:'audio'}]);
 for(const s of ['same.jpg','old.png','sound.jpg','x.gif'])assert.equal(find(s),null);
});
