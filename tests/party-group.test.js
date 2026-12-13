import test from 'node:test';
import assert from 'node:assert/strict';
import { groupLink, groupStatus, cleanGroup, newGroup } from '../src/lib/partyGroup.js';

test('34.3 κωδικός παρέας: link και κατάσταση ανά κοπέλα', () => {
  assert.equal(cleanGroup(' dot-ab<1 '), 'DOT-AB1');
  assert.match(newGroup(), /^DOT-[A-Z2-9]{5}$/);
  assert.equal(groupLink('https://x', { group: 'DOT-1', format: 'h48', date: '' }), 'https://x/forms?group=DOT-1&format=h48');
  const rows = groupStatus([{ name: 'Μαρία', partyGroup: 'DOT-1', approved: true }, { name: 'Άλλη', partyGroup: 'DOT-2' }], 'DOT-1', ['μαρια', 'Ελένη']);
  assert.deepEqual(rows.map((r) => [r.name, r.state]), [['Μαρία', 'approved'], ['Ελένη', 'missing']]);
});
