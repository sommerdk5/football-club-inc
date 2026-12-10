"""Elementals TD alpha music loops (Track 8). 100 % procedural and original (see etd_synth.py).

Writes (stereo OGG, seamless loops, -18 LUFS integrated, <= -1 dBTP):
  assets/audio/etd_mus_lobby.ogg       MUS-LOBBY-A       100 BPM, 16 bars, D major / Lydian colour
  assets/audio/etd_mus_battle.ogg      MUS-BATTLE-A      116 BPM, 24 bars, D Mixolydian
  assets/audio/etd_mus_battle_int.ogg  MUS-BATTLE-A-INT  intensity stem, sample-identical length (-20 LUFS)
  assets/audio/etd_mus_boss.ogg        MUS-BOSS-A        128 BPM, 24 bars, D minor / Dorian

Seamless by construction: every note, drum hit and reverb tail is written modulo the loop length
(circular mix + circular convolution), so the last bar's ringing continues into the first.

The signature "Elementals" theme (D-A-D-E-F#, then the Lydian G#) and the four element motifs
(Fire rising 1-5-8 / Water descending arpeggio / Earth repeated low notes / Air quick upward
syncopation, docs/AUDIO_PLAN.md §1.2) are shared with the victory/defeat stingers in gen_sfx_pack.py.

Run: python3 tools/audio/gen_music.py [lobby|battle|boss ...]
"""
import sys

import numpy as np

import etd_synth as E
from etd_synth import hz


class Song:
    def __init__(self, bpm, bars, seed):
        self.spb = 60.0 / bpm
        self.bars = bars
        self.length = bars * 4 * self.spb
        self.r = np.random.default_rng(seed)

    def T(self, bar, beat=0.0, human=0.006):
        """Seconds of (1-based bar, 0-based beat) with a little human timing."""
        return ((bar - 1) * 4 + beat) * self.spb + (self.r.uniform(-human, human) if human else 0.0)

    def vel(self, v, spread=0.08):
        return v * (1 + self.r.uniform(-spread, spread))


# Voicings: bass note, 5-note arpeggio set, 3-note pad.
V = {
    "D": ("D2", ["D3", "A3", "D4", "F#4", "A4"], ["F#3", "A3", "D4"]),
    "E/D": ("D2", ["D3", "B3", "E4", "G#4", "B4"], ["G#3", "B3", "E4"]),
    "Bm": ("B1", ["B2", "F#3", "B3", "D4", "F#4"], ["F#3", "B3", "D4"]),
    "G": ("G1", ["G2", "D3", "G3", "B3", "D4"], ["G3", "B3", "D4"]),
    "G/B": ("B1", ["B2", "G3", "B3", "D4", "G4"], ["G3", "B3", "D4"]),
    "A": ("A1", ["A2", "E3", "A3", "C#4", "E4"], ["E3", "A3", "C#4"]),
    "Asus4": ("A1", ["A2", "E3", "A3", "D4", "E4"], ["E3", "A3", "D4"]),
    "D/F#": ("F#2", ["F#2", "A2", "D3", "F#3", "A3"], ["F#3", "A3", "D4"]),
    "C": ("C2", ["C3", "G3", "C4", "E4", "G4"], ["E3", "G3", "C4"]),
    "Dm": ("D2", ["D3", "A3", "D4", "F4", "A4"], ["F3", "A3", "D4"]),
    "Bb": ("Bb1", ["Bb2", "F3", "Bb3", "D4", "F4"], ["F3", "Bb3", "D4"]),
    "F": ("F1", ["F2", "C3", "F3", "A3", "C4"], ["F3", "A3", "C4"]),
}


def melody(mix, S, bar0, notes, inst, gain, pan=0.0, send=0.3, octave=0, seed=0):
    """notes: list of (beat offset from bar0 start, note name or None, length in beats)."""
    for i, (b, name, L) in enumerate(notes):
        if name is None:
            continue
        f = hz(name) * 2 ** octave
        sig = inst(f, L * S.spb, S.vel(1.0), i + seed)
        mix.add(sig, S.T(bar0, b), gain, pan, send)


def _flute(f, d, v, s):
    return E.flute(f, d * 0.95, v, seed=s)


