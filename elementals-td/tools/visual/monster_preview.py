#!/usr/bin/env python3
"""Monster model preview (design aid, NOT the game renderer).

Renders all 20 monster types from the rig data in src/client/Controllers/Looks.luau:
  OLD = Looks.luau at git b1b2e02 (before the monster pass of D-GFX-V1),
  NEW = Looks.luau in the working copy.
The rig tables (Looks.RIGS and the colour / CFrame constants above them) are read straight from
the Luau source by a small translator, so the piece lists cannot drift from the game data. What
is mirrored by hand is the processing in the `Looks.monster` loop (role colours, per-rig colour
override, vis scale, baked lean, bounding box, budgets): keep `role_color`, `build_look` and
`BUDGETS` in sync with Looks.luau.

Outputs (docs/alpha/img):
  monsters_before.png / monsters_after.png  labelled grid of all 20 types, 3/4 front view
                                            (the monster faces the camera, as on the board)
  monsters_board.png                        NEW monsters on a patch of the meadow board, seen
                                            from the default match camera (pitch 58, distance
                                            105, FOV 70), walking in several directions
and prints a table: parts high/low, width/depth/height before and after, budget check.

Renderer: numpy z-buffer rasteriser (flat Lambert shading, supersampling, cheap bloom on Neon),
like board_preview.py. No Roblox lighting, materials, particles, health bars or motion.

Usage: python3 tools/visual/monster_preview.py [--counts] [--ss 3]
"""
import argparse
import colorsys
import json
import math
import os
import re
import subprocess
import sys

import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LOOKS = os.path.join(ROOT, "src", "client", "Controllers", "Looks.luau")
OLD_REV = "b1b2e02"  # last commit before the monster pass
MONSTERS = json.load(open(os.path.join(ROOT, "src", "shared", "Config", "Monsters.json")))["monsters"]
OUT_DIR = os.path.join(ROOT, "docs", "alpha", "img")


# ===== Roblox math =============================================================================

class CF:
    """Minimal Roblox CFrame: 3x3 rotation + position."""

    def __init__(self, r=None, p=(0.0, 0.0, 0.0)):
        self.r = np.eye(3) if r is None else np.asarray(r, float)
        self.p = np.asarray(p, float)

    def __mul__(self, o):
        return CF(self.r @ o.r, self.r @ o.p + self.p)

    def inv(self):
        return CF(self.r.T, -self.r.T @ self.p)


def _rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def _ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def _rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def angles(rx, ry, rz):  # CFrame.Angles = Rx * Ry * Rz
    return CF(_rx(rx) @ _ry(ry) @ _rz(rz))


def cfnew(x=0.0, y=0.0, z=0.0):
    if isinstance(x, np.ndarray):
        return CF(None, x)
    return CF(None, (x, y, z))


IDENT = CF()


# ===== Luau rig translator ======================================================================

def _T(*args, **kw):
    if args and kw:
        raise ValueError("mixed table")
    return list(args) if args else dict(kw)


def _rgb(r, g, b):
    return (r / 255.0, g / 255.0, b / 255.0)


def _motion(freq, hop, flut, sway, nod, spread=None):
    return dict(freq=freq, hop=hop, flut=flut, sway=sway, nod=nod, spread=spread or 0)


def _tiltX(a):
    return angles(0, 0, a)


_ENV = {
    "T": _T, "V": lambda x, y, z: np.array([x, y, z], float), "RGB": _rgb, "motion": _motion,
    "tiltX": _tiltX, "angles": angles, "math": math,
    "True": True, "False": False, "None": None, "IDENT": IDENT,
}


def _luau_expr(src):
    s = re.sub(r"--[^\n]*", "", src)  # comments (the rig section has no strings containing --)
    s = re.sub(r"PT\.(\w+)", r'"\1"', s)
    s = re.sub(r"MAT\.(\w+)", r'"\1"', s)
    s = s.replace("Color3.fromRGB(", "RGB(").replace("CFrame.Angles(", "angles(")
    s = s.replace("CFrame.identity", "IDENT")
    s = re.sub(r"\btrue\b", "True", s)
    s = re.sub(r"\bfalse\b", "False", s)
    s = re.sub(r"\bnil\b", "None", s)
    s = s.replace("{", "T(").replace("}", ")")
    s = re.sub(r"(?<![=<>~])=(?!=)", "=", s)
    return s


