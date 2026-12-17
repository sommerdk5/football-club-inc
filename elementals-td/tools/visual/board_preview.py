#!/usr/bin/env python3
"""Board preview (design aid, NOT the game).

Python mirror of WorldBuilder.buildTerrace / buildBoard / buildBoardFrame, in two versions:
  OLD = the code at git HEAD before the v1 graphics pass (rc4 look),
  NEW = the v1 graphics pass (docs/alpha/17_graphics_board.md).
It renders the board field from the default match camera (CameraController: pitch 58 deg,
distance 105, FieldOfView 70, looking north from the south, focus = centre of board 3) with a
few placeholder towers, a route line, a range disc and the own-board outline, so readability
can be judged before anyone opens Studio.

Renderer: a small numpy z-buffer rasteriser (flat Lambert shading, 3x supersampling, cheap
bloom on Neon), saved with matplotlib. No shadows, no material textures, no Atmosphere or
ColorCorrection: colours are the raw Part colours, so the real game will look warmer and more
saturated (Lighting in default.project.json). Geometry and colours follow the Luau code; if the
Luau changes, change the mirror here too.

Usage:  python3 tools/visual/board_preview.py [--out docs/alpha/img] [--ss 3]
Writes board_before.png, board_after.png, board_after_portal.png and board_after_exit.png.
"""
import argparse
import math
import os
import time

import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

# ----- Layout / Match (src/shared/Logic/Layout.luau, Config/Match.json) ---------------------
CELL = 4
GAP = 24
COLUMNS = 5
BOARD_Y = 0.5
GW, GH = 20, 20
ENTRANCE = (10, 1)
EXIT = (11, 20)
MAX_PLAYERS = 10
BW, BH = GW * CELL, GH * CELL


def board_corner(slot):
    i = slot - 1
    col, row = i % COLUMNS, i // COLUMNS
    return np.array([col * (BW + GAP), 0.0, row * (BH + GAP + 16)])


def cell_to_world(slot, x, y):
    c = board_corner(slot)
    return c + np.array([(x - 0.5) * CELL, BOARD_Y, (y - 0.5) * CELL])


def rgb(r, g, b):
    return np.array([r, g, b], dtype=float) / 255.0


# ----- CFrame helpers (Roblox: CFrame.Angles(rx, ry, rz) = Rx * Ry * Rz) -----------------------
def rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], dtype=float)


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], dtype=float)


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], dtype=float)


I3 = np.eye(3)
AXIS_Y = rz(math.pi / 2)
AXIS_Z = ry(math.pi / 2)
GEM_TURN = ry(math.pi / 4) @ rx(math.pi / 4)


class Scene:
    def __init__(self):
        self.prims = []  # (kind, pos, R, size, color, neon, alpha)

    def box(self, pos, size, color, R=I3, neon=False, alpha=1.0):
        self.prims.append(("box", np.asarray(pos, float), R, np.asarray(size, float), color, neon, alpha))

    def cyl(self, pos, R, length, d, color, neon=False, alpha=1.0):
        self.prims.append(("cyl", np.asarray(pos, float), R, np.array([length, d, d]), color, neon, alpha))

    def ball(self, pos, d, color, neon=False):
        self.prims.append(("ball", np.asarray(pos, float), I3, np.array([d, d, d]), color, neon, 1.0))


# ----- colours (WorldBuilder) -----------------------------------------------------------------
GRASS = rgb(110, 200, 90)
PLATE = rgb(238, 232, 214)
LINE = rgb(196, 188, 166)
C_ENTRANCE = rgb(80, 200, 120)
C_EXIT = rgb(235, 90, 80)
TERRACE = rgb(204, 178, 138)
CURB = rgb(150, 128, 104)
PLINTH = rgb(122, 134, 156)
FRAME = rgb(168, 116, 72)
SANDSTONE = rgb(222, 192, 146)
GOLD = rgb(240, 186, 64)
# new (v1 graphics pass, round 2)
N_PLATE = rgb(160, 214, 100)
STRIPE = rgb(146, 204, 90)
N_LINE = rgb(128, 182, 84)
LINE_MAJOR = rgb(96, 146, 66)
N_PLINTH = rgb(52, 72, 120)
N_TERRACE = rgb(236, 210, 160)
ENTRANCE_TILE = rgb(40, 190, 100)
EXIT_TILE = rgb(225, 55, 55)
HEART = rgb(255, 80, 110)
HEART_BED = rgb(255, 214, 222)
APRON = rgb(104, 184, 80)
PAVING_BAND = rgb(214, 180, 130)
PORTAL_STONE = rgb(92, 104, 150)
PORTAL_FACE = rgb(40, 210, 170)
PORTAL_INNER = rgb(156, 236, 200)
PORTAL_CORE = rgb(214, 255, 234)
PORTAL_PATH = rgb(176, 152, 122)
# WorldBuilder.PAD_COLORS: fixed player colour per slot (corner drums + portal top beam)
PAD_COLORS = [rgb(255, 120, 110), rgb(255, 175, 80), rgb(255, 220, 90), rgb(150, 220, 100), rgb(90, 210, 170),
              rgb(90, 190, 240), rgb(120, 150, 255), rgb(175, 130, 245), rgb(240, 130, 210), rgb(214, 224, 238)]
