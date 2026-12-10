"""Elementals TD procedural audio toolkit (Track 8, alpha audio pack).

100 % original: every sound is computed here from sine partials, additive harmonics and seeded
white noise. No samples, no recordings, no third-party material, no imitation of existing works.

Used by:
  tools/audio/gen_music.py   lobby / battle (+ intensity stem) / boss loops
  tools/audio/gen_sfx_pack.py element + game SFX, victory/defeat stingers
  tools/audio/check_audio.py loudness / peak / loop-seam report for assets/audio/*.ogg

Only numpy and the ffmpeg binary (libvorbis encoder + ebur128 meter) are required.
"""
import os
import re
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "assets", "audio"))


# ===== basics ==================================================================================

def n_of(seconds):
    return int(round(seconds * SR))


def tvec(n):
    return np.arange(n) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


_NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def nm(name):
    """'D5', 'F#4', 'Bb3' -> MIDI number."""
    m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", name)
    if not m:
        raise ValueError(name)
    v = _NOTE[m.group(1)] + {"#": 1, "b": -1, "": 0}[m.group(2)]
    return v + 12 * (int(m.group(3)) + 1)


def hz(name):
    return mtof(nm(name))


def rng(seed):
    return np.random.default_rng(seed)


def adsr(n, a, d, s, r, curve=4.0):
    """ADSR (seconds) for n samples; the release occupies the last r seconds. Exponential-ish decay."""
    t = tvec(n)
    total = n / SR
    e = np.full(n, float(s))
    if a > 0:
        e = np.where(t < a, (t / a) ** 0.7, e)
    dm = (t >= a) & (t < a + d)
    if d > 0:
        x = (t - a) / d
        e = np.where(dm, s + (1 - s) * np.exp(-curve * x) * (1 - x), e)
    rs = max(total - r, 0)
    if r > 0:
        x = np.clip((t - rs) / r, 0, 1)
        e = np.where(t >= rs, np.minimum(e, e * (1 - x) ** 2), e)
    return e


def decay_env(n, tau, attack=0.002):
    t = tvec(n)
    e = np.exp(-t / tau)
    if attack > 0:
        e *= np.clip(t / attack, 0, 1)
    return e


def fade_tail(x, seconds=0.01):
    k = min(len(x), n_of(seconds))
    if k > 1:
        x[-k:] *= np.linspace(1, 0, k) ** 2
    return x


def phase_of(freq, n):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    return 2 * np.pi * np.cumsum(f) / SR


# ===== frequency-domain filters ================================================================

def _band_mask(freqs, lo, hi, soft=0.15):
    """Smooth band mask: lo/hi in Hz (lo=0 -> lowpass, hi=None -> highpass); soft = edge width in octaves."""
    m = np.ones_like(freqs)
    f = np.maximum(freqs, 1.0)
    if lo and lo > 0:
        m *= 1 / (1 + (lo / f) ** (1 / max(soft, 0.05)))
    if hi:
        m *= 1 / (1 + (f / hi) ** (1 / max(soft, 0.05)))
    return m


def bandpass(x, lo=0, hi=None, soft=0.5, circular=False):
    """Zero-phase band filter via FFT. soft ~0.5 -> 2nd-order-like slope; smaller = steeper."""
    n = len(x)
    N = n if circular else int(2 ** np.ceil(np.log2(n + 4096)))
    X = np.fft.rfft(x, N)
    freqs = np.fft.rfftfreq(N, 1 / SR)
    y = np.fft.irfft(X * _band_mask(freqs, lo, hi, soft), N)
    return y[:n]


def noise(n, seed):
    return rng(seed).standard_normal(n)


