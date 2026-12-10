"""Elementals TD alpha SFX pack (Track 8). 100 % procedural and original (see etd_synth.py).

Writes mono OGG files to assets/audio/ (the three already-uploaded sounds from gen_sfx.py are NOT
touched). Loudness targets (max momentary, 400 ms; true peak measured on the encoded file) are
matched to the uploaded pack (wave_start -9 / leak -14 / wave_clear -13 LUFS M-max):

  critical  -12 LUFS, <= -1 dBTP   boss_wave, attack_incoming, victory, defeat
  feedback  -14 LUFS, <= -1 dBTP   place_<element>, upgrade, sell, attack_sent
  combat    -17 LUFS, <= -3 dBTP   attack_<element> (played very often, kept short and soft)
  ui        -18 LUFS, <= -3 dBTP   ui_click (also used for ui_select / ui_toggle via pitch)

Run: python3 tools/audio/gen_sfx_pack.py [name ...]
"""
import sys

import numpy as np

import etd_synth as E
from etd_synth import hz, n_of, tvec

ROOM = E.reverb_ir(0.7, rt_low=0.45, rt_high=0.25, predelay=0.008, seed=61, stereo=False)
HALL = E.reverb_ir(2.0, rt_low=1.5, rt_high=0.7, predelay=0.02, seed=71, stereo=False)

CATS = {
    "crit": ("M", -12.0, -1.0),
    "fb": ("M", -14.0, -1.0),
    "cmb": ("M", -17.0, -3.0),
    "ui": ("M", -18.0, -3.0),
}


class Buf:
    """Mono one-shot buffer: add(signal, at_seconds, gain)."""

    def __init__(self, seconds):
        self.x = np.zeros(n_of(seconds))

    def add(self, sig, at=0.0, gain=1.0):
        s = n_of(at)
        e = min(len(self.x), s + len(sig))
        if e > s:
            self.x[s:e] += sig[: e - s] * gain

    def out(self, ir=None, wet=0.0, tail=0.0):
        x = np.concatenate([self.x, np.zeros(n_of(tail))])
        if ir is not None and wet > 0:
            x = x + wet * E.convolve(x, ir)
        return trim(x)


def trim(x, floor_db=-62):
    """Cut the silent tail (below floor relative to peak), then a short fade (no clicks)."""
    a = np.abs(x)
    thr = a.max() * 10 ** (floor_db / 20)
    idx = np.nonzero(a > thr)[0]
    end = min(len(x), (idx[-1] + n_of(0.01)) if len(idx) else len(x))
    return E.fade_tail(x[:end].copy(), 0.015)


def env_ar(n, at, attack, tau, start=0.0):
    """Attack (linear) then exponential decay, starting at `start` seconds."""
    t = tvec(n) - start
    e = np.where(t < 0, 0.0, np.where(t < attack, t / max(attack, 1e-4), np.exp(-(t - attack) / tau)))
    return e


def stone(f_hi=170, f_lo=95, seed=0, length=0.2, weight=1.0):
    """Stone base 'thunk': short pitched body + low noise knock."""
    n = n_of(length)
    t = tvec(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t / 0.02)
    y = np.sin(E.phase_of(f, n)) * np.exp(-t / (0.05 * weight))
    y += E.bandpass(E.noise(n, seed), 80, 1200) * np.exp(-t / 0.015) * 0.5
    return y * np.clip(t / 0.0007, 0, 1)


def bloop(f0, length=0.05, rise=1.0):
    """Bubble: a sine whose pitch rises quickly while it fades (water drop)."""
    n = n_of(length)
    t = tvec(n)
    f = f0 * (1 + rise * t / length)
    return np.sin(E.phase_of(f, n)) * np.sin(np.pi * t / length) ** 1.5 * np.exp(-t / (length * 0.6))


# ===== UI =====================================================================================

