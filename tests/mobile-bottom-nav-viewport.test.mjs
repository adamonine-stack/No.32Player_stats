import test from 'node:test';
import assert from 'node:assert/strict';
import { correctedBottomOffset, installMobileBottomNav } from '../js/ui/mobile-bottom-nav.js';

test('reanchors a bar stuck at the old keyboard height after score entry', () => {
  const viewport = { offsetTop: 0, height: 844, scale: 1 };
  assert.equal(correctedBottomOffset(0, 600, viewport), -244);
  assert.equal(correctedBottomOffset(-244, 844, viewport), -244);
  // Once the browser recovers its own layout, remove the correction.
  assert.equal(correctedBottomOffset(-244, 1088, viewport), 0);
});

test('reacts to changing visible height and offsets without changing pinch zoom', () => {
  assert.equal(correctedBottomOffset(0, 844, { offsetTop: 30, height: 570, scale: 1 }), 244);
  assert.equal(correctedBottomOffset(244, 600, { offsetTop: 0, height: 844, scale: 1 }), 0);
  assert.equal(correctedBottomOffset(-100, 600, { offsetTop: 0, height: 400, scale: 2 }), 0);
});

test('modal close, navigation, and late viewport resize all restore fixed bar', () => {
  let modalOpen = false, mobile = true, baseBottom = 844, offset = 0;
  let observe, frameId = 0;
  const frames = new Map(), timers = new Map(), timersDelays = [];
  const viewport = Object.assign(new EventTarget(), { offsetTop: 0, height: 844, scale: 1 });
  const nav = Object.assign(new EventTarget(), {
    getClientRects: () => modalOpen ? [] : [{}],
    getBoundingClientRect: () => ({ bottom: baseBottom - offset })
  });
  const query = Object.assign(new EventTarget(), { get matches() { return mobile; } });
  // Object.assign evaluates accessors; define the dynamic match explicitly.
  Object.defineProperty(query, 'matches', { get: () => mobile });
  const doc = Object.assign(new EventTarget(), {
    getElementById: () => nav,
    body: { classList: { contains: () => modalOpen } },
    documentElement: { style: {
      setProperty: (_name, value) => { offset = Number.parseFloat(value); },
      removeProperty: () => { offset = 0; }
    }}
  });
  const win = Object.assign(new EventTarget(), {
    visualViewport: viewport, matchMedia: () => query,
    requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
    setTimeout: (callback, delay) => { timersDelays.push(delay); const id = ++frameId; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    MutationObserver: class { constructor(callback) { observe = callback; } observe() {} }
  });
  const flush = () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); };
  installMobileBottomNav(win, doc); flush();
  assert.equal(offset, 0);
  modalOpen = true; observe(); flush();
  baseBottom = 600;
  modalOpen = false; observe(); flush();
  assert.equal(offset, -244);
  nav.dispatchEvent(new Event('click')); flush();
  assert.equal(offset, -244);
  baseBottom = 844; viewport.dispatchEvent(new Event('resize')); flush();
  assert.equal(offset, 0);
  assert.ok(timersDelays.includes(800));
  mobile = false; query.dispatchEvent(new Event('change')); flush();
  assert.equal(offset, 0);
});
