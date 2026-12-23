"""Optional offline renderer: Python 3.10+, NumPy, FFmpeg with libmp3lame.

Run python tools/music_box.py to reproduce the five stereo recordings.
All voices, key noises and room reflections are synthesized here.
"""
from functools import lru_cache
from pathlib import Path
import re
import subprocess
import sys
import numpy as np
from carols import TUNES


OUT = Path(__file__).resolve().parents[1] / "assets" / "music"
SR = 48000
TAU = 2 * np.pi
SCALE = [0, 2, 4, 5, 7, 9, 11]
# Bass plus five tines, in semitones relative to the tonic.
CHORDS = {
    "C":   [-24, -17, -12, -8, -5, 0],
    "C/E": [-20, -12, -8, -5, 0, 4],
    "C/G": [-17, -12, -8, -5, 0, 4],
    "C7":  [-24, -17, -10, -8, -5, -2],
    "Dm":  [-22, -15, -10, -7, -3, 2],
    "D7":  [-22, -15, -12, -6, -3, 2],
    "E7":  [-20, -13, -10, -8, -4, 2],
    "F":   [-19, -12, -7, -3, 0, 5],
    "G":   [-17, -13, -10, -5, -1, 2],
    "G7":  [-17, -10, -7, -5, -1, 2],
    "Am":  [-27, -20, -15, -12, -8, -3],
}


def degree(symbol):
    step = int(symbol.strip("#+-")) - 1
    return SCALE[step] + symbol.count("#") + 12 * (symbol.count("+") - symbol.count("-"))