def sweep_noise(n, lo, hi, seed, frame=1024, soft=0.35):
    """Noise through a band filter whose edges move over time. lo/hi: scalars, arrays (len n) or
    callables of t (seconds). STFT overlap-add with a periodic Hann (COLA at 50 % hop)."""
    t = tvec(n)

    def as_arr(v):
        if callable(v):
            return np.asarray(v(t), dtype=float)
        return np.broadcast_to(np.asarray(v, dtype=float), (n,))

    lo_a, hi_a = as_arr(lo), as_arr(hi)
    hop = frame // 2
    src = noise(n + 2 * frame, seed)
    win = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(frame) / frame)
    freqs = np.fft.rfftfreq(frame, 1 / SR)
    out = np.zeros(n + 2 * frame)
    for start in range(0, n + frame, hop):
        c = min(max(start + hop - frame // 2, 0), n - 1)
        seg = src[start:start + frame] * win
        mask = _band_mask(freqs, lo_a[c], hi_a[c], soft)
        out[start:start + frame] += np.fft.irfft(np.fft.rfft(seg) * mask, frame)
    y = out[frame // 2: frame // 2 + n]
    return y / (np.std(y) + 1e-9)


def grains(n, rate, seed, lo=900, hi=3500, grain=0.007, env=None):
    """Gravel / debris: many short Hann-windowed noise grains (lower crest factor than clicks).
    env (array, len n) scales the grain density over time."""
    r = rng(seed)
    src = bandpass(r.standard_normal(n + n_of(grain) * 2), lo, hi, soft=0.4)
    src /= np.std(src) + 1e-9
    x = np.zeros(n + n_of(grain) * 2)
    g = n_of(grain)
    w = np.hanning(g)
    starts = np.nonzero(r.random(n) < rate / SR * (env if env is not None else 1.0))[0]
    for st in starts:
        x[st:st + g] += src[st:st + g] * w * r.uniform(0.4, 1.0)
    return x[:n]


def sat(x, drive=0.7):
    """Soft saturation (tanh) of a unit-variance noise: lowers its crest factor so short noisy
    sounds (flame, splash) read louder without hard limiting."""
    return np.tanh(drive * x) / drive


def crackle(n, rate, seed, lo=1800, hi=7000, density_env=None):
    """Sparse random clicks (embers, gravel, sparks): Poisson impulses through a band filter."""
    r = rng(seed)
    x = np.zeros(n)
    p = rate / SR
    hits = r.random(n) < p
    if density_env is not None:
        hits &= r.random(n) < density_env
    idx = np.nonzero(hits)[0]
    x[idx] = r.uniform(0.3, 1.0, len(idx)) * r.choice([-1, 1], len(idx))
    return bandpass(x, lo, hi, soft=0.4)


# ===== instruments (mono, additive) ===========================================================

def _partials(f0, ph, t, specs):
    """specs: list of (ratio, amp, tau). Sum of decaying sine partials below 17 kHz."""
    y = np.zeros(len(t))
    for ratio, amp, tau in specs:
        if f0 * ratio < 17000:
            y += amp * np.sin(ph * ratio) * np.exp(-t / tau)
    return y


def pluck(f, dur, vel=1.0, bright=1.0, seed=0, pos=0.23):
    """Harp / nylon-string pluck: harmonic partials, higher ones decay faster, soft finger noise."""
    n = n_of(dur + 0.05)
    t = tvec(n)
    ph = phase_of(f, n)
    specs = []
    for k in range(1, 22):
        amp = abs(np.sin(np.pi * k * pos)) / k ** 1.15 * bright ** (k / 6)
        tau = 0.9 * (f / 220) ** -0.35 / (1 + 0.35 * (k - 1) ** 1.25)
        specs.append((k, amp, tau))
    y = _partials(f, ph, t, specs)
    click = bandpass(noise(n_of(0.012), seed), 1500, 6000) * np.exp(-tvec(n_of(0.012)) / 0.002) * 0.06
    y[: len(click)] += click
    y *= adsr(n, 0.002, 0, 1, 0.04)
    return y * vel * 0.5


def marimba(f, dur=0.6, vel=1.0, seed=0):
    n = n_of(dur)
    t = tvec(n)
    ph = phase_of(f, n)
    y = _partials(f, ph, t, [(1, 1.0, 0.35 * (440 / f) ** 0.3), (3.93, 0.22, 0.06), (9.2, 0.06, 0.02)])
    hit = bandpass(noise(n_of(0.006), seed), 2000, 8000) * 0.05
    y[: len(hit)] += hit
    y *= adsr(n, 0.001, 0, 1, 0.03)
    return y * vel * 0.6


def bell(f, dur=1.6, vel=1.0, kind="celesta"):
    """celesta (soft, near-harmonic), glock (bright, inharmonic), coin (tiny metallic)."""
    n = n_of(dur)
    t = tvec(n)
    ph = phase_of(f, n)
    if kind == "celesta":
        specs = [(1, 1.0, 0.7), (2.0, 0.25, 0.25), (3.0, 0.08, 0.12), (4.1, 0.05, 0.06)]
    elif kind == "glock":
        specs = [(1, 1.0, 0.9), (2.76, 0.35, 0.25), (5.4, 0.18, 0.09), (8.93, 0.08, 0.04)]
    else:  # coin
        specs = [(1, 1.0, 0.18), (2.39, 0.6, 0.12), (3.98, 0.35, 0.07), (5.61, 0.2, 0.05)]
    y = _partials(f, ph, t, specs)
    y *= adsr(n, 0.0015, 0, 1, 0.05)
    return y * vel * 0.5


def flute(f, dur, vel=1.0, seed=0, vib=0.004, breath=0.06, attack=0.06):
    """Woodwind-like: sine-dominant harmonics, delayed vibrato, breath noise around the 2nd harmonic."""
    n = n_of(dur + 0.08)
    t = tvec(n)
    vib_amt = vib * np.clip((t - 0.18) / 0.3, 0, 1)
    fr = f * (1 + vib_amt * np.sin(2 * np.pi * 5.2 * t))
    ph = phase_of(fr, n)
    y = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.07 * np.sin(3 * ph) + 0.02 * np.sin(4 * ph)
    b = bandpass(noise(n, seed), f * 1.2, f * 4, soft=0.6)
    b /= np.std(b) + 1e-9
    y = y + breath * b * (0.6 + 0.4 * np.exp(-t / 0.08))
    y *= adsr(n, attack, 0.1, 0.85, 0.08)
    return y * vel * 0.45


def brass(f, dur, vel=1.0, bright=1.0, attack=0.035, scoop=0.03):
    """Horn-like: saw harmonics whose brightness follows an envelope (a 'filter' made additively)."""
    n = n_of(dur + 0.1)
    t = tvec(n)
    fr = f * (1 - scoop * np.exp(-t / 0.03))
    ph = phase_of(fr, n)
    B = (1.5 + 5.0 * bright * vel) * (0.55 + 0.45 * np.exp(-t / 0.25)) * np.clip(t / attack, 0.25, 1)
    y = np.zeros(n)
    for k in range(1, 18):
        if f * k > 15000:
            break
        y += np.sin(k * ph) / k * np.exp(-(k - 1) / B)
    y *= adsr(n, attack, 0.15, 0.8, 0.1)
    return y * vel * 0.4


def strings(f, dur, vel=1.0, attack=0.35, release=0.4, detune=0.004, harm=10, seed=0):
    """Soft ensemble pad: 3 detuned band-limited saws with a gentle roll-off (never the lead colour)."""
    n = n_of(dur + release)
    t = tvec(n)
    r = rng(seed)
    y = np.zeros(n)
    for d in (-detune, 0.0, detune):
        ph = phase_of(f * (1 + d) * (1 + 0.0015 * np.sin(2 * np.pi * r.uniform(4.5, 5.5) * t)), n) + r.uniform(0, 6.28)
        for k in range(1, harm + 1):
            if f * k > 12000:
                break
            y += np.sin(k * ph) / k * np.exp(-(k - 1) / 4.0)
    y *= adsr(n, attack, 0.3, 0.85, release)
    return y * vel * 0.14


def bass(f, dur, vel=1.0, bright=0.6):
    n = n_of(dur + 0.06)
    t = tvec(n)
    ph = phase_of(f, n)
    br = bright * np.exp(-t / 0.18) + 0.2
    y = np.sin(ph) + 0.45 * br * np.sin(2 * ph) + 0.25 * br * np.sin(3 * ph) + 0.1 * br * np.sin(4 * ph)
    y *= adsr(n, 0.004, 0.25, 0.7, 0.05)
    return y * vel * 0.55


def choir(f, dur, vel=1.0, vowel="ah", attack=0.4, seed=0):
    """Wordless 'ooh/aah' pad: harmonics weighted by two formant bumps, vibrato, slow attack."""
    n = n_of(dur + 0.4)
    t = tvec(n)
    F = {"ah": (750, 1200), "oo": (320, 800)}[vowel]
    y = np.zeros(n)
    r = rng(seed)
    for d in (-0.003, 0.003):
        fr = f * (1 + d) * (1 + 0.005 * np.clip(t / 0.5, 0, 1) * np.sin(2 * np.pi * r.uniform(4.8, 5.6) * t))
        ph = phase_of(fr, n) + r.uniform(0, 6.28)
        for k in range(1, 30):
            fk = f * k
            if fk > 6000:
                break
            w = np.exp(-((fk - F[0]) / 250) ** 2) + 0.6 * np.exp(-((fk - F[1]) / 300) ** 2) + 0.15 / k
            y += w * np.sin(k * ph)
    y *= adsr(n, attack, 0.2, 0.9, 0.4)
    return y * vel * 0.18


# ===== percussion (mono) =======================================================================

def kick(vel=1.0, seed=0, f_hi=120, f_lo=48, length=0.35):
    n = n_of(length)
    t = tvec(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t / 0.035)
    y = np.sin(phase_of(f, n)) * decay_env(n, 0.12, 0.001)
    y += bandpass(noise(n, seed), 1000, 5000) * np.exp(-t / 0.004) * 0.15
    return y * vel * 0.9


def frame_drum(vel=1.0, seed=0, f=92, length=0.5, slap=0.25):
    """Low hand/frame drum: membrane partials (1, 1.59, 2.14) + palm noise."""
    n = n_of(length)
    t = tvec(n)
    fr = f * (1 + 0.15 * np.exp(-t / 0.02))
    ph = phase_of(fr, n)
    y = np.sin(ph) * np.exp(-t / 0.16) + 0.35 * np.sin(1.59 * ph) * np.exp(-t / 0.07) + 0.2 * np.sin(2.14 * ph) * np.exp(-t / 0.05)
    y += bandpass(noise(n, seed), 200, 2500) * np.exp(-t / 0.012) * slap
    return y * np.clip(t / 0.001, 0, 1) * vel * 0.8


def slap(vel=1.0, seed=0, length=0.18):
    """High open hand slap on a frame drum."""
    n = n_of(length)
    t = tvec(n)
    y = bandpass(noise(n, seed), 900, 5000) * np.exp(-t / 0.03) * 0.6
    y += np.sin(phase_of(330 * (1 + 0.1 * np.exp(-t / 0.01)), n)) * np.exp(-t / 0.05) * 0.5
    return y * vel * 0.7


def snare(vel=1.0, seed=0):
    n = n_of(0.25)
    t = tvec(n)
    y = np.sin(phase_of(195 * (1 + 0.2 * np.exp(-t / 0.01)), n)) * np.exp(-t / 0.05) * 0.5
    y += bandpass(noise(n, seed), 1200, 7000) * np.exp(-t / 0.07) * 0.6
    return y * np.clip(t / 0.0008, 0, 1) * vel * 0.7


def shaker(vel=1.0, seed=0, length=0.09):
    n = n_of(length)
    t = tvec(n)
    e = np.clip(t / 0.012, 0, 1) * np.exp(-np.maximum(t - 0.012, 0) / 0.025)
    return bandpass(noise(n, seed), 4500, 12000) * e * vel * 0.35


def hat(vel=1.0, seed=0, length=0.06):
    n = n_of(length)
    t = tvec(n)
    return bandpass(noise(n, seed), 7000, None) * np.exp(-t / 0.015) * vel * 0.3


def tom(f=150, vel=1.0, seed=0):
    n = n_of(0.4)
    t = tvec(n)
    fr = f * (1 + 0.35 * np.exp(-t / 0.03))
    y = np.sin(phase_of(fr, n)) * np.exp(-t / 0.13) + 0.2 * np.sin(phase_of(fr * 1.5, n)) * np.exp(-t / 0.05)
    y += bandpass(noise(n, seed), 300, 3000) * np.exp(-t / 0.01) * 0.2
    return y * vel * 0.75


def taiko(vel=1.0, seed=0, f=62, length=1.1):
    """Big low drum: deep membrane + body resonance + stick attack noise."""
    n = n_of(length)
    t = tvec(n)
    fr = f * (1 + 0.25 * np.exp(-t / 0.04))
    ph = phase_of(fr, n)
    y = np.sin(ph) * np.exp(-t / 0.32) + 0.4 * np.sin(1.52 * ph) * np.exp(-t / 0.12) + 0.2 * np.sin(2.3 * ph) * np.exp(-t / 0.06)
    y += bandpass(noise(n, seed), 100, 1800) * np.exp(-t / 0.03) * 0.45
    return y * np.clip(t / 0.0015, 0, 1) * vel * 0.95


def swell(length, seed=0, lo=3000, hi=14000):
    """Reverse-cymbal-like noise swell (rises to the end)."""
    n = n_of(length)
    t = tvec(n)
    return sweep_noise(n, lambda tt: lo * (0.4 + 0.6 * tt / length), hi, seed) * (t / length) ** 2.5 * 0.25


# ===== mixing, space, mastering ================================================================

class Mix:
    """Stereo bus with a reverb send. loop=True wraps every event modulo the length (seamless)."""

    def __init__(self, seconds, loop=False):
        self.n = n_of(seconds)
        self.loop = loop
        self.dry = np.zeros((2, self.n))
        self.wet = np.zeros((2, self.n))

    def add(self, sig, at, gain=1.0, pan=0.0, send=0.2):
        start = n_of(at)
        lg = np.cos((pan + 1) * np.pi / 4)
        rg = np.sin((pan + 1) * np.pi / 4)
        for buf, amt in ((self.dry, 1.0), (self.wet, send)):
            if amt <= 0:
                continue
            for ch, g in ((0, lg), (1, rg)):
                self._place(buf[ch], sig * (gain * amt * g * np.sqrt(2)), start)

    def _place(self, buf, sig, start):
        n = self.n
        if self.loop:
            idx = start % n
            pos = 0
            while pos < len(sig):
                take = min(len(sig) - pos, n - idx)
                buf[idx: idx + take] += sig[pos: pos + take]
                pos += take
                idx = 0
        else:
            end = min(n, start + len(sig))
            if end > start:
                buf[start:end] += sig[: end - start]

    def render(self, ir):
        wet = np.stack([convolve(self.wet[c], ir[c], circular=self.loop) for c in range(2)])
        return self.dry + wet


def reverb_ir(seconds=1.8, rt_low=1.6, rt_high=0.7, predelay=0.018, seed=11, stereo=True, damp_hz=5500):
    """Synthetic hall/room impulse response: early taps + decorrelated exponentially decaying noise
    split in two bands (highs die faster). Normalised to unit energy."""
    n = n_of(seconds)
    t = tvec(n)
    chans = []
    for c in range(2 if stereo else 1):
        r = rng(seed + c * 101)
        lo = bandpass(r.standard_normal(n), 0, 1200)
        hi = bandpass(r.standard_normal(n), 1200, damp_hz)
        tail = lo * np.exp(-6.91 * t / rt_low) + 0.8 * hi * np.exp(-6.91 * t / rt_high)
        tail *= np.clip((t - predelay) / 0.02, 0, 1)
        for d, g in ((0.007, 0.5), (0.013, 0.35), (0.021, 0.3), (0.029, 0.22), (0.037, 0.18)):
            i = n_of(d + r.uniform(-0.002, 0.002))
            tail[i] += g * r.choice([-1, 1]) * 4
        tail /= np.sqrt(np.sum(tail ** 2)) + 1e-9
        chans.append(tail)
    return np.stack(chans) if stereo else chans[0]


def convolve(x, h, circular=False):
    if circular:
        N = len(x)
        hh = np.zeros(N)
        k = min(len(h), N)
        hh[:k] = h[:k]
        return np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(hh), N)
    N = int(2 ** np.ceil(np.log2(len(x) + len(h))))
    y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N)
    return y[: len(x)]


def eq(x, hp=40.0, low_shelf=(160.0, -3.0), high_shelf=(2800.0, 4.5), circular=False):
    """Zero-phase tone shaping for phone speakers: high-pass rumble, trim the low end, add presence.
    Shelves are smooth first-order-like curves (gain_db, corner Hz). Works on (n,) or (2, n)."""
    X = x[None, :] if x.ndim == 1 else x
    n = X.shape[1]
    N = n if circular else int(2 ** np.ceil(np.log2(n + 8192)))
    f = np.maximum(np.fft.rfftfreq(N, 1 / SR), 1.0)
    g_db = low_shelf[1] / (1 + (f / low_shelf[0]) ** 2) + high_shelf[1] / (1 + (high_shelf[0] / f) ** 2)
    H = 10 ** (g_db / 20) / (1 + (hp / f) ** 4)
    Y = np.stack([np.fft.irfft(np.fft.rfft(c, N) * H, N)[:n] for c in X])
    return Y[0] if x.ndim == 1 else Y


def soft_limit(x, ceiling_db=-1.5, block=64, circular=False):
    """Transparent peak limiter (offline): per-block gain = min required by the block and its
    neighbours, linearly interpolated, so no sample exceeds the ceiling. Works on (n,) or (2, n)."""
    c = 10 ** (ceiling_db / 20)
    mono = x.ndim == 1
    X = x[None, :] if mono else x
    n = X.shape[1]
    pk = np.max(np.abs(X), axis=0)
    nb = int(np.ceil(n / block))
    pad = np.zeros(nb * block)
    pad[:n] = pk
    bp = pad.reshape(nb, block).max(axis=1)
    g = np.minimum(1.0, c / np.maximum(bp, 1e-9))
    if circular:
        gm = np.minimum(g, np.minimum(np.roll(g, 1), np.roll(g, -1)))
    else:
        gm = np.minimum(g, np.minimum(np.concatenate([[1], g[:-1]]), np.concatenate([g[1:], [1]])))
    # smooth the release a little (attack stays instant thanks to the neighbour minimum)
    centers = (np.arange(nb) + 0.5) * block
    gs = np.interp(np.arange(n), centers, gm)
    gs = np.minimum(gs, 1.0)
    Y = X * gs
    return Y[0] if mono else Y


# ===== measurement / encoding (ffmpeg) =========================================================

def _write_wav(path, x):
    X = x[None, :] if x.ndim == 1 else x
    data = (np.clip(X.T, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(X.shape[0])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def measure_file(path):
    """EBU R128 via ffmpeg: integrated (I), max momentary (M, 400 ms) and true peak (TP), with 0.5 s
    of silence padded so clips shorter than one 400 ms block are measured completely."""
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-loglevel", "verbose", "-i", path,
           "-af", "apad=pad_dur=0.5,ebur128=peak=true:framelog=verbose", "-f", "null", "-"]
    err = subprocess.run(cmd, capture_output=True, text=True).stderr
    ms = [float(v) for v in re.findall(r"M:\s*(-?[\d.]+)", err)]
    i = re.findall(r"I:\s*(-?[\d.]+) LUFS", err)
    tp = re.findall(r"Peak:\s*(-?[\d.]+|-inf) dBFS", err)
    return {
        "I": float(i[-1]) if i else float("nan"),
        "M": max(ms) if ms else float("nan"),
        "TP": float(tp[-1]) if tp and tp[-1] != "-inf" else -99.0,
    }


def measure(x):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "m.wav")
        _write_wav(p, x)
        return measure_file(p)


def encode_ogg(x, path, quality):
    X = x[None, :] if x.ndim == 1 else x
    raw = np.ascontiguousarray(X.T.astype("<f4")).tobytes()
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(SR),
           "-ac", str(X.shape[0]), "-i", "pipe:0", "-c:a", "libvorbis", "-q:a", str(quality),
           "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", path]
    subprocess.run(cmd, input=raw, check=True)