def parse_looks(text):
    """Returns (rigs, default_rig, env) from Looks.luau source text."""
    env = dict(_ENV)
    # simple constants: local NAME = <Color3.fromRGB / CFrame.Angles / Vector3 / number / product>
    for m in re.finditer(r"^local (\w+)\s*=\s*(Color3\.fromRGB\([^)]*\)|CFrame\.Angles\([^\n]*\)|[\d.]+)\s*(?:--[^\n]*)?$",
                         text, re.M):
        env[m.group(1)] = eval(_luau_expr(m.group(2)), env)
    start = text.index("local RIGS")
    start = text.index("= {", start) + 2
    end = text.index("local DEFAULT_RIG", start)
    body = text[start:end].strip()
    rigs = eval(_luau_expr(body), env)
    d0 = text.index("{", end)
    d1 = text.index("Looks.RIGS", d0)
    default = eval(_luau_expr(text[d0:d1].strip()), env)
    return rigs, default, env


def load_source(variant):
    if variant == "old":
        return subprocess.check_output(["git", "show", f"{OLD_REV}:./src/client/Controllers/Looks.luau"],
                                       cwd=ROOT, text=True)
    return open(LOOKS).read()


# ===== Looks.monster mirror ======================================================================

def _lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def role_color_old(role, c):
    if isinstance(role, tuple):
        return role
    if role == "dark":
        return _lerp(c, (0, 0, 0), 0.3)
    if role == "light":
        return _lerp(c, (1, 1, 1), 0.45)
    if role == "deep":
        return _lerp(c, (0, 0, 0), 0.62)
    return c


def _hsv(c, sm, vm, vadd=0.0):
    h, s, v = colorsys.rgb_to_hsv(*c)
    return colorsys.hsv_to_rgb(h, min(1.0, s * sm), min(1.0, v * vm + vadd))


def role_color_new(role, c):
    # Mirror of Looks.luau roleColor (NEW): saturated shades in HSV, never towards white.
    if isinstance(role, tuple):
        return role
    if role == "dark":
        return _hsv(c, 1.08, 0.7)
    if role == "light":
        return _hsv(c, 0.78, 1.0, 0.16)
    if role == "deep":
        return _hsv(c, 1.1, 0.42)
    return c


BUDGETS = {
    "old": {"normal": (5, 3), "swarm": (2, 1), "boss": (8, 4), "boss_shadow": (9, 4)},
    "new": {"normal": (6, 3), "swarm": (3, 1), "boss": (10, 4), "boss_shadow": (10, 4)},
}


def _extents(c, size):
    h = np.asarray(size) / 2
    return np.abs(c.r) @ h


