// Verifies .pages.yml matches the content schemas field for field. Run: npm run check:cms
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

const cfg = parse(readFileSync('.pages.yml', 'utf8'));
const src = readFileSync('src/content.config.ts', 'utf8');
const settingsSrc = readFileSync('src/lib/settings.ts', 'utf8');

// Keys declared in each z.object({...}) of the content config, by collection.
const schemaKeys = {};
for (const name of ['flash', 'drops', 'works', 'reviews']) {
  const start = src.indexOf(`const ${name} = defineCollection`);
  const block = src.slice(start, src.indexOf('defineCollection', start + 30) === -1 ? undefined : src.indexOf('defineCollection', start + 30));
  const obj = block.slice(block.indexOf('z.object({'));
  schemaKeys[name] = [...obj.matchAll(/^\s{4,6}([a-z_]+):/gm)].map((m) => m[1]);
}
schemaKeys.settings = [...settingsSrc.slice(settingsSrc.indexOf('z.object({')).matchAll(/^\s{2}([a-z_]+):/gm)].map((m) => m[1]);

let bad = 0;
const fail = (m) => { bad++; console.error('✗', m); };
for (const c of cfg.content) {
  const have = c.fields.map((f) => f.name).sort();
  const want = [...new Set(schemaKeys[c.name] ?? [])].sort();
  const missing = want.filter((k) => !have.includes(k));
  const extra = have.filter((k) => !want.includes(k));
  if (missing.length) fail(`${c.name}: schema fields missing from .pages.yml: ${missing.join(', ')}`);
  if (extra.length) fail(`${c.name}: .pages.yml fields not in the schema: ${extra.join(', ')}`);
  // Every key used by the sample entries must be a known field.
  if (c.type === 'collection') {
    for (const f of readdirSync(c.path).filter((x) => x.endsWith('.md'))) {
      const fm = parse(readFileSync(`${c.path}/${f}`, 'utf8').split('---')[1] ?? '');
      for (const k of Object.keys(fm ?? {})) if (!have.includes(k)) fail(`${c.path}/${f}: unknown field "${k}"`);
    }
  }
  if (!bad) console.log(`✓ ${c.name}: ${have.length} fields match`);
}
// Select option lists must match src/data/taxonomy.ts exactly.
const tax = readFileSync('src/data/taxonomy.ts', 'utf8');
const list = (name) => [...(tax.match(new RegExp(`export const ${name} = \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
const swatches = [...tax.matchAll(/name: '([^']+)', hex/g)].map((m) => m[1]);
const optNames = (c, f) => {
  const v = cfg.content.find((x) => x.name === c)?.fields.find((x) => x.name === f)?.options?.values ?? [];
  return v.map((x) => (typeof x === 'string' ? x : x.name));
};
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
for (const [c, f, want] of [['flash', 'category', list('CATEGORIES')], ['works', 'category', list('CATEGORIES')], ['works', 'body_part', list('BODY_PARTS')], ['flash', 'colors', swatches]]) {
  if (!same(optNames(c, f), want)) fail(`${c}.${f}: select options differ from src/data/taxonomy.ts\n    yml: ${optNames(c, f).join(', ')}\n    ts:  ${want.join(', ')}`);
  else console.log(`✓ ${c}.${f}: options match taxonomy.ts`);
}
process.exit(bad ? 1 : 0);
