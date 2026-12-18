import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_PHOTO_SLOTS, cardPhotoSlot } from '../src/data/modes/cardPhotos.js';
import { NEW_CARDS } from '../src/data/modes/newCards.js';
import { MOVIE_MEGA_SECTIONS } from '../src/data/modes/movieMedia.js';
import { TRIALS } from '../src/data/modes/campaignContent.js';

test('11.7.0 · 354 θέσεις φωτογραφίας καρτών, μοναδικές, στο Admin', () => {
  assert.equal(CARD_PHOTO_SLOTS.length, 354);
  const ids = new Set(CARD_PHOTO_SLOTS.map((s) => s.id));
  assert.equal(ids.size, 354);
  const mega = new Set(MOVIE_MEGA_SECTIONS.map((s) => s.id));
  for (const s of CARD_PHOTO_SLOTS) assert.ok(mega.has(s.id), s.id);
  assert.equal(new Set(MOVIE_MEGA_SECTIONS.map((s) => s.id)).size, MOVIE_MEGA_SECTIONS.length);
});

test('11.7.0 · 50 νέες κάρτες μέσα στο παιχνίδι με θέση φωτογραφίας', () => {
  assert.equal(NEW_CARDS.length, 50);
  assert.equal(NEW_CARDS.filter((c) => c.cat === 'Σκληρά Δεσίματα 18+').length, 14);
  const t = new Set(TRIALS.map((x) => x.id));
  for (const c of NEW_CARDS) {
    assert.ok(t.has(c.id), c.id);
    assert.ok(cardPhotoSlot('TRIALS', c.id) || CARD_PHOTO_SLOTS.some((s) => s.card === c.id.replace(/^nc_/, '')), `φωτογραφία ${c.id}`);
  }
});
