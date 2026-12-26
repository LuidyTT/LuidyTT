import test from 'node:test';
import assert from 'node:assert/strict';
import { renderContact, LINKEDIN_URL } from '../scripts/build-contact.mjs';
import { pixelText, textWidth } from '../scripts/lib/pixel.mjs';
import { palette } from '../scripts/lib/theme.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';

const svg = renderContact();

test('contact panel is safe svg with the expected viewBox', () => {
  assertSafeSvg(svg);
  assert.ok(svg.includes('viewBox="0 0 900 160"'));
});

test('the LinkedIn handle is taken from the real profile URL', () => {
  assert.equal(LINKEDIN_URL, 'https://www.linkedin.com/in/luidy-t-teles-a3721b375');
  const handle = LINKEDIN_URL.split('/').pop().toUpperCase();
  assert.match(svg, new RegExp(`data-handle="${handle}"`));
  assert.ok(svg.includes(pixelText(handle, 2, 262, 92, palette.titaniumDim)));
});

test('shows the LinkedIn button label and the tagline on two lines', () => {
  assert.ok(svg.includes(pixelText('LINKEDIN', 4, 262, 56, palette.champagne)));
  assert.ok(svg.includes(pixelText('ENGINEERING IDEAS', 2, 590, 56, palette.titanium)));
  assert.ok(svg.includes(pixelText('INTO REALITY', 2, 590, 76, palette.titanium)));
});

test('nothing overflows: the handle fits inside its button and the text stays inside the panel', () => {
  const handle = LINKEDIN_URL.split('/').pop().toUpperCase();
  const btn = svg.match(/<g class="button"[^>]*>\s*<rect x="(\d+)" y="\d+" width="(\d+)"/);
  assert.ok(btn, 'button not found');
  const [bx, bw] = [+btn[1], +btn[2]];
  assert.ok(262 + textWidth(handle, 2) <= bx + bw - 12, `handle ends at ${262 + textWidth(handle, 2)} but the button ends at ${bx + bw}`);
  assert.ok(bx + bw < 590, 'button runs into the text column');
  for (const t of ['ENGINEERING IDEAS', 'INTO REALITY', 'OPEN CHANNEL', 'GOIANIA - BR']) {
    assert.ok(590 + textWidth(t, 2) <= 900 - 40, `${t} overflows the panel`);
  }
});

test('an antenna transmits: three rings expand and fade, out of phase', () => {
  const rings = [...svg.matchAll(/<circle class="ring"[\s\S]*?<\/circle>/g)].map((m) => m[0]);
  assert.equal(rings.length, 3);
  for (const r of rings) {
    assert.match(r, /<animate attributeName="r"/);
    assert.match(r, /<animate attributeName="opacity"/);
  }
  const begins = rings.map((r) => r.match(/begin="(-?[\d.]+)s"/)[1]);
  assert.equal(new Set(begins).size, 3);
});

test('the accessible text names the person and the network', () => {
  const label = svg.match(/aria-label="([^"]+)"/)[1];
  assert.ok(label.includes('LinkedIn') && label.includes('Luidy T Teles'));
});