# own-board outline (BoardRenderer.drawOutline): blue before, sunny yellow after
OUTLINE_OLD = rgb(52, 132, 255)
OUTLINE_NEW = rgb(255, 210, 60)
# client lawn strips (Environment.FIELD_LAWN), shown for context in both versions
FIELD_LAWN = rgb(104, 184, 80)


# ----- shared: landscape, terrace -------------------------------------------------------------
def field_rect():
    lo = board_corner(1)
    cols = min(MAX_PLAYERS, COLUMNS)
    max_x = board_corner(cols)[0] + BW
    max_z = board_corner(MAX_PLAYERS)[2] + BH
    return lo[0] - 18, max_x + 18, lo[2] - 24, max_z + 24


def build_landscape(sc):
    sc.box((250, -2, 0), (2048, 4, 2048), GRASS)


def build_terrace(sc, new):
    x0, x1, z0, z1 = field_rect()
    cx, cz, sx, sz = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    sc.box((cx, -0.1, cz), (sx, 0.4, sz), N_TERRACE if new else TERRACE)
    h = 0.6
    for e in ((cx, z0, sx + 2, 2), (cx, z1, sx + 2, 2), (x0, cz, 2, sz), (x1, cz, 2, sz)):
        sc.box((e[0], h / 2, e[1]), (e[2], h, e[3]), CURB)
    if new:
        bw_, inset = 3, 2.5
        for e in ((cx, z0 + inset, sx - 2 * inset - bw_, bw_), (cx, z1 - inset, sx - 2 * inset - bw_, bw_),
                  (x0 + inset, cz, bw_, sz - 2 * inset + bw_), (x1 - inset, cz, bw_, sz - 2 * inset + bw_)):
            sc.box((e[0], 0.1, e[1]), (e[2], 0.08, e[3]), PAVING_BAND)


def build_client_lawns(sc):
    # Environment.buildField lawn strips (client, unchanged) for context.
    for r in (1, 2):
        for col in range(1, COLUMNS):
            slot = (r - 1) * COLUMNS + col
            c = board_corner(slot)
            sc.box((c[0] + BW + GAP / 2, 0.12, c[2] + BH / 2), (GAP - 14, 0.08, BH), FIELD_LAWN)


# ----- OLD (git HEAD) -------------------------------------------------------------------------
def old_frame(sc, slot):
    corner = board_corner(slot)
    mid = corner + np.array([BW / 2, 0, BH / 2])
    sc.box(mid + (0, 0.1, 0), (BW + 10, 0.4, BH + 10), PLINTH)
    w, fh, gap = 1.2, 0.7, 0.6
    ox, oz = BW / 2 + gap + w / 2, BH / 2 + gap + w / 2
    for e in ((0, -oz, BW + 2 * (gap + w), w), (0, oz, BW + 2 * (gap + w), w),
              (-ox, 0, w, BH + 2 * gap), (ox, 0, w, BH + 2 * gap)):
        sc.box(mid + (e[0], fh / 2, e[1]), (e[2], fh, e[3]), FRAME)
    for sx in (-1, 1):
        for sz in (-1, 1):
            sc.box(mid + (sx * ox, 0.45, sz * oz), (2, 0.9, 2), GOLD)
    e_pos = cell_to_world(slot, *ENTRANCE)
    arch_z = corner[2] - gap - w - 1.4
    for sx in (-1, 1):
        sc.box((e_pos[0] + sx * (CELL / 2 + 1.2), 3.5, arch_z), (1.2, 7, 1.2), SANDSTONE)
    sc.box((e_pos[0], 7.5, arch_z), (CELL + 5, 1, 1.6), C_ENTRANCE)
    sc.ball((e_pos[0], 8.6, arch_z), 1.3, C_ENTRANCE, neon=True)
    x_pos = cell_to_world(slot, *EXIT)
    post_z = corner[2] + BH + gap + w + 1.6
    for sx in (-1, 1):
        px = x_pos[0] + sx * (CELL / 2 + 1.4)
        sc.box((px, 0.9, post_z), (1, 1.8, 1), SANDSTONE)
        sc.box((px, 2.0, post_z), (0.7, 0.4, 0.7), C_EXIT, neon=True)
    sc.box((x_pos[0], 0.35, corner[2] + BH + gap + w + 1.4), (CELL + 1.6, 0.1, 2.4), C_EXIT)


