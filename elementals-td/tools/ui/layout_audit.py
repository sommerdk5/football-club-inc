#!/usr/bin/env python3
"""Static UI layout audit for Elementals TD (stdlib only, no Roblox needed).

Re-implements, in Python, the layout arithmetic of the client UI controllers
(src/client/Controllers/*.luau) and evaluates it for a matrix of devices: PC monitors, iPads,
Android tablets, iPhones and Android phones (logical resolution, safe-area insets, Roblox top bar).
For each device and each "what can be on screen at the same time" scenario it reports:

  * overlaps between elements that can be visible together, with which one is drawn on top
    (DisplayOrder, then creation order inside a ScreenGui with ZIndexBehavior.Sibling);
  * elements that leave the safe area (clipped), and panels whose scrolling list is too short;
  * text under the minimum readable size (real px = design px * UIScale);
  * touch targets under 44 real px.

MODELLED vs CONFIRMED
  Every number comes from the Luau code (constants are re-read from the source files where a regex
  finds them; the "constants" table in the output says which were found) or from the device table
  below. Nothing here was measured in Roblox. Roblox-side facts that are MODELLED, not confirmed:
    - Camera.ViewportSize is in logical points on iOS / density-independent px on Android
      (so an iPad 10th gen reports about 1180x820 in landscape).
    - The Roblox top bar inset (GuiService:GetGuiInset / CoreUISafeInsets) is 58 px (2024+ top bar);
      use --topbar 36 for the legacy bar.
    - CoreUISafeInsets = top bar + the device safe area (notch / home indicator), with landscape
      insets as listed in DEVICES.
    - The TextChatService window's AbsoluteSize is unreadable or equals the code's fallback
      (430x260 real px, Ui.luau CHAT_FALLBACK); --chat 0 models chat disabled / moved.
    - On touch devices the Roblox chat window and player list are closed overlays by default
      (opened from the top bar), on PC both are open.
    - Text widths are estimated (GothamBold ~0.58 em per character, emoji ~1.1 em).
  The scenarios are a model of which panels can be open together, taken from the visibility rules
  in the code (Hud.layoutDock / showPanel, TowerMenu.refreshBar / refreshPanel, ...).

Usage:
  python3 tools/ui/layout_audit.py                 # full report (markdown)
  python3 tools/ui/layout_audit.py --device ipad   # only devices whose name contains "ipad"
  python3 tools/ui/layout_audit.py --summary       # one line per device + the worst findings
  python3 tools/ui/layout_audit.py --json          # machine-readable findings
  options: --topbar N  --chat 0|fallback  --min-text N (default 11)  --min-tap N (default 44)
"""
from __future__ import annotations

import argparse
import json
import math
import pathlib
import re
import sys
from dataclasses import dataclass, field

ROOT = pathlib.Path(__file__).resolve().parents[2]
CTRL = ROOT / "src" / "client" / "Controllers"

# ============================================================================================
# Source constants (re-read from the Luau files so the audit follows code changes)
# ============================================================================================

CONSTS: dict[str, tuple[float, str]] = {}  # name -> (value, "file:line" or "default")


REV: str | None = None  # git revision to audit instead of the working tree (--rev)
_CACHE: dict[str, list[str]] = {}


def _src(name: str) -> list[str]:
    if name in _CACHE:
        return _CACHE[name]
    lines: list[str] = []
    if REV:
        import subprocess

        rel = (CTRL / name).relative_to(ROOT).as_posix()
        try:
            txt = subprocess.run(["git", "-C", str(ROOT), "show", f"{REV}:./{rel}"], capture_output=True, text=True, check=True).stdout
            lines = txt.splitlines()
        except (OSError, subprocess.CalledProcessError):
            lines = []
    else:
        try:
            lines = (CTRL / name).read_text(encoding="utf-8").splitlines()
        except OSError:
            lines = []
    _CACHE[name] = lines
    return lines


def const(key: str, file: str, pattern: str, default: float, group: int = 1) -> float:
    rx = re.compile(pattern)
    for i, line in enumerate(_src(file), 1):
        m = rx.search(line)
        if m:
            v = float(m.group(group))
            CONSTS[key] = (v, f"{file}:{i}")
            return v
    CONSTS[key] = (default, "default (pattern not found)")
    return default


def has(file: str, pattern: str) -> str | None:
    rx = re.compile(pattern)
    for i, line in enumerate(_src(file), 1):
        if rx.search(line):
            return f"{file}:{i}"
    return None


def gui_do(key: str, file: str, gui: str, default: float) -> float:
    """DisplayOrder of Ui.screen(gui, N) or Ui.screen(gui, Ui.Layer.x) (Ui.luau Layer table)."""
    for i, line in enumerate(_src(file), 1):
        m = re.search(rf'Ui\.screen\("{gui}",\s*(\d+)\)', line)
        if m:
            CONSTS[key] = (float(m.group(1)), f"{file}:{i}")
            return float(m.group(1))
        m = re.search(rf'Ui\.screen\("{gui}",\s*Ui\.Layer\.(\w+)\)', line)
        if m:
            layer = m.group(1)
            for j, ln in enumerate(_src("Ui.luau"), 1):
                m2 = re.match(rf"\s*{layer}\s*=\s*(\d+)", ln)
                if m2:
                    CONSTS[key] = (float(m2.group(1)), f"{file}:{i} -> Ui.luau:{j}")
                    return float(m2.group(1))
    CONSTS[key] = (default, "default (pattern not found)")
    return default


def load_consts() -> dict[str, float]:
    c: dict[str, float] = {}
    c["TAP"] = const("TAP", "Ui.luau", r"Ui\.TAP\s*=\s*(\d+)", 56)
    c["MIN_SCALE"] = const("MIN_SCALE", "Ui.luau", r"Ui\.MIN_SCALE\s*=\s*([\d.]+)", 0.8)
    c["MAX_SCALE"] = const("MAX_SCALE", "Ui.luau", r"Ui\.MAX_SCALE\s*=\s*([\d.]+)", 1.25)
    c["BASE_W"] = const("BASE_W", "Ui.luau", r"vp\.X\s*/\s*(\d+)\s*,\s*vp\.Y\s*/\s*\d+", 1280)
    c["BASE_H"] = const("BASE_H", "Ui.luau", r"vp\.X\s*/\s*\d+\s*,\s*vp\.Y\s*/\s*(\d+)", 760)
    c["COMPACT_Y"] = const("COMPACT_Y", "Ui.luau", r"compact\s*=\s*vp\.Y\s*<\s*(\d+)", 560)
    c["COMPACT_X"] = const("COMPACT_X", "Ui.luau", r"compact\s*=.*vp\.X\s*<\s*(\d+)", 900)
    c["PLAYER_LIST_RESERVE"] = const("PLAYER_LIST_RESERVE", "Ui.luau", r"PLAYER_LIST_RESERVE\s*=\s*(\d+)", 250)
    c["CHAT_W"] = const("CHAT_W", "Ui.luau", r"CHAT_FALLBACK\s*=\s*Vector2\.new\((\d+)", 430)
    c["CHAT_H"] = const("CHAT_H", "Ui.luau", r"CHAT_FALLBACK\s*=\s*Vector2\.new\(\d+,\s*(\d+)", 260)
    c["TOP_H"] = const("TOP_H", "Hud.luau", r"Hud\.TOP_H\s*=\s*(\d+)", 56)
    c["BOTTOM"] = const("BOTTOM", "Hud.luau", r"Hud\.BOTTOM\s*=\s*(\d+)", 128)
    c["COMPACT_BAR_W"] = const("COMPACT_BAR_W", "Hud.luau", r"COMPACT_BAR_W\s*=\s*(\d+)", 548)
    c["DRAWER_W"] = const("DRAWER_W", "Hud.luau", r"local w = math\.min\((\d+), L\.width \* [\d.]+\)", 340)
    c["DRAWER_FRAC"] = const("DRAWER_FRAC", "Hud.luau", r"local w = math\.min\(\d+, L\.width \* ([\d.]+)\)", 0.48)
    c["LEFT_DOCK_W"] = const("LEFT_DOCK_W", "Hud.luau", r"local w = (\d+)\s*$", 290)
    c["SHOP_W"] = const("SHOP_W", "Hud.luau", r"local sw = (\d+)", 340)
    c["PANEL_W"] = const("PANEL_W", "TowerMenu.luau", r"local PANEL_W = (\d+)", 420)
    c["CARD_W"] = const("CARD_W", "MonsterCard.luau", r"local W, H = (\d+), \d+", 420)
    c["CARD_H"] = const("CARD_H", "MonsterCard.luau", r"local W, H = \d+, (\d+)", 214)
    c["BOSS_W"] = const("BOSS_W", "BossBar.luau", r"^local W = (\d+)", 460)
    c["BOSS_H"] = const("BOSS_H", "BossBar.luau", r"^local H = (\d+)", 66)
    c["TIP_W"] = const("TIP_W", "Tutorial.luau", r"local CARD_W = (\d+)", 330)
    c["TIP_W_COMPACT"] = const("TIP_W_COMPACT", "Tutorial.luau", r"local CARD_W_COMPACT = (\d+)", 290)
    c["SET_W"] = const("SET_W", "Audio.luau", r"Size = UDim2\.fromOffset\((\d+), 262\)", 360)
    c["SET_Y"] = const("SET_Y", "Audio.luau", r"Position = UDim2\.new\(1, -16, 0, (\d+)\)", 72)
    c["RES_W"] = const("RES_W", "Results.luau", r"math\.min\((\d+), L\.width - 16\)", 760)
    c["RES_H"] = const("RES_H", "Results.luau", r"math\.min\((\d+), L\.height - 16\)", 580)
    c["SHOP_ROW"] = const("SHOP_ROW", "MonsterShop.luau", r"local ROW_H = (\d+)", 84)
    c["SHOP_ROW_C"] = const("SHOP_ROW_C", "MonsterShop.luau", r"local ROW_H_COMPACT = (\d+)", 68)
    c["OPP_ROW"] = const("OPP_ROW", "OpponentPanel.luau", r"local ROW_H = (\d+)", 66)
    # HUD info layer: a separate ScreenGui for HUD info above the panels (recommended fix).
    c["HUD_DO"] = gui_do("HUD_DO", "Hud.luau", "ETD_Hud", 2)
    c["BOSS_DO"] = gui_do("BOSS_DO", "BossBar.luau", "ETD_BossBar", 2)
    c["TOWER_DO"] = gui_do("TOWER_DO", "TowerMenu.luau", "ETD_TowerMenu", 3)
    c["CARD_DO"] = gui_do("CARD_DO", "MonsterCard.luau", "ETD_MonsterCard", 3)
    c["TIPS_DO"] = gui_do("TIPS_DO", "Tutorial.luau", "ETD_Tips", 4)
    c["POINTER_DO"] = gui_do("POINTER_DO", "InputController.luau", "ETD_Pointer", 5)
    c["RESULTS_DO"] = gui_do("RESULTS_DO", "Results.luau", "ETD_Results", 10)
    c["SETTINGS_DO"] = gui_do("SETTINGS_DO", "Audio.luau", "ETD_Settings", 20)
    return c


