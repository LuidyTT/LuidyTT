import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderAll } from './lib/render.mjs';
import { THEMES } from './lib/themes.mjs';
import { themeIdFor } from './lib/calendar.mjs';
import { sampleWeekly, sampleStats, sampleLangs } from './lib/sample-data.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const order = [
  'banner', 'header-01', 'about', 'languages', 'header-02', 'header-03', 'eq', 'stats', 'header-04', 'garage', 'header-05', 'contact',
];
// --theme=ID draws that theme with sample data into preview/, leaving assets/ alone.
const id = process.argv.find((a) => a.startsWith('--theme='))?.slice(8);
let dir = 'assets';
let out = 'preview.html';
if (id) {
  themeIdFor(new Date(), { theme: id }); // rejects unknown ids
  dir = `preview/themes/${id}`;
  out = `preview-${id}.html`;
  mkdirSync(resolve(root, dir), { recursive: true });
  const files = renderAll({
    weekly: sampleWeekly(), total: sampleStats.total, stats: sampleStats, langs: sampleLangs, theme: THEMES[id] ?? null,
  });
  for (const [name, svg] of Object.entries(files)) writeFileSync(resolve(root, dir, name), svg);
}
const present = order.filter((n) => existsSync(resolve(root, dir, `${n}.svg`)));
const imgs = present.map((n) => `<img src="${dir}/${n}.svg" alt="${n}">`).join('\n');

const html = `<!doctype html><meta charset="utf-8"><title>profile preview</title>
<style>
  body{margin:0;background:#07090d;display:flex;gap:40px;padding:24px;align-items:flex-start}
  .col{display:flex;flex-direction:column;gap:12px}
  .col img{width:100%;display:block}
  .desktop{width:900px}.mobile{width:390px}
</style>
<div class="col desktop">${imgs}</div>
<div class="col mobile">${imgs}</div>
`;
writeFileSync(resolve(root, out), html);
console.log(`wrote ${out} with: ${present.join(', ')}`);
