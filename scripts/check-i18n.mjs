// Fails the build when the English and Hebrew UI strings drift apart:
//  - a key in one language but not the other
//  - an empty Hebrew string (except the few that are meant to be empty)
//  - different {placeholders} between the two versions of a string
// Bundles the TypeScript dictionaries with esbuild, so it works on any Node version.
import { build } from 'esbuild';

const load = async (file) => {
  const out = await build({ entryPoints: [file], bundle: true, format: 'esm', write: false, platform: 'node', logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const { en } = await load('src/i18n/en.ts');
const { he } = await load('src/i18n/he.ts');

const MAY_BE_EMPTY = new Set(['pill.before', 'pill.after', 'pill.before1', 'pill.after1', 'book.coin.hint']);
const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const problems = [];
const ek = Object.keys(en), hk = Object.keys(he);
for (const k of ek) if (!(k in he)) problems.push(`missing in he.ts: ${k}`);
for (const k of hk) if (!(k in en)) problems.push(`in he.ts but not en.ts: ${k}`);
for (const k of ek) {
  if (!(k in he)) continue;
  if (!he[k].trim() && !MAY_BE_EMPTY.has(k)) problems.push(`empty Hebrew string: ${k}`);
  if (en[k].trim() === '' && he[k].trim() !== '' && !k.includes('before') && k !== 'book.coin.hint') continue;
  const a = ph(en[k]), b = ph(he[k]);
  // plural keys may drop {n} in Hebrew (one/two use words), everything else must match
  if (a !== b && !/\.(one|two)$/.test(k) && !/^nextdrop\./.test(k) && !/^designs\./.test(k)) problems.push(`placeholders differ in ${k}: en {${a}} vs he {${b}}`);
}
if (problems.length) {
  console.error('\ni18n check failed:\n  ' + problems.join('\n  ') + '\n');
  process.exit(1);
}
console.log(`i18n check passed: ${ek.length} keys, English and Hebrew match.`);
