// 3.0 prototype (flag manager.prototype, owner decisions 30.12.2026, files 53/54). Headless.
// Parent: pure rules + flag OFF = 2.0.2 behaviour. Child (flag ON): training ground, stalls, actions,
// offline, save round trip, existing clubs, test jump, wiring.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, advance, childrenPointsNeeded, createGame, economy, moneyMult, parseSave, type Game } from './engine';
import {
  childrenPointsPerMinute, coachPower, coachPrice, coachWage, initialMgr, managerOn, MGR, sellerPrice, stallMode, talentMult, talentStars, validMgr,
} from './manager';

let n = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); n++; };
const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const CHILD = process.env.FCI_MGR_CHILD === '1';

if (!CHILD) {
  assert.ok(!process.env.EXPO_PUBLIC_FCI_FLAGS, 'unset EXPO_PUBLIC_FCI_FLAGS before running checks');
  ok(!managerOn(), 'flag OFF by default');
  // Pure rules (file 54 values).
  ok(MGR.commission === 0.2 && MGR.sellerHire === 40 && MGR.coachHire === 32 && MGR.coachGrowth === 1.3 && MGR.coachPower === 1.4 && MGR.xpScale === 2, 'file 54 starting values');
  ok(coachPower(0) === 0 && coachPower(1) === 1 && Math.abs(coachPower(3) - 1.96) < 1e-9, 'coach power x1.4 per level');
  ok(coachPrice(0, 1) === 32 && coachPrice(1, 1) === 42 && sellerPrice(1.3) === 52, 'prices x money level');
  ok(coachWage(0, 5) === 0 && Math.abs(coachWage(4, 1) - 0.4) < 1e-9, 'coach wage 0.05 x level^1.5 x money level');
  const stars = Array.from({ length: 2000 }, (_, i) => talentStars(12345, i + 1));
  const share = (s: number) => stars.filter(x => x === s).length / stars.length;
  ok(stars.every(s => s >= 1 && s <= 5) && Math.abs(share(1) - 0.2) < 0.04 && Math.abs(share(3) - 0.3) < 0.04 && Math.abs(share(5) - 0.05) < 0.02, `talent spread 20/30/30/15/5 % (got ${[1, 2, 3, 4, 5].map(share).map(x => Math.round(x * 100)).join('/')})`);
  ok(talentStars(7, 3) === talentStars(7, 3) && talentMult(5) / talentMult(1) > 2.8, 'talent fixed per player; 5 stars ~2.8x 1 star');
  const m0 = initialMgr(true, false, 100);
  ok(m0.coach === 0 && m0.sellers.length === 0 && m0.pos === 'train0', 'new club: nothing hired');
  const mOld = initialMgr(false, true, 100);
  ok(mOld.coach === 3 && mOld.sellers.length === 3, 'existing club keeps its stations staffed (file 53 §5)');
  ok(childrenPointsPerMinute({ ...m0, arriveAt: 200 }, 150, true) === 0 && childrenPointsPerMinute(m0, 150, true) === 1 && childrenPointsPerMinute(m0, 150, false) === 0, 'no coach: manager trains (1/min) only after arriving and only while active');
  ok(childrenPointsPerMinute({ ...m0, coach: 2 }, 150, false) === 1.4 && childrenPointsPerMinute({ ...m0, coach: 2 }, 150, true) === 2.8, 'coach trains offline too; manager there = help x2');
  ok(!stallMode(m0, 'scarf', 150, true).sells && stallMode({ ...m0, pos: 'scarf' }, 'scarf', 150, true).commission === 0, 'unstaffed stall stands still; manager selling = no commission');
  const ms = stallMode({ ...m0, pos: 'cap', sellers: ['cap'] }, 'cap', 150, true);
  ok(ms.sells && ms.demand === 1.5 && ms.commission === 0.2, 'seller + manager: help +50 %, 20 % commission');
  ok(validMgr(undefined) && validMgr(m0) && !validMgr({ ...m0, pos: 'moon' }) && !validMgr({ ...m0, sellers: ['cap', 'cap'] }) && !validMgr({ ...m0, coach: -1 }) && !validMgr({ ...m0, xp: { x: 1 } }), 'save validation');
  // Flag OFF: the 2.0.2 game is untouched.
  {
    let g = createGame(5);
    g = advance(g, 600);
    ok(g.mgr === undefined && economy(g).managerWages === 0, 'OFF: no manager state, no wage');
    const r = act(g, { type: 'upgrade', ids: [g.players[0].id], amount: 1 });
    ok(r.game.players[0].level === 2, 'OFF: Children still train for cash');
    ok(act(g, { type: 'mgr-move', to: 'scarf' }).game === g, 'OFF: manager actions refused');
  }
  const r = spawnSync(process.execPath, [process.argv[1]], { env: { ...process.env, FCI_MGR_CHILD: '1', EXPO_PUBLIC_FCI_FLAGS: 'manager.prototype' }, encoding: 'utf8' });
  if (r.status !== 0) { console.error(r.stdout, r.stderr); throw new Error('flag-ON child failed'); }
  const m = /CHILD (\d+)/.exec(r.stdout); ok(m && Number(m[1]) > 20, `flag ON child passed (${m?.[1]} assertions)`);
  // Wiring.
  ok(/'manager\.prototype'/.test(src('game/contracts/flagBuildPolicy.js')) && /'manager\.prototype': 'Owner decision 30\.12\.2026/.test(src('game/contracts/flagBuildPolicy.js')), 'flag known and excluded from 2.0.x launch lists');
  ok(!src('eas.json').includes('manager.prototype'), 'not in any eas.json profile yet');
  ok(/useFeatureFlag\('manager\.prototype'\)/.test(src('components/ManagerCard.tsx')) && /<ManagerCard \/>/.test(src('components/club/ClubScreenV2.tsx')), 'Manager card on the Club screen behind the flag');
  ok(/managerProto && game\.mgr/.test(src('components/Grounds.tsx')) && /ManagerFigure/.test(src('components/Grounds.tsx')), 'figure on the grounds map behind the flag');
  console.log(`manager-prototype checks passed (${n} assertions)`);
} else {
  ok(managerOn(), 'child: flag ON');
  // New club: the manager starts at the training ground, nothing hired.
  let g = advance(createGame(9), 0);
  ok(g.mgr && g.mgr.coach === 0 && g.mgr.pos === 'train0', 'new club: manager at the training ground, no coach');
  ok(act(g, { type: 'upgrade', ids: [g.players[0].id], amount: 1 }).game === g, 'Children cannot train for cash');
  const kid = g.players[0];
  const need = childrenPointsNeeded(g, kid);
  ok(need === 4, 'level 1 -> 2 needs 4 points (2 x the old $2 price)');
  const mins = need / talentMult(talentStars(g.identitySeed, kid.id));
  g = advance(g, Math.ceil(mins * 60) + 1);
  ok(g.players.find(p => p.id === kid.id)!.level === 2, `manager trains: level 2 after ~${mins.toFixed(1)} min (talent ${talentStars(g.identitySeed, kid.id)}★)`);
  // Offline without a coach: no training.
  const lv = (x: Game) => x.players.filter(p => p.department === 0).map(p => p.level).join(',');
  const off = advance(g, 3600, true);
  ok(lv(off) === lv(g), 'offline without a coach: children stand still');
  // Walking away stops training; arriving takes the walk time.
  g.cash = 1000; g.stadium.shop = 1;
  let w = act(g, { type: 'mgr-move', to: 'scarf' }).game;
  ok(w.mgr!.pos === 'scarf' && w.mgr!.arriveAt === g.activeSeconds + MGR.walkSeconds, 'move: walks for 4 s');
  const awayLv = lv(advance(w, 600));
  ok(awayLv === lv(w), 'manager at a stall: children stand still');
  ok(act(w, { type: 'mgr-move', to: 'scarf' }).game === w, 'already there: refused');
  // Coach: hire, trains offline, wage.
  let h = act(w, { type: 'mgr-coach' }).game;
  ok(h.mgr!.coach === 1 && h.cash === w.cash - coachPrice(0, moneyMult(w)), 'hire coach at its price');
  ok(Math.abs(economy(h).managerWages - coachWage(1, moneyMult(h))) < 1e-9 && economy(h).expenses > economy(w).expenses, 'coach wage is an expense');
  ok(lv(advance(h, 3600, true)) !== lv(h), 'offline with a coach: children train');
  h = act(h, { type: 'mgr-coach' }).game;
  ok(h.mgr!.coach === 2, 'upgrade coach');
  // Seller.
  const noShop = { ...h, stadium: { ...h.stadium, shop: 0 } };
  ok(act(noShop, { type: 'mgr-seller', key: 'cap' }).game === noShop && act(noShop, { type: 'mgr-move', to: 'cap' }).game === noShop, 'stalls need the fan shop');
  const s1 = act(h, { type: 'mgr-seller', key: 'cap' }).game;
  ok(s1.mgr!.sellers.includes('cap') && s1.cash === h.cash - sellerPrice(moneyMult(h)), 'hire seller at its price');
  ok(act(s1, { type: 'mgr-seller', key: 'cap' }).game === s1, 'one seller per stall');
  // Save round trip and corrupt values.
  const back = parseSave(JSON.stringify(s1));
  ok(JSON.stringify(back.mgr) === JSON.stringify(s1.mgr), 'Game.mgr survives save/load');
  for (const bad of [{ ...s1.mgr, pos: 'x' }, { ...s1.mgr, coach: 1.5 }, { ...s1.mgr, sellers: ['nope'] }, 'x']) {
    const raw = JSON.parse(JSON.stringify(s1)); raw.mgr = bad;
    ok((() => { try { parseSave(JSON.stringify(raw)); return false; } catch { return true; } })(), `corrupt mgr ${JSON.stringify(bad).slice(0, 40)}: refused`);
  }
  // Matchday stalls: test jump to a club with stadium, fan shop and stock.
  const { managerTestJump } = require('./managerJump') as typeof import('./managerJump');
  let j = managerTestJump(createGame(21));
  ok(j.stadiumOwned && j.stadium.shop > 0 && j.stock.scarf > 0 && j.mgr!.sellers.length === 0, 'test jump: stadium, fan shop, merchandise stock, no sellers yet');
  const playOne = (x: Game) => { let y = x; const id = y.league.reports.at(-1)?.id; for (let i = 0; i < 400 && y.league.reports.at(-1)?.id === id; i++) y = advance(y, 1); return y; };
  j = { ...j, mgr: { ...j.mgr!, pos: 'train0', arriveAt: 0 } };
  const m1 = playOne(j);
  const rep1 = m1.league.reports.at(-1)!;
  ok(!rep1.sold!.scarf && !rep1.sold!.cap && !rep1.sold!.shirt && m1.stock.scarf === j.stock.scarf && rep1.warnings.some(x => /No one at the/.test(x)), 'no sellers, manager away: merchandise sells nothing, stock kept, warning shown');
  const atShirt = { ...m1, mgr: { ...m1.mgr!, pos: 'shirt' as const, arriveAt: 0 } };
  const m2 = playOne(atShirt);
  ok((m2.league.reports.at(-1)!.sold!.shirt ?? 0) > 0 && !m2.league.reports.at(-1)!.sold!.scarf, 'manager at the shirt stall: only shirts sell');
  const staffed = { ...m2, mgr: { ...m2.mgr!, sellers: ['scarf' as const], pos: 'train0' as const } };
  const m3 = playOne(staffed);
  ok((m3.league.reports.at(-1)!.sold!.scarf ?? 0) > 0, 'seller: scarves sell without the manager');
  ok(m3.league.reports.at(-1)!.shop < (m3.league.reports.at(-1)!.sold!.scarf ?? 0) * 12 * moneyMult(m3) * 1.2, 'commission reduces the shop takings');
  // Existing club (not fresh) keeps its stations.
  const old = createGame(3); old.unlocked[1] = true; old.stadium.shop = 1;
  const oa = advance(old, 0);
  ok(oa.mgr!.coach === 3 && oa.mgr!.sellers.length === 3, 'existing club: coach and sellers granted at first sight');
  console.log(`CHILD ${n}`);
}
