import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// App Store age rating 4+ (owner decision 5.12.2026): ads must suit the rating (guideline 2.5.18),
// so AdMob requests are limited to content rating G. Only the rating is pinned here; frequency,
// placement, ad units and live/test switching are covered by adPolicy.check.ts.
const src = readFileSync(new URL('../components/ads.ts', import.meta.url), 'utf8');
const ratings = [...src.matchAll(/maxAdContentRating:\s*ads\.MaxAdContentRating\.(\w+)/g)].map((m) => m[1]);
assert.deepEqual(ratings, ['G'], 'exactly one maxAdContentRating, set to G');
assert(src.includes('tagForChildDirectedTreatment: false'), 'not child-directed (unchanged)');
console.log('adContentRating: OK');
