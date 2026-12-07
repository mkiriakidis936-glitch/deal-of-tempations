import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

process.env.DATABASE_URL ||= 'postgres://test:test@127.0.0.1:5432/deal_of_temptation_test';
process.env.JWT_SECRET ||= 'test-only-secret-for-isolated-session-tests';
const { validatePlayerPatch, sanitizePublicSession } = await import('../server/entities.js');
const { NEW_MODES } = await import('../src/data/modes/modeRegistry.js');

const players = [
  { id: 'p0', name: 'Player 0', vipProfile: { boundaries: ['private'] } },
  { id: 'p1', name: 'Player 1', vipProfile: { boundaries: ['own-only'] } },
];

test('the active digital modes keep their specified durations', () => {
  assert.deepEqual(NEW_MODES.map((mode) => mode.id), ['deal_movie', 'lockdown', 'marathon_4h', 'villa_takeover', 'pedi_glam']);
  assert.deepEqual(NEW_MODES.map((mode) => mode.minutes), [2880, 60, 105, 2880, 90]);
});

test('player session response never exposes VIP profiles, and hidden roles only to their owner', () => {
  const record = { id: 'session', state: { players: players.map((p, i) => ({ ...p, role: i ? 'cop' : 'hacker' })) } };
  const fromP0 = sanitizePublicSession(record, 'p0');
  // Το κινητό δεν χρειάζεται ποτέ το VIP προφίλ — ούτε της ίδιας (δεν εκτίθεται αν κάποια διαλέξει λάθος όνομα).
  assert.equal('vipProfile' in fromP0.state.players[0], false);
  assert.equal('vipProfile' in fromP0.state.players[1], false);
  assert.equal(fromP0.state.players[0].role, 'hacker');
  assert.equal('role' in fromP0.state.players[1], false);
  assert.equal('role' in sanitizePublicSession(record).state.players[0], false);
  const forTv = sanitizePublicSession(record);
  assert.equal('vipProfile' in forTv.state.players[0], false);
  assert.equal('vipProfile' in forTv.state.players[1], false);
});

test('mobile STOP is accepted only as the validated minimal STOP patch', () => {
  const current = { players, mg: { stop: false, timer: { total: 300, endsAt: 5000, remaining: 300 }, log: [] } };
  const valid = { mg: { stop: true, stopAt: 1000, stopBy: 'p1', timer: { total: 300, endsAt: null, remaining: 299 } } };
  assert.equal(validatePlayerPatch(current, valid, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { ...current.mg, stop: true, stopAt: 1000, stopBy: 'p1' } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { stop: true, stopAt: 1000, stopBy: 'p0' } }, 'p1'), false);
});

test('mode mobile actions accept only the signed-in player and supported action payloads', () => {
  const current = { players, mg: { stop: false } };
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'board_roll', at: 1000 } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p0', type: 'board_roll', at: 1000 } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'board_route', route: 'unknown', at: 1000 } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'morning_code', code: '12A4', at: 1000 } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'beach_finale_response', value: 'done', at: 1000 } } }, 'p1'), false); // Beach Bar αφαιρέθηκε (7.5.0)
});

test('Absolute Interrogation accepts only the current player own boolean vote', () => {
  const current = {
    players,
    absoluteInterrogation: { active: true, step: 0, targetId: 'p0', questions: ['Q1'], votes: { 0: {} } },
  };
  assert.equal(validatePlayerPatch(current, {
    absoluteInterrogation: { ...current.absoluteInterrogation, votes: { 0: { p1: true } } },
  }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, {
    absoluteInterrogation: { ...current.absoluteInterrogation, votes: { 0: { p0: false, p1: true } } },
  }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, {
    absoluteInterrogation: { ...current.absoluteInterrogation, targetId: 'p1', votes: { 0: { p1: true } } },
  }, 'p1'), false);
});

test('Bailout Auction accepts only the current player own positive bid', () => {
  const current = {
    players,
    bailoutAuction: { active: true, targetId: 'p0', bids: {} },
  };
  assert.equal(validatePlayerPatch(current, {
    bailoutAuction: { ...current.bailoutAuction, bids: { p1: 25 } },
  }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, {
    bailoutAuction: { ...current.bailoutAuction, bids: { p0: 50, p1: 25 } },
  }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, {
    bailoutAuction: { ...current.bailoutAuction, bids: { p1: -1 } },
  }, 'p1'), false);
});


test('existing redacted vote maps remain writable without exposing other votes', () => {
  const current = {
    players,
    juryTrial: { votes: { p0: 'guilty', p1: 'innocent' }, question: 'Q' },
  };
  const response = sanitizePublicSession({ state: current }, 'p0');
  assert.deepEqual(response.state.juryTrial.votes, { p0: 'guilty', __redacted_0: 'innocent' });
  assert.equal(validatePlayerPatch(current, {
    juryTrial: { ...response.state.juryTrial, votes: { ...response.state.juryTrial.votes, p0: 'innocent' } },
  }, 'p0'), true);
});

test('private auction bids and interrogation votes are redacted for other players', () => {
  const record = { state: {
    players,
    bailoutAuction: { active: true, targetId: 'p0', bids: { p0: 10, p1: 25 } },
    absoluteInterrogation: { active: true, step: 0, targetId: 'p0', votes: { 0: { p0: true, p1: false } } },
  } };
  const response = sanitizePublicSession(record, 'p0');
  assert.deepEqual(response.state.bailoutAuction.bids, { p0: 10 });
  assert.deepEqual(response.state.absoluteInterrogation.votes[0], { p0: true });
});

test('database startup migration does not delete session history records', async () => {
  const db = await readFile(new URL('../server/db.js', import.meta.url), 'utf8');
  assert.doesNotMatch(db, /DELETE\s+FROM\s+records/i);
});

test('VIP invitation submission requires server-side 18+ confirmation and no difficulty field', async () => {
  const source = await readFile(new URL('../server/entities.js', import.meta.url), 'utf8');
  assert.match(source, /body\.adultConfirmed !== true/);
  assert.doesNotMatch(source, /'difficulty',\s*'unexpectedChallenge'/);
});

