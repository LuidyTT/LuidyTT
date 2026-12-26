import test from 'node:test';
import assert from 'node:assert/strict';
import { renderAll } from '../scripts/lib/render.mjs';
import { THEMES } from '../scripts/lib/themes.mjs';
import { THEME_IDS } from '../scripts/lib/calendar.mjs';
import { renderBanner } from '../scripts/build-banner.mjs';
import { renderEq } from '../scripts/build-eq.mjs';
import { renderAbout } from '../scripts/build-about.mjs';
import { sampleWeekly, sampleStats, sampleLangs } from '../scripts/lib/sample-data.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

const input = { weekly: sampleWeekly(), total: sampleStats.total, stats: sampleStats, langs: sampleLangs };
const plain = renderAll(input);

test('without a theme every graphic matches its builder', () => {
  assert.deepEqual(Object.keys(plain).sort(), [
    'about.svg', 'banner.svg', 'contact.svg', 'eq.svg', 'garage.svg',
    'header-01.svg', 'header-02.svg', 'header-03.svg', 'header-04.svg', 'header-05.svg',
    'languages.svg', 'stats.svg',
  ]);
  assert.equal(plain['banner.svg'], renderBanner());
  assert.equal(plain['eq.svg'], renderEq(input.weekly, input.total));
  assert.equal(plain['about.svg'], renderAbout());
});

test('a theme touches every graphic and swaps the champagne outside the banner', () => {
  for (const id of THEME_IDS) {
    const out = renderAll({ ...input, theme: THEMES[id] });
    for (const [name, svg] of Object.entries(out)) {
      assertSafeSvg(svg);
      if (name !== 'banner.svg') assert.ok(!svg.includes(palette.champagne), `${id} ${name}`);
      assert.notEqual(svg, plain[name], `${id} ${name}`);
    }
    assert.ok(out['eq.svg'].includes(`data-theme="${id}"`), id);
    assert.ok(out['eq.svg'].includes(`stop-color="${THEMES[id].bars[0]}"`), id);
  }
});
