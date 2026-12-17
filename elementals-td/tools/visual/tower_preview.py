"""Tower model preview (design aid, NOT the game renderer).

A Python mirror of the tower geometry in src/client/Controllers/TowerModels.luau:
  * NEW  = the current geometry (graphics upgrade D-GFX-V1),
  * OLD  = the geometry before the upgrade (git b54cccf, kept here for comparison).
Renders Fire / Water / Earth / Air at levels 1, 5 and 10 with matplotlib (flat shading, an
orthographic camera looking down ~57 degrees from the camera side (+Z), like the default game
camera) and prints part counts, heights and footprints per element and level.

Sizes, positions, colours and part counts mirror the Luau code 1:1; materials are only hinted
(Neon = bright and unshaded, Glass / Ice / transparency = see-through). Particles, SurfaceGui,
badge and idle animation are not drawn. Keep this file in sync when TowerModels.geometry changes.

Usage: python3 tools/visual/tower_preview.py            (writes docs/alpha/img/towers_*.png)
       python3 tools/visual/tower_preview.py --counts   (tables only)
"""
import json
import math
import os
import sys

import warnings

import numpy as np

warnings.filterwarnings("ignore", category=RuntimeWarning)  # matplotlib ortho-axis margin overflow (harmless)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TOWERS = json.load(open(os.path.join(ROOT, "src", "shared", "Config", "Towers.json")))["towers"]
OUT_DIR = os.path.join(ROOT, "docs", "alpha", "img")
ELEMENTS = ["Fire", "Water", "Earth", "Air"]


# ===== Roblox math ===========================================================================

class CF:
    """Minimal Roblox CFrame: 3x3 rotation + position."""

    def __init__(self, r=None, p=(0.0, 0.0, 0.0)):
        self.r = np.eye(3) if r is None else np.asarray(r, float)
        self.p = np.asarray(p, float)

    def __mul__(self, o):
        return CF(self.r @ o.r, self.r @ o.p + self.p)

    @property
    def Position(self):
        return self.p


def cf(x=0.0, y=0.0, z=0.0):
    return CF(None, (x, y, z))


def _rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def _ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def _rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def angles(rx, ry, rz):  # CFrame.Angles = fromEulerAnglesXYZ = Rx * Ry * Rz
    return CF(_rx(rx) @ _ry(ry) @ _rz(rz))


IDENT = CF()
UPRIGHT = angles(0, 0, math.pi / 2)  # Looks.UPRIGHT: cylinder axis -> vertical
FACE_Z = angles(0, math.pi / 2, 0)  # Looks.FACE_Z: disc standing upright facing Z
DIAG = angles(0, math.pi / 4, 0)  # Looks.DIAG
AIM_DEFAULT = angles(0, math.pi, 0)  # CFrame.lookAt(0, +Z): heads face the camera side

WHITE = (1.0, 1.0, 1.0)


def rgb(r, g, b):
    return (r / 255, g / 255, b / 255)


