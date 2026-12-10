"""QA report for assets/audio/*.ogg (Track 8): duration, size, loudness (EBU R128 via ffmpeg),
true peak, spectral balance and - for music loops - the loop seam.

Seam check: the decoded file is treated as a loop; the jump between the last and the first sample is
compared to the largest sample-to-sample step around it; the RMS of the last and first 100 ms is
shown for information (a downbeat at the loop start legitimately makes the start louder).
A seamless loop has a seam step ratio <= ~1 (the seam is no larger than its neighbours' steps).

Run: python3 tools/audio/check_audio.py
"""
import glob
import os
import subprocess

import numpy as np

import etd_synth as E

BANDS = [(20, 150), (150, 600), (600, 2500), (2500, 8000), (8000, 20000)]


def decode(path):
    raw = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(E.SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="<f4").astype(float)


def balance(x):
    X = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / E.SR)
    tot = X.sum() + 1e-12
    return [100 * X[(f >= lo) & (f < hi)].sum() / tot for lo, hi in BANDS]


def seam(x):
    w = 64  # local neighbourhood: the seam step vs the largest step in the 64 samples around it
    local = np.abs(np.diff(np.concatenate([x[-w:], x[:w]])))
    typical = np.max(np.delete(local, w - 1)) + 1e-9
    jump = abs(x[0] - x[-1])
    k = E.n_of(0.1)
    r1 = np.sqrt(np.mean(x[-k:] ** 2)) + 1e-9
    r2 = np.sqrt(np.mean(x[:k] ** 2)) + 1e-9
    return jump / typical, 20 * np.log10(r2 / r1)


def main():
    print(f"{'file':30s} {'sec':>6s} {'KB':>7s} {'I':>6s} {'Mmax':>6s} {'TP':>5s}   bands% <150/150-600/600-2.5k/2.5-8k/>8k   seam")
    total = 0
    for path in sorted(glob.glob(os.path.join(E.OUT, "*.ogg"))):
        name = os.path.basename(path)
        m = E.measure_file(path)
        x = decode(path)
        kb = os.path.getsize(path) / 1024
        total += kb
        b = "/".join(f"{v:4.1f}" for v in balance(x))
        s = ""
        if "_mus_" in name:
            ratio, rms = seam(x)
            s = f"step x{ratio:.1f}, rms {rms:+.1f} dB"
        print(f"{name:30s} {len(x) / E.SR:6.2f} {kb:7.1f} {m['I']:6.1f} {m['M']:6.1f} {m['TP']:5.1f}   {b}   {s}")
    print(f"total {total:.0f} KB")


if __name__ == "__main__":
    main()
