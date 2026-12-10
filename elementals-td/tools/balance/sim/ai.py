"""Python port of src/shared/Logic/AI/init.luau (keep the two in sync, line by line).

The AI only reads what a human could see (its own board incl. the monsters walking on it, public
lives/income, opponents' tower placements and levels, the public next-wave preview) and only acts
through match.command(), under the same per-player command rate limit as a human client
(Remotes.RATE.MatchCommand). Everything is deterministic given (difficulty profile, seed).

Profile fields added in the alpha (Track 7) are optional; missing ones fall back to DEFAULTS so
older profile tables (tools/balance/sim/profiles.py) keep their behaviour.
"""
from . import placement as P
from . import towerstats as TS
from .combat import element_mult
from .config import CFG
from .rng import Rng
from . import waves as Waves

QTY = (10, 5, 1)

# Same token bucket as a human client's MatchCommand remote (src/shared/Net/Remotes.luau RATE).
CMD_RATE = 15
CMD_BURST = 30

DEFAULTS = dict(
    hesitate=0.0,         # chance per think to do nothing at all (slow / distracted player)
    bossPush=False,       # time the saved-up push to land with a boss wave
    bossPrep=False,       # before a boss wave: no new sends, defence first
    upgradeElementAware=False,  # "focus" upgrades weigh the tower's element vs the coming threat
)


def _opt(p, k):
    v = p.get(k)
    return DEFAULTS[k] if v is None else v


