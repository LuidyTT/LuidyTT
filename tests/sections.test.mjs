import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderHeader, renderGarage, writeSections } from '../scripts/build-sections.mjs';
import { pixelText, textWidth } from '../scripts/lib/pixel.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

test('header is safe svg and draws "NN // TITLE"', () => {
  const svg = renderHeader('01', 'ABOUT ME');
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 1200 56"'));
  assert.ok(svg.includes(pixelText('01 // ABOUT ME', 4, 48, 12, palette.titanium)));
});

test('header tag is right-aligned when given and absent otherwise', () => {
  const tag = 'LANGUAGES / TOOLS';
  const x = 1200 - 48 - textWidth(tag, 2);
  assert.ok(renderHeader('02', 'STACK', tag).includes(pixelText(tag, 2, x, 22, palette.titaniumDim)));
  assert.ok(!renderHeader('02', 'STACK').includes(pixelText(tag, 2, x, 22, palette.titaniumDim)));
});

test('header rejects text the pixel font cannot draw', () => {
  assert.throws(() => renderHeader('03', 'PROJETOS ÚNICOS'), /unsupported character/);
});

test('garage strip is safe svg, animated, in the required artist order', () => {
  const svg = renderGarage();
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 1200 170"'));
  assert.ok(svg.includes('<animate'));
  const chips = [...svg.matchAll(/class="chip" data-name="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(chips, ['CALVIN HARRIS', 'DAVID GUETTA', 'ALOK', 'IMAGINE DRAGONS']);
});

test('garage strip shows Titanium now playing', () => {
  assert.ok(renderGarage().includes(pixelText('TITANIUM - DAVID GUETTA', 5, 48, 52, palette.champagne)));
});

test('garage strip is only the compact now-playing radio, with no motorsport tiles', () => {
  const svg = renderGarage();
  assert.ok(!svg.includes('class="tile"'));
  assert.ok(!/FERRARI|LAMBORGHINI|LE MANS/i.test(svg));
  assert.match(svg, /<animate attributeName="width"[^>]*dur="30s"/); // progress bar still runs
});

test('writeSections writes five headers (no projects) and the garage strip', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sections-'));
  writeSections(dir);
  assert.ok(!existsSync(join(dir, 'header-06.svg')), 'there is no sixth header any more');
  const titles = ['01 // ABOUT ME', '02 // STACK', '03 // TELEMETRY', '04 // GARAGE & SOUND', '05 // CONTACT'];
  titles.forEach((t, i) => {
    assert.ok(readFileSync(join(dir, `header-0${i + 1}.svg`), 'utf8').includes(pixelText(t, 4, 48, 12, palette.titanium)), t);
  });
  for (const f of ['header-01', 'header-02', 'header-03', 'header-04', 'header-05', 'garage']) {
    assert.ok(existsSync(join(dir, `${f}.svg`)), f);
    assertSafeSvg(readFileSync(join(dir, `${f}.svg`), 'utf8'));
  }
});

test('header rule has a travelling light pulse', () => {
  assert.match(renderHeader('01', 'ABOUT ME'), /<animateTransform[^>]*attributeName="transform"/);
});
