import test from 'node:test';
import assert from 'node:assert/strict';
import { renderEq, weeklyTotals, placeholderEq } from '../scripts/build-eq.mjs';
import { pixelText, textWidth } from '../scripts/lib/pixel.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { sampleWeekly } from '../scripts/lib/sample-data.mjs';
import { DELOREAN } from '../scripts/lib/delorean.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

const bars = (svg) =>
  [...svg.matchAll(/<line class="bar" data-x="([\d.]+)" data-w="([\d.]+)" data-h="([\d.]+)"/g)].map(
    (m) => ({ x: +m[1], w: +m[2], h: +m[3] }),
  );

test('eq graph renders safe svg for sample data', () => {
  const svg = renderEq(sampleWeekly(), 855);
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 1200 440"'));
  assert.equal(bars(svg).length, 52);
});

test('zero-contribution year renders flat 2px stubs with no NaN or Infinity', () => {
  const svg = renderEq(Array(52).fill(0), 0);
  assert.ok(!/NaN|Infinity/.test(svg));
  assert.ok(bars(svg).every((b) => b.h === 2));
});

test('one huge outlier week does not flatten the other bars', () => {
  const svg = renderEq([...Array(51).fill(5), 900], 1155);
  const hs = bars(svg).map((b) => b.h);
  assert.equal(hs[51], Math.max(...hs));
  assert.ok(hs.slice(0, 51).every((h) => h > 10));
});

test('54 week columns stay inside the viewBox', () => {
  const b = bars(renderEq(Array(54).fill(3), 162));
  assert.equal(b.length, 54);
  assert.ok(b.every((bar) => bar.x >= 0 && bar.x + bar.w <= 1200));
});

test('empty input renders without bars and without throwing', () => {
  const svg = renderEq([], 0);
  assertSafeSvg(svg);
  assert.equal(bars(svg).length, 0);
});

test('weeklyTotals groups consecutive days into Monday-start weeks', () => {
  const days = Array.from({ length: 14 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 0, 5 + i)).toISOString().slice(0, 10), // 2026-01-05 is a Monday
    count: i + 1,
  }));
  assert.deepEqual(weeklyTotals(days), [28, 77]);
});

test('weeklyTotals keeps at most the last 54 weeks', () => {
  const days = Array.from({ length: 400 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10),
    count: 1,
  }));
  assert.ok(weeklyTotals(days).length <= 54);
});

test('a null total renders the neutral SYNC PENDING placeholder, never a number', () => {
  const svg = renderEq(Array(52).fill(0), null);
  assertSafeSvg(svg);
  assert.ok(!/NaN|Infinity|null/.test(svg));
  assert.ok(svg.includes(pixelText('SYNC PENDING', 3, 1200 - 48 - textWidth('SYNC PENDING', 3), 28, palette.champagne)));
  assert.equal(placeholderEq(), svg);
});

test('a sparse year is not exaggerated: a 1-contribution week stays far below a 100 week', () => {
  const hs = bars(renderEq([...Array(50).fill(0), 1, 100], 101)).map((b) => b.h);
  assert.equal(hs[51], 170);
  assert.ok(hs[50] < 10, `1-contribution week drawn ${hs[50]}px`);
});

test('eq graph has a scanning sweep', () => {
  assert.ok(renderEq(sampleWeekly(), 855).includes('id="scan"'));
});

test('vice-city scene: a striped sun sets behind the bars', () => {
  const svg = renderEq(sampleWeekly(), 855);
  assert.ok(svg.includes('id="sun"'));
  assert.ok((svg.match(/class="slat"/g) ?? []).length >= 6, 'the sun should be cut into slats');
  assert.ok(svg.indexOf('id="sun"') < svg.indexOf('class="bar"'), 'the sun must sit behind the bars');
});

const scene = renderEq(sampleWeekly(), 855);

test('retrowave: the road is a perspective trapezoid that narrows to the horizon', () => {
  const m = scene.match(/<polygon id="road" points="([^"]+)"/);
  assert.ok(m, 'no road');
  const [tl, tr, br, bl] = m[1].split(' ').map((p) => p.split(',').map(Number));
  assert.equal(tl[1], 276, 'the road must start on the horizon line');
  assert.ok(tr[0] - tl[0] < (br[0] - bl[0]) / 10, 'the far end must be far narrower than the near end');
  assert.equal((tl[0] + tr[0]) / 2, 600, 'vanishing point is centred');
});

test('retrowave: lane dashes and grid lines rush toward the viewer, growing as they come', () => {
  const lane = scene.slice(scene.indexOf('id="lane"'), scene.indexOf('id="grid"'));
  assert.ok((lane.match(/<rect class="dash"/g) ?? []).length >= 5);
  for (const attr of ['y', 'height', 'width', 'x']) {
    assert.ok(lane.includes(`<animate attributeName="${attr}"`), `dashes do not animate ${attr}`);
  }
  assert.match(lane, /keySplines="0\.55 0 1 0\.45"/, 'dashes should accelerate like perspective');
  const grid = scene.slice(scene.indexOf('id="grid"'));
  assert.ok((grid.match(/<rect class="gridline"/g) ?? []).length >= 6);
});

