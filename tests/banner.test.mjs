import test from 'node:test';
import assert from 'node:assert/strict';
import { renderBanner } from '../scripts/build-banner.mjs';
import { pixelText } from '../scripts/lib/pixel.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

const svg = renderBanner();

test('banner is a safe svg with the 1200x400 viewBox', () => {
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 1200 400"'));
});

test('banner has at least 4 SMIL animations on a 10s master loop', () => {
  const n = (svg.match(/<animate(Transform)?\s/g) ?? []).length;
  assert.ok(n >= 4, `only ${n} animations`);
  assert.ok(svg.includes('dur="10s"'));
  assert.ok(svg.includes('repeatCount="indefinite"'));
});

test('banner draws the title in pixels', () => {
  assert.ok(svg.includes(pixelText('LUIDY T TELES', 7, 48, 104, palette.champagne)));
  assert.ok(svg.includes(pixelText('SOFTWARE ENGINEER', 3, 48, 176, palette.titanium)));
});

test('banner embeds no raster images or external links', () => {
  assert.ok(!svg.includes('<image'));
  assert.ok(!/href=|url\(\s*['"]?http/.test(svg));
});

test('banner static attributes show the finished scene', () => {
  // SMIL-less renderers must see the end state: visible pad lights and raised headlights.
  assert.match(svg, /id="pad-lights"[^>]*opacity="1"/);
  assert.match(svg, /id="beam"[^>]*opacity="0\.4"/);
});

test('banner has ambient life: radar, twinkling stars, a passing aircraft', () => {
  assert.ok(svg.includes('id="radar"'));
  assert.ok(svg.includes('id="aircraft"'));
  assert.ok((svg.match(/<animate(Transform)?\s/g) ?? []).length >= 20);
});
