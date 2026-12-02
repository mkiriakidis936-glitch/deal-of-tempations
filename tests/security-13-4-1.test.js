import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

process.env.DATABASE_URL ||= 'postgresql://u:p@127.0.0.1:1/none';
process.env.JWT_SECRET ||= 'test-secret-test-secret-test-secret-123';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const { safeReturnPath } = await import('../server/auth.js');

test('13.4.1 · Google login: επιστροφή μόνο σε διαδρομή του ίδιου site', () => {
  for (const ok of ['/', '/admin', '/play?code=AB12', '/tv#x']) assert.equal(safeReturnPath(ok), ok);
  for (const bad of ['//evil.com', '/\\evil.com', '/\\/evil.com', '/\t/evil.com', '/\n/evil.com', 'https://evil.com', 'evil.com', '', null, undefined, 42, `/${'a'.repeat(600)}`]) {
    assert.equal(safeReturnPath(bad), '/', `έπρεπε να απορριφθεί: ${JSON.stringify(bad)}`);
  }
});

test('13.4.1 · auth-callback.html απορρίπτει «\\» και κενά όπως ο server', () => {
  const html = read('../public/auth-callback.html');
  const m = html.match(/var safe = (.+);/);
  assert.ok(m, 'λείπει ο έλεγχος safe');
  const check = new Function('to', `return ${m[1]};`);
  assert.equal(check('/admin'), true);
  for (const bad of ['//evil.com', '/\\evil.com', '/\t/evil.com', 'https://evil.com']) assert.equal(check(bad), false, bad);
});

test('13.4.1 · η καταμέτρηση ακολουθεί τον κανόνα ανάγνωσης και κρύβει τις ρυθμίσεις του Admin', () => {
  const server = read('../server/entities.js');
  assert.match(server, /r\.post\('\/:entity\/count', guard\('read'\)/);
  assert.doesNotMatch(server, /guard\('count'\)/);
  assert.match(server, /req\.entity === 'AppSetting' && !isAdmin\(req\)\) \{\s*params\.push\(\[\.\.\.ADMIN_ONLY_SETTINGS\]\)/);
});

test('13.4.1 · χωρίς προεπιλεγμένο κωδικό δώρου πουθενά', () => {
  for (const file of ['../server/entities.js', '../src/components/admin/AdminLinks.jsx', '../src/components/pajama/PajamaGiftTrial.jsx']) {
    assert.doesNotMatch(read(file), /PAJAMAQUEENS/, file);
  }
  assert.match(read('../server/entities.js'), /if \(!expected \|\| !crypto\.timingSafeEqual/);
});

test('13.4.1 · όριο υποβολών και στις δηλώσεις Interest/Participation, καθαρισμός μετρητών', () => {
  const server = read('../server/entities.js');
  assert.match(server, /FORM_ENTITIES = new Set\(\[[^\]]*'Interest', 'Participation'\]\)/);
  assert.match(server, /setInterval\(sweepRateMaps, 10 \* 60_000\)\.unref\(\)/);
  for (const name of ['publicFormBuckets', 'playbackAckBuckets', 'formBuckets', 'vipFails', 'giftFails']) {
    assert.match(server, new RegExp(`rateMaps\\.push\\([^)]*\\b${name}\\b`), name);
  }
});

test('13.4.1 · τα αχρησιμοποίητα πακέτα (και οι ευπάθειές τους) έφυγαν', () => {
  const deps = JSON.parse(read('../package.json')).dependencies;
  for (const name of ['zod', 'react-quill-new', 'moment', 'recharts', 'framer-motion', '@stripe/stripe-js', '@radix-ui/react-dialog']) {
    assert.ok(!(name in deps), `${name} είναι ακόμα στο package.json`);
  }
});