# ============================================================================================
# Devices (landscape; logical px / points). Insets = device safe area (l, t, r, b) excluding the
# Roblox top bar. All MODELLED from public device specs.
# ============================================================================================


@dataclass
class Device:
    name: str
    family: str  # pc | tablet | phone
    w: int
    h: int
    inset: tuple[int, int, int, int] = (0, 0, 0, 0)
    note: str = ""

    @property
    def touch(self) -> bool:
        return self.family != "pc"


DEVICES = [
    Device("PC 1920x1080", "pc", 1920, 1080),
    Device("PC 1366x768", "pc", 1366, 768),
    Device("PC 1280x720", "pc", 1280, 720),
    Device("PC 2560x1440", "pc", 2560, 1440),
    Device("PC ultrawide 3440x1440", "pc", 3440, 1440),
    Device("iPad 10th gen 1180x820", "tablet", 1180, 820, (0, 0, 0, 20), "home indicator 20"),
    Device("iPad mini 1133x744", "tablet", 1133, 744, (0, 0, 0, 20), "home indicator 20"),
    Device("iPad Pro 12.9 1366x1024", "tablet", 1366, 1024, (0, 0, 0, 20), "home indicator 20"),
    Device("Android tablet 1280x800", "tablet", 1280, 800),
    Device("Android tablet 1340x800", "tablet", 1340, 800),
    Device("iPhone SE 667x375", "phone", 667, 375),
    Device("iPhone 14/15 844x390", "phone", 844, 390, (47, 0, 47, 21), "notch 47 each side, home 21"),
    Device("iPhone Pro Max 932x430", "phone", 932, 430, (59, 0, 59, 21), "island 59 each side, home 21"),
    Device("Android phone 800x360", "phone", 800, 360),
    Device("Android phone 915x412", "phone", 915, 412, (32, 0, 0, 0), "punch-hole cutout 32 one side"),
]

# ============================================================================================
# Ui.layout model (Ui.luau computeLayout)
# ============================================================================================


@dataclass
class Layout:
    dev: Device
    s: float
    touch: bool
    compact: bool
    width: float
    height: float
    chatRight: int
    chatBottom: int
    playerListW: int
    klass: str  # layout class as decided by the CURRENT code (phone/tablet/desktop or compact/wide)


def compute_layout(d: Device, c: dict[str, float], topbar: int, chat_mode: str) -> Layout:
    touch = d.touch
    l, t, r, b = d.inset
    area_w = d.w - l - r
    area_h = d.h - topbar - t - b
    pc_s = min(max(min(d.w / c["BASE_W"], d.h / c["BASE_H"]), c["MIN_SCALE"]), c["MAX_SCALE"])
    if has("Ui.luau", r"local function classify"):
        # Responsive pass (Ui.luau classify / computeLayout): class from the safe area in real px.
        phone_short = const("PHONE_SHORT", "Ui.luau", r"PHONE_SHORT\s*=\s*(\d+)", 500)
        tw = const("TABLET_REF_W", "Ui.luau", r"area\.X\s*/\s*(\d+)\s*,\s*area\.Y\s*/\s*\d+", 1024)
        th = const("TABLET_REF_H", "Ui.luau", r"area\.X\s*/\s*\d+\s*,\s*area\.Y\s*/\s*(\d+)", 720)
        if min(area_w, area_h) < phone_short:
            klass = "phone"
        elif touch:
            klass = "tablet"
        else:
            klass = "desktop"
        s = pc_s
        if klass == "tablet":
            s = min(max(min(area_w / tw, area_h / th), c["MIN_SCALE"]), c["MAX_SCALE"])
        compact = klass == "phone"
        desktop = klass == "desktop"
        chat = (c["CHAT_W"], c["CHAT_H"]) if desktop and chat_mode == "fallback" else (0.0, 0.0)
        pl = math.ceil(c["PLAYER_LIST_RESERVE"] / s) if desktop else 0
    else:
        # Before the responsive pass (ad8fb5c): compact from the full viewport, PC reserves on tablets.
        s = pc_s
        compact = d.h < c["COMPACT_Y"] or d.w < c["COMPACT_X"]
        klass = "compact" if compact else "wide"
        chat = (c["CHAT_W"], c["CHAT_H"]) if not compact and chat_mode == "fallback" else (0.0, 0.0)
        pl = 0 if compact else math.ceil(c["PLAYER_LIST_RESERVE"] / s)
    return Layout(d, s, touch, compact, area_w / s, area_h / s, math.ceil(chat[0] / s), math.ceil(chat[1] / s), pl, klass)


# ============================================================================================
# Elements
# ============================================================================================

INFO_KEY = {"gold", "income", "lives", "wave", "timer"}


@dataclass
class El:
    name: str
    gui: str
    do: float  # DisplayOrder
    seq: int  # creation order inside the gui (Sibling ZIndex, equal ZIndex)
    kind: str  # info | control | panel | tip | toast | modal | core
    x: float
    y: float
    w: float
    h: float
    src: str = ""
    parent: str = ""

    @property
    def x2(self) -> float:
        return self.x + self.w

    @property
    def y2(self) -> float:
        return self.y + self.h


def text_w(text: str, size: float) -> float:
    w = 0.0
    for ch in text:
        w += size * (1.1 if ord(ch) > 0x2000 else 0.58)
    return w


# Gui creation order (init.client.luau ORDER): Audio(Settings) < Hud < Pointer < TowerMenu <
# MonsterCard < BossBar < Results < Lobby < Tips. Used only to break DisplayOrder ties (undefined
# in Roblox; reported as such).
GUI_CREATED = ["ETD_Settings", "ETD_Hud", "ETD_Pointer", "ETD_TowerMenu", "ETD_MonsterCard", "ETD_BossBar", "ETD_Results", "ETD_Lobby", "ETD_Tips"]


