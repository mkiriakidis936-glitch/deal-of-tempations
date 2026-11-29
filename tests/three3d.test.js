import test from 'node:test';
import assert from 'node:assert/strict';
import { progressAt, createFpsWatch, can3D, deviceChoice, setRemote3D, subscribe3D } from '../src/lib/three3d.js';

test('3D: πρόοδος κίνησης από το «at» (ίδια σε TV που ανοίγει στη μέση)', () => {
  assert.equal(progressAt(0, 2400, 5000), 1); // χωρίς at → τέλος
  assert.equal(progressAt(1000, 0, 5000), 1); // χωρίς διάρκεια → τέλος
  assert.equal(progressAt(1000, 2000, 1000), 0);
  assert.equal(progressAt(1000, 2000, 2000), 0.5);
  assert.equal(progressAt(1000, 2000, 9000), 1);
  assert.equal(progressAt(5000, 2000, 1000), 0); // ρολόι λίγο πίσω → όχι αρνητικό
});

test('3D: ο μετρητής καρέ βρίσκει την αργή συσκευή (και αγνοεί καρτέλα στο παρασκήνιο)', () => {
  const run = (dt, extra = () => 0) => {
    const watch = createFpsWatch({ warmup: 5, sample: 20, limitMs: 55 });
    let t = 0; let slow = false;
    for (let i = 0; i < 40 && !slow; i += 1) { t += dt + extra(i); slow = watch(t); }
    return slow;
  };
  assert.equal(run(16), false); // 60 fps
  assert.equal(run(33), false); // 30 fps (Smart TV) είναι εντάξει
  assert.equal(run(80), true); // ~12 fps → γυρίζει σε 2D
  assert.equal(run(16, (i) => (i === 10 ? 5000 : 0)), false); // ένα κενό 5″ (κρυφή καρτέλα) δεν μετράει
});

test('3D: χωρίς browser (server/tests) πάντα 2D, και η ρύθμιση του Tablet ειδοποιεί τις οθόνες', () => {
  assert.equal(can3D(), false);
  assert.equal(deviceChoice(), 'off');
  let calls = 0;
  const off = subscribe3D(() => { calls += 1; });
  setRemote3D('off');
  setRemote3D('off'); // ίδια τιμή → καμία νέα ειδοποίηση
  setRemote3D('auto');
  off();
  setRemote3D('off');
  assert.equal(calls, 2);
  setRemote3D('auto');
});
