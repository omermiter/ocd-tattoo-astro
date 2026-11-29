// Writes SAMPLE content: 6 drops, 150 flash designs, 60 works (all files prefixed `sample-`).
// Remove it all with: npm run sample:clear
import { writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { writeSprite, SPRITE_IDS } from './sample-sprites.mjs';

const BIG = !process.argv.includes('--small');
// Only 8 real photos exist, so by default each is used ONCE (no repeats anywhere). `--stress` makes 60 works that reuse them, to load-test filters.
const STRESS = process.argv.includes('--stress');
let seed = 20261129;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const pad = (n, w = 3) => String(n).padStart(w, '0');
const q = (s) => JSON.stringify(s); // safe YAML scalar (also Hebrew)

for (const d of ['flash', 'drops', 'works']) {
  mkdirSync(`src/content/${d}`, { recursive: true });
  for (const f of readdirSync(`src/content/${d}`)) rmSync(`src/content/${d}/${f}`);
}
mkdirSync('src/assets/uploads/flash', { recursive: true });
for (const f of readdirSync('src/assets/uploads/flash')) rmSync(`src/assets/uploads/flash/${f}`);

const NOUN = { // sprite → [name, category, Hebrew alias]
  heart: ['Heart', 'symbols', 'לב'], sword: ['Blade', 'games', 'חרב'], potion: ['Brew', 'games', 'שיקוי'], skull: ['Skull', 'symbols', 'גולגולת'],
  gem: ['Gem', 'objects', 'יהלום'], crown: ['Crown', 'games', 'כתר'], shield: ['Shield', 'games', 'מגן'], flame: ['Flame', 'symbols', 'להבה'],
  star: ['Star', 'symbols', 'כוכב'], bomb: ['Bomb', 'games', 'פצצה'], cat: ['Cat', 'creatures', 'חתול'], moon: ['Moon', 'symbols', 'ירח'],
};
const ADJ = ['Mystery', 'Lucky', 'Rusty', 'Bonus', 'Hot', 'Midnight', 'Tiny', 'Cursed', 'Sunny', 'Rare', 'Sleepy', 'Neon-free', 'Loud'];
const REMAPS = [{}, { R: 'B', r: 'b', B: 'R', b: 'r' }, { R: 'G', r: 'g', G: 'R', g: 'r' }, { Y: 'C', y: 'b', O: 'P', o: 'p' }, { P: 'Y', p: 'y', C: 'R', B: 'G' }, { O: 'C', o: 'B', Y: 'M', y: 'P' }];
const EXTRA_CATS = ['anime', 'comics', 'food', 'other'];
const TAGS = ['cute', 'fire', 'retro', 'small', 'bold', 'soft', 'spooky', 'lucky', 'night', 'sweet', 'classic', 'tiny'];
const ALIAS_HE = { cute: 'חמוד', fire: 'אש', retro: 'רטרו', night: 'לילה', lucky: 'מזל', small: 'קטן' };

const dropCount = 6;
const drops = Array.from({ length: dropCount }, (_, i) => ({ id: `sample-drop-${i + 1}`, name: `Drop ${pad(i + 1, 2)}`, start: new Date(Date.UTC(2026, 5 + i, 1 + i * 3)), current: i === dropCount - 1 }));
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
drops.forEach((d, i) => {
  const next = d.current ? addDays(new Date(), 9) : drops[i + 1].start;
  writeFileSync(`src/content/drops/${d.id}.md`, `---\nname: ${d.name}\nstart_date: ${iso(d.start)}\nnext_drop_date: ${iso(next)}\nis_current: ${d.current}\nintro: SAMPLE DROP. Run npm run sample:clear to remove sample content.\n---\n`);
});

const PHOTOS = ['blue-rock-serpent', 'purple-gray-psychic', 'blue-amphibian', 'green-serpent-dragon', 'purple-ghost', 'comic-panel-calf', 'anime-eyes-forearm', 'helmet-head-chest'];
const total = BIG ? 150 : 12;
const flashNames = [];
for (let n = 1; n <= total; n++) {
  const sprite = SPRITE_IDS[(n - 1) % SPRITE_IDS.length];
  const [noun, cat0, he] = NOUN[sprite];
  const adj = ADJ[Math.floor((n - 1) / SPRITE_IDS.length) % ADJ.length];
  const title = `${adj} ${noun}`;
  const cat = rnd() < 0.3 ? pick(EXTRA_CATS) : cat0;
  const base = `sample-${pad(n)}-${slug(title)}`;
  flashNames.push({ n, base, title });
  await writeSprite(sprite, `src/assets/uploads/flash/${base}.png`, REMAPS[Math.floor(n / SPRITE_IDS.length) % REMAPS.length]);
  const dropIdx = Math.min(dropCount - 1, Math.floor(((n - 1) / total) * (dropCount - 1)) + (n > total - 10 ? 1 : 0));
  const current = dropIdx === dropCount - 1;
  const status = current ? pick(['available', 'available', 'available', 'reserved', 'cleared']) : rnd() < 0.9 ? 'cleared' : 'available';
  const size = pick([3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16]);
  const price = Math.round((250 + size * 65) / 10) * 10;
  const tags = [...new Set([pick(TAGS), pick(TAGS)])];
  const aliases = [he, ...tags.map((t) => ALIAS_HE[t]).filter(Boolean)];
  const photo0 = status === 'cleared' && rnd() < 0.3 ? pick(PHOTOS) : null;
  const photo = STRESS ? photo0 : null;
  const fm = [
    `number: ${n}`, `title: ${q(title)}`, `image: ../../assets/uploads/flash/${base}.png`, `size_cm: ${size}`, `price_ils: ${price}`,
    `status: ${status}`, `drop: ${drops[dropIdx].id}`,
    photo && `cleared_photo: ../../assets/uploads/works/${photo}.jpg`, photo && `cleared_date: ${iso(addDays(drops[dropIdx].start, 6))}`,
    `featured: ${current && rnd() < 0.5}`, `order: ${n}`, `category: ${cat}`, `tags: ${q(tags)}`, `search_aliases: ${q(aliases)}`,
    rnd() < 0.7 && `est_hours: ${Math.max(1, Math.round(size / 4))}`,
  ].filter(Boolean).join('\n');
  writeFileSync(`src/content/flash/${base}.md`, `---\n${fm}\n---\n`);
}

const PARTS = ['forearm', 'upper arm', 'shoulder', 'leg', 'calf', 'hand', 'chest', 'back', 'ribs', 'neck'];
const WORK_ALT = {
  'blue-rock-serpent': 'Color pixel art tattoo of a blue rock serpent on a ribcage',
  'purple-gray-psychic': 'Color pixel art tattoo of a purple and gray psychic creature on an upper arm',
  'blue-amphibian': 'Color pixel art tattoo of a blue amphibian creature on an upper arm',
  'green-serpent-dragon': 'Color pixel art tattoo of a dark green serpent dragon on a forearm',
  'purple-ghost': 'Small color pixel art tattoo of a purple ghost on an upper arm',
  'comic-panel-calf': 'Color comic-panel anime tattoo on a calf',
  'anime-eyes-forearm': 'Blue and white anime eyes tattoo on a forearm',
  'helmet-head-chest': 'Small purple and gray helmet-head tattoo on a chest',
};
const wcount = STRESS ? 60 : PHOTOS.length;
for (let i = 0; i < wcount; i++) {
  const ph = PHOTOS[i % PHOTOS.length];
  const part = pick(PARTS);
  const stage = rnd() < 0.45 ? 'healed' : 'fresh';
  const cat = pick(['anime', 'games', 'creatures', 'comics', 'symbols', 'other']);
  const title = `Sample piece ${pad(i + 1, 2)}`;
  const date = addDays(new Date('2026-06-01'), Math.floor(i * 3.1));
  const linked = rnd() < 0.3 ? pick(flashNames.slice(0, Math.max(1, total - 10))) : null;
  const tags = [...new Set([pick(TAGS), pick(TAGS)])];
  const second = pick(PHOTOS.filter((k) => k !== ph));
  const images = STRESS && rnd() < 0.2 ? [ph, second] : [ph];
  const fm = [
    `title: ${q(title)}`, 'images:', ...images.map((k) => `  - ../../assets/uploads/works/${k}.jpg`),
    `stage: ${stage}`, `date: ${iso(date)}`, `placement: ${part}`, `size_cm: ${3 + (i % 12)}`,
    linked && `flash: ${linked.base}`, `featured: ${i % 17 === 0}`, `alt: ${q(WORK_ALT[ph])}`,
    `category: ${cat}`, `tags: ${q(tags)}`, `search_aliases: ${q([])}`, `body_part: ${part}`,
  ].filter(Boolean).join('\n');
  writeFileSync(`src/content/works/sample-${pad(i + 1, 2)}.md`, `---\n${fm}\n---\n`);
}
console.log(`sample content written: ${drops.length} drops, ${total} flash, ${wcount} works`);
