import test from 'node:test';
import assert from 'node:assert/strict';
import { MODE_MEDIA_SECTIONS } from '../src/data/modes/modeRegistry.js';
import { planSlotLinks, nameKey } from '../src/lib/mediaManifestCore.js';
import { VIDEO_SLOTS, VIDEO_ALIASES } from '../src/data/mediaSlots.js';

// Όπως ονομάζει ο server κάθε upload: <ts36>-<6hex>-<slug 40>.<ext>
const asUpload = (name) => ({ name: `x1-abcdef-${name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)}.mp4`, url: `/media/${name}`, kind: 'video', modified: 1 });
const movie = MODE_MEDIA_SECTIONS.deal_movie.map((s) => ({ id: s.id, filename: s.filename, aliases: s.aliases, kind: s.kind || 'image', status: 'missing' }));
const tv = VIDEO_SLOTS.map((v) => ({ id: v.id, filename: v.file || `${v.id}.mp4`, aliases: VIDEO_ALIASES[v.id] || [], kind: 'video', status: 'missing' }));
const slotOf = (entries, name) => planSlotLinks(entries, [asUpload(name)]).map((l) => l.entry.id);

test('13.4.0 · αρίθμηση μπροστά στο όνομα («E3.», «1.», «01_») αγνοείται', () => {
  assert.equal(nameKey('E3.movie_night_sock_heist.mp4'), nameKey('movie_night_sock_heist.mp4'));
  assert.equal(nameKey('1.pre_intro_title.mp4'), nameKey('pre_intro_title.mp4'));
  assert.equal(nameKey('07_movie_ankle_tie_ceremony.mp4'), nameKey('movie_ankle_tie_ceremony.mp4'));
  assert.notEqual(nameKey('act01_classic_16x9.jpg'), nameKey('classic_16x9.jpg')); // «act01» δεν είναι αρίθμηση
  assert.deepEqual(slotOf(movie, 'E3.movie_night_sock_heist.mp4'), ['tv_night_sock']);
});

test('13.4.0 · τα νέα βίντεο του φακέλου 6_ΝΕΑ_ΒΙΝΤΕΟ βρίσκουν θέση', () => {
  const expect = {
    'E1.movie_cuffed_pair_flipflops.mp4': 'tv_cuffed_pair', 'E2.movie_ankles_tied_hop_race.mp4': 'tv_ankle_hop', 'E4.movie_flipflop_foot_relay.mp4': 'tv_flipflop_relay',
    'movie_feet_tickle.mp4': 'tv_feet_tickle', 'movie_sock_matching.mp4': 'tv_sock_match', 'movie_handcuff_swap.mp4': 'tv_cuffs_swap', 'movie_rope_knot_race.mp4': 'tv_rope_knot',
    'movie_vault_puzzle.mp4': 'vid_vault_puzzle', 'movie_pajama_runway.mp4': 'vid_pajama_runway', 'movie_feather_duel.mp4': 'vid_feather_duel',
  };
  for (const [file, id] of Object.entries(expect)) assert.deepEqual(slotOf(movie, file), [id], file);
  const pre = { '1.pre_intro_title.mp4': 'preIntroTitle', '2.pre_handcuffs_behind_back.mp4': 'preHandcuffs', '3.pre_heels_off_flipflops_on.mp4': 'preHeelsOff', '4.pre_four_tied_to_chairs_hands_behind.mp4': 'preTiedChairs', 'DEAL OF TEMPATIONS PRE-MOVIE 2.mp4': 'preMovieVideo' };
  for (const [file, id] of Object.entries(pre)) assert.deepEqual(slotOf(tv, file), [id], file);
  assert.deepEqual(slotOf(tv, 'DEAL OF TEMPATIONS MOVIE.mp4'), ['gameMovieVideo']); // η κανονική ταινία δεν μπερδεύεται με το PRE-MOVIE
});