def hud_bar(L: Layout, c: dict[str, float]) -> tuple[list[El], dict]:
    """Hud.luau top bar: Ui.onLayout block (x, width), chips (left list) and buttons (right group)."""
    els: list[El] = []
    pl = L.playerListW
    x = L.chatRight + 8 if L.chatRight > 0 else 8
    bar_w = L.width - x - 8 - pl
    top_h = c["TOP_H"]
    use_short = L.compact or bar_w < 1000
    els.append(El("top bar", "ETD_Hud", c["HUD_DO"], 0, "panel", x, 6, bar_w, top_h, "Hud.luau:439-442,577-581"))
    inner_x, inner_w = x + 4, bar_w - 8
    # chips (Hud.luau:448-452, widths from the onLayout block :594)
    if L.compact:
        widths = {"gold": 66, "income": 66, "lives": 66, "wave": 66, "timer": 76}
    else:
        widths = {"gold": 84, "income": 100, "lives": 84, "wave": 84, "timer": 104}
    cx = inner_x
    for k in ["gold", "income", "lives", "wave", "timer"]:
        els.append(El(f"chip {k}", "ETD_Hud", c["HUD_DO"], 1, "info", cx, 10, widths[k], top_h - 8, "Hud.luau:445-452,592-595", "top bar"))
        cx += widths[k] + 4
    chips_w = cx - 4 - inner_x
    # buttons (Hud.luau:455-509), right-aligned AutomaticSize X group, gap 6, MinSize 48x48
    labels = [("Players", "👥"), ("Next wave", "🌊"), ("Attack", "👾"), ("My maze", "🏠"), ("", "")]
    bw = []
    for full, short in labels:
        t = short if use_short else full
        bw.append(max(top_h - 8, text_w(t, 15) + 24))
    total = sum(bw) + 6 * (len(bw) - 1)
    bx = inner_x + inner_w - total
    # One element for the whole right-anchored group (5 buttons, created after the chips).
    els.append(El("top-bar buttons (Players/Next wave/Attack/My maze/Settings)", "ETD_Hud", c["HUD_DO"], 2, "control", bx, 10, total, top_h - 8, "Hud.luau:455-509", "top bar"))
    info = {"bar_x": x, "bar_w": bar_w, "chips_w": chips_w, "buttons_w": total, "use_short": use_short,
            "fits": chips_w + total + 4 <= inner_w}
    return els, info


def docks(L: Layout, c: dict[str, float], vis: dict[str, bool]) -> tuple[list[El], dict]:
    """Hud.layoutDock."""
    els: list[El] = []
    top = 6 + c["TOP_H"] + 8
    bottom = c["BOTTOM"]
    avail = L.height - top - bottom
    centre = L.width / 2
    info: dict = {}
    # creation order of docks: MonsterShop, OpponentPanel, NextWavePanel (all after the Hud pills)
    seqs = {"shop": 20, "players": 21, "wave": 22}
    if L.compact:
        w = min(c["DRAWER_W"], L.width * c["DRAWER_FRAC"])
        left = L.width - 8 - w
        open_ = any(vis.get(n) for n in ("shop", "players", "wave"))
        tall = open_ and left - 16 >= c["COMPACT_BAR_W"]
        h = L.height - top - 8 if tall else avail
        for n in ("shop", "players", "wave"):
            if vis.get(n):
                els.append(El(f"dock {n} (drawer)", "ETD_Hud", c["HUD_DO"], seqs[n], "panel", left, top, w, h, "Hud.luau:88-110"))
        if tall:
            centre = left / 2
        info.update(drawer_w=w, drawer_h=h, tall=tall)
    else:
        lt = L.chatBottom + 8 if (L.chatRight > 0 and L.chatBottom > top) else top
        w = c["LEFT_DOCK_W"]
        left_avail = max(160, L.height - lt - bottom)
        players_h = math.floor(left_avail * 0.45)
        if vis.get("players"):
            els.append(El("dock players", "ETD_Hud", c["HUD_DO"], seqs["players"], "panel", 8, lt, w,
                          players_h if vis.get("wave") else left_avail, "Hud.luau:116-119"))
        if vis.get("wave"):
            y = lt + players_h + 8 if vis.get("players") else lt
            hh = left_avail - players_h - 8 if vis.get("players") else left_avail
            els.append(El("dock next wave", "ETD_Hud", c["HUD_DO"], seqs["wave"], "panel", 8, y, w, hh, "Hud.luau:120-124"))
        if vis.get("shop"):
            sw = c["SHOP_W"]
            els.append(El("dock shop", "ETD_Hud", c["HUD_DO"], seqs["shop"], "panel", L.width - 8 - L.playerListW - sw, top, sw, avail, "Hud.luau:125-129"))
    info["centre"] = centre
    return els, info


def free_rect(L: Layout, c: dict[str, float], vis: dict[str, bool], top_offset: float) -> tuple[float, float, float, float]:
    """Hud.freeRect."""
    left, right = 0.0, L.width
    if L.compact:
        if any(vis.get(n) for n in ("shop", "players", "wave")):
            right = L.width - 8 - min(c["DRAWER_W"], L.width * c["DRAWER_FRAC"])
    else:
        if vis.get("players") or vis.get("wave"):
            left = 8 + c["LEFT_DOCK_W"]
        if vis.get("shop"):
            right = L.width - 8 - L.playerListW - c["SHOP_W"]
    top = 6 + c["TOP_H"] + 8
    return left, top + top_offset, right, L.height - c["BOTTOM"]


def centre_x(L: Layout, w: float, top: float) -> float:
    """Ui.centreX."""
    x = L.width / 2 - w / 2
    if L.chatRight > 0 and top < L.chatBottom:
        x = max(x, L.chatRight + 8)
    return max(8, min(x, L.width - 8 - w))


def tower_bar_w(L: Layout, build: bool) -> tuple[float, float]:
    size = 88 if L.compact else 104
    n_btn = 4 + (1 if L.touch else 0) + (1 if build else 0)
    w = 4 * size + (72 if L.touch else 0) + (64 if build else 0) + 8 * (n_btn - 1) + 16
    return w, size + 16


def elements(L: Layout, c: dict[str, float], sc: dict) -> tuple[list[El], dict]:
    vis = sc["docks"]
    els, barinfo = hud_bar(L, c)
    d_els, dinfo = docks(L, c, vis)
    els += d_els
    centre = dinfo["centre"]
    top = 6 + c["TOP_H"] + 8
    off = c["BOSS_H"] if sc.get("boss") else 0
    # Boss banner (BossBar.layout) and HUD pills (Hud.setTopStackOffset)
    if sc.get("boss"):
        w = min(c["BOSS_W"], L.width - 16)
        els.append(El("boss HP banner", "ETD_BossBar", c["BOSS_DO"], 0, "info", centre_x(L, w, top), top, w, c["BOSS_H"], "BossBar.luau:42-47"))
        els.append(El("boss pill (BOSS WAVE in t)", "ETD_Hud", c["HUD_DO"], 3, "info", L.width / 2 - 120, top + off, 240, 30, "Hud.luau:511-524"))
    if sc.get("attack"):
        els.append(El("incoming-attack pill", "ETD_Hud", c["HUD_DO"], 4, "info", L.width / 2 - 120, top + off + 36, 240, 30, "Hud.luau:525-539"))
    if sc.get("notice"):
        els.append(El("reconnect notice", "ETD_Hud", c["HUD_DO"], 6, "info", L.width / 2 - 180, top + off + 72, 360, 22, "Hud.luau:557-563"))
    if sc.get("toast"):
        # toastList anchored bottom at H-(BOTTOM+190), x = centre; two toasts of 38 + gap 4
        tw = 380
        yb = L.height - (c["BOTTOM"] + 190)
        els.append(El("toasts (2 stacked)", "ETD_Hud", c["HUD_DO"], 7, "toast", centre - tw / 2, yb - 80, tw, 80, "Hud.luau:565-572,133"))
    # Tower menu (TowerMenu.place)
    bw, bh = tower_bar_w(L, sc.get("build", False))
    els.append(El("build bar", "ETD_TowerMenu", c["TOWER_DO"], 0, "control", centre - bw / 2, L.height - 8 - bh, bw, bh, "TowerMenu.luau:317-328,506-520"))
    size = 88 if L.compact else 104
    pw = min(c["PANEL_W"], L.width - 16)
    pcx = min(max(centre, 8 + pw / 2), L.width - 8 - pw / 2)
    if sc.get("build"):
        els.append(El("build info panel", "ETD_TowerMenu", c["TOWER_DO"], 1, "panel", pcx - pw / 2, L.height - (size + 32) - 78, pw, 78, "TowerMenu.luau:324-325"))
    if sc.get("tower"):
        els.append(El("tower panel (upgrade/sell)", "ETD_TowerMenu", c["TOWER_DO"], 2, "control", pcx - pw / 2, L.height - (size + 32) - 250, pw, 250, "TowerMenu.luau:326-327"))
    if sc.get("monster"):
        cw = min(c["CARD_W"], L.width - 16)
        ccx = min(max(centre, 8 + cw / 2), L.width - 8 - cw / 2)
        els.append(El("monster card", "ETD_MonsterCard", c["CARD_DO"], 0, "control", ccx - cw / 2, L.height - (size + 32) - c["CARD_H"], cw, c["CARD_H"], "MonsterCard.luau:164-171"))
    if sc.get("tip"):
        l, t, r, b = free_rect(L, c, vis, off)
        mid = math.floor(t + (b - t) * 0.42)
        tip_h = 176  # padding 12+12, title 20, body ~3 lines of 17 px, gap 8+8, buttons TAP
        if L.compact:
            w = min(c["TIP_W_COMPACT"], math.floor(L.width * 0.42))
            x = max(8, l + 8)
        else:
            w = c["TIP_W"]
            x = max(l + w + 16, r - 8) - w
        els.append(El("tutorial tip card", "ETD_Tips", c["TIPS_DO"], 0, "tip", x, mid - tip_h / 2, w, tip_h, "Tutorial.luau:348-389"))
    if sc.get("settings"):
        extra = 24 + c["TAP"] + 8
        h = 262 + extra
        x = L.width - (16 + L.playerListW) - c["SET_W"]
        els.append(El("settings panel", "ETD_Settings", c["SETTINGS_DO"], 0, "modal", x, c["SET_Y"], c["SET_W"], h, "Audio.luau:1266-1294"))
    # Roblox CoreGui (always above our GUIs). PC: chat + player list open; touch: closed overlays.
    if not L.touch:
        if L.chatRight > 0:
            els.append(El("Roblox chat window", "CoreGui", 1e9, 0, "core", 0, 0, L.chatRight - 8, L.chatBottom - 8, "Ui.luau:713-746"))
        if L.playerListW > 0:
            # 8 players: header ~40 + 8 rows ~34 real px (MODELLED); right edge
            ph = (40 + 8 * 34) / L.s
            plw = 230 / L.s
            els.append(El("Roblox player list (8 players)", "CoreGui", 1e9, 0, "core", L.width - plw, 0, plw, ph, "Ui.luau:709-711"))
    info = {"bar": barinfo, "dock": dinfo, "free": free_rect(L, c, vis, off)}
    return els, info


