import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = read('styles/mobile-viewport-stability.css');
const index = read('index.html');
const sw = read('service-worker.js');
const app = read('js/app.js');

test('touch input zoom protection includes wide phone landscape and preserves pinch zoom', () => {
  assert.match(css, /@media screen and \(max-width: 800px\), screen and \(pointer: coarse\)/);
  assert.match(css, /text-size-adjust: 100%/);
  assert.match(css, /touch-action: manipulation/);
  assert.match(css, /#modalRoot > \.modal > \.card,[\s\S]*?button,[\s\S]*?touch-action: manipulation/);
  assert.match(index, /name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/);
  assert.doesNotMatch(index, /user-scalable=no|maximum-scale=1(?:[,"]|$)/);
  assert.doesNotMatch(css, /touch-action:\s*none/);
});

test('editable controls have readable focus-safe fonts across both views', () => {
  assert.match(css, /:is\(#view, #modalRoot\) :is\(input:not\([\s\S]*?select, textarea\) \{\s*font-size: 16px !important/);
  assert.match(css, /#modalRoot :is\(#gOwn, #gOppScore, input\[id\^="qTeam"\], input\[id\^="qOpp"\]\) \{\s*font-size: 18px !important/);
});

test('save and navigation release focused editors before changing the screen', () => {
  assert.match(app, /let saveError=LOAD_ERROR;blurModalEditor\(\);saving=true;[\s\S]*?body\.inert=true/);
  assert.match(app, /const quarter=Number\(button\.dataset\.confirmQuarter\);blurModalEditor\(\);button\.disabled=true/);
  assert.match(app, /if\(active\?\.matches\('input, select, textarea, \[contenteditable=true\]'\)\)active\.blur\(\);\s*resetNavigationViewState/);
});

test('updated viewport protection is cached and published with matching versions', () => {
  const asset = index.match(/styles\/mobile-viewport-stability\.css\?v=([^"]+)/);
  assert.ok(asset);
  assert.ok(index.indexOf(asset[0]) > index.indexOf('styles/mobile-landscape-stats.css'));
  assert.ok(sw.includes(asset[0]));
  const release=index.match(/js\/app\.js\?v=([^"]+)/)?.[1];
  assert.ok(release);
  assert.ok(sw.includes('r32-shell-' + release));
  assert.ok(sw.includes('js/app.js?v=' + release));
  assert.ok(app.includes('service-worker.js?v=' + release));
});