def ui_click():
    """Soft wooden/marimba tick with a tiny bright top (70 ms). Friendly, not techy."""
    n = n_of(0.075)
    t = tvec(n)
    y = np.sin(2 * np.pi * 1250 * t) * np.exp(-t / 0.012)
    y += 0.3 * np.sin(2 * np.pi * 1250 * 3.93 * t) * np.exp(-t / 0.004)
    y += 0.45 * np.sin(2 * np.pi * 520 * t) * np.exp(-t / 0.02)
    y += E.bandpass(E.noise(n, 1), 3000, 9000) * np.exp(-t / 0.0015) * 0.25
    y *= np.clip(t / 0.0005, 0, 1)
    return E.fade_tail(y, 0.01)


# ===== element placement ======================================================================

def place_fire():
    """Stone thunk + ignition 'fwoomp' (noise band opening upward) + ember crackle + the Fire
    motif's first note on a warm horn."""
    b = Buf(0.65)
    n = len(b.x)
    t = tvec(n)
    b.add(stone(seed=11), 0, 0.7)
    whoosh = E.sweep_noise(n, lambda tt: 150 + 500 * np.clip(tt / 0.2, 0, 1), lambda tt: 500 + 2800 * (1 - np.exp(-tt / 0.08)), seed=12)
    b.add(whoosh * env_ar(n, 0, 0.05, 0.16, start=0.03), 0, 0.55)
    body = np.sin(E.phase_of(60 + 40 * np.exp(-t / 0.08), n)) * env_ar(n, 0, 0.02, 0.12, start=0.03)
    b.add(body, 0, 0.45)
    b.add(E.crackle(n, 70, 13, 1800, 7000) * np.exp(-np.maximum(t - 0.08, 0) / 0.18) * (t > 0.06), 0, 1.2)
    b.add(E.brass(hz("D4"), 0.22, 0.8, bright=0.9), 0.05, 0.3)
    return b.out(ROOM, 0.25)


def place_water():
    """Stone thunk + splash + rising bubbles + ice-crystal tinkle + the Water motif's first note
    (celesta)."""
    b = Buf(0.6)
    n = len(b.x)
    b.add(stone(200, 120, seed=21, weight=0.8), 0, 0.55)
    splash = E.sweep_noise(n, 700, lambda tt: 2500 + 4000 * np.exp(-tt / 0.06), seed=22)
    b.add(E.sat(splash, 0.8) * env_ar(n, 0, 0.006, 0.08, start=0.02), 0, 0.45)
    r = E.rng(23)
    for i, at in enumerate((0.05, 0.085, 0.115, 0.15, 0.2)):
        b.add(bloop(r.uniform(500, 1100), r.uniform(0.035, 0.06), r.uniform(0.8, 1.4)), at, 0.35 - 0.04 * i)
    b.add(E.bell(hz("E7"), 0.4, 0.6, "glock"), 0.18, 0.18)
    b.add(E.bell(hz("A7"), 0.4, 0.5, "glock"), 0.24, 0.14)
    b.add(E.bell(hz("A5"), 0.6, 0.9, "celesta"), 0.04, 0.4)
    return b.out(ROOM, 0.3)


def place_earth():
    """Heavy stone drop (deep pitched thud) + 1-3 kHz gravel crunch (audible on phones) + gravel
    settling + a low-string Earth motif note."""
    b = Buf(0.7)
    n = len(b.x)
    t = tvec(n)
    drop = np.sin(E.phase_of(42 + 40 * np.exp(-t / 0.05), n)) * env_ar(n, 0, 0.002, 0.18)
    b.add(np.tanh(3.0 * drop) * 0.8 + 0.4 * drop, 0, 0.9)  # saturated: odd harmonics carry the weight on phones
    b.add(E.bandpass(E.noise(n, 31), 40, 400) * env_ar(n, 0, 0.002, 0.06), 0, 0.7)
    b.add(E.grains(n, 700, 32, 900, 3500, env=np.exp(-t / 0.06)), 0, 0.35)
    settle = E.grains(n, 120, 33, 700, 3000, grain=0.005, env=np.exp(-np.maximum(t - 0.12, 0) / 0.12) * (t > 0.1))
    b.add(settle, 0, 0.22)
    b.add(E.strings(hz("D2"), 0.3, 1.0, attack=0.01, release=0.15, harm=12), 0.02, 0.5)
    b.add(E.bass(hz("D2"), 0.3, 0.8, bright=1.0), 0.0, 0.35)
    return b.out(ROOM, 0.2)