test('consent: η παίκτρια γράφει μόνο τη δική της καταχώρηση, μόνο πριν ξεκινήσει το παιχνίδι', () => {
  const current = { players, mg: { consentRequired: true, consent: { players: {} } } };
  const entry = { optOuts: ['touch'], confirmed: true, at: 1000 };
  assert.equal(validatePlayerPatch(current, { mg: { consent: { players: { p1: entry } } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { consent: { players: { p0: entry } } } }, 'p1'), false);     // όχι για άλλη
  assert.equal(validatePlayerPatch(current, { mg: { consent: { players: { p1: { ...entry, optOuts: ['x'] } } } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { consent: { done: true, players: { p1: entry } } } }, 'p1'), false); // όχι done
  assert.equal(validatePlayerPatch(current, { mg: { consent: { players: { p1: entry } }, stop: false } }, 'p1'), false); // μόνο consent
  const started = { players, mg: { consentRequired: true, consent: { done: true, players: {} } } };
  assert.equal(validatePlayerPatch(started, { mg: { consent: { players: { p1: entry } } } }, 'p1'), false);      // μετά την έναρξη
});

test('consent: τα όρια κάθε παίκτριας δεν φαίνονται στις υπόλοιπες ούτε στην TV', () => {
  const record = { id: 's', state: { players, mg: { consent: { players: {
    p0: { optOuts: ['touch'], confirmed: true, at: 1 }, p1: { optOuts: ['alcohol'], confirmed: true, at: 2 },
  } } } } };
  const forP1 = sanitizePublicSession(record, 'p1').state.mg.consent.players;
  assert.deepEqual(forP1.p1.optOuts, ['alcohol']);        // τα δικά της τα βλέπει
  assert.deepEqual(forP1.p0.optOuts, []);                  // της άλλης όχι
  assert.equal(forP1.p0.confirmed, true);                  // μόνο ότι επιβεβαίωσε
  const forTv = sanitizePublicSession(record).state.mg.consent.players;
  assert.deepEqual(forTv.p0.optOuts, []);
  assert.deepEqual(forTv.p1.optOuts, []);
});

test('εκπομπή: γραμματοκιβώτιο παίκτριας — μόνο έγκυρα, μόνο δικά της', async () => {
  const { validatePlayerPatch } = await import('../server/entities.js');
  const current = { players: [{ id: 'p1' }, { id: 'p2' }], loungeInbox: {} };
  const at = Date.now();
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'news', text: 'Η Μαρία έκρυψε σαγιονάρα!', at }] } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'news', text: 'x'.repeat(91), at }] } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'betray', target: 'p2', at }] } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'betray', target: 'p1', at }] } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p2: [{ type: 'news', text: 'ξένο', at }] } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'dossier', answers: ['α', 'β', 'γ'], at }] } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'hack', at }] } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'news', text: 'ok', at, extra: 1 }] } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: Array.from({ length: 11 }, (_, i) => ({ type: 'confess', text: 'x', at: at + i })) } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { loungeInbox: { p1: [{ type: 'bet', target: 'p2', at }, { type: 'confess', text: 'και αυτό', at: at + 1 }] } }, 'p1'), true);
});

test('εκπομπή: τα μυστικά κρύβονται από TV και άλλες παίκτριες', async () => {
  const { sanitizePublicSession } = await import('../server/entities.js');
  const record = { state: {
    loungeVotes: { p1: 'i1:0:truth', p2: 'i1:0:lie', p3: 'i1:0:lie' },
    loungeInbox: { p1: [{ type: 'confess', text: 'μυστικό', at: 1 }] },
    mg: { lounge: {
      anonBox: [{ text: 'μυστικό' }], dossier: { p1: ['a', 'b', 'c'], p2: ['d', 'e', 'f'] },
      dossierQ: { id: 'q1', text: 'a', owner: 'p1' }, bets: { p1: 'p2', p2: 'p1' }, betrayCard: 'p2',
      betrayals: [{ from: 'p2', to: 'p1', amount: 500 }],
    } },
  } };
  const tv = sanitizePublicSession(record).state;
  assert.deepEqual(tv.loungeTally['i1:0'], { truth: 1, lie: 2 });
  assert.equal(tv.mg.lounge.anonBox, undefined);
  assert.equal(tv.mg.lounge.dossier, undefined);
  assert.equal(tv.mg.lounge.dossierQ.owner, undefined);
  assert.equal(tv.mg.lounge.betrayCard, undefined);
  assert.deepEqual(tv.mg.lounge.betrayals, [{}]);
  assert.deepEqual(tv.loungeInbox, {});
  const p2 = sanitizePublicSession(record, 'p2').state;
  assert.equal(p2.mg.lounge.betrayCard, 'p2');
  assert.deepEqual(p2.mg.lounge.bets, { p2: 'p1' });
  assert.deepEqual(p2.mg.lounge.dossier, { p2: ['d', 'e', 'f'] });
  const revealed = sanitizePublicSession({ state: { mg: { lounge: { betrayRevealed: true, betrayals: [{ from: 'p2', to: 'p1', amount: 500 }], dossierQ: { id: 'q', owner: 'p1', revealed: true } } } } }).state;
  assert.equal(revealed.mg.lounge.betrayals[0].from, 'p2');
  assert.equal(revealed.mg.lounge.dossierQ.owner, 'p1');
});

test('εξομολογητήριο: ανώνυμες εξομολογήσεις δεν χάνονται στη συγχώνευση του server', async () => {
  const { validatePlayerPatch } = await import('../server/entities.js');
  const src = await readFile(new URL('../src/components/modes/ShowControls.jsx', import.meta.url), 'utf8');
  assert.match(src, /anonBox/);
  assert.doesNotMatch(src, /\bconfessions\b/);
  assert.equal(typeof validatePlayerPatch, 'function');
});

