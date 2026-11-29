import test from 'node:test';
import assert from 'node:assert/strict';
import { createShakeDetector } from '../src/lib/shakeDetect.js';

test('📳 κούνημα: δύο απότομες κινήσεις σε 600ms = μία ζαριά, όχι ξανά για 2,5″', () => {
  const d = createShakeDetector();
  let fired = 0;
  const feed = (x, t) => { if (d(x, 9.8, 0, t)) fired += 1; };
  feed(0, 0); feed(0.5, 50); feed(1, 100); // ήρεμο κράτημα
  assert.equal(fired, 0);
  feed(20, 200); feed(-2, 400); // δύο απότομες
  assert.equal(fired, 1);
  feed(20, 600); feed(-2, 800); // μέσα στο «κλείδωμα»
  assert.equal(fired, 1);
  feed(20, 3500); feed(-2, 3700);
  assert.equal(fired, 2);
});

test('📳 κούνημα: μία μόνο απότομη κίνηση ή αργές αλλαγές δεν ρίχνουν ζάρι', () => {
  const d = createShakeDetector();
  let fired = 0;
  const feed = (x, t) => { if (d(x, 9.8, 0, t)) fired += 1; };
  feed(0, 0); feed(20, 100); feed(20, 2000); feed(0, 4000);
  for (let i = 0; i < 50; i += 1) feed(i * 0.3, 5000 + i * 50);
  assert.equal(fired, 0);
  assert.equal(d(null, 1, 1, 0), false); // συσκευή χωρίς αισθητήρα
});