def place_air():
    """Light stone tap + upward wind whoosh with a whistle + small electric sparkle + the Air motif
    (quick upward flute grace F#5 -> A5)."""
    b = Buf(0.6)
    n = len(b.x)
    t = tvec(n)
    b.add(stone(260, 180, seed=41, length=0.12, weight=0.6), 0, 0.45)
    whoosh = E.sweep_noise(n, lambda tt: 400 + 2500 * np.clip(tt / 0.3, 0, 1), lambda tt: 1200 + 6000 * np.clip(tt / 0.3, 0, 1), seed=42)
    env = np.clip(t / 0.18, 0, 1) ** 1.5 * np.exp(-np.maximum(t - 0.18, 0) / 0.09)
    b.add(whoosh * env, 0, 0.45)
    whistle = np.sin(E.phase_of(1100 + 600 * np.clip(t / 0.25, 0, 1), n)) * env
    b.add(whistle, 0, 0.06)
    b.add(E.crackle(n, 140, 43, 4000, 10000) * ((t > 0.15) & (t < 0.35)), 0, 0.6)
    b.add(E.flute(hz("F#5"), 0.04, 0.6, seed=44, attack=0.01), 0.08, 0.3)
    b.add(E.flute(hz("A5"), 0.22, 0.8, seed=45, attack=0.015), 0.12, 0.4)
    return b.out(ROOM, 0.3)


# ===== element attacks (combat: short, soft) ==================================================

def attack_fire():
    """Fire bolt: a noise band sweeping down (whoosh), a small warm pop, a few embers. ~0.25 s."""
    b = Buf(0.26)
    n = len(b.x)
    t = tvec(n)
    c = lambda tt: 700 + 1900 * np.exp(-tt / 0.06)
    w = E.sweep_noise(n, lambda tt: c(tt) * 0.5, lambda tt: c(tt) * 1.6, seed=51, frame=512)
    b.add(E.sat(w, 0.8) * env_ar(n, 0, 0.008, 0.07), 0, 0.6)
    b.add(np.sin(E.phase_of(110 + 110 * np.exp(-t / 0.02), n)) * env_ar(n, 0, 0.004, 0.03), 0, 0.3)
    b.add(E.crackle(n, 50, 52, 2000, 6000) * np.exp(-t / 0.08), 0, 0.3)
    return trim(b.x)


def attack_water():
    """Water/frost shot: icy 'shhk', a water bloop and a faint frost tink. ~0.22 s."""
    b = Buf(0.22)
    n = len(b.x)
    t = tvec(n)
    b.add(E.bandpass(E.sat(E.noise(n, 61), 0.8), 2500, 7000) * env_ar(n, 0, 0.003, 0.03), 0, 0.5)
    b.add(bloop(500, 0.05, 1.6), 0.005, 0.6)
    tink = (np.sin(2 * np.pi * 3150 * t) + 0.6 * np.sin(2 * np.pi * 4710 * t)) * env_ar(n, 0, 0.001, 0.05, start=0.03)
    b.add(tink, 0, 0.12)
    return trim(b.x)


def attack_earth():
    """Thrown rock: short heavy whoomp (140->65 Hz) with a crunchy 1-3 kHz transient. ~0.28 s."""
    b = Buf(0.28)
    n = len(b.x)
    t = tvec(n)
    thump = np.sin(E.phase_of(65 + 75 * np.exp(-t / 0.03), n)) * env_ar(n, 0, 0.002, 0.08)
    b.add(np.tanh(3.0 * thump) * 0.8 + 0.4 * thump, 0, 0.8)
    b.add(E.grains(n, 900, 71, 900, 3500, grain=0.005, env=np.exp(-t / 0.025)), 0, 0.3)
    b.add(E.bandpass(E.noise(n, 72), 60, 500) * env_ar(n, 0, 0.002, 0.04), 0, 0.5)
    return trim(b.x)