def scenarios(L: Layout) -> list[dict]:
    """Panels that can be open together (from the visibility rules in the code)."""
    if L.compact:
        # Hud.showPanel: one drawer at a time on compact; nothing open at match start.
        return [
            {"name": "match start, boss next", "docks": {}, "boss": True, "attack": True, "toast": True, "tip": True},
            {"name": "tower selected", "docks": {}, "tower": True, "boss": True, "toast": True, "tip": True},
            {"name": "build mode", "docks": {}, "build": True, "tip": True, "boss": True},
            {"name": "monster card", "docks": {}, "monster": True, "boss": True},
            {"name": "attack drawer", "docks": {"shop": True}, "boss": True, "attack": True, "notice": True},
            {"name": "attack drawer + tower", "docks": {"shop": True}, "tower": True, "boss": True},
            {"name": "next-wave drawer + monster", "docks": {"wave": True}, "monster": True, "boss": True},
            {"name": "settings open", "docks": {"shop": True}, "settings": True},
        ]
    return [
        {"name": "match start (players + next wave)", "docks": {"players": True, "wave": True}, "boss": True, "attack": True, "toast": True, "tip": True},
        {"name": "attack dock open", "docks": {"players": True, "wave": True, "shop": True}, "boss": True, "attack": True, "notice": True, "tip": True},
        {"name": "attack dock + tower selected", "docks": {"players": True, "wave": True, "shop": True}, "tower": True, "boss": True},
        {"name": "attack dock + monster card", "docks": {"players": True, "wave": True, "shop": True}, "monster": True, "boss": True},
        {"name": "build mode", "docks": {"players": True, "wave": True}, "build": True, "tip": True, "toast": True},
        {"name": "settings open", "docks": {"players": True, "wave": True, "shop": True}, "settings": True, "boss": True},
    ]


# ============================================================================================
# Responsive-pass model (Hud regions: status / actions / info column / docks|drawer|sheet /
# panelArea). Used automatically when Hud.luau has Hud.panelArea (working tree after 11 Dec).
# ============================================================================================


def is_v2() -> bool:
    return has("Hud.luau", r"^function Hud\.panelArea") is not None


def text_min(L: Layout) -> tuple[int, int]:
    """Ui.layout.textMin / captionMin (design px) = ceil(real minimum / scale)."""
    mins = {"phone": (14, 12), "tablet": (16, 13), "desktop": (16, 13)}.get(L.klass, (16, 13))
    return math.ceil(mins[0] / L.s), math.ceil(mins[1] / L.s)


def ts(L: Layout, base: float, secondary: bool = False) -> float:
    """Ui.textSize."""
    tm, cm = text_min(L)
    return max(base, cm if secondary else tm)


def tap_flag(L: Layout) -> bool:
    return L.touch or L.klass != "desktop"


def v2_status(L: Layout, c: dict[str, float]) -> tuple[list[El], dict]:
    """Hud.layoutStatus (+ TOP_H rule at Hud.relayout)."""
    top_h = 64 if (tap_flag(L) and 48 * L.s < 44) else 56
    pl = L.playerListW
    x0 = L.chatRight + 8 if L.chatRight > 0 else 8
    x1 = L.width - 8 - pl
    y = 6.0
    cap = ts(L, 13, True)
    icon = {"gold": "💰 Gold", "income": "📈 Income/wave", "lives": "💖 Lives", "wave": "🌊 Wave", "timer": "🕒 First wave"}
    short = {"gold": "Gold", "income": "Income", "lives": "Lives", "wave": "Wave", "timer": "First wave"}
    base_w = {"gold": 88, "income": 100, "lives": 84, "wave": 84, "timer": 104}
    base_n = {"gold": 66, "income": 66, "lives": 66, "wave": 66, "timer": 76}

    def widths(wide: bool):
        val = text_w("88.8k", ts(L, 22 if wide else 18), ) + 8
        out = {}
        for k in ["gold", "income", "lives", "wave", "timer"]:
            out[k] = max((base_w if wide else base_n)[k], val, text_w((icon if wide else short)[k], cap) * 0.95 + 8)
        return out, sum(out.values()) + 16

    nW, nT = widths(False)
    if x1 - x0 - 8 < nT and x0 > 8:
        x0, y = 8, L.chatBottom + 6
    inner = x1 - x0 - 8
    wW, wT = widths(True)
    h = top_h - 8
    fsize = ts(L, 15)
    full_w = sum(max(h, text_w(t, fsize) + 24) for t in ["Players", "Next wave", "Attack", "My maze"]) + h + 24
    short_w = 4 * max(h, text_w("👥", 22) + 24) + h + 24
    if wT + 12 + full_w <= inner:
        wide, sh, two = True, False, False
    elif wT + 12 + short_w <= inner:
        wide, sh, two = True, True, False
    elif nT + 12 + short_w <= inner:
        wide, sh, two = False, True, False
    else:
        wide, sh, two = wT <= inner, full_w > inner, True
    cw, ctot = (wW, wT) if wide else (nW, nT)
    els = [El("status bar", "ETD_Hud", c["HUD_DO"], 10, "panel", x0, y, x1 - x0, top_h, "Hud.luau layoutStatus")]
    cx = x0 + 4
    for k in ["gold", "income", "lives", "wave", "timer"]:
        els.append(El(f"chip {k}", "ETD_Hud", c["HUD_DO"], 11, "info", cx, y + 4, cw[k], h, "Hud.luau applyChips", "status bar"))
        cx += cw[k] + 4
    bw = short_w if sh else full_w
    bottom = y + top_h
    if two:
        els.append(El("action buttons (2nd row)", "ETD_Hud", c["HUD_DO"], 12, "control", x1 - bw - 8, bottom + 4, bw + 8, top_h, "Hud.luau layoutStatus twoRows"))
        bottom += 4 + top_h
    else:
        els.append(El("top-bar buttons (Players/Next wave/Attack/My maze/Settings)", "ETD_Hud", c["HUD_DO"], 12, "control", x1 - 4 - bw, y + 4, bw, h, "Hud.luau layoutStatus", "status bar"))
    info = {"bar_x": x0, "bar_w": x1 - x0, "chips_w": ctot, "buttons_w": bw, "use_short": sh, "two_rows": two, "wide": wide,
            "fits": (not two and ctot + 12 + bw <= inner) or (two and ctot <= inner), "top": bottom + 8, "top_h": top_h}
    return els, info


def v2_mode(L: Layout) -> tuple[str, int, int]:
    """Hud.chooseMode: (mode, leftW, rightW)."""
    W, pl = L.width, L.playerListW
    leftW = min(max(math.floor(W * 0.24), 240), 290)
    rightW = min(max(math.floor(W * 0.28), 300), 340)
    centreW = W - 16 - pl - (leftW + 8) - (rightW + 8)
    if L.klass != "phone" and centreW >= 400:
        return "docks", leftW, rightW
    return ("drawer" if W >= 640 else "sheet"), leftW, rightW


def drawer_w(L: Layout) -> float:
    """Hud.drawerWidth (DRAWER_MAX_W 340)."""
    return min(340, math.floor((L.width - L.playerListW) * 0.48))


def v2_bar(L: Layout) -> tuple[float, float]:
    """Hud.buildBar: in drawer mode the bar is sized to fit left of an (open) drawer."""
    base = 88 if L.klass == "phone" else 104
    extras = 16 + 5 * 8 + 72 + 64
    avail = L.width - 16
    if v2_mode(L)[0] == "drawer":
        avail = L.width - 8 - L.playerListW - drawer_w(L) - 16
    size = min(max(math.floor((avail - extras) / 4), 60), base)
    return size, 4 * size + extras


