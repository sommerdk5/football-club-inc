import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { OFFICES } from './offices';

// Inspect local asset references without importing React Native into Node.
const assetDir = new URL('../assets/grounds/', import.meta.url);
const source = readFileSync(new URL('../components/IsometricSprite.tsx', import.meta.url), 'utf8');
const entries = [...source.matchAll(/'([^']+)': \{ source: require\('@\/assets\/grounds\/([^']+)'\), pw: (\d+), ph: (\d+)/g)];
const wanted = new Set(['clubhouse', 'tree', 'blossom',
  ...OFFICES.map(o => o.key === 'headquarters' ? o.key : `office-${o.key}`)]);
assert.equal(entries.length, wanted.size, 'one registered sprite per actual role');
for (const [, key, file, width, height] of entries) {
  assert(wanted.delete(key), `unknown or duplicated role ${key}`);
  const png = readFileSync(new URL(file, assetDir));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${file}: PNG`);
  assert.equal(png.readUInt32BE(16), +width, `${file}: exact native width metadata`);
  assert.equal(png.readUInt32BE(20), +height, `${file}: exact native height metadata`);
  assert(png.includes(Buffer.from('tRNS')) || [4, 6].includes(png[25]), `${file}: alpha channel`);
  assert(+width <= 384 && +height <= 384, `${file}: bounded texture size`);
}
assert.equal(wanted.size, 0);
const pngs = readdirSync(assetDir).filter(f => f.endsWith('.png'));
const bytes = pngs.reduce((n, f) => n + statSync(new URL(f, assetDir)).size, 0);
assert(bytes < 512_000, 'entire original sprite set stays below 512 KB');
console.log(`Original modular art passed: ${entries.length} offline native references, exact PNG dimensions/alpha, ${bytes} total asset bytes. Not an iPhone rendering/FPS test.`);
