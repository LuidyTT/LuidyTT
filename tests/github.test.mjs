import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchContribData, fetchLanguages } from '../scripts/lib/github.mjs';

const reply = (body, status = 200) => async () => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

const calendar = (counts, start = Date.UTC(2026, 0, 1)) => ({
  data: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: counts.reduce((a, b) => a + b, 0),
          weeks: [
            {
              contributionDays: counts.map((c, i) => ({
                date: new Date(start + i * 86400000).toISOString().slice(0, 10),
                contributionCount: c,
              })),
            },
          ],
        },
      },
    },
  },
});

test('currentStreak counts consecutive active days ending on the last day', async () => {
  const d = await fetchContribData('u', 't', reply(calendar([0, 2, 0, 1, 1, 1])));
  assert.equal(d.currentStreak, 3);
  assert.equal(d.total, 5);
  assert.equal(d.days.length, 6);
});

test('an empty final day does not break the streak (today is not over yet)', async () => {
  const d = await fetchContribData('u', 't', reply(calendar([1, 1, 1, 0])));
  assert.equal(d.currentStreak, 3);
});

test('longestStreak finds the best run even when it is not the latest', async () => {
  const d = await fetchContribData('u', 't', reply(calendar([1, 1, 1, 1, 0, 0, 1, 1])));
  assert.equal(d.longestStreak, 4);
  assert.equal(d.currentStreak, 2);
});

test('graphql errors reject', async () => {
  await assert.rejects(fetchContribData('u', 't', reply({ errors: [{ message: 'boom' }] })), /boom/);
});

test('HTTP 403 rejects with the status in the message', async () => {
  await assert.rejects(fetchContribData('u', 't', reply({}, 403)), /403/);
});

test('unknown user rejects instead of returning empty data', async () => {
  await assert.rejects(fetchContribData('u', 't', reply({ data: { user: null } })), /not found/i);
});

test('request is a bearer-authenticated POST to the GraphQL endpoint', async () => {
  let seen;
  await fetchContribData('u', 'tok', async (url, init) => {
    seen = { url, init };
    return { ok: true, status: 200, json: async () => calendar([1]) };
  });
  assert.equal(seen.url, 'https://api.github.com/graphql');
  assert.equal(seen.init.method, 'POST');
  assert.equal(seen.init.headers.Authorization, 'Bearer tok');
});

const repos = (nodes) => ({ data: { user: { repositories: { nodes } } } });
const lang = (name, size) => ({ size, node: { name } });

test('languages with no repos resolve to an empty list', async () => {
  assert.deepEqual(await fetchLanguages('u', 't', reply(repos([]))), []);
});

test('repos with no languages resolve to an empty list', async () => {
  const nodes = [{ languages: { edges: [] } }];
  assert.deepEqual(await fetchLanguages('u', 't', reply(repos(nodes))), []);
});

test('the same language across repos is summed and percentages rounded to 1 decimal', async () => {
  const nodes = [
    { languages: { edges: [lang('Java', 600), lang('CSS', 100)] } },
    { languages: { edges: [lang('Java', 200), lang('HTML', 100)] } },
  ];
  const out = await fetchLanguages('u', 't', reply(repos(nodes)));
  assert.deepEqual(out, [
    { name: 'Java', percent: 80 },
    { name: 'CSS', percent: 10 },
    { name: 'HTML', percent: 10 },
  ]);
});

test('percentages round to one decimal', async () => {
  const nodes = [{ languages: { edges: [lang('Java', 2), lang('CSS', 1)] } }];
  const out = await fetchLanguages('u', 't', reply(repos(nodes)));
  assert.deepEqual(out, [
    { name: 'Java', percent: 66.7 },
    { name: 'CSS', percent: 33.3 },
  ]);
});

test('only the top 5 languages are returned', async () => {
  const edges = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((n, i) => lang(n, 100 - i));
  const out = await fetchLanguages('u', 't', reply(repos([{ languages: { edges } }])));
  assert.equal(out.length, 5);
  assert.equal(out[0].name, 'A');
});

test('the profile repo itself is excluded from the language mix', async () => {
  const nodes = [
    { name: 'LuidyTT', languages: { edges: [lang('JavaScript', 50000)] } },
    { name: 'chronum', languages: { edges: [lang('Java', 100)] } },
  ];
  const out = await fetchLanguages('LuidyTT', 't', reply(repos(nodes)));
  assert.deepEqual(out, [{ name: 'Java', percent: 100 }]);
});

test('a malformed total in the calendar rejects instead of drawing garbage', async () => {
  const body = calendar([1]);
  body.data.user.contributionsCollection.contributionCalendar.totalContributions = 'many';
  await assert.rejects(fetchContribData('u', 't', reply(body)), /total/i);
});