class AI:
    def __init__(self, difficulty, seed, profile=None):
        self.difficulty = difficulty
        self.p = profile if profile is not None else CFG.AITemplates["difficulties"][difficulty]
        self.rng = Rng(seed * 31 + 7)
        p = self.p
        names = p["templates"]
        self.templateName = names[self.rng.range(1, len(names)) - 1]
        self.cells = CFG.AITemplates["templates"][self.templateName]["cells"]
        els = p["elements"]
        if p["elementMode"] == "single":
            self.element = els[self.rng.range(1, len(els)) - 1]
        else:
            self.element = els[0]
        self.timer = p["thinkInterval"] * self.rng.float()  # stagger bots
        self.placed = 0
        self.lastLives = None
        self.calmUntil = 0
        self.spentBuild = 0
        self.spentUpgrade = 0
        self.rotate = 0
        self.coverKey = None
        self.cover = {}
        self.bursting = False
        self.firstFree = 1  # template index (1-based) of the first cell that may still be free
        self.tokens = CMD_BURST  # command rate limit, exactly like a human client
        self.waveThreatOf = -1  # wave index the cached next-wave threat belongs to
        self.waveThreat = {}

    # --------------------------------------------------------------------- helpers
    def _command(self, match, pid, cmd):
        # Every command costs one token, like a human's MatchCommand remote call.
        if self.tokens < 1:
            return False, "RATE_LIMITED", None
        self.tokens -= 1
        return match.command(pid, cmd)

    def _threat(self, match, board):
        """HP per element (Neutral excluded) of the public next wave plus the sent monsters walking
        on our own board (both visible to a human). The next-wave part is cached per wave."""
        if self.waveThreatOf != match.waveIndex:
            ww = {}
            for g in match.next_wave()["groups"]:
                d = CFG.monsterById[g["id"]]
                if d["element"] != "Neutral":
                    ww[d["element"]] = ww.get(d["element"], 0) + d["hp"] * g["hpMult"] * g["count"]
            self.waveThreatOf = match.waveIndex
            self.waveThreat = ww
        w = dict(self.waveThreat)
        for m in board.monsters:
            if m.alive and m.source != "wave" and m.element != "Neutral":
                w[m.element] = w.get(m.element, 0) + m.maxHp
        return w

    def _elementForNewTower(self, match, board):
        p = self.p
        mode = p["elementMode"]
        if mode == "single":
            return self.element
        els = p["elements"]
        if mode == "counter" or mode == "adaptive":
            # counter: the public next wave only. adaptive: next wave + sent monsters on our board.
            if mode == "adaptive":
                weight = self._threat(match, board)
            else:
                wave = match.next_wave()
                weight = {}
                for g in wave["groups"]:
                    d = CFG.monsterById[g["id"]]
                    if d["element"] != "Neutral":
                        weight[d["element"]] = weight.get(d["element"], 0) + d["hp"] * g["count"]
            bestEl, bestW = None, 0
            for el in CFG.Elements["elements"]:
                w = weight.get(el, 0)
                if w > bestW:
                    bestEl, bestW = el, w
            if bestEl is not None:
                for t_el in els:
                    if CFG.Elements["beats"][t_el] == bestEl:
                        return t_el
        el = els[(self.placed % len(els))]
        return el

    def _coverage(self, board):
        g = board.grid
        key = (g.version, len(board.towers), board.stats["upgrades"])
        if key == self.coverKey:
            return self.cover
        route = g.route()
        pts = [g.coords(c) for c in route]
        cover = {}
        for t in board.towers:
            r = t.row["range"]
            r2 = r * r
            n = 0
            for (x, y) in pts:
                dx, dy = x - t.x, y - t.y
                if dx * dx + dy * dy <= r2:
                    n += 1
            cover[t.id] = n
        self.coverKey = key
        self.cover = cover
        return cover

    def _pickUpgrade(self, match, board):
        p = self.p
        cap = p["maxUpgradeLevel"]
        cands = [t for t in board.towers if t.level < cap]
        if not cands:
            return None
        mode = p["upgradeMode"]
        if mode == "random":
            return cands[self.rng.range(1, len(cands)) - 1]
        cover = self._coverage(board)
        aware = _opt(p, "upgradeElementAware")
        mult = None
        if aware:
            # Effective damage factor of each element vs the coming threat (Neutral share counts 1).
            w = self._threat(match, board)
            tot = 0
            for el in CFG.Elements["elements"]:
                tot += w.get(el, 0)
            mult = {}
            for el in CFG.Elements["elements"]:
                if tot > 0:
                    s = 0
                    for mel in CFG.Elements["elements"]:
                        s += w.get(mel, 0) * element_mult(el, mel)
                    mult[el] = s / tot
                else:
                    mult[el] = 1
        best, bestKey = None, None
        for t in cands:
            c = cover.get(t.id, 0)
            if c <= 0:
                continue
            if mode == "spread":
                key = (-t.level, c, -t.id)
            else:  # focus: most route cells covered first, lower level breaks ties
                if mult is not None:
                    c = c * mult[t.element]
                key = (c, -t.level, -t.id)
            if bestKey is None or key > bestKey:
                best, bestKey = t, key
        return best

    def _tryBuild(self, match, pid, board):
        cells = self.cells
        n = len(cells)
        tries = 0
        i = self.firstFree
        allBuilt = True
        while i <= n and tries < self.p["lookahead"]:
            x, y = cells[i - 1]
            idx = board.grid.index(x, y)
            if idx not in board.towerByCell:
                allBuilt = False
                tries += 1
                el = self._elementForNewTower(match, board)
                ok, reason, _ = self._command(match, pid, dict(type="place", x=x, y=y, element=el))
                if ok:
                    self.placed += 1
                    self.spentBuild += TS.build_cost()
                    return True
                if reason == P.NOT_ENOUGH_GOLD or reason == "RATE_LIMITED":
                    return False
                # MONSTER_ON_CELL (or anything else): skip for now, retry on a later think
            elif allBuilt:
                self.firstFree = i + 1
            i += 1
        return False

    def _templateDone(self, board):
        return self.firstFree > len(self.cells)

    def _pickTarget(self, match, pid):
        pol = self.p["targetPolicy"]
        opp = [q for q in match.alive_players() if q != pid]
        if not opp:
            return None
        if pol == "all":
            return "ALL"
        if pol == "random":
            return opp[self.rng.range(1, len(opp)) - 1]
        best, bestKey = None, None
        for q in opp:
            b = match.players[q].board
            if pol == "weakest":
                key = (-b.lives, -b.income)
            else:  # leader
                key = (b.income, b.lives)
            if bestKey is None or key > bestKey:
                best, bestKey = q, key
        return best

    def _pool(self, match):
        # sendPlan: list of {fromWave, pool}; the last entry whose fromWave <= current wave applies.
        pool = None
        for entry in self.p["sendPlan"]:
            if entry["fromWave"] <= match.waveIndex:
                pool = entry["pool"]
        return pool or self.p["sendPlan"][0]["pool"]

    @staticmethod
    def _regenWasted(d):
        # Fire towers burn, and a burning monster does not regenerate (Board status step).
        return bool(d["specials"].get("regenPerSec")) and not d["specials"].get("burnImmune")

    @staticmethod
    def _towerFactor(t_el, d):
        """How hard a tower of element t_el hits monster d, relative to a plain neutral hit
        (element multiplier adjusted for the specials that matter against that tower)."""
        f = element_mult(t_el, d["element"])
        sp = d["specials"]
        if t_el == "Fire":
            if sp.get("burnImmune"):
                f *= 0.9
            elif sp.get("regenPerSec"):
                f *= 1.15  # its regeneration is switched off while it burns
        elif t_el == "Water":
            if sp.get("slowImmune"):
                f *= 0.85
            elif sp.get("slowResist"):
                f *= 1 - 0.3 * sp["slowResist"]
        elif t_el == "Earth":
            if d["armor"] >= 3:
                f *= 1.1  # armour pierce makes heavy armour less useful
        return f

    def _pickMonster(self, match, pid, target):
        p = self.p
        pool = self._pool(match)
        pol = p["monsterPolicy"]
        if pol == "random":
            return pool[self.rng.range(1, len(pool)) - 1]
        if pol == "rotate":
            self.rotate += 1
            return pool[(self.rotate - 1) % len(pool)]
        if pol == "counter" and target != "ALL":
            # Count the target's tower elements (tower placements are public) and send a monster
            # that resists the most common one; pool order breaks ties. A regenerating monster is
            # never sent at a Fire maze: burn blocks regeneration.
            counts = {}
            for t in match.players[target].board.towers:
                counts[t.element] = counts.get(t.element, 0) + 1
            top, topN = None, 0
            for el in CFG.Elements["elements"]:
                if counts.get(el, 0) > topN:
                    top, topN = el, counts[el]
            if top is not None:
                for mid in pool:
                    d = CFG.monsterById[mid]
                    if CFG.Elements["beats"].get(d["element"]) == top and not (
                            top == "Fire" and self._regenWasted(d)):
                        return mid
        if pol == "smart":
            # Score every pool monster against the target's towers, weighted by tower level
            # (placements and levels are public); lowest expected damage taken wins, pool order
            # breaks ties. "ALL" scores against every opponent's towers together.
            lv = {}
            targets = [q for q in match.alive_players() if q != pid] if target == "ALL" else [target]
            for q in targets:
                for t in match.players[q].board.towers:
                    lv[t.element] = lv.get(t.element, 0) + t.level
            tot = sum(lv.values())
            if tot > 0:
                best, bestF = None, None
                for mid in pool:
                    d = CFG.monsterById[mid]
                    f = 0
                    for el in CFG.Elements["elements"]:
                        n = lv.get(el, 0)
                        if n > 0:
                            f += n * self._towerFactor(el, d)
                    f = f / tot
                    if bestF is None or f < bestF - 1e-9:
                        best, bestF = mid, f
                return best
        return pool[0]

    # --------------------------------------------------------------------- main loop
    def update(self, match, pid, dt):
        self.tokens = min(CMD_BURST, self.tokens + CMD_RATE * dt)
        self.timer -= dt
        if self.timer > 0:
            return
        self.timer += self.p["thinkInterval"]
        self.think(match, pid)

    def think(self, match, pid):
        p = self.p
        hes = _opt(p, "hesitate")
        if hes > 0 and self.rng.float() < hes:
            return  # distracted this time
        board = match.players[pid].board
        if self.lastLives is not None and board.lives < self.lastLives:
            self.calmUntil = match.time + p["panicSeconds"]
        self.lastLives = board.lives
        wave = match.waveIndex
        canSend = (p["sendShare"] > 0 and wave >= p["sendStartWave"] and match.time >= self.calmUntil
                   and len(match.alive_players()) > 1)
        bossNext = Waves.is_boss_wave(wave + 1)
        if canSend and bossNext and _opt(p, "bossPrep") and not _opt(p, "bossPush"):
            canSend = False  # our own boss defence first
        inWindow = True
        if p["sendTiming"] == "wave":
            # Time the attack so it lands together with the next automatic wave.
            ttw = match.time_to_next_wave()
            lead = CFG.Economy["transportSeconds"]
            inWindow = lead - 1 <= ttw <= lead + p["sendWindow"]
        if canSend and not self.bursting:
            # Save up for a big push: start sending once the budget reaches burstPerWave * wave,
            # then keep sending until the budget is spent. With bossPush the push goes in with the
            # next boss wave instead (every board meets the boss at the same time).
            budget0 = p["sendShare"] * board.stats["goldEarned"] - board.stats["goldSpentMonsters"]
            if _opt(p, "bossPush"):
                if bossNext and budget0 >= p["burstPerWave"]:
                    self.bursting = True
            elif budget0 >= p["burstPerWave"] * max(1, wave):
                self.bursting = True
        if not self.bursting:
            inWindow = False
        budget = 0
        if canSend:
            budget = p["sendShare"] * board.stats["goldEarned"] - board.stats["goldSpentMonsters"]
        actions = p["actionsPerThink"]
        while actions > 0:
            actions -= 1
            if canSend and inWindow and self._trySend(match, pid, board, budget):
                budget = p["sendShare"] * board.stats["goldEarned"] - board.stats["goldSpentMonsters"]
                continue
            if canSend and inWindow:
                self.bursting = False  # push finished (budget spent or nothing affordable)
            reserve = max(0, budget) if canSend else 0
            if not self._defend(match, pid, board, reserve):
                break

    def _trySend(self, match, pid, board, budget):
        target = self._pickTarget(match, pid)
        if target is None:
            return False
        mid = self._pickMonster(match, pid, target)
        nTargets = len(match.alive_players()) - 1 if target == "ALL" else 1
        per = CFG.monsterById[mid]["cost"] * nTargets
        for q in QTY:
            if q <= self.p["sendChunk"] and per * q <= budget and per * q <= board.gold:
                ok, _, _ = self._command(match, pid, dict(type="send", monster=mid, quantity=q, target=target))
                return ok
        return False

    def _defend(self, match, pid, board, reserve):
        p = self.p
        spendable = board.gold - reserve
        done = self._templateDone(board)
        wantUpgrade = done or (match.waveIndex >= p["upgradeStartWave"]
                               and self.spentUpgrade < p["upgradeShare"] * (self.spentBuild + self.spentUpgrade))
        if wantUpgrade:
            t = self._pickUpgrade(match, board)
            if t is not None:
                cost = TS.upgrade_cost(t.level)
                if cost <= spendable:
                    ok, _, _ = self._command(match, pid, dict(type="upgrade", x=t.x, y=t.y))
                    if ok:
                        self.spentUpgrade += cost
                        return True
                if done:
                    return False  # saving up for the upgrade
        if not done and spendable >= TS.build_cost():
            return self._tryBuild(match, pid, board)
        return False

