import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardShift, BOARD_CHASE_MS, BOARD_DECEL_MS } from '../src/lib/showExtras.js';
import { wheelItem } from '../src/data/modes/movieGames.js';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('27.1.2 · στάση Τροχού: έξω από το πλαίσιο, με την ώρα που σταμάτησε, ποτέ με ΣΤΟΠ', () => {
  const v = read('src/components/modes/MovieShowTV.jsx');
  const at = v.indexOf('<PhotoMoment src={poseSrc} at={landedAt} now={now} />');
  assert.ok(at > 0);
  assert.match(v.slice(at - 60, at), /<\/Stage>\s*\{poseSrc && $/);
  assert.match(v, /!spinning && item && !stopped \? poseOpenPhoto/);
  assert.doesNotMatch(v, /PoseFlash/);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /stopped: !!\(state\.stopActive \|\| state\.suiteStop \|\| mg\.stop\)/);
  // ταμπλό: σταθερή ώρα και μετά από ανανέωση
  assert.equal(4500 + boardShift({ at: 1000 }, {}), BOARD_CHASE_MS + BOARD_DECEL_MS);
  assert.equal(4500 + boardShift({ at: 1000 }, { stop: { at: 1000, t: 5000 } }), 4000 + BOARD_DECEL_MS);
});

test('27.1.2 · κάθε στάση της λίστας υπάρχει στον Τροχό και δείχνει θέση 1–20', () => {
  const body = read('src/lib/openPhotos.js').match(/POSE_OPEN = \{([\s\S]+?)\n\};/)[1];
  const rows = [...body.matchAll(/(w(\d)_\w+): \[([\d, ]+)\]/g)];
  assert.ok(rows.length > 30);
  for (const [, id, w, nums] of rows) {
    assert.ok(wheelItem(Number(w), id) || wheelItem(`w${w}`, id), id);
    for (const n of nums.split(',').map(Number)) assert.ok(n >= 1 && n <= 20, id);
  }
});
