import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GIRLS_GAMES } from '../src/data/modes/girlsGames.js';
import * as GG from '../src/lib/girlsGamesEngine.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const players = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

test("15.5.0 · 4 Girls' Games, 3 γύροι × 4 κάρτες, με τίτλο νικήτριας (PDF)", () => {
  assert.deepEqual(GIRLS_GAMES.map((g) => g.winnerTitle), ['ΒΑΣΙΛΙΣΣΑ ΤΟΥ ΓΚΛΑΜ', 'Η ΕΙΔΙΚΟΣ ΣΤΙΣ ΣΧΕΣΕΙΣ', 'ΤΑ ΚΟΡΙΤΣΙΑ ΞΕΡΟΥΝ ΚΑΛΥΤΕΡΑ', 'ΠΡΩΤΑΘΛΗΤΡΙΑ ΤΗΣ ΒΡΑΔΙΑΣ']);
  for (const g of GIRLS_GAMES) { assert.equal(g.rounds.length, 3); for (const r of g.rounds) assert.equal(r.cards.length, 4); }
  assert.deepEqual(GIRLS_GAMES.find((g) => g.id === 'gnc').specials.map((s) => s.id), ['double', 'group', 'steal', 'wild']);
});

test('15.5.0 · Red/Green: +2 στην πλειοψηφία, ισοψηφία +1 σε όλες', () => {
  let cg = GG.ggStart({}, 'redgreen', { players });
  cg = GG.ggOpenVote(cg);
  cg = GG.ggVote(cg, 'a', 'red'); cg = GG.ggVote(cg, 'b', 'red'); cg = GG.ggVote(cg, 'c', 'green');
  cg = GG.ggReveal(cg);
  assert.deepEqual(cg.gg.scores, { a: 2, b: 2, c: 0 });
  cg = GG.ggOpenVote(GG.ggNext(cg));
  cg = GG.ggVote(GG.ggVote(cg, 'a', 'red'), 'b', 'green');
  cg = GG.ggReveal(cg);
  assert.deepEqual(cg.gg.scores, { a: 3, b: 3, c: 0 });
});

test('15.5.0 · Glam: οι άλλες βαθμολογούν (όχι η ίδια), άθροισμα μέσων όρων 3 κριτηρίων', () => {
  let cg = GG.ggOpenVote(GG.ggStart({}, 'glam', { players }));
  const perf = cg.gg.performer;
  const blocked = GG.ggVote(cg, perf, { c: 5, s: 5, p: 5 });
  assert.equal(blocked.gg.ballots[perf], undefined);
  for (const id of ['a', 'b', 'c'].filter((x) => x !== perf)) cg = GG.ggVote(cg, id, { c: 4, s: 3, p: 5 });
  cg = GG.ggReveal(cg);
  assert.equal(cg.gg.scores[perf], 12);
});

test('15.5.0 · Girls Night: Διπλοί Πόντοι διπλασιάζει την επόμενη, τέλος με νικήτρια ή ισοπαλία', () => {
  let cg = GG.ggSpecial(GG.ggStart({}, 'gnc', { players }), 'double');
  cg = GG.ggOpenVote(cg);
  cg = GG.ggVote(GG.ggVote(cg, 'a', 'c'), 'b', 'c');
  cg = GG.ggReveal(cg);
  assert.equal(cg.gg.scores.c, 2);
  assert.equal(GG.ggFinish(cg).gg.winner, 'c');
  let r = GG.ggStart({}, 'truth', { players, mode: 'round', round: 1 });
  for (let i = 0; i < 4; i += 1) r = GG.ggNext(r);
  assert.equal(r.gg.phase, 'end', 'μεμονωμένος γύρος = 4 κάρτες');
});

test("15.5.0 · μέσα στην Ταινία: Tablet, TV, κινητό, ψήφοι", () => {
  assert.match(read('../src/data/modes/movieGames.js'), /id: 'gg', no: 5/);
  assert.match(read('../src/components/modes/MovieGamesTablet.jsx'), /<GirlsGamesTablet/);
  assert.match(read('../src/components/modes/MovieShowTV.jsx'), /<GirlsGamesTV/);
  assert.match(read('../src/components/modes/MovieShowMobile.jsx'), /<GirlsGamesMobile/);
  assert.match(read('../src/lib/movieActions.js'), /a\.type === 'cg_gg' && c\.game === 'gg'/); // 16.0.0 · κοινή συνάρτηση Tablet & τεστ
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /applyMovieAction\(mg\.cg, a/);
});

test('15.7.0 · Κλέψε έναν πόντο: μόνο η ΜΙΑ νικήτρια της κάρτας παίρνει 1 πόντο από όποια διαλέξει', async () => {
  let cg = GG.ggSpecial(GG.ggStart({}, 'gnc', { players }), 'steal');
  cg = GG.ggAward(cg, 'a', 3); cg = GG.ggAward(cg, 'b', 2);
  cg = GG.ggOpenVote(cg);
  cg = GG.ggVote(GG.ggVote(cg, 'a', 'c'), 'b', 'c');
  cg = GG.ggReveal(cg);
  assert.equal(GG.ggStealWinner(cg.gg), 'c');
  assert.equal(GG.ggStealTarget(cg.gg), 'a');
  cg = GG.ggSteal(cg, 'a');
  assert.deepEqual(cg.gg.scores, { a: 2, b: 2, c: 2 });
  assert.equal(GG.ggSteal(cg, 'b').gg.scores.b, 2, 'μία φορά μόνο');
  assert.equal(GG.ggNext(cg).gg.special, null);
});

test('15.7.0 · ψεύτικα κινητά του Admin ψηφίζουν στα Girls Games', async () => {
  const { nextBotAction } = await import('../src/lib/movieBots.js');
  const cg = GG.ggOpenVote(GG.ggStart({}, 'redgreen', { players }));
  const a = nextBotAction({ mg: { cg }, players }, ['a', 'b']);
  assert.equal(a.type, 'cg_gg');
  assert.ok(['red', 'green'].includes(a.value));
});