def _brass(f, d, v, s):
    return E.brass(f, d * 0.92, v, bright=0.8)


def _celesta(f, d, v, s):
    return E.bell(f, max(d, 1.2), v, "celesta")


def _glock(f, d, v, s):
    return E.bell(f, 1.6, v, "glock")


# ===== lobby ==================================================================================

SIGNATURE_A = [  # bars 1-8 of the lobby, in beats from bar 1
    (0, "D5", 1), (1, "A4", 0.5), (1.5, "D5", 0.5), (2, "E5", 1), (3, "F#5", 1),
    (4, "G#5", 1.5), (5.5, "F#5", 0.5), (6, "E5", 2),
    (8, "D5", 1), (9, "B4", 1), (10, "F#5", 1), (11, "E5", 1),
    (12, "D5", 3),
    (16, "D5", 1), (17, "A4", 0.5), (17.5, "D5", 0.5), (18, "E5", 1), (19, "F#5", 1),
    (20, "G#5", 1), (21, "B5", 1), (22, "A5", 2),
    (24, "G5", 0.5), (24.5, "F#5", 0.5), (25, "E5", 1), (26, "D5", 1), (27, "B4", 1),
    (28, "C#5", 2), (30, "E5", 1), (31, "A4", 1),
]


def lobby():
    S = Song(100, 16, seed=100)
    mix = E.Mix(S.length, loop=True)
    prog = ["D", "E/D", "Bm", "G", "D", "E/D", "G", "A", "G", "A", "Bm", "D/F#", "G", "A", "Bm", "Asus4"]
    arp_pat = [0, 1, 2, 3, 4, 3, 2, 1]
    for bar, ch in enumerate(prog, start=1):
        bnote, arp, pad = V[ch]
        # harp / nylon pluck arpeggio, 8ths (left of centre)
        for i, idx in enumerate(arp_pat):
            tones = arp if not (ch == "Asus4" and i >= 4) else V["A"][1]
            g = 0.55 if i % 2 == 0 else 0.42
            mix.add(E.pluck(hz(tones[idx]), 1.1, S.vel(1), seed=bar * 8 + i), S.T(bar, i * 0.5), g, -0.35, 0.3)
        # soft bass, half notes
        for b in (0, 2):
            if not (bar == 11):  # bar 11: the Earth motif takes the low register
                mix.add(E.bass(hz(bnote), 1.8 * S.spb, S.vel(0.9)), S.T(bar, b), 0.5, 0.0, 0.05)
        # string pad, whole bar, wide
        for k, p in enumerate(pad):
            mix.add(E.strings(hz(p), 4 * S.spb, 1.0, attack=0.6, release=0.7, seed=bar * 3 + k), S.T(bar, 0, 0), 0.32, (-0.6, 0.0, 0.6)[k], 0.5)
        # percussion: shaker 8ths always; frame drums from bar 5
        for i in range(8):
            mix.add(E.shaker(S.vel(0.9 if i % 2 else 0.6), seed=bar * 16 + i), S.T(bar, i * 0.5), 0.5, 0.45, 0.15)
        if bar >= 5:
            mix.add(E.frame_drum(S.vel(0.9), seed=bar), S.T(bar, 0), 0.55, -0.1, 0.2)
            if bar not in (9, 10, 11, 12):
                mix.add(E.frame_drum(S.vel(0.7), seed=bar + 50, f=98), S.T(bar, 2.5), 0.45, -0.1, 0.2)
                mix.add(E.slap(S.vel(0.6), seed=bar), S.T(bar, 2), 0.3, 0.25, 0.25)
        # glockenspiel sparkle at each 4-bar phrase start
        if bar in (1, 5, 9, 13):
            top = arp[-1]
            mix.add(E.bell(hz(top) * 4, 1.8, 0.7, "glock"), S.T(bar, 0), 0.16, 0.5, 0.5)
    # signature theme on flute, bars 1-8
    melody(mix, S, 1, SIGNATURE_A, _flute, 0.62, pan=0.15, send=0.35)
    # horn swell into the B section
    for p in ("A3", "E4"):
        mix.add(E.brass(hz(p), 2.2 * S.spb, 0.55, bright=0.5, attack=0.6), S.T(8, 1.8), 0.32, 0.1, 0.45)
    # B section: the four element motifs, one bar each (bars 9-12)
    melody(mix, S, 9, [(0, "G3", 1), (1, "D4", 1), (2, "G4", 2)], _brass, 0.5, pan=-0.1, send=0.35)  # Fire 1-5-8
    melody(mix, S, 10, [(i * 0.5, n, 0.5) for i, n in enumerate(["E6", "C#6", "A5", "E5", "C#5", "A4"])], _celesta, 0.32, pan=0.35, send=0.45)  # Water
    for i in range(4):  # Earth: repeated low notes
        n = "F#2" if i == 3 else "B1"
        mix.add(E.bass(hz(n), 0.9 * S.spb, S.vel(1.0), bright=0.9), S.T(11, i), 0.62, 0, 0.1)
        mix.add(E.tom(hz(n) * 2, S.vel(0.6), seed=i), S.T(11, i), 0.28, -0.2, 0.25)
    melody(mix, S, 12, [(0.5, "F#5", 0.25), (0.75, "A5", 0.5), (1.5, "B5", 0.5), (2.0, "D6", 1.5)], _flute, 0.5, pan=0.2, send=0.4)  # Air
    # bars 13-16: gentle flute answer leading back to the top of the loop
    melody(mix, S, 13, [(0, "B4", 2), (2, "D5", 2), (4, "C#5", 2), (6, "E5", 2), (8, "F#5", 3), (12, "E5", 2)], _flute, 0.42, pan=0.15, send=0.4)
    ir = E.reverb_ir(2.4, rt_low=1.9, rt_high=0.9, seed=21)
    return E.eq(mix.render(ir), circular=True)


