import test from 'node:test';
import assert from 'node:assert/strict';
import { palette, frame } from '../scripts/lib/theme.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

test('palette has the titanium tokens', () => {
  assert.equal(palette.bg, '#07090d');
  for (const k of ['bg', 'panel', 'titanium', 'titaniumDim', 'champagne', 'cyan', 'ink']) {
    assert.match(palette[k], /^#[0-9a-f]{6}$/);
  }
});

test('frame draws a titanium border', () => {
  const f = frame(100, 50);
  assert.ok(f.includes('<rect'));
  assert.ok(f.includes(palette.titanium));
});

test('assertSafeSvg accepts a minimal svg', () => {
  assert.doesNotThrow(() => assertSafeSvg('<svg viewBox="0 0 1 1"></svg>'));
});

test('assertSafeSvg rejects unsafe or malformed svg', () => {
  const bad = [
    '<svg viewBox="0 0 1 1"><script></script></svg>',
    '<svg viewBox="0 0 1 1"><foreignObject/></svg>',
    '<svg viewBox="0 0 1 1"><image href="http://x"/></svg>',
    '<svg viewBox="0 0 1 1"><style>@import url(x)</style></svg>',
    '<svg viewBox="0 0 1 1" aria-label="A & B"></svg>',
    '<svg></svg>',
    '<div></div>',
  ];
  for (const b of bad) assert.throws(() => assertSafeSvg(b), b);
  assert.throws(() => assertSafeSvg('<svg viewBox="0 0 1 1">' + 'x'.repeat(400000) + '</svg>'));
});