def attack_air():
    """Electric zap/wind slice: a buzzy FM chirp falling 2.4 kHz -> 750 Hz, a sharp snap and a
    soft air puff. ~0.16 s."""
    b = Buf(0.16)
    n = len(b.x)
    t = tvec(n)
    fc = 750 + 1650 * np.exp(-t / 0.04)
    zap = np.sin(E.phase_of(fc, n) + 2.5 * np.sin(2 * np.pi * 110 * t))
    b.add(zap * env_ar(n, 0, 0.001, 0.035), 0, 0.45)
    b.add(E.bandpass(E.noise(n, 81), 5000, None) * env_ar(n, 0, 0.0005, 0.006), 0, 0.25)
    b.add(E.bandpass(E.noise(n, 82), 1500, 5000) * env_ar(n, 0, 0.02, 0.04), 0, 0.25)
    return trim(E.bandpass(b.x, 0, 9000))


# ===== economy ================================================================================

def upgrade():
    """Power-up: a fast rising shimmer of glassy pings (D major pentatonic) over a rising air
    swell, then a stone 'click into place' with a short D-A power-fifth on horn and a low pluck."""
    b = Buf(0.9)
    n = len(b.x)
    t = tvec(n)
    notes = ["D5", "E5", "F#5", "A5", "B5", "D6", "E6", "F#6", "A6", "B6", "D7"]
    for i, nm_ in enumerate(notes):
        at = 0.32 * (i / (len(notes) - 1)) ** 0.8
        b.add(E.bell(hz(nm_), 0.35, 0.8, "celesta"), at, 0.16 + 0.01 * i)
    sw = E.sweep_noise(n, lambda tt: 800 + 3000 * np.clip(tt / 0.34, 0, 1), lambda tt: 2000 + 6000 * np.clip(tt / 0.34, 0, 1), seed=91)
    b.add(sw * np.clip(t / 0.34, 0, 1) ** 2 * (t < 0.36), 0, 0.12)
    b.add(stone(320, 200, seed=92, length=0.1, weight=0.5), 0.35, 0.45)
    b.add(E.brass(hz("D4"), 0.3, 0.9, bright=1.0), 0.35, 0.28)
    b.add(E.brass(hz("A4"), 0.3, 0.9, bright=1.0), 0.35, 0.24)
    b.add(E.pluck(hz("D3"), 0.5, 1.0), 0.35, 0.4)
    b.add(E.bell(hz("A6"), 0.6, 0.7, "glock"), 0.37, 0.12)
    return b.out(ROOM, 0.3)


def sell():
    """Dismantle: short stone crumble and low thud, then three coins falling (slightly downward)."""
    b = Buf(0.6)
    n = len(b.x)
    t = tvec(n)
    b.add(E.crackle(n, 450, 101, 200, 2200) * np.exp(-t / 0.08), 0, 1.4)
    b.add(np.sin(E.phase_of(80 + 40 * np.exp(-t / 0.03), n)) * env_ar(n, 0, 0.002, 0.05), 0, 0.4)
    for at, f, g in ((0.1, 2900, 0.5), (0.19, 2620, 0.42), (0.27, 2350, 0.36)):
        b.add(E.bell(f, 0.3, 1.0, "coin"), at, g)
    return b.out(ROOM, 0.25)