def build_look(variant, rigs, default, mdef):
    model = mdef.get("model") or {}
    rig = rigs.get(model.get("shape") or "", default)
    scale = (model.get("scale") or 1) * (rig.get("vis") or 1)
    cc = model.get("color") or [200, 190, 170]
    color = _rgb(*cc)
    if variant == "new" and rig.get("col") is not None:
        color = rig["col"]
    role = role_color_new if variant == "new" else role_color_old
    boss = isinstance(mdef.get("specials"), dict) and mdef["specials"].get("boss") is True
    lean = rig.get("lean")
    lean_cf = IDENT
    if lean:
        pivot = np.array([0, rig["pieces"][0]["p"][1] * scale, 0])
        lean_cf = cfnew(pivot) * angles(-lean, 0, 0) * cfnew(-pivot)
    pieces = []
    maxX = maxZ = top = 0.0
    shadow = None
    for i, pc in enumerate(rig["pieces"]):
        pos = pc["p"] * scale
        if i == 0:
            pos = np.array([0, pos[1], 0])
        c = cfnew(pos) * (pc.get("r") or IDENT)
        if lean and not pc.get("nb"):
            c = lean_cf * c
        size = pc["s"] * scale
        if not pc.get("nb"):
            e = _extents(c, size)
            maxX = max(maxX, abs(c.p[0]) + e[0])
            maxZ = max(maxZ, abs(c.p[2]) + e[2])
            top = max(top, c.p[1] + e[1])
        piece = dict(shape=pc["t"], size=size, cf=c, color=role(pc.get("c", "body"), color),
                     mat="Neon" if pc.get("glow") else (pc.get("m") or "SmoothPlastic"),
                     alpha=pc.get("a") or 0, low=(i == 0 or pc.get("low") is True),
                     shadow=bool(pc.get("shadow")), eye=bool(pc.get("eye")))
        if pc.get("shadow"):
            shadow = piece
        pieces.append(piece)
    size = np.array([maxX * 2, top, maxZ * 2])
    aura = max(size[0], size[2]) + 1.2 if boss else 0
    if shadow is not None:
        d = aura + 0.7
        shadow["size"] = np.array([shadow["size"][0], d, d])
    b = BUDGETS[variant]
    if boss:
        budget = b["boss_shadow"] if shadow is not None else b["boss"]
    elif model.get("shape") == "tiny":
        budget = b["swarm"]
    else:
        budget = b["normal"]
    nh = len(pieces)
    nl = sum(1 for p in pieces if p["low"])
    return dict(id=mdef["id"], shape=model.get("shape"), element=mdef.get("element"), boss=boss, pieces=pieces,
                size=size, top=top, aura=aura, high=nh, lowc=nl, budget=budget, over=nh > budget[0] or nl > budget[1],
                bob=(rig.get("bob") or 0) * scale, family=rig.get("family"), color=color, scale=scale)


def all_looks(variant):
    rigs, default, _ = parse_looks(load_source(variant))
    return [build_look(variant, rigs, default, m) for m in MONSTERS]


# ===== meshes =====================================================================================

def _box(sx, sy, sz):
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    v = np.array([[x, y, z] for x in (-hx, hx) for y in (-hy, hy) for z in (-hz, hz)])
    faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    return v, faces


def _wedge(sx, sy, sz):  # full height at +Z (back), slope down to the -Z (front) bottom edge
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    v = np.array([[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], [-hx, hy, hz], [hx, hy, hz]])
    faces = [[0, 1, 2, 3], [3, 2, 5, 4], [0, 4, 5, 1], [0, 3, 4], [1, 5, 2]]
    return v, faces


def _ball(dm, n=16, m=10):
    r = dm / 2
    v = [[0, r, 0]]
    for i in range(1, m):
        th = math.pi * i / m
        for j in range(n):
            ph = 2 * math.pi * j / n
            v.append([r * math.sin(th) * math.cos(ph), r * math.cos(th), r * math.sin(th) * math.sin(ph)])
    v.append([0, -r, 0])
    faces = []
    for j in range(n):
        faces.append([0, 1 + (j + 1) % n, 1 + j])
    for i in range(m - 2):
        for j in range(n):
            a = 1 + i * n + j
            b = 1 + i * n + (j + 1) % n
            faces.append([a, b, b + n, a + n])
    last = len(v) - 1
    base = 1 + (m - 2) * n
    for j in range(n):
        faces.append([base + j, base + (j + 1) % n, last])
    return np.array(v), faces


def _cyl(length, dm, n=22):
    r, h = dm / 2, length / 2
    v = []
    for x in (-h, h):
        for j in range(n):
            a = 2 * math.pi * j / n
            v.append([x, r * math.cos(a), r * math.sin(a)])
    faces = [list(range(n))[::-1], list(range(n, 2 * n))]
    for j in range(n):
        faces.append([j, (j + 1) % n, n + (j + 1) % n, n + j])
    return np.array(v), faces


def mesh(part, world):
    sx, sy, sz = part["size"]
    s = part["shape"]
    if s == "Block":
        v, f = _box(sx, sy, sz)
    elif s == "Wedge":
        v, f = _wedge(sx, sy, sz)
    elif s == "Ball":
        v, f = _ball(min(sx, sy, sz))
    elif s == "Cylinder":
        v, f = _cyl(sx, min(sy, sz))
    else:
        raise ValueError(s)
    c = world * part["cf"]
    return (c.r @ v.T).T + c.p, f, c.p


# ===== z-buffer renderer ==========================================================================

