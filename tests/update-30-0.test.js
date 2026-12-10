// 30.0.0 · TV & κινητό σαν video game (ίδιο παιχνίδι, άλλη εικόνα).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('30.0 · TV: HUD 1P/2P… SCORE & TIME, ταμπλό-πατάκι, POWER, χρονόμετρο', () => {
  const tv = read('src/components/modes/CampaignTV.jsx');
  for (const k of ['vg-hud', 'vg-p', 'vg-tag', 'vg-time', 'vg-stage', 'vg-timer']) assert.ok(tv.includes(k), k);
  const b = read('src/components/modes/MovieBoardTV.jsx');
  assert.ok(b.includes('vg-mat') && b.includes('vg-power'));
  assert.match(read('src/main.jsx'), /videogame\.css/);
});

test('30.0 · κινητό: κουμπιά κονσόλας', () => {
  const css = read('src/design/videogame.css');
  assert.match(css, /html\.dot-game--phone \.pc-stage \.ui-btn/);
  assert.match(css, /html\.dot-game--phone \.pc-top/);
});