def old_board(sc, slot):
    corner = board_corner(slot)
    sc.box(corner + (BW / 2, BOARD_Y - 0.5, BH / 2), (BW, 1, BH), PLATE)
    for i in range(GW + 1):
        sc.box(corner + (i * CELL, BOARD_Y + 0.02, BH / 2), (0.12, 0.04, BH), LINE)
    for j in range(GH + 1):
        sc.box(corner + (BW / 2, BOARD_Y + 0.02, j * CELL), (BW, 0.04, 0.12), LINE)
    tile = (CELL - 0.3, 0.06, CELL - 0.3)
    sc.box(cell_to_world(slot, *ENTRANCE) + (0, 0.03, 0), tile, C_ENTRANCE, neon=True)
    sc.box(cell_to_world(slot, *EXIT) + (0, 0.03, 0), tile, C_EXIT, neon=True)
    old_frame(sc, slot)


# ----- NEW (v1 graphics pass, round 2) -------------------------------------------------------
def new_frame(sc, slot):
    corner = board_corner(slot)
    mid = corner + np.array([BW / 2, 0, BH / 2])
    top_y = BOARD_Y
    slot_color = PAD_COLORS[(slot - 1) % len(PAD_COLORS)]
    sc.box(mid + (0, 0.1, 0), (BW + 10, 0.4, BH + 10), N_PLINTH)
    sc.box(mid + (0, 0.15, 0), (BW + 14, 0.1, BH + 14), APRON)
    gap, w = 0.6, 1.6
    base_top = top_y + 0.05
    log_d = 0.8
    log_y = base_top + log_d / 2
    ox, oz = BW / 2 + gap + w / 2, BH / 2 + gap + w / 2
    for e in ((0, -oz, BW + 2 * (gap + w), w), (0, oz, BW + 2 * (gap + w), w),
              (-ox, 0, w, BH + 2 * gap), (ox, 0, w, BH + 2 * gap)):
        sc.box(mid + (e[0], base_top / 2, e[1]), (e[2], base_top, e[3]), SANDSTONE)
    e_pos = cell_to_world(slot, *ENTRANCE)
    x_pos = cell_to_world(slot, *EXIT)
    half = CELL / 2
    x0, x1 = mid[0] - ox, mid[0] + ox
    for z, open_x in ((mid[2] - oz, e_pos[0]), (mid[2] + oz, x_pos[0])):
        for a, b in ((x0, open_x - half), (open_x + half, x1)):
            sc.cyl(((a + b) / 2, log_y, z), I3, b - a, log_d, FRAME)
        for sx in (-1, 1):
            sc.ball((open_x + sx * half, log_y, z), log_d + 0.15, GOLD)
    for sx in (-1, 1):
        sc.cyl((mid[0] + sx * ox, log_y, mid[2]), AXIS_Z, 2 * oz, log_d, FRAME)
    drum_h = top_y + 0.7
    for sx in (-1, 1):
        for sz in (-1, 1):
            at = mid + (sx * ox, 0, sz * oz)
            sc.cyl((at[0], drum_h / 2, at[2]), AXIS_Y, drum_h, w, slot_color)
    # entrance portal
    pz = corner[2] - gap - w - 1.3
    for sx in (-1, 1):
        px = e_pos[0] + sx * (half + 1.3)
        sc.cyl((px, 4, pz), AXIS_Y, 8, 1.3, SANDSTONE)
        sc.ball((px, 9.2, pz), 1.1, GOLD)
    sc.box((e_pos[0], 8.45, pz), (CELL + 4.6, 0.9, 1.6), slot_color)
    sc.box((e_pos[0], 9.55, pz), (0.8, 1.1, 1.1), C_ENTRANCE, R=GEM_TURN, neon=True)
    py = 4.3
    sc.cyl((e_pos[0], py, pz - 0.35), AXIS_Z, 0.4, 8, PORTAL_STONE)
    sc.cyl((e_pos[0], py, pz - 0.15), AXIS_Z, 0.4, 6.3, PORTAL_FACE)
    sc.cyl((e_pos[0] + 0.4, py + 0.25, pz - 0.05), AXIS_Z, 0.4, 4, PORTAL_INNER)
    sc.ball((e_pos[0] + 0.55, py + 0.35, pz + 0.1), 1.5, PORTAL_CORE, neon=True)
    z0p, z1p = corner[2] - gap - w, corner[2] - 5
    sc.box((e_pos[0], 0.33, (z0p + z1p) / 2), (CELL, 0.1, z0p - z1p), PORTAL_PATH)
    # exit heart crystal
    edge_z = corner[2] + BH
    dz = edge_z + 5.4
    sc.cyl((x_pos[0], 0.325, dz), AXIS_Y, 0.55, 6.4, SANDSTONE)
    sc.cyl((x_pos[0], 0.65, dz), AXIS_Y, 0.1, 5.6, GOLD)
    sc.cyl((x_pos[0], 0.72, dz), AXIS_Y, 0.04, 4.2, HEART_BED)
    sc.box((x_pos[0], 1.33, dz), (1.3, 0.9, 0.9), HEART, R=GEM_TURN, neon=True)


