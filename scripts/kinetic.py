"""Kinetic motion built from the words as they are spoken.

A beat takes its text and timing from the captions, so nothing is invented:

  world   the shot racks out of focus and the sentence is set over its own light
  card    the frame closes around the speaker while the sentence is set below
  behind  one word is painted on the set behind the speaker (needs the video matte)

The meaning of the punch picks its movement: falling words fall, denied claims
are crossed out, numbers roll to the spoken value. Everything else stays plain.
The mood of the talk sets the tempo and the force of the voice sets the weight.

python scripts/kinetic.py plan.json drafted.json   drafts beats for review
"""

import argparse
import json
import re
import sys
from functools import lru_cache
from math import cos, exp, pi, sin
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import stagecraft
from story_plan import SENSITIVE
from v2_captions import UNITS, norm

ROOT = Path(__file__).resolve().parents[1]
STAGES = {"world", "card", "behind"}
LEFT, WIDTH, WINDOW = 84, 912, 236
LOUD = 880
HOLD = 0.5
TUCK = 0.12
PAPER = (247, 243, 234)
NEGATION = {"bukan", "bukannya", "not"}
DENIAL = NEGATION | set("nggak ngga enggak gak ga tidak tak jangan belum never no".split())
ACTS = {
    "rise": set("naik meningkat tumbuh bangkit melonjak terbang rise grow".split()),
    "fall": set("turun jatuh anjlok menurun ambruk tumbang drop fall".split()),
    "grow": set("besar gede membesar banyak raksasa big huge".split()),
    "shrink": set("kecil sedikit mengecil menyusut small little".split()),
    "split": set("pisah berpisah putus pecah cerai terbelah hancur beda berbeda apart split".split()),
    "rush": set("cepat buruan langsung lari ngebut sekarang fast now run".split()),
    "wait": set("pelan sabar nunggu menunggu perlahan tunggu slowly wait".split()),
    "vanish": set("hilang menghilang lenyap habis lupa pergi gone vanish forget".split()),
}
SOFT = set(
    "ada adalah agar aja akan aku apa atau bahkan bahwa banget beberapa begini begitu belum "
    "bisa buat bukan cuma dalam dan dari dengan di dia dong dulu enggak gak ga gitu gue harus hari "
    "ini itu jadi jangan juga kalau kalian kalo kamu kan karena kayak ke kita lagi lah lebih lo "
    "loh lu mah masih mau memang mereka nah nanti nggak nih nya oh oke pada paling pas pernah punya "
    "saja sama sampai sangat saya sebuah sekali semua seorang si sih soalnya sudah supaya tapi "
    "akhirnya ternyata sebenarnya soalnya malah padahal "
    "tau tahu tentang terus tidak udah untuk waktu ya yang bro iya "
    "a an and are at be but for from i in is it my of on or so that the this to was we with you".split()
)
STRESS = re.compile(
    r"\b(?:harus|wajib|jangan|nggak pernah|tidak pernah|paling|semua|cuma|hanya|bukan|ternyata|"
    r"karena|tapi|sebenarnya|akhirnya|never|must|only|but|because)\b"
)
# These read as a report, not as speech, and are too long to set large.
ABSTRACT = re.compile(r"(?:isme|itas|isasi)(?:nya)?$")
TURN = re.compile(r"\b(?:tapi|bukan|jangan|nggak|enggak|tidak|ternyata|malah|padahal|but|not|never)\b")
PAD = 16


def ease(x):
    u = min(1.0, max(0.0, x))
    return 1 - (1 - u) ** 3


def spoken(rows, start, end):
    """Whole caption rows inside the beat, as (word, onset) pairs."""
    inside = [r for r in rows if r["times"][0] < end - 0.02 and r["end"] > start + 0.02]
    return inside, [
        (w, t) for r in inside for w, t in zip(r["text"].split(), r["times"], strict=True)
    ]


def clean(word):
    return re.sub(r"^[^\w]+|[^\w%]+$", "", word)


def find(tokens, phrase):
    want = [norm(w) for w in phrase.split() if norm(w)]
    keys = [norm(w) for w, _ in tokens]
    for i in range(len(keys) - len(want), -1, -1):
        if want and keys[i : i + len(want)] == want:
            return i, i + len(want)
    raise ValueError(f"punch must be spoken inside the beat: {phrase}")


def hold(beat, tokens, a, b):
    """Seconds the finished punch stands still, after it lands and before it leaves."""
    slow = action(tokens, a, b, beat) not in ("set", "strike", "rush") or beat.get("mood") == "calm" or "object" in beat
    return beat["end"] - tokens[b - 1][1] - (0.9 if slow else 0.45) - (0.35 if beat["stage"] == "behind" else 0.42)


def validate(beat, rows):
    if "backdrop" in beat and (beat.get("stage") not in ("world", "card")
                               or not isinstance(beat["backdrop"], str) or not beat["backdrop"].strip()):
        raise ValueError("Use a local motion backdrop only on world or card")
    if str(beat.get("backdrop", "")).startswith("scene:") and beat["backdrop"][6:] not in stagecraft.SETS:
        raise ValueError("Choose scene:" + ", scene:".join(stagecraft.SETS))
    if beat.get("mood", "neutral") not in stagecraft.MOODS:
        raise ValueError("Choose mood " + ", ".join(stagecraft.MOODS))
    if beat.get("look", "page") not in stagecraft.LOOKS:
        raise ValueError("Choose look " + ", ".join(stagecraft.LOOKS))
    if "force" in beat and (type(beat["force"]) not in (int, float) or not -1 <= beat["force"] <= 1):
        raise ValueError("force runs from -1 whisper to 1 shout")
    if "accent" in beat and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(beat["accent"])):
        raise ValueError("Use a hex accent such as #1b35d6")
    if type(beat.get("recall", False)) is not bool:
        raise ValueError("recall must be boolean")
    if "object" in beat:
        stagecraft.check_prop(beat["object"])
        if beat.get("stage") != "world":
            raise ValueError("An object needs the world stage. The face or the head would cover it")
    if beat.get("stage") not in STAGES:
        raise ValueError("Choose world, card or behind for a kinetic beat")
    if bool(beat.get("behind")) != (beat["stage"] == "behind"):
        raise ValueError("Set behind true only for the behind stage")
    if type(beat.get("plate", False)) is not bool or (
        beat.get("plate") and beat["stage"] != "behind"
    ):
        raise ValueError("plate is an optional boolean of the behind stage")
    if "act" in beat and beat["act"] not in {"set", "strike", "count", *ACTS}:
        raise ValueError("Choose a supported act for the punch")
    if type(beat.get("foley", False)) is not bool:
        raise ValueError("foley must be boolean")
    if not isinstance(beat.get("punch"), str) or not beat["punch"].strip():
        raise ValueError("Name the spoken punch of the kinetic beat")
    if max(map(len, beat["punch"].split())) > 12:
        raise ValueError("Use a short concrete punch. Words over 12 letters become small and stiff")
    inside, tokens = spoken(rows, beat["start"], beat["end"])
    first, last = find(tokens, beat["punch"])
    if (still := hold(beat, tokens, first, last)) < HOLD - 0.005:
        raise ValueError(f"The punch stands still for {max(0, still):.2f}s. Give it {HOLD}s: "
                         "keep the pause after it, or end the beat after the next caption row")
    if beat["stage"] == "behind":
        if len(beat["punch"]) > 12 or " " in beat["punch"].strip():
            raise ValueError("Use one word of up to 12 letters behind the speaker")
        return
    # These stages replace the subtitle, so a row may not be cut in half.
    if any(
        r["times"][0] < beat["start"] - 0.04 or r["end"] > beat["end"] + 0.04 for r in inside
    ):
        raise ValueError("World and card must cover whole caption rows")
    if not 2 <= len(tokens) <= 14 or beat["end"] - beat["start"] < 0.9:
        raise ValueError("World and card need 2 to 14 words and at least 0.9 seconds")


