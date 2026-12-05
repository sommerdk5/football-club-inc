// Shared harness for the independent WP03 save tests (game/save-*.check.ts).
// Written from MASTER-del-A §4 (A-SAV-*), not from the WP02 implementation.
//
// Every case is one of:
//   test()     ACTIVE: must pass today and after WP02;
//   gated()    contract case (kontrakter/wp02-save-api.md): ACTIVE once the WP02 API is in the
//              build, PENDING (not run) before, FAIL when WP02 is expected (SAVE_EXPECT_WP02=1, or
//              part of the WP02 API found) -- so it cannot silently go pending after WP02 lands;
//   pending()  spec behaviour with no contract yet: runs, reported PENDING while it fails and
//              UNEXPECTED PASS if it starts passing (then it must be moved to active).
// Nothing pending is ever counted as passed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

export const START = 1_700_000_000_000;
/** T1 on every PR (default); T2 nightly (SAVE_TIER=T2): larger corpus, enforced perf budgets. */
export const TIER: 'T1' | 'T2' = process.env.SAVE_TIER === 'T2' ? 'T2' : 'T1';

export const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/** JSON with object keys sorted, so two pipelines that build the same data compare equal. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}
export const hashOf = (value: unknown) => sha256(canonical(value));
export const utf8Bytes = (text: string) => Buffer.byteLength(text, 'utf8');

// ---------------------------------------------------------------------------------------------
// Fake AsyncStorage with crash injection (A-SAV-12: "kill midt i migrationen").
// ---------------------------------------------------------------------------------------------
export class Killed extends Error { constructor() { super('process killed (simulated)'); this.name = 'Killed'; } }

export interface Storage { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; }

export class FakeStorage implements Storage {
  data = new Map<string, string>();
  writes: string[] = [];
  reads: string[] = [];
  /** Kill the "process" on write number `killAt` (0-based). */
  killAt = -1;
  /** 'none': the killed write does not happen; 'torn': half of the value is written, then the
   *  process dies; 'lie': from write `killAt` on, every setItem answers OK but stores only half of
   *  the value (a lying disk) and the process keeps running. */
  tear: 'none' | 'torn' | 'lie' = 'none';
  dead = false;
  constructor(entries: Iterable<[string, string]> = []) { for (const [k, v] of entries) this.data.set(k, v); }
  async getItem(key: string) {
    if (this.dead) throw new Killed();
    this.reads.push(key);
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  async setItem(key: string, value: string) {
    if (this.dead) throw new Killed();
    if (this.tear === 'lie' && this.killAt >= 0 && this.writes.length >= this.killAt) {
      this.writes.push(key);
      this.data.set(key, value.slice(0, Math.floor(value.length / 2)));
      return;
    }
    if (this.writes.length === this.killAt) {
      if (this.tear === 'torn') this.data.set(key, value.slice(0, Math.floor(value.length / 2)));
      this.writes.push(key);
      this.dead = true;
      throw new Killed();
    }
    this.writes.push(key);
    this.data.set(key, value);
  }
  /** What survives on "disk" after the kill: a fresh storage for the next app start. */
  restart(): FakeStorage { return new FakeStorage(this.data); }
}

// ---------------------------------------------------------------------------------------------
// Test registry with pending (awaiting WP02) cases.
// ---------------------------------------------------------------------------------------------
export class Pending extends Error { constructor(message: string) { super(message); this.name = 'Pending'; } }

type Result = { name: string; ids: string; status: 'pass' | 'fail' | 'pending' | 'unexpected-pass'; note?: string; waits?: Waits };
/** What a pending case waits for: it only becomes active once that work package / build exists. */
export type Waits = 'WP02' | 'WP05' | 'WP06' | 'TF1';

/**
 * Contract cases (gated) must never silently fall back to PENDING once WP02 is expected:
 * tests/save/wp02.ts sets this when SAVE_EXPECT_WP02=1 (CI on claude/next-integration and T2)
 * or when part of the WP02 API is found but not all of it (e.g. a renamed module).
 */
export const contractExpectation = { expected: false, why: '' };

