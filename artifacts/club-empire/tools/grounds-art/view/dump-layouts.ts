// @ts-nocheck -- dev tool run with tsx (node types are not part of the app tsconfig)
// tsx tools/grounds-art/view/dump-layouts.ts <out.json> : real timeline saves -> layout placements (same module as the spike)
import { writeFileSync } from 'node:fs';
import { parseSave } from '@/game/engine';
import { buildLayout } from '@/components/grounds-v2/layout';
import s10m from '@/components/grounds-v2/fixtures/state-10min.json';
import s1h from '@/components/grounds-v2/fixtures/state-1h.json';
import s10h from '@/components/grounds-v2/fixtures/state-10h.json';
import s100h from '@/components/grounds-v2/fixtures/state-100h.json';
const out: Record<string, unknown> = {};
for (const [name, f, md, showcase] of [['10min', s10m, false, false], ['1h', s1h, false, false], ['10h', s10h, false, false], ['100h', s100h, false, false], ['100h-md', s100h, true, false], ['100h-showcase-md', s100h, true, true]] as const) {
  const g = parseSave(f.save);
  out[name] = { label: f.label, stage: f.stage, hours: f.playedHours, club: { name: g.club.name, short: g.club.shortName, primary: g.club.primary, secondary: g.club.secondary, crest: g.club.crest }, ...buildLayout(g, { matchday: md, showcase }) };
}
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]: [string, any]) => `${k}: stage ${v.stage}, ${v.items.length} sprites`).join('\n'));
