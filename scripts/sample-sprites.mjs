// Original 16x16 placeholder flash sprites (8 chars = left half, mirrored). Used ONLY to generate sample PNGs.

const PALETTE = {
  R: '#D93A5A', r: '#A02446', W: '#EFEAE0', w: '#BDB8C9',
  Y: '#F2B33D', y: '#C58A22', G: '#4CC38A', g: '#2F8F68',
  B: '#4F7DF3', b: '#3156B8', C: '#5FD0E0', P: '#8F5BE8',
  p: '#6236B5', N: '#8A5A3C', n: '#5E3A24', O: '#FF8A3D',
  o: '#C4651F', K: '#2B2B3F', D: '#4A4A63', S: '#9A9AB0', M: '#FF9EC0',
};

const half = (rows) => rows;

const moon = () => {
  const rows = [];
  for (let y = 0; y < 16; y++) {
    let row = '';
    for (let x = 0; x < 16; x++) {
      const inBig = (x - 7.5) ** 2 + (y - 7.5) ** 2 <= 6.4 ** 2;
      const inCut = (x - 10.2) ** 2 + (y - 6) ** 2 <= 5.6 ** 2;
      const edge = inBig && !inCut && ((x - 7.5) ** 2 + (y - 7.5) ** 2 > 4.9 ** 2 && x > 6);
      row += inBig && !inCut ? (edge ? 'y' : 'Y') : '.';
    }
    rows.push(row);
  }
  // two stars
  rows[4] = rows[4].slice(0, 12) + 'W' + rows[4].slice(13);
  rows[10] = rows[10].slice(0, 11) + 'W' + rows[10].slice(12);
  rows[9] = rows[9].slice(0, 12) + 'W' + rows[9].slice(13);
  rows[11] = rows[11].slice(0, 12) + 'W' + rows[11].slice(13);
  return rows;
};

const SPRITES = {
  heart: half([
    '........', '........', '..RRRR..', '.RWWRRR.', '.RWRRRRR', '.RRRRRRR', '.RRRRRRR',
    '..rRRRRR', '...rRRRR', '....rRRR', '.....rRR', '......rR', '.......r', '........', '........', '........',
  ]),
  sword: half([
    '........', '.......w', '......wW', '......wW', '......wW', '......wW', '......wW', '......wW', '......wW',
    '.YYYYYYY', '.yyyyyyy', '......nN', '......nN', '.....yYY', '........', '........',
  ]),
  potion: half([
    '........', '......NN', '......wW', '......wW', '.....wPP', '....wPPP', '...wPPPP', '..wPPPPP',
    '..wPMPPP', '..wPPPPP', '..wPPPPP', '...pPPPP', '....pppp', '........', '........', '........',
  ]),
  skull: half([
    '........', '........', '....WWWW', '..WWWWWW', '.WWWWWWW', '.WWWWWWW', '.WKKKWWW', '.WKKKKWW',
    '.WWKKWWW', '.WWWWWWK', '..WWWWWW', '...WKWKW', '...wwwww', '........', '........', '........',
  ]),
  gem: half([
    '........', '........', '...CCCCC', '..CWCCCC', '.CWCCCCC', '.BBBBBBB', '..BBBBBB', '..bBBBBB',
    '...bBBBB', '....bBBB', '.....bBB', '......bB', '.......b', '........', '........', '........',
  ]),
  crown: half([
    '........', '........', '.Y.....Y', '.YY...YY', '.YYY.YYY', '.YYYYYYY', '.YYYYYYY', '.YYRYYYB',
    '.YYYYYYY', '.yyyyyyy', '.yyyyyyy', '........', '........', '........', '........', '........',
  ]),
  shield: half([
    '........', '........', '.YYYYYYY', '.YBBBBBW', '.YBBBBBW', '.YWWWWWW', '.YBBBBBW', '.YBBBBBW',
    '..YBBBBW', '...YBBBW', '....YBBW', '.....YBW', '......YY', '.......Y', '........', '........',
  ]),
  flame: half([
    '........', '.......O', '.......O', '......OO', '.....OOO', '....OOOO', '...OOOYY', '..OOOYYY',
    '..OOYYYY', '.OOOYYYW', '.OOYYYWW', '.OOYYYWW', '..OOYYYY', '...OOOOO', '........', '........',
  ]),
  star: half([
    '........', '.......Y', '.......Y', '......YY', '......YY', '.YYYYYYY', '..YYYYYY', '...YYYYY',
    '...YYYYY', '..YYYYYY', '.YYYYY..', '.YYYY...', '.yy.....', '........', '........', '........',
  ]),
  bomb: half([
    '........', '.......R', '.......N', '......nn', '....DDDD', '..DDDDDD', '.DDSSDDD', '.DDSDDDD',
    '.DDDDDDD', '.DDDDDDD', '.DDDDDDD', '..DDDDDD', '...DDDDD', '.....DDD', '........', '........',
  ]),
  cat: half([
    '........', '........', '.O......', '.OO.....', '.OOOOOOO', '.OOOOOOO', '.OOOOOOO', '.OOGKOOO',
    '.OOGKOOO', '.OOOOOOM', '.OoOoOOK', '..OOOOOO', '...OOOOO', '........', '........', '........',
  ]),
};

const mirror = (row) => (row.length === 8 ? row + [...row].reverse().join('') : row);


import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const OUTLINE = '#3A2219';

export async function writeSprite(id, file, remap = {}) {
  const src = id === 'moon' ? moon() : SPRITES[id];
  const grid = src.map(mirror);
  const at = (x, y) => (x < 0 || y < 0 || x > 15 || y > 15 ? '.' : grid[y][x]);
  const buf = Buffer.alloc(16 * 16 * 4);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const c0 = at(x, y);
    const c = c0 === '.' ? '.' : (remap[c0] ?? c0);
    let rgb = null;
    if (c !== '.') rgb = hex(PALETTE[c]);
    else if (at(x - 1, y) !== '.' || at(x + 1, y) !== '.' || at(x, y - 1) !== '.' || at(x, y + 1) !== '.') rgb = hex(OUTLINE);
    const i = (y * 16 + x) * 4;
    if (rgb) buf.set([...rgb, 255], i);
  }
  mkdirSync(file.replace(/\/[^/]+$/, ''), { recursive: true });
  await sharp(buf, { raw: { width: 16, height: 16, channels: 4 } }).png({ compressionLevel: 9 }).toFile(file);
}
export const SPRITE_IDS = Object.keys(SPRITES).concat('moon');
