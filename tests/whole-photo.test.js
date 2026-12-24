import test from 'node:test';
import assert from 'node:assert/strict';
import { fixMedia, fixBg } from '../src/lib/wholePhoto.js';

// Μικρή απομίμηση στοιχείου οθόνης 1600×900 με φωτογραφίες 9:16.
const element = (tagName, css) => ({
  tagName, isConnected: true, dataset: {}, style: {}, naturalWidth: 900, naturalHeight: 1600,
  closest: () => null, getBoundingClientRect: () => ({ width: 1600, height: 900 }), getAttribute() { return this.src || ''; }, css,
});
globalThis.getComputedStyle = (el) => ({ filter: 'none', borderTopLeftRadius: '0px', backgroundPosition: '0% 0%', backgroundRepeat: 'repeat', backgroundColor: 'rgba(0, 0, 0, 0)', ...el.css, ...Object.fromEntries(Object.entries(el.style).filter(([, v]) => v)) });
globalThis.Image = class { set src(_) { this.naturalWidth = 900; this.naturalHeight = 1600; this.onload(); } };

test('Εναλλαγή φωτογραφίας σε <img>: το περιθώριο παίρνει τη νέα, όχι την προηγούμενη', () => {
  const el = element('IMG', { objectFit: 'cover' });
  el.src = '/a.jpg'; fixMedia(el);
  assert.equal(el.style.objectFit, 'contain');
  assert.match(el.style.background, /a\.jpg/);
  el.src = '/b.jpg'; fixMedia(el);
  assert.match(el.style.background, /b\.jpg/);
  assert.doesNotMatch(el.style.background, /a\.jpg/);
});

test('Εναλλαγή φωτογραφίας σε φόντο: η νέα φαίνεται ολόκληρη και γεμίζει το περιθώριο', () => {
  const el = element('DIV', { backgroundSize: 'cover' });
  const grad = 'linear-gradient(rgba(0, 0, 0, 0.5), rgb(0, 0, 0))';
  for (const u of ['/a.jpg', '/b.jpg', '/a.jpg']) {
    el.style.backgroundImage = `${grad}, url("${u}")`; // η οθόνη γράφει μόνο τη νέα εικόνα
    fixBg(el);
    assert.equal(el.style.backgroundImage.split(`url("${u}")`).length - 1, 2, u);
    assert.equal(el.style.backgroundSize, 'cover,contain,cover,cover');
  }
});

test('Ό,τι δεν έκοβε τη φωτογραφία μένει όπως είναι', () => {
  const el = element('IMG', { objectFit: 'contain' });
  el.src = '/a.jpg'; fixMedia(el);
  assert.deepEqual(el.style, {});
});
