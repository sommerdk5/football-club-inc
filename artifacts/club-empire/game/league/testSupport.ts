// Shared helpers for game/league-*.check.ts. Not imported by the app.

import { advance, createGame, parseSave, type Game, type Player } from '../engine';
import { LEAGUE_CONFIG, type LeagueConfig } from './config';
import { activeTeams, registeredIds } from './core';
import { migrateLeague, validateLeague } from './migrate';
import type { LeagueState } from './types';

export const START = 1_700_000_000_000;
export const PERIOD = 300;

export const json = (v: unknown) => JSON.stringify(v);
export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
/** Everything outside the league fields. */
export function withoutLeague(g: Game): Omit<Game, 'ls' | 'lsq'> {
  const { ls: _ls, lsq: _lsq, ...rest } = g;
  return rest;
}

/** FNV-1a of a string (golden hashes). */
export function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/**
 * A club with `counts[d]` players in each department. Levels default to a spread inside the
 * department range. The league is created by the loader exactly as for an existing save.
 */
export function clubWith(seed: number, counts: number[], opts: { level?: (d: number, i: number) => number; senior?: boolean } = {}): Game {
  const g = createGame(START + seed);
  const promotion = g.config.promotion;
  const entry = (d: number) => (d === 0 ? 1 : promotion[d - 1]);
  const cap = (d: number) => (d < 4 ? promotion[d] : promotion[3] + 10);
  const level = opts.level ?? ((d: number, i: number) => entry(d) + ((i * 7 + seed) % Math.max(1, cap(d) - entry(d) + 1)));
  const players: Player[] = [];
  let id = 1;
  counts.forEach((n, d) => {
    const size = Math.min(d === 4 ? 25 : Infinity, g.config.teamSize[d]);
    for (let i = 0; i < n; i++) players.push({ id, name: `Player ${String.fromCharCode(65 + (id % 26))}${String.fromCharCode(65 + Math.floor(id / 26) % 26)}${String.fromCharCode(65 + Math.floor(id / 676) % 26)}`, nationality: 'ZZ', department: d, team: Math.floor(i / size), level: Math.max(1, level(d, i)), ...(d === 4 ? { age: 20 } : {}) }), id++;
  });
  g.players = players;
  g.nextId = id;
  g.unlocked = counts.map((n, d) => d === 0 || n > 0);
  g.teams = counts.map((n, d) => (d === 4 ? (n > 0 ? 1 : 0) : Math.max(d === 0 ? 1 : 0, Math.ceil(n / g.config.teamSize[d]))));
  const cap5 = Math.max(10, players.length);
  g.facilities = { ...g.facilities, coaches: Math.ceil(cap5 / 5), balls: cap5, equipment: cap5, lockers: Math.ceil(cap5 / 10), pitch: Math.ceil(cap5 / 10), clubhouse: Math.ceil(cap5 / 10) };
  g.cash = 1000;
  g.stadiumOwned = !!opts.senior;
  delete g.ls;
  return parseSave(json(g));
}

export function stripLeague(g: Game): Game {
  const out = clone(g);
  delete out.ls; delete out.lsq;
  return out;
}

/** Emulates a build without the league system (the base of this branch): the save loads
 *  (unknown keys are kept), plays on and is written back with `ls` untouched. */
export const oldBuild = {
  parse(raw: string): Game {
    const o = JSON.parse(raw) as Game;
    const g = parseSave(json(stripLeague(o)));
    delete g.ls;
    return { ...g, ...(o.ls !== undefined ? { ls: o.ls } : {}), ...(o.lsq !== undefined ? { lsq: o.lsq } : {}) } as Game;
  },
  advance(g: Game, seconds: number): Game {
    const r = advance(stripLeague(g), seconds);
    return { ...r, ...(g.ls !== undefined ? { ls: clone(g.ls) } : {}), ...(g.lsq !== undefined ? { lsq: clone(g.lsq) } : {}) } as Game;
  },
};

/** League invariants every state must satisfy. Returns problems ([] = fine). */
export function invariants(g: Game, cfg: LeagueConfig = LEAGUE_CONFIG): string[] {
  const out: string[] = [];
  const ls = g.ls;
  if (!ls) return ['no ls'];
  out.push(...validateLeague(ls, g, cfg));
  for (let d = 0; d < 5; d++) {
    const act = activeTeams(ls, d);
    if (act.length !== g.teams[d]) out.push(`dept ${d}: ${act.length} active teams for ${g.teams[d]} slots`);
    if (new Set(act.map(t => t.s)).size !== act.length) out.push(`dept ${d}: duplicate slots`);
  }
  if (new Set(ls.teams.map(t => t.id)).size !== ls.teams.length) out.push('duplicate team ids');
  const reg = registeredIds(ls);
  for (let d = 0; d < 4; d++) {
    const n = activeTeams(ls, d).filter(t => reg.has(t.id) && t.t !== 1).length;
    if (n > cfg.maxLeagueTeamsPerDept) out.push(`dept ${d}: ${n} registered ladder teams`);
  }
  for (const D of ls.divs) if (D.m.filter(x => x > 0).length !== 1) out.push('own teams meet');
  return out;
}

/** Plays matchdays by advancing active time (senior inactive), the way the app does. */
export function playActive(g: Game, matchdays: number): Game {
  let x = g;
  for (let i = 0; i < matchdays; i++) x = advance(x, PERIOD);
  return x;
}

export const ls = (g: Game): LeagueState => {
  if (!g.ls) throw new Error('no league');
  return g.ls;
};

export { migrateLeague };

export type Fixture = { label: string; raw: string };
type HistoricRow = { commit: string; label: string; save: string };
type BaselineRow = { label: string; save: string };

/** Every save shape we know: historic builds 1.0.0-1.0.1 (29), office baselines 1.1.x (4),
 *  version-1 rebuilds (2) and saves written by this build (4). */
export function allFixtures(historic: HistoricRow[], baselines: BaselineRow[]): Fixture[] {
  const out: Fixture[] = [];
  for (const h of historic) out.push({ label: `${h.commit} ${h.label}`, raw: h.save });
  for (const b of baselines) out.push({ label: `office-baseline ${b.label}`, raw: b.save });
  const v1 = (label: string) => JSON.parse(historic.find(h => h.commit === '292a67e' && h.label === label)!.save) as Record<string, unknown>;
  out.push({ label: 'v1 20 seasons', raw: json({ ...v1('20 seasons'), version: 1 }) });
  out.push({ label: 'v1 fresh', raw: json({ ...v1('fresh'), version: 1 }) });
  const fresh = createGame(START);
  out.push({ label: 'current fresh', raw: json(fresh) });
  out.push({ label: 'current 30 min', raw: json(advance(fresh, 1800)) });
  const big = clubWith(7, [30, 45, 45, 60, 20]);
  out.push({ label: 'current league-rich 3 seasons', raw: json(playActive(big, 30)) });
  out.push({ label: 'current league-rich mid-season', raw: json(playActive(big, 37)) });
  return out;
}