def attack_sent():
    """Send monsters: a coin spent, a war-drum double flick, and a whoosh flying away."""
    b = Buf(0.75)
    n = len(b.x)
    t = tvec(n)
    b.add(E.bell(3100, 0.25, 1.0, "coin"), 0, 0.35)
    b.add(E.frame_drum(0.7, seed=111, f=110, length=0.35), 0.04, 0.6)
    b.add(E.frame_drum(1.0, seed=112, f=104, length=0.4), 0.15, 0.75)
    c = lambda tt: 600 + 2400 * np.exp(-np.maximum(tt - 0.12, 0) / 0.15)
    w = E.sweep_noise(n, lambda tt: c(tt) * 0.5, lambda tt: c(tt) * 1.8, seed=113)
    env = np.clip((t - 0.12) / 0.06, 0, 1) * np.exp(-np.maximum(t - 0.18, 0) / 0.12)
    b.add(w * env, 0, 0.4)
    return b.out(ROOM, 0.25)


# ===== threats and results ====================================================================

def attack_incoming():
    """Opponent attack warning: distant war-drum double hit + a short low horn falling a whole
    tone (D3 -> C3). Alert, not panic; clearly different from the rising wave-start horn."""
    b = Buf(1.3)
    b.add(E.bandpass(E.taiko(0.9, seed=121, f=70, length=0.8), 0, 1500), 0, 0.8)
    b.add(E.bandpass(E.taiko(1.0, seed=122, f=68, length=0.8), 0, 1500), 0.2, 0.9)
    b.add(E.brass(hz("D3"), 0.3, 0.9, bright=0.9, attack=0.05), 0.33, 0.85)
    b.add(E.brass(hz("A3"), 0.3, 0.7, bright=0.6, attack=0.05), 0.33, 0.25)
    b.add(E.brass(hz("C3"), 0.45, 0.9, bright=0.8, attack=0.05), 0.65, 0.85)
    b.add(E.brass(hz("G3"), 0.45, 0.7, bright=0.5, attack=0.05), 0.65, 0.25)
    return b.out(HALL, 0.35, tail=0.3)


def boss_wave():
    """Boss horn: sub boom + three building taiko hits + a deep D-minor horn chord swelling, then a
    wordless choir rising in. Big and heroic; leads straight into the boss loop (same key)."""
    b = Buf(2.9)
    n = len(b.x)
    t = tvec(n)
    b.add(np.sin(E.phase_of(35 + 20 * np.exp(-t / 0.15), n)) * env_ar(n, 0, 0.004, 0.6), 0, 0.6)
    for at, v in ((0.0, 0.8), (0.42, 0.9), (0.84, 1.1)):
        b.add(E.taiko(v, seed=int(130 + at * 10), f=58), at, 0.6)
    for p, g in (("D2", 0.4), ("A2", 0.3), ("D3", 0.35), ("F3", 0.22)):
        b.add(E.brass(hz(p), 1.9, 0.9, bright=0.7, attack=0.25), 0.15, g)
    for k, p in enumerate(("A3", "D4", "F4")):
        b.add(E.choir(hz(p), 1.7, 1.0, attack=0.7, seed=140 + k), 0.8, 0.55)
    return b.out(HALL, 0.4, tail=0.3)


def victory():
    """Victory stinger: horn pickup quoting the signature theme (D-A-D-E -> F#) into a held D major
    horn chord, taiko hit, rising glock sparkle with the Lydian G# colour, soft cymbal swell."""
    b = Buf(3.0)
    n = len(b.x)
    t = tvec(n)
    b.add(E.swell(0.42, seed=151), 0, 0.8)
    for i, p in enumerate(("D5", "A4", "D5", "E5")):
        b.add(E.brass(hz(p), 0.1, 0.85, bright=0.9, attack=0.015), i * 0.1, 0.4)
    b.add(E.brass(hz("F#5"), 1.6, 1.0, bright=0.9), 0.42, 0.45)
    for p, g in (("D4", 0.3), ("A4", 0.26), ("D5", 0.24)):
        b.add(E.brass(hz(p), 1.6, 0.9, bright=0.8), 0.42, g)
    b.add(E.taiko(1.0, seed=152, f=66), 0.42, 0.6)
    b.add(E.kick(0.8, seed=153), 0.42, 0.4)
    crash = E.bandpass(E.noise(n, 154), 5000, 12000) * env_ar(n, 0, 0.003, 0.5, start=0.42)
    b.add(crash, 0, 0.08)
    for i, p in enumerate(("D6", "F#6", "A6", "G#6", "A6")):
        b.add(E.bell(hz(p), 1.2, 0.8, "glock"), 0.42 + 0.1 * i + (0.25 if i >= 3 else 0), 0.16)
    return b.out(HALL, 0.35, tail=0.3)


