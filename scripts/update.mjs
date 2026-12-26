import { writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fetchContribData, fetchLanguages } from './lib/github.mjs';
import { weeklyTotals } from './build-eq.mjs';
import { renderAll } from './lib/render.mjs';
import { themeIdFor } from './lib/calendar.mjs';
import { THEMES } from './lib/themes.mjs';

// Fetch and render everything first; touch the output dir only when all of it succeeded.
export async function update({ login, token, outDir, fetchFn = fetch, now = new Date(), override = {} }) {
  const id = themeIdFor(now, override);
  const [data, langs] = await Promise.all([
    fetchContribData(login, token, fetchFn),
    fetchLanguages(login, token, fetchFn),
  ]);
  const files = renderAll({
    weekly: weeklyTotals(data.days),
    total: data.total,
    stats: data,
    langs,
    theme: id && THEMES[id],
  });

  mkdirSync(outDir, { recursive: true });
  const staged = Object.entries(files).map(([name, svg]) => {
    const final = resolve(outDir, name);
    const tmp = `${final}.tmp`;
    writeFileSync(tmp, svg);
    return [tmp, final];
  });
  for (const [tmp, final] of staged) renameSync(tmp, final);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = process.env.GITHUB_TOKEN;
  const login = process.env.GITHUB_REPOSITORY_OWNER;
  if (!token || !login) {
    console.error('GITHUB_TOKEN and GITHUB_REPOSITORY_OWNER are required');
    process.exit(1);
  }
  const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../assets');
  const override = { theme: process.env.PROFILE_THEME, date: process.env.PROFILE_DATE };
  update({ login, token, outDir, override }).then(
    () => console.log(`updated profile graphics for ${login} (theme: ${themeIdFor(new Date(), override) ?? 'none'})`),
    (err) => {
      console.error(err.message);
      process.exit(1);
    },
  );
}