def v2_elements(L: Layout, c: dict[str, float], sc: dict) -> tuple[list[El], dict]:
    els, st = v2_status(L, c)
    TOP = st["top"]
    W, H = L.width, L.height
    pl = L.playerListW
    size, bar_w = v2_bar(L)
    BOTTOM = size + 24
    vis = dict(sc["docks"])
    mode, leftW, rightW = v2_mode(L)
    if L.klass == "phone" and mode != "docks" and (sc.get("tower") or sc.get("monster")):
        vis = {}  # Hud.closeDrawer (TowerMenu / MonsterCard open on phones)
    if mode != "docks":
        # one panel at a time (the scenario's first open dock)
        keep = next((n for n in ("shop", "wave", "players") if vis.get(n)), None)
        if sc.get("phone_docks") is not None:
            keep = sc["phone_docks"]
        vis = {keep: True} if keep else {}
    seqs = {"shop": 1, "players": 2, "wave": 3}  # ZIndex dock = 1 < info 6
    centre = W / 2
    colL, colR = 8.0, W - 8 - pl
    sheet_top = None
    bar_hidden = False
    open_ = any(vis.values())
    if mode == "docks":
        lt = TOP
        if L.chatRight > 0 and L.chatBottom > TOP:
            lt = L.chatBottom + 8
        # left docks run to H - 8 when they clear the centred build bar (Hud.layoutDocks)
        lb = H - 8 if 8 + leftW + 16 <= W / 2 - bar_w / 2 else H - BOTTOM
        la = max(160, lb - lt)
        ph = math.floor(la * 0.45)
        ph = max(ph, min(212, la - 8 - 146))  # PLAYERS_MIN_H / WAVE_MIN_H
        if vis.get("players"):
            els.append(El("dock players", "ETD_Hud", c["HUD_DO"], seqs["players"], "panel", 8, lt, leftW, ph if vis.get("wave") else la, "Hud.luau layoutDocks"))
        if vis.get("wave"):
            y = lt + ph + 8 if vis.get("players") else lt
            els.append(El("dock next wave", "ETD_Hud", c["HUD_DO"], seqs["wave"], "panel", 8, y, leftW, la - ph - 8 if vis.get("players") else la, "Hud.luau layoutDocks"))
        rx = W - 8 - pl - rightW
        if vis.get("shop"):
            els.append(El("dock shop", "ETD_Hud", c["HUD_DO"], seqs["shop"], "panel", rx, TOP, rightW, H - TOP - BOTTOM, "Hud.luau layoutDocks"))
            colR = rx - 8
        if vis.get("players") or vis.get("wave"):
            colL = 8 + leftW + 8
    elif mode == "drawer":
        w = drawer_w(L)
        right = W - 8 - pl
        left = right - w
        fits = left - 16 >= bar_w
        tall = open_ and (fits or L.klass == "phone")
        bar_hidden = open_ and L.klass == "phone" and not fits  # Hud.barHidden
        h = H - TOP - 8 if tall else H - TOP - BOTTOM
        for n in vis:
            nm = {"shop": "dock shop (drawer)", "wave": "dock next wave (drawer)", "players": "dock players (drawer)"}[n]
            els.append(El(nm, "ETD_Hud", c["HUD_DO"], seqs[n], "panel", left, TOP, w, h, "Hud.luau layoutDocks drawer"))
        if open_:
            colR = left - 8
        if tall and fits:
            centre = left / 2
    else:
        h = math.floor(min((H - TOP - BOTTOM) * 0.55, 560))
        y = H - BOTTOM - h
        for n in vis:
            els.append(El(f"dock {n} (sheet)", "ETD_Hud", c["HUD_DO"], seqs[n], "panel", 8, y, W - 16, h, "Hud.luau layoutDocks sheet"))
        if open_:
            sheet_top = y - 8
    panelL = colL
    if L.chatRight > 0 and TOP < L.chatBottom:
        colL = max(colL, L.chatRight + 8)
    if colR - colL < 240:
        colL, colR = 8.0, W - 8 - pl
        panelL = 8.0
    colW = colR - colL
    cx = (colL + colR) / 2
    off = c["BOSS_H"] if sc.get("boss") else 0
    pw = min(240, colW)
    side = colW >= 2 * pw + 8
    boss_on, attack_on = bool(sc.get("boss")), bool(sc.get("attack"))
    # only visible pills take room (Hud.layoutInfo)
    alert_h = (36 if (boss_on or attack_on) else 0) if side else 36 * (int(boss_on) + int(attack_on))
    yinfo = TOP + off
    if sc.get("boss"):
        bw = min(c["BOSS_W"], colW)
        els.append(El("boss HP banner", "ETD_BossBar", c["BOSS_DO"], 0, "info", math.floor(cx - bw / 2), TOP, bw, c["BOSS_H"], "BossBar.luau layout"))
        els.append(El("boss pill (BOSS WAVE in t)", "ETD_Hud", c["HUD_DO"], 20, "info", (cx - 4 - pw) if side else cx - pw / 2, yinfo, pw, 30, "Hud.luau layoutInfo"))
    if sc.get("attack"):
        els.append(El("incoming-attack pill", "ETD_Hud", c["HUD_DO"], 20, "info", (cx + 4) if side else cx - pw / 2, yinfo if side else (yinfo + 36 if boss_on else yinfo), pw, 30, "Hud.luau layoutInfo"))
    if sc.get("notice"):
        nw = min(360, colW)
        els.append(El("reconnect notice", "ETD_Hud", c["HUD_DO"], 20, "info", cx - nw / 2, yinfo + alert_h, nw, 22, "Hud.luau layoutInfo"))
    # bottom panels (TowerMenu.place / MonsterCard.layout inside Hud.panelArea)
    pa_t = TOP + off + alert_h
    pa_b = H - 8 if bar_hidden else H - BOTTOM - 8
    pcolW = colR - panelL
    pcx = (panelL + colR) / 2
    if sheet_top is not None:
        pa_b = min(pa_b, sheet_top - 8)
    reserve = BOTTOM
    cover_any = False
    tap = tap_flag(L)
    scaled: list[tuple[str, float]] = []

    def place(name, gui, do, tall_h, wide_h, w_tall, w_wide):
        nonlocal reserve, cover_any
        t, b = pa_t, pa_b
        can_wide = pcolW >= 540
        cover = False
        if tall_h <= b - t:
            wide, h = False, tall_h
        elif can_wide and wide_h <= b - t:
            wide, h = True, wide_h
        else:
            cover = True
            b = H - 8 if sheet_top is None else min(H - 8, sheet_top - 8)
            wide = can_wide
            h = wide_h if wide else tall_h
        w = min(w_wide if wide else w_tall, pcolW)
        sp = min(1.0, (b - t) / h) if h > 0 else 1.0
        if sp < 1:
            scaled.append((name, sp))
        els.append(El(name, gui, do, 0, "control", pcx - w * sp / 2, b - h * sp, w * sp, h * sp, f"{gui} place (panelArea)"))
        reserve = max(reserve, H - b + h * sp)
        cover_any = cover_any or cover

    if sc.get("tower"):
        rowH = max(20, ts(L, 13) + 4)
        noteH = ts(L, 13, True) + 5
        stats = 58 + 4 * (rowH + 1) + 2 + noteH
        place("tower panel (upgrade/sell)", "ETD_TowerMenu", c["TOWER_DO"], 20 + stats + 6 + c["TAP"], 20 + max(stats, 58 + 2 * c["TAP"] + 6), c["PANEL_W"], 640)
    if sc.get("monster"):
        lp, ls = ts(L, 14) + 6, ts(L, 13, True) + 5
        hd = c["TAP"] + 2 if tap else 52
        place("monster card", "ETD_MonsterCard", c["CARD_DO"], 20 + hd + 30 + 3 * lp + 2 * ls + 6, 20 + hd + max(24 + 6 + 2 * lp, lp + 2 * ls + 4), c["CARD_W"], 680)
    if sc.get("build"):
        iw = min(c["PANEL_W"], pcolW)
        els.append(El("build info panel", "ETD_TowerMenu", c["TOWER_DO"], 1, "panel", pcx - iw / 2, pa_b - 78, iw, 78, "TowerMenu.luau place"))
        reserve = max(reserve, H - pa_b + 78)
    if not cover_any and not bar_hidden:
        n_btn = 4 + (1 if L.touch else 0) + (1 if sc.get("build") else 0)
        bw = 4 * size + (72 if L.touch else 0) + (64 if sc.get("build") else 0) + 8 * (n_btn - 1) + 16
        els.append(El("build bar", "ETD_TowerMenu", c["TOWER_DO"], 0, "control", centre - bw / 2, H - 8 - size - 16, bw, size + 16, "TowerMenu.luau place"))
    if sc.get("toast"):
        ty = H - reserve - 8
        if sheet_top is not None:
            ty = min(ty, sheet_top)
        ty = max(ty, yinfo + alert_h + 130)
        tw = min(380, colW)
        els.append(El("toasts (2 stacked)", "ETD_Hud", c["HUD_DO"], 15, "toast", cx - tw / 2, ty - 80, tw, 80, "Hud.luau layoutInfo"))
    # free rect (Hud.freeRect)
    fl, fr, fb = 0.0, W, H - BOTTOM
    if mode == "docks":
        if vis.get("players") or vis.get("wave"):
            fl = 8 + leftW
        if vis.get("shop"):
            fr = W - 8 - pl - rightW
    elif open_:
        if mode == "drawer":
            fr = W - 8 - pl - min(340, math.floor((W - pl) * 0.48))
        elif sheet_top is not None:
            fb = sheet_top
        if bar_hidden:
            fb = H - 8  # Hud.freeRect: bar hidden -> free area reaches the screen bottom
    free = (fl, TOP + off, fr, fb)
    tip_hidden = False
    if sc.get("tip"):
        l, t, r, b = free
        free_top = t
        t = max(t, pa_t)
        r = min(r, W - pl)
        hidden = False

        def tip_height(w: float) -> float:
            # padding 12+12, title 20, gaps 8+8, body ~110 chars at Ui.textSize(17), buttons TAP
            size = ts(L, 17)
            per_line = max(1, math.floor((w - 24) / (size * 0.5)))
            return 24 + 20 + 16 + math.ceil(110 / per_line) * size * 1.2 + c["TAP"]

        if reserve > BOTTOM + 1:
            if H - reserve - t >= tip_height(c["TIP_W"]) + 8:
                b = min(b, H - reserve - 8)
            else:
                hidden = True
        fw = r - l
        if L.compact:
            w = min(max(c["TIP_W_COMPACT"], math.floor(fw * 0.45)), 420, fw - 16)
            if tip_height(max(200, w)) > b - t - 8:  # wideTip latch
                w = min(max(c["TIP_W_COMPACT"], math.floor(fw * 0.45)), 560, fw - 16)
            x = max(8, l + 8)
        else:
            w = min(c["TIP_W"], fw - 16)
            x = max(l + w + 16, r - 8) - w
        w = max(200, w)
        tip_h = tip_height(w)
        mid = t + (b - t) * 0.42
        y = math.floor(max(t + 4, min(mid - tip_h / 2, b - tip_h)))
        if y + tip_h > b:
            y = math.floor(max(free_top + 4, b - tip_h))
        if L.compact and y + tip_h > b + 2:
            hidden = True  # waits hidden instead of covering the build bar
        tip_hidden = hidden
        if not hidden:
            els.append(El("tutorial tip card", "ETD_Tips", c["TIPS_DO"], 0, "tip", x, y, w, tip_h, "Tutorial.luau placeCard"))
    if sc.get("settings"):
        head = c["TAP"] + 4 if tap else 52
        row = 24 + c["TAP"]
        extra = 24 + c["TAP"] + 8
        one = 28 + head + 2 * (row + 8) + extra
        top = max(72, TOP)
        right = 16 + pl
        two = one > H - top - 8 and W - right >= 760
        w, h = (720, 28 + head + 2 * (row + 8)) if two else (360, one)
        w = min(w, W - 16)
        y = max(8, min(top, H - h - 8))
        x = W - min(right, W - w - 8) - w
        els.append(El("settings panel", "ETD_Settings", c["SETTINGS_DO"], 0, "modal", x, y, w, h, "Audio.luau layoutSettings"))
    if not L.touch:
        if L.chatRight > 0:
            els.append(El("Roblox chat window", "CoreGui", 1e9, 0, "core", 0, 0, L.chatRight - 8, L.chatBottom - 8, "Ui.luau chatCorner"))
        if pl > 0:
            ph = (40 + 8 * 34) / L.s
            plw = 230 / L.s
            els.append(El("Roblox player list (8 players)", "CoreGui", 1e9, 0, "core", W - plw, 0, plw, ph, "Ui.luau PLAYER_LIST_RESERVE"))
    info = {"bar": st, "dock": {"mode": mode, "centre": centre}, "free": free, "scaled": scaled, "tip_hidden": sc.get("tip") and tip_hidden, "mode": mode, "TOP": TOP, "BOTTOM": BOTTOM}
    return els, info


