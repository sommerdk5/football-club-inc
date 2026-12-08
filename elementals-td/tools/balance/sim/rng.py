"""Port of Logic/Rng.luau (Park-Miller minimal standard, A = 48271)."""
import math

M = 2147483647
A = 48271


class Rng:
    __slots__ = ("state",)

    def __init__(self, seed):
        s = int(math.floor(abs(seed))) % M
        if s == 0:
            s = 1
        self.state = s

    def next_int(self):
        self.state = (self.state * A) % M
        return self.state

    def range(self, lo, hi):
        return lo + (self.next_int() % (hi - lo + 1))

    def float(self):
        return (self.next_int() - 1) / (M - 1)
