import test from 'node:test';
import assert from 'node:assert/strict';
import { jumpOpponentTeamsPage, syncOpponentPageScrollControls } from '../js/ui/opponent-page-scroll.js';
import { readFileSync } from 'node:fs';

function fixture({ nested = false, rejectOptions = false, ignoreWindow = false } = {}) {
  const calls = [];
  const scroller = {
    scrollHeight: 200000, clientHeight: 820, scrollTop: 120000,
    scrollTo(top, y) { if (rejectOptions && typeof top === 'object') throw new Error('unsupported'); this.scrollTop = typeof top === 'object' ? top.top : y; }
  };
  const screen = { parentElement: scroller, scrollHeight: nested ? 10000 : 820, clientHeight: 820, scrollTop: 400, overflowY: nested ? 'auto' : 'visible', scrollTo: scroller.scrollTo };
  const doc = { scrollingElement: scroller, documentElement: scroller, body: scroller, querySelector: () => screen };
  const win = { getComputedStyle: el => ({ overflowY: el.overflowY || 'visible' }), scrollTo(top, y) {
    if (rejectOptions && typeof top === 'object') throw new Error('unsupported');
    calls.push(top);
    if (!ignoreWindow) scroller.scrollTop = typeof top === 'object' ? top.top : y;
  }};
  return { doc, win, scroller, screen, calls };
}
test('very long mobile list jumps immediately to top and bottom', () => {
  const { win, doc, scroller, calls } = fixture();
  jumpOpponentTeamsPage(win, doc, 'top');
  assert.equal(scroller.scrollTop, 0);
  assert.deepEqual(calls[0], { top: 0, left: 0, behavior: 'instant' });
  jumpOpponentTeamsPage(win, doc, 'bottom');
  assert.equal(scroller.scrollTop, 199180);
});
test('legacy scrolling options and direct document fallback work', () => {
  const { win, doc, scroller } = fixture({ rejectOptions: true, ignoreWindow: true });
  jumpOpponentTeamsPage(win, doc, 'top');
  assert.equal(scroller.scrollTop, 0);
  jumpOpponentTeamsPage(win, doc, 'bottom');
  assert.equal(scroller.scrollTop, 199180);
});
test('scrollable list ancestor is reset too', () => {
  const { win, doc, screen, scroller } = fixture({ nested: true });
  jumpOpponentTeamsPage(win, doc, 'top');
  assert.equal(screen.scrollTop, 0);
  assert.equal(scroller.scrollTop, 0);
  jumpOpponentTeamsPage(win, doc, 'bottom');
  assert.equal(screen.scrollTop, 9180);
  assert.equal(scroller.scrollTop, 199180);
});
test('controls persist through list refreshes and hide off the opponent list', () => {
  let mounted, appendCount = 0;
  const doc = { getElementById: () => mounted, createElement: () => ({ setAttribute() {}, addEventListener() {} }), body: { appendChild(node) { mounted = node; appendCount++; } } };
  syncOpponentPageScrollControls({}, doc, false);
  assert.equal(appendCount, 0);
  syncOpponentPageScrollControls({}, doc, true);
  syncOpponentPageScrollControls({}, doc, true);
  assert.equal(appendCount, 1);
  assert.equal(mounted.hidden, false);
  syncOpponentPageScrollControls({}, doc, false);
  assert.equal(mounted.hidden, true);
});
test('app and service worker wire the same revised module', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /syncOpponentPageScrollControls\(window,document,state\.tab==='opponentTeams'\)/);
  assert.ok(sw.includes('./js/ui/opponent-page-scroll.js?v=20261228-opponent-scroll-v1'));
  const appVersion=index.match(/\.\/js\/app\.js\?v=([^\"']+)/)?.[1];
  assert.ok(appVersion && sw.includes('./js/app.js?v='+appVersion));
});
