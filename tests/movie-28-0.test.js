// 28.0.0 · 🌍 Η ΤΑΙΝΙΑ: 11 χάρτης · 13 φάκελος καταζητούμενης · 14 τίτλοι ιδιοκτησίας
import test from 'node:test';
import assert from 'node:assert/strict';
import { initCampaign } from '../src/lib/campaignEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';
import { dossierOf } from '../src/movie28/dossier.js';
import { titleBuy, titleVisit, titlesOf } from '../src/movie28/titles.js';
import { mapInfo, personalPath, toggleMapTv, mapOnTv } from '../src/movie28/worldmap.js';
import { MONO_BOARD } from '../src/lib/boardGames.js';

const ps = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];

test('28.0.0 · 13 · ο φάκελος γράφεται τη στιγμή του γεγονότος', () => {
  let cg = initCampaign(ps, { now: 0 });
  cg = G.issueWarrant(cg, 'a', 10, 'Δοκιμή');
  assert.equal(dossierOf(cg, 'a').active.length, 1);
  assert.equal(dossierOf(cg, 'a').active[0].reason, 'Δοκιμή');
  cg = G.clearWarrant(cg, 'a', 20);
  assert.equal(dossierOf(cg, 'a').active.length, 0);
  assert.equal(dossierOf(cg, 'a').past[0].closedAt, 20);
  cg = G.fine(cg, 'a', 30, 'points');
  assert.equal(dossierOf(cg, 'a').fines.length, 1);
  cg = G.courtVote(G.openCourt(cg, 'a', 40), 'b', 'guilty', 41);
  cg = G.closeCourt(cg, 50);
  assert.equal(dossierOf(cg, 'a').court[0].verdict, 'guilty');
  assert.equal(dossierOf(cg, 'b').all.length, 0);
});

test('28.0.0 · 14 · τίτλοι: αγορά, επισκέψεις αντιπάλων, ιστορικό', () => {
  let m = { owner: { classic: 'a' } };
  m = titleBuy(m, 'classic', 'a', 5);
  m = titleVisit(m, 'classic', 'b', 6);
  m = titleVisit(m, 'classic', 'a', 7);
  const t = titlesOf({ mono: m }, MONO_BOARD).find((x) => x.cont === 'classic');
  assert.equal(t.owner, 'a'); assert.equal(t.visits.length, 1); assert.equal(t.history.length, 1);
  assert.equal(titlesOf({}, MONO_BOARD).length, 5);
});

test('28.0.0 · 11 · χάρτης: πέντε ήπειροι, προσωπική πορεία, TV από το Tablet', () => {
  const cg = initCampaign(ps, { now: 0 });
  assert.equal(mapInfo(cg, ps).length, 5);
  assert.deepEqual(personalPath(cg, 'a').done, []);
  assert.ok(mapOnTv(toggleMapTv(cg, true)));
  assert.ok(!mapOnTv(toggleMapTv(cg, false)));
});
