import test from 'node:test';
import assert from 'node:assert/strict';
import * as gameContent from '../src/data/gameContent.js';
import * as pajamaContent from '../src/data/pajamaContent.js';
import { PAJAMA_TOTAL_MINUTES } from '../src/data/pajamaProgram.js';

test('τα αρχικά κείμενα των καρτών εμφανίζονται όπως τα έγραψε η διοργανώτρια', () => {
  assert.doesNotMatch(JSON.stringify(gameContent), /SAFE DIGITAL CHALLENGE/);
  assert.doesNotMatch(JSON.stringify(pajamaContent), /Safe Digital Challenge/);
});

test('Pajama Pedi-Glam seven-act program totals exactly five hours including breaks', () => {
  assert.equal(PAJAMA_TOTAL_MINUTES, 300);
});
