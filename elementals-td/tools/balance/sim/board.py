"""Port of Logic/Board.luau. Step order: spawn lanes -> move -> status effects -> towers ->
compact -> wave-clear check. Function names keep the Luau ones (snake_case)."""
import math

from . import placement as P
from . import towerstats as TS
from .combat import apply_damage, hit_damage
from .config import CFG
from .grid import DIR_S, Grid

_next_monster_id = [0]


def reset_ids():
    _next_monster_id[0] = 0


class Tower:
    __slots__ = ("id", "element", "level", "cell", "x", "y", "cooldownLeft", "invested",
                 "cellsInRange", "kills", "row")

    def __init__(self, **kw):
        for k, v in kw.items():
            setattr(self, k, v)


class Monster:
    __slots__ = ("id", "typeId", "element", "hp", "maxHp", "armor", "baseSpeed", "shield",
                 "cell", "target", "heading", "progress", "px", "py", "slowPct", "slowLeft",
                 "burnDps", "burnLeft", "walked", "walkLimit", "juggled", "bounty", "lives",
                 "source", "wave", "hpMult", "alive", "specials", "defSpeed", "defBounty")


def compute_cells_in_range(grid, cell, rng):
    cx, cy = grid.coords(cell)
    r = math.ceil(rng + 0.5)
    out = []
    reach = (rng + 0.71) * (rng + 0.71)
    for y in range(max(1, cy - r), min(grid.height, cy + r) + 1):
        for x in range(max(1, cx - r), min(grid.width, cx + r) + 1):
            dx, dy = x - cx, y - cy
            if dx * dx + dy * dy <= reach:
                out.append((y - 1) * grid.width + x)
    return out


