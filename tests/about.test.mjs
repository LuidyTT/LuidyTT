import test from 'node:test';
import assert from 'node:assert/strict';
import { renderAbout, ABOUT_LINES, ABOUT_MODULES } from '../scripts/build-about.mjs';
import { textWidth } from '../scripts/lib/pixel.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

const svg = renderAbout();

test('about panel is safe svg with the expected viewBox', () => {
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 900 298"'));
});

test('every line of the original About content survives, drawn as typed lines', () => {
  const unescape = (s) => s.replace(/&amp;/g, '&');
  const drawn = [...svg.matchAll(/<g class="line" data-text="([^"]+)"/g)].map((m) => unescape(m[1]));
  assert.deepEqual(drawn, ABOUT_LINES);
  const all = ABOUT_LINES.join(' ');
  for (const must of ['JAVA', 'REACT', 'NODE.JS', 'BLENDER', 'ADOBE', 'AUTOMOTIVE', 'BILINGUAL', 'GAMING', 'OPEN SOURCE', 'ETHICAL']) {
    assert.ok(all.includes(must), `${must} is missing from the About lines`);
  }
});

test('the finished text is visible without animation (static clip width = full line)', () => {
  ABOUT_LINES.forEach((text, i) => {
    const m = svg.match(new RegExp(`<clipPath id="line-${i}"><rect[^>]*width="(\\d+)"`));
    assert.ok(m, `line ${i} has no clip`);
    assert.equal(+m[1], textWidth(text, 3), `line ${i} static width`);
  });
});

test('each line is typed in on a loop, and a cursor follows the typing', () => {
  const typed = svg.match(/<animate attributeName="width" calcMode="discrete"/g) ?? [];
  assert.equal(typed.length, ABOUT_LINES.length);
  assert.match(svg, /id="cursor"[\s\S]*?<animate attributeName="x" calcMode="discrete"/);
  assert.match(svg, /id="cursor"[\s\S]*?<animate attributeName="y" calcMode="discrete"/);
});

test('lines are typed one after another, never all at once', () => {
  const firstChange = [...svg.matchAll(/<animate attributeName="width" calcMode="discrete" values="[^"]*" keyTimes="([^"]+)"/g)]
    .map((m) => m[1].split(';').map(Number)[1]);
  for (let i = 1; i < firstChange.length; i++) {
    assert.ok(firstChange[i] > firstChange[i - 1], `line ${i} starts typing before line ${i - 1}`);
  }
});

test('the four modules are chips with a LED, in order', () => {
  const chips = [...svg.matchAll(/<g class="chip" data-name="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  assert.deepEqual(chips, ABOUT_MODULES);
  assert.deepEqual(ABOUT_MODULES, ['JAVA & WEB', 'FULL-STACK', 'ETHICAL TECH', '3D & DESIGN']);
  assert.equal((svg.match(/class="led"/g) ?? []).length, 4);
});

test('chips fit inside the panel', () => {
  for (const m of svg.matchAll(/<g class="chip" data-name="[^"]+" data-right="(\d+)"/g)) {
    assert.ok(+m[1] <= 900 - 40, `chip ends at ${m[1]}`);
  }
});

test('the full sentence is available as accessible text', () => {
  const label = svg.match(/aria-label="([^"]+)"/)[1];
  for (const must of ['Java', 'React', 'Node.js', 'Blender', 'Adobe Creative Suite', 'automotive design', 'Bilingual', 'open source']) {
    assert.ok(label.includes(must), `${must} missing from aria-label`);
  }
});
