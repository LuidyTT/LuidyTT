import test from 'node:test';
import assert from 'node:assert/strict';
import { landmarks } from '../scripts/lib/landmarks.mjs';
import { renderBanner } from '../scripts/build-banner.mjs';

const GROUND = 340;

test('draws the two Goiania landmark groups: the crossing spires and the Oscar Niemeyer center', () => {
  const { svg, bounds } = landmarks(GROUND);
  assert.deepEqual(bounds.map((b) => b.id), ['lm-spires', 'lm-ccon']);
  for (const b of bounds) assert.ok(svg.includes(`id="${b.id}"`), b.id);
});

test('the center has a dome, a tall cone and a long low building', () => {
  const { svg } = landmarks(GROUND);
  for (const part of ['ccon-dome', 'ccon-cone', 'ccon-hall']) assert.ok(svg.includes(`id="${part}"`), part);
});

test('the spires cross: three slender spires', () => {
  const { svg } = landmarks(GROUND);
  assert.equal((svg.match(/class="spire"/g) ?? []).length, 3);
});

test('landmarks stay clear of the title block and the helicopter', () => {
  for (const b of landmarks(GROUND).bounds) {
    assert.ok(b.x0 >= 410, `${b.id} starts at ${b.x0}, over the title`);
    assert.ok(b.x1 <= 880, `${b.id} ends at ${b.x1}, over the helicopter`);
    assert.ok(b.top >= 160, `${b.id} top ${b.top} collides with the name line`);
    assert.ok(b.top < GROUND - 60, `${b.id} is too low to read as a landmark`);
  }
});

test('spire tips glow and blink like the night photo', () => {
  assert.ok(/<animate attributeName="opacity"/.test(landmarks(GROUND).svg));
});

test('the banner includes the landmarks behind the city', () => {
  const svg = renderBanner();
  assert.ok(svg.includes('id="lm-spires"') && svg.includes('id="lm-ccon"'));
  assert.ok(svg.indexOf('id="lm-ccon"') < svg.indexOf('id="popups"'), 'landmarks must sit behind the car');
});

import { CITY } from '../scripts/lib/landmarks.mjs';

const spirePolys = () =>
  [...landmarks(GROUND).svg.matchAll(/<polygon class="spire" points="([^"]+)"/g)].map((m) => {
    const [bl, br, tip] = m[1].split(' ').map((p) => p.split(',').map(Number));
    return { mid: (bl[0] + br[0]) / 2, width: br[0] - bl[0], tipX: tip[0], height: bl[1] - tip[1] };
  });

test('the spires match the photo: two lean right, one leans left across them, the right one is tallest', () => {
  const s = spirePolys();
  assert.equal(s.length, 3);
  assert.equal(s.filter((p) => p.tipX > p.mid).length, 2);
  assert.equal(s.filter((p) => p.tipX < p.mid).length, 1);
  const tallest = s.reduce((a, b) => (b.height > a.height ? b : a));
  assert.ok(tallest.tipX > tallest.mid, 'the tallest blade leans right');
  const left = s.find((p) => p.tipX < p.mid);
  // In the photo the left-leaning tip rises almost directly above the left-most base.
  const leftBase = Math.min(...s.filter((p) => p.tipX > p.mid).map((p) => p.mid));
  assert.ok(Math.abs(left.tipX - leftBase) <= 8, `left tip ${left.tipX} vs left base ${leftBase}`);
});

test('the spires are broad blades, not wires', () => {
  for (const p of spirePolys()) assert.ok(p.width >= 24, `blade only ${p.width}px wide at the base`);
});

test('the spires are painted in the city skyline color so they sit in the background', () => {
  const svg = landmarks(GROUND).svg;
  const group = svg.slice(svg.indexOf('id="lm-spires"'), svg.indexOf('id="lm-ccon"'));
  assert.equal((group.match(new RegExp(`fill="${CITY}"`, 'g')) ?? []).length >= 4, true); // 3 blades + plinth
  assert.ok(!/stroke="#d9bf8c"/.test(group), 'no gold outline on the blades');
});

test('the banner skyline uses the same color', () => {
  assert.ok(renderBanner().includes(`fill="${CITY}"`));
});

test('the Oscar Niemeyer center is also painted in the city color, red cone included', () => {
  const svg = landmarks(GROUND).svg;
  const group = svg.slice(svg.indexOf('id="lm-ccon"'));
  for (const part of ['ccon-dome', 'ccon-cone']) {
    assert.match(group, new RegExp(`id="${part}"[^>]*fill="${CITY}"`), part);
  }
  assert.match(group, new RegExp(`<g id="ccon-hall"><rect[^>]*fill="${CITY}"`));
  assert.ok(!/#4a262c|#8a4a50/.test(group), 'no red left on the cone');
});
