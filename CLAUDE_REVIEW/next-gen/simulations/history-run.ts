// Klubhistorik plan 09: RC 1.2.0 autopilot with UNCAPPED alumni + per-player senior record.
// Run: nice -n 19 <rc>/scripts/node_modules/.bin/tsx history-*.ts (imports RC 1.2.0 read-only from /home/user/fci-rc120). Results: out/history-results.txt
// Read-only use of the RC tree. Usage: tsx history-run.ts <seed> <maxSeasons> <outPrefix>
import * as fs from 'fs';
import * as E from '/home/user/fci-rc120/artifacts/club-empire/game/engine';
import * as S from '/home/user/fci-rc120/artifacts/club-empire/game/sim';
import * as C from '/home/user/fci-rc120/artifacts/club-empire/game/league/config';
const { createGame, advance, matchSeconds } = E as any;
(C.LEAGUE_CONFIG as any).alumniKeep = 1e9;
const seed = Number(process.argv[2] ?? 1), maxS = Number(process.argv[3] ?? 200), out = process.argv[4] ?? `run${seed}`;
// alumniKeep uncapped above (measurement only)
const snaps = new Set([50, 100, 200, 500, 1000].filter(x => x <= maxS));

type Rec = { id: number; name: string; seasons: number; titles: number; d1titles: number; promos: number; tsAwards: number; peak: number; firstSenior: number; lastSenior: number; ageOut?: number; inXI: number; lastMatchXI?: boolean; lostTS?: boolean };
const recs = new Map<number, Rec>();
const seasonsLog: any[] = [];
let g: any = createGame(1_700_000_000_000 + seed * 7919);
const step = matchSeconds(g);
let guard = 0, lostAwards = 0, lostAwardCandidates = 0, lostSure = 0;
const t0 = Date.now();
while (g.league.season <= maxS && guard++ < maxS * 12 + 5000) {
  g = S.autopilot(g);
  const season = g.league.season;
  const seniors = g.players.filter((p: any) => p.department === 4);
  const lastRound = g.league.round === g.config.matchesPerSeason - 1;
  // B1 probe: who is in the XI for the season's last match, and retiring
  const xi = [...seniors].sort((a: any, b: any) => b.level - a.level || a.id - b.id).slice(0, 11);
  let preCs: Map<number, number> | null = null;
  if (lastRound && g.ls?.car) preCs = new Map(g.ls.car.filter((c: any) => c.st.at(-1)?.[0] === 4 && c.cs[0] === season).map((c: any) => [c.id, c.cs[2]]));
  g = advance(g, step);
  if (g.league.season !== season) {
    const h = g.league.history.at(-1);
    const row = g.league.table.length ? null : null;
    const ts = (g.ls?.tsc ?? []).filter((t: any) => t[1] === 4 && t[0] === h.season)[0];
    // retiring players who led the scorer race entering last match (B1b probe)
    if (preCs) {
      const retIds = new Set(xi.filter((p: any) => p.retiring).map((p: any) => p.id));
      const best = Math.max(0, ...preCs.values());
      for (const id of retIds) if ((preCs.get(id) ?? 0) === best && best > 0) { lostAwardCandidates++; if (!ts || ts[2] !== id) { lostAwards++; if (!ts || (preCs.get(id) ?? 0) >= ts[3]) lostSure++; } }
    }
    for (const p of seniors) {
      let r = recs.get(p.id);
      if (!r) { r = { id: p.id, name: p.name, seasons: 0, titles: 0, d1titles: 0, promos: 0, tsAwards: 0, peak: 0, firstSenior: h.season, lastSenior: h.season, inXI: 0 }; recs.set(p.id, r); }
      r.seasons++; r.lastSenior = h.season; r.peak = Math.max(r.peak, p.level);
      if (xi.some((x: any) => x.id === p.id)) r.inXI++;
      if (h.position === 1) { r.titles++; if (h.division === 1) r.d1titles++; }
      if (h.promoted) r.promos++;
      if (ts && ts[2] === p.id) r.tsAwards++;
      if (p.retiring) { r.ageOut = p.age; r.lastMatchXI = xi.some((x: any) => x.id === p.id); }
    }
    seasonsLog.push({ s: h.season, div: h.division, pos: h.position, promo: h.promoted, gf: (g.league.reports ?? []).length ? undefined : undefined, xi: xi.map((p: any) => p.level), hours: +(g.activeSeconds / 3600).toFixed(2), ts: ts ? [ts[2], ts[3], ts[4]] : null });
    if (snaps.has(h.season)) {
      const json = JSON.stringify(g);
      const alu = g.ls?.alu ?? [];
      const snap = { season: h.season, hours: g.activeSeconds / 3600, saveBytes: Buffer.byteLength(json), lsBytes: Buffer.byteLength(JSON.stringify(g.ls)), aluN: alu.length, aluBytes: Buffer.byteLength(JSON.stringify(alu)), carN: g.ls?.car?.length, carBytes: Buffer.byteLength(JSON.stringify(g.ls?.car ?? [])), tscBytes: Buffer.byteLength(JSON.stringify(g.ls?.tsc ?? [])), elapsedS: (Date.now() - t0) / 1000, lostAwards, lostAwardCandidates, lostSure };
      fs.writeFileSync(`${out}-s${h.season}.save.json`, json);
      fs.writeFileSync(`${out}-s${h.season}.recs.json`, JSON.stringify({ snap, alu, recs: [...recs.values()], seasons: seasonsLog }));
      console.log(JSON.stringify(snap));
    }
  }
}