class Camera:
    """Perspective camera looking at `focus` from `pitch` degrees above and `yaw` degrees around
    (yaw 0 = from the south / +Z, as the match camera)."""

    def __init__(self, focus, dist, pitch_deg, yaw_deg=0.0, fov_deg=70.0, width=400, height=400, ss=3, k_px=None):
        p, y = math.radians(pitch_deg), math.radians(yaw_deg)
        d = np.array([math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)])
        self.eye = np.asarray(focus, float) + d * dist
        f = np.asarray(focus, float) - self.eye
        self.f = f / np.linalg.norm(f)
        r = np.cross(self.f, [0, 1, 0])
        self.r = r / np.linalg.norm(r)
        self.u = np.cross(self.r, self.f)
        self.W, self.H = width * ss, height * ss
        self.k = (self.H / 2) / math.tan(math.radians(fov_deg) / 2)
        if k_px is not None:  # pixels per unit at depth 1 (to copy another screen's pixel scale)
            self.k = k_px * ss
        self.ss, self.width, self.height = ss, width, height

    def view(self, P):
        d = P - self.eye
        return np.stack([d @ self.r, d @ self.u, d @ self.f], -1)


SUN = np.array([-0.45, 0.78, 0.43])
SUN /= np.linalg.norm(SUN)
NEAR = 0.5


def _shade(color, n, neon):
    if neon:
        return np.clip(np.asarray(color) * 1.08 + 0.06, 0, 1)
    lam = max(0.0, float(n @ SUN))
    sky = 0.5 + 0.5 * n[1]
    return np.clip(np.asarray(color) * (0.50 + 0.10 * sky + 0.48 * lam), 0, 1)


def _raster(tri, col, zbuf, img, neon_mask, neon, alpha):
    xs, ys, zs = (np.array(a) for a in tri)
    H, W = zbuf.shape
    x0, x1 = max(int(math.floor(xs.min())), 0), min(int(math.ceil(xs.max())), W - 1)
    y0, y1 = max(int(math.floor(ys.min())), 0), min(int(math.ceil(ys.max())), H - 1)
    if x1 < x0 or y1 < y0:
        return
    area = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0])
    if abs(area) < 1e-12:
        return
    PX, PY = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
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
            neon_mask[y0:y1 + 1, x0:x1 + 1][m] = neon
    else:
        sub[m] = sub[m] * (1 - alpha) + col * alpha


def _clip_near(poly):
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


def _box_blur(a, r):
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * a.ndim
            pad[axis] = (r + 1, r)
            c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis)
            n = a.shape[axis]
            a = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis) - np.take(c, np.arange(0, n), axis=axis)) / (2 * r + 1)
    return a


def render(items, cam, bg):
    """items: list of (part dict, world CF). Returns an RGB float image (width x height)."""
    W, H = cam.W, cam.H
    zbuf = np.zeros((H, W))
    img = np.zeros((H, W, 3), dtype=np.float32)
    img[:] = bg
    neon_mask = np.zeros((H, W), dtype=bool)
    transparent = []
    for part, world in items:
        mat = part["mat"]
        neon = mat == "Neon"
        alpha = 1.0 - part["alpha"]
        if mat == "Glass":
            alpha = min(alpha, 0.6)
        v3, faces, centre = mesh(part, world)
        for face in faces:
            poly = v3[face]
            n = np.cross(poly[1] - poly[0], poly[2] - poly[0])
            ln = np.linalg.norm(n)
            if ln < 1e-12 and len(poly) > 3:
                n = np.cross(poly[2] - poly[0], poly[3] - poly[0])
                ln = np.linalg.norm(n)
            if ln < 1e-12:
                continue
            n = n / ln
            if n @ (poly.mean(0) - centre) < 0:
                n = -n
            if n @ (cam.eye - poly.mean(0)) <= 0:
                continue
            v = _clip_near(cam.view(poly))
            if v is None:
                continue
            sx = W / 2 + v[:, 0] / v[:, 2] * cam.k
            sy = H / 2 - v[:, 1] / v[:, 2] * cam.k
            if sx.max() < 0 or sx.min() >= W or sy.max() < 0 or sy.min() >= H:
                continue
            col = _shade(part["color"], n, neon)
            for t in range(1, len(v) - 1):
                tri = ([sx[0], sx[t], sx[t + 1]], [sy[0], sy[t], sy[t + 1]], [v[0, 2], v[t, 2], v[t + 1, 2]])
                if alpha < 1:
                    transparent.append((float(np.mean(tri[2])), tri, col, alpha))
                else:
                    _raster(tri, col, zbuf, img, neon_mask, neon, 1.0)
    transparent.sort(key=lambda t: -t[0])
    for _, tri, col, alpha in transparent:
        _raster(tri, col, zbuf, img, None, False, alpha)
    glow = _box_blur(img * neon_mask[..., None], 2 * cam.ss)
    img = np.clip(img + glow * 0.55, 0, 1)
    ss = cam.ss
    return img.reshape(cam.height, ss, cam.width, ss, 3).mean(axis=(1, 3))