def action(tokens, a, b, beat):
    """Let the meaning of the punch choose its movement. Plain words simply arrive."""
    if beat.get("act"):
        return beat["act"]
    words = [norm(w) for w, _ in tokens]
    if any(w[:1].isdigit() for w in words[a:b]):
        return "count"
    if a and words[a - 1] in NEGATION:
        return "strike"
    return next((act for act, stems in ACTS.items() if any(w in stems for w in words[a:b])), "set")


def link(beats, brief, delivery=None):
    """Hand shared choices, the measured voice and the earlier beat to each kinetic beat before drawing."""
    out, before = [], None
    for beat in beats:
        if beat["kind"] == "kinetic":
            beat = dict(beat)
            for key in ("mood", "look"):
                if key in brief:
                    beat.setdefault(key, brief[key])
            if delivery and "force" not in beat:
                beat["voices"] = delivery
            if beat.get("recall"):
                if before is None:
                    raise ValueError("recall needs an earlier kinetic beat in this clip")
                was = dict(punch=before["punch"])
                old, new = number(before["punch"]), number(beat["punch"])
                if old and new and old[1] != new[1]:
                    raise ValueError(f"Numbers with different units cannot continue: {before['punch']}, {beat['punch']}")
                if "object" in beat and "object" in before and before["object"]["kind"] == beat["object"]["kind"]:
                    # The same thing continues from the state the story left it in.
                    was["level"] = stagecraft.levels(before["object"])[1]
                beat["was"] = was
            before = beat
        out.append(beat)
    return out


def number(text):
    """A plain spoken amount as (value, unit), or None."""
    m = re.fullmatch(r"(\d{1,3}(?:\.\d{3})+|\d+)\s*(.*)", clean(text))
    return (int(m[1].replace(".", "")), norm(m[2])) if m else None


def offered(words, text):
    """The last amount in the same unit spoken before this one, so a bargain moves the way it was said."""
    new = number(text)
    if not new or not new[1]:
        return None
    size = len(text.split())
    said = (number(" ".join(words[i:i + size])) for i in range(len(words) - size, -1, -1))
    return next((old for old in said if old and old[1] == new[1]), None)


def force(beat, onset):
    if "force" in beat:
        return float(beat["force"])
    voices = beat.get("voices") or {}
    near = min(voices, key=lambda t: abs(t - onset), default=None)
    return voices[near] if near is not None and abs(near - onset) < 0.05 else 0.0


def heavy(power):
    """A whisper is set lighter and smaller, a shout heavier."""
    return int(np.interp(power, (-1, -0.35, 0.35, 1), (560, LOUD, LOUD, 1000))), float(
        np.interp(power, (-1, -0.35, 0.35, 1), (0.62, 1, 1, 1.2)))


def compose(rows, beat):
    """Two voices only: the sentence speaks quietly and one phrase carries the weight."""
    inside, tokens = spoken(rows, beat["start"], beat["end"])
    a, b = find(tokens, beat["punch"])
    breaks, total = set(), 0
    for row in inside:
        breaks.add(total)
        total += len(row["text"].split())
    lines, run = [], []

    def add(items, voice="quiet", act="set", at=None):
        lines.append(dict(voice=voice, act=act, words=[clean(w) for w, _ in items],
                          at=[t for _, t in items], strike=at))

    def flush():
        if run:
            add(run)
            run.clear()

    for i, (word, at) in enumerate(tokens):
        if i == a:
            last = lines[-1] if lines else None
            if len(run) == 1 and last and last["voice"] == "quiet" and len(" ".join(last["words"] + [run[0][0]])) <= 24:
                # Do not leave one small word alone on its own line.
                last["words"].append(clean(run[0][0]))
                last["at"].append(run.pop()[1])
            flush()
            act = action(tokens, a, b, beat)
            add(tokens[a:b], "loud", act, tokens[b - 1][1] + 0.5 if act == "strike" else None)
        if a <= i < b or not clean(word):
            continue
        denied = i and norm(tokens[i - 1][0]) in NEGATION and norm(word) not in SOFT
        if i in breaks or not denied and len(" ".join(clean(w) for w, _ in run + [(word, at)])) > 24:
            # A negation must stay beside the word it denies, or the line lies.
            held = [run.pop()] if len(run) > 1 and norm(run[-1][0]) in DENIAL else []
            flush()
            run += held
        if denied:
            flush()
            # Cross the claim out when the correction starts, not while it is being said.
            following = next((t for w, t in tokens[i + 1 :]), beat["end"])
            add([(word, at)], "claim", "strike", max(at + 0.35, following - 0.1))
        else:
            run.append((word, at))
    flush()
    if len(lines) > 8:
        raise ValueError("Split the sentence. More than eight lines cannot be read on a phone")
    return lines


@lru_cache(64)
def face(size, weight):
    f = ImageFont.truetype(str(ROOT / "public/fonts/dm-sans/DM-Sans.ttf"), size)
    f.set_variation_by_axes([40 if size > 90 else 24, weight])
    return f


def rgb(color):
    return tuple(bytes.fromhex(color[1:]))


@lru_cache(512)
def sprite(text, size, weight, color):
    """Premultiplied BGR and alpha. The baseline sits at PAD + size."""
    f = face(size, weight)
    im = Image.new("L", (int(f.getlength(text)) + 2 * PAD, round(1.35 * size) + 2 * PAD))
    ImageDraw.Draw(im).text((PAD, PAD + size), text, font=f, fill=255, anchor="ls")
    alpha = np.asarray(im).astype("f") / 255
    return alpha[:, :, None] * np.float32(color[::-1]), alpha