def scan_small_text(L: Layout, min_text: float) -> list[tuple[str, float, str]]:
    """Literal TextSize values in the match UI files that are not passed through Ui.fitText /
    Ui.textSize (within 8 lines) and end up below `min_text` real px on this layout."""
    out = []
    files = ["Hud.luau", "NextWavePanel.luau", "OpponentPanel.luau", "MonsterShop.luau", "TowerMenu.luau", "BossBar.luau",
             "MonsterCard.luau", "Tutorial.luau", "Results.luau", "Audio.luau"]
    types = {"caption": 12, "small": 13, "body": 14, "label": 16, "button": 17, "title": 20}
    rx = re.compile(r"TextSize\s*=\s*(?:(\d+)|Ui\.Type\.(\w+))(\s*[-+]\s*\d+)?")
    for f in files:
        lines = _src(f)
        for i, line in enumerate(lines):
            if line.lstrip().startswith("--"):
                continue
            m = rx.search(line)
            if not m or "textSize" in line or "fitText" in line:
                continue
            v = float(m.group(1)) if m.group(1) else float(types.get(m.group(2), 99))
            if m.group(3):
                v += float(m.group(3).replace(" ", ""))
            window = "\n".join(lines[max(0, i - 12): i + 9])
            if "fitText" in window or "Ui.textSize" in window:
                continue
            # A label whose TextSize is re-assigned later (e.g. Hud applyChips) is sized at runtime.
            var = None
            for j in range(i, max(-1, i - 6), -1):
                mv = re.search(r"(?:local\s+)?([A-Za-z_][\w.]*)\s*=\s*Ui\.(?:label|button|pill)\(", lines[j])
                if mv:
                    var = mv.group(1).split(".")[-1]
                    break
            if var and any(re.search(rf"\b{re.escape(var)}\.TextSize\s*=", ln) for ln in lines):
                continue
            if v * L.s < min_text - 1e-6:
                out.append((f"{f}:{i + 1}", v, line.strip()[:70]))
    return out


# ============================================================================================
# Checks
# ============================================================================================

SEV_ORDER = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}


@dataclass
class Finding:
    sev: str
    device: str
    what: str
    detail: str
    scenario: str = ""
    src: str = ""

    def key(self):
        return (self.device, self.what)


def layer(e: El) -> tuple[float, int, int]:
    gi = GUI_CREATED.index(e.gui) if e.gui in GUI_CREATED else 99
    return (e.do, gi, e.seq)


def overlap(a: El, b: El) -> tuple[float, float]:
    ox = min(a.x2, b.x2) - max(a.x, b.x)
    oy = min(a.y2, b.y2) - max(a.y, b.y)
    return ox, oy


def classify(top: El, under: El, tie: bool) -> str | None:
    """Severity of `top` drawn over `under`."""
    key_info = under.kind == "info" and under.name.startswith("chip ") and under.name[5:] in INFO_KEY
    if under.kind == "info":
        if top.kind in ("control", "panel", "core"):
            return "CRITICAL" if key_info else "HIGH"
        if top.kind == "tip":
            return "HIGH" if key_info else "MEDIUM"
        if top.kind == "toast":
            return "MEDIUM"
        if top.kind == "modal":
            return "LOW"  # the player opened it on purpose
        if top.kind == "info":
            return "MEDIUM"
    if under.kind == "tip" and top.kind in ("core", "control", "panel"):
        return "MEDIUM"
    if under.kind in ("control", "panel"):
        if top.kind in ("control", "panel"):
            return "HIGH"
        if top.kind == "info":
            return "MEDIUM"  # info over a panel: info readable, panel partly hidden
        if top.kind == "tip":
            return "MEDIUM"
        if top.kind == "core":
            return "MEDIUM"
        if top.kind == "toast":
            return "LOW"
    return None


