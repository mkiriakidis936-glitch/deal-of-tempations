// 25.1.0: Digital Table (ΣΤΟΠ, σωστοί πόντοι, Τροχός), ορθογραφία χωρίς ατέρμονη αλλαγή, καρτέλες εργασίας, σκηνές με κείμενο.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fixText, safeFix, setTextFixes } from '../src/lib/textFixes.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('25.1.0 · ορθογραφία: διόρθωση που περιέχει την ίδια λέξη ή κύκλος δεν εφαρμόζεται', () => {
  assert.equal(safeFix('σφηνακι', 'το σφηνακι'), false);
  assert.equal(safeFix('β', 'α', { α: 'β' }), false);
  assert.equal(safeFix('λαθως', 'λάθος'), true);
  setTextFixes({ σφηνακι: 'το σφηνακι', λαθως: 'λάθως', λάθως: 'λάθος' });
  assert.equal(fixText('ένα σφηνακι λαθως'), 'ένα σφηνακι λάθος');
  assert.equal(fixText(fixText('λαθως')), 'λάθος');
  setTextFixes({});
  assert.equal(fixText('λαθως'), 'λαθως');
});

test('25.1.0 · Digital Table: ΣΤΟΠ πάνω στο τραπέζι, κουμπιά της κάρτας μία φορά, Τροχός μετά την TV', () => {
  const t = read('src/components/modes/DigitalTable.jsx');
  assert.match(t, /onClick=\{onStop\}/);
  assert.match(t, /card\.opts/);
  assert.match(t, /cg\.card\.done \?/);
  assert.doesNotMatch(t, /cardResult|wheel\.result/);
  assert.match(t, /now >= wheelReady/);
  assert.match(read('src/components/modes/ActCampaign.jsx'), /<DigitalTable [^\n]*cardOpt=\{cardOpt\}[^\n]*onStop=/);
});

test('25.1.0 · Admin: οι Φωτογραφίες σώζουν μόνο ό,τι άλλαξε και οι καρτέλες έχουν σταθερό κλειδί', () => {
  const m = read('src/components/admin/AdminMedia.jsx');
  assert.doesNotMatch(m.slice(m.indexOf('export default function AdminMedia()')), /(?<![A-Za-z.])save\(\{ \.\.\.(ov|rest)/);
  assert.match(read('src/pages/Admin.jsx'), /key=\{`\$\{wt\.keys\[i\]\}:\$\{id\}`\}/);
});

test('25.1.0 · 365: όλες οι κάρτες μόνο με κείμενο μένουν στη λίστα', () => {
  assert.match(read('src/v25/Studio.jsx'), /\(z\.list\.length\?z\.list:\[\{\}\]\)\.map\(v=>\(\{\.\.\.v,t:src,m:src\}\)\)/);
});
