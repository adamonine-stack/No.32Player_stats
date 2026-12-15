import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles/mobile-landscape-stats.css', import.meta.url), 'utf8');

test('landscape-specific stylesheet does not change portrait or desktop', () => {
  const gate = '@media screen and (orientation: landscape) and (pointer: coarse) and (max-height: 650px) and (max-width: 1100px) {';
  const opening = css.indexOf(gate);
  assert.ok(opening >= 0, 'all layout rules are gated by landscape, touch and viewport size');
  assert.equal(css.slice(0, opening).replace(/\/\*[\s\S]*?\*\//g, '').trim(), '');
  assert.match(index, /styles\/mobile-landscape-stats\.css\?v=20261215-landscape-layout-v3/);
  const stylesheet = index.match(/styles\/mobile-landscape-stats\.css\?v=[^"]+/)?.[0];
  assert.ok(stylesheet && worker.includes(`"./${stylesheet}"`));
  assert.ok(!css.includes('@media (orientation: portrait)'));
});

test('starting five and substitutions use scoped compact landscape targets', () => {
  assert.ok(app.includes("classList.add('participation-modal')"));
  assert.ok(app.includes("classList.add('participation-substitution-modal')"));
  assert.ok(css.includes('grid-area: starters'));
  assert.ok(css.includes('.participation-card:has(#saveStarters)'));
  assert.ok(css.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'));
  assert.ok(css.includes('overflow-y: auto !important'));
  assert.ok(app.includes("if((options.newGameEntry||options.statsEntry)&&validation.valid){statsEntryForm(gameId,quarter,options.preferredMode||'');return}"));
});

test('landscape touch phones get quick-entry layout and unchanged save behavior', () => {
  const media = '(orientation: landscape) and (pointer: coarse) and (max-height: 650px) and (max-width: 1100px)';
  assert.ok(app.includes(media));
  assert.ok(app.includes("quickModalClass('quick-stats-home')"));
  assert.ok(css.includes('.quick-stats-home .quick-latest-history'));
  assert.ok(css.includes('.quick-stats-home .quick-footer'));
  assert.ok(css.includes('.quick-shot-modal #shotCourtRoot .shot-court'));
  assert.ok(css.includes('grid-template-columns: repeat(5, minmax(0, 1fr))'));
  assert.ok(app.includes("quickActionSheet(game,quarter,players.find(item=>item.id===button.dataset.quickPlayer),value)"));
});

test('landscape quick-shot removes the title row, expands the court and keeps Close accessible', () => {
  const shotLayout = css.split('/* Shot input:')[1]?.split('/* Substitution editing:')[0] || '';
  assert.match(shotLayout, /grid-template-rows: auto minmax\(0, 1fr\)/);
  assert.match(shotLayout, /grid-template-areas: "court chosen" "court panel"/);
  assert.doesNotMatch(shotLayout, /"shothead shothead"/);
  assert.match(shotLayout, /\.shot-modal-head > div \{ display: none; \}/);
  assert.match(shotLayout, /\.shot-modal-head \{[\s\S]*?position: absolute;/);
  assert.match(shotLayout, /\.quick-selected-player \{[\s\S]*?padding-right: 62px;/);
  assert.match(shotLayout, /\.shot-close \{[\s\S]*?min-width: 40px;/);
  assert.match(shotLayout, /\.quick-selected-player \{[\s\S]*?display: flex;/);
  assert.match(shotLayout, /container-type: size;/);
  assert.match(shotLayout, /min\(100cqw, calc\(100cqh \* 100 \/ 108\)\)/);
  assert.match(app, /class="btn ghost shot-close"/);
});