def ink(canvas, pre, alpha, x, y, scale=1.0, opacity=1.0, *, angle=0.0, stretch=1.0, clip=None, mask=None):
    """Composite a sprite by its centre with subpixel motion, clipped to the frame."""
    h, w = alpha.shape
    H, W = canvas.shape[:2]
    c, s = cos(angle) * scale, sin(angle) * scale
    m = np.float32([[c * stretch, -s, 0], [s * stretch, c, 0]])
    ex, ey = abs(m[0, 0]) * w / 2 + abs(s) * h / 2, abs(m[1, 0]) * w / 2 + abs(c) * h / 2
    low, high = clip or (0, H)
    x0, x1 = max(0, int(x - ex)), min(W, int(x + ex) + 2)
    y0, y1 = max(0, int(low), int(y - ey)), min(H, int(high), int(y + ey) + 2)
    if x1 <= x0 or y1 <= y0 or opacity <= 0.004:
        return
    m[:, 2] = np.float32([x - x0, y - y0]) - m[:, :2] @ np.float32([w / 2, h / 2])
    a = cv.warpAffine(alpha, m, (x1 - x0, y1 - y0))[:, :, None] * opacity
    p = cv.warpAffine(pre, m, (x1 - x0, y1 - y0)) * opacity
    if mask is not None:
        keep = 1 - mask[y0:y1, x0:x1, None]
        a, p = a * keep, p * keep
    roi = canvas[y0:y1, x0:x1]
    roi[:] = np.clip(roi * (1 - a) + p, 0, 255)


@lru_cache(4)
def grain():
    noise = np.random.default_rng(31).normal(0, 2.2, (1920, 1080)).astype("f")
    return cv.merge([noise] * 3)


def room(live, amount, aim=44):
    """Rack the real shot out of focus. Its own light and movement become the set."""
    if amount <= 0:
        return live
    small = cv.resize(live, (270, 480), interpolation=cv.INTER_AREA)
    soft = cv.GaussianBlur(small, (0, 0), 0.6 + 15 * amount).astype("f")
    grey = soft.mean(axis=2, keepdims=True)
    # Aim for one brightness, so a dark set does not turn into an empty black page.
    level = float(np.clip(aim / max(1.0, soft.mean()), 0.24, 0.85))
    dark = 1 - (1 - level) * amount
    soft = cv.resize((soft * 0.72 + grey * 0.28) * dark, (1080, 1920), interpolation=cv.INTER_LINEAR)
    mix = min(1.0, 3.2 * amount)
    if mix < 1:
        soft = cv.addWeighted(live.astype("f"), (1 - mix) * dark, soft, mix, 0)
    return cv.addWeighted(soft, 1, grain(), amount, 0, dtype=cv.CV_8U)


def glide(x):
    """Slow start, slow finish. Used for camera-like moves."""
    u = min(1.0, max(0.0, x))
    return u * u * u * (u * (6 * u - 15) + 10)


def letters(text, size, weight):
    """Letter positions with tight display tracking."""
    f = face(size, weight)
    tight = -0.035 * size if size > 90 else 0
    spots = [f.getlength(text[:i]) + i * tight for i in range(len(text) + 1)]
    return spots[:-1], spots[-1] - tight


def fit(text, size, weight, width):
    return min(size, int(size * width / max(1, letters(text, size, weight)[1])))


def word_art(canvas, text, act, age, x, baseline, scale, color, size, opacity, mask=None, *,
             mood="neutral", power=0.0, was=None):
    """Draw the heavy phrase one letter at a time so weight and lag are visible."""
    weight = heavy(power)[0]
    full, age = letters(text, size, weight)[1], age / stagecraft.MOODS[mood]["enter"]
    if act == "count" and was and age < 0.9:
        # Roll from the amount the story had before, never from an invented start.
        (old, _), (new, _) = was, number(text)
        grouped = "." in text.split()[0]
        value = f"{round(old + (new - old) * glide(age / 0.85)):,}".replace(",", "." if grouped else "")
        text, act, age = " ".join([value, *text.split()[1:]]), "still", max(age, 0.0)
    spots, width = letters(text, size, weight)
    count = max(1, len(text) - 1)
    grow = 1.0
    if act in ("set", "strike") and (mood == "tense" or power > 0.6):
        # A shout or a threat lands whole, from the front, and pushes the room once.
        grow = 1 + (0.34 if mood == "tense" else 0.5 * power) * (1 - ease(age / 0.2)) + 0.03 * exp(-9 * max(0, age)) * sin(34 * max(0, age))
        act = "land"
    centre = x + full * scale / 2
    if act == "grow":
        grow = 0.42 + 0.58 * glide(age / 0.75)
    elif act == "shrink":
        grow = 1 - 0.5 * glide((age - 0.25) / 0.8)
    scale *= grow
    if act == "land":
        x, baseline = centre - full * scale / 2, baseline + 0.36 * size * (scale - scale / grow)
    for i, letter in enumerate(text):
        if letter == " ":
            continue
        pre, alpha = sprite(letter, size, weight, color)
        local = age - 0.028 * i
        dx = dy = angle = 0.0
        stretch, show, clip = 1.0, ease(local / 0.1), None
        if act == "still":
            show = ease(age / 0.1)
        elif act == "land":
            show = ease(age / 0.08)
        elif act in ("set", "strike") and mood == "calm":
            # Breathed in, not thrown.
            show, dy = glide(local / 0.42), 0.12 * size * (1 - glide(local / 0.6))
        elif act in ("set", "strike") and mood == "playful":
            u = max(0.0, age - 0.045 * i)
            hop = exp(-6.5 * u) * cos(15 * u)
            dy, angle = 0.62 * size * hop, (0.16 if i % 2 else -0.16) * hop
            clip = (0, baseline + 0.3 * size * scale)
        elif act in ("set", "strike"):
            # Each letter is lifted out from under the line and stops there.
            dy = 0.95 * size * (1 - ease(local / 0.42))
            clip = (0, baseline + 0.26 * size * scale)
        elif act == "rise":
            dy = 0.5 * size * (1 - ease(local / 0.45)) - 0.5 * size * i / count * glide((age - 0.1) / 0.7)
        elif act == "fall":
            # Gravity, then a small settle. Later letters let go later.
            drop = max(0.0, local - 0.32)
            fall = min(1.0, (drop / 0.34) ** 2) * (0.12 + 0.4 * i / count)
            bounce = 0.05 * abs(sin(9 * (drop - 0.34))) * exp(-7 * (drop - 0.34)) if drop > 0.34 else 0
            dy = size * (fall - bounce)
            angle = 0.2 * min(1.0, drop / 0.34) * (i / count)
        elif act == "split":
            side = -1 if i < len(text) / 2 else 1
            part = glide((age - 0.25) / 0.45)
            dx, dy, angle = side * 0.13 * size * part, side * 0.06 * size * part, side * 0.045 * part
        elif act == "rush":
            travel = 1 - ease((age - 0.012 * (len(text) - i)) / 0.32)
            dx, stretch, show = -760 * travel, 1 + 1.1 * travel, 1.0 if age > 0 else 0.0
        elif act == "wait":
            local = age - 0.075 * i
            show = ease(local / 0.22)
            dx = 0.22 * size * (i - count / 2) * (1 - glide(age / 1.1))
        elif act == "vanish":
            show *= 1 - 0.86 * glide((age - 0.45 - 0.07 * i) / 0.5)
        elif act == "count" and letter.isdigit():
            value = int(letter) * ease((age - 0.05 * i) / 0.75)
            whole, part = int(value), value % 1
            low, high = baseline - 0.8 * size * scale, baseline + 0.06 * size * scale
            for digit, offset in ((whole, -part), (min(9, whole + 1), 1 - part)):
                if abs(offset) < 0.98:
                    art = sprite(str(digit), size, weight, color)
                    cell = (spots[i] + face(size, weight).getlength(letter) / 2) * scale
                    ink(canvas, *art, x + cell, baseline + (offset * 0.86 - 0.325) * size * scale,
                        scale, opacity * ease(age / 0.1), clip=(low, high), mask=mask)
            continue
        h, w = alpha.shape
        ink(canvas, pre, alpha,
            x + (spots[i] + w / 2 - PAD + dx) * scale,
            baseline + (h / 2 - PAD - size + dy) * scale,
            scale, opacity * show, angle=angle, stretch=stretch, clip=clip, mask=mask)
    return width * scale


