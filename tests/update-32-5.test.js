// 32.5.0 · Release 3.0 Beta 5: 📺 TV 2 (4 οθόνες) · 💾 πρότυπα βραδιάς · ✍️ δικές μου δοκιμασίες & ομαδικές κάρτες.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as T from '../src/lib/teamGames.js';
import { TV2_VIEWS, TV2_DEFAULT, tv2Views, setTv2View } from '../src/lib/tv2.js';
import { templateFromNight, templateFromPlan, teamsFromNames } from '../src/lib/nightTemplatesCore.js';
import { applyCustomTrials, applyCustomTeam, customTrialOf } from '../src/data/modes/customContent.js';
import { TRIALS, trialOf } from '../src/data/modes/campaignContent.js';
import { TEAM_TRIALS, teamTrialOf } from '../src/data/modes/teamTrials.js';
import { autoPlan } from '../src/lib/nightFlow.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const P = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }, { id: 'c', name: 'Γωγώ' }, { id: 'd', name: 'Δήμητρα' }];

test('32.5 · 14 · TV 2: 4 οθόνες, επιλογή από το Control Panel, και κινητό παίκτριας', () => {
  assert.deepEqual(tv2Views({}), TV2_DEFAULT); assert.equal(TV2_DEFAULT.length, 4);
  let st = {};
  st = { ...st, ...setTv2View(st, 1, 'board') };
  st = { ...st, ...setTv2View(st, 3, 'phone:a') };
  assert.deepEqual(tv2Views(st), ['tv', 'board', 'map', 'phone:a']);
  assert.deepEqual(tv2Views({ ...st, ...setTv2View(st, 0, '<bad>') }), tv2Views(st), 'άκυρη επιλογή αγνοείται');
  assert.ok(['tv', 'rank', 'map', 'board', 'moment', 'levels', 'phone'].every((id) => TV2_VIEWS.some((v) => v.id === id)));
  assert.match(read('../src/App.jsx'), /path="\/tv2" element=\{<ScreenFrame screen="tv2"><TV2 \/><\/ScreenFrame>\}/);
  assert.match(read('../src/pages/Control.jsx'), /setTv2View\(state, i, e\.target\.value\)/);
});

test('32.5 · 18 · πρότυπα βραδιάς: πρόγραμμα + ομάδες με ονόματα, φόρτωση σε νέα βραδιά', () => {
  let cg = { ...E.initCampaign(P, { format: 'h48' }), plan: { acts: autoPlan('h48').acts }, miniFinale: false };
  cg = T.autoTeams(cg, ['a', 'b', 'c', 'd']);
  const tpl = templateFromNight(cg, P, 'Γενέθλια');
  assert.equal(tpl.name, 'Γενέθλια'); assert.equal(tpl.plan.format, 'h48'); assert.equal(tpl.plan.acts.length, E.actsOf(cg).length);
  assert.deepEqual(tpl.teamsByName, [['Άννα', 'Βίκυ'], ['Γωγώ', 'Δήμητρα']]);
  const night2 = [{ id: 'x1', name: 'Γωγώ' }, { id: 'x2', name: 'άννα' }, { id: 'x3', name: 'Βίκυ' }];
  assert.deepEqual(teamsFromNames(tpl.teamsByName, night2), [['x2', 'x3'], ['x1']]);
  assert.equal(templateFromPlan(autoPlan('quick'), '').name, 'Βραδιά');
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /teamsFromNames\(plan\.teamsByName \|\| \[\], players\)/);
});

test('32.5 · 19 · δικές μου δοκιμασίες & ομαδικές κάρτες μπαίνουν στο παιχνίδι και φεύγουν όταν σβηστούν', () => {
  const n0 = TRIALS.length; const k0 = TEAM_TRIALS.length;
  applyCustomTrials([{ id: 'abc', icon: '🧊', title: 'Παγάκι', text: 'Κράτα το παγάκι', secs: 20, winPoints: 4, losePoints: 3, executors: true }]);
  assert.equal(TRIALS.length, n0 + 1);
  const t = trialOf('cu_abc');
  assert.equal(t.title, 'Παγάκι'); assert.deepEqual(t.win, { points: 4 }); assert.deepEqual(t.lose, { points: -3 }); assert.equal(t.secs, 20); assert.equal(t.executors, true);
  let cg = E.startTrial({ ...E.initCampaign(P), status: 'active' }, 'cu_abc', 'a', { now: 1 });
  cg = E.resolveTrial(cg, 'win');
  assert.equal(E.statsOf(cg, 'a').points, 4);
  applyCustomTeam([{ id: 'k', title: 'Πύργος', secs: 30, tv: 'TV', play: 'Κινητό', bonus: 2, wheels: '2' }]);
  assert.equal(TEAM_TRIALS.length, k0 + 1); assert.deepEqual(teamTrialOf('ck_k').wheels, [2]);
  let tt = T.startTeamTrial(T.autoTeams(E.initCampaign(P), ['a', 'b']), 'ck_k', ['a'], 0);
  tt = T.finishTeamTrial(T.setTTBonus(T.setTTRes(tt, 'a', 'done'), 'a', 2), 1);
  assert.equal(E.statsOf(tt, 'a').points, 5);
  applyCustomTrials([]); applyCustomTeam([]);
  assert.equal(TRIALS.length, n0); assert.equal(TEAM_TRIALS.length, k0);
  assert.equal(customTrialOf({}, 0).lose.points, -2);
  const store = read('../src/lib/modesContentStore.js');
  assert.match(store, /id: 'custom_trials'/); assert.match(store, /id: 'custom_team'/);
});