def lerp(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def el_color(el):
    return rgb(*TOWERS[el]["color"])


def tint_of(el, level):
    for row in TOWERS[el]["levels"]:
        if row.get("level", None) == level:
            return row["tint"]
    rows = TOWERS[el]["levels"]
    if 1 <= level <= len(rows) and "tint" in rows[level - 1]:
        return rows[level - 1]["tint"]
    return (level - 1) / 9


def outward(angle, r, y, tilt):
    return angles(0, angle, 0) * cf(r, y, 0) * angles(0, 0, -tilt)


def tier_of(level):
    return 3 if level >= 10 else 2 if level >= 5 else 1


SILVER = rgb(196, 204, 218)
GOLD = rgb(238, 190, 64)


def plinth_col(el, tier):
    c = el_color(el)
    return [lerp(c, WHITE, 0.7), lerp(c, SILVER, 0.78), lerp(c, GOLD, 0.82)][tier - 1]


# Part record: (shape, size, cframe, colour, material, alpha)
def P(shape, size, c, col, mat="SmoothPlastic", alpha=0.0):
    return {"shape": shape, "size": tuple(size), "cf": c, "color": col, "mat": mat, "alpha": alpha}


# ===== OLD geometry (before D-GFX-V1) =========================================================

OLD_C = dict(
    char=rgb(120, 58, 42), flameRed=rgb(225, 62, 38), ember=rgb(255, 170, 60), fireCore=rgb(255, 205, 80),
    ice=rgb(200, 240, 255), drop=rgb(150, 215, 255), stone=rgb(150, 112, 72), stoneDark=rgb(128, 96, 64),
    rock=rgb(140, 132, 120), gem=rgb(210, 255, 150),
    airRing=lerp(rgb(214, 240, 255), rgb(120, 180, 235), 0.45), steel=rgb(190, 205, 220),
    airCore=rgb(170, 225, 255), spark=rgb(255, 245, 160),
)


def old_geometry(element, level, low):
    C = OLD_C
    PLINTH_H = 0.8
    t = tint_of(element, level)
    g = 1 + (level - 1) * 0.05
    w = 1 + (level - 1) * 0.02
    glow = "Neon" if t >= 0.5 else "SmoothPlastic"
    color = el_color(element)
    out = []

    def add(keep, shape, size, c, col, mat=None, alpha=0.0):
        if low and not keep:
            return None
        m = mat or "SmoothPlastic"
        if low and m != "Neon":
            m = "SmoothPlastic"
        p = P(shape, size, c, col, m, 0 if low else alpha)
        out.append(p)
        return p

    body = lambda c: lerp(c, WHITE, t * 0.3)
    accent = lambda c: lerp(c, WHITE, t * 0.25)
    y = PLINTH_H
    top = y
    muzzle = y
    head = None
    hs = 1 + (level - 1) * 0.04

    def set_head(shape, size, c, col, mat):
        nonlocal head
        if not low:
            head = P(shape, tuple(s * hs for s in size), c, col, mat)

    if element == "Fire":
        add(True, "Block", (2.5 * w, 0.7, 2.5 * w), cf(0, y + 0.35, 0) * DIAG, body(C["char"]), "Slate")
        baseTop = y + 0.7
        y = baseTop
        add(True, "Block", (1.6 * w, 1.6 * g, 1.6 * w), cf(0, y + 0.8 * g, 0) * DIAG, body(color))
        y += 1.6 * g
        if level >= 2:
            add(True, "Block", (1.0 * w, 1.2 * g, 1.0 * w), cf(0, y + 0.6 * g, 0) * DIAG, body(lerp(color, C["flameRed"], 0.45)))
            y += 1.2 * g
        d = 0.8 + 0.05 * level
        coreY = y + d / 2 + 0.05
        add(True, "Ball", (d, d, d), cf(0, coreY, 0), accent(C["fireCore"]), "Neon")
        top = coreY + d / 2
        muzzle = coreY
        set_head("Wedge", (0.45, 0.4, 0.8), cf(0, -d * 0.2, -(d / 2 + 0.3)), accent(C["ember"]), glow)
        eh = 0.65 + 0.03 * level
        if level >= 3:
            for a in (0, math.pi):
                add(False, "Block", (0.35, eh, 0.35), outward(a, 1.35 * w, baseTop + eh / 2, 0.15) * DIAG, accent(C["ember"]), glow)
        if level >= 4:
            add(True, "Cylinder", (0.18, 2.4 * w, 2.4 * w), cf(0, baseTop + 0.8 * g, 0) * UPRIGHT, body(lerp(C["flameRed"], C["char"], 0.3)))
        tongueY = baseTop + 1.6 * g + 0.35
        if level >= 5:
            for a in (0, math.pi):
                add(False, "Block", (0.32, 1.1 * g, 0.32), outward(a, 0.75 * w, tongueY, 0.35), accent(lerp(C["ember"], C["flameRed"], 0.3)), glow)
        if level >= 7:
            for a in (math.pi / 2, -math.pi / 2):
                add(False, "Block", (0.35, eh, 0.35), outward(a, 1.35 * w, baseTop + eh / 2, 0.15) * DIAG, accent(C["ember"]), glow)
        if level >= 8:
            for a in (math.pi / 2, -math.pi / 2):
                add(False, "Block", (0.32, 1.1 * g, 0.32), outward(a, 0.75 * w, tongueY, 0.35), accent(lerp(C["ember"], C["flameRed"], 0.3)), glow)
        if level >= 10:
            tipY = top + 0.5
            add(False, "Block", (0.35, 0.9, 0.35), cf(0, tipY, 0) * DIAG, accent(C["fireCore"]), "Neon")
            top += 0.95
    elif element == "Water":
        add(True, "Cylinder", (0.55, 3.1 * w, 3.1 * w), cf(0, y + 0.275, 0) * UPRIGHT, body(lerp(color, WHITE, 0.45)))
        dd = 2.4 * (1 + (level - 1) * 0.03)
        domeY = y + 0.55
        add(True, "Ball", (dd, dd, dd), cf(0, domeY, 0), body(color), "Glass", 0.2)
        y = domeY + dd / 2
        if level >= 2:
            add(True, "Block", (0.55 * w, 1.5 * g, 0.55 * w), cf(0, y - 0.3 + 0.75 * g, 0) * DIAG, body(C["ice"]), "Ice")
            y += 1.5 * g - 0.3
        d = 0.75 + 0.04 * level
        dropY = y + d / 2 + 0.05
        add(True, "Ball", (d, d, d), cf(0, dropY, 0), accent(C["drop"]), glow)
        top = dropY + d / 2
        muzzle = dropY
        set_head("Wedge", (0.35, 0.3, 0.7), cf(0, 0, -(d / 2 + 0.25)), body(C["ice"]), "Ice")
        sh = 1.0 + 0.04 * level
        if level >= 3:
            for a in (math.pi / 4, math.pi * 5 / 4):
                add(False, "Block", (0.35, sh, 0.35), outward(a, 1.25 * w, PLINTH_H + 0.55 + sh / 2 - 0.1, 0.3), body(C["ice"]), "Ice")
        if level >= 4:
            add(True, "Cylinder", (0.14, 3.5 * w, 3.5 * w), cf(0, domeY, 0) * UPRIGHT, accent(C["drop"]), "SmoothPlastic", 0.35)
        sp = 1.6 * g
        if level >= 5:
            for a in (0, math.pi):
                add(False, "Block", (0.45, sp, 0.45), outward(a, 1.4 * w, PLINTH_H + 0.45 + sp / 2, 0.12), body(C["ice"]), "Ice")
        if level >= 7:
            for a in (math.pi * 3 / 4, -math.pi / 4):
                add(False, "Block", (0.35, sh, 0.35), outward(a, 1.25 * w, PLINTH_H + 0.55 + sh / 2 - 0.1, 0.3), body(C["ice"]), "Ice")
        if level >= 8:
            for a in (math.pi / 2, -math.pi / 2):
                add(False, "Block", (0.45, sp, 0.45), outward(a, 1.4 * w, PLINTH_H + 0.45 + sp / 2, 0.12), body(C["ice"]), "Ice")
        if level >= 10:
            add(False, "Cylinder", (0.1, d + 0.7, d + 0.7), cf(0, dropY, 0) * UPRIGHT, accent(C["drop"]), "Neon", 0.2)
    elif element == "Earth":
        add(True, "Block", (3.0 * w, 1.0, 3.0 * w), cf(0, y + 0.5, 0), body(C["stone"]), "Slate")
        baseTop = y + 1.0
        bh = 0.9 * g
        add(True, "Block", (2.2 * w, bh, 2.2 * w), cf(0, baseTop + bh / 2, 0) * angles(0, 0.12, 0), body(C["stoneDark"]), "Slate")
        bodyTop = baseTop + bh
        ch = 2.0 * g
        crystalY = bodyTop + ch / 2 - 0.2
        add(True, "Block", (0.95 * w, ch, 0.95 * w), cf(0, crystalY, 0) * DIAG, accent(color), glow)
        top = crystalY + ch / 2
        muzzle = crystalY + ch * 0.25
        set_head("Block", (0.3, 0.3, 0.9), cf(0, 0, -(0.67 * w + 0.4)) * angles(0, 0, math.pi / 4), accent(C["gem"]), glow)
        if level >= 2:
            add(True, "Block", (0.55, 1.1 * g, 0.55), cf(0.75, bodyTop + 0.4, 0.3) * DIAG * angles(0, 0, math.radians(-20)), body(lerp(color, WHITE, 0.2)))
        if level >= 3:
            for sx in (-1, 1):
                add(False, "Block", (0.8, 0.7, 0.8), cf(sx * 1.1 * w, baseTop + 0.25, 1.1 * w) * angles(0, 0.4 * sx, 0), body(C["rock"]), "Slate")
        if level >= 4:
            add(True, "Block", (2.6 * w, 0.3, 2.6 * w), cf(0, bodyTop - 0.05, 0) * DIAG, body(lerp(C["stone"], WHITE, 0.15)), "Slate")
        oh = 1.4 * g
        if level >= 5:
            for a in (math.pi / 4, math.pi * 5 / 4):
                add(False, "Block", (0.5, oh, 0.5), outward(a, 1.05 * w, bodyTop + oh / 2 - 0.1, 0.35), body(lerp(color, WHITE, 0.1)))
        if level >= 7:
            for sx in (-1, 1):
                add(False, "Block", (0.8, 0.7, 0.8), cf(sx * 1.1 * w, baseTop + 0.25, -1.1 * w) * angles(0, -0.4 * sx, 0), body(C["rock"]), "Slate")
        if level >= 8:
            for a in (math.pi * 3 / 4, -math.pi / 4):
                add(False, "Block", (0.5, oh, 0.5), outward(a, 1.05 * w, bodyTop + oh / 2 - 0.1, 0.35), body(lerp(color, WHITE, 0.1)))
        if level >= 10:
            gemY = top + 0.6
            add(False, "Block", (0.55, 0.75, 0.55), cf(0, gemY, 0) * DIAG, accent(C["gem"]), "Neon")
            top += 0.95
    else:
        r = 1.3 * w
        centreY = y + 1.0 + r + 0.12 * (level - 1)
        centre = cf(0, centreY, 0)
        ringCol = body(lerp(C["airRing"], C["airCore"], 0.5) if level >= 9 else C["airRing"])
        if low:
            add(True, "Cylinder", (0.35, 2 * r + 0.4, 2 * r + 0.4), centre * FACE_Z, ringCol)
        else:
            thick = 0.5 if level >= 9 else 0.42
            ringMat = "Neon" if level >= 10 else "SmoothPlastic"
            for i in range(6):
                a = i * math.pi / 3
                add(False, "Block", (r * 1.25, thick, thick), centre * cf(math.cos(a) * r, math.sin(a) * r, 0) * angles(0, 0, a + math.pi / 2), ringCol, ringMat)
        d = 0.75 + 0.03 * level
        add(True, "Ball", (d, d, d), centre, accent(C["airCore"]), glow)
        top = centreY + r + 0.25
        muzzle = centreY
        set_head("Block", (0.14, 0.14, 0.6), cf(0, 0, -(d / 2 + 0.3)), accent(C["spark"]), glow)
        if level >= 2:
            ln = centreY - r - 0.15 - y
            add(True, "Cylinder", (ln, 0.35, 0.35), cf(0, y + ln / 2, 0) * UPRIGHT, body(C["steel"]))
        if level >= 3:
            for a in (0, math.pi):
                add(False, "Ball", (0.4, 0.4, 0.4), centre * cf(math.cos(a) * (r + 0.05), math.sin(a) * (r + 0.05), 0), accent(C["spark"]), glow)
        if level >= 4:
            add(True, "Cylinder", (0.1, 2.3 * w, 2.3 * w), centre * UPRIGHT, accent(C["airCore"]), "SmoothPlastic", 0.45)
        if level >= 5:
            ph = 2.0 * g
            for sx in (-1, 1):
                add(False, "Cylinder", (ph, 0.25, 0.25), cf(sx * 1.45, y + ph / 2, -1.2) * UPRIGHT,
                    accent(C["spark"]) if level >= 8 else body(C["steel"]), "Neon" if level >= 8 else "SmoothPlastic")
        if level >= 7:
            add(False, "Ball", (0.45, 0.45, 0.45), centre * cf(0, r + 0.15, 0), accent(C["spark"]), glow)
    return out, top, muzzle, head


def old_model(element, level, low):
    pieces, top, muzzle, head = old_geometry(element, level, low)
    plinth = P("Block", (3.6, 0.8, 3.6), cf(0, 0.4, 0), plinth_col(element, tier_of(level)))
    parts = [plinth] + pieces
    if head:
        parts.append(dict(head, cf=cf(0, muzzle, 0) * AIM_DEFAULT * head["cf"]))
    return parts, top


# ===== NEW geometry (mirror of TowerModels.geometry) ===========================================

FOOT_H, FOOT_W = 0.3, 3.7
PLINTH_W, PLINTH_H = 3.3, 0.6
BASE_TOP = FOOT_H + PLINTH_H
PIVOT_Y = FOOT_H + PLINTH_H / 2

NEW_SILVER = rgb(220, 230, 245)
NEW_GOLD = rgb(255, 200, 40)


def new_plinth_col(el, tier):  # TowerModels PLINTH_COL (tier III is Metal in high quality)
    c = rgb(60, 200, 255) if el == "Air" else el_color(el)  # Air's own colour is too pale for a tier-I cap
    return [lerp(c, WHITE, 0.5), lerp(NEW_SILVER, c, 0.08), NEW_GOLD][tier - 1]


C = dict(
    # Fire
    brazier=rgb(232, 70, 44), rim=rgb(255, 200, 90), spire=rgb(255, 110, 40), upper=rgb(255, 150, 40),
    tongue=rgb(255, 140, 30), ember=rgb(255, 190, 40), fireCore=rgb(255, 214, 90),
    gold=rgb(255, 200, 40),
    # Water
    basin=rgb(190, 222, 252), lip=rgb(245, 250, 255), heart=rgb(40, 140, 255), dome=rgb(120, 190, 255),
    ice=rgb(170, 225, 255), drop=rgb(120, 220, 255), halo=rgb(120, 220, 255),
    # Earth
    block=rgb(140, 90, 55), slab=rgb(200, 150, 90), crystal=rgb(90, 200, 70), tip=rgb(190, 255, 120),
    side=rgb(120, 215, 80), outer=rgb(110, 215, 80), boulder=rgb(215, 165, 95), gem=rgb(190, 255, 120),
    # Air
    ring=rgb(245, 250, 255), ringNeon=rgb(90, 220, 255), airCore=rgb(60, 200, 255), pylon=rgb(60, 170, 240),
    spark=rgb(255, 230, 70), wing=rgb(60, 200, 255),
)
FOOT = {  # colour, material (high quality) per element
    "Fire": (rgb(150, 70, 50), "Slate"),
    "Water": (rgb(150, 200, 245), "SmoothPlastic"),
    "Earth": (rgb(85, 130, 55), "SmoothPlastic"),
    "Air": (rgb(150, 205, 240), "SmoothPlastic"),
}


def new_geometry(element, level, low):
    t = tint_of(element, level)
    # height growth: +4 % per level plus a +10 % jump at the L5 milestone
    g = 1 + (level - 1) * 0.04 + (0.1 if level >= 5 else 0)
    w = 1 + (level - 1) * 0.02  # width growth
    glow = "Neon" if t >= 0.5 else "SmoothPlastic"
    out = []

    def add(keep, shape, size, c, col, mat=None, alpha=0.0):
        if low and not keep:
            return None
        m = mat or "SmoothPlastic"
        if low and m != "Neon":
            m = "SmoothPlastic"
        p = P(shape, size, c, col, m, 0 if low else alpha)
        out.append(p)
        return p

    # Saturation stays; only a slight brightening with level (no pastel lerp).
    body = lambda c: lerp(c, WHITE, t * 0.08)
    accent = lambda c: lerp(c, WHITE, t * 0.1)
    y = BASE_TOP
    top = y
    muzzle = y
    head = None
    hs = 1 + (level - 1) * 0.04

    def set_head(shape, size, c, col, mat):
        nonlocal head
        if not low:
            head = P(shape, tuple(s * hs for s in size), c, col, mat)
            head["tip"] = -c.p[2] + size[2] * hs / 2

    fcol, fmat = FOOT[element]
    add(True, "Block", (FOOT_W, FOOT_H, FOOT_W), cf(0, FOOT_H / 2, 0), fcol, fmat)

    if element == "Fire":
        add(True, "Block", (2.5, 0.55, 2.5), cf(0, y + 0.275, 0) * DIAG, body(C["brazier"]))
        add(False, "Block", (2.0, 0.3, 2.0), cf(0, y + 0.7, 0) * DIAG, body(C["rim"]))
        braz = y + 0.55
        baseTop = y + 0.85
        y = baseTop
        add(True, "Block", (1.5 * w, 1.5 * g, 1.5 * w), cf(0, y + 0.75 * g, 0) * DIAG, body(C["spire"]))
        y += 1.5 * g
        upY = y
        add(True, "Block", (0.95 * w, 1.1 * g, 0.95 * w), cf(0, y + 0.55 * g, 0) * DIAG, body(C["upper"]))
        y += 1.1 * g
        d = 0.85 + 0.05 * level
        coreY = y + d / 2 + 0.02
        add(True, "Ball", (d, d, d), cf(0, coreY, 0), accent(C["fireCore"]), "Neon")
        top = coreY + d / 2
        muzzle = coreY
        set_head("Wedge", (0.45, 0.4, 0.8), cf(0, -d * 0.2, -(d / 2 + 0.3)), accent(C["ember"]), glow)
        if level >= 2:  # red collar around the spire
            add(False, "Cylinder", (0.35, 2.1 * w, 2.1 * w), cf(0, baseTop + 0.6 * g, 0) * UPRIGHT, body(C["brazier"]))
        eh = 0.75 + 0.03 * level
        if level >= 3:
            for a in (0, math.pi):
                add(False, "Block", (0.5, eh, 0.5), outward(a, 1.35, braz + eh / 2, 0.15) * DIAG, accent(C["ember"]), glow)
        if level >= 4:
            for a in (math.pi / 2, -math.pi / 2):
                add(False, "Block", (0.5, eh, 0.5), outward(a, 1.35, braz + eh / 2, 0.15) * DIAG, accent(C["ember"]), glow)
        if level >= 5:  # MILESTONE: four wide flame tongues (Neon crown at L10)
            tl = 1.3 * g
            for k in range(4):
                a = math.pi / 4 + k * math.pi / 2
                add(False, "Block", (0.45, tl, 0.45), outward(a, 0.62 * w, upY + 0.1 + tl / 2, 0.52) * DIAG,
                    accent(C["tongue"]), "Neon" if level >= 10 else "SmoothPlastic")
        if level >= 7:  # gold band where the tongues start
            add(False, "Cylinder", (0.3, 1.6 * w, 1.6 * w), cf(0, upY + 0.15, 0) * UPRIGHT, C["gold"], "Metal")
        if level >= 10:  # MILESTONE: big Neon flame tip
            tipY = top + 0.4
            add(False, "Block", (0.55, 1.0, 0.55), cf(0, tipY, 0) * DIAG, accent(C["fireCore"]), "Neon")
            top += 0.9
    elif element == "Water":
        add(True, "Cylinder", (0.5, 3.1, 3.1), cf(0, y + 0.25, 0) * UPRIGHT, body(C["basin"]))
        add(False, "Cylinder", (0.25, 3.4, 3.4), cf(0, y + 0.5, 0) * UPRIGHT, body(C["lip"]))
        dd = 2.3 * (1 + (level - 1) * 0.03)
        domeY = y + 0.5
        hd = dd * 0.72
        add(False, "Ball", (hd, hd, hd), cf(0, domeY + 0.1, 0), body(C["heart"]))
        add(True, "Ball", (dd, dd, dd), cf(0, domeY, 0), body(C["dome"]), "Glass", 0.35)
        y = domeY + dd / 2
        spMid = y
        if level >= 2:
            spMid = y - 0.3 + 0.75 * g
            add(True, "Block", (0.6 * w, 1.5 * g, 0.6 * w), cf(0, spMid, 0) * DIAG, body(C["ice"]), "Ice")
            y += 1.5 * g - 0.3
        d = 0.8 + 0.04 * level
        dropY = y + d / 2 + 0.05
        add(True, "Ball", (d, d, d), cf(0, dropY, 0), accent(C["drop"]), glow)
        top = dropY + d / 2
        muzzle = dropY
        set_head("Wedge", (0.35, 0.3, 0.7), cf(0, 0, -(d / 2 + 0.25)), body(C["ice"]), "Ice")
        sh = 1.1 + 0.04 * level
        shY = BASE_TOP + 0.5 + sh / 2 - 0.1
        if level >= 3:  # two ice shards (back-left / back-right, between the L5 spires)
            for a in (math.pi / 6, math.pi * 5 / 6):
                add(False, "Block", (0.55, sh, 0.55), outward(a, 1.3, shY, 0.3), body(C["ice"]), "Ice")
        if level >= 4:  # flowing ring around the dome's equator
            rd = 3.2 + 0.04 * (level - 4)
            add(False, "Cylinder", (0.2, rd, rd), cf(0, domeY + 0.1, 0) * UPRIGHT, accent(C["drop"]), "SmoothPlastic", 0.3)
        sp = 1.9 * g
        if level >= 5:  # MILESTONE: three thick ice spires (back, front-left, front-right)
            for a in (math.pi / 2, math.pi * 7 / 6, -math.pi / 6):
                add(False, "Block", (0.7, sp, 0.7), outward(a, 1.15, BASE_TOP + 0.4 + sp / 2, 0.1), body(C["ice"]), "Ice")
        if level >= 7:  # third shard (front) and an ice collar on the spire
            add(False, "Block", (0.55, sh, 0.55), outward(-math.pi / 2, 1.3, shY, 0.3), body(C["ice"]), "Ice")
            add(False, "Cylinder", (0.3, 1.2, 1.2), cf(0, spMid, 0) * UPRIGHT, body(C["ice"]), "Ice")
        if level >= 10:  # MILESTONE: big flat Neon halo above the drop (bobs with it)
            haloY = dropY + d / 2 + 0.35
            add(False, "Cylinder", (0.15, 2.4, 2.4), cf(0, haloY, 0) * UPRIGHT, accent(C["halo"]), "Neon", 0.25)
            top = haloY + 0.1
    elif element == "Earth":
        bh = 0.95 * g
        add(True, "Block", (2.3, bh, 2.3), cf(0, y + bh / 2, 0) * angles(0, 0.12, 0), body(C["block"]))
        bodyTop = y + bh
        add(True, "Block", (2.6, 0.35, 2.6), cf(0, bodyTop + 0.12, 0), body(C["slab"]))
        slabTop = bodyTop + 0.3
        ch = 2.0 * g
        crystalY = slabTop + ch / 2 - 0.15
        add(True, "Block", (1.0 * w, ch, 1.0 * w), cf(0, crystalY, 0) * DIAG, body(C["crystal"]))
        add(False, "Block", (0.6 * w, 0.55, 0.6 * w), cf(0, crystalY + ch / 2 + 0.22, 0) * DIAG, accent(C["tip"]), glow)
        top = crystalY + ch / 2 + 0.5
        muzzle = crystalY + ch * 0.25
        set_head("Block", (0.3, 0.3, 0.9), cf(0, 0, -(0.67 * w + 0.4)) * angles(0, 0, math.pi / 4), accent(C["tip"]), glow)
        add(True, "Block", (0.6, 1.1 * g, 0.6), cf(0.8, slabTop + 0.35 * g, 0.32) * DIAG * angles(0, 0, math.radians(-20)), body(C["side"]))
        if level >= 2:
            add(False, "Block", (0.5, 0.9 * g, 0.5), cf(-0.74, slabTop + 0.27 * g, -0.4) * DIAG * angles(0, 0, math.radians(22)), body(C["side"]))
        if level >= 3:
            for sx in (-1, 1):
                add(False, "Ball", (0.85, 0.85, 0.85), cf(sx * 1.3, BASE_TOP + 0.22, 1.15), body(C["boulder"]))
        if level >= 4:
            for sx in (-1, 1):
                add(False, "Ball", (0.8, 0.8, 0.8), cf(sx * 1.3, BASE_TOP + 0.2, -1.3), body(C["boulder"]))
        oh = 1.5 * g
        if level >= 5:  # MILESTONE: crystal crown - four big outer crystals on the diagonals
            for k in range(4):
                a = math.pi / 4 + k * math.pi / 2
                add(False, "Block", (0.6, oh, 0.6), outward(a, 1.0, slabTop + oh / 2 - 0.1, 0.38) * DIAG, body(C["outer"]))
        if level >= 7:  # gold band at the crystal's foot
            add(False, "Cylinder", (0.3, 1.6 * w, 1.6 * w), cf(0, slabTop + 0.15, 0) * UPRIGHT, C["gold"], "Metal")
        if level >= 10:  # MILESTONE: big floating Neon gem
            gemY = top + 0.65
            add(False, "Block", (0.8, 1.1, 0.8), cf(0, gemY, 0) * DIAG, accent(C["gem"]), "Neon")
            top = gemY + 0.55
    else:  # Air
        r = 1.25 * w
        centreY = y + 0.9 + r + 0.1 * (level - 1) + (0.3 if level >= 5 else 0)
        centre = cf(0, centreY, 0)
        ringCol = accent(C["ringNeon"]) if level >= 10 else body(C["ring"])
        if low:
            add(True, "Cylinder", (0.35, 2 * r + 0.4, 2 * r + 0.4), centre * FACE_Z, ringCol)
        else:
            thick = 0.56 if level >= 9 else 0.5
            ringMat = "Neon" if level >= 10 else "Marble"
            for i in range(6):
                a = i * math.pi / 3
                add(False, "Block", (r * 1.25, thick, thick), centre * cf(math.cos(a) * r, math.sin(a) * r, 0) * angles(0, 0, a + math.pi / 2), ringCol, ringMat)
        d = 0.9 + 0.03 * level
        add(True, "Ball", (d, d, d), centre, accent(C["airCore"]), glow)
        top = centreY + r + 0.28
        muzzle = centreY
        set_head("Block", (0.14, 0.14, 0.45), cf(0, 0, -(d / 2 + 0.2)), accent(C["spark"]), glow)
        ln = centreY - r - 0.15 - y
        add(True, "Cylinder", (ln, 0.5, 0.5), cf(0, y + ln / 2, 0) * UPRIGHT, body(C["pylon"]))
        if level >= 2:  # round hub where the pylon meets the plinth
            add(False, "Ball", (1.2, 1.2, 1.2), cf(0, y + 0.05, 0), body(C["pylon"]))
        if level >= 3:  # sparks riding on the ring (turn with it)
            for a in (0, math.pi):
                add(False, "Ball", (0.5, 0.5, 0.5), centre * cf(math.cos(a) * (r + 0.05), math.sin(a) * (r + 0.05), 0), accent(C["spark"]), glow)
        if level >= 4:  # yellow knob on the pylon under the ring
            add(True, "Ball", (0.7, 0.7, 0.7), cf(0, centreY - r - 0.2, 0), accent(C["spark"]), glow)
        if level >= 5:  # MILESTONE: two big swept wings behind the ring
            for sx in (-1, 1):
                add(False, "Wedge", (0.5, 2.0, 1.2), cf(sx * 1.0, centreY + 0.35, -1.0) * angles(0, 0, -sx * 0.45), body(C["wing"]))
        if level >= 7:
            add(False, "Ball", (0.55, 0.55, 0.55), centre * cf(0, r + 0.15, 0), accent(C["spark"]), glow)
    return out, top, muzzle, head


def new_model(element, level, low):
    pieces, top, muzzle, head = new_geometry(element, level, low)
    plinth = P("Block", (PLINTH_W, PLINTH_H, PLINTH_W), cf(0, PIVOT_Y, 0), new_plinth_col(element, tier_of(level)))
    parts = [plinth] + pieces
    if head:
        parts.append(dict(head, cf=cf(0, muzzle, 0) * AIM_DEFAULT * head["cf"]))
    return parts, top


# ===== meshes ================================================================================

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


def _ball(dm, n=14, m=9):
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


def _cyl(length, dm, n=20):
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


def mesh(part):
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
    c = part["cf"]
    return (c.r @ v.T).T + c.p, f


def extents(parts):
    xs, zs, ys = [], [], []
    for p in parts:
        v, _ = mesh(p)
        xs.append(np.abs(v[:, 0]).max())
        zs.append(np.abs(v[:, 2]).max())
        ys.append(v[:, 1].max())
    return max(xs), max(zs), max(ys)


def head_reach(element, level, variant):
    """Largest horizontal distance of the head from the axis over all aim directions."""
    geo = new_geometry if variant == "new" else old_geometry
    _, _, muzzle, head = geo(element, level, False)
    if not head:
        return 0
    v, _ = mesh(dict(head, cf=head["cf"]))
    return float(np.sqrt(v[:, 0] ** 2 + v[:, 2] ** 2).max())


# ===== render ================================================================================

LIGHT = np.array([0.35, 1.0, 0.55])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def faces_for(parts):
    polys, cols = [], []
    for p in parts:
        v, f = mesh(p)
        base = np.array(p["color"])
        mat = p["mat"]
        alpha = 1 - p["alpha"]
        if mat == "Glass":
            alpha = min(alpha, 0.55)
        elif mat == "Ice":
            alpha = min(alpha, 0.92)
        for face in f:
            pts = v[face]
            n = np.cross(pts[1] - pts[0], pts[2] - pts[0])
            ln = np.linalg.norm(n)
            if ln < 1e-9 and len(pts) > 3:
                n = np.cross(pts[2] - pts[0], pts[3] - pts[0])
                ln = np.linalg.norm(n)
            n = n / ln if ln > 1e-9 else np.array([0, 1, 0])
            if np.dot(n, pts.mean(0) - p["cf"].p) < 0:
                n = -n
            if mat == "Neon":
                col = np.clip(base * 0.75 + 0.3, 0, 1)
            else:
                col = np.clip(base * (0.58 + 0.42 * max(0.0, float(np.dot(n, LIGHT)))), 0, 1)
            # Roblox (x, y, z) -> plot (x, -z, y): up is the plot's z, the camera side (+Z) is -y.
            polys.append([(q[0], -q[2], q[1]) for q in pts])
            cols.append((*col, alpha))
    return polys, cols


def render(variant, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    build = new_model if variant == "new" else old_model
    levels = (1, 5, 10)
    fig = plt.figure(figsize=(16, 13.6), facecolor=(0.93, 0.96, 0.9))
    title = "AFTER (D-GFX-V1)" if variant == "new" else "BEFORE (git b54cccf)"
    fig.suptitle(f"Elementals TD tower models - {title} - design preview, not the game renderer",
                 fontsize=16, fontweight="bold", y=0.985)
    for row, level in enumerate(levels):
        for col, el in enumerate(ELEMENTS):
            ax = fig.add_subplot(3, 4, row * 4 + col + 1, projection="3d", proj_type="ortho")
            ax.set_facecolor((0.93, 0.96, 0.9))
            parts, top = build(el, level, False)
            low_parts, _ = build(el, level, True)
            # board cell (4 x 4 studs) under the tower
            cell = [[(-2, -2, -0.02), (2, -2, -0.02), (2, 2, -0.02), (-2, 2, -0.02)]]
            ax.add_collection3d(Poly3DCollection(cell, facecolors=[(0.55, 0.78, 0.45, 1)], edgecolors=[(0.35, 0.55, 0.3, 1)], linewidths=0.8))
            polys, cols = faces_for(parts)
            pc = Poly3DCollection(polys, facecolors=cols, edgecolors=(0, 0, 0, 0.18), linewidths=0.25)
            ax.add_collection3d(pc)
            ax.set_xlim(-2.6, 2.6)
            ax.set_ylim(-2.6, 2.6)
            ax.set_zlim(0, 9.8)
            ax.set_box_aspect((5.2, 5.2, 9.8), zoom=1.25)
            ax.view_init(elev=35, azim=-90)
            ax.set_axis_off()
            ax.set_title(f"{el}  L{level}   high {len(parts)} / low {len(low_parts)} parts   top {top:.1f}", fontsize=11)
    fig.text(0.5, 0.008, "Camera from the +Z (camera) side, orthographic, tilted for a readable side view; the game camera "
             "looks down ~60 deg from ~105 studs. Green square = one 4 x 4 board cell. Neon drawn bright, Glass/Ice see-through.",
             ha="center", fontsize=10)
    plt.subplots_adjust(left=0.01, right=0.99, top=0.95, bottom=0.03, wspace=0.0, hspace=0.08)
    fig.savefig(path, dpi=100)
    plt.close(fig)
    print("wrote", path)


def render_top(path):
    """Game-like view: several towers on a row of cells, seen from ~60 deg like the default camera."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    fig = plt.figure(figsize=(16, 7.6), facecolor=(0.93, 0.96, 0.9))
    fig.suptitle("Game-camera view (~60 deg down): rows L1 / L5 / L10, columns Fire Water Earth Air - "
                 "left BEFORE, right AFTER (design preview)", fontsize=14, fontweight="bold")
    for k, (variant, build) in enumerate((("old", old_model), ("new", new_model))):
        ax = fig.add_subplot(1, 2, k + 1, projection="3d", proj_type="ortho")
        ax.set_facecolor((0.93, 0.96, 0.9))
        polys, cols = [], []
        for row, level in enumerate((10, 5, 1)):
            for col, el in enumerate(ELEMENTS):
                ox, oz = (col - 1.5) * 4, (row - 1) * 4
                cell = [(ox - 2, -(oz - 2), 0), (ox + 2, -(oz - 2), 0), (ox + 2, -(oz + 2), 0), (ox - 2, -(oz + 2), 0)]
                polys.append(cell)
                cols.append((0.55, 0.78, 0.45, 1) if (row + col) % 2 == 0 else (0.6, 0.82, 0.5, 1))
                parts, _ = build(el, level, False)
                moved = [dict(p, cf=cf(ox, 0, oz) * p["cf"]) for p in parts]
                pp, cc = faces_for(moved)
                polys += pp
                cols += cc
        ax.add_collection3d(Poly3DCollection(polys, facecolors=cols, edgecolors=(0, 0, 0, 0.15), linewidths=0.2))
        ax.set_xlim(-8, 8)
        ax.set_ylim(-6.5, 6.5)
        ax.set_zlim(0, 10)
        ax.set_box_aspect((16, 13, 10), zoom=1.2)
        ax.view_init(elev=58, azim=-90)
        ax.set_axis_off()
        ax.set_title("BEFORE" if variant == "old" else "AFTER", fontsize=13)
    plt.subplots_adjust(left=0.0, right=1.0, top=0.92, bottom=0.0, wspace=0.0)
    fig.savefig(path, dpi=100)
    plt.close(fig)
    print("wrote", path)


def table():
    print("Part counts (plinth + pieces + head) high/low, top height, max |x| / |z| (head at rest), head reach")
    for variant, build in (("old", old_model), ("new", new_model)):
        print(f"== {variant}")
        for el in ELEMENTS:
            cells = []
            for level in range(1, 11):
                hi, top = build(el, level, False)
                lo, _ = build(el, level, True)
                cells.append(f"{len(hi)}/{len(lo)}")
            print(f"  {el:6s} " + " ".join(f"{c:>6s}" for c in cells))
        for el in ELEMENTS:
            hi, top = build(el, 10, False)
            ex, ez, ey = extents(hi)
            mx = 0
            for level in range(1, 11):
                p, _ = build(el, level, False)
                mx = max(mx, *extents(p)[:2])
            print(f"  {el:6s} L10 top {top:.2f} max part y {ey:.2f}; widest |x|/|z| over all levels {mx:.2f}; "
                  f"head reach L10 {head_reach(el, 10, variant):.2f}")


if __name__ == "__main__":
    table()
    if "--counts" not in sys.argv:
        os.makedirs(OUT_DIR, exist_ok=True)
        render("old", os.path.join(OUT_DIR, "towers_before.png"))
        render("new", os.path.join(OUT_DIR, "towers_after.png"))
        render_top(os.path.join(OUT_DIR, "towers_camera.png"))
