// Generates the original OCD pixel mark: favicon.svg/png, apple-touch-icon, og.png.
// Run: node scripts/make-brand-assets.mjs
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const G = {
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  ' ': ['..', '..', '..', '..', '..', '..', '..'],
};
const rects = (text, cell, ox, oy, fill) => {
  let out = '', x = 0;
  for (const ch of text) {
    const g = G[ch];
    g.forEach((row, y) => [...row].forEach((c, i) => c === '#' && (out += `<rect x="${ox + (x + i) * cell}" y="${oy + y * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`)));
    x += g[0].length + 1;
  }
  return out;
};
const width = (t, cell) => ([...t].reduce((a, ch) => a + G[ch][0].length + 1, -1)) * cell;

// Favicon: 17x7 mark centred on a 24x24 grid, 1px cells (pure squares, crisp at 16/32).
const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges"><rect width="24" height="24" fill="#F5F5DC"/>${rects('OCD', 1, 3.5 - 0.5 + 0.5, 8.5, '#3A2219').replace(/x="(\d+(\.\d+)?)"/g, (_, n) => `x="${Math.round(+n)}"`).replace(/y="(\d+(\.\d+)?)"/g, (_, n) => `y="${Math.round(+n)}"`)}<rect x="3" y="18" width="18" height="1" fill="#E0CCB0"/></svg>`;
writeFileSync('public/favicon.svg', fav);
await sharp(Buffer.from(fav), { density: 72 }).resize(32, 32, { kernel: 'nearest' }).png().toFile('public/favicon-32.png');
await sharp(Buffer.from(fav), { density: 72 }).resize(180, 180, { kernel: 'nearest' }).png().toFile('public/apple-touch-icon.png');

// OG image 1200x630 on a 30px grid.
const cell = 30;
const W = 1200, H = 630;
let grid = '';
for (let x = 0; x <= W; x += cell) grid += `<rect x="${x}" y="0" width="1" height="${H}" fill="#E0CCB0"/>`;
for (let y = 0; y <= H; y += cell) grid += `<rect x="0" y="${y}" width="${W}" height="1" fill="#E0CCB0"/>`;
const mark = rects('OCD', cell, 60, 120, '#3A2219'); // 17 cells = 510 wide... scale up below
const big = 40;
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" shape-rendering="crispEdges">
<rect width="${W}" height="${H}" fill="#F5F5DC"/>${grid}
${rects('OCD', big, 80, 80, '#3A2219')}
${rects('SINGLE PLAYER', 10, 80, 440, '#A0522D')}
<rect x="80" y="540" width="${width('SINGLE PLAYER', 10)}" height="10" fill="#F4A460"/>
</svg>`;
void mark;
await sharp(Buffer.from(og)).png().toFile('public/og.png');
console.log('brand assets written');
