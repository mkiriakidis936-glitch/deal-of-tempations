import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { consentPending } from '../src/lib/consent.js';
import { movieGuideStep } from '../src/lib/movieGuide.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('22.2.0 · Η Ταινία χωρίς όρια: κανένα check-in ορίων, κανένα φίλτρο', () => {
  assert.match(read('src/lib/modeKit.js'), /\['pedi_glam', 'pedi_extended', 'lockdown', 'marathon_4h', 'villa_takeover'\]\.includes\(modeId\)/);
  assert.equal(consentPending({ modeId: 'deal_movie', consentRequired: true }), false, 'και οι παλιές παρτίδες της Ταινίας');
  assert.equal(movieGuideStep({ mg: { modeId: 'deal_movie', consentRequired: true }, players: [{ id: 'a' }, { id: 'b' }] }).id, 'start');
  const ac = read('src/components/modes/ActCampaign.jsx');
  assert.match(ac, /const allowed = \(\) => true;/);
  assert.doesNotMatch(ac, /blockedBy|εκτός ορίων|MOVIE_SAFETY|consentOf/);
  assert.doesNotMatch(read('src/components/modes/MovieGamesTablet.jsx'), /profileAllows|chairOk|εντός ορίων/);
  assert.doesNotMatch(read('src/components/modes/MovieBoardTablet.jsx'), /chairOk|εκτός ορίων|εντός ορίων/);
  assert.doesNotMatch(read('src/lib/movieActions.js'), /blockedBy|profileAllows/);
  assert.doesNotMatch(read('src/lib/movieGamesEngine.js'), /LIMIT_RE|profileAllows/);
});

test('22.2.0 · Φόρμα χωρίς όρια: χωρίς Τροχούς «δεν θέλω», χωρίς δεσίματα/μάσκα, χωρίς «Τα όριά σου»', () => {
  const f = read('src/pages/ModeForm.jsx');
  assert.doesNotMatch(f, /MOVIE_LIMITS|wheelNo|chairOk|blindfoldOk|restraintLevel|Τα όριά σου|boundaries|'Όρια'/);
  assert.match(f, /\['Στοιχεία', 'Δηλώσεις'\]/);
  assert.match(f, /Υγεία, αλλεργίες/);
});

test('22.2.0 · Admin & Site χωρίς όρια · νέος Οδηγός', () => {
  const h = read('src/components/admin/AdminPlayerHistory.jsx');
  assert.doesNotMatch(h, /Όρια:|MOVIE_LIMIT_LABELS|limitsOf|δεν θέλει/);
  for (const f of ['src/data/siteContent.js', 'src/pages/PublicForms.jsx']) assert.doesNotMatch(read(f), /όρια|Όρια|όριά/, f);
  assert.doesNotMatch(read('src/components/site/SiteV2.jsx'), /Τα όριά σου|τα δικά σου όρια/);
  const g = read('src/components/admin/AdminGuide.jsx');
  for (const s of ['Το Ξεκίνημα', 'Πρόγραμμα Μαραθωνίου', 'TEN_BY_ACT', 'FORMATS[k].acts', 'Περιεχόμενο → Φωτογραφίες', 'Πιλότος']) assert.ok(g.includes(s), s);
  assert.doesNotMatch(g, /όρια|Όρια|SAFETY_RULES|λέξη ασφαλείας/);
  assert.match(read('src/pages/Admin.jsx'), /\{ id: 'guide', label: 'Οδηγός' \}/);
});