# ===== scenes ===================================================================================

PLATE = _rgb(160, 214, 100)
STRIPE = _rgb(146, 204, 90)
LINE = _rgb(128, 182, 84)
LINE5 = _rgb(96, 146, 66)
NAVY = _rgb(52, 72, 120)
ROUTE = _rgb(255, 255, 255)
BG = _rgb(236, 243, 228)


def _flat(x, z, sx, sz, y, h, col):
    return dict(shape="Block", size=np.array([sx, h, sz]), cf=cfnew(x, y - h / 2, z), color=col, mat="SmoothPlastic",
                alpha=0, low=True)


def look_items(look, x, z, yaw_rad, low):
    """World items of a rig at (x, z) turned by yaw_rad; low = the low-quality variant (only `low`
    pieces, no Neon / Glass, no transparency - as MonsterModels.materialFor / paint)."""
    world = cfnew(x, 0, z) * angles(0, yaw_rad, 0)
    items = []
    for p in look["pieces"]:
        if low:
            if not p["low"]:
                continue
            p = dict(p, mat="SmoothPlastic" if p["mat"] in ("Neon", "Glass") else p["mat"], alpha=0)
        items.append((p, world))
    return items


def render_grid(variant, path, ss):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    looks = all_looks(variant)
    cols, rows = 5, 4
    tile = 320
    fig = plt.figure(figsize=(cols * tile / 100, rows * (tile + 34) / 100 + 0.9), dpi=100, facecolor=BG)
    title = "AFTER (D-GFX-V1 monster pass)" if variant == "new" else f"BEFORE (git {OLD_REV})"
    fig.suptitle(f"Elementals TD monsters - {title} - design preview, not the game renderer",
                 fontsize=15, fontweight="bold", y=0.995)
    for i, lk in enumerate(looks):
        h = max(lk["top"], 1.0)
        span = max(h, lk["size"][0], lk["size"][2], 2.4) * 1.25
        cam = Camera((0, h * 0.45, 0), span * 2.1, 22, -28, fov_deg=32, width=tile, height=tile, ss=ss)
        items = [(_flat(0, 0, 4, 4, 0, 0.3, PLATE), IDENT)]
        if lk["boss"]:
            items.append((dict(shape="Cylinder", size=np.array([0.12, lk["aura"], lk["aura"]]),
                               cf=cfnew(0, 0.1, 0) * angles(0, 0, math.pi / 2), color=_rgb(255, 205, 60), mat="Neon",
                               alpha=0, low=True), IDENT))
        items += look_items(lk, 0, 0, math.pi, False)
        img = render(items, cam, BG)
        ax = fig.add_axes([(i % cols) / cols, 1 - (i // cols + 1) / rows * 0.95 - 0.035, 1 / cols, 0.95 / rows * 0.9])
        ax.imshow(img)
        ax.axis("off")
        over = "  OVER BUDGET" if lk["over"] else ""
        ax.set_title(f"{lk['id']} ({lk['element']}, {lk['shape']})\nhigh {lk['high']} / low {lk['lowc']} parts, "
                     f"{lk['size'][0]:.1f} x {lk['size'][2]:.1f} x {lk['top']:.1f}{over}", fontsize=9.5)
    fig.text(0.5, 0.004, "3/4 front view (the rig faces the viewer as on the board). Green square = one 4 x 4 cell. "
             "Sizes = width x depth x height in studs. Neon drawn bright with bloom; Glass see-through.",
             ha="center", fontsize=9.5)
    fig.savefig(path, dpi=100, facecolor=BG)
    plt.close(fig)
    print("wrote", path)


def render_board(path, ss):
    """NEW monsters on a strip of the meadow board, default match camera (south, pitch 58)."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    looks = {lk["id"]: lk for lk in all_looks("new")}
    olds = {lk["id"]: lk for lk in all_looks("old")}
    order = [m["id"] for m in MONSTERS]
    items = []
    # 4 rows of cells (OLD low, OLD high, NEW high, NEW low) and 22 columns: one cell per normal
    # monster, 1.5 cells per boss (they are wider than a cell). Route lines on the two high rows.
    ncol, cell = 22, 4.0
    x0 = -ncol * cell / 2
    for row in range(4):
        for c in range(ncol):
            col = STRIPE if row % 2 == 0 else PLATE
            items.append((_flat(x0 + (c + 0.5) * cell, (row - 1.5) * cell, cell, cell, 0, 0.5, col), IDENT))
    for c in range(ncol + 1):
        w = 0.2 if c % 5 == 0 else 0.12
        items.append((_flat(x0 + c * cell, 0, w, 4 * cell, 0.04, 0.04, LINE5 if c % 5 == 0 else LINE), IDENT))
    for r in range(5):
        items.append((_flat(0, (r - 2) * cell, ncol * cell, 0.2 if r in (0, 4) else 0.12, 0.04, 0.04,
                           LINE5 if r in (0, 4) else LINE), IDENT))
    items.append((_flat(0, 2 * cell + 0.6, ncol * cell + 1.2, 1.2, 0.0, 0.8, NAVY), IDENT))
    items.append((_flat(0, -2 * cell - 0.6, ncol * cell + 1.2, 1.2, 0.0, 0.8, NAVY), IDENT))
    for z in (-cell / 2, cell / 2):
        items.append((_flat(0, z, ncol * cell, 0.25, 0.08, 0.04, ROUTE), IDENT))
    yaws = [math.pi, math.pi / 2, -math.pi / 2, 0.0, math.pi * 0.75]  # facing: camera, west, east, away, diagonal
    x = x0
    for i, mid in enumerate(order):
        w = 1.5 * cell if looks[mid]["boss"] else cell
        xc = x + w / 2
        x += w
        yaw = yaws[i % len(yaws)]
        for lk, z, low in ((olds[mid], -1.5 * cell, True), (olds[mid], -cell / 2, False),
                           (looks[mid], cell / 2, False), (looks[mid], 1.5 * cell, True)):
            if lk["boss"]:
                items.append((dict(shape="Cylinder", size=np.array([0.12, lk["aura"], lk["aura"]]),
                                   cf=cfnew(xc, 0.1, z) * angles(0, 0, math.pi / 2), color=_rgb(255, 205, 60),
                                   mat="SmoothPlastic" if low else "Neon", alpha=0, low=True), IDENT))
            lift = lk["bob"] * 0.5
            items += [(p, cfnew(0, lift, 0) * wcf) for p, wcf in look_items(lk, xc, z, yaw, low)]
    # PC screen 1600 x 900 at FieldOfView 70 (vertical): k = 450 / tan(35 deg) ~ 643 px per unit
    # at depth 1, i.e. ~6.1 px per stud at the default distance 105.
    k_pc = 450 / math.tan(math.radians(35))
    far = render(items, Camera((0, 0, 0.5), 105, 58, 0, width=640, height=160, ss=max(ss, 3), k_px=k_pc),
                 _rgb(150, 196, 240))
    near = render(items, Camera((0, 0, 0.5), 40, 58, 0, width=1600, height=380, ss=ss, k_px=k_pc),
                  _rgb(150, 196, 240))
    far_up = np.repeat(np.repeat(far, 2, axis=0), 2, axis=1)  # nearest-neighbour x2: real pixels, enlarged
    W = 1600
    pad = np.ones((far_up.shape[0], W, 3)) * np.array(BG)
    off = (W - far_up.shape[1]) // 2
    pad[:, off:off + far_up.shape[1]] = far_up
    img = np.concatenate([pad, np.ones((20, W, 3)) * np.array(BG), near], axis=0)
    h, w = img.shape[:2]
    top = 100
    fig = plt.figure(figsize=(w / 100, (h + top) / 100), dpi=100, facecolor=BG)
    ax = fig.add_axes([0, 0, 1, h / (h + top)])
    ax.imshow(img, interpolation="nearest")
    ax.axis("off")
    fig.text(0.01, 1 - 22 / (h + top), "Monsters on the meadow board, game camera (pitch 58, from the south) - design preview",
             fontsize=14, weight="bold", va="center")
    fig.text(0.01, 1 - 50 / (h + top), "Top: default zoom (distance 105) at the real pixel size of a 1600 x 900 PC view "
             "(FOV 70, ~6 px per stud), enlarged 2x without smoothing. Bottom: zoomed in (distance 40).",
             fontsize=10, va="center", color="#333")
    fig.text(0.01, 1 - 70 / (h + top), "Rows, back to front: OLD low quality, OLD high (on a route line), NEW high "
             "(on a route line), NEW low. Facing cycles: camera, west, east, away, diagonal.", fontsize=8.6, va="center", color="#333")
    fig.text(0.01, 1 - 86 / (h + top), "Columns: " + ", ".join(order) + ".", fontsize=8.2, va="center", color="#333")
    fig.savefig(path, dpi=100, facecolor=BG)
    plt.close(fig)
    print("wrote", path)


# ===== tables ===================================================================================

def table():
    old = {lk["id"]: lk for lk in all_looks("old")}
    new = {lk["id"]: lk for lk in all_looks("new")}
    print(f"{'monster':16} {'parts old':>10} {'parts new':>10} {'budget':>7}  "
          f"{'W old':>6} {'W new':>6} {'D old':>6} {'D new':>6} {'H old':>6} {'H new':>6}  growth")
    bad = 0
    for m in MONSTERS:
        o, n = old[m["id"]], new[m["id"]]
        # footprint = largest horizontal extent (the pick disc and bubble use max(X, Z)); height = top
        g = max(max(n["size"][0], n["size"][2]) / max(o["size"][0], o["size"][2]), n["top"] / o["top"])
        flag = ""
        if n["over"]:
            flag += " OVER-BUDGET"
            bad += 1
        if g > 1.15 + 1e-6:
            flag += " TOO-BIG"
            bad += 1
        print(f"{m['id']:16} {o['high']:>5}/{o['lowc']:<4} {n['high']:>5}/{n['lowc']:<4} {n['budget'][0]:>3}/{n['budget'][1]:<3}  "
              f"{o['size'][0]:6.2f} {n['size'][0]:6.2f} {o['size'][2]:6.2f} {n['size'][2]:6.2f} {o['top']:6.2f} {n['top']:6.2f}"
              f"  {g:5.2f}{flag}")
    th = sum(n["high"] for n in new.values())
    to = sum(o["high"] for o in old.values())
    print(f"sum of high parts over the 20 types: old {to}, new {th}")
    for lk in new.values():  # eyes: high quality only, never Neon (MonsterModels / Looks contract)
        for p in lk["pieces"]:
            if p["eye"] and (p["low"] or p["mat"] == "Neon"):
                print("eye piece in low quality or Neon:", lk["id"])
                bad += 1
    print("problems:", bad)
    return bad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--counts", action="store_true")
    ap.add_argument("--ss", type=int, default=3)
    ap.add_argument("--only", choices=["before", "after", "board"])
    a = ap.parse_args()
    bad = table()
    if a.counts:
        sys.exit(1 if bad else 0)
    os.makedirs(OUT_DIR, exist_ok=True)
    if a.only in (None, "before"):
        render_grid("old", os.path.join(OUT_DIR, "monsters_before.png"), a.ss)
    if a.only in (None, "after"):
        render_grid("new", os.path.join(OUT_DIR, "monsters_after.png"), a.ss)
    if a.only in (None, "board"):
        render_board(os.path.join(OUT_DIR, "monsters_board.png"), a.ss)


if __name__ == "__main__":
    main()