def master(x, name, metric, target, tp_max, quality, loop=False, max_limit_db=3.0):
    """Normalise `x` so `metric` ('I' or 'M') hits `target` LUFS with true peak <= tp_max dBTP
    (measured on the encoded OGG), then write assets/audio/<name>.ogg. Returns the final measurement.
    The limiter may shave at most `max_limit_db` off the peaks; a very short or very peaky sound
    that would need more stays below its target instead of being squashed (reported)."""
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + ".ogg")
    x = x / (np.max(np.abs(x)) + 1e-9)
    g = 10 ** ((target - measure(x)[metric]) / 20)
    ceiling = tp_max - 0.5
    y = x
    for _ in range(16):
        y = soft_limit(x * g, ceiling, circular=loop)
        encode_ogg(y, path, quality)
        m = measure_file(path)  # judge the file that will actually be uploaded
        if m["TP"] > tp_max:
            ceiling -= (m["TP"] - tp_max) + 0.1
        elif abs(m[metric] - target) > 0.3:
            g_cap = 10 ** ((ceiling + max_limit_db) / 20)  # x is peak-normalised to 1.0
            g_new = min(g * 10 ** ((target - m[metric]) / 20), g_cap)
            if abs(g_new - g) < 1e-6:
                break
            g = g_new
        else:
            break
    m["bytes"] = os.path.getsize(path)
    m["limit_db"] = max(0.0, 20 * np.log10(np.max(np.abs(x * g)) / 10 ** (ceiling / 20)))  # peak reduction
    m["seconds"] = (y.shape[-1]) / SR
    return m


def report_line(name, m, metric, target):
    return f"{name:28s} {m['seconds']:6.2f}s {m['bytes'] / 1024:7.1f} KB  I {m['I']:6.1f}  Mmax {m['M']:6.1f}  TP {m['TP']:5.1f}  limiter {m['limit_db']:4.1f} dB  ({metric} target {target})"