test('ασφάλεια: μια δημόσια φόρμα δεν μπορεί να «αυτο-εγκριθεί» ούτε να δηλώσει admin', async () => {
  const { stripAdminOnlyFields } = await import('../server/entities.js');
  const clean = stripAdminOnlyFields({ name: 'Άννα', preferredModes: ['lockdown'], approved: true, approvalStatus: 'approved', approvedAt: 'x', approvedDate: 'x', approvedBy: 'x', role: 'admin', adminNotes: 'x' });
  assert.deepEqual(clean, { name: 'Άννα', preferredModes: ['lockdown'] });
  const src = await readFile(new URL('../server/entities.js', import.meta.url), 'utf8');
  assert.match(src, /if \(!isAdmin\(req\)\) req\.body = stripAdminOnlyFields\(req\.body \|\| \{\}\);/, 'η γενική δημιουργία καθαρίζει τα πεδία έγκρισης');
  assert.match(src, /r\.post\('\/:entity\/bulk', requireAdmin/, 'η μαζική δημιουργία είναι μόνο για admin');
});

test('ασφάλεια: οι ρυθμίσεις του Admin δεν διαβάζονται δημόσια, οι δημόσιες ναι', async () => {
  const { isAdminOnlySetting } = await import('../server/entities.js');
  for (const key of ['show_casting_plan', 'digital_invitations', 'admin_site_versions', 'av_control_room_v1', 'admin_custom_scenarios', 'all_time_records', 'admin_setting_versions_modes_content']) {
    assert.equal(isAdminOnlySetting('AppSetting', { key }), true, `${key} πρέπει να είναι μόνο για admin`);
  }
  for (const key of ['media_overrides', 'site_content', 'modes_content', 'custom_board_modes', 'admin_global_design', 'event_date', 'admin_form_questions']) {
    assert.equal(isAdminOnlySetting('AppSetting', { key }), false, `${key} χρειάζεται δημόσια (TV, κινητά, Site)`);
  }
  assert.equal(isAdminOnlySetting('GameSession', { key: 'show_casting_plan' }), false);
});

test('double down from the phone works with the redacted player list but cannot touch private fields', () => {
  const current = { players: players.map((p, i) => ({ ...p, role: i ? 'cop' : 'hacker', penaltyStep: 1 })), history: [] };
  const view = sanitizePublicSession({ state: current }, 'p1').state;
  const entry = { type: 'double_down', player: 'Player 1', result: 'ποινή', timestamp: 1 };
  const patch = { players: view.players.map((p) => (p.id === 'p1' ? { ...p, penaltyStep: 2 } : p)), history: [entry] };
  assert.equal(validatePlayerPatch(current, patch, 'p1'), true);
  const roleSwap = { ...patch, players: patch.players.map((p) => (p.id === 'p1' ? { ...p, role: 'driver' } : p)) };
  assert.equal(validatePlayerPatch(current, roleSwap, 'p1'), false);
  const otherRole = { ...patch, players: patch.players.map((p) => (p.id === 'p0' ? { ...p, role: 'driver' } : p)) };
  assert.equal(validatePlayerPatch(current, otherRole, 'p1'), false);
});

test('villa takeover: phones see only their own role, clues, alliances and alerts — never the code', async () => {
  const villa = {
    sq: 6, code: '4721', roles: { p0: 'hacker', p1: 'phantom' }, clues: { p0: [0, 2] },
    alliances: [{ id: 'a1', members: ['p0', 'p1'] }, { id: 'a2', members: ['p1', 'p2'] }],
    alerts: [{ id: 'n1', to: 'all', title: 'A' }, { id: 'n2', to: 'p1', title: 'B' }],
  };
  const rec = { state: { players: [...players, { id: 'p2', name: 'Player 2' }], mg: { villa } } };
  const p0 = sanitizePublicSession(rec, 'p0').state.mg.villa;
  assert.equal(p0.code, undefined);
  assert.deepEqual(p0.myDigits, { 0: '4', 2: '2' });
  assert.deepEqual(p0.roles, { p0: 'hacker' });
  assert.deepEqual(p0.alliances.map((a) => a.id), ['a1']);
  assert.deepEqual(p0.alerts.map((a) => a.id), ['n1']);
  const tv = sanitizePublicSession(rec).state.mg.villa;
  assert.deepEqual([tv.code, tv.roles, tv.alliances.length], [undefined, {}, 0]);
  const current = { players, mg: { stop: false } };
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'villa_code', code: '4721', at: 1 } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'villa_vote', target: 'p1', at: 1 } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'villa_quiet', value: true, at: 1 } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'villa_profile', nail: 'Κόκκινο', at: 1 } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'villa_profile', footwear: 7, at: 1 } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'villa_heist', target: 'p0', at: 1 } } }, 'p1'), true);
  const withHeist = sanitizePublicSession({ state: { ...rec.state, mg: { villa: { ...villa, sockBomb: 'p0', heistLog: [{ thief: 'p1', victim: 'p0', n: 1, at: 1, night: 1 }] } } } }, 'p0').state.mg.villa;
  assert.equal(withHeist.sockBomb, undefined);
  assert.equal(withHeist.heistLog[0].thief, undefined);
});