def new_board(sc, slot):
    corner = board_corner(slot)
    sc.box(corner + (BW / 2, BOARD_Y - 0.5, BH / 2), (BW, 1, BH), N_PLATE)
    for j in range(2, GH + 1, 2):
        sc.box(corner + (BW / 2, BOARD_Y + 0.015, (j - 0.5) * CELL), (BW, 0.03, CELL), STRIPE)
    for i in range(GW + 1):
        major = i % 5 == 0
        sc.box(corner + (i * CELL, BOARD_Y + 0.02, BH / 2), (0.2 if major else 0.12, 0.04, BH),
               LINE_MAJOR if major else N_LINE)
    for j in range(GH + 1):
        major = j % 5 == 0
        sc.box(corner + (BW / 2, BOARD_Y + 0.02, j * CELL), (BW, 0.04, 0.2 if major else 0.12),
               LINE_MAJOR if major else N_LINE)
    for cell, tile_col, glow in ((ENTRANCE, ENTRANCE_TILE, C_ENTRANCE), (EXIT, EXIT_TILE, C_EXIT)):
        at = cell_to_world(slot, *cell)
        sc.box(at + (0, 0.025, 0), (CELL - 0.3, 0.05, CELL - 0.3), tile_col)
        sc.box(at + (0, 0.03, 0), (2.4, 0.06, 2.4), glow, neon=True)
    new_frame(sc, slot)


# ----- placeholders: towers, route, range disc, outline, monsters -----------------------------
ELEM = {"F": rgb(255, 112, 48), "W": rgb(52, 152, 255), "E": rgb(118, 168, 72), "A": rgb(214, 240, 255)}


def maze_cells():
    towers = {}
    order = "FWEA"
    k = 0
    for y, xs in ((5, range(1, 18)), (10, range(4, 21)), (15, range(1, 18))):
        for x in xs:
            if x % 3 == 0:
                towers[(x, y)] = order[k % 4]
                k += 1
            else:
                towers[(x, y)] = "E" if x % 2 else "W"
    # a few extra towers on the open rows
    for c, e in (((6, 7), "F"), ((14, 12), "A"), ((9, 17), "W"), ((3, 3), "A"), ((17, 8), "F")):
        towers[c] = e
    return towers


def bfs_route(towers):
    from collections import deque
    start, goal = ENTRANCE, EXIT
    prev = {start: None}
    q = deque([start])
    while q:
        c = q.popleft()
        if c == goal:
            break
        for d in ((0, 1), (1, 0), (-1, 0), (0, -1)):
            n = (c[0] + d[0], c[1] + d[1])
            if 1 <= n[0] <= GW and 1 <= n[1] <= GH and n not in towers and n not in prev:
                prev[n] = c
                q.append(n)
    path = []
    c = goal
    while c:
        path.append(c)
        c = prev[c]
    return path[::-1]


EARTH_BROWN = rgb(110, 72, 46)
EARTH_CRYSTAL = rgb(120, 230, 90)
AIR_WHITE = rgb(246, 250, 255)
AIR_CYAN = rgb(80, 220, 250)