def defeat():
    """Defeat stinger: gentle descending flute (F-E-D-A, minor) over a soft Bb chord that resolves to
    D major ("next time!"), soft frame drum and celesta at the resolution. Kind, never mocking."""
    b = Buf(3.2)
    for i, (p, L) in enumerate((("F5", 0.32), ("E5", 0.32), ("D5", 0.32), ("A4", 0.7))):
        b.add(E.flute(hz(p), L, 0.85, seed=161 + i), i * 0.34, 0.5)
    for k, p in enumerate(("Bb3", "D4", "F4")):
        b.add(E.strings(hz(p), 1.1, 1.0, attack=0.25, release=0.35, seed=170 + k), 0, 0.9)
    for k, p in enumerate(("A3", "D4", "F#4")):
        b.add(E.strings(hz(p), 1.5, 1.0, attack=0.3, release=0.6, seed=180 + k), 1.1, 0.9)
    b.add(E.frame_drum(0.5, seed=190, f=85), 1.1, 0.35)
    b.add(E.bell(hz("D5"), 1.6, 0.8, "celesta"), 1.12, 0.3)
    b.add(E.bell(hz("A5"), 1.4, 0.6, "celesta"), 1.45, 0.22)
    return b.out(HALL, 0.35, tail=0.3)


# ===== main ===================================================================================

# Extra low-end trim for the heavy sounds so phone speakers (little below ~150 Hz) still carry them.
PHONE_EQ = dict(hp=70, low_shelf=(220, -7.0), high_shelf=(2500, 3.0))

PACK = [  # (output file, generator, category[, eq override[, max peak limiting dB (default 3)]])
    ("etd_sfx_ui_click", ui_click, "ui"),
    ("etd_sfx_place_fire", place_fire, "fb"),
    ("etd_sfx_place_water", place_water, "fb"),
    ("etd_sfx_place_earth", place_earth, "fb", PHONE_EQ, 6.0),
    ("etd_sfx_place_air", place_air, "fb"),
    ("etd_sfx_attack_fire", attack_fire, "cmb"),
    ("etd_sfx_attack_water", attack_water, "cmb"),
    ("etd_sfx_attack_earth", attack_earth, "cmb", PHONE_EQ, 6.0),
    ("etd_sfx_attack_air", attack_air, "cmb"),
    ("etd_sfx_upgrade", upgrade, "fb"),
    ("etd_sfx_sell", sell, "fb"),
    ("etd_sfx_send", attack_sent, "fb"),
    ("etd_sfx_attack_incoming", attack_incoming, "crit", PHONE_EQ),
    ("etd_sfx_boss_wave", boss_wave, "crit"),
    ("etd_sting_victory", victory, "crit"),
    ("etd_sting_defeat", defeat, "crit"),
]


def main(only):
    for entry in PACK:
        name, fn, cat = entry[:3]
        if only and name not in only and fn.__name__ not in only:
            continue
        metric, target, tp = CATS[cat]
        eq = entry[3] if len(entry) > 3 else dict(hp=45, low_shelf=(140, -2.0), high_shelf=(3000, 2.0))
        x = E.eq(fn(), **eq)
        m = E.master(x, name, metric, target, tp, quality=4, max_limit_db=entry[4] if len(entry) > 4 else 3.0)
        print(E.report_line(name, m, metric, target))


if __name__ == "__main__":
    main(sys.argv[1:])
