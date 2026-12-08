"""Shared helpers to run matches with AI/strategy controllers and sample state."""
import math

from . import config
from . import waves as Waves
from .ai import AI
from .board import reset_ids
from .config import CFG
from .match import Match

SAMPLE_MINUTES = (5, 10, 20, 30, 45, 60)


def board_dps(b):
    return sum(t.row["damage"] / t.row["cooldown"] for t in b.towers)


def snapshot(m, pid):
    p = m.players[pid]
    b = p.board
    return dict(gold=b.gold, income=b.income, lives=max(0, b.lives), towers=len(b.towers),
                levels=sum(t.level for t in b.towers), dps=round(board_dps(b), 1),
                wavesCleared=b.stats["wavesCleared"], leaks=b.stats["leaks"],
                kills=b.stats["kills"], sentSpent=b.stats["goldSpentMonsters"],
                towerSpent=b.stats["goldSpentTowers"], goldEarned=b.stats["goldEarned"],
                sentBounty=b.stats["goldFromSentKills"], livesLostToSent=b.stats["livesLostToSent"],
                path=b.grid.dist[b.grid.entrance] if not b.eliminated else None,
                alive=not b.eliminated)


def run_match(seed, players, dt=0.1, max_time=4 * 3600, overrides=None, sample=True, all_bots=True,
              wave_log=False):
    """players: list of (pid, profile_or_difficulty_name, ai_seed). Returns result dict."""
    if overrides is not None:
        config.load(overrides)
    reset_ids()
    m = Match(seed, max_time=max_time)
    ctrls = {}
    for pid, prof, aseed in players:
        if isinstance(prof, str):
            c = AI(prof, aseed)
        else:
            c = AI("custom", aseed, prof)
        ctrls[pid] = c
        m.add_player(pid, dict(controller=c, isBot=all_bots))
    m.start()
    samples = {}
    marks = [mm * 60 for mm in SAMPLE_MINUTES]
    wlog = []

    def on_wave(match, n):
        if wave_log:
            row = dict(wave=n - 1)
            for pid in match.order:
                row[pid] = snapshot(match, pid)
            wlog.append(row)
    m.on_wave_start = on_wave
    while m.phase == "running":
        m.step(dt)
        if sample and marks and m.time >= marks[0] - 1e-9:
            samples[int(marks[0] // 60)] = {pid: snapshot(m, pid) for pid in m.order}
            marks.pop(0)
    res = dict(seed=seed, duration=m.time, waves=m.waveIndex, samples=samples, wavelog=wlog,
               players={})
    for pid in m.order:
        p = m.players[pid]
        res["players"][pid] = dict(placement=p.placement, wavesSurvived=p.wavesSurvived,
                                   eliminatedAt=p.eliminatedAt, final=snapshot(m, pid),
                                   template=ctrls[pid].templateName, element=ctrls[pid].element)
    return res
