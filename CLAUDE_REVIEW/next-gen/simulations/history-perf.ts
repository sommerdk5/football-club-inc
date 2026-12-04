// Klubhistorik plan 09 §1: save size + JSON stringify/parse + file write(fsync) time, Node/V8.
// Variants: RC capped (300), uncapped (as simulated), age-system scenario (5 departures/season).
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
const files = process.argv.slice(2);
const REPS = 21;
const med = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
function time(fn: () => void) { const t: number[] = []; for (let i = 0; i < REPS; i++) { const s = process.hrtime.bigint(); fn(); t.push(Number(process.hrtime.bigint() - s) / 1e6); } return med(t); }
const tmp = path.join(os.tmpdir(), 'history-perf.tmp');
function measure(label: string, g: any) {
  const json = JSON.stringify(g);
  const st = time(() => JSON.stringify(g)), pa = time(() => JSON.parse(json));
  const wr = time(() => { const fd = fs.openSync(tmp, 'w'); fs.writeSync(fd, json); fs.fsyncSync(fd); fs.closeSync(fd); });
  const alu = g.ls?.alu ?? [];
  console.log(`| ${label} | ${alu.length} | ${(Buffer.byteLength(JSON.stringify(alu)) / 1024).toFixed(1)} | ${(Buffer.byteLength(json) / 1024).toFixed(1)} | ${st.toFixed(2)} | ${pa.toFixed(2)} | ${wr.toFixed(2)} |`);
}
for (const f of files) {
  const g = JSON.parse(fs.readFileSync(f, 'utf8'));
  const N = g.league.season - 1;
  const alu = g.ls.alu;
  const per = Buffer.byteLength(JSON.stringify(alu)) / Math.max(1, alu.length);
  console.log(`# ${f}: ${N} seasons, bytes/alumnus ${per.toFixed(1)}`);
  // capped like RC (keep best 300 by RC alumnusScore)
  const sc = (a: any[]) => ((a[12] !== 1 && a[5] === 0 && (a[7] & 16)) ? 1e6 : 0) + a[8] + 3 * a[9] + 2 * a[10] + 6 * a[11];
  const capped = { ...g, ls: { ...g.ls, alu: [...alu].sort((a: any, b: any) => sc(b) - sc(a)).slice(0, 300) } };
  measure(`${N} s · loft 300 (RC)`, capped);
  measure(`${N} s · uden loft (RC-autopilot)`, g);
  // age-system scenario [A]: 5 departures per senior season (juniors sold at age limit + sales)
  const target = 5 * N, extra: any[] = [];
  let id = 10_000_000;
  while (alu.length + extra.length < target) { const src = alu[extra.length % alu.length]; const c = [...src]; c[0] = id++; c[7] = c[7] & 15; c[10] = 0; c[11] = 0; extra.push(c); }
  measure(`${N} s · alderssystem 5 afgange/sæson [A]`, { ...g, ls: { ...g.ls, alu: [...alu, ...extra] } });
}