def add_placeholders(sc, slot, new):
    towers = maze_cells()
    for (x, y), e in towers.items():
        p = cell_to_world(slot, x, y)
        col = ELEM[e]
        sc.box(p + (0, 0.35, 0), (3.2, 0.7, 3.2), col * 0.55 + 0.45 * rgb(170, 170, 176))
        if e == "F":
            sc.box(p + (0, 2.2, 0), (1.6, 3.0, 1.6), col, R=ry(math.pi / 4))
        elif e == "W":
            sc.ball(p + (0, 2.0, 0), 2.4, col)
        elif e == "E" and new:
            # round-2 tower pass: chocolate-brown block with a bright green crystal
            sc.box(p + (0, 1.5, 0), (2.6, 1.6, 2.6), EARTH_BROWN)
            sc.box(p + (0, 2.9, 0), (0.8, 1.4, 0.8), EARTH_CRYSTAL, R=ry(math.pi / 4))
        elif e == "E":
            sc.box(p + (0, 1.6, 0), (2.6, 1.8, 2.6), col)
        elif new:
            # round-2 tower pass: bright white ring with a cyan core
            sc.cyl(p + (0, 2.3, 0), AXIS_Z, 0.5, 2.6, AIR_WHITE)
            sc.ball(p + (0, 2.3, 0.3), 1.0, AIR_CYAN)
        else:
            sc.cyl(p + (0, 2.3, 0), AXIS_Z, 0.5, 2.6, col)
    route = bfs_route(towers)
    # merged straight runs, as BoardRenderer.drawRoute (white, transparency 0.3, width 0.5)
    i = 0
    while i < len(route) - 1:
        j = i + 1
        dx, dy = route[j][0] - route[i][0], route[j][1] - route[i][1]
        while j < len(route) - 1 and (route[j + 1][0] - route[j][0], route[j + 1][1] - route[j][1]) == (dx, dy):
            j += 1
        pa, pb = cell_to_world(slot, *route[i]), cell_to_world(slot, *route[j])
        ln = np.linalg.norm(pb - pa)
        size = (0.5, 0.1, ln + 0.5) if dx == 0 else (ln + 0.5, 0.1, 0.5)
        sc.box((pa + pb) / 2 + (0, 0.08, 0), size, rgb(255, 255, 255), alpha=0.7)
        i = j
    # range disc (selected tower, blue, transparency 0.82), radius 3 cells
    p = cell_to_world(slot, 9, 10)
    sc.cyl(p + (0, 0.05, 0), AXIS_Y, 0.06, 3 * 2 * CELL, rgb(52, 132, 255), alpha=0.18)
    # own-board outline in the gap (blue, transparency 0.2)
    corner = board_corner(slot)
    for size, off in (((BW + 1, 0.2, 0.5), (BW / 2, 0, -0.25)), ((BW + 1, 0.2, 0.5), (BW / 2, 0, BH + 0.25)),
                      ((0.5, 0.2, BH + 1), (-0.25, 0, BH / 2)), ((0.5, 0.2, BH + 1), (BW + 0.25, 0, BH / 2))):
        sc.box(corner + off + (0, BOARD_Y + 0.1, 0), size, OUTLINE_NEW if new else OUTLINE_OLD, alpha=0.8)
    # monsters (grunt-ish beige balls) on the route
    for k in (3, 9, 16, 30, 47):
        if k < len(route):
            q = cell_to_world(slot, *route[k])
            sc.ball(q + (0, 1.0, 0), 1.6, rgb(222, 196, 150))
            sc.ball(q + (0, 2.1, 0), 1.0, rgb(240, 214, 170))


def add_light_placeholders(sc, slot, new):
    # neighbour boards: a few towers only (no route) so the field looks played
    rng = np.random.default_rng(slot)
    for _ in range(22):
        x, y = int(rng.integers(1, 21)), int(rng.integers(2, 20))
        e = "FWEA"[int(rng.integers(0, 4))]
        p = cell_to_world(slot, x, y)
        sc.box(p + (0, 0.35, 0), (3.2, 0.7, 3.2), ELEM[e] * 0.55 + 0.45 * rgb(170, 170, 176))
        body = ELEM[e]
        if new and e == "E":
            body = EARTH_BROWN
        elif new and e == "A":
            body = AIR_WHITE
        sc.box(p + (0, 1.5, 0), (2.0, 1.6, 2.0), body)


