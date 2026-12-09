import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('29.5 · Γ: Tablet σαν κονσόλα (πάνω μπάρα · αριστερά παίκτριες + Τώρα · δεξιά σκηνή)', () => {
  const ac = read('src/components/modes/ActCampaign.jsx');
  for (const k of ['mvg-console', 'cx-top', 'cx-side', 'cx-stage', '{OnAir}', '{Strip}']) assert.ok(ac.includes(k), k);
  const css = read('src/design/gamescreen.css');
  assert.match(css, /grid-template-areas: "top top" "side stage"/);
});

test('29.5 · Δ: πιόνια τετράγωνο-τετράγωνο σε TV και Tablet, ταμπλό σε όλη την οθόνη', () => {
  assert.match(read('src/components/modes/MovieMotion.jsx'), /export function useBoardWalk/);
  for (const f of ['MovieBoardTV.jsx', 'MovieBoardTablet.jsx']) assert.match(read(`src/components/modes/${f}`), /useBoardWalk\(/);
  assert.match(read('src/components/modes/CampaignTV.jsx'), /variant="stage" className="h-full"/);
});
