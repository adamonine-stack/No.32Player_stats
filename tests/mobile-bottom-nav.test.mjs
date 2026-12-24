import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles/mobile-bottom-nav.css', import.meta.url), 'utf8');
const picker = readFileSync(new URL('../js/ui/aggregation-target-picker.js', import.meta.url), 'utf8');

test('mobile bottom navigation stays viewport fixed without changing desktop styling', () => {
  assert.match(index, /styles\/mobile-bottom-nav\.css\?v=20261222-mobile-bottom-fixed-v4/);
  assert.match(css, /@media screen and \(max-width: 800px\)/);
  assert.match(css, /overscroll-behavior-y: none/);
  assert.match(css, /overflow-x: clip !important/);
  assert.match(css, /body > #mobileNav\.tabbar\s*\{[\s\S]*position: fixed !important/);
  assert.match(css, /bottom: var\(--r32-mobile-bottom-offset, 0px\) !important/);
  assert.match(css, /transform: none !important/);
});

test('tournament picker dismisses the iOS keyboard before removing search input', () => {
  assert.match(picker, /if \(page\.contains\(document\.activeElement\)\) document\.activeElement\.blur\(\);[\s\S]*page\.remove\(\)/);
});

test('mobile chrome is not laid out against the locked modal body', () => {
  assert.match(css, /body\.modal-open > #mobileNav,\s*body\.modal-open > #syncStatus\s*\{\s*display: none !important/);
  assert.match(css, /#syncStatus\s*\{\s*bottom: calc\(78px \+ env\(safe-area-inset-bottom\) \+ var\(--r32-mobile-bottom-offset, 0px\)\)/);
});

test('score save and all modal closures release focus before removing the editor', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /function closeModal\(\)\{blurModalEditor\(\);[\s\S]*?unlockModalBackground\(\)/);
  assert.match(app, /function modal\(html\)\{blurModalEditor\(\);lockModalBackground\(\)/);
  const form = app.slice(app.indexOf('function gameForm(g={},options={})'), app.indexOf('function shotSourceFor'));
  assert.match(form, /blurModalEditor\(\);\s*await setDoc\(doc\(db,'games',id\),data,\{merge:true\}\)/);
});

test('viewport recovery assets are versioned and included in offline shell', () => {
  const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
  for (const asset of ['styles/mobile-bottom-nav.css', 'js/ui/mobile-bottom-nav.js']) {
    assert.ok(index.includes(asset + '?v=20261222-mobile-bottom-fixed-v4'));
    assert.ok(sw.includes(asset + '?v=20261222-mobile-bottom-fixed-v4'));
  }
  const appAsset = index.match(/js\/app\.js\?v=[^"]+/)?.[0];
  assert.ok(appAsset && sw.includes(appAsset));
});

test('finishing a quarter centers the score field inside the modal card only', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const finish = app.slice(app.indexOf('function finishQuarterStats'), app.indexOf('const quickInputSessions'));
  assert.match(finish, /row\?\.closest\('#modalRoot > \.modal > \.card'\)/);
  assert.match(finish, /card\.scrollTop\+=/);
  assert.doesNotMatch(finish, /scrollIntoView/);
});
