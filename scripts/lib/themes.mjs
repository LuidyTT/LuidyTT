// Seasonal looks: colors plus original pixel decorations for the banner and the road.
import { sprite } from './pixel.mjs';

const GROUND = 340; // banner ground line
const W = 1200;

// Seeded so the output is stable between runs.
function random(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

const wrap = (id, body) => `<g class="decor" data-theme="${id}">${body}</g>`;

const blink = (dur, begin, values = '1;0.25;1') =>
  `<animate attributeName="opacity" values="${values}" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite"/>`;

// Particles drifting down the whole sky; each one starts part-way through its fall.
function falling(seed, count, colors, { w, h, dur, sway }) {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = Math.round(rnd() * (W - 10));
    const y = Math.round(rnd() * (GROUND - 20));
    const d = +(dur + rnd() * dur * 0.6).toFixed(1);
    const s = Math.round((rnd() - 0.5) * 2 * sway);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colors[i % colors.length]}" opacity="0.8"><animateTransform attributeName="transform" type="translate" values="0 ${-y};${s} ${GROUND - y}" dur="${d}s" begin="-${((y / GROUND) * d).toFixed(1)}s" repeatCount="indefinite"/></rect>`;
  }).join('');
}

// A burst of square sparks that opens and fades.
function burst(cx, cy, r, color, dur, begin) {
  const sparks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const at = (k) => `x="${Math.round(Math.cos(a) * r * k) - 2}" y="${Math.round(Math.sin(a) * r * k) - 2}"`;
    return `<rect ${at(1)} width="5" height="5" fill="${color}"/><rect ${at(0.55)} width="3" height="3" fill="${color}"/>`;
  }).join('');
  return `<g transform="translate(${cx} ${cy})"><g>${blink(dur, begin, '0;1;0.8;0')}<g><animateTransform attributeName="transform" type="scale" values="0.15;1;1.15" keyTimes="0;0.45;1" dur="${dur}s" begin="-${begin}s" repeatCount="indefinite"/>${sparks}</g></g></g>`;
}

// A sagging string of bulbs between two posts.
function garland(x0, x1, y, colors) {
  const n = Math.round((x1 - x0) / 26);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const x = Math.round(x0 + (x1 - x0) * t);
    const by = Math.round(y + Math.sin(t * Math.PI) * 16);
    return `<rect x="${x}" y="${by - 4}" width="2" height="4" fill="#2a3442"/><rect x="${x - 2}" y="${by}" width="6" height="7" fill="${colors[i % colors.length]}">${blink(1.8, ((i % 3) * 0.6).toFixed(1))}</rect>`;
  }).join('');
}

const HAT = [
  '......WW...',
  '.....RWW...',
  '....RRR....',
  '...RRRRR...',
  '..RRRRRRR..',
  '.RRRRRRRRR.',
  'WWWWWWWWWWW',
];

const PINE = [
  '......Y......',
  '.....YYY.....',
  '......G......',
  '.....GGG.....',
  '....GGRGG....',
  '...GGGGGGG...',
  '.....GGG.....',
  '...GGGGGYG...',
  '..GRGGGGGGG..',
  '.GGGGGGGGGGG.',
  '....GGGGG....',
  '..GGYGGGGGG..',
  '.GGGGGGGRGGG.',
  'GGGGGGGGGGGGG',
  '.....TTT.....',
  '.....TTT.....',
];

const EGG = [
  '..AAA..',
  '.AAAAA.',
  'AAAAAAA',
  'BBBBBBB',
  'AAAAAAA',
  'BABABAB',
  'AAAAAAA',
  '.AAAAA.',
  '..AAA..',
];

const FLAG = [
  'PGGGGGGGGGGGGG',
  'PGGGGGGYGGGGGG',
  'PGGGGYYYYYGGGG',
  'PGGYYYBBBYYYGG',
  'PGYYYBBWBBYYYG',
  'PGGYYYBBBYYYGG',
  'PGGGGYYYYYGGGG',
  'PGGGGGGYGGGGGG',
  'PGGGGGGGGGGGGG',
  'P.............',
  'P.............',
  'P.............',
  'P.............',
  'P.............',
];

const EGG_COLORS = [['#c9a7ea', '#8fd6b4'], ['#f4c7a1', '#c9a7ea'], ['#8fd6b4', '#f7e3a1'], ['#f3a9c0', '#a9d4f3']];
const egg = (i, px, x, y) => {
  const [A, B] = EGG_COLORS[i % EGG_COLORS.length];
  return sprite(EGG, { A, B }, px, x, y);
};

const CONFETTI = ['#e86fd0', '#3fc1d9', '#f2d27a', '#7bd88f', '#e0525f'];

