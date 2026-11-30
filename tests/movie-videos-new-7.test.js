import test from 'node:test';
import assert from 'node:assert/strict';
import { MODE_MEDIA_SECTIONS } from '../src/data/modes/modeRegistry.js';
import { planSlotLinks } from '../src/lib/mediaManifestCore.js';

// 13.4.0 · τα 7 νέα βίντεο του NEW FOR MOVIE βρίσκουν θέση με το ακριβές όνομα αρχείου.
const entries = MODE_MEDIA_SECTIONS.deal_movie.map((s) => ({ id: s.id, filename: s.filename, aliases: s.aliases, kind: s.kind || 'image', status: 'missing' }));
const slotOf = (name) => planSlotLinks(entries, [{ name: `x1-abcdef-${name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}.mp4`, url: `/media/${name}`, kind: 'video', modified: 1 }]).map((l) => l.entry.id);

test('13.4.0 · νέα βίντεο ταινίας → θέσεις', () => {
  const expect = { 'movie_vault_puzzle.mp4': 'vid_vault_puzzle', 'movie_pajama_runway.mp4': 'vid_pajama_runway', 'movie_rope_knot_race.mp4': 'tv_rope_knot', 'movie_handcuff_swap.mp4': 'tv_cuffs_swap', 'movie_feather_duel.mp4': 'vid_feather_duel', 'movie_sock_matching.mp4': 'tv_sock_match', 'movie_feet_tickle.mp4': 'tv_feet_tickle' };
  for (const [file, id] of Object.entries(expect)) assert.deepEqual(slotOf(file), [id], file);
});
