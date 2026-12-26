import test from 'node:test';
import assert from 'node:assert/strict';
import { easterSunday, themeIdFor } from '../scripts/lib/calendar.mjs';

test('easter is computed for each year', () => {
  assert.deepEqual(['2026-04-05', '2027-03-28', '2028-04-16'], [2026, 2027, 2028].map(easterSunday));
});

test('each theme is on inside its window, limits included', () => {
  const cases = {
    '2026-11-30': null, '2026-12-01': 'christmas', '2026-12-26': 'christmas',
    '2026-12-27': 'newyear', '2026-12-31': 'newyear', '2027-01-01': 'newyear', '2027-01-06': 'newyear', '2027-01-07': null,
    '2027-02-05': null, '2027-02-06': 'carnival', '2027-02-10': 'carnival', '2027-02-11': null,
    '2027-03-20': null, '2027-03-21': 'easter', '2027-03-28': 'easter', '2027-03-29': null,
    '2027-08-31': null, '2027-09-01': 'independence', '2027-09-07': 'independence', '2027-09-08': null,
  };
  for (const [date, want] of Object.entries(cases)) assert.equal(themeIdFor(new Date(), { date }), want, date);
});

test('the day turns over at midnight in Brasilia', () => {
  assert.equal(themeIdFor(new Date('2026-12-01T02:59:00Z')), null);
  assert.equal(themeIdFor(new Date('2026-12-01T03:00:00Z')), 'christmas');
});

test('a theme can be forced or switched off; empty means use the date', () => {
  assert.equal(themeIdFor(new Date(), { theme: 'easter', date: '2027-07-01' }), 'easter');
  assert.equal(themeIdFor(new Date(), { theme: 'none', date: '2026-12-25' }), null);
  assert.equal(themeIdFor(new Date(), { theme: '', date: '2026-12-25' }), 'christmas');
  assert.throws(() => themeIdFor(new Date(), { theme: 'natal' }), /natal/);
  assert.throws(() => themeIdFor(new Date(), { date: '25/12/2026' }), /25\/12\/2026/);
});