test('retrowave: palm trees fly past on both sides of the road, growing, behind the bars', () => {
  assert.ok(scene.indexOf('id="palms"') < scene.indexOf('class="bar"'));
  const palms = [...scene.matchAll(/<g class="palm" data-side="([LR])"[\s\S]*?<\/g><\/g>/g)];
  assert.equal(palms.length, 6);
  assert.equal(palms.filter((p) => p[1] === 'L').length, 3);
  assert.equal(palms.filter((p) => p[1] === 'R').length, 3);
  for (const [block] of palms) {
    assert.match(block, /<animateTransform attributeName="transform" type="translate"/);
    assert.match(block, /<animateTransform attributeName="transform" type="scale"/);
  }
});

test('retrowave: palms start small at the horizon and end large and off to the side', () => {
  const left = scene.match(/data-side="L"[\s\S]*?type="translate" values="([\d.\- ]+);([\d.\- ]+)"[\s\S]*?type="scale" values="([\d.]+);([\d.]+)"/);
  const right = scene.match(/data-side="R"[\s\S]*?type="translate" values="([\d.\- ]+);([\d.\- ]+)"[\s\S]*?type="scale" values="([\d.]+);([\d.]+)"/);
  for (const [m, dir] of [[left, -1], [right, 1]]) {
    const [x0, y0] = m[1].split(' ').map(Number);
    const [x1, y1] = m[2].split(' ').map(Number);
    assert.equal(y0, 276, 'palms are born on the horizon');
    assert.equal(y1, 440, 'palms leave at the bottom of the frame');
    assert.ok(Math.abs(x0 - 600) < 30, 'palms are born near the vanishing point');
    assert.ok((x1 - 600) * dir > 600, 'palms leave well outside the road');
    assert.ok(+m[4] > +m[3] * 10, 'palms grow by an order of magnitude');
  }
});

test('retrowave: the car is a DeLorean seen from behind, centred on the road', () => {
  assert.ok(scene.includes('<g id="delorean" data-center="600"'));
  assert.ok(scene.includes('id="underglow"'));
  assert.ok(scene.includes('id="taillights"'), 'tail lights should glow');
});

const cell = (r, c) => DELOREAN[r][c];
const count = (ch) => DELOREAN.join('').split(ch).length - 1;

test('the DeLorean sprite is 50x30 and perfectly symmetric', () => {
  assert.equal(DELOREAN.length, 30);
  for (const row of DELOREAN) {
    assert.equal(row.length, 50);
    assert.equal(row, [...row].reverse().join(''), `row is not symmetric: ${row}`);
  }
});

test('DeLorean: louvered rear window alternating dark slots and light slats', () => {
  // Down the middle of the window: dark / light / dark / light ... like the real car.
  const column = [1, 2, 3, 4, 5, 6, 7].map((r) => cell(r, 24));
  assert.deepEqual(column, ['D', 'M', 'D', 'W', 'D', 'M', 'D']);
  // The window widens toward the bottom, and small mirrors sit at its lower corners.
  const firstGlass = (r) => DELOREAN[r].search(/[DMW]/);
  assert.ok(firstGlass(1) > firstGlass(7), 'the window frame should slope outward going down');
  assert.equal(cell(8, 5), 'L');
  assert.equal(cell(8, 44), 'L');
});

test('DeLorean: grid tail lights (amber outside, red inside, white reverse) around a plate panel', () => {
  assert.ok(count('R') >= 30, 'red grid cells');
  assert.ok(count('A') >= 6, 'amber indicator cells');
  for (const r of [11, 13, 15]) {
    assert.equal(cell(r, 4), 'A');
    assert.equal(cell(r, 8), 'R');
    assert.equal(cell(r, 15), 'W'); // reverse light
  }
  for (const r of [12, 14]) assert.ok(!DELOREAN[r].slice(3, 17).includes('R'), 'dark separator rows between the light rows');
  for (let r = 11; r <= 15; r++) {
    assert.equal(DELOREAN[r].slice(20, 30), 'WWWWWWWWWW', 'license plate');
    assert.equal(DELOREAN[r].slice(17, 20), 'NNN', 'slate panel around the plate');
  }
});

test('DeLorean: dark lower bumper with a row of vents, then tread-patterned tires at the corners', () => {
  for (const r of [17, 18, 19, 20]) assert.ok(DELOREAN[r].split('G').length - 1 >= 40, `bumper row ${r}`);
  assert.ok(DELOREAN[22].includes('VV'), 'vent slots');
  for (const r of [23, 24, 25, 26, 27, 28]) {
    assert.match(DELOREAN[r].slice(1, 9), /^[KT]{8}$/, `tire row ${r}`);
  }
  assert.ok(DELOREAN[24].slice(1, 9).includes('T'), 'tires need a tread pattern');
});

test('the sun is wider and centred on the vanishing point', () => {
  const m = scene.match(/<clipPath id="suncut"><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/);
  assert.equal(+m[1], 600);
  assert.equal(+m[2], 276);
  assert.ok(+m[3] >= 140);
});

test('the new scene does not break the placeholder', () => {
  assertSafeSvg(placeholderEq());
});
