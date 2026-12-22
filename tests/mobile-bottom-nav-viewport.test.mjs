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
  let now = 0;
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
    setTimeout: (callback, delay) => { timersDelays.push(delay); const id = ++frameId; timers.set(id, { callback, at: now + delay }); return id; },
    clearTimeout: id => timers.delete(id),
    MutationObserver: class { constructor(callback) { observe = callback; } observe() {} }
  });
  const flush = () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); };
  const advance = ms => {
    const end = now + ms;
    while (true) {
      const next = [...timers.entries()].filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      now = next[1].at;
      timers.delete(next[0]);
      next[1].callback();
      flush();
    }
    now = end;
    flush();
  };
  installMobileBottomNav(win, doc); flush(); advance(1000);
  // An ordinary swipe / elastic scroll must not start a JS correction.
  doc.dispatchEvent(new Event('touchstart'));
  viewport.offsetTop = -60;
  viewport.dispatchEvent(new Event('scroll'));
  viewport.height = 760;
  viewport.dispatchEvent(new Event('resize'));
  advance(500);
  assert.equal(offset, 0);
  doc.dispatchEvent(new Event('touchend'));
  advance(500);
  assert.equal(offset, 0);
  viewport.offsetTop = 0;
  viewport.height = 844;
  viewport.dispatchEvent(new Event('resize'));
  advance(200);
  assert.equal(offset, 0);
  modalOpen = true; observe(); flush();
  baseBottom = 600;
  modalOpen = false; observe(); flush();
  assert.equal(offset, -244);
  nav.dispatchEvent(new Event('click')); flush();
  assert.equal(offset, -244);
  baseBottom = 844; viewport.dispatchEvent(new Event('resize')); advance(200);
  assert.equal(offset, 0);
  // A recovery already in progress also ignores swipe-induced viewport motion.
  doc.dispatchEvent(new Event('touchstart'));
  viewport.height = 650;
  viewport.dispatchEvent(new Event('resize'));
  advance(1000);
  assert.equal(offset, 0);
  viewport.height = 844;
  doc.dispatchEvent(new Event('touchend'));
  advance(200);
  assert.equal(offset, 0);
  assert.ok(timersDelays.includes(800));
  mobile = false; query.dispatchEvent(new Event('change')); flush();
  assert.equal(offset, 0);
});
