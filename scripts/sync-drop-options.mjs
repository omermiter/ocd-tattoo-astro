// Keeps the "Drop" dropdown on flash designs in .pages.yml in sync with the drops in src/content/drops/.
// A plain dropdown always lists every drop (the CMS's search-as-you-type picker filtered the list down to the
// drop already chosen). Runs by itself in GitHub (sync-drop-options workflow) a few seconds after a drop is
// added, renamed or deleted; you can also run it by hand: npm run sync:drops
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const DIR = 'src/content/drops';
const FILE = '.pages.yml';
const BEGIN = '# drops:begin';
const END = '# drops:end';

const field = (text, key) => text.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim().replace(/^["']|["']$/g, '');
const drops = readdirSync(DIR)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const t = readFileSync(`${DIR}/${f}`, 'utf8');
    return { id: f.replace(/\.md$/, ''), name: field(t, 'name') ?? f, start: field(t, 'start_date') ?? '' };
  })
  .sort((a, b) => b.start.localeCompare(a.start) || a.name.localeCompare(b.name)); // newest first

const q = (s) => JSON.stringify(s);
const lines = drops.length
  ? drops.map((d) => `            - { name: ${q(d.id)}, label: ${q(d.start ? `${d.name} (${d.start})` : d.name)} }`)
  : [`            - { name: "", label: "No drops yet: add one under Drops first" }`];

const yml = readFileSync(FILE, 'utf8');
const a = yml.indexOf(BEGIN), b = yml.indexOf(END);
if (a < 0 || b < 0) { console.error(`${FILE}: markers "${BEGIN}" / "${END}" not found`); process.exit(1); }
const next = yml.slice(0, a + BEGIN.length) + '\n' + lines.join('\n') + '\n            ' + yml.slice(b);
if (next === yml) { console.log(`drop options up to date (${drops.length} drops)`); process.exit(0); }
writeFileSync(FILE, next);
console.log(`drop options updated (${drops.length} drops)`);
