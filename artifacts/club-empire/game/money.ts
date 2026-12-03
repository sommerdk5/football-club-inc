// Money text for the UI. Pure (no React), so game/money.check.ts covers it in Node.

const UNITS: [number, string][] = [[1e15, 'Qa'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M']];

/** "$12.34", "$4560", "$12.3K", "$1.20M", "$3.40B", "$5.60T", "$7.80Qa"; from 1000 Qa on
 *  scientific ("$4.35e+21"). Below 1T the output is exactly as before. */
export function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return n < 0 ? '-$∞' : '$∞';
  const s = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1e18) return `${s}$${a.toExponential(2)}`;
  for (const [v, u] of UNITS) if (a >= v) return `${s}$${(a / v).toFixed(2)}${u}`;
  if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(1)}K`;
  return `${s}$${a.toFixed(a < 100 ? 2 : 0)}`;
}