def cross(canvas, x, y, width, amount, opacity, color, thick):
    """One pen stroke with a slight bow and changing pressure."""
    if amount <= 0 or opacity <= 0:
        return
    u = np.linspace(0, amount, max(3, int(40 * amount)))
    points = np.stack((x - 14 + (width + 28) * u, y + 10 * np.sin(2.6 * u + 0.5) - 12 * u), 1)
    layer = np.zeros(canvas.shape[:2], "uint8")
    for k, (p, q) in enumerate(zip(points, points[1:])):
        press = thick * (0.62 + 0.38 * sin(pi * min(1, 0.15 + u[k])))
        cv.line(layer, tuple(int(16 * v) for v in p), tuple(int(16 * v) for v in q), 255, max(2, round(press)), cv.LINE_AA, 4)
    y0, y1 = max(0, int(y - 60)), min(1920, int(y + 60))
    a = layer[y0:y1, :, None].astype("f") / 255 * opacity
    canvas[y0:y1] = np.clip(canvas[y0:y1] * (1 - a) + np.float32(rgb(color)[::-1]) * a, 0, 255)


def stack(canvas, lines, beat, now, color, top, bottom):
    """Set the sentence on the page and move the page up as it grows."""
    mood, look = beat.get("mood", "neutral"), beat.get("look", "page")
    pace = stagecraft.MOODS[mood]["enter"]

    def margin(width):
        return {"page": LEFT, "poster": (1080 - width) / 2, "edge": LEFT + WIDTH - width}[look]

    items, y = [], 0.0
    for line in lines:
        text = " ".join(line["words"])
        size, weight = {"quiet": (84, 500), "claim": (128, 760), "loud": (300, LOUD)}[line["voice"]]
        if line["voice"] == "loud":
            text = text.upper() if look == "poster" else text
            weight, much = heavy(force(beat, line["at"][0]))
            size = min(round(300 * much), round(fit(text, 1000, weight, WIDTH * (0.85 if line["act"] == "split" else 1)) * min(1, much)))
        else:
            size = fit(text, size, weight, WIDTH)
        # Moving baselines need their own space above or below the line.
        above = 0.5 * size if line["act"] == "rise" else 0
        below = {"fall": 0.6, "split": 0.12}.get(line["act"], 0) * size
        y += above + 0.74 * size
        items.append((line, text, size, weight, y, y - 0.74 * size - above, y + below + 0.2 * size))
        y += below + 0.2 * size + (24 if line["voice"] == "quiet" else 34)
    space = bottom - top
    lift = 0.0
    scale, first, gone = 1.0, 0, {}
    for k, (line, *_, head_y, foot) in enumerate(items):
        at = line["at"][0] - 0.24
        if k and now < at:
            break
        while first < k and foot - items[first][5] > space:
            gone[first] = at
            first += 1
        # A short sentence starts low on the page, so new lines push it upward.
        goal = max(foot - space, items[first][5] - max(0.0, space - (foot - items[first][5])) * 0.62)
        size_fit = min(1.0, space / (foot - items[first][5]))
        u = 1.0 if k == 0 else glide((now - at) / (0.42 * pace))
        lift, scale = lift + (goal - lift) * u, scale + (size_fit - scale) * u
    shown = sum(now >= item[0]["at"][0] for item in items)
    if shown:
        lift = max(lift, items[shown - 1][6] - space / scale)
    # Clear the words before the face returns.
    leave = ease((beat["end"] - 0.2 - now) / 0.22)
    for k, (line, text, size, weight, base, *_) in enumerate(items[:shown]):
        age = now - line["at"][0]
        dim = leave
        if line["voice"] != "loud" and shown - k > 1:
            dim *= 1 - 0.45 * glide((now - items[k + 1][0]["at"][0]) / 0.6)
        if k in gone:
            dim *= 1 - glide((now - gone[k]) / 0.36)
        baseline = top + (base - lift) * scale
        if line["voice"] == "loud":
            left = margin(letters(text, size, weight)[1] * scale)
            was = (offered([w for item in items[:k] for w in item[0]["words"]], text)
                   or (number(beat["was"]["punch"]) if "was" in beat else None))
            width = word_art(canvas, text, line["act"], age, left, baseline, scale, rgb(color), size, dim,
                             mood=mood, power=force(beat, line["at"][0]), was=was and number(text) and was)
        else:
            f = face(size, weight)
            cursor = left = margin(f.getlength(text) * scale)
            for word, at in zip(line["words"], line["at"]):
                pre, alpha = sprite(word, size, weight, PAPER)
                h, w = alpha.shape
                enter = ease((now - at) / (0.2 * pace))
                ink(canvas, pre, alpha, cursor + (w / 2 - PAD) * scale,
                    baseline + (h / 2 - PAD - size + 14 * (1 - enter)) * scale, scale, dim * enter if now >= at else 0)
                cursor += f.getlength(word + " ") * scale
            width = letters(text, size, weight)[1] * scale
        if line["strike"] is not None:
            cross(canvas, left, baseline - 0.27 * size * scale, width, glide((now - line["strike"]) / 0.34), dim,
                  color if line["voice"] == "claim" else "#f7f3ea", max(7, 0.075 * size))