# ===== battle =================================================================================

BATTLE_PROG = ["D", "C", "G/B", "D", "D", "C", "G", "A",
               "Bm", "G", "D", "A", "Bm", "G", "C", "A",
               "G", "A", "Bm", "D", "G", "A", "C", "A"]

BATTLE_MELODY = [  # section B, beats from bar 9 (horn lead)
    (0, "B4", 1), (1, "F#4", 0.5), (1.5, "B4", 0.5), (2, "C#5", 1), (3, "D5", 1),
    (4, "E5", 1.5), (5.5, "D5", 0.5), (6, "B4", 2),
    (8, "A4", 1), (9, "D5", 1), (10, "E5", 1), (11, "F#5", 1),
    (12, "E5", 3),
    (16, "B4", 1), (17, "F#4", 0.5), (17.5, "B4", 0.5), (18, "C#5", 1), (19, "D5", 1),
    (20, "E5", 1), (21, "G5", 1), (22, "F#5", 1), (23, "E5", 1),
    (24, "E5", 1), (25, "D5", 0.5), (25.5, "C5", 0.5), (26, "D5", 2),
    (28, "C#5", 2), (30, "A4", 2),
]


def battle():
    S = Song(116, 24, seed=200)
    mix = E.Mix(S.length, loop=True)
    s16 = 0.25
    ost_pos = [0, 2, 3, 4, 6, 8, 10, 11, 12, 14]
    ost_idx = [0, 2, 3, 1, 2, 0, 2, 3, 4, 2]
    for bar, ch in enumerate(BATTLE_PROG, start=1):
        bnote, arp, pad = V[ch]
        sec = "A" if bar <= 8 else ("B" if bar <= 16 else "C")
        # plucked ostinato (lighter in C)
        og = 0.42 if sec != "C" else 0.3
        for p, idx in zip(ost_pos, ost_idx):
            mix.add(E.pluck(hz(arp[idx]), 0.5, S.vel(1), bright=1.2, seed=bar * 16 + p), S.T(bar, p * s16), og * (1.0 if p % 4 == 0 else 0.8), -0.35, 0.2)
        # bass: syncopated root / octave / fifth
        bpat = [(0, 0), (3, 0), (6, 12), (8, 0), (11, 7), (14, 0)]
        if sec == "C" and bar <= 20:
            bpat = [(0, 0), (8, 0)]
        for p, semis in bpat:
            f = hz(bnote) * (2 ** (12 / 12) if bnote[-1] == "1" else 1) * 2 ** (semis / 12)
            mix.add(E.bass(f, 1.6 * s16 * S.spb, S.vel(0.95), bright=0.8), S.T(bar, p * s16), 0.5, 0, 0.05)
        # pad (low level, leaves 1-4 kHz free)
        for k, p in enumerate(pad):
            mix.add(E.strings(hz(p), 4 * S.spb, 1.0, attack=0.4, release=0.5, seed=bar * 3 + k), S.T(bar, 0, 0), 0.22, (-0.6, 0.0, 0.6)[k], 0.4)
        # drums
        kick_on = not (sec == "C" and bar <= 20)
        if kick_on:
            for p in ((0, 6, 8) if sec != "C" else (0, 8)):
                mix.add(E.kick(S.vel(0.95), seed=bar * 8 + p), S.T(bar, p * s16), 0.55, 0, 0.03)
        for p in (4, 12):
            mix.add(E.slap(S.vel(0.9), seed=bar * 4 + p), S.T(bar, p * s16), 0.42, 0.1, 0.25)
            mix.add(E.snare(S.vel(0.5), seed=bar * 4 + p), S.T(bar, p * s16), 0.18, 0.1, 0.2)
        for p in range(16):
            if p % 2 == 1 or sec == "B":
                mix.add(E.shaker(S.vel(0.9 if p % 2 else 0.55), seed=bar * 32 + p), S.T(bar, p * s16), 0.42, 0.45, 0.1)
        for p in (2, 6, 10, 14):
            mix.add(E.hat(S.vel(0.7), seed=bar * 64 + p), S.T(bar, p * s16), 0.3, -0.45, 0.05)
        mix.add(E.frame_drum(S.vel(0.7), seed=bar, f=100), S.T(bar, 2.5), 0.32, -0.2, 0.15)
        # tom fills at section ends (no crash on the loop point)
        if bar in (8, 16, 24):
            for j, p in enumerate((12, 13, 14, 15)):
                mix.add(E.tom(190 - j * 25, S.vel(0.8 + j * 0.05), seed=bar + j), S.T(bar, p * s16), 0.42, -0.3 + j * 0.2, 0.25)
    # section B melody: horn lead, flute doubles an octave up in the second half
    melody(mix, S, 9, BATTLE_MELODY, _brass, 0.5, pan=0.1, send=0.3)
    melody(mix, S, 13, [(b - 16, n, L) for b, n, L in BATTLE_MELODY if b >= 16], _flute, 0.22, pan=0.25, send=0.35, octave=1)
    # section C: marimba element calls (no lead melody) + horn pads
    calls = {
        17: [(0, "G4", 0.5), (0.5, "D5", 0.5), (1, "G5", 1)],  # Fire 1-5-8
        18: [(0, "E6", 0.5), (0.5, "C#6", 0.5), (1, "A5", 0.5), (1.5, "E5", 0.5)],  # Water
        19: [(0, "B3", 0.5), (1, "B3", 0.5), (2, "B3", 0.5), (3, "F#3", 0.5)],  # Earth
        20: [(0.5, "F#5", 0.25), (0.75, "A5", 0.5), (1.5, "D6", 1)],  # Air
    }
    for bar, notes in calls.items():
        for i, (b, n, L) in enumerate(notes):
            mix.add(E.marimba(hz(n), 0.8, S.vel(0.9), seed=bar * 8 + i), S.T(bar, b), 0.38, 0.4, 0.35)
            mix.add(E.marimba(hz(n), 0.8, S.vel(0.6), seed=bar * 8 + i + 4), S.T(bar, b + 2), 0.22, -0.4, 0.45)  # echo answer
    for bar in range(21, 25):
        for p in V[BATTLE_PROG[bar - 1]][2][1:]:
            mix.add(E.brass(hz(p), 3.6 * S.spb, 0.45, bright=0.4, attack=0.5), S.T(bar, 0), 0.22, 0.0, 0.45)
    ir = E.reverb_ir(2.0, rt_low=1.5, rt_high=0.6, seed=31)
    return E.eq(mix.render(ir), circular=True), S


