// Η φωτογραφία της εισαγωγής στο κινητό δεν σκεπάζει ποτέ το ΣΤΟΠ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('φωτογραφία εισαγωγής: κάτω από την μπάρα με το ΣΤΟΠ και κλείνει όταν πατηθεί ΣΤΟΠ', () => {
  const art = read('src/components/shared/ScreenArt.jsx');
  const intro = art.slice(art.indexOf('export function IntroPhoneArt'));
  const photo = Number(/fixed inset-0 z-\[(\d+)\]/.exec(intro)[1]);
  const bar = Number(/\.ui-safety-bar \{[^}]*z-index:\s*(\d+)/.exec(read('src/design/ui.css'))[1]);
  assert.ok(photo < bar, `φωτογραφία ${photo} · μπάρα ${bar}`);
  assert.match(intro, /mg\?\.stop \|\| state\?\.stopActive\) return null/);
  // Ίδιος γονέας με την μπάρα σε κάθε οθόνη: αλλιώς το z-index δεν συγκρίνεται (το .pc-shell είναι position: fixed).
  const mm = read('src/components/modes/ModeMobile.jsx');
  const bars = mm.split(/<SafetyBar /).slice(0, -1);
  assert.equal(mm.split('<IntroPhoneArt ').length - 1, 3);
  assert.match(bars[0], /<IntroPhoneArt state=\{state\} \/>\s*$/);
  assert.match(bars[1], /<IntroPhoneArt state=\{state\} \/>\s*$/);
  assert.match(mm, /<IntroPhoneArt state=\{state\} \/>\{[^}]*\}\n {6}\{act === 'campaign' && mg\.cg \? \(/);
  assert.doesNotMatch(read('src/pages/Play.jsx'), /IntroPhoneArt/);
});