const christmas = {
  id: 'christmas',
  greeting: '// MERRY CHRISTMAS',
  accent: '#e0525f',
  bars: ['#1f7a4d', '#e0525f'],
  banner() {
    const bulbs = ['#e0525f', '#2fae6a', '#f2d27a'];
    return wrap(this.id,
      falling(11, 70, ['#ffffff', '#dfe8f2'], { w: 4, h: 4, dur: 7, sway: 30 }) +
      garland(12, 196, 252, bulbs) + garland(196, 400, 252, bulbs) +
      garland(764, 884, 232, bulbs) +
      sprite(HAT, { R: '#e0525f', W: '#eef2f6' }, 4, 1090, 66) +
      // Snow settling on the ground.
      `<rect x="0" y="${GROUND}" width="840" height="3" fill="#dfe8f2" opacity="0.8"/>`);
  },
  road() {
    const colors = { Y: '#f2d27a', G: '#1f7a4d', R: '#e0525f', T: '#5a4332' };
    const lights = (x, y, px) => [[5, 7], [8, 11], [3, 13]]
      .map(([cx, cy], i) => `<rect x="${x + cx * px}" y="${y + cy * px}" width="${px}" height="${px}" fill="#f2d27a">${blink(1.4, i * 0.4)}</rect>`).join('');
    return wrap(this.id, [[120, 336, 6], [1000, 336, 6]]
      .map(([x, y, px]) => sprite(PINE, colors, px, x, y) + lights(x, y, px)).join(''));
  },
};

const newyear = {
  id: 'newyear',
  greeting: '// HAPPY NEW YEAR',
  accent: '#f2d27a',
  bars: ['#8b97a6', '#f2d27a'],
  banner() {
    return wrap(this.id,
      burst(660, 104, 46, '#f2d27a', 2.5, 0.3) + burst(790, 186, 38, '#e8edf2', 2.5, 1.2) +
      burst(900, 96, 52, '#5fd4e6', 3.3, 2.1) + burst(1010, 214, 34, '#f2d27a', 2, 0.9) +
      burst(730, 66, 28, '#e86fd0', 3.3, 0.6));
  },
  road() {
    return wrap(this.id, burst(180, 372, 40, '#f2d27a', 2.5, 0.4) + burst(1020, 372, 40, '#e8edf2', 2.5, 1.6));
  },
};

const carnival = {
  id: 'carnival',
  greeting: '// HAPPY CARNIVAL',
  accent: '#e86fd0',
  bars: ['#3fc1d9', '#e86fd0'],
  banner() {
    return wrap(this.id, falling(23, 90, CONFETTI, { w: 7, h: 4, dur: 5, sway: 70 }));
  },
  road() {
    const rnd = random(31);
    const bits = Array.from({ length: 44 }, (_, i) => {
      const left = i % 2 === 0;
      const x = Math.round((left ? 40 : 900) + rnd() * 250);
      const y = Math.round(330 + rnd() * 88);
      return `<rect x="${x}" y="${y}" width="8" height="4" fill="${CONFETTI[i % CONFETTI.length]}">${blink(1.6, ((i % 5) * 0.3).toFixed(1), '1;0.35;1')}</rect>`;
    }).join('');
    return wrap(this.id, bits);
  },
};

const easter = {
  id: 'easter',
  greeting: '// HAPPY EASTER',
  accent: '#c9a7ea',
  bars: ['#8fd6b4', '#c9a7ea'],
  banner() {
    const eggs = [70, 190, 318, 452, 772]
      .map((x, i) => `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0;0 0" keyTimes="0;0.15;0.3;1" dur="2.5s" begin="-${(i * 0.45).toFixed(2)}s" repeatCount="indefinite"/>${egg(i, 4, x, GROUND + 2)}</g>`)
      .join('');
    return wrap(this.id, eggs);
  },
  road() {
    return wrap(this.id, egg(0, 7, 130, 344) + egg(1, 5, 220, 368) + egg(2, 7, 1010, 344) + egg(3, 5, 940, 368));
  },
};

const independence = {
  id: 'independence',
  greeting: '// INDEPENDENCE DAY - BR',
  accent: '#ffd23f',
  bars: ['#009c3b', '#ffd23f'],
  banner() {
    const rnd = random(47);
    const trail = (y, color) => Array.from({ length: 34 }, (_, i) => {
      const s = 6 + Math.floor(i / 4) * 2;
      return `<rect x="${-18 - i * 16}" y="${Math.round(y - s / 2 + (rnd() - 0.5) * 5)}" width="${s + 6}" height="${s}" fill="${color}" opacity="${(0.85 - i * 0.022).toFixed(2)}"/>`;
    }).join('');
    // Follows the little aircraft already crossing the sky.
    return wrap(this.id,
      `<g transform="translate(760 0)"><animateTransform attributeName="transform" type="translate" values="-80 0;1280 0" dur="10s" repeatCount="indefinite"/>${trail(74, '#009c3b')}${trail(94, '#ffd23f')}</g>`);
  },
  road() {
    const colors = { P: '#b8c2cc', G: '#009c3b', Y: '#ffd23f', B: '#1b3a8c', W: '#e8edf2' };
    return wrap(this.id, sprite(FLAG, colors, 6, 110, 332) + sprite(FLAG, colors, 6, 1000, 332));
  },
};

export const THEMES = { christmas, newyear, carnival, easter, independence };
