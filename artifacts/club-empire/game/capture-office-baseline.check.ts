// Historical fixture capture: copy to the pre-1.1 source reference to rerun.
// Only synthetic clubs; never user saves.
import { writeFileSync } from 'node:fs';
import { createGame, economy } from './engine';
import { simulateSeasonsCarry } from './sim';

const fresh = createGame(1_700_000_000_000);
if ('officePrices' in fresh.config) throw new Error('Do not replace the pre-1.1 golden baseline with current outputs.');
const middle = simulateSeasonsCarry(fresh, 10).game;
const late = simulateSeasonsCarry(middle, 15).game;
const loss = structuredClone(middle);
loss.facilities.coaches += 500;
const fixtures = [fresh, middle, late, loss].map((game, i) => ({
  label: ['fresh', 'middle', 'late', 'loss'][i],
  save: JSON.stringify(game), economy: economy(game),
}));
writeFileSync(new URL('./office-baseline.json', import.meta.url), JSON.stringify(fixtures, null, 2) + '\n');
for (const f of fixtures) console.log(f.label, f.economy);
