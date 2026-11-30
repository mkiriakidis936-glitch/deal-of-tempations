import test from 'node:test';
import assert from 'node:assert/strict';
import { MODE_MEDIA_SECTIONS } from '../src/data/modes/modeRegistry.js';
import { planSlotLinks } from '../src/lib/mediaManifestCore.js';

// 13.3.0 · κάθε βίντεο των φακέλων VIDEOS / ALL / ALL_ΣΩΣΤΗ_ΣΕΙΡΑ βρίσκει θέση μόνο του (όπως το ονόμασε ο server).
const entries = MODE_MEDIA_SECTIONS.deal_movie.map((s) => ({ id: s.id, filename: s.filename, aliases: s.aliases, kind: s.kind || 'image', status: 'missing' }));
const asUpload = (name) => ({ name: `x1-abcdef-${name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)}.mp4`, url: `/media/${name}`, kind: 'video', modified: 1 });
const slotOf = (name) => planSlotLinks(entries, [asUpload(name)]).map((l) => l.entry.id);

test('13.3.0 · βίντεο δοκιμασιών, καρτών και σκηνών βρίσκουν θέση (και με αρίθμηση 01_…)', () => {
  const expect = {
    'movie_handcuffs_on_16x9.mp4': 'tv_cuffs', 'custom_handcuffs_on_video.mp4': 'tv_cuffs_custom', 'movie_key_hunt.mp4': 'tv_key_hunt',
    'movie_tickle_feet_tied.mp4': 'tv_tickle', '12_movie_tickle_free_feet_rug.mp4': 'tv_tickle_rug', 'custom_tickle_feet_free_video.mp4': 'tv_tickle_custom',
    '07_movie_ankle_tie_ceremony.mp4': 'tv_ankle_tie', 'movie_ankle_tie_ceremony.mp4': 'tv_ankle_tie', 'custom_all_feet_tied_video.mp4': 'tv_feettie_custom',
    'movie_flipflops_feet_only_hands_tied.mp4': 'tv_flipflops', 'movie_flipflops_swap_16x9.mp4': 'tv_flipflops_swap', 'custom_flipflops_swap_video.mp4': 'tv_flipflops_custom',
    '08_movie_toe_key_challenge.mp4': 'tv_toe_key', '11_movie_shoes_off_round.mp4': 'tv_shoes_off', '13_movie_sock_off_reveal.mp4': 'tv_sock_off',
    '02_movie_black_market.mp4': 'tv_black_market', '03_movie_cards_dealt.mp4': 'tv_cards_dealt', '04_movie_hot_chair.mp4': 'tv_hot_chair', '09_movie_council_verdict.mp4': 'tv_council',
    '01_movie_safehouse_entrance.mp4': 'vid_opening', '16_movie_final_deal.mp4': 'vid_final_deal', '14_movie_trailer_finale_flipflops.mp4': 'vid_finale_trailer', 'movie_flipflop_off_trophy.mp4': 'vid_trophy',
  };
  for (const [file, id] of Object.entries(expect)) assert.deepEqual(slotOf(file), [id], file);
  assert.deepEqual(slotOf('random_clip.mp4'), []);
});

test('13.3.0 · η ολοκληρωμένη ταινία του παιχνιδιού έχει δική της θέση (Site + TV) και δέχεται το όνομα του αρχείου', async () => {
  const { VIDEO_SLOTS, VIDEO_ALIASES } = await import('../src/data/mediaSlots.js');
  const slot = VIDEO_SLOTS.find((v) => v.id === 'gameMovieVideo');
  assert.ok(slot && slot.surfaces.includes('site') && slot.surfaces.includes('tv'));
  const entry = { id: 'gameMovieVideo', filename: slot.file, aliases: VIDEO_ALIASES.gameMovieVideo, kind: 'video', status: 'missing' };
  const hit = planSlotLinks([entry], [asUpload('DEAL OF TEMPATIONS MOVIE.mp4')]);
  assert.deepEqual(hit.map((l) => l.entry.id), ['gameMovieVideo']);
});
