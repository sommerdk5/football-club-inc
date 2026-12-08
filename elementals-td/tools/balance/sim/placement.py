"""Port of Logic/Placement.luau."""
from .grid import INF

OUT_OF_BOUNDS = "OUT_OF_BOUNDS"
RESERVED = "RESERVED_CELL"
OCCUPIED = "OCCUPIED"
MONSTER_ON_CELL = "MONSTER_ON_CELL"
BLOCKS_PATH = "BLOCKS_PATH"
TRAPS_MONSTER = "TRAPS_MONSTER"
NOT_ENOUGH_GOLD = "NOT_ENOUGH_GOLD"


def check(grid, x, y, monsters):
    """monsters: iterable of objects/dicts with .cell and .target (target may be None).
    Returns (ok, reason, dist)."""
    if not grid.in_bounds(x, y):
        return False, OUT_OF_BOUNDS, None
    idx = grid.index(x, y)
    if grid.is_reserved(idx):
        return False, RESERVED, None
    if idx in grid.blocked:
        return False, OCCUPIED, None
    for m in monsters:
        if m.cell == idx or m.target == idx:
            return False, MONSTER_ON_CELL, None
    grid.blocked[idx] = True
    dist = grid.compute_distances(grid.blocked)
    del grid.blocked[idx]
    if dist[grid.entrance] == INF:
        return False, BLOCKS_PATH, None
    for m in monsters:
        anchor = m.target if m.target is not None else m.cell
        if dist[anchor] == INF:
            return False, TRAPS_MONSTER, None
    return True, None, dist


def row_cells(x1, y1, x2, y2, max_len=20):
    cells = []
    dx, dy = x2 - x1, y2 - y1
    if abs(dx) >= abs(dy):
        step = 1 if dx >= 0 else -1
        for x in range(x1, x2 + step, step):
            cells.append((x, y1))
            if len(cells) >= max_len:
                break
    else:
        step = 1 if dy >= 0 else -1
        for y in range(y1, y2 + step, step):
            cells.append((x1, y))
            if len(cells) >= max_len:
                break
    return cells