@lru_cache(1)
def detector():
    model = ROOT / "bin/models/face_detection_yunet_2023mar.onnx"
    return cv.FaceDetectorYN.create(str(model), "", (270, 480), 0.6, 0.3, 10) if model.exists() else None


def head(frame):
    """Centre and height of the largest face, with a portrait fallback."""
    found = None
    if detector():
        _, found = detector().detect(cv.resize(frame, (270, 480), interpolation=cv.INTER_AREA))
    if found is None:
        return 540.0, 640.0, 460.0
    x, y, w, h = max(found[:, :4], key=lambda b: b[2] * b[3]) * 4
    return float(x + w / 2), float(y + h / 2), float(h)


def window(canvas, live, region, amount, height):
    """Close the frame around the speaker without cutting away from the shot."""
    fx, fy, tall = region
    scale = 1 + (min(WIDTH / 1080, 0.54 * height / tall) - 1) * amount
    w, h = 1080 * scale, 1920 + (height - 1920) * amount
    x, y = LEFT * amount, WINDOW * amount
    source = float(np.clip(fy - 0.5 * height / (scale or 1), 0, 1920 - height / scale)) * amount
    x0, y0, x1, y1 = round(x), round(y), min(1080, round(x + w)), min(1920, round(y + h))
    m = np.float32([[1 / scale, 0, (x0 - x) / scale], [0, 1 / scale, source + (y0 - y) / scale]])
    tile = cv.warpAffine(live, m, (x1 - x0, y1 - y0), flags=cv.INTER_AREA | cv.WARP_INVERSE_MAP, borderMode=cv.BORDER_REPLICATE)
    corner = Image.new("L", (x1 - x0, y1 - y0))
    ImageDraw.Draw(corner).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), round(22 * amount), fill=255)
    a = np.asarray(corner)[:, :, None].astype("f") / 255
    canvas[y0:y1, x0:x1] = np.clip(canvas[y0:y1, x0:x1] * (1 - a) + tile * a, 0, 255)


