"""Port of Logic/Grid.luau. Cells are 1-based indices (y-1)*W + x."""
INF = float("inf")

# 1 = S (+y), 2 = E (+x), 3 = W (-x), 4 = N (-y). Order = tie-break order.
DIRS = [None, (0, 1), (1, 0), (-1, 0), (0, -1)]
DIR_S = 1


class Grid:
    def __init__(self, width, height, entrance, exit_):
        self.width = width
        self.height = height
        self.size = width * height
        self.entrance = (entrance[1] - 1) * width + entrance[0]
        self.exit = (exit_[1] - 1) * width + exit_[0]
        self.blocked = {}
        self.dist = None
        self.version = 0
        # neighbour table: idx -> [None, n_S, n_E, n_W, n_N] (None when off-grid)
        self._nb = [None] * (self.size + 1)
        for idx in range(1, self.size + 1):
            x, y = self.coords(idx)
            row = [None]
            for d in range(1, 5):
                dx, dy = DIRS[d]
                nx, ny = x + dx, y + dy
                row.append((ny - 1) * width + nx if 1 <= nx <= width and 1 <= ny <= height else None)
            self._nb[idx] = row
        self.recompute()

    def index(self, x, y):
        return (y - 1) * self.width + x

    def coords(self, idx):
        x = (idx - 1) % self.width + 1
        y = (idx - x) // self.width + 1
        return x, y

    def in_bounds(self, x, y):
        return (1 <= x <= self.width and 1 <= y <= self.height
                and x == int(x) and y == int(y))

    def neighbor(self, idx, d):
        return self._nb[idx][d]

    def compute_distances(self, blocked):
        dist = [INF] * (self.size + 1)  # index 0 unused
        nb = self._nb
        dist[self.exit] = 0
        queue = [self.exit]
        head = 0
        while head < len(queue):
            cur = queue[head]
            head += 1
            nd = dist[cur] + 1
            row = nb[cur]
            for d in (1, 2, 3, 4):
                n = row[d]
                if n is not None and n not in blocked and dist[n] == INF:
                    dist[n] = nd
                    queue.append(n)
        return dist

    def recompute(self):
        self.dist = self.compute_distances(self.blocked)
        self.version += 1

    def next_step(self, cell, heading, dist=None):
        field = dist if dist is not None else self.dist
        here = field[cell]
        if here == 0 or here == INF:
            return None, None
        row = self._nb[cell]
        if heading:
            n = row[heading]
            if n is not None and field[n] == here - 1:
                return n, heading
        for d in (1, 2, 3, 4):
            n = row[d]
            if n is not None and field[n] == here - 1:
                return n, d
        return None, None

    def route(self, start=None, dist=None):
        field = dist if dist is not None else self.dist
        cell = start if start is not None else self.entrance
        out = [cell]
        if field[cell] == INF:
            return out
        heading = DIR_S
        guard = 0
        while cell != self.exit and guard <= self.size:
            n, d = self.next_step(cell, heading, field)
            if n is None:
                break
            cell, heading = n, d
            out.append(cell)
            guard += 1
        return out

    def is_reserved(self, idx):
        return idx == self.entrance or idx == self.exit

    def set_blocked(self, idx, value):
        if value:
            self.blocked[idx] = True
        else:
            self.blocked.pop(idx, None)
        self.recompute()