def battle_stem(S):
    """Intensity stem: same grid/length as battle; urgency only (16th shaker, light taiko, spiccato
    low strings ostinato, high string counter-line). No new harmony."""
    S.r = np.random.default_rng(250)
    mix = E.Mix(S.length, loop=True)
    s16 = 0.25
    for bar, ch in enumerate(BATTLE_PROG, start=1):
        bnote, arp, pad = V[ch]
        for p in range(16):
            mix.add(E.shaker(S.vel(1.0 if p % 4 == 0 else 0.7), seed=5000 + bar * 16 + p), S.T(bar, p * s16), 0.45, -0.5, 0.1)
        for p, v in ((0, 1.0), (6, 0.7), (10, 0.8), (14, 0.6)):
            mix.add(E.frame_drum(S.vel(v), seed=bar * 7 + p, f=72, length=0.6), S.T(bar, p * s16), 0.4, 0.15, 0.25)
        root = hz(bnote) * 2
        for i, semis in enumerate([0, 7, 12, 7, 0, 7, 12, 7]):
            sig = E.strings(root * 2 ** (semis / 12), 0.16, 1.0, attack=0.008, release=0.08, harm=12, seed=bar * 8 + i)
            mix.add(sig, S.T(bar, i * 0.5), 0.9, 0.3 if i % 2 else -0.3, 0.2)
        third = pad[1] if ch not in ("D", "C") else pad[0]
        mix.add(E.strings(hz(third) * 4, 4 * S.spb, 0.7, attack=0.8, release=0.6, seed=bar), S.T(bar, 0, 0), 0.22, 0.55, 0.5)
    ir = E.reverb_ir(2.0, rt_low=1.5, rt_high=0.6, seed=31)
    return E.eq(mix.render(ir), circular=True)