def check_device(L: Layout, c: dict[str, float], min_text: float, min_tap: float) -> tuple[list[Finding], dict]:
    out: dict[tuple, Finding] = {}
    dev = L.dev.name
    info_all: dict = {}

    def add(f: Finding):
        k = f.key()
        old = out.get(k)
        if old is None or SEV_ORDER[f.sev] < SEV_ORDER[old.sev]:
            out[k] = f
        elif old is not None and f.scenario and f.scenario not in old.scenario:
            old.scenario += "; " + f.scenario

    v2 = is_v2()
    shop_rows: dict[str, float] = {}
    for sc in scenarios(L):
        els, info = v2_elements(L, c, sc) if v2 else elements(L, c, sc)
        if info.get("tip_hidden"):
            add(Finding("MEDIUM", dev, "tutorial tip waits hidden (no room above the build bar / bottom panel)", "the tip is not shown in this state (its clock pauses); tip height estimated", sc["name"], "Tutorial.luau placeCard"))
        for name, sp in info.get("scaled", []):
            real = ts(L, 13, True) * L.s * sp
            add(Finding("HIGH" if real < min_text else "MEDIUM", dev, f"{name} scaled down to fit", f"UIScale x{sp:.2f}: smallest text ~{real:.1f} real px (scale {L.s:.3f})", sc["name"], "Hud.panelArea / place()"))
        info_all[sc["name"]] = (els, info)
        # top bar fit
        bi = info["bar"]
        if not bi["fits"]:
            pass  # reported through the chip/button overlaps below
        # overlaps
        for i, a in enumerate(els):
            for b in els[i + 1:]:
                if a.parent == b.name or b.parent == a.name or (a.parent and a.parent == b.parent and a.kind == b.kind):
                    continue
                if a.kind == "core" and b.kind == "core":
                    continue
                ox, oy = overlap(a, b)
                if ox <= 0.5 or oy <= 0.5:
                    continue
                la, lb = layer(a), layer(b)
                top_, under = (a, b) if la > lb else (b, a)
                tie = a.do == b.do and a.gui != b.gui
                sev = classify(top_, under, tie)
                if not sev:
                    continue
                order = "DisplayOrder tie, order undefined" if tie else f"{top_.gui} DO {top_.do:g} over {under.gui} DO {under.do:g}" if top_.gui != under.gui else f"same gui {top_.gui}, later sibling on top"
                if top_.kind == "core":
                    order = "Roblox CoreGui on top"
                add(Finding(sev, dev, f"{under.name} under {top_.name}",
                            f"overlap {ox:.0f}x{oy:.0f} design px ({order}); {under.name} x {under.x:.0f}-{under.x2:.0f} y {under.y:.0f}-{under.y2:.0f}, {top_.name} x {top_.x:.0f}-{top_.x2:.0f} y {top_.y:.0f}-{top_.y2:.0f}",
                            sc["name"], f"{under.src} / {top_.src}"))
        # clipping (outside the safe area = outside 0..width x 0..height)
        for e in els:
            if e.kind == "core":
                continue
            clip = max(0 - e.x, e.x2 - L.width, 0 - e.y, e.y2 - L.height)
            if clip > 0.5:
                sev = "HIGH" if e.kind in ("control", "modal", "panel", "info") else "MEDIUM"
                add(Finding(sev, dev, f"{e.name} outside the safe area", f"{clip:.0f} design px cut off (rect x {e.x:.0f}-{e.x2:.0f} y {e.y:.0f}-{e.y2:.0f}, area {L.width:.0f}x{L.height:.0f})", sc["name"], e.src))
        # panel usability
        for e in els:
            if e.name.startswith("dock shop"):
                rowh = c["SHOP_ROW_C"] if L.compact else c["SHOP_ROW"]
                if v2 and L.compact:
                    # phones: no title / Send-to / HP caption; targets + quantity + Send share the
                    # footer row; rows name + price only (MonsterShop layout, ROW_H_COMPACT 56)
                    rowh = max(c["SHOP_ROW_C"], ts(L, 16) + 4 + ts(L, 13, True) + 4 + 8)
                    footer = ts(L, 15) + 6 + 4 + c["TAP"]
                    list_h = e.h - 12 - (footer + 6)
                    rows = list_h / (rowh + 6)
                    if rows < 1:
                        add(Finding("CRITICAL", dev, "attack panel list has no room for one monster row", f"list {list_h:.0f} design px (row {rowh:.0f}); panel {e.h:.0f} tall", sc["name"], "MonsterShop.luau layout(); dock height from Hud"))
                    elif rows < 2:
                        add(Finding("HIGH", dev, "attack panel list shows under 2 monster rows", f"list {list_h:.0f} design px = {rows:.1f} rows; panel {e.h:.0f} tall", sc["name"], "MonsterShop.luau layout(); dock height from Hud"))
                    shop_rows[sc["name"]] = rows
                    continue
                if v2:
                    chip_h = c["TAP"] if tap_flag(L) else max(40, ts(L, 15) + 16)
                    cap_h = ts(L, 12, True) + 4
                    y = (0 if L.compact else ts(L, 20) + 8) + (0 if (L.compact or L.touch) else cap_h + 2)
                    y += ts(L, 13, True) + 6 + chip_h + 10
                    footer = (0 if L.compact else ts(L, 12, True) + 6) + ts(L, 15) + 6 + 4 + c["TAP"]
                else:
                    chip_h = c["TAP"] if L.touch else 40
                    y = (0 if L.compact else 28) + (0 if (L.compact or L.touch) else 18) + 18 + chip_h + 10
                    footer = (0 if L.compact else 20) + 22 + 4 + c["TAP"]
                list_h = e.h - 20 - (y + footer + 6)
                rows = list_h / (rowh + 6)
                if rows < 1:
                    add(Finding("CRITICAL", dev, "attack panel list has no room for one monster row", f"list {list_h:.0f} design px (row {rowh:.0f}); panel {e.h:.0f} tall", sc["name"], "MonsterShop.luau layout(); dock height from Hud"))
                elif rows < 2:
                    add(Finding("HIGH", dev, "attack panel list shows under 2 monster rows", f"list {list_h:.0f} design px = {rows:.1f} rows; panel {e.h:.0f} tall", sc["name"], "MonsterShop.luau layout(); dock height from Hud"))
            if e.name.startswith("dock next wave") or e.name.startswith("dock wave"):
                list_h = e.h - 20 - 50
                if list_h < 76:
                    add(Finding("HIGH", dev, "next-wave panel cannot show one full wave row", f"list {list_h:.0f} design px (row 76)", sc["name"], "NextWavePanel.luau:303-306"))
            if e.name.startswith("dock players"):
                h = c["TAP"] if L.touch else 44
                list_h = e.h - 20 - (h + 8)
                if list_h < 2 * c["OPP_ROW"]:
                    add(Finding("MEDIUM", dev, "players panel shows under 2 rows", f"list {list_h:.0f} design px (row {c['OPP_ROW']:.0f})", sc["name"], "OpponentPanel.luau:560-568"))
    # text sizes
    if v2:
        for src, v, line in scan_small_text(L, min_text):
            add(Finding("MEDIUM", dev, f"text below {min_text:g} px: {src}", f"TextSize {v:g} x scale {L.s:.3f} = {v * L.s:.1f} real px: {line}", "", src))
    for name, size_design, cond, src, important in ([] if v2 else text_sources(L)):
        if not cond:
            continue
        real = size_design * L.s
        if real < min_text - 1e-6:
            add(Finding("HIGH" if important else "MEDIUM", dev, f"text below {min_text:g} px: {name}", f"TextSize {size_design:g} x scale {L.s:.3f} = {real:.1f} real px", "", src))
    # tap targets
    if L.touch:
        for name, w, h, src in (tap_sources_v2(L, c) if v2 else tap_sources(L, c)):
            real = min(w, h) * L.s
            if real < min_tap - 1e-6:
                add(Finding("HIGH" if real < 40 else "MEDIUM", dev, f"tap target below {min_tap:g} px: {name}", f"{w:g}x{h:g} design px x {L.s:.3f} = {w * L.s:.0f}x{h * L.s:.0f} real px", "", src))
    return sorted(out.values(), key=lambda f: (SEV_ORDER[f.sev], f.what)), info_all


def text_sources(L: Layout):
    """(name, design TextSize, visible on this layout, source, important). From the controllers."""
    cpt = 12 if L.compact else 13
    return [
        ("HUD chip captions (GOLD / LIVES / WAVE / Next wave)", cpt, True, "Hud.luau:584", True),
        ("NextWave element tag / boss tag", 11, True, "NextWavePanel.luau:89", False),
        ("NextWave upcoming row detail", 12, True, "NextWavePanel.luau:138,149", True),
        ("NextWave caption 'Next wave', row lines", 13, True, "NextWavePanel.luau:294,251,264", True),
        ("Players panel status pill", 11, True, "OpponentPanel.luau:458", False),
        ("Attack panel captions (HP caption, key list, summary, group size)", 12, True, "MonsterShop.luau:395,480,487,508", False),
        ("Attack panel monster stats lines", 13, True, "MonsterShop.luau:375,383", True),
        ("Tower panel stat table", 13, True, "TowerMenu.luau:430,450", True),
        ("Boss banner sub line", 13, True, "BossBar.luau:151", False),
        ("Monster card weak/resist lines", 13, True, "MonsterCard.luau:197,242", False),
        ("Results tile captions", 12, True, "Results.luau:304", False),
        ("PC key badges", 11, not L.touch, "Ui.luau:434", False),
    ]