class Board:
    def __init__(self, owner_id):
        M, E = CFG.Match, CFG.Economy
        self.ownerId = owner_id
        self.grid = Grid(M["gridWidth"], M["gridHeight"], M["entrance"], M["exit"])
        self.towers = []
        self.towerByCell = {}
        self.nextTowerId = 1
        self.monsters = []
        self.waveQueue = []
        self.sentQueue = []
        self.waveSpawnTimer = 0.0
        self.sentSpawnTimer = 0.0
        self.gold = E["startGold"]
        self.income = E["startIncome"]
        self.lives = M["startLives"]
        self.eliminated = False
        self.ledger = {}
        self.waveTracking = {}
        self.stats = dict(kills=0, leaks=0, goldEarned=0, goldFromKills=0, goldFromIncome=0,
                          goldFromWaveBonus=0, goldSpentTowers=0, goldSpentMonsters=0,
                          towersBuilt=0, towersSold=0, upgrades=0, monstersSent=0,
                          livesLostToSent=0, wavesCleared=0,
                          # sim-only extras (not in Luau): bounty from sent monsters, leaks of sent
                          goldFromSentKills=0, sentLeaks=0)
        self.events = []
        self.record_events = False

    # ---- economy ---------------------------------------------------------------------
    def credit(self, amount, kind, key=None):
        if key is not None:
            if key in self.ledger:
                return False
            self.ledger[key] = True
        amount = math.floor(amount)
        if amount <= 0:
            return True
        self.gold = min(self.gold + amount, CFG.Economy["maxGold"])
        st = self.stats
        st["goldEarned"] += amount
        if kind == "kill":
            st["goldFromKills"] += amount
        elif kind == "income":
            st["goldFromIncome"] += amount
        elif kind == "waveBonus":
            st["goldFromWaveBonus"] += amount
        return True

    def spend(self, amount):
        if amount < 0 or amount != math.floor(amount) or self.gold < amount:
            return False
        self.gold -= amount
        return True

    # ---- towers ----------------------------------------------------------------------
    def can_place(self, x, y):
        if self.eliminated:
            return False, "ELIMINATED"
        if self.gold < TS.build_cost():
            return False, P.NOT_ENOUGH_GOLD
        ok, reason, _ = P.check(self.grid, x, y, self.monsters)
        return ok, reason

    def place(self, x, y, element):
        if element not in CFG.Towers["towers"]:
            return False, "BAD_ELEMENT", None
        if self.eliminated:
            return False, "ELIMINATED", None
        cost = TS.build_cost()
        if self.gold < cost:
            return False, P.NOT_ENOUGH_GOLD, None
        ok, reason, dist = P.check(self.grid, x, y, self.monsters)
        if not ok:
            return False, reason, None
        idx = self.grid.index(x, y)
        assert self.spend(cost)
        self.grid.blocked[idx] = True
        self.grid.dist = dist
        self.grid.version += 1
        row = TS.get(element, 1)
        t = Tower(id=self.nextTowerId, element=element, level=1, cell=idx, x=x, y=y,
                  cooldownLeft=0.0, invested=cost,
                  cellsInRange=compute_cells_in_range(self.grid, idx, row["range"]), kills=0,
                  row=row)
        self.nextTowerId += 1
        self.towers.append(t)
        self.towerByCell[idx] = t
        self.stats["towersBuilt"] += 1
        self.stats["goldSpentTowers"] += cost
        return True, None, t

    def place_row(self, x1, y1, x2, y2, element):
        results = []
        M = CFG.Match
        for (x, y) in P.row_cells(x1, y1, x2, y2, max(M["gridWidth"], M["gridHeight"])):
            ok, reason, _ = self.place(x, y, element)
            results.append(dict(x=x, y=y, ok=ok, reason=reason))
            if reason == P.NOT_ENOUGH_GOLD:
                break
        return results

    def tower_at(self, x, y):
        if not self.grid.in_bounds(x, y):
            return None
        return self.towerByCell.get(self.grid.index(x, y))

    def upgrade(self, x, y):
        if self.eliminated:
            return False, "ELIMINATED"
        t = self.tower_at(x, y)
        if not t:
            return False, "NO_TOWER"
        cost = TS.upgrade_cost(t.level)
        if cost is None:
            return False, "MAX_LEVEL"
        if not self.spend(cost):
            return False, P.NOT_ENOUGH_GOLD
        t.level += 1
        t.invested += cost
        t.row = TS.get(t.element, t.level)
        t.cellsInRange = compute_cells_in_range(self.grid, t.cell, t.row["range"])
        self.stats["upgrades"] += 1
        self.stats["goldSpentTowers"] += cost
        return True, None

    def sell(self, x, y):
        if self.eliminated:
            return False, "ELIMINATED", None
        t = self.tower_at(x, y)
        if not t:
            return False, "NO_TOWER", None
        refund = math.floor(t.invested * CFG.Towers["sellRefund"])
        del self.towerByCell[t.cell]
        self.towers.remove(t)
        self.grid.set_blocked(t.cell, False)
        self.gold = min(self.gold + refund, CFG.Economy["maxGold"])
        self.stats["towersSold"] += 1
        return True, None, refund

    # ---- monsters --------------------------------------------------------------------
    def live_count(self):
        return len(self.monsters) + len(self.waveQueue) + len(self.sentQueue)

    def enqueue(self, entry):
        if entry.get("wave") is not None:
            self.waveQueue.append(entry)
            tr = self.waveTracking.get(entry["wave"])
            if tr is None:
                tr = dict(spawned=0, killed=0, leaked=0, queued=0, paid=False)
                self.waveTracking[entry["wave"]] = tr
            tr["queued"] += 1
        else:
            self.sentQueue.append(entry)

    def _spawn(self, entry):
        d = CFG.monsterById[entry["typeId"]]
        _next_monster_id[0] += 1
        g = self.grid
        start = g.entrance
        target, heading = g.next_step(start, DIR_S)
        px, py = g.coords(start)
        hp = d["hp"] * entry["hpMult"]
        E = CFG.Economy
        m = Monster()
        m.id = _next_monster_id[0]
        m.typeId = d["id"]
        m.element = d["element"]
        m.hp = hp
        m.maxHp = hp
        m.armor = d["armor"]
        m.baseSpeed = d["speed"] * entry["speedMult"]
        m.shield = d["specials"].get("shield", 0) * entry["hpMult"]
        m.cell = start
        m.target = target
        m.heading = heading
        m.progress = 0.0
        m.px, m.py = px, py
        m.slowPct = 0.0
        m.slowLeft = 0.0
        m.burnDps = 0.0
        m.burnLeft = 0.0
        m.walked = 0.0
        m.walkLimit = g.dist[start] * E["juggleWalkFactor"] + E["juggleWalkBonusCells"]
        m.juggled = False
        m.bounty = d["bounty"] * entry["bountyMult"]
        m.lives = d["lives"]
        m.source = entry["source"]
        m.wave = entry.get("wave")
        m.hpMult = entry["hpMult"]
        m.alive = True
        m.specials = d["specials"]
        m.defSpeed = d["speed"]
        m.defBounty = d["bounty"]
        self.monsters.append(m)
        if m.wave is not None:
            tr = self.waveTracking[m.wave]
            tr["queued"] -= 1
            tr["spawned"] += 1
        return m

    def _spawn_children(self, parent):
        split = parent.specials.get("splitInto")
        if not split:
            return
        for _ in range(split["count"]):
            c = self._spawn(dict(typeId=split["id"], hpMult=parent.hpMult,
                                 speedMult=parent.baseSpeed / parent.defSpeed,
                                 bountyMult=parent.bounty / parent.defBounty,
                                 source=parent.source, wave=None))
            c.cell, c.target, c.heading, c.progress = parent.cell, parent.target, parent.heading, parent.progress
            c.px, c.py = parent.px, parent.py
            c.walked, c.walkLimit, c.juggled = parent.walked, parent.walkLimit, parent.juggled
            c.wave = parent.wave
            if parent.wave is not None:
                self.waveTracking[parent.wave]["spawned"] += 1

    def _resolve_wave(self, wave, killed):
        if wave is None:
            return
        tr = self.waveTracking[wave]
        if killed:
            tr["killed"] += 1
        else:
            tr["leaked"] += 1

    def _kill(self, m, killer):
        m.alive = False
        reward = 0 if m.juggled else m.bounty
        if m.source != "wave":
            reward *= CFG.Economy["sentBountyFraction"]
            self.stats["goldFromSentKills"] += math.floor(reward)
        self.credit(reward, "kill")
        self.stats["kills"] += 1
        if killer is not None:
            killer.kills += 1
        self._resolve_wave(m.wave, True)
        self._spawn_children(m)

    def _leak(self, m):
        m.alive = False
        self.lives -= m.lives
        self.stats["leaks"] += 1
        if m.source != "wave":
            self.stats["livesLostToSent"] += m.lives
            self.stats["sentLeaks"] += 1
        self._resolve_wave(m.wave, False)
        if self.record_events:
            self.events.append(("leak", m.typeId, m.source, m.lives))

    @staticmethod
    def _speed(m):
        s = m.baseSpeed
        if m.slowLeft > 0:
            s *= 1 - m.slowPct
        b = m.specials.get("berserk")
        if b and m.hp < m.maxHp * b["belowPct"]:
            s *= b["speedMult"]
        if m.juggled:
            s *= CFG.Economy["juggleSpeedMult"]
        return s

    def _move(self, m, dt):
        g = self.grid
        remaining = self._speed(m) * dt
        while remaining > 0 and m.alive:
            if m.cell == g.exit:
                self._leak(m)
                return
            if m.target is None:
                n, h = g.next_step(m.cell, m.heading)
                if n is None:
                    return
                m.target, m.heading = n, h
            need = 1 - m.progress
            if remaining < need:
                m.progress += remaining
                m.walked += remaining
                remaining = 0
            else:
                remaining -= need
                m.walked += need
                m.cell = m.target
                m.progress = 0.0
                m.target = None
                if m.cell != g.exit:
                    n, h = g.next_step(m.cell, m.heading)
                    m.target, m.heading = n, h
            if not m.juggled and m.walked > m.walkLimit:
                m.juggled = True
        ax, ay = g.coords(m.cell)
        if m.target is not None:
            bx, by = g.coords(m.target)
            m.px = ax + (bx - ax) * m.progress
            m.py = ay + (by - ay) * m.progress
        else:
            m.px, m.py = ax, ay

    def _remaining(self, m):
        if m.target is not None:
            return self.grid.dist[m.target] + (1 - m.progress)
        return self.grid.dist[m.cell]

    def _buckets(self):
        g = self.grid
        W, H = g.width, g.height
        buckets = {}
        for m in self.monsters:
            if m.alive:
                cx = min(max(math.floor(m.px + 0.5), 1), W)
                cy = min(max(math.floor(m.py + 0.5), 1), H)
                idx = (cy - 1) * W + cx
                b = buckets.get(idx)
                if b is None:
                    buckets[idx] = [m]
                else:
                    b.append(m)
        return buckets

    def _hit(self, tower, m, damage, pierce):
        if not m.alive:
            return
        apply_damage(m, hit_damage(damage, tower.element, m, pierce))
        if m.hp <= 0:
            self._kill(m, tower)

    def _fire(self, tower, buckets):
        row = tower.row
        rr = row["range"]
        range2 = rr * rr
        tx0, ty0 = tower.x, tower.y
        best = None
        bestD = math.inf
        cands = []
        for cell in tower.cellsInRange:
            b = buckets.get(cell)
            if b:
                for m in b:
                    if m.alive:
                        dx, dy = tx0 - m.px, ty0 - m.py
                        if dx * dx + dy * dy <= range2:
                            cands.append(m)
                            d = self._remaining(m)
                            if d < bestD or (d == bestD and best is not None and m.id < best.id):
                                best, bestD = m, d
        if best is None:
            return False
        target = best
        sp = row["special"]
        kind = sp["kind"]
        dmg = row["damage"]
        if kind == "splash_burn":
            tx, ty = target.px, target.py
            r2 = sp["splashRadius"] ** 2
            self._hit(tower, target, dmg, None)
            if not target.specials.get("burnImmune") and target.alive:
                bd = dmg * sp["burnDps"]
                if bd >= target.burnDps:
                    target.burnDps = bd
                target.burnLeft = max(target.burnLeft, sp["burnDuration"])
            cset = set()
            for m in cands:
                cset.add(m.id)
                if m is not target and m.alive and (tx - m.px) ** 2 + (ty - m.py) ** 2 <= r2:
                    self._hit(tower, m, dmg * sp["splashPct"], None)
            for cell in tower.cellsInRange:
                b = buckets.get(cell)
                if b:
                    for m in b:
                        if (m is not target and m.alive and m.id not in cset
                                and (tx - m.px) ** 2 + (ty - m.py) ** 2 <= r2):
                            self._hit(tower, m, dmg * sp["splashPct"], None)
        elif kind == "slow":
            self._hit(tower, target, dmg, None)
            if target.alive and not target.specials.get("slowImmune"):
                pct = sp["slowPct"] * (1 - target.specials.get("slowResist", 0))
                if pct >= target.slowPct or target.slowLeft <= 0:
                    target.slowPct = pct
                target.slowLeft = max(target.slowLeft, sp["slowDuration"])
        elif kind == "pierce":
            self._hit(tower, target, dmg, sp["armorPierce"])
        elif kind == "chain":
            hitset = {target.id}
            lx, ly = target.px, target.py
            self._hit(tower, target, dmg, None)
            d = dmg
            cr2 = sp["chainRange"] ** 2
            for _ in range(sp["chainTargets"]):
                nm = None
                nd = math.inf
                for m in self.monsters:
                    if m.alive and m.id not in hitset:
                        dd = (lx - m.px) ** 2 + (ly - m.py) ** 2
                        if dd <= cr2 and (dd < nd or (dd == nd and nm is not None and m.id < nm.id)):
                            nm, nd = m, dd
                if nm is None:
                    break
                d *= sp["chainPct"]
                hitset.add(nm.id)
                lx, ly = nm.px, nm.py
                self._hit(tower, nm, d, None)
        else:
            self._hit(tower, target, dmg, None)
        return True

    def _status(self, dt):
        mons = self.monsters
        for h in mons:
            aura = h.alive and h.specials.get("healAura")
            if aura:
                r2 = aura["radius"] ** 2
                for m in mons:
                    if m is not h and m.alive and (h.px - m.px) ** 2 + (h.py - m.py) ** 2 <= r2:
                        m.hp = min(m.maxHp, m.hp + aura["perSec"] * h.hpMult * dt)
        for m in mons:  # list may grow while iterating (split children), like Luau
            if m.alive:
                regen = m.specials.get("regenPerSec")
                if regen and m.burnLeft <= 0:
                    m.hp = min(m.maxHp, m.hp + regen * m.hpMult * dt)
                if m.burnLeft > 0:
                    apply_damage(m, m.burnDps * min(dt, m.burnLeft))
                    m.burnLeft -= dt
                    if m.burnLeft <= 0:
                        m.burnDps = 0
                    if m.hp <= 0:
                        self._kill(m, None)
                if m.slowLeft > 0:
                    m.slowLeft -= dt
                    if m.slowLeft <= 0:
                        m.slowPct = 0

    def _check_wave_clears(self, spawning_done):
        E = CFG.Economy
        for w, tr in self.waveTracking.items():
            if (not tr["paid"] and tr["queued"] == 0 and spawning_done(w)
                    and tr["killed"] + tr["leaked"] >= tr["spawned"]):
                tr["paid"] = True
                base = E["waveClearBonusBase"] + E["waveClearBonusPerWave"] * w
                frac = tr["killed"] / tr["spawned"] if tr["spawned"] > 0 else 1
                self.credit(base * frac, "waveBonus", "waveClear:%d" % w)
                self.stats["wavesCleared"] += 1

    def step(self, dt, spawning_done):
        if self.eliminated:
            return
        W, E = CFG.Waves, CFG.Economy
        maxAlive = E["maxAlivePerBoard"]
        self.waveSpawnTimer -= dt
        while self.waveQueue and self.waveSpawnTimer <= 0 and len(self.monsters) < maxAlive:
            self._spawn(self.waveQueue.pop(0))
            self.waveSpawnTimer += W["spawnSpacing"]
        if not self.waveQueue or len(self.monsters) >= maxAlive:  # QA F-m1: no banked burst at the cap
            self.waveSpawnTimer = max(self.waveSpawnTimer, 0)
        self.sentSpawnTimer -= dt
        while self.sentQueue and self.sentSpawnTimer <= 0 and len(self.monsters) < maxAlive:
            self._spawn(self.sentQueue.pop(0))
            self.sentSpawnTimer += W["spawnSpacing"] * 0.5
        if not self.sentQueue or len(self.monsters) >= maxAlive:
            self.sentSpawnTimer = max(self.sentSpawnTimer, 0)

        for m in self.monsters:
            if m.alive:
                self._move(m, dt)

        self._status(dt)

        buckets = None
        for t in self.towers:
            t.cooldownLeft -= dt
            if t.cooldownLeft <= 0:
                if buckets is None:
                    buckets = self._buckets()
                if self._fire(t, buckets):
                    t.cooldownLeft += t.row["cooldown"]
                else:
                    t.cooldownLeft = 0

        self.monsters = [m for m in self.monsters if m.alive]
        self._check_wave_clears(spawning_done)

    def eliminate(self):
        self.eliminated = True
        self.monsters = []
        self.waveQueue = []
        self.sentQueue = []