# ----- meshing ---------------------------------------------------------------------------------
def prim_polys(prim, seg=20):
    """Yields (polygon Nx3 world, normal) for a primitive."""
    kind, pos, R, size, *_ = prim
    hx, hy, hz = size / 2
    out = []
    if kind == "box":
        v = np.array([[sx * hx, sy * hy, sz * hz] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)])
        faces = [((0, 1, 3, 2), (-1, 0, 0)), ((4, 6, 7, 5), (1, 0, 0)), ((0, 4, 5, 1), (0, -1, 0)),
                 ((2, 3, 7, 6), (0, 1, 0)), ((0, 2, 6, 4), (0, 0, -1)), ((1, 5, 7, 3), (0, 0, 1))]
        wv = v @ R.T + pos
        for idx, n in faces:
            out.append((wv[list(idx)], R @ np.array(n, float)))
    elif kind == "cyl":
        # axis = local X, radius = size.y / 2 (Roblox cylinder)
        r = hy
        ang = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        ring = np.stack([np.cos(ang) * r, np.sin(ang) * r], 1)
        for sgn in (-1, 1):
            cap = np.array([[sgn * hx, a, b] for a, b in ring])
            if sgn < 0:
                cap = cap[::-1]
            out.append((cap @ R.T + pos, R @ np.array([sgn, 0, 0], float)))
        for i in range(seg):
            j = (i + 1) % seg
            a, b = ring[i], ring[j]
            quad = np.array([[-hx, a[0], a[1]], [-hx, b[0], b[1]], [hx, b[0], b[1]], [hx, a[0], a[1]]])
            m = (a + b) / 2
            n = np.array([0, m[0], m[1]]) / np.linalg.norm(m)
            out.append((quad @ R.T + pos, R @ n))
    else:  # ball
        r = hx
        nl, nm = 8, 14
        for i in range(nl):
            t0, t1 = math.pi * i / nl, math.pi * (i + 1) / nl
            for j in range(nm):
                p0, p1 = 2 * math.pi * j / nm, 2 * math.pi * (j + 1) / nm

                def sp(t, p):
                    return np.array([math.sin(t) * math.cos(p), math.cos(t), math.sin(t) * math.sin(p)])
                quad = np.array([sp(t0, p0), sp(t0, p1), sp(t1, p1), sp(t1, p0)])
                n = sp((t0 + t1) / 2, (p0 + p1) / 2)
                out.append((quad * r + pos, n))
    return out


# ----- camera + rasteriser ---------------------------------------------------------------------
class Camera:
    def __init__(self, focus, dist, pitch_deg=58.0, fov_deg=70.0, width=1600, height=900, ss=3):
        pitch = math.radians(pitch_deg)
        self.eye = focus + np.array([0, math.sin(pitch), math.cos(pitch)]) * dist
        f = focus - self.eye
        self.f = f / np.linalg.norm(f)
        r = np.cross(self.f, [0, 1, 0])
        self.r = r / np.linalg.norm(r)
        self.u = np.cross(self.r, self.f)
        self.W, self.H = width * ss, height * ss
        self.k = (self.H / 2) / math.tan(math.radians(fov_deg) / 2)
        self.ss = ss
        self.width, self.height = width, height

    def view(self, P):
        d = P - self.eye
        return np.stack([d @ self.r, d @ self.u, d @ self.f], -1)


SUN = np.array([-0.45, 0.78, 0.43])
SUN /= np.linalg.norm(SUN)
NEAR = 0.5


def clip_near(poly):
    out = []
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ia, ib = a[2] >= NEAR, b[2] >= NEAR
        if ia:
            out.append(a)
        if ia != ib:
            t = (NEAR - a[2]) / (b[2] - a[2])
            out.append(a + (b - a) * t)
    return np.array(out) if len(out) >= 3 else None


def shade(color, n, neon):
    if neon:
        return np.clip(color * 1.08 + 0.06, 0, 1)
    lam = max(0.0, float(n @ SUN))
    sky = 0.5 + 0.5 * n[1]
    c = color * (0.50 + 0.10 * sky + 0.48 * lam)
    return np.clip(c, 0, 1)


def render(scene, cam):
    W, H = cam.W, cam.H
    zbuf = np.zeros((H, W))  # stores 1/depth; 0 = far
    img = np.zeros((H, W, 3), dtype=np.float32)
    img[:] = rgb(150, 196, 240)  # sky
    neon_mask = np.zeros((H, W), dtype=bool)
    transparent = []
    for prim in scene.prims:
        kind, pos, R, size, color, neon, alpha = prim
        for poly, n in prim_polys(prim):
            # back-face cull
            if n @ (cam.eye - poly.mean(0)) <= 0:
                continue
            v = clip_near(cam.view(poly))
            if v is None:
                continue
            sx = W / 2 + v[:, 0] / v[:, 2] * cam.k
            sy = H / 2 - v[:, 1] / v[:, 2] * cam.k
            if sx.max() < 0 or sx.min() >= W or sy.max() < 0 or sy.min() >= H:
                continue
            col = shade(color, n, neon)
            for t in range(1, len(v) - 1):
                tri = ([sx[0], sx[t], sx[t + 1]], [sy[0], sy[t], sy[t + 1]], [v[0, 2], v[t, 2], v[t + 1, 2]])
                if alpha < 1:
                    transparent.append((float(np.mean(tri[2])), tri, col, alpha))
                else:
                    raster_tri(tri, col, zbuf, img, neon_mask, neon, 1.0)
    transparent.sort(key=lambda t: -t[0])
    for _, tri, col, alpha in transparent:
        raster_tri(tri, col, zbuf, img, None, False, alpha)
    return img, neon_mask