def tap_sources_v2(L: Layout, c: dict[str, float]):
    tap = c["TAP"]
    top = (64 if (tap_flag(L) and 48 * L.s < 44) else 56) - 8
    size, _ = v2_bar(L)
    return [
        ("HUD bar buttons (Players / Next wave / Attack / My maze / Settings)", top, top, "Hud.luau:558,922,933"),
        ("Settings close X", tap, tap if tap_flag(L) else 44, "Audio.luau layoutSettings"),
        ("Tower panel close X", tap, tap if tap_flag(L) else tap - 4, "TowerMenu.luau:562"),
        ("Monster card close X", tap, (tap + 2 if tap_flag(L) else 52) - 2, "MonsterCard.luau arrange"),
        ("'Watch' button in attack toast", 110, tap if tap_flag(L) else tap - 8, "Hud.luau:662"),
        ("Attack panel quick-send", 84, tap, "MonsterShop.luau"),
        ("Build bar element buttons", size, size, "Hud.buildBar"),
        ("Tutorial Got it / Skip", 100, tap, "Tutorial.luau"),
    ]


def tap_sources(L: Layout, c: dict[str, float]):
    tap = c["TAP"]
    top = c["TOP_H"] - 8
    return [
        ("HUD bar buttons (Players / Next wave / Attack / My maze / Settings)", top, top, "Hud.luau:466,476"),
        ("Settings close X", tap, 44, "Audio.luau:1284"),
        ("Tower panel close X", tap, tap - 4, "TowerMenu.luau:406"),
        ("Monster card close X", tap, tap - 4, "MonsterCard.luau:206"),
        ("'Watch' button in attack toast", 110, tap - 8, "Hud.luau:245"),
        ("Attack panel quick-send", 84, tap, "MonsterShop.luau:404"),
        ("Build bar element buttons", 88 if L.compact else 104, 88 if L.compact else 104, "TowerMenu.luau:507"),
        ("Tutorial Got it / Skip", 100, tap, "Tutorial.luau:629"),
    ]


# ============================================================================================
# Report
# ============================================================================================


def abbrev(name: str) -> str:
    table = {
        "PC 1920x1080": "PC1080", "PC 1366x768": "PC768", "PC 1280x720": "PC720", "PC 2560x1440": "PC1440",
        "PC ultrawide 3440x1440": "PCUW", "iPad 10th gen 1180x820": "iPad10", "iPad mini 1133x744": "iPadMini",
        "iPad Pro 12.9 1366x1024": "iPadPro", "Android tablet 1280x800": "AT1280", "Android tablet 1340x800": "AT1340",
        "iPhone SE 667x375": "iSE", "iPhone 14/15 844x390": "i14", "iPhone Pro Max 932x430": "iMax",
        "Android phone 800x360": "AP800", "Android phone 915x412": "AP915",
    }
    return table.get(name, name)


def fmt_layout(L: Layout) -> str:
    d = L.dev
    return (f"| {d.name} | {d.family} | {d.w}x{d.h} | {d.inset[0]}/{d.inset[1]}/{d.inset[2]}/{d.inset[3]} | {L.s:.3f} | "
            f"{'yes' if L.compact else 'no'} | {L.klass} | {L.width:.0f}x{L.height:.0f} | {L.chatRight}x{L.chatBottom} | {L.playerListW} |")


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--device", default="")
    ap.add_argument("--topbar", type=int, default=58)
    ap.add_argument("--chat", default="fallback", choices=["fallback", "0"])
    ap.add_argument("--min-text", type=float, default=11)
    ap.add_argument("--min-tap", type=float, default=44)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--summary", action="store_true")
    ap.add_argument("--rects", action="store_true", help="print every modelled rectangle")
    ap.add_argument("--matrix", action="store_true", help="one row per issue, one column per device (C/H/M/L)")
    ap.add_argument("--rev", default=None, help="audit the controllers at this git revision (e.g. HEAD = before the responsive pass)")
    a = ap.parse_args(argv)
    global REV
    REV = a.rev
    c = load_consts()
    devs = [d for d in DEVICES if a.device.lower() in d.name.lower()]
    all_f: list[Finding] = []
    layouts = []
    rect_dump = {}
    for d in devs:
        L = compute_layout(d, c, a.topbar, a.chat)
        layouts.append(L)
        fs, info = check_device(L, c, a.min_text, a.min_tap)
        all_f += fs
        rect_dump[d.name] = info
    if a.json:
        print(json.dumps({
            "consts": {k: {"value": v, "src": s} for k, (v, s) in CONSTS.items()},
            "layouts": [{"device": L.dev.name, "scale": L.s, "compact": L.compact, "class": L.klass, "width": L.width, "height": L.height,
                         "chatRight": L.chatRight, "chatBottom": L.chatBottom, "playerListW": L.playerListW} for L in layouts],
            "findings": [f.__dict__ for f in all_f],
        }, indent=1, ensure_ascii=False))
        return 0
    print("# Elementals TD - static UI layout audit (MODELLED, see tools/ui/layout_audit.py header)\n")
    print(f"Top bar inset {a.topbar} px, chat reserve: {a.chat}, min text {a.min_text:g} px, min tap {a.min_tap:g} px.\n")
    print("## Ui.layout per device\n")
    print("| Device | Family | Viewport | Safe inset l/t/r/b | UIScale | compact | class | design area | chat reserve | player list reserve |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for L in layouts:
        print(fmt_layout(L))
    print()
    print("## Top bar fit\n")
    print("| Device | bar x | bar width | chips | buttons | fits |")
    print("|---|---|---|---|---|---|")
    for L in layouts:
        bi = next(iter(rect_dump[L.dev.name].values()))[1]["bar"]
        print(f"| {L.dev.name} | {bi['bar_x']:.0f} | {bi['bar_w']:.0f} | {bi['chips_w']:.0f} | {bi['buttons_w']:.0f} | {'yes' if bi['fits'] else 'NO - buttons cover chips'} |")
    print()
    counts: dict[str, dict[str, int]] = {}
    for f in all_f:
        counts.setdefault(f.device, {}).setdefault(f.sev, 0)
        counts[f.device][f.sev] += 1
    print("## Findings per device\n")
    print("| Device | CRITICAL | HIGH | MEDIUM | LOW |")
    print("|---|---|---|---|---|")
    for L in layouts:
        cn = counts.get(L.dev.name, {})
        print(f"| {L.dev.name} | {cn.get('CRITICAL', 0)} | {cn.get('HIGH', 0)} | {cn.get('MEDIUM', 0)} | {cn.get('LOW', 0)} |")
    print()
    if a.matrix:
        short = {L.dev.name: abbrev(L.dev.name) for L in layouts}
        rows: dict[str, dict[str, str]] = {}
        sev_of: dict[str, int] = {}
        for f in all_f:
            r = rows.setdefault(f.what, {})
            r[f.device] = f.sev[0]
            sev_of[f.what] = min(sev_of.get(f.what, 9), SEV_ORDER[f.sev])
        print("## Issue x device matrix (C critical, H high, M medium, L low; blank = not affected)\n")
        print("Devices: " + ", ".join(f"{v} = {k}" for k, v in short.items()) + "\n")
        print("| Issue | " + " | ".join(short[L.dev.name] for L in layouts) + " |")
        print("|---|" + "---|" * len(layouts))
        for what in sorted(rows, key=lambda w: (sev_of[w], -len(rows[w]), w)):
            print(f"| {what} | " + " | ".join(rows[what].get(L.dev.name, "") for L in layouts) + " |")
        print()
        return 0
    if a.summary:
        worst = sorted(all_f, key=lambda f: (SEV_ORDER[f.sev], f.device))
        print("## Worst findings\n")
        for f in worst:
            if f.sev in ("CRITICAL", "HIGH"):
                print(f"- **{f.sev}** {f.device}: {f.what} - {f.detail} [{f.scenario}] ({f.src})")
        return 0
    print("## Findings\n")
    for L in layouts:
        fs = [f for f in all_f if f.device == L.dev.name]
        print(f"### {L.dev.name}\n")
        if not fs:
            print("No findings.\n")
            continue
        for f in fs:
            sc = f" [{f.scenario}]" if f.scenario else ""
            print(f"- **{f.sev}** {f.what}: {f.detail}{sc} ({f.src})")
        print()
    if a.rects:
        print("## Modelled rectangles (design px, origin = safe-area top-left)\n")
        for name, info in rect_dump.items():
            print(f"### {name}\n")
            for scn, (els, inf) in info.items():
                print(f"- {scn}: free rect {tuple(round(v) for v in inf['free'])}")
                for e in els:
                    print(f"  - {e.name} [{e.gui} DO {e.do:g}/{e.seq}] x {e.x:.0f}-{e.x2:.0f} y {e.y:.0f}-{e.y2:.0f}")
            print()
    print("## Constants read from the code\n")
    for k, (v, s) in CONSTS.items():
        print(f"- {k} = {v:g} ({s})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
