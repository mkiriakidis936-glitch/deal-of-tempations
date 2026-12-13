import test from 'node:test';
import assert from 'node:assert/strict';
import { pickCam } from '../src/lib/cameraShots.js';

const cams = [{ camId: 'w', online: true }, { camId: 'c', online: true }, { camId: 'p', online: false }];
const roles = { w: 'wide', c: 'close', p: 'anna' };
test('35.0 πλάνα: παίκτρια → κοντινό → γενικό, ποτέ κλειστή κάμερα', () => {
  assert.equal(pickCam(cams, roles, 'anna'), 'c');
  assert.equal(pickCam([...cams.slice(0, 2), { camId: 'p', online: true }], roles, 'anna'), 'p');
  assert.equal(pickCam(cams, roles, null), 'w');
  assert.equal(pickCam([], roles, 'anna'), null);
});
