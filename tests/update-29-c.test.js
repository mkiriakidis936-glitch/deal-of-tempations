// 29.0.0 · 💎 VIP από την αρχή: προσωπική πρόσκληση, φόρμα «θέλω οπωσδήποτε» + μυστικά, VIP βραδιά.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/lib/campaignEngine.js';
import * as G from '../src/lib/movieGamesEngine.js';
import { vipSubmission, vipInvitationData } from '../src/lib/vipForm.js';
import { VIP_REFUSE_PENALTY, VIP_INTENSE_WHEEL, VIP_INTENSE_TRIALS } from '../src/data/vipContent.js';
import { TRIALS } from '../src/data/modes/campaignContent.js';
import { WHEELS } from '../src/data/modes/movieGames.js';

const ok = { name: 'Ελένη', email: 'eleni@x.gr', safeWord: 'καρπούζι', adultConfirmed: true, stopConfirmed: true, wants: ['hogtie', 'tickle_feet'], secrets: ['Η Μαρία έχει…', '  '], nailColor: 'Κόκκινο' };

test('πρόσκληση: ένα link ανά κοπέλα — όνομα υποχρεωτικό', () => {
  assert.ok(vipInvitationData({}).error);
  const d = vipInvitationData({ guestName: '  Ελένη ', eventDate: 'Σάββατο 21:00' }).data;
  assert.equal(d.guestName, 'Ελένη'); assert.equal(d.v29, true); assert.equal(d.active, true);
});

test('φόρμα: 18+, ΣΤΟΠ και λέξη ΣΤΟΠ πάντα υποχρεωτικά· χωρίς «Δεν επιθυμώ»', () => {
  assert.match(vipSubmission({ ...ok, adultConfirmed: false }).error, /18\+/);
  assert.match(vipSubmission({ ...ok, stopConfirmed: false }).error, /ΣΤΟΠ/);
  assert.match(vipSubmission({ ...ok, safeWord: 'x' }).error, /λέξη ΣΤΟΠ/);
  assert.match(vipSubmission({ ...ok, email: 'x' }).error, /email/);
  assert.ok(vipSubmission({ ...ok, wants: ['hogtie', 'nuclear'] }).error, 'μόνο γνωστές επιλογές');
  assert.ok(vipSubmission({ ...ok, secrets: ['1', '2', '3', '4', '5', '6'] }).error, 'έως 5 μυστικά');
  const src = fs.readFileSync(new URL('../src/pages/VIPInvitationPage.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /Δεν επιθυμώ/);
  assert.match(src, /ΟΠΩΣΔΗΠΟΤΕ/);
});

test('φόρμα → αίτηση της Ταινίας (Αιτήσεις → έγκριση → Tablet) με VIP προφίλ', () => {
  const { intake } = vipSubmission(ok, { id: 'inv1' });
  assert.equal(intake.formType, 'modes');
  assert.deepEqual(intake.preferredModes, ['deal_movie']);
  assert.equal(intake.vip, true);
  assert.equal(intake.vipInvitationId, 'inv1');
  assert.equal(intake.approved, false);
  assert.deepEqual(intake.vipProfile.wants, ['hogtie', 'tickle_feet']);
  assert.deepEqual(intake.vipProfile.secrets, ['Η Μαρία έχει…']);
  assert.equal(intake.vipProfile.safeWord, 'καρπούζι');
  assert.equal(intake.nailColor, 'Κόκκινο');
  assert.equal(intake.movieProfile.shoeType, 'sneakers');
});

test('VIP βραδιά: Εναλλακτική −4 (αντί −2)· ΣΤΟΠ ανέγγιχτο', () => {
  const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];
  let cg = E.initCampaign(players, { format: 'quick' });
  assert.equal(E.refusePenaltyOf(cg), 2);
  cg = E.setVip(cg, true);
  assert.ok(E.isVip(cg));
  assert.equal(E.refusePenaltyOf(cg), VIP_REFUSE_PENALTY);
  const after = E.skipPenalty(cg, 'a');
  assert.equal(E.statsOf(after, 'a').points, E.statsOf(cg, 'a').points - VIP_REFUSE_PENALTY);
  assert.equal(E.refusePenaltyOf(E.setVip(cg, false)), 2);
});

test('VIP βραδιά: προτεραιότητα στις πιο έντονες ΥΠΑΡΧΟΥΣΕΣ ποινές (Τροχός)', () => {
  assert.ok(VIP_INTENSE_TRIALS.every((id) => TRIALS.some((t) => t.id === id)), 'μόνο υπάρχουσες δοκιμασίες');
  const allWheel = WHEELS.flatMap((w) => w.items.map((i) => i.id));
  assert.ok(VIP_INTENSE_WHEEL.every((id) => allWheel.includes(id)), 'μόνο υπάρχουσες ποινές');
  const players = [{ id: 'a', name: 'Άννα' }, { id: 'b', name: 'Βίκυ' }];
  const cg0 = E.initCampaign(players, { format: 'quick' });
  const count = (cg) => { let n = 0; for (let i = 0; i < 400; i += 1) { const { item } = G.spinWheel(cg, WHEELS[1].id, 'a', { rng: () => (i + 0.5) / 400 }); if (item && VIP_INTENSE_WHEEL.includes(item.id)) n += 1; } return n; };
  assert.ok(count(E.setVip(cg0, true)) > count(cg0), 'στη VIP βραδιά οι έντονες βγαίνουν συχνότερα');
});
