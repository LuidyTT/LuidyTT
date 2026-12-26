// Decides which seasonal theme is on. Dates are read in Brasilia time.
export const THEME_IDS = ['christmas', 'newyear', 'carnival', 'easter', 'independence'];

const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);

// Anonymous Gregorian computus.
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(Date.UTC(year, month - 1, day));
}

const brasiliaDate = (now) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);

export function themeIdFor(now, { theme, date } = {}) {
  if (theme) {
    if (theme === 'none') return null;
    if (!THEME_IDS.includes(theme)) throw new Error(`unknown theme "${theme}"`);
    return theme;
  }
  const day = date || brasiliaDate(now);
  const t = Date.parse(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(t)) throw new Error(`invalid date "${day}"`);

  const md = day.slice(5);
  if (md >= '12-01' && md <= '12-26') return 'christmas';
  if (md >= '12-27' || md <= '01-06') return 'newyear';
  if (md >= '09-01' && md <= '09-07') return 'independence';

  const fromEaster = Math.round((t - Date.parse(`${easterSunday(+day.slice(0, 4))}T00:00:00Z`)) / DAY);
  if (fromEaster >= -50 && fromEaster <= -46) return 'carnival';
  if (fromEaster >= -7 && fromEaster <= 0) return 'easter';
  return null;
}
