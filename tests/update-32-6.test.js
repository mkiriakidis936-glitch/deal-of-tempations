// 32.6.0 · Release 3.0 Beta 6: 🖼️ φωτογραφίες για όλα τα νέα του Release 2.0 & 3.0 — θέσεις, εμφάνιση, prompts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GX_PHOTOS, commentPhoto } from '../src/data/modes/gamePhotos.js';
import { TEAM_PHOTOS } from '../src/data/modes/teamTrials.js';
import { MOVIE_MEGA_SECTIONS } from '../src/data/modes/movieMedia.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const SRC = new URL('../src/components/modes/', import.meta.url);
const ui = readdirSync(SRC).filter((f) => f.endsWith('.jsx')).map((f) => readFileSync(new URL(f, SRC), 'utf8')).join('\n') + read('../src/lib/marathonPlus.js');

test('32.6 · 35 θέματα × 2 = 70 θέσεις στο Admin (κινητό 4:5 + TV 16:9), μετρούν στα «Λείπουν»', () => {
  assert.equal(GX_PHOTOS.length, 37); // 32.9.2 · + σούβλα φυλακής & ενέδρας
  const sec = new Map(MOVIE_MEGA_SECTIONS.map((s) => [s.id, s]));
  for (const [slot, f] of GX_PHOTOS) {
    assert.equal(sec.get(slot)?.filename, `${f}.jpg`, slot);
    assert.equal(sec.get(`${slot}_tv`)?.filename, `${f}_16x9.jpg`, slot);
    assert.equal(sec.get(slot).need, 'recommended');
  }
  assert.match(read('../src/lib/mediaManifest.js'), /MOVIE_ESSENTIAL = \/\^\(hero\|card\|phone\|tt\|gx\|sa\)_/);
});

test('32.6 · κάθε θέση εμφανίζεται κάπου (TV ή κινητό)', () => {
  for (const [slot] of GX_PHOTOS) {
    const direct = ui.includes(`'${slot}'`) || ui.includes(`"${slot}"`) || ui.includes(`\`${slot}`);
    const prefix = ['gx_mini_beat', 'gx_mini_tilt', 'gx_mini_memory', 'gx_mini_react'].includes(slot) ? ui.includes('`gx_mini_${') : false;
    const pause = slot.startsWith('gx_pause_') ? ui.includes('`gx_pause_${cg.pause.kind}`') : false;
    const viaComment = ['gx_streak', 'gx_daygift', 'gx_transfer', 'gx_guard', 'gx_jail', 'gx_court', 'gx_powerup', 'gx_ambush', 'gx_levelup'].includes(slot) && !!commentPhoto({ gx_streak: '🔥 STREAK x3', gx_daygift: '🎁 Δώρο μέρας', gx_transfer: '🔁 Μεταφορά ποινής', gx_guard: '🛡️ Ο φρουρός της νύχτας', gx_jail: '⛓️ ΦΥΛΑΚΗ', gx_court: '⚖️ ΕΝΟΧΗ', gx_powerup: '⚡ Power-up', gx_ambush: '🪤 ΕΝΕΔΡΑ!', gx_levelup: '🆙 LEVEL UP' }[slot]);
    assert.ok(direct || prefix || pause || viaComment, `δεν εμφανίζεται: ${slot}`);
  }
});

test('32.6 · prompts: ένα για κάθε αρχείο (70 + 32 ομαδικές), με παπούτσια και πραγματικό δέσιμο', () => {
  const gx = read('../docs/32.6.0_PROMPTS_ΦΩΤΟΓΡΑΦΙΕΣ_R2_R3.txt') + read('../docs/32.9.2_PROMPTS_ΣΟΥΒΛΑ.txt').split('\n#').filter((b) => b.includes('Αρχείο: gx_')).map((b) => `\n#${b}`).join(''); // 32.9.2 · σούβλα σε δικό της αρχείο
  const tt = read('../docs/31.3.0_PROMPTS_ΟΜΑΔΙΚΕΣ_ΜΥΣΤΙΚΟ_ΚΟΥΤΙ.txt');
  const files = (t) => [...t.matchAll(/Αρχείο: (\S+)/g)].map((m) => m[1]);
  const want = (list) => list.flatMap(([, f]) => [`${f}_16x9.jpg`, `${f}.jpg`]).sort();
  assert.deepEqual(files(gx).sort(), want(GX_PHOTOS));
  assert.deepEqual(files(tt).sort(), want(TEAM_PHOTOS));
  for (const t of [gx, tt]) {
    const prompts = t.split('PROMPT:\n').slice(1);
    for (const p of prompts) { assert.match(p, /Footwear exactly/); assert.match(p, /thick white cotton rope/); assert.match(p, /Format: (16:9|4:5)/); }
    assert.doesNotMatch(t.toLowerCase(), /ribbon|soft rope|gentle tie|toy cuffs/);
  }
  assert.match(tt, /souvla» pole carry/);
});
