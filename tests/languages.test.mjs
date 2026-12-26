import test from 'node:test';
import assert from 'node:assert/strict';
import { renderLanguages, flagCells, FLAG } from '../scripts/build-languages.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

const svg = renderLanguages();

const rows = () =>
  [...svg.matchAll(/<g class="lang" data-code="([^"]+)" data-name="([^"]+)" data-level="([^"]+)" data-lit="(\d)">([\s\S]*?)<!--end-lang-->/g)].map(
    (m) => ({ code: m[1], name: m[2], level: m[3], lit: +m[4], body: m[5] }),
  );

test('language panel is safe svg with the expected viewBox', () => {
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 1200 230"'));
  assert.ok(!/NaN|Infinity/.test(svg));
});

test('Portuguese is native and English is intermediate, in that order', () => {
  assert.deepEqual(
    rows().map((x) => [x.code, x.name, x.level]),
    [['PT-BR', 'PORTUGUESE', 'NATIVE'], ['EN', 'ENGLISH', 'INTERMEDIATE']],
  );
});

test('each language is a flag: Brazil for Portuguese, the USA for English', () => {
  const [pt, en] = rows();
  assert.match(pt.body, /<g class="flag" data-country="BR"/);
  assert.match(en.body, /<g class="flag" data-country="US"/);
});

test('the flags use their real colors', () => {
  const [pt, en] = rows();
  for (const c of [FLAG.green, FLAG.yellow, FLAG.blue, FLAG.white]) assert.ok(pt.body.includes(c), `Brazil is missing ${c}`);
  for (const c of [FLAG.red, FLAG.white, FLAG.navy]) assert.ok(en.body.includes(c), `USA is missing ${c}`);
});

test('Brazil: green field, yellow rhombus, blue disc with a white band', () => {
  const br = flagCells('BR');
  assert.equal(br.length, 30);
  assert.equal(br[0].length, 42);
  assert.equal(br[0][0], 'green');
  assert.equal(br[29][41], 'green');
  assert.equal(br[14][20], 'blue');
  assert.equal(br[14][4], 'yellow'); // near the left tip of the rhombus
  assert.ok(br.flat().includes('white'), 'the band is missing');
});

test('USA: 13 alternating stripes starting and ending red, navy canton with white stars', () => {
  const us = flagCells('US');
  assert.equal(us.length, 26);
  assert.equal(us[0][45], 'red');
  assert.equal(us[2][45], 'white');
  assert.equal(us[24][45], 'red');
  assert.equal(us[25][45], 'red');
  assert.equal(us[10][2], 'navy');
  assert.ok(us.slice(0, 14).flatMap((r) => r.slice(0, 20)).includes('white'), 'stars are missing');
});

test('signal meter follows fluency: native is full, intermediate is partial and still growing', () => {
  const [pt, en] = rows();
  assert.equal(pt.lit, 5);
  assert.equal(en.lit, 3);
  for (const r of [pt, en]) {
    assert.equal((r.body.match(/class="seg on"/g) ?? []).length, r.lit, `${r.code} lit segments`);
    assert.equal((r.body.match(/class="seg (on|off|grow)"/g) ?? []).length, 5, `${r.code} total segments`);
  }
  assert.equal((en.body.match(/class="seg grow"/g) ?? []).length, 1);
  assert.equal((pt.body.match(/class="seg grow"/g) ?? []).length, 0);
});

test('every flag waves: each column ripples out of phase', () => {
  for (const r of rows()) {
    const waves = r.body.match(/<animateTransform attributeName="transform" type="translate"/g) ?? [];
    assert.ok(waves.length >= 40, `${r.code} flag has only ${waves.length} waving columns`);
  }
});

test('the waves are offset from each other so it reads as a ripple', () => {
  const begins = [...rows()[0].body.matchAll(/begin="(-?[\d.]+)s"/g)].map((m) => +m[1]);
  assert.ok(new Set(begins).size >= 20, 'columns share the same phase');
});

test('a still frame shows a flat flag (no static offsets on the columns)', () => {
  for (const r of rows()) assert.ok(!/<g transform="translate\(0 -?\d/.test(r.body));
});
