// Ο Χάρτης δεν προτείνει ποτέ για σβήσιμο φωτογραφίες που χρησιμοποιεί η άλλη εποχή.
import test from 'node:test';
import assert from 'node:assert/strict';
import { unusedSummary, staleDuplicates } from '../src/lib/mediaManifestCore.js';
import { otherSeasonMedia } from '../src/lib/season.js';

const f = (name, modified = 1) => ({ name, url: `/media/${name}`, kind: 'image', size: 1, modified });
const lib = [f('w.jpg'), f('s.jpg'), f('ws.jpg'), f('ss.jpg'), f('free.jpg'), f('old.jpg')];
const sec = (image) => ({ modeMedia: { deal_movie: { sections: [{ id: 'a', image }] } } });
const ov = { heroImage: '/media/w.jpg', ...sec('/media/ws.jpg'), photoHistory: { heroImage: ['/media/old.jpg'] }, libraryCategories: { '/media/free.jpg': 'x' },
  summer: { heroImage: '/media/s.jpg', ...sec('/media/ss.jpg') } };
const names = (r) => r.files.map((x) => x.name).sort();

test('κανονικές και καλοκαιρινές: «Χωρίς θέση» μόνο ό,τι δεν δείχνει καμία εποχή', () => {
  const winter = unusedSummary([{ id: 'heroImage', url: '/media/w.jpg' }], lib, ov, otherSeasonMedia(ov, 'winter'));
  const summer = unusedSummary([{ id: 'heroImage', url: '/media/s.jpg' }], lib, ov.summer, otherSeasonMedia(ov, 'summer'));
  assert.deepEqual(names(winter), ['free.jpg', 'old.jpg']);
  assert.deepEqual(names(summer), ['free.jpg', 'old.jpg']);
});

test('«παλιά διπλά»: δεν σβήνεται παλιότερο αρχείο που δείχνει η άλλη εποχή', () => {
  const l = [{ ...f('aaaaaaa-111111-site-hero.jpg'), url: '/m/old', modified: 1 }, { ...f('bbbbbbb-222222-site-hero.jpg'), url: '/m/new', modified: 9 }];
  const e = [{ id: 's', filename: 'site_hero.jpg', url: '/m/new', status: 'ok' }];
  assert.equal(staleDuplicates(e, l, {}).length, 1, 'χωρίς την άλλη εποχή είναι διπλό');
  assert.equal(staleDuplicates(e, l, {}, otherSeasonMedia({ summer: { x: '/m/old' } }, 'winter')).length, 0);
});

test('χωρίς καλοκαιρινές φωτογραφίες δεν αλλάζει τίποτα', () => {
  assert.deepEqual(otherSeasonMedia({}, 'winter'), {});
  assert.deepEqual(otherSeasonMedia(undefined, 'summer'), {});
});
