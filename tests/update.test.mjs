import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { update } from '../scripts/update.mjs';
import { assertSafeSvg } from './helpers/svg.mjs';
import { renderBanner } from '../scripts/build-banner.mjs';

const calendarBody = {
  data: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 6,
          weeks: [
            {
              contributionDays: [1, 2, 3].map((c, i) => ({ date: `2026-03-0${i + 2}`, contributionCount: c })),
            },
          ],
        },
      },
    },
  },
};
const langBody = {
  data: { user: { repositories: { nodes: [{ languages: { edges: [{ size: 10, node: { name: 'Java' } }] } }] } } },
};

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const mock = ({ calendar = () => ok(calendarBody), langs = () => ok(langBody) } = {}) =>
  async (_url, init) => (JSON.parse(init.body).query.includes('contributionCalendar') ? calendar() : langs());

function seeded() {
  const dir = mkdtempSync(join(tmpdir(), 'update-'));
  writeFileSync(join(dir, 'eq.svg'), 'OLD-EQ');
  writeFileSync(join(dir, 'stats.svg'), 'OLD-STATS');
  return dir;
}

test('success writes every svg and leaves no temp files', async () => {
  const dir = seeded();
  await update({ login: 'u', token: 't', outDir: dir, fetchFn: mock() });
  assertSafeSvg(readFileSync(join(dir, 'eq.svg'), 'utf8'));
  assertSafeSvg(readFileSync(join(dir, 'stats.svg'), 'utf8'));
  assert.equal(readdirSync(dir).length, 12);
  assert.ok(readdirSync(dir).every((f) => f.endsWith('.svg')));
});

test('a 403 leaves the previous svgs byte-identical and rejects', async () => {
  const dir = seeded();
  const fetchFn = mock({ calendar: () => ({ ok: false, status: 403, json: async () => ({}) }) });
  await assert.rejects(update({ login: 'u', token: 't', outDir: dir, fetchFn }), /403/);
  assert.equal(readFileSync(join(dir, 'eq.svg'), 'utf8'), 'OLD-EQ');
  assert.equal(readFileSync(join(dir, 'stats.svg'), 'utf8'), 'OLD-STATS');
});

test('a language failure after a good calendar writes nothing', async () => {
  const dir = seeded();
  const fetchFn = mock({ langs: () => ({ ok: false, status: 502, json: async () => ({}) }) });
  await assert.rejects(update({ login: 'u', token: 't', outDir: dir, fetchFn }), /502/);
  assert.equal(readFileSync(join(dir, 'eq.svg'), 'utf8'), 'OLD-EQ');
  assert.equal(readFileSync(join(dir, 'stats.svg'), 'utf8'), 'OLD-STATS');
});

test('a user with no public languages still produces a stats panel', async () => {
  const dir = seeded();
  const fetchFn = mock({ langs: () => ok({ data: { user: { repositories: { nodes: [] } } } }) });
  await update({ login: 'u', token: 't', outDir: dir, fetchFn });
  assertSafeSvg(readFileSync(join(dir, 'stats.svg'), 'utf8'));
});

test('the theme follows the date, survives a failed run and is undone afterwards', async () => {
  const dir = seeded();
  const read = () => readFileSync(join(dir, 'banner.svg'), 'utf8');
  const run = (date, fetchFn = mock()) => update({ login: 'u', token: 't', outDir: dir, fetchFn, override: { date } });
  await run('2026-12-25');
  assert.ok(read().includes('data-theme="christmas"'));
  const xmas = read();
  const failing = mock({ calendar: () => ({ ok: false, status: 403, json: async () => ({}) }) });
  await assert.rejects(run('2027-01-10', failing), /403/);
  assert.equal(read(), xmas);
  await run('2027-01-10');
  assert.equal(read(), renderBanner());
});
