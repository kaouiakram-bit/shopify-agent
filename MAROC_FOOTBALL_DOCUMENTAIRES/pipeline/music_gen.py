"""Generate royalty-free background music by code (no samples, no third-party audio).

Produces slow ambient beds for documentary narration: detuned saw/sine pads through a
low-pass filter, a soft sub-bass, an optional muted pulse, and a simple feedback reverb.
Everything is synthesised here, so the channel owns the result outright (no licence,
no Content ID risk).

Usage: python music_gen.py OUT_DIR
Writes calm.wav, tension.wav, lift.wav (48 kHz stereo, ~150 s each) + music_credits.txt
"""
import os, sys
import numpy as np
import soundfile as sf

SR = 48000
rng = np.random.default_rng(1937)


def note_hz(n):  # MIDI note -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def lowpass(x, cutoff):
    # one-pole low-pass, vectorised by chunks is overkill here: simple loop on downsampled env
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def pad_voice(freq, dur, detune=0.004):
    t = np.arange(int(dur * SR)) / SR
    v = np.zeros_like(t)
    for d in (-detune, 0, detune):
        f = freq * (1 + d)
        ph = rng.uniform(0, 2 * np.pi)
        v += np.sin(2 * np.pi * f * t + ph) * 0.6 + 0.25 * np.sin(2 * np.pi * 2 * f * t + ph) + 0.1 * np.sin(2 * np.pi * 3 * f * t)
    return v / 3


def envelope(n, attack, release):
    e = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    e[:a] = np.linspace(0, 1, a) ** 2
    e[-r:] = np.linspace(1, 0, r) ** 2
    return e


def reverb(x, decay=2.8, mix=0.35):
    n = int(decay * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 6, n))
    ir /= np.sqrt((ir ** 2).sum())
    from numpy.fft import rfft, irfft
    L = len(x) + n
    nfft = 1 << (L - 1).bit_length()
    wet = irfft(rfft(x, nfft) * rfft(ir, nfft), nfft)[: len(x)]
    return (1 - mix) * x + mix * wet


def render(chords, bar, pulse=False, bass=True, bright=1.0, total=150):
    out = np.zeros(int(total * SR) + SR * 4)
    pos = 0.0
    i = 0
    while pos < total:
        ch = chords[i % len(chords)]
        seg = np.zeros(int((bar + 3) * SR))
        for n in ch:
            v = pad_voice(note_hz(n), bar + 3)
            seg += v * envelope(len(v), 1.8, 2.5)
        if bass:
            b = np.sin(2 * np.pi * note_hz(ch[0] - 12) * np.arange(len(seg)) / SR) * 0.5
            seg += b * envelope(len(b), 0.8, 2.0)
        s = int(pos * SR)
        out[s: s + len(seg)] += seg[: len(out) - s]
        pos += bar
        i += 1
    if pulse:
        t = np.arange(len(out)) / SR
        beat = 60 / 72
        env = np.exp(-((t % beat) / 0.09))
        out += 0.35 * np.sin(2 * np.pi * 55 * t) * env
    out = out[: int(total * SR)]
    # gentle low-pass (process on 4x decimated copy for speed, then upsample)
    dec = out[::4]
    dec = lowpass(dec, 1800 * bright / 4 * 4)
    out = np.interp(np.arange(len(out)), np.arange(0, len(out), 4)[: len(dec)], dec)
    out = reverb(out)
    out /= np.abs(out).max() + 1e-9
    out *= 0.6
    fade = int(3 * SR)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    # stereo: slight delay on right channel for width
    d = int(0.012 * SR)
    right = np.concatenate([np.zeros(d), out[:-d]])
    return np.stack([out, right], axis=1).astype(np.float32)


def main(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    # D minor family, slow harmonic rhythm
    calm = [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 61]]       # Dm Bb Gm A
    tension = [[50, 56, 62, 65], [49, 56, 61, 64], [50, 53, 58, 62], [45, 52, 57, 60]]    # dark, chromatic
    lift = [[50, 57, 62, 66], [55, 59, 62, 67], [52, 57, 61, 64], [57, 61, 64, 69]]      # D G A-ish, brighter
    sf.write(f"{out_dir}/calm.wav", render(calm, 8.0), SR)
    sf.write(f"{out_dir}/tension.wav", render(tension, 6.0, pulse=True, bright=0.8), SR)
    sf.write(f"{out_dir}/lift.wav", render(lift, 6.0, pulse=True, bright=1.3), SR)
    open(f"{out_dir}/music_credits.txt", "w").write(
        "Musique : composée et synthétisée par code pour la chaîne (pipeline/music_gen.py), "
        "aucun échantillon ni enregistrement tiers. Libre de droits, propriété de la chaîne.\n")
    print("ok")


if __name__ == "__main__":
    main(sys.argv[1])