# ===== boss ===================================================================================

BOSS_PROG = ["Dm", "Dm", "Bb", "C", "Dm", "Dm", "Bb", "A",
             "Dm", "C", "Bb", "A", "Dm", "F", "G", "A",
             "Bb", "C", "Dm", "Dm", "Bb", "C", "A", "A"]

BOSS_MELODY = [  # section B (bars 9-16), the signature theme turned heroic-minor
    (0, "D5", 1), (1, "A4", 0.5), (1.5, "D5", 0.5), (2, "E5", 1), (3, "F5", 1),
    (4, "G5", 1.5), (5.5, "F5", 0.5), (6, "E5", 2),
    (8, "D5", 1), (9, "Bb4", 1), (10, "F5", 1), (11, "E5", 1),
    (12, "E5", 2), (14, "C#5", 2),
    (16, "D5", 1), (17, "A4", 0.5), (17.5, "D5", 0.5), (18, "E5", 1), (19, "F5", 1),
    (20, "A5", 1), (21, "G5", 1), (22, "F5", 1), (23, "C5", 1),
    (24, "B4", 1), (25, "D5", 1), (26, "G5", 2),
    (28, "A4", 1), (29, "C#5", 1), (30, "E5", 2),
]


def boss():
    S = Song(128, 24, seed=300)
    mix = E.Mix(S.length, loop=True)
    s16 = 0.25
    for bar, ch in enumerate(BOSS_PROG, start=1):
        bnote, arp, pad = V[ch]
        sec = "A" if bar <= 8 else ("B" if bar <= 16 else "C")
        # driving spiccato strings, 8ths
        for i, idx in enumerate([0, 1, 2, 1, 3, 1, 2, 1]):
            sig = E.strings(hz(arp[idx]), 0.2, 1.0, attack=0.006, release=0.09, harm=12, seed=bar * 8 + i)
            mix.add(sig, S.T(bar, i * 0.5), 1.1 if i % 2 == 0 else 0.85, -0.35, 0.25)
        # pulsing bass, 8ths with accent
        bf = hz(bnote) * (2 if bnote[-1] == "1" else 1)
        for i in range(8):
            mix.add(E.bass(bf, 0.4 * S.spb, S.vel(1.0 if i % 4 == 0 else 0.75), bright=1.0), S.T(bar, i * 0.5), 0.38, 0, 0.03)
        # taiko + kick
        for p, v in ((0, 1.0), (6, 0.6), (8, 0.85), (11, 0.5), (14, 0.65)):
            mix.add(E.taiko(S.vel(v), seed=bar * 16 + p), S.T(bar, p * s16), 0.45, 0.1 if p % 2 else -0.1, 0.3)
        mix.add(E.kick(S.vel(0.8), seed=bar), S.T(bar, 0), 0.4, 0, 0.02)
        for p in (4, 12):
            mix.add(E.slap(S.vel(0.9), seed=bar * 3 + p), S.T(bar, p * s16), 0.38, 0.2, 0.3)
        for p in (2, 6, 10, 14):
            mix.add(E.hat(S.vel(0.6), seed=bar * 50 + p), S.T(bar, p * s16), 0.26, -0.5, 0.05)
        # horn stabs in section A
        if sec == "A":
            for p in pad:
                mix.add(E.brass(hz(p), 0.7 * S.spb, 0.85, bright=0.9), S.T(bar, 0), 0.28, 0.15, 0.35)
                mix.add(E.brass(hz(p), 0.4 * S.spb, 0.6, bright=0.7), S.T(bar, 2.5), 0.2, 0.15, 0.35)
        # choir + sustained horns in section C
        if sec == "C":
            for k, p in enumerate(pad):
                mix.add(E.choir(hz(p), 4 * S.spb, 1.0, seed=bar * 3 + k), S.T(bar, 0, 0), 0.5, (-0.5, 0, 0.5)[k], 0.6)
        if bar == 24:  # build into the loop start (taiko 16ths, rising, no crash)
            for p in range(8, 16):
                mix.add(E.taiko(0.4 + 0.05 * (p - 8), seed=900 + p, f=80), S.T(bar, p * s16), 0.4, 0.2, 0.3)
    # section B: heroic horn melody (lead + octave-below double)
    melody(mix, S, 9, BOSS_MELODY, _brass, 0.5, pan=0.1, send=0.3)
    melody(mix, S, 9, BOSS_MELODY, _brass, 0.3, pan=-0.15, send=0.3, octave=-1, seed=40)
    # section C: element motifs in counterpoint
    melody(mix, S, 17, [(0, "Bb3", 1), (1, "F4", 1), (2, "Bb4", 2)], _brass, 0.45, pan=-0.2, send=0.35)  # Fire
    melody(mix, S, 18, [(i * 0.5, n, 0.5) for i, n in enumerate(["G6", "E6", "C6", "G5", "E5", "C5"])], _celesta, 0.3, pan=0.4, send=0.45)  # Water
    for i in range(4):  # Earth
        mix.add(E.bass(hz("D2"), 0.9 * S.spb, 1.0, bright=1.0), S.T(19, i), 0.4, 0, 0.1)
        mix.add(E.taiko(0.8, seed=700 + i, f=55), S.T(19, i), 0.35, 0, 0.3)
    melody(mix, S, 20, [(0.5, "D5", 0.25), (0.75, "F5", 0.5), (1.5, "A5", 0.5), (2.0, "D6", 1.5)], _flute, 0.45, pan=0.25, send=0.4)  # Air
    ir = E.reverb_ir(2.2, rt_low=1.7, rt_high=0.7, seed=41)
    return E.eq(mix.render(ir), circular=True)


# ===== main ===================================================================================

def main(which):
    lines = []
    if "lobby" in which:
        m = E.master(lobby(), "etd_mus_lobby", "I", -18.0, -1.0, quality=3, loop=True)
        lines.append(E.report_line("etd_mus_lobby", m, "I", -18))
    if "battle" in which:
        x, S = battle()
        m = E.master(x, "etd_mus_battle", "I", -18.0, -1.0, quality=3, loop=True)
        lines.append(E.report_line("etd_mus_battle", m, "I", -18))
        m = E.master(battle_stem(S), "etd_mus_battle_int", "I", -20.0, -1.0, quality=3, loop=True)
        lines.append(E.report_line("etd_mus_battle_int", m, "I", -20))
    if "boss" in which:
        m = E.master(boss(), "etd_mus_boss", "I", -18.0, -1.0, quality=3, loop=True)
        lines.append(E.report_line("etd_mus_boss", m, "I", -18))
    print("\n".join(lines))


if __name__ == "__main__":
    main(sys.argv[1:] or ["lobby", "battle", "boss"])
