// Deletes every sample-* entry and sample flash image. Real content is untouched.
import { readdirSync, rmSync } from 'node:fs';
let n = 0;
for (const d of ['src/content/flash', 'src/content/drops', 'src/content/works', 'src/content/reviews', 'src/assets/uploads/flash'])
  for (const f of readdirSync(d)) if (f.startsWith('sample-')) { rmSync(`${d}/${f}`); n++; }
console.log(`removed ${n} sample files`);