def accompaniment(chords, size, ornate):
    """(pulse, chord index, dynamics). Let the comb ring between notes."""
    parts = chords.split()
    if len(parts) == 3:
        lengths = [1, 1, 2]
    elif len(parts) == 2 and size == 3:
        lengths = [1, 2] if chords == "G7 C" else [2, 1]
    else:
        lengths = [size // len(parts)] * len(parts)
    patterns = {
        1: [0, 2] if ornate else [0],
        2: [0, 1, 3, 2] if ornate else [0, 2],
        3: [0, 1, 3, 4, 2, 1] if ornate and size != 6 else [0, 2, 3],
        4: [0, 1, 3, 2, 1, 2, 4, 2] if ornate else [0, 3, 1, 2],
        6: [0, 1, 3, 4, 3, 2] if ornate else [0, 1, 2, 3, 2, 1],
    }
    at = 0
    for chord, length in zip(parts, lengths):
        shape = CHORDS[chord]
        seq = patterns[length]
        for i, index in enumerate(seq):
            off = length * i / len(seq)
            volume = .81 if i == 0 else .52 if off % 1 == 0 else .36
            yield at + off, shape[index], volume
        if length >= 3 and size != 6 and not ornate:
            yield at + 1.024, shape[2], .30
        at += length


def performance(song, rng):
    events, cursor = [], .10
    pulse = 60 / song.pulse
    pickup = not song.bars[0][0]
    count = len(song.bars) - int(pickup)
    for bar, (chords, notes) in enumerate(song.bars):
        i = bar - int(pickup)
        final = i == count - 1
        size = song.meter if chords else 1
        # A slight breath at the end of each phrase, with a winding-down coda.
        rate = pulse * (1 - .014 * np.sin(i * .92) + .03 * (i % 4 == 3)
                        + (.24 if final else .09 if i == count - 2 else 0))
        ornate = (i >= count / 2 if song.file != "jingle-bells" else i not in range(16, 32))
        dynamic = .91 + .08 * np.sin(i * .72) + .07 * ornate

        def add(beat, note, level, voice):
            onset = cursor + beat * rate + rng.uniform(-.006, .006)
            strength = dynamic * level * rng.uniform(.94, 1.06)
            events.append((onset, song.tonic + note, strength, voice))

        beat = 0
        for token in notes.split():
            symbol, _, length = token.partition(":")
            length = float(length or 1)
            n = degree(symbol)
            level = 1.0 if length >= 1 else .84
            add(beat, n, level * (1.09 if beat == 0 else 1), "comb")
            if ornate and (length >= 1 or beat == 0):
                add(beat + .026, n - 12, .39, "harp")
            if ornate and length >= 2 and not final:
                add(beat + .048, n + 12, .18, "chime")
            beat += length
        assert beat == size, (song.title, i, notes, beat)

        if final:
            # Let the last tonic come to rest over an upward roll.
            if chords == "G7 C":
                add(0, -17, .65, "harp")
                add(.35, -7, .38, "harp")
            start = float(chords == "G7 C")
            gap = min(.35, (size - start) / 6)
            for k, n in enumerate([-24, -17, -12, -8, -5, 0, 12]):
                add(start + gap * k, n, .74 - k * .065, "harp" if k < 4 else "chime")
        elif chords:
            for off, n, strength in accompaniment(chords, size, ornate):
                add(off + .017, n, strength, "harp")
            # Answer sustained notes with a light, rising treble figure.
            if i % 4 == 3 and float(notes.split()[-1].partition(":")[2] or 1) >= 2:
                harmony = CHORDS[chords.split()[-1]]
                for j, k in enumerate([2, 3, 4, 5]):
                    add(size - 1.48 + .33 * j, harmony[k] + 12, .27 - .023 * j, "chime")
        cursor += size * rate
    return sorted(events)


def ramp(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def seconds(sec):
    return int(round(sec * SR))


@lru_cache(None)
def pluck(midi, voice, bright):
    """Tuned steel tine, short inharmonic modes, resonator and pin contact."""
    rng = np.random.default_rng(1701 + midi)
    f = 440 * 2 ** ((midi - 69 + rng.uniform(-.023, .023)) / 12)
    t = np.arange(seconds(4)) / SR
    phase = TAU * f * t
    bass = voice == "harp"
    high = voice == "chime"
    sharpness = (.53 if bass else 1.23 if high else 1) * bright
    decay = (660 / f) ** .31 * (.45 if bass else .63 if high else .53)
    # Frequency ratios, initial amplitudes and relative decay times.
    modes = [(1, 1, 1), (1.0027, .16, 1.34), (2.002, .22, .53),
             (3.009, .075, .36), (4.17, .042, .15), (6.24, .30, .13),
             (9.16, .064, .092), (17.45, .074, .064)]
    sample = np.zeros_like(t)
    for ratio, amp, life in modes:
        if ratio * f > 15200:
            continue
        if ratio >= 2:
            amp *= sharpness / (1 + (ratio * f / 6700) ** 2)
        sample += amp * np.sin(phase * ratio + rng.uniform(-.2, .2)) * np.exp(-t / (life * decay))
    sample *= ramp(t / (.004 if bass else .0014)) * ramp((4 - t) / .035)
    strike = t[:seconds(.055)]
    tick = np.diff(rng.standard_normal(len(strike) + 1))
    tick = .045 * tick + .10 * np.sin(strike * TAU * 2670) + .16 * np.sin(strike * TAU * 538)
    sample[:len(tick)] += sharpness * tick * np.exp(-strike * 155) * ramp(strike / .0007)
    return (sample * (660 / f) ** .16).astype("f4")


def room(dry, rng):
    """Small wooden case with a wider, darker stereo tail."""
    wet = np.zeros_like(dry)
    t = np.arange(seconds(1.8)) / SR
    for channel in (0, 1):
        noise = rng.normal(size=len(t))
        noise = np.convolve(noise, [.09, .24, .34, .24, .09], mode="same")
        ir = noise * ramp((t - .021) / .041) * np.exp(-5.1 * t)
        ir *= .71 / np.linalg.norm(ir)
        for ms, amp in [(8, .21), (16, .19), (27, .13), (39, .11), (58, .08)]:
            ir[seconds(.001 * (ms + rng.uniform(-2, 2)))] += amp
        signal = dry[:, channel] * .80 + dry[:, 1 - channel] * .20
        block = 1 << 18
        spectrum = np.fft.rfft(ir, block)
        hop = block - len(ir) + 1
        for j in range(0, len(dry), hop):
            x = np.fft.rfft(signal[j:j+hop], block)
            segment = wet[j:j+block, channel]
            segment += np.fft.irfft(x * spectrum, block)[:len(segment)]
    return wet


def render(song):
    rng = np.random.default_rng(1225 + song.pulse)
    events = performance(song, rng)
    dry = np.zeros((seconds(events[-1][0] + 3.1), 2), dtype="f4")
    repeats = {}
    for onset, midi, level, voice in reversed(events):
        start = seconds(onset)
        sample = pluck(midi, voice, song.brightness)
        # Dampen the previous strike as the cylinder re-engages that tine.
        next_hit = repeats.get((midi, voice), len(dry)) - start
        repeats[midi, voice] = start
        n = min(len(sample), len(dry) - start, next_hit + seconds(.028))
        tone = sample[:n] * level
        if next_hit < n:
            tone[next_hit:] *= np.linspace(1, 0, n - next_hit)
        pan = np.clip((midi - song.tonic) * .019 + (.42 if voice == "chime" else .04), -.51, .55)
        angle = (1 + pan) * np.pi / 4
        dry[start:start+n, 0] += tone * np.cos(angle)
        dry[start:start+n, 1] += tone * np.sin(angle)
    pluck.cache_clear()
    mix = dry + (.42 if song.brightness > 1 else .54) * room(dry, rng)
    mix[-SR:] *= ramp(np.linspace(1, 0, SR))[:, None]
    mix /= np.max(np.abs(mix))
    return mix


def encode(song, mix):
    command = ["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR),
               "-ac", "2", "-channel_layout", "stereo", "-i", "pipe:0"]
    report = subprocess.run(command + ["-af", "ebur128=peak=true:framelog=verbose",
                            "-f", "null", "-"], input=mix.tobytes(), capture_output=True, check=True)
    text = report.stderr.decode("utf-8", "replace")
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", text)[-1])
    # A little headroom for lossy encoding and brighter notes in the upper register.
    mix = .90 * np.tanh(mix * 10 ** ((-19.3 - lufs) / 20) / .90)
    path = OUT / (song.file + ".mp3")
    subprocess.run(command + ["-loglevel", "error", "-metadata", "title=" + song.title,
                   "-metadata", "album=Christmas Music Box", "-c:a", "libmp3lame",
                   "-b:a", "112k", "-ar", str(SR), "-ac", "2", "-y", str(path)],
                   input=mix.astype("<f4").tobytes(), check=True)
    print(f"{path.name}   {len(mix) / SR:.2f}s   {path.stat().st_size / 1024:.0f} KiB", flush=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for tune in TUNES:
        if len(sys.argv) == 1 or tune.file in sys.argv[1:]:
            encode(tune, render(tune))
