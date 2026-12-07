import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../src/App.jsx');
const site = read('../src/data/siteContent.js');
const publicForms = read('../src/pages/PublicForms.jsx');

test('the unified public form route is registered and retired form routes stay removed', () => {
  assert.ok(app.includes('path="/forms"') || app.includes("path='/forms'"));
  assert.ok(app.includes('path="/portal"') || app.includes("path='/portal'"));
  for (const path of ['/invitation', '/welcome', '/pajama-form', '/pajama-invite', '/modes-form', '/intake', '/production-consent']) {
    assert.ok(!app.includes(`path="${path}"`) && !app.includes(`path='${path}'`), `Retired route is still registered: ${path}`);
  }
});

// 15.0.0 · Οι φόρμες ανοίγουν μόνο την Ταινία· οι παλιοί σύνδεσμοι ανά mode (υπάρχουν ακόμα στο αποθηκευμένο περιεχόμενο) οδηγούν σε αυτήν.
test('site form links still exist and the form opens only the Movie (old mode links redirect)', () => {
  for (const mode of ['pedi_glam', 'pedi_extended', 'lockdown', 'marathon_4h']) {
    assert.ok(site.includes(`/forms?mode=${mode}`), `Missing public form link for ${mode}`);
  }
  assert.match(publicForms, /const validMode = isPlayableMode\(selectedMode\)/);
  assert.match(publicForms, /MOVIE_CONTINENT_MODE_IDS\.includes\(rawMode\) && !isPlayableMode\(rawMode\) \? MOVIE_MODE_ID : rawMode/);
  assert.match(publicForms, /if \(isNewMode\(selectedMode\)\) return <ModeForm \/>/);
});


