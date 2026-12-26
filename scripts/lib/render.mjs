// Draws every profile graphic, dressed for the given theme (null = the everyday look).
import { palette } from './theme.mjs';
import { renderBanner } from '../build-banner.mjs';
import { renderAbout } from '../build-about.mjs';
import { renderLanguages } from '../build-languages.mjs';
import { renderContact } from '../build-contact.mjs';
import { renderEq } from '../build-eq.mjs';
import { renderStats } from '../build-stats.mjs';
import { sectionFiles } from '../build-sections.mjs';

export function renderAll({ weekly, total, stats, langs, theme = null }) {
  const accented = {
    'about.svg': renderAbout(),
    'languages.svg': renderLanguages(),
    'contact.svg': renderContact(),
    'stats.svg': renderStats(stats, langs),
    ...sectionFiles(),
  };
  if (theme) {
    for (const name of Object.keys(accented)) accented[name] = accented[name].replaceAll(palette.champagne, theme.accent);
  }
  return {
    'banner.svg': renderBanner(theme),
    'eq.svg': renderEq(weekly, total, theme),
    ...accented,
  };
}
