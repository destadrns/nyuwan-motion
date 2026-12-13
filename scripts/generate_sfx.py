"""Pure-stdlib 48kHz stereo procedural SFX & ambient bed studio for Nyuwanlex.

Generates 48 genre-adaptive SFX cues across 6 sound design profiles + 4 subtle loopable
background mood beds (52 total stereo WAV assets) into public/sfx/.
"""
import math
import random
import struct
import wave
from pathlib import Path

SR = 48000
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "sfx"


def _fade(samples: list[float], fade_in_ms: float = 3.0, fade_out_ms: float = 6.0) -> list[float]:
    n = len(samples)
    fi = min(n // 2, max(1, int(SR * fade_in_ms / 1000.0)))
    fo = min(n // 2, max(1, int(SR * fade_out_ms / 1000.0)))
    out = list(samples)
    for i in range(fi):
        out[i] *= i / fi
    for i in range(fo):
        out[n - 1 - i] *= i / fo
    return out


def _stereo(left: list[float], right: list[float] | None = None, spread_ms: float = 0.0) -> tuple[list[float], list[float]]:
    if right is not None:
        return left, right
    if spread_ms <= 0.0:
        return left, left
    shift = max(1, int(SR * spread_ms / 1000.0))
    r = [0.0] * shift + left[:-shift] if shift < len(left) else left
    return left, r


def write_wav(name: str, audio: list[float] | tuple[list[float], list[float]], target_peak: float = 0.86) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if isinstance(audio, tuple):
        left, right = _fade(audio[0]), _fade(audio[1])
    else:
        left = _fade(audio)
        right = left
    n = min(len(left), len(right))
    peak = max((max(abs(left[i]), abs(right[i])) for i in range(n)), default=1.0) or 1.0
    scale = target_peak / peak if peak > 1e-6 else 1.0
    data = bytearray(n * 4)
    for i in range(n):
        lv = max(-1.0, min(1.0, left[i] * scale))
        rv = max(-1.0, min(1.0, right[i] * scale))
        struct.pack_into("<hh", data, i * 4, int(lv * 32767), int(rv * 32767))
    with wave.open(str(OUT_DIR / f"{name}.wav"), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data)


# ==============================================================================
# 0. CORE UNIVERSAL (13 backward-compatible studio cues, upgraded to 48kHz stereo)
# ==============================================================================
def gen_whoosh():
    dur = 0.38
    n = int(SR * dur)
    rng = random.Random(42)
    l, r, lp_l, lp_r = [], [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        env = math.sin(math.pi * p) ** 1.5
        cut = 0.03 + 0.30 * math.sin(math.pi * p)
        lp_l += cut * (rng.uniform(-1, 1) - lp_l)
        lp_r += cut * (rng.uniform(-1, 1) - lp_r)
        tone = math.sin(2 * math.pi * (135 + 420 * p) * t) * 0.14
        pan_l = math.cos(p * math.pi * 0.5) * 0.4 + 0.6
        pan_r = math.sin(p * math.pi * 0.5) * 0.4 + 0.6
        l.append((lp_l * 0.85 + tone) * env * pan_l)
        r.append((lp_r * 0.85 + tone) * env * pan_r)
    return l, r


def gen_pop():
    dur = 0.14
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        ph += 2 * math.pi * (220 + 640 * math.exp(-t * 28)) / SR
        out.append(math.sin(ph) * math.exp(-t * 26))
    return _stereo(out, spread_ms=1.2)


def gen_click():
    dur = 0.055
    n = int(SR * dur)
    rng = random.Random(7)
    return [
        (math.sin(2 * math.pi * 1950 * (i / SR)) * 0.6 + rng.uniform(-0.35, 0.35)) * math.exp(-(i / SR) * 95)
        for i in range(n)
    ]


def gen_tick():
    dur = 0.042
    n = int(SR * dur)
    return [math.sin(2 * math.pi * 2850 * (i / SR)) * math.exp(-(i / SR) * 125) for i in range(n)]


def gen_thud():
    dur = 0.28
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        ph += 2 * math.pi * (52 + 135 * math.exp(-t * 24)) / SR
        out.append(math.tanh(math.sin(ph) * 1.7) * math.exp(-t * 13.5))
    return _stereo(out, spread_ms=2.0)


def gen_chime():
    dur = 0.72
    n = int(SR * dur)
    freqs = (523.25, 659.25, 783.99, 1046.5, 1318.5)
    l, r = [], []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 4.8)
        sl = sum(math.sin(2 * math.pi * f * t) / (idx + 1) for idx, f in enumerate(freqs))
        sr = sum(math.sin(2 * math.pi * (f * 1.003) * t + 0.3) / (idx + 1) for idx, f in enumerate(freqs))
        l.append(sl * 0.4 * env)
        r.append(sr * 0.4 * env)
    return l, r


def gen_glitch():
    dur = 0.20
    n = int(SR * dur)
    rng = random.Random(99)
    l, r = [], []
    for i in range(n):
        t = i / SR
        gate = 1.0 if (int(t * 58) % 2 == 0) else 0.15
        sq = 1.0 if math.sin(2 * math.pi * (380 + (i % 7) * 95) * t) >= 0 else -1.0
        env = math.exp(-t * 13) * gate
        l.append((sq * 0.45 + rng.uniform(-0.4, 0.4)) * env)
        r.append((-sq * 0.4 + rng.uniform(-0.4, 0.4)) * env)
    return l, r


def gen_sparkle():
    dur = 0.48
    n = int(SR * dur)
    notes = (1046.5, 1318.5, 1568.0, 2093.0, 2637.0)
    l, r = [], []
    for i in range(n):
        t = i / SR
        sl = sr = 0.0
        for idx, f in enumerate(notes):
            dt = t - idx * 0.045
            if dt >= 0:
                v = math.sin(2 * math.pi * f * dt) * math.exp(-dt * 12) * 0.32
                w = 0.25 + 0.75 * (idx / (len(notes) - 1))
                sl += v * (1.1 - w * 0.5)
                sr += v * (0.6 + w * 0.5)
        l.append(sl)
        r.append(sr)
    return l, r


def gen_keystroke():
    dur = 0.048
    n = int(SR * dur)
    rng = random.Random(19)
    return [
        (math.sin(2 * math.pi * 1180 * (i / SR)) * 0.45 + rng.uniform(-0.55, 0.55)) * math.exp(-(i / SR) * 110)
        for i in range(n)
    ]


def gen_heartbeat():
    dur = 0.58
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = 0.0
        for offset, amp in ((0.0, 1.0), (0.165, 0.72)):
            dt = t - offset
            if dt >= 0:
                s += math.sin(2 * math.pi * (46 + 44 * math.exp(-dt * 28)) * dt) * math.exp(-dt * 17) * amp
        out.append(math.tanh(s * 1.9))
    return _stereo(out, spread_ms=2.5)


def gen_flatline():
    dur = 0.85
    n = int(SR * dur)
    return [math.sin(2 * math.pi * 980 * (i / SR)) * 0.42 for i in range(n)]


def gen_riser():
    dur = 0.85
    n = int(SR * dur)
    rng = random.Random(77)
    l, r, lp_l, lp_r = [], [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        cut = 0.02 + 0.36 * (p ** 2)
        lp_l += cut * (rng.uniform(-1, 1) - lp_l)
        lp_r += cut * (rng.uniform(-1, 1) - lp_r)
        sub = math.sin(2 * math.pi * (62 + 250 * (p ** 2)) * t) * 0.35
        env = (p ** 1.7) * (1.0 if p < 0.94 else (1.0 - p) / 0.06)
        l.append((lp_l * 0.72 + sub) * env)
        r.append((lp_r * 0.72 + sub) * env)
    return l, r


def gen_slam():
    dur = 0.52
    n = int(SR * dur)
    rng = random.Random(101)
    ph = 0.0
    l, r = [], []
    for i in range(n):
        t = i / SR
        ph += 2 * math.pi * (36 + 185 * math.exp(-t * 32)) / SR
        sub = math.tanh(math.sin(ph) * 2.3) * math.exp(-t * 8.0)
        l.append(sub * 0.85 + rng.uniform(-1, 1) * math.exp(-t * 48) * 0.58)
        r.append(sub * 0.85 + rng.uniform(-1, 1) * math.exp(-t * 45) * 0.58)
    return l, r


# ==============================================================================
# 1. EDITORIAL / DOCUMENTARY / ARCHIVAL / DAN KOE (7 cues)
# ==============================================================================
def gen_paper_flip():
    dur = 0.24
    n = int(SR * dur)
    rng = random.Random(201)
    l, r = [], []
    hp_l = lp_l = hp_r = lp_r = 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        # Crisp papery bandpassed flutter with two micro-creases
        env = (math.exp(-((p - 0.22) ** 2) / 0.018) * 0.75 + math.exp(-((p - 0.62) ** 2) / 0.025)) * (1 - p * 0.4)
        nl, nr = rng.uniform(-1, 1), rng.uniform(-1, 1)
        hp_l = 0.72 * hp_l + 0.28 * nl
        lp_l += 0.42 * ((nl - hp_l) - lp_l)
        hp_r = 0.72 * hp_r + 0.28 * nr
        lp_r += 0.42 * ((nr - hp_r) - lp_r)
        l.append(lp_l * env)
        r.append(lp_r * env)
    return l, r


def gen_paper_tear():
    dur = 0.34
    n = int(SR * dur)
    rng = random.Random(202)
    out, prev = [], 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        # Ripping micro-impulses speeding up
        rip = 0.45 + 0.55 * (1.0 if math.sin(2 * math.pi * (42 + 65 * p) * t) > 0 else 0.2)
        noise = rng.uniform(-1, 1)
        hp = noise - prev * 0.82
        prev = noise
        env = math.sin(math.pi * p) ** 0.7 * rip
        out.append(hp * env * 0.75)
    return _stereo(out, spread_ms=1.8)


def gen_shutter_snap():
    dur = 0.17
    n = int(SR * dur)
    rng = random.Random(203)
    out = []
    for i in range(n):
        t = i / SR
        # Dual DSLR curtain click: open at 0.00s, close at 0.055s
        s = 0.0
        for off, freq, amp in ((0.0, 2400, 1.0), (0.055, 1850, 0.82)):
            dt = t - off
            if dt >= 0:
                burst = (rng.uniform(-1, 1) * 0.7 + math.sin(2 * math.pi * freq * dt) * 0.45) * math.exp(-dt * 120)
                body = math.sin(2 * math.pi * 310 * dt) * math.exp(-dt * 70) * 0.35
                s += (burst + body) * amp
        out.append(s)
    return _stereo(out, spread_ms=1.0)


def gen_typewriter_clack():
    dur = 0.11
    n = int(SR * dur)
    rng = random.Random(204)
    out = []
    for i in range(n):
        t = i / SR
        strike = (rng.uniform(-1, 1) * 0.65 + math.sin(2 * math.pi * 1650 * t) * 0.5) * math.exp(-t * 140)
        metal = math.sin(2 * math.pi * 4120 * t) * math.exp(-t * 55) * 0.25
        out.append(strike + metal)
    return _stereo(out, spread_ms=0.8)


def gen_marker_scribble():
    dur = 0.32
    n = int(SR * dur)
    rng = random.Random(205)
    out, lp = [], 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        squeak = math.sin(2 * math.pi * (1450 + 380 * math.sin(p * 14)) * t) * 0.14
        lp += 0.24 * (rng.uniform(-1, 1) - lp)
        env = math.sin(math.pi * p) ** 0.8 * (0.65 + 0.35 * math.sin(p * 18))
        out.append((lp * 0.85 + squeak) * env)
    return _stereo(out, spread_ms=2.2)


def gen_clock_tick():
    dur = 0.26
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = 0.0
        for off, f in ((0.0, 2200), (0.12, 1750)):
            dt = t - off
            if dt >= 0:
                s += (math.sin(2 * math.pi * f * dt) + 0.4 * math.sin(2 * math.pi * f * 2.1 * dt)) * math.exp(-dt * 150)
        out.append(s)
    return _stereo(out, spread_ms=1.5)


def gen_vinyl_drop():
    dur = 0.45
    n = int(SR * dur)
    rng = random.Random(207)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        ph += 2 * math.pi * (42 + 120 * math.exp(-t * 11)) / SR
        crackle = (rng.uniform(-1, 1) if rng.random() < 0.015 else 0.0) * 0.45
        out.append(math.sin(ph) * math.exp(-t * 6.5) * 0.85 + crackle)
    return _stereo(out, spread_ms=3.0)


# ==============================================================================
# 2. CARTOON / STICK-FIGURE / VIBRANT POP (6 cues)
# ==============================================================================
def gen_boing():
    dur = 0.42
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        wobble = math.sin(2 * math.pi * 16.5 * t) * 85 * math.exp(-t * 4.5)
        freq = 170 + 190 * (1 - math.exp(-t * 12)) + wobble
        ph += 2 * math.pi * max(60, freq) / SR
        out.append((math.sin(ph) + 0.25 * math.sin(2 * ph)) * math.exp(-t * 5.2))
    return _stereo(out, spread_ms=2.0)


def gen_cartoon_zip():
    dur = 0.22
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        p = t / dur
        freq = 280 * (7.5 ** p)
        ph += 2 * math.pi * freq / SR
        env = math.sin(math.pi * p) ** 0.7
        out.append((math.sin(ph) * 0.8 + math.sin(2 * ph) * 0.2) * env)
    return _stereo(out, spread_ms=1.5)


def gen_bubble_pop():
    dur = 0.11
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        p = t / dur
        ph += 2 * math.pi * (340 + 780 * (p ** 1.6)) / SR
        out.append(math.sin(ph) * math.sin(math.pi * p) ** 0.8 * math.exp(-t * 18))
    return _stereo(out, spread_ms=1.4)


def gen_woodblock():
    dur = 0.13
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = math.sin(2 * math.pi * 760 * t) * 0.75 + math.sin(2 * math.pi * 1590 * t) * 0.35
        out.append(s * math.exp(-t * 42))
    return _stereo(out, spread_ms=1.6)


def gen_comedy_ding():
    dur = 0.58
    n = int(SR * dur)
    l, r = [], []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 5.5)
        sl = (math.sin(2 * math.pi * 1396.9 * t) + 0.45 * math.sin(2 * math.pi * 2793.8 * t) + 0.2 * math.sin(2 * math.pi * 4190 * t)) * env
        sr = (math.sin(2 * math.pi * 1401.0 * t) + 0.45 * math.sin(2 * math.pi * 2800.0 * t) + 0.2 * math.sin(2 * math.pi * 4202 * t)) * env
        l.append(sl * 0.55)
        r.append(sr * 0.55)
    return l, r


def gen_whip_crack():
    dur = 0.24
    n = int(SR * dur)
    rng = random.Random(306)
    out, lp = [], 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        swish = (math.sin(math.pi * min(1.0, p / 0.65)) ** 1.4) * 0.55 if p < 0.65 else 0.0
        crack = math.exp(-((t - 0.15) ** 2) / 0.00008) * 1.4
        n_raw = rng.uniform(-1, 1)
        lp += (0.08 + 0.55 * p) * (n_raw - lp)
        out.append(lp * swish + n_raw * crack)
    return _stereo(out, spread_ms=1.8)


# ==============================================================================
# 3. COSMIC / KURZGESAGT / SCIENCE (6 cues)
# ==============================================================================
def gen_cosmic_swell():
    dur = 0.95
    n = int(SR * dur)
    chord = (220.0, 277.18, 329.63, 440.0, 659.25)
    l, r = [], []
    for i in range(n):
        t = i / SR
        p = t / dur
        env = math.sin(math.pi * p) ** 1.4
        sl = sum(math.sin(2 * math.pi * f * (1 + 0.02 * p) * t) for f in chord) / len(chord)
        sr = sum(math.sin(2 * math.pi * f * (1.004 + 0.02 * p) * t + 0.4) for f in chord) / len(chord)
        l.append(sl * env)
        r.append(sr * env)
    return l, r


def gen_crystal_chime():
    dur = 0.82
    n = int(SR * dur)
    notes = (783.99, 987.77, 1174.66, 1567.98, 1975.53)
    l, r = [], []
    for i in range(n):
        t = i / SR
        sl = sr = 0.0
        for idx, f in enumerate(notes):
            dt = t - idx * 0.055
            if dt >= 0:
                env = math.exp(-dt * 6.0)
                sl += math.sin(2 * math.pi * f * dt) * env * (0.9 - idx * 0.1)
                sr += math.sin(2 * math.pi * (f * 1.002) * dt + 0.25) * env * (0.5 + idx * 0.1)
        l.append(sl * 0.35)
        r.append(sr * 0.35)
    return l, r


def gen_laser_sweep():
    dur = 0.30
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        p = t / dur
        freq = 1600 * (0.14 ** p)
        ph += 2 * math.pi * freq / SR
        out.append((math.sin(ph) * 0.7 + math.sin(2 * ph) * 0.3) * math.exp(-t * 6.5))
    return _stereo(out, spread_ms=2.2)


def gen_sonar_ping():
    dur = 0.85
    n = int(SR * dur)
    l, r = [], []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 4.2)
        sl = (math.sin(2 * math.pi * 1120 * t) + 0.25 * math.sin(2 * math.pi * 2240 * t)) * env
        sr = (math.sin(2 * math.pi * 1123 * t) + 0.25 * math.sin(2 * math.pi * 2246 * t)) * env
        l.append(sl * 0.7)
        r.append(sr * 0.7)
    return l, r


def gen_orbit_pulse():
    dur = 0.55
    n = int(SR * dur)
    l, r = [], []
    for i in range(n):
        t = i / SR
        p = t / dur
        env = math.sin(math.pi * p) ** 1.3
        l.append((math.sin(2 * math.pi * 110 * t) * 0.65 + math.sin(2 * math.pi * 220.6 * t) * 0.35) * env)
        r.append((math.sin(2 * math.pi * 110.8 * t) * 0.65 + math.sin(2 * math.pi * 219.4 * t) * 0.35) * env)
    return l, r


def gen_star_twinkle():
    dur = 0.42
    n = int(SR * dur)
    notes = (1760.0, 2349.3, 2637.0, 3520.0)
    l, r = [], []
    for i in range(n):
        t = i / SR
        sl = sr = 0.0
        for idx, f in enumerate(notes):
            dt = t - idx * 0.035
            if dt >= 0:
                v = math.sin(2 * math.pi * f * dt) * math.exp(-dt * 15) * 0.3
                sl += v * (1.0 if idx % 2 == 0 else 0.5)
                sr += v * (0.5 if idx % 2 == 0 else 1.0)
        l.append(sl)
        r.append(sr)
    return l, r


# ==============================================================================
# 4. TECH / FINANCE / 3D BREAKDOWN (6 cues)
# ==============================================================================
def gen_glass_tap():
    dur = 0.14
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = (
            math.sin(2 * math.pi * 1480 * t) * 0.55
            + math.sin(2 * math.pi * 2960 * t) * 0.3
            + math.sin(2 * math.pi * 4420 * t) * 0.15
        ) * math.exp(-t * 36)
        out.append(s)
    return _stereo(out, spread_ms=1.2)


def gen_coin_clink():
    dur = 0.44
    n = int(SR * dur)
    l, r = [], []
    for i in range(n):
        t = i / SR
        # Two crisp metallic harmonics (B5 -> E6 shimmer)
        s = 0.0
        for off, f1, f2 in ((0.0, 2489.0, 5210.0), (0.075, 3322.4, 6645.0)):
            dt = t - off
            if dt >= 0:
                s += (math.sin(2 * math.pi * f1 * dt) * 0.65 + math.sin(2 * math.pi * f2 * dt) * 0.35) * math.exp(-dt * 11)
        l.append(s * 0.65)
        r.append(s * 0.65)
    return _stereo(l, spread_ms=1.6)


def gen_cash_register():
    dur = 0.65
    n = int(SR * dur)
    rng = random.Random(403)
    out = []
    for i in range(n):
        t = i / SR
        # Mechanical drawer clack at 0.00s + classic bright brass bell at 0.12s
        clack = (rng.uniform(-1, 1) * 0.55 + math.sin(2 * math.pi * 620 * t) * 0.4) * math.exp(-t * 52) if t < 0.15 else 0.0
        dt = t - 0.12
        bell = (
            (math.sin(2 * math.pi * 2093 * dt) + 0.5 * math.sin(2 * math.pi * 4186 * dt) + 0.3 * math.sin(2 * math.pi * 6290 * dt))
            * math.exp(-dt * 5.8)
            * 0.55
            if dt >= 0
            else 0.0
        )
        out.append(clack + bell)
    return _stereo(out, spread_ms=2.0)


def gen_servo_slide():
    dur = 0.38
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        p = t / dur
        freq = 180 + 340 * math.sin(math.pi * p)
        ph += 2 * math.pi * freq / SR
        env = math.sin(math.pi * p) ** 1.1
        out.append((math.sin(ph) * 0.45 + math.sin(3 * ph) * 0.2 + math.sin(5 * ph) * 0.08) * env)
    return _stereo(out, spread_ms=2.4)


def gen_notif_double():
    dur = 0.36
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = 0.0
        for off, f in ((0.0, 880.0), (0.11, 1174.66)):
            dt = t - off
            if dt >= 0:
                s += (math.sin(2 * math.pi * f * dt) + 0.25 * math.sin(2 * math.pi * f * 2 * dt)) * math.exp(-dt * 14)
        out.append(s * 0.6)
    return _stereo(out, spread_ms=1.8)


def gen_radar_scan():
    dur = 0.48
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        p = t / dur
        freq = 640 + 980 * p
        ph += 2 * math.pi * freq / SR
        pulse = 0.5 + 0.5 * math.sin(2 * math.pi * 16 * t)
        out.append(math.sin(ph) * math.sin(math.pi * p) * pulse * 0.6)
    return _stereo(out, spread_ms=2.5)


# ==============================================================================
# 5. RETRO / MINECRAFT VOXEL / LOW-POLY PS1 (5 cues)
# ==============================================================================
def gen_pixel_coin():
    dur = 0.34
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        freq = 987.77 if t < 0.085 else 1318.51
        sq = 1.0 if math.sin(2 * math.pi * freq * t) >= 0 else -1.0
        env = math.exp(-max(0.0, t - 0.085) * 9.5) if t >= 0.085 else 0.9
        out.append(sq * 0.42 * env)
    return _stereo(out, spread_ms=1.0)


def gen_voxel_place():
    dur = 0.14
    n = int(SR * dur)
    rng = random.Random(502)
    out, lp = [], 0.0
    for i in range(n):
        t = i / SR
        lp += 0.18 * (rng.uniform(-1, 1) - lp)
        wood = math.sin(2 * math.pi * (240 + 180 * math.exp(-t * 45)) * t) * math.exp(-t * 32)
        out.append((wood * 0.72 + lp * math.exp(-t * 50) * 0.65))
    return _stereo(out, spread_ms=1.4)


def gen_retro_powerup():
    dur = 0.46
    n = int(SR * dur)
    notes = (330, 392, 523.25, 659.25, 783.99, 1046.5)
    step = dur / len(notes)
    out = []
    for i in range(n):
        t = i / SR
        idx = min(len(notes) - 1, int(t / step))
        sq = 1.0 if math.sin(2 * math.pi * notes[idx] * t) >= 0 else -1.0
        out.append(sq * 0.38 * (1.0 - (t / dur) * 0.25))
    return _stereo(out, spread_ms=1.2)


def gen_pixel_jump():
    dur = 0.22
    n = int(SR * dur)
    ph = 0.0
    out = []
    for i in range(n):
        t = i / SR
        p = t / dur
        ph += 2 * math.pi * (220 + 620 * p) / SR
        sq = 1.0 if math.sin(ph) >= 0 else -1.0
        out.append(sq * 0.38 * math.sin(math.pi * p) ** 0.5)
    return _stereo(out, spread_ms=1.0)


def gen_crt_static():
    dur = 0.24
    n = int(SR * dur)
    rng = random.Random(505)
    l, r = [], []
    for i in range(n):
        t = i / SR
        hum = math.sin(2 * math.pi * 60 * t) * 0.22 + math.sin(2 * math.pi * 15734 * t) * 0.08
        env = math.sin(math.pi * (t / dur)) ** 0.6
        l.append((rng.uniform(-0.55, 0.55) + hum) * env)
        r.append((rng.uniform(-0.55, 0.55) + hum) * env)
    return l, r


# ==============================================================================
# 6. DRAMA / TENSION / CINEMA VERDICT (5 cues)
# ==============================================================================
def gen_sub_boom():
    dur = 1.15
    n = int(SR * dur)
    ph = 0.0
    l, r = [], []
    for i in range(n):
        t = i / SR
        ph += 2 * math.pi * (34 + 92 * math.exp(-t * 14)) / SR
        body = math.tanh(math.sin(ph) * 2.1) * math.exp(-t * 2.8)
        harm = math.sin(ph * 2.0 + 0.4) * math.exp(-t * 5.2) * 0.25
        l.append(body * 0.85 + harm)
        r.append(body * 0.85 - harm * 0.8)
    return l, r


def gen_reverse_cymbal():
    dur = 0.85
    n = int(SR * dur)
    rng = random.Random(602)
    l, r, prev_l, prev_r = [], [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        nl, nr = rng.uniform(-1, 1), rng.uniform(-1, 1)
        # Bright metallic shimmer high-pass
        hl, hr = nl - prev_l * 0.88, nr - prev_r * 0.88
        prev_l, prev_r = nl, nr
        ring = math.sin(2 * math.pi * 5420 * t) * 0.16 + math.sin(2 * math.pi * 7810 * t) * 0.12
        env = (p ** 2.6) * (1.0 if p < 0.96 else (1.0 - p) / 0.04)
        l.append((hl * 0.8 + ring) * env)
        r.append((hr * 0.8 - ring) * env)
    return l, r


def gen_tension_sting():
    dur = 0.88
    n = int(SR * dur)
    # Minor second + tritone dark cinema sting
    freqs = (220.0, 233.08, 311.13, 440.0)
    l, r = [], []
    for i in range(n):
        t = i / SR
        p = t / dur
        env = min(1.0, t / 0.06) * math.exp(-t * 2.6)
        sl = sum(math.sin(2 * math.pi * f * t) for f in freqs) / len(freqs)
        sr = sum(math.sin(2 * math.pi * (f * 1.005) * t + 0.5) for f in freqs) / len(freqs)
        l.append(math.tanh(sl * 1.5) * env)
        r.append(math.tanh(sr * 1.5) * env)
    return l, r


def gen_glass_shatter():
    dur = 0.52
    n = int(SR * dur)
    rng = random.Random(604)
    shards = [rng.uniform(2200, 7400) for _ in range(14)]
    delays = [rng.uniform(0.0, 0.18) for _ in range(14)]
    l, r = [], []
    for i in range(n):
        t = i / SR
        sl = sr = 0.0
        for idx, (f, d) in enumerate(zip(shards, delays)):
            dt = t - d
            if dt >= 0:
                v = math.sin(2 * math.pi * f * dt) * math.exp(-dt * 26) * 0.22
                if idx % 2 == 0:
                    sl += v
                else:
                    sr += v
        burst = rng.uniform(-1, 1) * math.exp(-t * 42) * 0.45
        l.append(sl + burst)
        r.append(sr + burst)
    return l, r


def gen_deep_whoosh():
    dur = 0.52
    n = int(SR * dur)
    rng = random.Random(605)
    l, r, lp_l, lp_r = [], [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        p = t / dur
        env = math.sin(math.pi * p) ** 1.4
        cut = 0.015 + 0.14 * math.sin(math.pi * p)
        lp_l += cut * (rng.uniform(-1, 1) - lp_l)
        lp_r += cut * (rng.uniform(-1, 1) - lp_r)
        sub = math.sin(2 * math.pi * (55 + 90 * p) * t) * 0.42
        l.append((lp_l * 0.8 + sub) * env)
        r.append((lp_r * 0.8 + sub) * env)
    return l, r


# ==============================================================================
# 7. SEAMLESS SUBTLE AMBIENT MOOD BEDS (4 loopable 12s stereo beds)
# ==============================================================================
def gen_bed_lofi_warm():
    dur = 12.0
    n = int(SR * dur)
    # Warm Rhodes-style major-7th pad loop with gentle breathing LFO
    chord = (174.61, 220.0, 261.63, 329.63)
    l, r = [], []
    for i in range(n):
        t = i / SR
        lfo = 0.78 + 0.22 * math.sin(2 * math.pi * (t / 4.0))
        sl = sum(math.sin(2 * math.pi * f * t) for f in chord) / len(chord)
        sr = sum(math.sin(2 * math.pi * f * t + 0.6) for f in chord) / len(chord)
        l.append(sl * lfo * 0.35)
        r.append(sr * lfo * 0.35)
    return l, r


def gen_bed_cosmic_drone():
    dur = 12.0
    n = int(SR * dur)
    chord = (110.0, 164.81, 220.0, 329.63)
    l, r = [], []
    for i in range(n):
        t = i / SR
        drift = 0.72 + 0.28 * math.sin(2 * math.pi * (t / 6.0))
        sl = sum(math.sin(2 * math.pi * f * t) for f in chord) / len(chord)
        sr = sum(math.sin(2 * math.pi * (f + 0.25) * t + 0.8) for f in chord) / len(chord)
        l.append(sl * drift * 0.32)
        r.append(sr * drift * 0.32)
    return l, r


def gen_bed_tension_pulse():
    dur = 12.0
    n = int(SR * dur)
    l, r = [], []
    for i in range(n):
        t = i / SR
        # Subtle 80 BPM dark pulse (every 0.75s)
        beat = math.exp(-((t % 0.75) * 6.5))
        sub = math.sin(2 * math.pi * 55.0 * t) * (0.45 + 0.55 * beat)
        mid = math.sin(2 * math.pi * 110.0 * t) * 0.18 + math.sin(2 * math.pi * 130.81 * t) * 0.12
        l.append((sub * 0.65 + mid) * 0.35)
        r.append((sub * 0.65 + mid * 0.9) * 0.35)
    return l, r


def gen_bed_editorial_room():
    dur = 12.0
    n = int(SR * dur)
    rng = random.Random(704)
    l, r, lp_l, lp_r = [], [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        lp_l += 0.04 * (rng.uniform(-1, 1) - lp_l)
        lp_r += 0.04 * (rng.uniform(-1, 1) - lp_r)
        # Soft documentary 1-second soft clock pulse under warm tape noise
        tick = math.sin(2 * math.pi * 1400 * (t % 1.0)) * math.exp(-((t % 1.0) * 140)) * 0.16
        l.append(lp_l * 0.28 + tick)
        r.append(lp_r * 0.28 + tick * 0.85)
    return l, r


def gen_bed_documentary_marimba():
    """Vox / Johnny Harris subtle investigative wooden marimba ostinato (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    notes = (261.63, 329.63, 392.0, 329.63, 293.66, 392.0, 440.0, 392.0)
    step = 0.375  # 80 BPM eighth-notes
    l, r = [], []
    for i in range(n):
        t = i / SR
        idx = int(t / step) % len(notes)
        dt = t % step
        f = notes[idx]
        env = math.exp(-dt * 11.5)
        marimba = (math.sin(2 * math.pi * f * dt) * 0.75 + math.sin(2 * math.pi * f * 4.0 * dt) * 0.12 * math.exp(-dt * 24)) * env
        pad = math.sin(2 * math.pi * 130.81 * t) * 0.16
        pan_l = 0.65 if idx % 2 == 0 else 0.45
        pan_r = 0.45 if idx % 2 == 0 else 0.65
        l.append((marimba * pan_l + pad) * 0.42)
        r.append((marimba * pan_r + pad) * 0.42)
    return l, r


def gen_bed_comedy_pizzicato():
    """Light playful bouncy pizzicato strings for comedy/banter podcasts (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    notes = (261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66)
    step = 0.5
    l, r = [], []
    for i in range(n):
        t = i / SR
        idx = int(t / step) % len(notes)
        dt = t % step
        f = notes[idx]
        pluck = (math.sin(2 * math.pi * f * dt) + 0.35 * math.sin(2 * math.pi * f * 2 * dt)) * math.exp(-dt * 15.0)
        bass = math.sin(2 * math.pi * (f * 0.5) * dt) * math.exp(-dt * 9.0) * 0.35
        l.append((pluck * 0.6 + bass) * 0.36)
        r.append((pluck * 0.52 + bass * 0.9) * 0.36)
    return l, r


def gen_bed_emotional_piano():
    """Warm reflective felt piano arpeggio for storytelling & family moments (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    # Cmaj9 -> Am9 -> Fmaj7 -> G6 slow felt arpeggio
    prog = (
        (261.63, 329.63, 392.0, 493.88),
        (220.0, 261.63, 329.63, 392.0),
        (174.61, 220.0, 261.63, 329.63),
        (196.0, 246.94, 293.66, 392.0),
    )
    l, r = [], []
    for i in range(n):
        t = i / SR
        bar = int(t / 3.0) % 4
        bt = t % 3.0
        ch = prog[bar]
        s_l = s_r = 0.0
        for k, f in enumerate(ch):
            dt = bt - k * 0.65
            if dt >= 0:
                env = math.exp(-dt * 1.65)
                v = (math.sin(2 * math.pi * f * dt) * 0.8 + math.sin(2 * math.pi * f * 2 * dt) * 0.12) * env
                s_l += v * (0.6 if k % 2 == 0 else 0.45)
                s_r += v * (0.45 if k % 2 == 0 else 0.6)
        l.append(s_l * 0.26)
        r.append(s_r * 0.26)
    return l, r


def gen_bed_cyber_synth():
    """Clean futuristic tech/AI pulsing arpeggio & airy sub pad (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    notes = (220.0, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63)
    step = 0.25
    l, r = [], []
    for i in range(n):
        t = i / SR
        idx = int(t / step) % len(notes)
        dt = t % step
        f = notes[idx]
        arp = math.sin(2 * math.pi * f * dt) * math.exp(-dt * 14.0) * 0.35
        sub = math.sin(2 * math.pi * 55.0 * t) * (0.35 + 0.15 * math.sin(2 * math.pi * t * 0.5))
        l.append((arp * 0.7 + sub) * 0.38)
        r.append((arp * 0.5 + sub * 0.95) * 0.38)
    return l, r


def gen_bed_retro_chiptune():
    """Soft nostalgic 8-bit triangle-wave game loop (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    notes = (261.63, 329.63, 392.0, 523.25, 392.0, 329.63)
    step = 0.25
    l, r = [], []
    for i in range(n):
        t = i / SR
        idx = int(t / step) % len(notes)
        dt = t % step
        f = notes[idx]
        tri = (2.0 / math.pi) * math.asin(math.sin(2 * math.pi * f * dt)) * math.exp(-dt * 8.0)
        bass = (2.0 / math.pi) * math.asin(math.sin(2 * math.pi * 130.81 * t)) * 0.25
        l.append((tri * 0.45 + bass) * 0.36)
        r.append((tri * 0.40 + bass) * 0.36)
    return l, r


def gen_bed_cinematic_strings():
    """Wide inspiring orchestral string swell for career milestones & motivation (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    chord = (130.81, 196.0, 261.63, 329.63, 392.0)
    l, r = [], []
    for i in range(n):
        t = i / SR
        swell = 0.62 + 0.38 * math.sin(2 * math.pi * (t / 6.0) - math.pi / 2)
        sl = sum(math.sin(2 * math.pi * (f * 1.001) * t) for f in chord) / len(chord)
        sr = sum(math.sin(2 * math.pi * (f * 0.999) * t + 0.9) for f in chord) / len(chord)
        l.append(sl * swell * 0.34)
        r.append(sr * swell * 0.34)
    return l, r


def gen_bed_jazz_cafe():
    """Warm electric piano jazz seventh chords for relaxed Indonesian podcasts (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    prog = (
        (146.83, 174.61, 220.0, 261.63),  # Dm7
        (196.0, 246.94, 293.66, 349.23),  # G7
        (130.81, 164.81, 196.0, 246.94),  # Cmaj7
        (164.81, 196.0, 246.94, 293.66),  # Em7
    )
    l, r = [], []
    for i in range(n):
        t = i / SR
        bar = int(t / 3.0) % 4
        bt = t % 3.0
        env = math.exp(-bt * 0.65)
        ch = prog[bar]
        sl = sum(math.sin(2 * math.pi * f * t) for f in ch) / len(ch)
        sr = sum(math.sin(2 * math.pi * (f + 0.3) * t + 0.5) for f in ch) / len(ch)
        l.append(sl * env * 0.38)
        r.append(sr * env * 0.38)
    return l, r


def gen_bed_dark_thriller():
    """Deep ominous minor drone & slow heartbeat sub for intense twists/warnings (12s loop)."""
    dur = 12.0
    n = int(SR * dur)
    l, r = [], []
    for i in range(n):
        t = i / SR
        hb = math.exp(-((t % 1.2) * 14.0)) + 0.6 * math.exp(-(((t - 0.22) % 1.2) * 16.0))
        sub = math.sin(2 * math.pi * 49.0 * t) * (0.4 + 0.55 * hb)
        eerie = math.sin(2 * math.pi * 146.83 * t) * 0.14 + math.sin(2 * math.pi * 155.56 * t) * 0.12
        l.append((sub * 0.65 + eerie) * 0.34)
        r.append((sub * 0.65 - eerie * 0.85) * 0.34)
    return l, r


GENERATORS = {
    # Core Universal (13)
    "whoosh": gen_whoosh,
    "pop": gen_pop,
    "click": gen_click,
    "tick": gen_tick,
    "thud": gen_thud,
    "chime": gen_chime,
    "glitch": gen_glitch,
    "sparkle": gen_sparkle,
    "keystroke": gen_keystroke,
    "heartbeat": gen_heartbeat,
    "flatline": gen_flatline,
    "riser": gen_riser,
    "slam": gen_slam,
    # Editorial / Documentary / Archival (7)
    "paper_flip": gen_paper_flip,
    "paper_tear": gen_paper_tear,
    "shutter_snap": gen_shutter_snap,
    "typewriter_clack": gen_typewriter_clack,
    "marker_scribble": gen_marker_scribble,
    "clock_tick": gen_clock_tick,
    "vinyl_drop": gen_vinyl_drop,
    # Cartoon / Stick-Figure / Pop (6)
    "boing": gen_boing,
    "cartoon_zip": gen_cartoon_zip,
    "bubble_pop": gen_bubble_pop,
    "woodblock": gen_woodblock,
    "comedy_ding": gen_comedy_ding,
    "whip_crack": gen_whip_crack,
    # Cosmic / Kurzgesagt / Science (6)
    "cosmic_swell": gen_cosmic_swell,
    "crystal_chime": gen_crystal_chime,
    "laser_sweep": gen_laser_sweep,
    "sonar_ping": gen_sonar_ping,
    "orbit_pulse": gen_orbit_pulse,
    "star_twinkle": gen_star_twinkle,
    # Tech / Finance / 3D Breakdown (6)
    "glass_tap": gen_glass_tap,
    "coin_clink": gen_coin_clink,
    "cash_register": gen_cash_register,
    "servo_slide": gen_servo_slide,
    "notif_double": gen_notif_double,
    "radar_scan": gen_radar_scan,
    # Retro / Minecraft Voxel / Low-Poly (5)
    "pixel_coin": gen_pixel_coin,
    "voxel_place": gen_voxel_place,
    "retro_powerup": gen_retro_powerup,
    "pixel_jump": gen_pixel_jump,
    "crt_static": gen_crt_static,
    # Drama / Tension / Verdict (5)
    "sub_boom": gen_sub_boom,
    "reverse_cymbal": gen_reverse_cymbal,
    "tension_sting": gen_tension_sting,
    "glass_shatter": gen_glass_shatter,
    "deep_whoosh": gen_deep_whoosh,
    # Seamless Subtle Ambient Mood Beds (12 adaptive musical beds)
    "bed_lofi_warm": gen_bed_lofi_warm,
    "bed_cosmic_drone": gen_bed_cosmic_drone,
    "bed_tension_pulse": gen_bed_tension_pulse,
    "bed_editorial_room": gen_bed_editorial_room,
    "bed_documentary_marimba": gen_bed_documentary_marimba,
    "bed_comedy_pizzicato": gen_bed_comedy_pizzicato,
    "bed_emotional_piano": gen_bed_emotional_piano,
    "bed_cyber_synth": gen_bed_cyber_synth,
    "bed_retro_chiptune": gen_bed_retro_chiptune,
    "bed_cinematic_strings": gen_bed_cinematic_strings,
    "bed_jazz_cafe": gen_bed_jazz_cafe,
    "bed_dark_thriller": gen_bed_dark_thriller,
}


def main() -> None:
    for name, fn in GENERATORS.items():
        peak = 0.42 if name.startswith("bed_") else 0.86
        write_wav(name, fn(), target_peak=peak)
    print(f"Generated {len(GENERATORS)} stereo 48kHz audio assets in {OUT_DIR}")


if __name__ == "__main__":
    main()
