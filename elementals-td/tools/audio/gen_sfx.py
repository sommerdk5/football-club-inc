"""Procedurally synthesises the alpha mini sound pack (owner decision D-AUDIO-MINI).

100 % original: generated from sine/saw oscillators and noise by this script; no samples.
Output: 44.1 kHz mono 16-bit WAV in assets/audio/ (then converted to OGG with ffmpeg).
Run: python3 tools/audio/gen_sfx.py
"""
import os, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "audio")


def env(n, a, d, s_level, r, total):
    """ADSR envelope in seconds for n samples."""
    t = np.arange(n) / SR
    e = np.ones(n) * s_level
    e = np.where(t < a, t / max(a, 1e-6), e)
    dm = (t >= a) & (t < a + d)
    e = np.where(dm, 1 - (1 - s_level) * (t - a) / max(d, 1e-6), e)
    rs = total - r
    e = np.where(t >= rs, s_level * np.clip(1 - (t - rs) / max(r, 1e-6), 0, 1), e)
    return e


def osc(freq, n, kind="sine", phase=0.0):
    f = np.broadcast_to(freq, (n,)).astype(float)
    ph = 2 * np.pi * np.cumsum(f) / SR + phase
    if kind == "sine":
        return np.sin(ph)
    if kind == "saw":  # band-limited-ish: sum of 8 harmonics
        return sum(np.sin(k * ph) / k for k in range(1, 9)) * 0.6
    raise ValueError(kind)


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def norm(x, peak=0.89):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def write(name, x):
    os.makedirs(OUT, exist_ok=True)
    data = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def wave_start():
    # Short rising two-note horn call: A3 -> E4, warm saw through a lowpass.
    total = 1.3
    n = int(SR * total)
    t = np.arange(n) / SR
    f1 = np.where(t < 0.45, 220.0, 329.63)
    glide = np.clip((t - 0.40) / 0.08, 0, 1)
    f = 220.0 + (329.63 - 220.0) * glide
    body = osc(f, n, "saw") + 0.5 * osc(f * 2, n, "sine") + 0.3 * osc(f * 0.5, n, "sine")
    body = lowpass(body, 1800)
    x = body * env(n, 0.04, 0.2, 0.75, 0.45, total)
    return norm(x, 0.85)


def life_lost():
    # Short descending "thud-blip": pitch drop 520 -> 160 Hz plus a soft noise click.
    total = 0.38
    n = int(SR * total)
    t = np.arange(n) / SR
    f = 160 + 360 * np.exp(-t * 12)
    tone = osc(f, n, "sine") + 0.25 * osc(f * 2, n, "sine")
    rng = np.random.default_rng(7)
    click = lowpass(rng.standard_normal(n), 2500) * np.exp(-t * 60) * 0.6
    x = (tone + click) * env(n, 0.003, 0.05, 0.7, 0.2, total)
    return norm(x, 0.85)


def wave_clear():
    # Bright ascending bell arpeggio C5 E5 G5 C6 (sine + inharmonic partial, exponential decay).
    total = 1.1
    n = int(SR * total)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
        start = int(SR * 0.09 * i)
        m = n - start
        tt = t[:m]
        bell = np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt * 6)
        x[start:] += bell * np.exp(-tt * 4.5) * (0.8 + 0.07 * i)
    x *= env(n, 0.002, 0.0, 1.0, 0.15, total)
    return norm(x, 0.8)


if __name__ == "__main__":
    write("etd_wave_start", wave_start())
    write("etd_life_lost", life_lost())
    write("etd_wave_clear", wave_clear())
    print("written to", os.path.abspath(OUT))
