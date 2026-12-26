import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../scripts/lib/themes.mjs';
import { THEME_IDS } from '../scripts/lib/calendar.mjs';
import { renderBanner } from '../scripts/build-banner.mjs';
import { pixelText } from '../scripts/lib/pixel.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

test('every theme dresses the banner and keeps the name', () => {
  for (const id of THEME_IDS) {
    const t = THEMES[id];
    const svg = renderBanner(t);
    assertSafeSvg(svg);
    assert.equal(t.id, id);
    assert.ok(svg.includes(pixelText(t.greeting, 3, 64, 28, palette.titaniumDim)), id);
    assert.ok(svg.includes(`<g class="decor" data-theme="${id}"`), id);
    assert.ok(svg.includes(pixelText('LUIDY T TELES', 7, 48, 104, palette.champagne)), id);
    assert.match(t.banner(), /<animate/, id);
    assert.ok(t.road().includes(`data-theme="${id}"`), id);
    assert.equal(t.banner(), t.banner(), id);
  }
});

test('without a theme the banner has no decoration', () => {
  assert.equal(renderBanner(null), renderBanner());
  assert.ok(!renderBanner().includes('class="decor"'));
  assert.ok(renderBanner().includes(pixelText('// SYSTEM ONLINE', 3, 64, 28, palette.titaniumDim)));
});
