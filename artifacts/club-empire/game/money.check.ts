import assert from 'node:assert/strict';
import { formatMoney } from './money';

// Unchanged below 1T.
assert.equal(formatMoney(0), '$0.00');
assert.equal(formatMoney(12.345), '$12.35');
assert.equal(formatMoney(4560), '$4560');
assert.equal(formatMoney(12_300), '$12.3K');
assert.equal(formatMoney(1_200_000), '$1.20M');
assert.equal(formatMoney(3_400_000_000), '$3.40B');
assert.equal(formatMoney(-2_500_000), '-$2.50M');
// New units above B (QA: "$43501932.29B" before).
assert.equal(formatMoney(5.6e12), '$5.60T');
assert.equal(formatMoney(43_501_932.29e9), '$43.50Qa');
assert.equal(formatMoney(999e15), '$999.00Qa');
assert.equal(formatMoney(4.35e21), '$4.35e+21');
assert.equal(formatMoney(-7.8e15), '-$7.80Qa');
assert.equal(formatMoney(Infinity), '$∞');
for (const v of [1, 1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e24, 1e300]) assert.ok(formatMoney(v).length <= 10, `short text for ${v}`);
console.log('money checks passed');