test('mode submissions retain Event identity and Tablet filters by that Event', () => {
  const modeForm = read('../src/pages/ModeForm.jsx');
  const setup = read('../src/components/tablet/SetupScreen.jsx');
  assert.match(modeForm, /params\.get\('eventId'\) \|\| params\.get\('dotEventId'\)/);
  assert.match(modeForm, /dotEventId \? \{ dotEventId \} : \{\}/);
  assert.match(modeForm, /roomCode \? \{ roomCode \} : \{\}/);
  assert.match(setup, /item\.dotEventId === selectedDotEventId/);
  assert.match(setup, /item\.roomCode === selectedEvent\?\.room_code/);
  assert.match(setup, /item\.sessionCode === selectedEvent\?\.room_code/);
  assert.match(setup, /PajamaIntake\.filter\(\{\}/);
});




test('Admin approves every kind of application (incl. Arrest & Heist) from the Inbox', () => {
  const inbox = read('../src/components/admin/AdminInbox.jsx');
  assert.match(inbox, /intake-approvals\/\$\{item\._entity\}/);
});




test('mobile player heartbeat is validated and visible in live Admin presence', () => {
  const server = read('../server/entities.js');
  const play = read('../src/pages/Play.jsx');
  const adminPlayers = read('../src/components/admin/AdminPlayers.jsx');
  assert.match(server, /r\.post\('\/player-presence'/);
  assert.match(server, /PLAYER_PRESENCE_TTL_MS = 45_000/);
  assert.match(server, /broadcast\('PlayerPresence'/);
  assert.match(play, /\/api\/entities\/player-presence/);
  assert.match(adminPlayers, /appApi\.entities\.PlayerPresence\.subscribe/);
  assert.match(adminPlayers, /Συνδεδεμένη/);
});





test('session switching ignores stale async responses and binds updates to their originating session', () => {
  const hook = read('../src/hooks/useGameSession.js');
  assert.match(hook, /const operationRef = useRef\(0\)/);
  assert.match(hook, /if \(operation !== operationRef\.current\) return false/);
  assert.match(hook, /const targetSessionId = sessionRef\.current\.id/);
  assert.match(hook, /GameSession\.update\(targetSessionId, payload\)/);
  assert.match(hook, /if \(updated\?\.state && sessionRef\.current\?\.id === targetSessionId\)/);
});




test('active session writes are serialized and session deletion clears subscribed screens', () => {
  const activeSession = read('../src/lib/activeSession.js');
  assert.match(activeSession, /let activeSessionWriteQueue = Promise\.resolve\(\)/);
  assert.match(activeSession, /activeSessionWriteQueue = activeSessionWriteQueue/);
  assert.match(activeSession, /event\.type === 'delete'.*onCode\(''\)/s);
  assert.match(activeSession, /toUpperCase\(\)/);
});



test('Tablet: μετράει σωστά ποιες συμπλήρωσαν φόρμα και σε ποιο mode, από όλες τις φόρμες', async () => {
  const { buildRoster, modeCounts } = await import('../src/lib/intakeRoster.js');
  const roster = buildRoster({
    player: [
      { id: 'a', name: 'Άννα', approved: true, preferredModes: ['classic', 'lockdown'] },
      { id: 'b', name: 'Βίκυ', approved: false, gameMode: 'classic' },
      { id: 'c', name: 'Γιώτα', approved: true, gameMode: 'marathon' },
      { id: 'f', name: 'Ελένη', approved: true, gameMode: 'arrest_heist' },
      { id: 'z', name: 'Ζωή', approved: true, gameMode: 'arrest_heist' },
    ],
    pajama: [
      { id: 'd', name: 'Δήμητρα', approved: true, preferredModes: ['villa_takeover'] },
      { id: 'e', name: 'άννα ', approved: true, preferredModes: ['lockdown'] },
    ],
    vip: [{ id: 'g', name: 'Ήρα', gameMode: 'marathon_4h', approvalStatus: 'rejected' }],
  });
  const by = Object.fromEntries(modeCounts(roster).map((row) => [row.id, row]));
  assert.deepEqual(by.classic.approved, ['Άννα']);
  assert.deepEqual(by.classic.pending, ['Βίκυ']);
  assert.equal(by.lockdown.approved.length, 1, 'ίδιο όνομα από δύο φόρμες μετράει μία φορά');
  assert.deepEqual(by.villa_takeover.approved, ['Δήμητρα']);
  assert.deepEqual(by.arrest_heist.approved.sort(), ['Ελένη', 'Ζωή']);
  assert.equal(by.marathon_4h.approved.length + by.marathon_4h.pending.length, 0, 'απορριφθείσα δεν μετράει');
  assert.equal(by.marathon, undefined, 'αποσυρμένο mode δεν εμφανίζεται');
});


test('7.5.0: παλιοί σύνδεσμοι δεν δείχνουν κενή σελίδα και το Promo περιέχει όλα τα ενεργά modes', async () => {
  for (const path of ['/production-consent', '/pajama-form', '/vip', '/vip-access']) assert.ok(app.includes(`'${path}'`), `λείπει ανακατεύθυνση: ${path}`);
  assert.match(app, /<Navigate to="\/site" replace \/>/);
  const promo = read('../src/pages/Promo.jsx');
  for (const id of ['classic', 'arrest_heist', 'lockdown', 'marathon_4h', 'villa_takeover']) assert.match(promo, new RegExp(`${id}:`));
});

test('8.0.0: το Site δείχνει κάθε εμπειρία μία φορά και ο αριθμός «εμπειρίες» είναι σωστός', () => {
  const src = read('../src/data/siteContent.js');
  assert.doesNotMatch(src, /SITE_EVENTS\.push/, 'κανένα mode δεν προστίθεται δεύτερη φορά');
  const list = src.slice(src.indexOf('export const SITE_EVENTS = ['), src.indexOf('];', src.indexOf('export const SITE_EVENTS = [')));
  const ids = [...list.matchAll(/id: '([a-z0-9_]+)'/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, ['movie']); // ένα προϊόν· Βραδιά & Πεντικιούρ στο LEGACY_SITE_EVENTS (δεν σβήστηκαν) // 23.0.0 · Ταινία + Βραδιά + Πιτζάμες & Πεντικιούρ· οι υπόλοιπες σελίδες στο LEGACY_SITE_EVENTS (δεν σβήστηκαν)
  assert.match(src, /export const LEGACY_SITE_EVENTS = \[/);
  assert.match(src, /tab: 'Heist Night',\n.*\n    titleLines: \['HEIST', 'NIGHT'\]/, 'ο τίτλος του Heist δεν είναι το όνομα της εφαρμογής');
});
