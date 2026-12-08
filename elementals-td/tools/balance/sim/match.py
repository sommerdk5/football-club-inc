"""Port of Logic/Match.luau: wave clock, income settlement, sends + transit, eliminations."""
import math

from . import waves as Waves
from .board import Board
from .config import CFG

QUANTITIES = (1, 5, 10)


class Player:
    def __init__(self, pid, spec):
        self.id = pid
        self.name = spec.get("name", pid)
        self.isBot = bool(spec.get("isBot"))
        self.difficulty = spec.get("difficulty")
        self.controller = spec.get("controller")
        self.board = Board(pid)
        self.connected = True
        self.disconnectedAt = None
        self.placement = None
        self.eliminatedAt = None
        self.eliminatedReason = None
        self.history = []
        self.forfeitPending = False
        self.forfeitNow = False
        self.wavesSurvived = None


class Match:
    def __init__(self, seed, max_time=None):
        self.seed = seed
        self.maxTime = max_time
        self.time = 0.0
        self.phase = "lobby"
        self.waveIndex = 0
        self.nextWaveAt = CFG.Waves["prepSeconds"]
        self.players = {}
        self.order = []
        self.transit = []
        self.results = None
        self.wave_cache = {}
        self.on_wave_start = None  # optional hook(match, n) for samplers

    def add_player(self, pid, spec):
        assert self.phase == "lobby"
        assert pid not in self.players
        assert len(self.order) < CFG.Match["maxPlayers"]
        self.players[pid] = Player(pid, spec)
        self.order.append(pid)

    def start(self):
        assert self.order
        self.phase = "running"

    def alive_players(self):
        return [pid for pid in self.order if not self.players[pid].board.eliminated]

    def human_count(self, alive_only):
        return sum(1 for pid in self.order
                   if not self.players[pid].isBot and (not alive_only or not self.players[pid].board.eliminated))

    def wave(self, n):
        w = self.wave_cache.get(n)
        if w is None:
            w = Waves.generate(n, self.seed)
            self.wave_cache[n] = w
        return w

    def next_wave(self):
        return self.wave(self.waveIndex + 1)

    def time_to_next_wave(self):
        return max(0, self.nextWaveAt - self.time)

    def public_state(self):
        return [dict(id=pid, lives=max(0, p.board.lives), income=p.board.income,
                     eliminated=p.board.eliminated) for pid, p in ((i, self.players[i]) for i in self.order)]

    # ---- commands ---------------------------------------------------------------------
    def _sent_hp_mult(self):
        return 1 + CFG.Economy["sentHpScalePerWave"] * max(0, self.waveIndex - 1)

    def send_monsters(self, attacker_id, type_id, quantity, target):
        E = CFG.Economy
        att = self.players.get(attacker_id)
        if not att or att.board.eliminated:
            return False, "ELIMINATED", None
        d = CFG.monsterById.get(type_id)
        if not d or not d["purchasable"]:
            return False, "BAD_MONSTER", None
        if target == "ALL":
            targets = [pid for pid in self.alive_players() if pid != attacker_id]
        else:
            p = self.players.get(target)
            targets = [target] if p and target != attacker_id and not p.board.eliminated else []
        if not targets:
            return False, "NO_TARGET", None
        per = d["cost"] * len(targets)
        group = d["specials"].get("groupSize", 1)
        if quantity == "MAX":
            qty = math.floor(att.board.gold / per)
        elif isinstance(quantity, int) and quantity in QUANTITIES:
            qty = quantity
            if att.board.gold < qty * per:
                return False, "NOT_ENOUGH_GOLD", None
        else:
            return False, "BAD_QUANTITY", None
        qty = min(qty, E["maxPerPurchase"])
        for pid in targets:
            b = self.players[pid].board
            incoming = sum(tr["count"] for tr in self.transit if tr["target"] == pid)
            free = E["maxQueuedPerBoard"] - b.live_count() - incoming
            qty = min(qty, math.floor(free / group))
        if qty <= 0:
            why = "NOT_ENOUGH_GOLD" if quantity == "MAX" and att.board.gold < per else "TARGET_FULL"
            return False, why, None
        total = qty * per
        assert att.board.spend(total)
        att.board.income += d["income"] * qty * len(targets)
        st = att.board.stats
        st["goldSpentMonsters"] += total
        st["monstersSent"] += qty * group * len(targets)
        hp = self._sent_hp_mult()
        for pid in targets:
            self.transit.append(dict(arriveAt=self.time + E["transportSeconds"], target=pid,
                                     source=attacker_id, typeId=type_id, count=qty * group, hpMult=hp))
        return True, None, dict(quantity=qty, cost=total, targets=targets)

    def command(self, pid, cmd):
        if self.phase != "running":
            return False, "NOT_RUNNING", None
        p = self.players.get(pid)
        if not p:
            return False, "NOT_IN_MATCH", None
        b = p.board
        k = cmd.get("type")
        if k == "place":
            ok, reason, _ = b.place(cmd["x"], cmd["y"], cmd["element"])
            return ok, reason, None
        if k == "placeRow":
            if cmd["element"] not in CFG.Towers["towers"]:
                return False, "BAD_ELEMENT", None
            res = b.place_row(cmd["x1"], cmd["y1"], cmd["x2"], cmd["y2"], cmd["element"])
            placed = sum(1 for r in res if r["ok"])
            first = res[0]["reason"] if res else "EMPTY_ROW"
            return placed > 0, (None if placed > 0 else first), res
        if k == "upgrade":
            ok, reason = b.upgrade(cmd["x"], cmd["y"])
            return ok, reason, None
        if k == "sell":
            return b.sell(cmd["x"], cmd["y"])
        if k == "send":
            return self.send_monsters(pid, cmd["monster"], cmd["quantity"], cmd["target"])
        return False, "BAD_COMMAND", None

    # ---- simulation -------------------------------------------------------------------
    def _start_wave(self):
        self.waveIndex += 1
        n = self.waveIndex
        if n >= 2:
            for pid in self.alive_players():
                b = self.players[pid].board
                b.credit(b.income, "income", "income:%d" % (n - 1))
        for pid in self.order:
            p = self.players[pid]
            b = p.board
            p.history.append(dict(wave=n, time=self.time, gold=b.gold, income=b.income, lives=b.lives))
        w = self.wave(n)
        for pid in self.alive_players():
            b = self.players[pid].board
            for g in w["groups"]:
                for _ in range(g["count"]):
                    b.enqueue(dict(typeId=g["id"], hpMult=g["hpMult"], speedMult=g["speedMult"],
                                   bountyMult=g["bountyMult"], source="wave", wave=n))
        self.nextWaveAt += CFG.Waves["intervalSeconds"]
        if self.on_wave_start:
            self.on_wave_start(self, n)

    def _deliver(self):
        keep = []
        for tr in self.transit:
            if tr["arriveAt"] <= self.time + 1e-9:
                tgt = self.players[tr["target"]]
                if not tgt.board.eliminated:
                    for _ in range(tr["count"]):
                        tgt.board.enqueue(dict(typeId=tr["typeId"], hpMult=tr["hpMult"], speedMult=1,
                                               bountyMult=1, source=tr["source"], wave=None))
            else:
                keep.append(tr)
        self.transit = keep

    @staticmethod
    def _rank_key(p):
        return (0 if p.forfeitNow else 1, p.board.lives, p.board.income)

    def _assign(self, group, offset):
        group.sort(key=lambda p: (tuple(-v for v in self._rank_key(p)), self.order.index(p.id)))
        for i, p in enumerate(group):
            if i > 0 and self._rank_key(p) == self._rank_key(group[i - 1]):
                p.placement = group[i - 1].placement
            else:
                p.placement = offset + i + 1

    def _resolve_eliminations(self):
        fallen = []
        alive = 0
        for pid in self.order:
            p = self.players[pid]
            if not p.board.eliminated:
                timed_out = (not p.connected and p.disconnectedAt is not None
                             and self.time - p.disconnectedAt >= CFG.Match["reconnectSeconds"])
                p.forfeitNow = bool(p.forfeitPending or timed_out)
                if p.board.lives <= 0 or p.forfeitNow:
                    fallen.append(p)
                else:
                    alive += 1
        if not fallen:
            return
        self._assign(fallen, alive)
        for p in fallen:
            p.eliminatedAt = self.time
            p.eliminatedReason = ("left" if p.forfeitPending else "disconnected") if p.forfeitNow else "lives"
            p.wavesSurvived = max(0, self.waveIndex - 1)
            p.board.eliminate()

    def _check_end(self):
        alive = self.alive_players()
        total = len(self.order)
        humans = self.human_count(False)
        if total == 1:
            done = len(alive) == 0
        elif humans > 0 and self.human_count(True) == 0:
            done = True
        else:
            done = len(alive) <= 1
        if not done and self.maxTime and self.time >= self.maxTime:
            done = True
        if not done:
            return
        standing = []
        for pid in alive:
            p = self.players[pid]
            p.forfeitNow = False
            standing.append(p)
        self._assign(standing, 0)
        for p in standing:
            p.wavesSurvived = max(0, self.waveIndex - 1)
        self.phase = "ended"

    def step(self, dt):
        if self.phase != "running":
            return
        self.time += dt
        while self.time + 1e-9 >= self.nextWaveAt:
            self._start_wave()
        self._deliver()
        for pid in self.order:
            p = self.players[pid]
            if p.controller and not p.board.eliminated:
                p.controller.update(self, pid, dt)
        wi = self.waveIndex
        done = lambda w: w <= wi  # noqa: E731
        for pid in self.order:
            self.players[pid].board.step(dt, done)
        self._resolve_eliminations()
        self._check_end()

    def run(self, dt=0.1, until=None):
        while self.phase == "running":
            self.step(dt)
            if until is not None and self.time >= until - 1e-9:
                break
        return self