def raster_tri(tri, col, zbuf, img, neon_mask, neon, alpha):
    xs, ys, zs = (np.array(a) for a in tri)
    H, W = zbuf.shape
    x0, x1 = max(int(math.floor(xs.min())), 0), min(int(math.ceil(xs.max())), W - 1)
    y0, y1 = max(int(math.floor(ys.min())), 0), min(int(math.ceil(ys.max())), H - 1)
    if x1 < x0 or y1 < y0:
        return
    area = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0])
    if abs(area) < 1e-12:
        return
    px = np.arange(x0, x1 + 1) + 0.5
    py = np.arange(y0, y1 + 1) + 0.5
    PX, PY = np.meshgrid(px, py)
    w0 = ((xs[1] - PX) * (ys[2] - PY) - (xs[2] - PX) * (ys[1] - PY)) / area
    w1 = ((xs[2] - PX) * (ys[0] - PY) - (xs[0] - PX) * (ys[2] - PY)) / area
    w2 = 1 - w0 - w1
    inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
    if not inside.any():
        return
    invz = w0 / zs[0] + w1 / zs[1] + w2 / zs[2]
    zb = zbuf[y0:y1 + 1, x0:x1 + 1]
    m = inside & (invz > zb)
    if not m.any():
        return
    sub = img[y0:y1 + 1, x0:x1 + 1]
    if alpha >= 1:
        zb[m] = invz[m]
        sub[m] = col
        if neon_mask is not None:
            # an opaque surface in front of a Neon one also hides its glow source
            neon_mask[y0:y1 + 1, x0:x1 + 1][m] = neon
    else:
        sub[m] = sub[m] * (1 - alpha) + col * alpha


def box_blur(a, r):
    # separable box blur via cumulative sums (r in pixels), applied 3x ~ gaussian
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * a.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis)
            n = a.shape[axis]
            hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
            lo = np.take(c, np.arange(0, n), axis=axis)
            a = (hi - lo) / (2 * r + 1)
    return a


def finish(img, neon_mask, cam):
    # cheap bloom on Neon pixels
    glow = img * neon_mask[..., None]
    glow = box_blur(glow, 4 * cam.ss)
    img = np.clip(img + glow * 0.9, 0, 1)
    ss = cam.ss
    h, w = cam.height, cam.width
    return img.reshape(h, ss, w, ss, 3).mean(axis=(1, 3))


def save(img, path, title, subtitle):
    h, w = img.shape[:2]
    dpi = 100
    fig = plt.figure(figsize=(w / dpi, (h + 70) / dpi), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, h / (h + 70)])
    ax.imshow(img, interpolation="nearest")
    ax.axis("off")
    fig.text(0.012, 1 - 28 / (h + 70), title, fontsize=17, weight="bold", va="center")
    fig.text(0.012, 1 - 56 / (h + 70), subtitle, fontsize=10.5, va="center", color="#444")
    fig.savefig(path, dpi=dpi)
    plt.close(fig)


def build_scene(new, focus_slot=3):
    sc = Scene()
    build_landscape(sc)
    build_terrace(sc, new)
    build_client_lawns(sc)
    for slot in range(1, MAX_PLAYERS + 1):
        (new_board if new else old_board)(sc, slot)
        if slot == focus_slot:
            add_placeholders(sc, slot, new)
        else:
            add_light_placeholders(sc, slot, new)
    return sc


def count_board_parts(new):
    sc = Scene()
    (new_board if new else old_board)(sc, 1)
    return len(sc.prims)


def prim_bounds(prim):
    pts = np.concatenate([poly for poly, _ in prim_polys(prim)])
    return pts.min(0), pts.max(0)


