import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readme = readFileSync(resolve(root, 'README.md'), 'utf8');

test('every local asset referenced by the README exists', () => {
  const local = [...readme.matchAll(/src="(assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(local.length >= 9);
  for (const p of local) assert.ok(existsSync(resolve(root, p)), p);
});

test('banner comes first and the five section headers follow in order', () => {
  const first = readme.match(/<img[^>]*src="([^"]+)"/)[1];
  assert.equal(first, 'assets/banner.svg');
  const nums = [...readme.matchAll(/assets\/header-0(\d)\.svg/g)].map((m) => m[1]);
  assert.deepEqual(nums, ['1', '2', '3', '4', '5']);
});

test('telemetry, garage and contact assets sit under their own headers', () => {
  const at = (s) => readme.indexOf(s);
  assert.ok(at('header-03.svg') < at('assets/eq.svg'));
  assert.ok(at('assets/eq.svg') < at('assets/stats.svg'));
  assert.ok(at('assets/stats.svg') < at('header-04.svg'));
  assert.ok(at('header-04.svg') < at('assets/garage.svg'));
  assert.ok(at('assets/garage.svg') < at('header-05.svg'));
  assert.ok(at('header-05.svg') < at('assets/contact.svg'));
});

test('there is no projects section: the pinned GitHub repos below the README cover it', () => {
  assert.ok(!/PLACEHOLDER|PROJECT SLOT|header-0\d\.svg[^>]*Projects/i.test(readme));
});

test('contact is a designed panel that links to LinkedIn, with the visitor counter kept', () => {
  assert.match(
    readme,
    /<a href="https:\/\/www\.linkedin\.com\/in\/luidy-t-teles-a3721b375"[^>]*>\s*<img src="assets\/contact\.svg"/,
  );
  assert.ok(readme.includes('page_id=luidytt.luidytt'));
  assert.ok(!readme.includes('img.shields.io'), 'the plain shields badge should be gone');
});

test('all 13 original skill icons are kept', () => {
  for (const s of ['java', 'javascript', 'typescript', 'spring', 'angular', 'html5', 'css3', 'git', 'postgresql', 'photoshop', 'premierepro', 'illustrator', 'blender']) {
    assert.ok(readme.includes(`/icons/${s}/${s}-original.svg`), s);
  }
});

test('every image has a non-empty alt', () => {
  const imgs = readme.match(/<img[^>]*>/g) ?? [];
  assert.ok(imgs.length > 0);
  for (const tag of imgs) assert.match(tag, /alt="[^"]+"/, tag);
});

test('no off-theme motifs', () => {
  assert.ok(!/rock|western|faroeste|dark fantasy/i.test(readme));
});

test('the language panel sits inside the About block, between headers 01 and 02', () => {
  const at = (s) => readme.indexOf(s);
  assert.ok(at('header-01.svg') < at('assets/languages.svg'));
  assert.ok(at('assets/languages.svg') < at('header-02.svg'));
  assert.match(readme, /<img src="assets\/languages\.svg"[^>]*alt="[^"]*Portuguese[^"]*English/);
});

import { ABOUT_ALT } from '../scripts/build-about.mjs';

test('the About text is the animated panel, and the full sentence stays in its alt text', () => {
  const at = (s) => readme.indexOf(s);
  assert.ok(at('header-01.svg') < at('assets/about.svg'));
  assert.ok(at('assets/about.svg') < at('assets/languages.svg'));
  assert.ok(readme.includes(`alt="${ABOUT_ALT}"`));
  assert.ok(!/<table>[\s\S]*Java &amp; Web/.test(readme), 'the plain module table should be replaced by the panel');
});
