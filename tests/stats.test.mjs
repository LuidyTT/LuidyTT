import test from 'node:test';
import assert from 'node:assert/strict';
import { renderStats, labelFor, placeholderStats } from '../scripts/build-stats.mjs';
import { pixelText } from '../scripts/lib/pixel.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { sampleStats, sampleLangs } from '../scripts/lib/sample-data.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

test('stats panel is safe svg for typical input', () => {
  const svg = renderStats(sampleStats, sampleLangs);
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 1200 260"'));
});

test('no languages renders NO DATA instead of crashing', () => {
  const svg = renderStats(sampleStats, []);
  assert.ok(svg.includes(pixelText('NO DATA', 3, 600, 100, palette.titaniumDim)));
});

test('awkward language names do not throw', () => {
  assert.doesNotThrow(() =>
    renderStats(sampleStats, [
      { name: 'C#', percent: 40 },
      { name: 'C++', percent: 30 },
      { name: 'Jupyter Notebook', percent: 20 },
      { name: 'Ünïcödé 😀', percent: 10 },
    ]));
});

test('labelFor maps symbols and strips unsupported characters', () => {
  assert.equal(labelFor('C#'), 'C SHARP');
  assert.equal(labelFor('C++'), 'C PLUS');
  assert.equal(labelFor('Java'), 'JAVA');
  assert.equal(labelFor('😀'), 'OTHER');
  assert.ok(labelFor('Jupyter Notebook Extra Long').length <= 14);
});

test('language bars never exceed their track', () => {
  const svg = renderStats(sampleStats, [{ name: 'Java', percent: 100 }, { name: 'X', percent: 250 }]);
  const fills = [...svg.matchAll(/class="lang-fill" data-w="([\d.]+)" data-track="([\d.]+)"/g)];
  assert.equal(fills.length, 2);
  for (const m of fills) assert.ok(+m[1] <= +m[2]);
  assert.equal(+fills[0][1], +fills[0][2]);
});

test('zero longest streak does not divide by zero', () => {
  const svg = renderStats({ total: 0, currentStreak: 0, longestStreak: 0 }, []);
  assert.ok(!/NaN|Infinity/.test(svg));
});

test('null stats render dashes, never invented numbers', () => {
  const svg = renderStats({ total: null, currentStreak: null, longestStreak: null }, []);
  assertSafeSvg(svg);
  assert.ok(!/NaN|Infinity|null/.test(svg));
  assert.ok(svg.includes(pixelText('--', 6, 48, 106, palette.champagne)));
  assert.equal(placeholderStats(), svg);
});

test('long or symbol language names get readable short forms', () => {
  assert.equal(labelFor('F#'), 'F SHARP');
  assert.equal(labelFor('Jupyter Notebook'), 'JUPYTER');
  assert.equal(labelFor('Visual Basic .NET'), 'VB.NET');
  assert.equal(labelFor('Fortran Free Form'), 'FORTRAN FREE');
});

test('a non-finite total renders dashes instead of the letters NAN', () => {
  const svg = renderStats({ total: NaN, currentStreak: 1, longestStreak: 2 }, []);
  assert.ok(svg.includes(pixelText('--', 6, 368, 106, palette.champagne)));
});

test('language bars and the streak gauge grow in once on load', () => {
  const svg = renderStats(sampleStats, sampleLangs);
  assert.equal((svg.match(/<animate attributeName="width"[^>]*fill="freeze"/g) ?? []).length, sampleLangs.length + 1);
});
