import test from 'node:test';
import assert from 'node:assert/strict';
import { fullAutoStep } from '../src/lib/movieFullAuto.js';
import { botAction, makeBots } from '../src/lib/rehearsalBots.js';
import { applyMovieAction } from '../src/lib/movieActions.js';
import * as E from '../src/lib/campaignEngine.js';
import * as BD from '../src/lib/movieBoardEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';
import * as GG from '../src/lib/girlsGamesEngine.js';

const seeded = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

for (const seed of [1, 7, 42]) {
  test(`15.6.0 · η πρόβα παίζει Girls' Games (ψηφίζουν οι εικονικές) και φτάνει στο φινάλε (σενάριο ${seed})`, () => {
    const rnd = seeded(seed);
    const players = makeBots([], 4, 1);
    let now = 1_000_000;
    let cg = E.initCampaign(players, { format: 'quick', now });
    let shown = { key: '', at: 0 };
    const played = new Set(); let finishedGG = 0; let votes = 0;
    for (let tick = 0; tick < 40000 && cg.status !== 'finale'; tick += 1) {
      now += 500; cg.__now = now;
      const a = botAction({ cg, players, now, rnd });
      if (a) { if (a.type === 'cg_gg') votes += 1; cg = applyMovieAction(cg, a, { players, rnd, now }).cg; } // 16.0.0 · ο ΙΔΙΟΣ κώδικας με το Tablet
      if (cg.game === 'gg' && cg.gg) { played.add(cg.gg.id); if (cg.gg.phase === 'end') finishedGG += 1; }
      const s = fullAutoStep({ cg, players, now, speed: 'fast', rnd });
      if (!s) continue;
      if (s.key !== shown.key) { shown = { key: s.key, at: now }; continue; }
      if (now - shown.at >= s.wait) { cg = s.run(cg); shown = { key: '', at: 0 }; }
    }
    assert.equal(cg.status, 'finale', 'η πρόβα κόλλησε');
    assert.ok(played.size >= 1, "δεν παίχτηκε κανένα Girls' Game");
    assert.ok(votes > 0, 'οι εικονικές δεν ψήφισαν');
    assert.ok(finishedGG > 0, "κανένα Girls' Game δεν ολοκληρώθηκε");
  });
}