def behind(frame, beat, rows, now, color, matte, clearance):
    """Paint one word on the set: it takes the light of the room and the speaker's shadow."""
    if matte is None:
        return
    _, tokens = spoken(rows, beat["start"], beat["end"])
    a, b = find(tokens, beat["punch"])
    at = tokens[a][1]
    leave = ease((beat["end"] - now) / 0.35)
    # A plate covers the whole set, so it never ends in a hard line across the shot.
    low = 1920 if beat.get("plate") else 1000
    set_light = cv.GaussianBlur(cv.resize(frame[:low], (135, low // 8), interpolation=cv.INTER_AREA), (0, 0), 5)
    set_light = cv.cvtColor(set_light, cv.COLOR_BGR2GRAY).astype("f")
    set_light = cv.resize(np.clip(0.62 + 0.42 * set_light / max(20.0, float(set_light.mean())), 0.55, 1.12), (1080, low))
    shade = cv.resize(matte[:low], (270, low // 4), interpolation=cv.INTER_AREA)
    shade = cv.warpAffine(shade, np.float32([[1, 0, 6], [0, 1, 5]]), (270, low // 4), borderMode=cv.BORDER_REPLICATE)
    light = (set_light * (1 - 0.5 * cv.resize(cv.GaussianBlur(shade, (0, 0), 6), (1080, low))))[:, :, None]
    paint_layer = frame[:low].astype("f")
    tint = np.float32(rgb(color)[::-1])
    if beat.get("plate"):
        right = round(1080 * glide((now - beat["start"]) / 0.7) * leave)
        texture = frame[:low, :right].astype("f")
        texture -= cv.resize(cv.resize(texture, (max(1, right // 12), low // 12), interpolation=cv.INTER_AREA), (right, low)) if right > 24 else texture
        paint_layer[:, :right] = tint * 0.86 + texture * 0.5
    if "was" in beat and not number(beat["was"]["punch"]) and beat["start"] <= now < at + 0.4:
        # The earlier word waits on the same wall, then makes room for its answer.
        text, away = clean(beat["was"]["punch"]).upper(), glide((now - at + 0.3) / 0.34)
        size = min(fit(text, 420, LOUD, 940), int((max(clearance, 285) - 178) / (1 - TUCK) / 0.72))
        base = max(clearance, 285) + TUCK * 0.72 * size
        for letter, spot in zip(text, letters(text, size, LOUD)[0]):
            pre, alpha = sprite(letter, size, LOUD, PAPER)
            h, w = alpha.shape
            ink(paint_layer, pre, alpha, 540 - letters(text, size, LOUD)[1] / 2 + spot + w / 2 - PAD,
                base + h / 2 - PAD - size - 0.5 * size * away, 1.0,
                0.42 * ease((now - beat["start"]) / 0.25) * (1 - away))
    if now >= at:
        text = clean(beat["punch"]).upper()
        power, mood = force(beat, at), beat.get("mood", "neutral")
        weight, much = heavy(power)
        size = min(round(420 * much), round(fit(text, 1000, weight, 940) * min(1, much)))
        # The head only overlaps the feet of the letters. Covering more turns an E into an F.
        size = min(size, int((max(clearance, 285) - 178) / (1 - TUCK) / 0.72))
        width = letters(text, size, weight)[1]
        baseline = max(clearance, 285) + TUCK * 0.72 * size
        act = action(tokens, a, b, beat)
        ink_color = (20, 19, 22) if beat.get("plate") and tint.mean() > 125 else PAPER if beat.get("plate") else rgb(color)
        word_art(paint_layer, text, "set" if act in ("strike", "count") else act, now - at,
                 540 - width / 2, baseline, 1.0, ink_color, size, leave, mood=mood, power=power)
    changed = np.abs(paint_layer - frame[:low]).max(axis=2, keepdims=True) > 0.5
    lit = np.where(changed, paint_layer * light, paint_layer)
    keep = matte[:low, :, None]
    frame[:low] = np.clip(frame[:low] * keep + lit * (1 - keep), 0, 255)


def paint(frame, beat, rows, now, color, matte=None, clearance=0, region=None, bottom=1380, backdrop=None):
    """Draw one frame in place on a 1080x1920 BGR image. Words stay above bottom."""
    if beat["stage"] == "behind":
        behind(frame, beat, rows, now, color, matte, clearance)
        return
    lines = compose(rows, beat)
    amount = min(glide((now - beat["start"]) / 0.6), glide((beat["end"] - now) / 0.45))
    canvas = room(frame, amount, stagecraft.MOODS[beat.get("mood", "neutral")]["dim"])
    if backdrop is not None:
        # The shot blurs first and the set follows, so no sharp face shines through it.
        canvas = cv.addWeighted(canvas, 1 - glide((amount - 0.3) / 0.7), backdrop, glide((amount - 0.3) / 0.7), 0)
    if beat["stage"] == "card":
        if amount <= 0:
            return
        height = 0.46 * (bottom - WINDOW)
        # The closing frame uncovers the words and covers them again on the way out.
        stack(canvas, lines, beat, now, color, WINDOW + height + 52, bottom)
        window(canvas, frame, region or head(frame), amount, height)
    elif amount > 0:
        canvas = canvas.copy()
        top = 300
        if "object" in beat:
            top = round(230 + 0.55 * (bottom - 230))
        if str(beat.get("backdrop", "")).startswith("scene:"):
            # Hold the set back behind the sentence. Ropes and lane lines must not cross the words.
            y = np.arange(1920, dtype="f")
            high = top if "object" in beat else 520
            calm = np.clip((y - high + 60) / 120, 0, 1) * np.clip((bottom + 160 - y) / 200, 0, 1)
            canvas = np.clip(canvas * (1 - 0.68 * amount * calm)[:, None, None], 0, 255).astype("uint8")
        if "object" in beat:
            thing(canvas, beat, rows, now, color, 220, top - 10, amount)
        bare = canvas.copy()
        stack(canvas, lines, beat, now, color, top, bottom)
        # Words wait for the room to blur, so none sits on a sharp face.
        if amount < 0.6:
            canvas = cv.addWeighted(canvas, glide((amount - 0.12) / 0.48), bare, 1 - glide((amount - 0.12) / 0.48), 0)
    frame[:] = canvas


def thing(canvas, beat, rows, now, color, top, bottom, amount):
    """The prop waits in its first state and reacts when the punch is spoken."""
    spec = beat["object"]
    _, tokens = spoken(rows, beat["start"], beat["end"])
    age = now - tokens[find(tokens, beat["punch"])[0]][1]
    before, after = stagecraft.levels(spec)
    before = beat.get("was", {}).get("level", before)
    pace = {"cup": 0.4, "glove": 0.6, "heart": 0.6, "clock": 1.0}.get(spec["kind"], 0.85)
    u = age / (pace * stagecraft.MOODS[beat.get("mood", "neutral")]["enter"] ** 0.5)
    level = before + (after - before) * (min(1, max(0, u)) if spec["kind"] == "glove" else ease(u) if spec["kind"] in ("cup", "car") else
                                         glide(u) + (0.09 * exp(-4 * u) * sin(14 * u) if spec["kind"] == "bike" and u > 0 else 0))
    height = bottom - top
    pre, alpha = stagecraft.prop(spec["kind"], level, now - beat["start"], color, (min(1040, round(1.5 * height)), height))
    rise = ease((now - beat["start"] - 0.12) / 0.5)
    ink(canvas, pre, alpha, 540, (top + bottom) / 2 + 60 * (1 - rise), 1.02 + 0.1 * rise,
        glide((amount - 0.5) / 0.5) * min(1, 1.6 * rise))


def cues(beats, rows):
    """Quiet air when the space opens, then the sound of the thing or the mood on the punch."""
    events = []
    for beat in beats:
        if beat["kind"] == "kinetic" and beat.get("foley"):
            _, tokens = spoken(rows, beat["start"], beat["end"])
            at = tokens[find(tokens, beat["punch"])[0]][1]
            spec = beat.get("object")
            sound = (stagecraft.STATES[spec["kind"]][spec["state"]][2] if spec
                     else stagecraft.MOODS[beat.get("mood", "neutral")]["tap"])
            events += [dict(start=beat["start"], end=beat["start"] + 0.34, sound="air"),
                       dict(start=at, end=beat["end"], sound="file:" + sound) if sound
                       else dict(start=at, end=at + 0.24, sound="tap")]
    return events


def drift(poses, boundaries, skip=(), rows=None):
    """Slow push on every steady shot, alternating direction. It rests while nobody speaks or people laugh."""
    out = poses.copy()
    for k, (a, b) in enumerate(zip(boundaries, boundaries[1:])):
        if b - a < 36 or any(i in skip for i in range(a, b)):
            continue
        u = np.linspace(0, 1, b - a)
        amount = min(0.07, 0.013 * (b - a) / 30)
        if rows:
            talk = np.zeros(b - a, "f")
            for r in rows:
                talk[max(0, round(r["times"][0] * 30) - a) : max(0, round(r["end"] * 30) - a)] = 1
            # Ease in and out of each rest, so the camera settles instead of stopping dead.
            talk = 0.08 + 0.92 * cv.GaussianBlur(talk[:, None], (1, 31), 0, sigmaY=7, borderType=cv.BORDER_REPLICATE)[:, 0]
            amount *= float(talk.mean())
            path = np.cumsum(talk) - talk[0]
            u = path / max(1e-6, path[-1])
        out[a:b, 2] *= 1 + amount * (u if k % 2 == 0 else 1 - u)
        centred = np.abs(out[a:b, 1] - 0.5) < 1e-6
        out[a:b, 1] = np.where(centred, 0.48, out[a:b, 1])
    return out


def sentences(rows):
    group = []
    for i, row in enumerate(rows):
        group.append(row)
        after = rows[i + 1] if i + 1 < len(rows) else None
        count = sum(len(r["text"].split()) for r in group)
        if (after is None or row["text"].rstrip()[-1] in ".?!" or after["times"][0] - row["end"] > 0.45
                or count + len(after["text"].split()) > 11):
            yield group
            group = []


def dress(picks, rows, brief, past=()):
    """Fit the clip's look to its talk: mood, props on the punch, one set, one returning thread."""
    # Suggest never reaches sensitive talk, but a plan may bring its own beats.
    if not picks or SENSITIVE.search(" ".join(r["text"].casefold() for r in rows)):
        return
    if (feel := stagecraft.mood(rows)) != "neutral":
        brief.setdefault("mood", feel)
    brief.setdefault("look", stagecraft.fresh(stagecraft.LOOKS, "look", past))
    used = {k for r in past[-2:] for k in r.get("objects", [])}
    for beat in picks:
        inside, tokens = spoken(rows, beat["start"], beat["end"])
        found = stagecraft.prop_for(beat["punch"], [norm(w) for w, _ in tokens])
        if not found or found["kind"] in used:
            continue
        trial = {k: v for k, v in beat.items() if k != "behind"}
        trial.update(stage="world", object=found, foley=True)
        # The world stage replaces subtitles, so it must end on a caption row.
        after = next((r["times"][0] for r in rows if r["times"][0] >= inside[-1]["end"] - 0.001), inside[-1]["end"])
        trial["end"] = min(inside[-1]["end"] + 1.2, after)
        if ready(trial, rows):
            beat.clear()
            beat.update(trial)
            used.add(found["kind"])
    place = stagecraft.place_for(rows)
    if place and place not in {s for r in past[-2:] for s in r.get("sets", [])}:
        # One set per clip, on the last full stage, where the story lands.
        for beat in reversed([b for b in picks if b["stage"] == "world" and "backdrop" not in b]):
            beat["backdrop"] = "scene:" + place
            break
    for before, beat in zip(picks, picks[1:]):
        old, new = number(before["punch"]), number(beat["punch"])
        if old and new and old[1] == new[1] or before["stage"] == beat["stage"] == "behind" and not old:
            beat["recall"] = True


def suggest(rows, busy=(), share=0.2):
    """Rank whole sentences. Few beats, short concrete punches, faces for the rest.

    Skip questions, sensitive talk and the closing reaction. World and card may
    take at most the given share of the clip.
    """
    if not rows or SENSITIVE.search(" ".join(r["text"].casefold() for r in rows)):
        return []
    total = rows[-1]["end"]
    ranked = []
    onsets = [r["times"][0] for r in rows] + [total]
    for group in sentences(rows):
        start, spoken_end = group[0]["times"][0], group[-1]["end"]
        # Hold the finished sentence through the natural pause that follows it.
        end = min(spoken_end + 1.2, next((t for t in onsets if t >= spoken_end - 0.001), total))
        text = " ".join(r["text"] for r in group)
        words = [(clean(w), t) for r in group for w, t in zip(r["text"].split(), r["times"])]
        words = [(w, t) for w, t in words if norm(w)]
        # A short reply that throws the question's own word back is usually the joke or the turn.
        i = next(i for i, r in enumerate(rows) if r is group[0])
        asked = {norm(w) for w in rows[i - 1]["text"].split()} if i and rows[i - 1]["text"].rstrip().endswith("?") else set()
        echo = [(w, t) for w, t in words if norm(w) in asked - SOFT and 3 < len(norm(w)) <= 9]
        if echo and 2 <= len(words) <= 5 and "?" not in text and "[" not in text:
            w, t = echo[0]
            beat = dict(kind="kinetic", stage="behind", start=start, end=min(max(end, t + 1.5), total), punch=w,
                        anchor=" ".join(group[0]["text"].split()[:3]), reason=text)
            if ready(beat, rows) and beat["end"] <= total - 1:
                ranked.append((4.5, start, beat))
                continue
        if (not 3 <= len(words) <= 11 or not 1.4 <= end - start <= 5 or "[" in text
                or text.rstrip()[-1] == "?" or end > total - min(6, 0.15 * total)):
            continue
        content = [(w, t) for w, t in words if norm(w) not in SOFT and 3 < len(norm(w)) <= 12
                   and not ABSTRACT.search(norm(w))]
        numbers = [i for i, (w, t) in enumerate(words) if w[0].isdigit()]
        if numbers:
            i = numbers[-1]
            pair = i + 1 < len(words) and norm(words[i + 1][0]) in UNITS
            punch = " ".join(w for w, _ in words[i : i + 1 + pair])
        elif content:
            # Prefer the later of equally long words: speech lands on the end.
            punch = max(enumerate(content), key=lambda c: (
                min(6, len(c[1][0])) + 1.5 * c[0]
                + 3 * bool(stagecraft.prop_for(c[1][0], [norm(w) for w, _ in words]))))[1][0]
        else:
            continue
        low = text.casefold()
        score = 2 * bool(STRESS.search(low)) + 2 * bool(numbers) + ("!" in text) + 0.25 * len(content)
        if score < 1.5:
            continue
        stage = ("card" if TURN.search(low) else
                 "behind" if len(words) <= 5 and len(punch) <= 9 and " " not in punch else "world")
        beat = dict(kind="kinetic", stage=stage, start=start, end=end, punch=punch,
                    anchor=" ".join(group[0]["text"].split()[:3]), reason=text)
        if stage != "behind" and not ready(beat, rows) and len(punch) <= 9 and " " not in punch:
            # Fast talk leaves no pause for a full stage. A word on the set can outlast its sentence.
            onset = next(t for w, t in words if w == punch)
            beat.update(stage="behind", end=min(max(end, onset + 1.8), total))
        if ready(beat, rows):
            ranked.append((score, start, beat))
    picks, spent = [], 0.0
    weight = {start: score for score, start, _ in ranked}
    for score, start, beat in sorted(ranked, key=lambda r: (-r[0], r[1])):
        length = 0 if beat["stage"] == "behind" else beat["end"] - beat["start"]
        if len(picks) >= max(1, round(total / 15)) or spent + length > share * total or any(
            beat["start"] < e + g and beat["end"] + g > s
            for s, e, g in [(p["start"], p["end"], 3.5) for p in picks] + [(*b, 0.6) for b in busy]
        ):
            continue
        picks.append(beat)
        spent += length
    picks.sort(key=lambda b: b["start"])
    for before, beat in zip(picks, picks[1:]):
        # Two words on the set may answer each other. Two full stages in a row are a template.
        if beat["stage"] == before["stage"] != "behind":
            beat["stage"] = "world" if before["stage"] != "world" else "card"
    # Shrinking the face into its window is a strong move, so a clip spends it once.
    cards = [b for b in picks if b["stage"] == "card"]
    picks = [b for b in picks if b not in cards[1:]]
    while sum(b["end"] - b["start"] for b in picks if b["stage"] != "behind") > share * total:
        picks.remove(min((b for b in picks if b["stage"] != "behind"), key=lambda b: weight[b["start"]]))
    for beat in picks:
        if beat["stage"] == "behind":
            beat["behind"] = True
    return picks


def ready(beat, rows):
    try:
        validate({**beat, "behind": beat["stage"] == "behind"}, rows)
    except ValueError:
        return False
    return True


def opening(rows, beats=()):
    """Is something at stake in the first three seconds? If not, offer real questions as a cold open."""
    if not rows:
        return dict(weak=False, questions=[])
    rows = [dict(r, end=r.get("end", r["times"][-1])) for r in rows]
    groups = [(" ".join(r["text"] for r in g), g[0]["times"][0], g[-1]["end"]) for g in sentences(rows)]
    early = [b["start"] for b in beats] + [
        a for text, a, _ in groups
        if "?" in text or STRESS.search(text.casefold()) or re.search(r"\d", text)]
    found = []
    for (text, a, b), (answer, *_) in zip(groups, groups[1:]):
        words = [norm(w) for w in text.split() if norm(w)]
        if not text.rstrip().endswith("?") or a < 3 or not 2 <= len(words) <= 9 or b - a > 4:
            continue
        # The best question is short and its answer picks up the same word.
        echo = {w for w in words if w not in SOFT and len(w) > 3} & {norm(w) for w in answer.split()}
        found.append((3 * bool(echo) + 1 / len(words), dict(start=a, end=b, text=text)))
    found.sort(key=lambda f: -f[0])
    return dict(weak=not any(t < 3 for t in early), questions=[f[1] for f in found[:3]])


def teaser(clip, start, end):
    """Repeat one question in front of the edit, before its answer, and move the whole timeline."""
    extra = [k for k in ("scenes", "panels", "mix", "words", "phrases", "visuals") if clip.get(k)]
    brief = clip.get("direction", {})
    if extra or any(b["kind"] != "kinetic" for b in brief.get("beats", [])):
        raise ValueError("Add the teaser before other timed work: " + ", ".join(extra or ["beats"]))
    if not clip.get("cuts") or not isinstance(clip.get("captions"), list):
        raise ValueError("The teaser needs cuts and inline captions")
    start, end = round(start * 30) / 30, round(end * 30) / 30
    length, at = round(end - start, 4), 0.0
    if not 0.6 <= length <= 4:
        raise ValueError("Keep the teaser between 0.6 and 4 seconds")
    for a, b in clip["cuts"]:
        size = round((b - a) * 30) / 30
        if at <= start and end <= at + size + 1e-6:
            source = [round(a + start - at, 4), round(a + end - at, 4)]
            break
        at += size
    else:
        raise ValueError("Take the teaser from inside one cut")
    move = lambda t, by: round(t + by, 4)
    # Allow for frame rounding, but never show half a sentence.
    head = [dict(r, times=[max(0.0, move(t, -start)) for t in r["times"]], end=min(length, move(r["end"], -start)))
            for r in clip["captions"] if r["times"][0] >= start - 0.05 and r["end"] <= end + 0.05]
    if not head or not head[-1]["text"].rstrip().endswith("?"):
        raise ValueError("Stop the teaser on a complete question, before the answer")
    out = json.loads(json.dumps(clip))
    out["cuts"] = [source] + out["cuts"]
    out["captions"] = head + [dict(r, times=[move(t, length) for t in r["times"]], end=move(r["end"], length))
                              for r in out["captions"]]
    camera = []
    for shot in out.get("camera", []):
        a, b = max(start, shot["start"]), min(end, shot["end"])
        if b - a > 0.02:
            part = dict(shot, start=move(a, -start), end=move(b, -start))
            for key in ("x", "y", "zoom"):
                if key + "End" in shot:
                    # The renderer eases each interval, so sample the same curve at both ends.
                    for name, t in ((key, a), (key + "End", b)):
                        u = (t - shot["start"]) / (shot["end"] - shot["start"])
                        part[name] = shot[key] + (shot[key + "End"] - shot[key]) * u * u * (3 - 2 * u)
            camera.append(part)
    if "camera" in out:
        out["camera"] = camera + [dict(s, start=move(s["start"], length), end=move(s["end"], length)) for s in out["camera"]]
    brief = out.get("direction", {})
    for beat in brief.get("beats", []):
        beat.update(start=move(beat["start"], length), end=move(beat["end"], length))
    if "quiet" in brief:
        brief["quiet"] = [[move(a, length), move(b, length)] for a, b in brief["quiet"]]
    for note in brief.get("gestureReview", []):
        note["at"] = move(note["at"], length)
    return out


def draft(plan, base):
    """Add beats around the author's existing choices. The story map stays editorial work."""
    from v2_captions import align

    notes, past = [], stagecraft.recent()
    for clip in plan["clips"]:
        rows = clip.get("captions")
        if isinstance(rows, str):
            rows = json.loads((base / rows).read_text(encoding="utf-8-sig"))
        if rows is None:
            words = clip.get("words", [])
            if isinstance(words, str):
                words = json.loads((base / words).read_text(encoding="utf-8-sig"))["words"]
            # Freeze these rows in the plan so beats and subtitles share one timing.
            rows = clip["captions"] = align(words, clip.pop("phrases", None))
        brief = clip.setdefault("direction", {})
        beats = brief.setdefault("beats", [])
        busy = [(e["start"], e["end"]) for e in beats + clip.get("scenes", [])]
        busy += [tuple(q) for q in brief.get("quiet", [])]
        added = suggest(rows, busy)
        others = [r for r in past if r["clip"] != clip["name"]]
        dress(added, rows, brief, others)
        beats.extend(added)
        beats.sort(key=lambda b: b["start"])
        brief.setdefault("camera", "drift")
        for key, value in dict(intent="Bangun kalimat kunci tepat saat diucapkan.", tone="kinetik",
                               protect="Jaga reaksi penutup tanpa grafis.").items():
            brief.setdefault(key, value)
        clip.setdefault("scenes", [])
        past = others + [stagecraft.style(clip["name"], brief)]
        notes.append((clip["name"], added))
    return notes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("plan", type=Path)
    parser.add_argument("output", type=Path, help="New plan next to the original")
    parser.add_argument("--teaser", nargs=3, metavar=("CLIP", "START", "END"),
                        help="Only repeat this question, in edit seconds, as a cold open")
    args = parser.parse_args()
    if args.output.exists() or args.output.resolve().parent != args.plan.resolve().parent:
        parser.error("Write a new file in the folder of the original plan")
    data = json.loads(args.plan.read_text(encoding="utf-8-sig"))
    sys.stdout.reconfigure(encoding="utf-8")
    if args.teaser:
        name, start, end = args.teaser
        if name not in [c["name"] for c in data["clips"]]:
            parser.error("Unknown clip " + name)
        data["clips"] = [teaser(c, float(start), float(end)) if c["name"] == name else c for c in data["clips"]]
        args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print("Cold open added. Listen to both joins and confirm the answer is not heard early.")
        raise SystemExit
    for name, added in draft(data, args.plan.resolve().parent):
        print(f"{name}: {len(added)} kinetic beats")
        for beat in added:
            print(f"  {beat['start']:.2f}-{beat['end']:.2f} {beat['stage']:6} [{beat['punch']}] {beat['reason']}"
                  + "".join(f" | {k}: {beat[k]}" for k in ("object", "backdrop", "recall") if k in beat))
    for clip in data["clips"]:
        start = opening(clip["captions"], clip["direction"]["beats"])
        if start["weak"]:
            print(f"{clip['name']}: nothing is at stake in the first 3 seconds. Cut in later or open with a question:")
            for q in start["questions"]:
                print(f"  --teaser {clip['name']} {q['start']:.2f} {q['end']:.2f}   {q['text']}")
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Review each stage and punch, then map direction.story before the master render.")
