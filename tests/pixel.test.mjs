import test from 'node:test';
import assert from 'node:assert/strict';
import { sprite, pixelText, textWidth } from '../scripts/lib/pixel.mjs';

test('sprite merges a horizontal run into one rect', () => {
  const g = sprite(['AA.'], { A: '#fff' }, 4, 0, 0);
  const rects = g.match(/<rect /g) ?? [];
  assert.equal(rects.length, 1);
  assert.ok(g.includes('width="8"'));
});

test('sprite throws on a character missing from colors', () => {
  assert.throws(() => sprite(['AB'], { A: '#fff' }, 4, 0, 0), /B/);
});

test('pixelText is case-insensitive', () => {
  assert.equal(pixelText('Ab', 4, 0, 0, '#fff'), pixelText('AB', 4, 0, 0, '#fff'));
});

test('pixelText rejects characters the font lacks', () => {
  assert.throws(() => pixelText('É', 4, 0, 0, '#fff'), /pixelText: unsupported character "É"/);
  assert.throws(() => pixelText('😀', 4, 0, 0, '#fff'), /pixelText: unsupported character "😀"/);
});

test('pixelText supports every character the spec copy needs', () => {
  assert.doesNotThrow(() =>
    pixelText("LUIDY T TELES 0123456789 - . : / & · ' % ,", 2, 0, 0, '#fff'));
});

test('textWidth accounts for 1px glyph gaps', () => {
  assert.equal(textWidth('LUIDY', 4), 116);
});
