import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { GOODS, emptyStock } from './engine';

// Age rating 4+ (owner decision 5.12.2026, CLAUDE_REVIEW/launch/appstore-metadata.md §8):
// no user-visible alcohol references. The stall item formerly shown as "Beer" is displayed as
// "Lemonade"; its save key stays 'beer' so existing saves, stock and match reports still load.

// 1. Save compatibility: the goods keys and their order are unchanged.
assert.deepEqual(GOODS.map(g => g.key), ['water', 'soda', 'beer', 'hotdog', 'burger', 'scarf', 'cap', 'shirt'], 'goods keys unchanged');
assert.deepEqual(Object.keys(emptyStock()), ['water', 'soda', 'beer', 'hotdog', 'burger', 'scarf', 'cap', 'shirt'], 'stock keys unchanged');
assert.equal(GOODS.find(g => g.key === 'beer')?.name, 'Lemonade', "key 'beer' is displayed as Lemonade");
assert.equal(new Set(GOODS.map(g => g.name)).size, GOODS.length, 'display names are unique');

// 2. No alcohol words in any display name or in string literals of app source.
const ALCOHOL = /\b(beers?|wines?|lagers?|ales?|alcohol(ic)?|cocktails?|whisk(e)?y|vodka|ciders?|champagne|booze|pints?|liquor|spirits|drunk)\b|🍺|🍻|🍷|🍸|🍹|🥂|🥃/i;
for (const g of GOODS) assert(!ALCOHOL.test(g.name), `display name "${g.name}" has no alcohol reference`);

const root = fileURLToPath(new URL('..', import.meta.url));
const files: string[] = [];
const walk = (dir: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === 'fixtures' || e.name.startsWith('.')) continue;
      walk(p);
    } else if (/\.(ts|tsx)$/.test(e.name) && !/\.check\.ts$/.test(e.name)) files.push(p);
  }
};
for (const d of ['app', 'components', 'context', 'hooks', 'constants', 'game']) walk(join(root, d));
assert(files.length > 20, 'source files found');

const hits: string[] = [];
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  // String literals ('…', "…", `…`). The save key literal 'beer' itself is allowed.
  for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g)) {
    const lit = m[0];
    if (lit === "'beer'" || lit === '"beer"') continue;
    if (ALCOHOL.test(lit)) hits.push(`${f.slice(root.length)}: ${lit.slice(0, 80)}`);
  }
}
assert.deepEqual(hits, [], `no user-visible alcohol words in string literals:\n${hits.join('\n')}`);

console.log(`age-rating-content: OK (${files.length} source files scanned)`);