def readability_checks(new):
    """Geometry rules from docs/alpha/17_graphics_board.md, checked on board 1's frame:
    1. On the plate: nothing higher than 0.04 above the plate except the entrance/exit tiles
       and their Neon insets (<= 0.06, one cell).
    2. Outline band (plate edge .. 0.6 outside): nothing above the plinth top (0.3).
    3. South (camera side), within the plate's X range: height above the plate < 1.6 x the
       distance from the south edge (58 degree camera ray, no yaw).
    Returns a list of problems (empty = pass)."""
    sc = Scene()
    (new_board if new else old_board)(sc, 1)
    c = board_corner(1)
    px0, px1, pz0, pz1 = c[0], c[0] + BW, c[2], c[2] + BH
    problems = []
    for k, prim in enumerate(sc.prims):
        lo, hi = prim_bounds(prim)
        if k == 0:
            continue  # the plate itself
        over_plate = lo[0] < px1 - 1e-6 and hi[0] > px0 + 1e-6 and lo[2] < pz1 - 1e-6 and hi[2] > pz0 + 1e-6
        top = hi[1] - BOARD_Y
        is_tile = (hi[0] - lo[0]) <= CELL and (hi[2] - lo[2]) <= CELL  # entrance/exit tile + inset
        inside = lo[0] >= px0 - 1e-6 and hi[0] <= px1 + 1e-6 and lo[2] >= pz0 - 1e-6 and hi[2] <= pz1 + 1e-6
        if over_plate and inside and top > (0.06 if is_tile else 0.04) + 1e-6:
            problems.append("on plate, %.2f high: %s" % (top, prim[0]))
        # outline band: within 0.6 of the plate edge, outside the plate
        band_lo = np.array([px0 - 0.6, pz0 - 0.6])
        band_hi = np.array([px1 + 0.6, pz1 + 0.6])
        in_band_box = lo[0] < band_hi[0] and hi[0] > band_lo[0] and lo[2] < band_hi[1] and hi[2] > band_lo[1]
        if in_band_box and not inside and hi[1] > 0.3 + 1e-6:
            # pieces that only touch the band from outside (lo == band edge) are fine
            touches = lo[0] >= band_hi[0] - 1e-6 or hi[0] <= band_lo[0] + 1e-6 or lo[2] >= band_hi[1] - 1e-6 or hi[2] <= band_lo[1] + 1e-6
            # the old git-HEAD grid lines / corner caps poke into the band; report only for NEW
            if not touches and (lo[0] < px0 - 1e-6 or hi[0] > px1 + 1e-6 or lo[2] < pz0 - 1e-6 or hi[2] > pz1 + 1e-6):
                if not (hi[1] - BOARD_Y <= 0.04 + 1e-6):
                    problems.append("in outline band (top %.2f): %s at x %.1f..%.1f z %.1f..%.1f" % (hi[1], prim[0], lo[0], hi[0], lo[2], hi[2]))
        if lo[2] > pz1 - 1e-6 and lo[0] < px1 and hi[0] > px0:
            d = lo[2] - pz1
            if top > 0 and top >= 1.6 * d:
                problems.append("south piece %.2f above the plate at %.2f from the edge (limit %.2f): %s" % (top, d, 1.6 * d, prim[0]))
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="docs/alpha/img")
    ap.add_argument("--ss", type=int, default=3)
    ap.add_argument("--only-after", action="store_true", help="skip board_before.png")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    focus = board_corner(3) + np.array([BW / 2, BOARD_Y, BH / 2])
    note = "Design aid, not the game: raw Part colours, no Roblox lighting/shadows/materials. Camera: pitch 58, distance %d, FOV 70, focus on board 3."
    north = focus + np.array([0, 0, -30.0])
    south = focus + np.array([0, 0, 30.0])
    jobs = [
        (False, focus, 105, "board_before.png", "BEFORE (git HEAD, rc4): one board at the default match camera"),
        (True, focus, 105, "board_after.png", "AFTER (v1 graphics pass, round 2): one board at the default match camera"),
        (True, north, 45, "board_after_portal.png", "AFTER: zoomed in on the entrance portal (north)"),
        (True, south, 45, "board_after_exit.png", "AFTER: zoomed in on the exit heart crystal (south, camera side)"),
    ]
    for new in (False, True):
        probs = readability_checks(new)
        print("%s readability checks: %s" % ("NEW" if new else "OLD", "pass" if not probs else "%d problems" % len(probs)))
        for p in probs:
            print("   ", p)
    if args.only_after:
        jobs = [j for j in jobs if j[0]]
    for new, at, dist, name, title in jobs:
        t = time.time()
        cam = Camera(at, dist, ss=args.ss)
        img, neon = render(build_scene(new), cam)
        img = finish(img, neon, cam)
        parts = count_board_parts(new)
        save(img, os.path.join(args.out, name), title, (note % dist) + "  Server parts per board: %d." % parts)
        print("%s  %.1fs  parts/board %d" % (name, time.time() - t, parts))


if __name__ == "__main__":
    main()