export class Suite {
  private results: Result[] = [];
  constructor(readonly title: string) {}

  /** Active case: must pass. */
  async test(ids: string, name: string, fn: () => unknown | Promise<unknown>) {
    try {
      await fn();
      this.results.push({ name, ids, status: 'pass' });
      console.log(`  ok      ${ids} ${name}`);
    } catch (error) {
      this.results.push({ name, ids, status: 'fail', note: (error as Error).stack ?? String(error) });
      console.log(`  FAIL    ${ids} ${name}\n${indent((error as Error).stack ?? String(error))}`);
    }
  }

  /** Spec behaviour with no contract yet. Runs; failure = PENDING (reason printed), success = UNEXPECTED PASS. */
  async pending(ids: string, name: string, waits: Waits, reason: string, fn: () => unknown | Promise<unknown> = () => { throw new Pending('no contract or API for this case yet'); }) {
    try {
      await fn();
      this.results.push({ name, ids, status: 'unexpected-pass', note: reason, waits });
      console.log(`  UNEXPECTED PASS ${ids} ${name} (marked pending on ${waits}: ${reason}) -> move to active`);
    } catch (error) {
      const why = error instanceof Pending ? error.message : `${(error as Error).name}: ${(error as Error).message.split('\n')[0]}`;
      this.results.push({ name, ids, status: 'pending', note: `${reason} | today: ${why}`, waits });
      console.log(`  PENDING ${ids} ${name}\n          awaiting ${waits}: ${reason}\n          today:    ${why}`);
    }
  }

  /** Contract case (WP02): ACTIVE (must pass) when `present`; otherwise PENDING without running,
   *  or FAIL when WP02 is expected (contractExpectation) -- so it can never silently go pending. */
  async gated(ids: string, name: string, present: boolean, reason: string, fn: () => unknown | Promise<unknown>) {
    if (present) return this.test(ids, name, fn);
    if (contractExpectation.expected) {
      this.results.push({ name, ids, status: 'fail', note: `WP02 expected (${contractExpectation.why}) but not found: ${reason}` });
      console.log(`  FAIL    ${ids} ${name}\n          WP02 is expected (${contractExpectation.why}) but its API was not found: ${reason}`);
      return;
    }
    this.results.push({ name, ids, status: 'pending', note: reason, waits: 'WP02' });
    console.log(`  PENDING ${ids} ${name}\n          awaiting WP02: ${reason}`);
  }

  /** Prints the summary, writes the run-checks report file and sets the exit code. */
  finish() {
    const n = (s: Result['status']) => this.results.filter(r => r.status === s).length;
    const pend = this.results.filter(r => r.status === 'pending' || r.status === 'unexpected-pass');
    const pendingBy: Record<string, number> = {};
    for (const r of pend) pendingBy[r.waits ?? 'WP02'] = (pendingBy[r.waits ?? 'WP02'] ?? 0) + 1;
    const summary = { suite: this.title, tier: TIER, passed: n('pass'), failed: n('fail'), pending: n('pending'), unexpectedPass: n('unexpected-pass'), pendingBy,
      pendingCases: pend.map(r => `[awaits ${r.waits ?? 'WP02'}] ${r.ids} ${r.name}`) };
    const by = Object.entries(pendingBy).map(([w, k]) => `${k} awaiting ${w}`).join(', ') || 'none';
    console.log(`\n${this.title} [${TIER}]: ${summary.passed} passed, ${summary.failed} failed, pending: ${by}, ${summary.unexpectedPass} unexpected pass`);
    if (process.env.CHECK_REPORT_FILE) writeFileSync(process.env.CHECK_REPORT_FILE, JSON.stringify(summary));
    // A pending case that passes is not a failure, unless strict mode asks for it (CI may flip
    // this once WP02 has landed so stale pending markers cannot hide).
    const strict = process.env.SAVE_PENDING_STRICT === '1';
    if (summary.failed > 0 || (strict && summary.unexpectedPass > 0)) process.exitCode = 1;
  }
}

const indent = (s: string) => s.split('\n').slice(0, 12).map(l => `          ${l}`).join('\n');

export const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export { assert };
