import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nightSession } from '../src/lib/readiness.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('14.0.1 · Ετοιμότητα: μετρά την ενεργή συνεδρία του Admin, όχι απλώς την πιο πρόσφατη', () => {
  const s = (code, stage, at) => ({ sessionCode: code, state: { stage }, updated_date: new Date(at).toISOString() });
  const sessions = [s('NEW1', 1, 3000), s('MINE', 1, 1000), s('DONE', 3, 5000)];
  assert.equal(nightSession(sessions).sessionCode, 'NEW1');
  assert.equal(nightSession(sessions, 'mine').sessionCode, 'MINE');
  assert.equal(nightSession(sessions, 'DONE').sessionCode, 'NEW1'); // τελειωμένη → η πιο πρόσφατη ανοιχτή
});

test('14.0.1 · οπτικά: TV χωρίς περιθώριο στα modes πλήρους οθόνης, μπάρα συνεδρίας χωρίς «μπαλόνι»', () => {
  const tv = read('../src/pages/TV.jsx');
  assert.match(tv, /isNew && state\.stage !== 0 \? 'p-0'/);
  assert.match(tv, /dot-tv-fullbleed/);
  assert.match(read('../src/app.css'), /\.dot-tv-fullbleed \.dot-tv-hud \{ opacity: 0;/);
  assert.match(read('../src/pages/admin-game.css'), /max-width: 1180px\) \{ body #admin-root \.adm-sessionbar \{ border-radius: 24px !important; \}/);
  // 22.0.0 · η μπάρα συνεδρίας του παλιού Admin αντικαταστάθηκε από τη σελίδα «Απόψε» του νέου Admin
  assert.match(read('../src/components/admin2/TonightPage.jsx'), /Κωδικός βραδιάς/);
});