test('villa engine: 48/72 ώρες, 4-step Round Strip, νύχτες, κλοπές, PASS χωρίς ποινή, κωδικός', async () => {
  const V = await import('../src/lib/villaEngine.js');
  const C = await import('../src/data/modes/villaContent.js');
  const ps = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}` }));
  const v = V.initVilla(ps, { rng: () => 0.3, now: 0 });
  const roles = Object.values(v.roles).filter((r) => r !== 'guest');
  assert.equal(new Set(roles).size, roles.length);
  assert.match(v.code, /^\d{4}$/);
  // Κάθε ώρα έχει τετράγωνο, και οι 4 ενδείξεις υπάρχουν μία φορά σε κάθε έκδοση.
  for (const hours of [48, 72]) {
    const board = V.boardOf({ hours });
    assert.equal(board.length, hours);
    assert.ok(board.every(Boolean), `${hours}h: λείπει τετράγωνο`);
    assert.deepEqual(board.filter((s) => s.clue !== undefined).map((s) => s.clue).sort(), [0, 1, 2, 3]);
    assert.equal(board[hours - 1].finale, 'awards');
    assert.ok(board.some((s) => s.finale === 'code'));
    assert.equal(V.phasesOf({ hours }).at(-1).to, hours);
  }
  assert.equal(V.boardOf({ hours: 72 }).filter((s) => s.heist).length, 2, '72ωρο = διπλή νύχτα');
  assert.equal(V.squareAt(49, { hours: 72 }).shift, true, 'Alliance Shift στην 49η ώρα');
  assert.equal(V.scheduledSquare(v, 3 * 3600000 + 5), 4);
  assert.equal(V.scheduledSquare(v, 99 * 3600000), 48);
  assert.equal(V.scheduledSquare({ ...v, hours: 72 }, 99 * 3600000), 72);
  // Round Strip μόνο προς τα πάνω.
  let s = V.setStrip(v, 1);
  assert.equal(s.strip, 1);
  assert.equal(V.setStrip(s, 1), s);
  s = V.setStrip(V.setStrip(V.setStrip(s, 2), 3), 4);
  assert.equal(V.footwearLevelOf(s, 'p0'), 0);
  assert.equal(C.STRIP_STEPS.length, 4);
  // Νύχτα → κλοπή (Phantom ×2) → πρωινός απολογισμός.
  let n = { ...v, hours: 72 };
  while ((n.sq || 1) < 20) n = V.advance(n);
  assert.equal(n.night, true);
  const phantom = Object.keys(n.roles).find((id) => n.roles[id] === 'phantom');
  const { villa: afterHeist, n: got } = V.logHeist(n, phantom, phantom === 'p0' ? 'p1' : 'p0');
  assert.equal(got, 2);
  let m = afterHeist;
  while ((m.sq || 1) < 25) m = V.advance(m);
  assert.equal(m.night, false);
  assert.equal(m.morningSummary.top, phantom);
  // Πόντοι, κωδικός, διαταγή, άγαλμα.
  assert.equal(V.pointsFor(V.squareAt(14, { hours: 72 }), 'pass'), 0);
  assert.ok(V.pointsFor(V.squareAt(13, { hours: 72 }), 'lose') < 0);
  assert.equal(V.tryCode(v, 'p1', v.code).ok, true);
  assert.ok(V.tryCode(v, 'p1', v.code === '0000' ? '1111' : '0000').villa.surge);
  assert.equal(V.cluesFound(V.awardClue(V.awardClue(v, 1, 'p0'), 1, 'p3')), 1);
  assert.equal(V.commandActive(V.startCommand(v, 'p0', C.VILLA_ROYAL_COMMANDS[0], 0), 5 * 60000), true);
  assert.equal(V.statueActive(V.startStatue(v, 30, 0), 31000), false);
  // Όλο το περιεχόμενο του PDF.
  assert.deepEqual([C.VILLA_QUESTIONS.length, C.VILLA_DARES.length, C.VILLA_NAIL_CARDS.length, C.VILLA_FLIRT_QUESTIONS.length, C.VILLA_COMMAND_CARDS.length, C.VILLA_HUNT_CARDS.length, C.VILLA_NIGHT_CHALLENGES.length], [20, 20, 15, 20, 15, 10, 5]);
  assert.ok(C.VILLA_DECKS.every((d) => C.deckCards(d.id).length > 0));
});

test('προσωπικός PIN: ποτέ δημόσιος, απαραίτητος για προσωπικά δεδομένα, παλιές βραδιές χωρίς PIN λειτουργούν', async () => {
  const { pinOk } = await import('../server/entities.js');
  const state = { players: [{ id: 'p0', name: 'Α', pin: '4821', role: 'cop' }, { id: 'p1', name: 'Β' }] };
  assert.equal(pinOk(state, 'p0', '4821'), true);
  assert.equal(pinOk(state, 'p0', '0000'), false);
  assert.equal(pinOk(state, 'p0', undefined), false);
  assert.equal(pinOk(state, 'p1', undefined), true, 'παλιά παίκτρια χωρίς PIN');
  assert.equal(pinOk(state, 'p9', '4821'), false);
  const own = sanitizePublicSession({ state }, 'p0').state.players[0];
  assert.equal('pin' in own, false);
  assert.equal(own.hasPin, true);
  const patch = { mg: { playerAction: { playerId: 'p0', type: 'board_roll', at: 1 } } };
  assert.equal(validatePlayerPatch({ ...state, mg: {} }, { players: sanitizePublicSession({ state }, 'p0').state.players.map((p) => ({ ...p })) , history: [{ type: 'double_down', player: 'Α', result: 'ελευθερία', timestamp: 1 }] }, 'p0'), true);
  assert.ok(patch);
});

test('9.0.0 Η Ταινία: πράξεις 4/6/9, κανόνας παπούτσι→κάλτσα, πίνακας πόντων, hogtie, tokens, τελικό σκορ', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const C = await import('../src/data/modes/campaignContent.js');
  assert.deepEqual(['quick', 'h48', 'h72'].map((f) => C.FORMATS[f].acts.length), [4, 6, 9]);
  for (const f of ['h48', 'h72']) assert.ok(C.FORMATS[f].acts.at(-1).finale && C.FORMATS[f].acts.at(-1).continent === 'villa_takeover');
  assert.equal(C.CONTINENTS.length, 5);
  const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }, { id: 'c', name: 'Γ' }];
  let cg = E.startAct(E.initCampaign(ps, { format: 'h48' }), ps);
  assert.equal(E.statsOf(cg, 'a').tokens, 1); // 23.0.0 · Πλήρης Οδηγός: 1 Token στο Ξεκίνημα
  assert.equal(E.removePiece(cg, 'a', 'sockL').ok, false, 'η κάλτσα δεν βγαίνει πριν το παπούτσι');
  cg = E.removePiece(cg, 'a', 'shoeL').cg;
  assert.equal(E.removePiece(cg, 'a', 'sockL').ok, false, '23.1.0 · πρώτα και τα δύο παπούτσια');
  cg = E.removePiece(cg, 'a', 'shoeR').cg;
  assert.equal(E.removePiece(cg, 'a', 'sockL').ok, true);
  cg = E.resolveTrial(E.startTrial(cg, 'tiptoe', 'b'), 'win');
  assert.deepEqual([E.statsOf(cg, 'b').points, E.statsOf(cg, 'b').tokens], [6, 2]);
  cg = E.startTrial(cg, 'hogtie', 'c');
  assert.equal(E.setState(cg, 'c', { hands: 'free' }).players.c.state.hands, 'hogtie', 'το hogtie κλειδώνει μέχρι απελευθέρωση');
  cg = E.resolveTrial(cg, 'lose');
  assert.deepEqual([E.statsOf(cg, 'c').points, E.statsOf(cg, 'c').wanted], [-4, 2]);
  assert.equal(E.resolveTrial(E.startTrial(cg, 'onefoot', 'c'), 'pass').players.c.points, -4, 'PASS = 0');
  assert.equal(E.resolveTrial(E.startTrial(cg, 'onefoot', 'c'), 'lose').players.c.points, -6, '23.0.0 · χωρίς −1 επιπλέον στο Wanted 2');
  assert.equal(E.statsOf(E.applyDelta(cg, 'c', { wanted: 5 }), 'c').wanted, 3, 'Wanted 0–3');
  const cash = E.spendToken(cg, 'b', 'cash');
  assert.equal(cash.ok, true);
  assert.equal(E.statsOf(cash.cg, 'b').points, 8, 'Token → +2 πόντοι');
  assert.equal(E.spendToken(cash.cg, 'b', 'cancel').ok, false, 'μέγιστο 1 Token ανά γύρο');
  cg = E.applyDelta(cg, 'b', { loot: 2, zones: 1 });
  assert.equal(E.finalScore(cg, 'b'), 6 + 2 + 3, 'Πόντοι + Λεία×1 + Ζώνη×3');
  cg = E.closeAct(cg, ps);
  assert.equal(cg.conquered[0].winner, 'b');
  assert.equal(E.undo(E.applyDelta(cg, 'a', { points: 5 })).players.a.points, cg.players.a.points);
  assert.equal(E.goNext(cg).act || 0, 0, 'πρώτα η υποχρεωτική κλήρωση + Τροχός');
  const MGE = await import('../src/lib/movieGamesEngine.js');
  const drawn = MGE.mandatoryDraw(cg, ps, { pid: 'a' });
  assert.equal(drawn.pid, 'a');
  cg = MGE.spinWheel(drawn.cg, 2, 'a', { allowedIds: ['w2_chair'], reason: 'mandatory' }).cg;
  assert.equal(cg.mandatory.pending, false);
  assert.deepEqual([cg.players.a.state.hands, cg.players.a.state.feet], ['chair', 'chair']);
  cg = E.goNext(cg);
  assert.equal(E.currentAct(cg).continent, 'arrest_heist');
  assert.equal(E.currentAct(E.jumpTo(cg, 'lockdown')).continent, 'lockdown');
});

test('9.0.0 Η Ταινία: τα κινητά δεν βλέπουν ξένες ψήφους, αναιρέσεις ή checkpoints', () => {
  const cg = { act: 0, status: 'active', players: {}, undo: [{}], checkpoints: [{}], votes: { open: true, ballots: { p0: 'Ισχύει', p1: 'Μπλόφα' } }, finalVotes: { p0: 'p1', p1: 'p0' }, risk: { p1: 'risk' } };
  const view = sanitizePublicSession({ state: { players, mg: { cg } } }, 'p0').state.mg.cg;
  assert.equal(view.undo, undefined);
  assert.equal(view.checkpoints, undefined);
  assert.equal(view.votes.ballots.p0, 'Ισχύει');
  assert.equal(view.votes.ballots.p1, undefined);
  assert.equal(view.finalVotes.p1, undefined);
  assert.equal(view.risk.p1, undefined);
  const current = { players, mg: { stop: false } };
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'cg_nail', nail: 'Κόκκινο', at: 1 } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'cg_token', use: 'steal', at: 1 } } }, 'p1'), true);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'cg_token', use: 'nuke', at: 1 } } }, 'p1'), false);
  assert.equal(validatePlayerPatch(current, { mg: { playerAction: { playerId: 'p1', type: 'cg_final', target: 'p1', at: 1 } } }, 'p1'), false);
});

test('Η Ταινία: Τροχοί, Deal or No Deal, ελευθερία και απόκρυψη κουτιών', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const G = await import('../src/lib/movieGamesEngine.js');
  const ps = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  let cg = E.initCampaign(ps, { format: 'quick', now: 1 });
  let i = 0; const rng = () => ((i += 1) % 7) / 7;
  cg = G.dondStart(cg, 'a', 'b', { rng });
  assert.equal(cg.dond.boxes.length, 16);
  cg = G.dondPick(cg, 1);
  for (let n = 2; n <= 6; n += 1) cg = G.dondOpen(cg, n).cg;
  assert.equal(cg.dond.status, 'offer_wait');
  cg = G.dondDecide(G.dondOffer(cg, 'Ελευθερία'), 'deal');
  assert.equal(cg.dond.status, 'deal');
  cg = G.dondAward(cg, true);
  assert.equal(G.isFree(cg, 'b'), true);
  assert.equal(G.spinWheel(cg, 1, 'b').item, null, 'ελεύθερη = εκτός Τροχών');
  const session = { state: { mg: { cg: { ...cg, guess: { pid: 'a', item: 'Φτερό', at: 1, until: 2, result: null } } }, players: ps } };
  const pub = sanitizePublicSession(session, 'a');
  const closed = pub.state.mg.cg.dond.boxes.filter((b) => !b.open);
  assert.ok(closed.length > 0 && closed.every((b) => b.label === undefined && b.kind === undefined));
  assert.equal(pub.state.mg.cg.guess.item, undefined);
  assert.equal(validatePlayerPatch({ players: ps, mg: {} }, { mg: { playerAction: { type: 'cg_dond', value: 'deal', playerId: 'a', at: 1 } } }, 'a'), true);
  assert.equal(validatePlayerPatch({ players: ps, mg: {} }, { mg: { playerAction: { type: 'cg_dond_box', value: 99, playerId: 'a', at: 1 } } }, 'a'), false);
});

test('Η Ταινία: χωρίς όρια (22.2.0) · το προφίλ της φόρμας μένει κρυφό από τα κινητά', async () => {
  const G = await import('../src/lib/movieGamesEngine.js');
  assert.equal(G.profileAllows, undefined);
  const profile = { shoeType: 'sneakers', health: 'x' };
  const pub = sanitizePublicSession({ state: { players: [{ id: 'a', name: 'A', movieProfile: profile }] } }, 'a');
  assert.equal('movieProfile' in pub.state.players[0], false);
});

test('Η Ταινία: μετά την ΤΕΛΕΥΤΑΙΑ ήπειρο δεν ανοίγει υποχρεωτική κλήρωση (πάει κατευθείαν στο φινάλε)', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const ps = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  let cg = E.initCampaign(ps, { format: 'quick', now: 1 });
  cg = { ...cg, act: E.actsOf(cg).length - 1 };
  cg = E.closeAct(E.startAct(cg, ps), ps);
  assert.equal(cg.status, 'finale');
  assert.equal(cg.mandatory.pending, false);
});

test('«Χωρίς PIN»: παίκτρια με pin null μπαίνει χωρίς κωδικό, με PIN χρειάζεται τον σωστό', async () => {
  const { pinOk } = await import('../server/entities.js');
  const off = { players: [{ id: 'a', name: 'Α', pin: null }] };
  assert.equal(pinOk(off, 'a', undefined), true);
  assert.equal(pinOk(off, 'a', '1234'), true);
  const on = { players: [{ id: 'a', name: 'Α', pin: '4821' }] };
  assert.equal(pinOk(on, 'a', ''), false);
  assert.equal(pinOk(on, 'a', '4821'), true);
});

test('Η Ταινία · Ταμπλό & Ζάρι: σειρά, αυτόματα τετράγωνα, εκκρεμότητα, ξαναρίχνεις, χάνεις σειρά, τέλος', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const B = await import('../src/lib/movieBoardEngine.js');
  const { BOARD_SQUARES } = await import('../src/data/modes/movieBoard.js');
  const ps = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  let cg = B.boardStart(E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps), ps, { rng: () => 0.99 });
  const first = B.turnPid(cg); const second = cg.board.order.find((id) => id !== first);
  assert.equal(B.boardRoll(cg, second, 3).ok, false, 'μόνο όποια έχει σειρά');
  let r = B.boardRoll(cg, first, 1);                     // sq01 +2 πόντοι (αυτόματο)
  cg = r.cg;
  assert.equal(r.square.kind, 'points');
  assert.equal(E.statsOf(cg, first).points, 2);
  assert.equal(cg.board.pending, null);
  assert.equal(B.turnPid(cg), second, 'αυτόματο τετράγωνο → επόμενη σειρά');
  r = B.boardRoll(cg, second, 2); cg = r.cg;              // sq02 δοκιμασία (περιμένει το Tablet)
  assert.equal(cg.board.pending.kind, 'trial');
  assert.equal(B.boardRoll(cg, first, 1).ok, false, 'όσο εκκρεμεί τετράγωνο, κανείς δεν ρίχνει');
  cg = B.boardResolve(cg);
  assert.equal(B.turnPid(cg), first);
  cg = B.boardRoll(cg, first, 8 - 1).cg;                  // 1 + 6 = sq07 (παιχνίδι) — τιμή κόβεται στο 6
  assert.equal(cg.board.pos[first], 7);
  cg = B.boardResolve(cg);
  cg = B.boardRoll(cg, second, 6).cg;                     // 2 + 6 = sq08 ένταλμα (αυτόματο, +1 Wanted)
  assert.equal(E.statsOf(cg, second).wanted, 1);
  cg = B.boardRoll(cg, first, 2).cg;                      // 7 + 2 = sq09 ξαναρίχνεις
  assert.equal(B.turnPid(cg), first, 'ξαναρίχνει η ίδια');
  cg = B.boardRoll(cg, first, 5).cg;                      // 9 + 5 = sq14 χάνεις σειρά
  assert.equal(B.turnPid(cg), second);
  cg = B.boardRoll(cg, second, 6).cg; cg = B.boardResolve(cg); // 8 + 6 = sq14 → χάνει κι αυτή· resolve ασφαλές
  const last = BOARD_SQUARES.length - 1;
  for (let i = 0; i < 20 && !cg.board.allDone; i += 1) {
    const p = B.turnPid(cg); if (!p) break;
    const res = B.boardRoll(cg, p, 6); cg = res.cg;
    if (cg.board.pending) cg = B.boardResolve(cg);
  }
  assert.equal(cg.board.allDone, true);
  assert.ok(Object.values(cg.board.pos).every((v) => v === last));
});

test('Η Ταινία · Ταμπλό: το κλείσιμο πράξης σταματά το ζάρι, και ζαριά γίνεται δεκτή μόνο σε ενεργή πράξη', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const B = await import('../src/lib/movieBoardEngine.js');
  const ps = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  let cg = B.boardStart(E.startAct(E.initCampaign(ps, { format: 'h48', now: 1 }), ps), ps);
  assert.equal(B.boardRoll({ ...cg, status: 'standby' }, B.turnPid(cg), 3).ok, false);
  assert.equal(B.boardRoll(cg, B.turnPid(cg), 3).ok, true);
  cg = E.closeAct(cg, ps);
  assert.equal(B.boardOn(cg), false);
});

test('ενέργειες κινητού: η ίδια ζαριά δεν εφαρμόζεται δεύτερη φορά, ούτε μια παλιά από ουρά', async () => {
  const { isReplayedAction, PLAYER_ACTION_STALE_MS } = await import('../server/entities.js');
  const now = 1_000_000_000;
  const state = { mg: { actionSeen: { p1: now - 1000 } } };
  assert.equal(isReplayedAction(state, { playerId: 'p1', type: 'cg_roll', at: now - 1000 }, now), true, 'ίδιο at = επανάληψη');
  assert.equal(isReplayedAction(state, { playerId: 'p1', type: 'cg_roll', at: now - 5000 }, now), true, 'παλιότερο από το τελευταίο');
  assert.equal(isReplayedAction(state, { playerId: 'p1', type: 'cg_roll', at: now - 200 }, now), false, 'νέα ζαριά περνά');
  assert.equal(isReplayedAction({}, { playerId: 'p2', type: 'cg_roll', at: now - PLAYER_ACTION_STALE_MS - 1 }, now), true, 'ξεχασμένη σε ουρά');
  assert.equal(isReplayedAction({}, { playerId: 'p2', type: 'cg_roll', at: now - 100 }, now), false);
});

test('Ενέργειες κινητού: κινητό με λάθος ρολόι δεν χάνει ενέργειες (ο έλεγχος «παλιάς» γίνεται με το δικό του ρολόι)', async () => {
  const { isReplayedAction } = await import('../server/entities.js');
  const phoneNow = Date.now() - 3 * 60 * 1000; // ρολόι κινητού 3′ πίσω
  assert.equal(isReplayedAction({}, { playerId: 'p1', type: 'cg_roll', at: phoneNow - 300 }, phoneNow), false);
  assert.equal(isReplayedAction({}, { playerId: 'p1', type: 'cg_roll', at: phoneNow - 300 }, null), false);
  assert.equal(isReplayedAction({}, { playerId: 'p1', type: 'cg_roll', at: phoneNow - 60_000 }, phoneNow), true, 'ξεχασμένη σε ουρά 60″');
});

test('12.0 · Ψεύτικα κινητά: διαλέγουν την ίδια ενέργεια που θα έκανε ένα κινητό', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const B = await import('../src/lib/movieBoardEngine.js');
  const G = await import('../src/lib/movieGamesEngine.js');
  const { nextBotAction } = await import('../src/lib/movieBots.js');
  const ps = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  let cg = B.boardStart(E.startAct(E.initCampaign(ps, { format: 'quick', now: 1 }), ps), ps);
  const t = B.turnPid(cg);
  assert.deepEqual(nextBotAction({ players: ps, mg: { cg } }, ['a', 'b']), { playerId: t, type: 'cg_roll' });
  cg = G.todStart(cg, 'a');
  assert.equal(nextBotAction({ players: ps, mg: { cg } }, ['a']).type, 'cg_tod');
  assert.equal(nextBotAction({ players: ps, stopActive: true, mg: { cg } }, ['a']), null, 'ΣΤΟΠ: τίποτα');
});

test('12.2 · Ιστορικό αλλαγών: ο server γνωρίζει ποιες ρυθμίσεις κρατά σε εκδόσεις', async () => {
  const { VERSIONED_SETTING_KEYS, isAdminOnlySetting } = await import('../server/entities.js');
  for (const k of ['media_overrides', 'site_content', 'modes_content', 'admin_form_questions']) assert.ok(VERSIONED_SETTING_KEYS.includes(k), k);
  assert.equal(isAdminOnlySetting('AppSetting', { key: 'admin_setting_versions_media_overrides' }), true, 'οι εκδόσεις δεν διαβάζονται δημόσια');
});

test('23.0.0 Φινάλε Deal or No Deal: 4 κουτιά +5/+2/−2/−4, ένα ανά παίκτρια', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const C = await import('../src/data/modes/campaignContent.js');
  assert.deepEqual(C.FINAL_BOXES, [5, 2, -2, -4]);
  const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.initCampaign(ps, { format: 'quick' });
  const before = E.finalScore(cg, 'a');
  cg = E.openFinalBox(cg, 'a', 2, () => 0);
  assert.equal(E.finalScore(cg, 'a'), before + 5);
  assert.deepEqual(cg.boxDone.a, { box: 2, val: 5 });
  cg = E.openFinalBox(cg, 'a', 3, () => 0.99);
  assert.equal(E.finalScore(cg, 'a'), before + 5, 'δεύτερο κουτί απορρίπτεται');
  cg = E.openFinalBox(cg, 'b', 1, () => 0.99);
  assert.equal(cg.boxDone.b.val, -4);
});

test('23.0.0 · Skip / Εναλλακτική Ποινή, Τελευταίο Ρίσκο με κάρτα 60″, Γρήγορο σετ ανά ήπειρο, κάρτες στο Admin', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const C = await import('../src/data/modes/campaignContent.js');
  const T = await import('../src/data/modes/tenGames.js');
  const V = await import('../src/data/modes/v21Cards.js');
  const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.initCampaign(ps, { format: 'quick' });
  const p0 = E.statsOf(cg, 'a').points;
  cg = { ...cg, trial: { id: 'x', pid: 'a', at: 1 } };
  cg = E.skipPenalty(cg, 'a', 5);
  assert.equal(E.statsOf(cg, 'a').points, p0 - C.REFUSE_PENALTY);
  assert.equal(cg.trial.done, true, 'η δοκιμασία κλείνει, η ροή δεν κολλάει');
  assert.equal(E.statsOf(E.undo(cg), 'a').points, p0, 'αναιρείται');
  // Τελευταίο Ρίσκο: κάρτα μόνο για όποια ρισκάρει, μία φορά, 60″
  cg = { ...cg, risk: { a: 'risk', b: 'lock' } };
  assert.equal(E.drawRiskCard(cg, 'b', () => 0, 1000), cg);
  cg = E.drawRiskCard(cg, 'a', () => 0, 1000);
  assert.ok(V.v21CardOf(cg.riskCard.a.id)?.kind === 'action');
  assert.equal(cg.riskCard.a.until, 1000 + 60000);
  assert.ok(!E.riskCardPool().some((c) => ['a11', 'a12'].includes(c.id)));
  // Γρήγορο σετ: κάθε παιχνίδι στην πράξη της ηπείρου του (εκτός του Παιχνιδιού 9 στο φινάλε της Βίλας)
  const acts = C.FORMATS.quick.acts.map((a) => a.continent);
  assert.deepEqual(acts, ['classic', 'arrest_heist', 'lockdown', 'villa_takeover']);
  T.TEN_BY_ACT.quick.forEach((ids, i) => ids.filter((id) => id !== 'tg9').forEach((id) => assert.equal(T.TEN_GAMES.find((g) => g.id === id).cont, acts[i], id)));
  // Admin: τίτλος/κείμενο καρτών αλλάζουν, οι κανόνες μένουν
  const before = JSON.stringify(V.v21CardOf('a1').outcomes);
  const orig = V.v21CardOf('a1').name;
  V.applyV21CardTexts([{ id: 'a1', name: 'Δοκιμή', text: 'Κείμενο' }]);
  assert.equal(V.v21CardOf('a1').name, 'Δοκιμή');
  assert.equal(JSON.stringify(V.v21CardOf('a1').outcomes), before);
  V.applyV21CardTexts([{ id: 'a1', name: orig }]);
  assert.equal(V.v21CardTextItems((c) => c.kind === 'action').length, 12);
  assert.equal(V.v21CardTextItems((c) => /^gh\d+$/.test(c.id)).length, 12);
});

test('23.0.0 · 48h & 72h: κάθε παιχνίδι στην πράξη της ηπείρου του, όλα τα 10 παίζουν· χωρίς Μπιτς Μπαρ', async () => {
  const C = await import('../src/data/modes/campaignContent.js');
  const T = await import('../src/data/modes/tenGames.js');
  const R = await import('../src/data/modes/modeRegistry.js');
  for (const f of ['h48', 'h72']) {
    const acts = C.FORMATS[f].acts.map((a) => a.continent);
    assert.equal(T.TEN_BY_ACT[f].length, acts.length, f);
    // 23.1.0 · Updates: εξαιρέσεις του PDF — 48h «ΤΟ ΤΕΛΙΚΟ ΧΤΥΠΗΜΑ» → 9 · 72h Πράξη 8 → 5C/5Δ (όχι το ίδιο 10 τρεις σερί)
    const allowed = { 'h48:5:tg9': true };
    T.TEN_BY_ACT[f].forEach((ids, i) => ids.forEach((id) => { const g = T.TEN_GAMES.find((x) => x.id === id); if (g && !allowed[`${f}:${i}:${id}`]) assert.equal(g.cont, acts[i], `${f} πράξη ${i + 1} ${id}`); }));
    assert.deepEqual(T.TEN_GAMES.map((g) => g.id).filter((id) => !T.TEN_BY_ACT[f].flat().includes(id)), [], f);
  }
  assert.deepEqual(T.TEN_BY_ACT.h48.slice(4), [['tg10'], ['tg9']]);
  assert.deepEqual(T.TEN_BY_ACT.h72.slice(6).map((x) => x.filter((id) => id === 'tg10').length), [1, 0, 1]);
  assert.equal(R.modeMeta('beach_bar'), undefined);
  assert.equal(R.isNewMode('beach_bar'), false);
});

test('23.1.0 · Updates: Token 5+ → +2, Wanted 3 → 2, ισοβαθμία με Λεία, κουμπιά καρτών, νέες κάρτες/αποστολές, παύση, MVP, προσφορά λείας', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const C = await import('../src/data/modes/campaignContent.js');
  const V = await import('../src/data/modes/v21Cards.js');
  const CG = await import('../src/lib/continentGames.js');
  const ps = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.startAct(E.initCampaign(ps, { format: 'quick' }), ps);
  cg = E.applyDelta(cg, 'a', { tokens: 4 });
  cg = E.applyDelta(cg, 'a', { tokens: 1 });
  assert.deepEqual([E.statsOf(cg, 'a').tokens, E.statsOf(cg, 'a').points], [5, 2]);
  cg = E.applyDelta(cg, 'b', { wanted: 3, points: 2 });
  cg = E.closeAct(cg, ps);
  assert.deepEqual([E.statsOf(cg, 'b').wanted, E.statsOf(cg, 'b').points], [2, 0]);
  assert.equal(cg.mvp.pid, 'a');
  cg = E.setMvpPerk(cg, 'shield', ps);
  assert.equal(E.statsOf(cg, 'a').flags.mvpPerk, 'shield');
  let t = E.applyDelta(E.applyDelta(E.initCampaign(ps, { format: 'quick' }), 'a', { points: 3 }), 'b', { points: 2, loot: 1 });
  assert.equal(E.ranking(t, ps)[0].id, 'b');
  t = E.lootOffer(t, 'b', 'a', 2);
  assert.deepEqual([E.statsOf(t, 'b').loot, E.statsOf(t, 'a').loot], [0, 1]);
  assert.equal(C.MOVIE_CARDS.filter((c) => c.opts).length, 22);
  assert.deepEqual(C.cardOf('lastrisk').opts.map((o) => o.d.bonus || 0), [0, 6, -6]);
  assert.ok(['t5', 't6', 't7'].every((id) => V.V21_CARDS.some((c) => c.id === id)));
  assert.equal(C.MOVIE_MISSIONS.length, 11);
  let g = CG.startContGame(E.startAct(E.initCampaign(ps, { format: 'quick' }), ps), 'tg1', { p: 'a' }, ps, { now: 1000 });
  g = CG.pauseGame(g, 11000);
  assert.equal(CG.secsLeft(g.cgame, 99000), CG.secsLeft(g.cgame, 11000));
  g = CG.resumeGame(g, 50000);
  assert.equal(CG.secsLeft(g.cgame, 50000), CG.secsLeft({ ...g.cgame, until: g.cgame.until - 39000 }, 11000));
});

test('23.2.0 · Ρυθμός ανά πράξη: στόχος από το «~60′» και προειδοποίηση', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const cg = { ...E.initCampaign([{ id: 'a' }, { id: 'b' }], { format: 'h48', now: 0 }), status: 'active', actStartedAt: 1 };
  assert.equal(E.actTargetMin(cg), 60, 'Πράξη 1: ~45–60′ → 60');
  assert.equal(E.actPace(cg, 1 + 30 * 60000).level, 'ok');
  assert.equal(E.actPace(cg, 1 + 62 * 60000).level, 'warn');
  assert.equal(E.actPace(cg, 1 + 80 * 60000).level, 'over');
  assert.equal(E.actTargetMin({ format: 'quick', act: 0 }), 60, 'Γρήγορο: 240/4');
});

test('23.2.0 · Σύνοψη βραδιάς: νικήτρια, MVP ανά πράξη, στιγμές', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const players = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.initCampaign(players, { format: 'quick', now: 1 });
  cg = E.applyDelta(cg, 'a', { points: 5 });
  cg = E.logLine({ ...cg, mvps: { 0: 'a' } }, '🏅 MVP Πράξης: Α');
  const R = E.movieRecap(cg, players);
  assert.equal(R.awards[0].who, 'Α');
  assert.ok(R.awards.some((x) => x.title === 'Η Πιο Πολύτιμη'));
  assert.equal(R.acts[0].mvp, 'Α');
  assert.ok(R.highlights.includes('🏅 MVP Πράξης: Α'));
});

test('23.3.0 · Upgrade 2.0 / 1α: η Αναίρεση ακυρώνει ολόκληρο το κλείσιμο πράξης', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const players = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.startAct(E.initCampaign(players, { format: 'h48', now: 1 }), players, 2);
  cg = E.applyDelta(cg, 'a', { points: 4 });
  const before = cg;
  cg = E.closeAct(cg, players, 3);
  assert.ok(cg.conquered[0] && cg.mvp?.pid === 'a');
  const u = E.undo(cg);
  assert.equal(u.conquered[0], undefined, 'η πράξη ξανανοίγει');
  assert.equal(u.mvp ?? null, before.mvp ?? null);
  assert.equal(u.status, before.status);
  assert.equal(E.statsOf(u, 'a').points, E.statsOf(before, 'a').points);
  // απλή αναίρεση πόντων: μόνο οι πόντοι
  const d = E.applyDelta(before, 'b', { points: 2 });
  assert.equal(E.undo(d).status, d.status);
  assert.equal(E.statsOf(E.undo(d), 'b').points, E.statsOf(before, 'b').points);
});

test('23.3.0 · Upgrade 2.0 / 5α: προσωπικό ιστορικό αλλαγών ανά παίκτρια (15 τελευταίες)', async () => {
  const E = await import('../src/lib/campaignEngine.js');
  const players = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.initCampaign(players, { format: 'quick', now: 1 });
  cg = E.applyDelta(cg, 'a', { points: 3, loot: 1 });
  cg = E.applyDelta(cg, 'a', { points: 0 });
  const h = E.statsOf(cg, 'a').hist;
  assert.equal(h.length, 1, 'αλλαγή χωρίς αποτέλεσμα δεν γράφεται');
  assert.equal(h[0].p, 3); assert.equal(h[0].l, 1);
  assert.equal(E.statsOf(cg, 'b').hist, undefined, 'μόνο τα δικά της');
  for (let i = 0; i < 20; i += 1) cg = E.applyDelta(cg, 'a', { points: 1 });
  assert.equal(E.statsOf(cg, 'a').hist.length, 15);
});

test('23.3.0 · Upgrade 2.0 / 6α: ζώνες Βίλας: ποια, από πότε, από ποια την πήρε', async () => {
  const CG = await import('../src/lib/continentGames.js');
  const E = await import('../src/lib/campaignEngine.js');
  const players = [{ id: 'a', name: 'Α' }, { id: 'b', name: 'Β' }];
  let cg = E.initCampaign(players, { format: 'h48', now: 1 });
  cg = CG.setZoneOwner(cg, 'Πισίνα', 'a', 100);
  cg = CG.setZoneOwner(cg, 'Πισίνα', 'b', 200);
  const s = cg.villaZoneSince['Πισίνα'];
  assert.equal(s.pid, 'b'); assert.equal(s.from, 'a'); assert.equal(s.at, 200); assert.equal(s.changes, 2);
  assert.equal(E.statsOf(cg, 'a').zones, 0); assert.equal(E.statsOf(cg, 'b').zones, 1);
});
