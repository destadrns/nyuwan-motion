"""In-scene (on-footage) motion graphics composited live around the tracked speaker.

Original Nyuwanlex multi-variant editorial kit — every mode defaults to a distinct
breathable treatment (zero uniform card/paper-slab spam, zero AI HUD glow, zero
card containers) with optional `variant` overrides:

  lapis-judul      bare* (clean behind-head type) | stabilo | poster | paper
  busur-kompas     paper* (torn scraps + tape + 3D) | stickers | steps
  tanda-tunjuk     arrow* (bare note + curved arrow) | paper
  strip-suara      editorial* (serif numerals + active brush) | bar | paper
  susun-tipografi  brush* (bare italic + bristle punch) | minimal | paper
  bilah-rana       wipe* (slim ink wipe + swipe label) | paper
"""

from functools import lru_cache
from math import cos, exp, pi, sin
import os
from pathlib import Path
import subprocess as sp
import urllib.request as http

import cv2 as cv
import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
MODES = {"lapis-judul", "busur-kompas", "tanda-tunjuk", "strip-suara", "susun-tipografi", "bilah-rana"}
LEGACY_MODES = {
    "behind-stack": "lapis-judul",
    "halo-arc": "busur-kompas",
    "callout-leader": "tanda-tunjuk",
    "hud-pill": "strip-suara",
    "type-cluster": "susun-tipografi",
    "wipe-bar": "bilah-rana",
}


def canonical_mode(mode):
    return LEGACY_MODES.get(mode, mode)
MOODS = {"bara", "kertas", "bahari", "kunyit", "pandan"}
ICONS = {"spark", "bolt", "heart", "alert", "eye", "clock", "check", "flame"}
IVORY = (251, 245, 236)  # #FBF5EC warm editorial ivory

# Nyuwanlex bundled OFL font trio (subtitle dialog stays DM Sans 550 via v2_captions.py).
DISPLAY = ROOT / "public/fonts/nyuwan/BricolageGrotesque.ttf"
SERIF = ROOT / "public/fonts/nyuwan/InstrumentSerif-Italic.ttf"
MONO = ROOT / "public/fonts/nyuwan/SpaceMono-Bold.ttf"
SANS = ROOT / "public/fonts/dm-sans/DM-Sans.ttf"
_FALLBACK_DISPLAY = ROOT / "public/fonts/anton/Anton-Regular.ttf"
_FALLBACK_SERIF = ROOT / "animations/styles/stick-figure/engine/template/web/fonts/Lora-Variable.ttf"
W, H, FPS = 1080, 1920, 30

# Original Nyuwanlex channel style presets — earthy cinema tones, zero neon template palettes.
PROFILES = {
    "senja-bara": dict(accent="#E85A34", mood="bara", shadow="#140b09", vignette=0.24, dimOnBehind=0.24, zoomPulse=0.020, autoSfx=True),
    "arsip-kertas": dict(accent="#C97A2B", mood="kertas", shadow="#16110c", vignette=0.18, dimOnBehind=0.18, zoomPulse=0.015, autoSfx=True),
    "bahari-malam": dict(accent="#48A9A6", mood="bahari", shadow="#081115", vignette=0.22, dimOnBehind=0.20, zoomPulse=0.018, autoSfx=True),
    "kunyit-hangat": dict(accent="#E2AF34", mood="kunyit", shadow="#120f09", vignette=0.17, dimOnBehind=0.18, zoomPulse=0.022, autoSfx=True),
    "pandan-tenang": dict(accent="#5FA882", mood="pandan", shadow="#0a130f", vignette=0.16, dimOnBehind=0.18, zoomPulse=0.019, autoSfx=True),
}


def resolve_profile(raw):
    """Normalize a styleProfile preset string or custom dict."""
    if not raw:
        return None
    if isinstance(raw, str):
        if raw not in PROFILES:
            raise ValueError(f"Unknown styleProfile {raw!r}; choose from {sorted(PROFILES)}")
        return dict(PROFILES[raw])
    if not isinstance(raw, dict):
        raise ValueError("styleProfile must be a preset name or object")
    base = dict(PROFILES[raw["preset"]]) if "preset" in raw else dict(PROFILES["senja-bara"])
    base.update({k: v for k, v in raw.items() if k != "preset"})
    if base.get("mood") not in MOODS:
        raise ValueError(f"Choose styleProfile mood from {sorted(MOODS)}")
    return base


def cues(beats, enabled=True):
    """Generate subtle synced SFX cues for on-footage beats without overriding explicit silence."""
    if not enabled:
        return []
    out = []
    for b in beats:
        if b.get("kind") != "onfootage" or b.get("sfx") is False:
            continue
        a, end = float(b["start"]), float(b["end"])
        mode = canonical_mode(b["mode"])
        if mode == "bilah-rana":
            out.append(dict(start=a, end=end, sound="whoosh"))
        elif mode == "lapis-judul":
            out.append(dict(start=a, end=min(end, a + 0.42), sound="sub"))
            out.append(dict(start=a, end=min(end, a + 0.36), sound="air"))
        elif mode == "susun-tipografi":
            out.append(dict(start=a, end=min(end, a + 0.36), sound="sub"))
        elif mode == "tanda-tunjuk":
            out.append(dict(start=min(end - 0.08, a + 0.24), end=min(end, a + 0.38), sound="click"))
        elif mode == "busur-kompas":
            for j in range(len(b.get("nodes", []))):
                t0 = a + j * 0.14
                if t0 + 0.12 <= end:
                    out.append(dict(start=t0, end=t0 + 0.12, sound="click"))
        elif mode == "strip-suara":
            out.append(dict(start=a, end=min(end, a + 0.14), sound="click"))
    return out


@lru_cache(64)
def _font(kind, size, weight=None):
    if kind == "display":
        path = DISPLAY if DISPLAY.is_file() else _FALLBACK_DISPLAY
    elif kind == "serif":
        path = SERIF if SERIF.is_file() else _FALLBACK_SERIF
    elif kind == "mono":
        path = MONO if MONO.is_file() else SANS
    else:
        path = SANS
    f = ImageFont.truetype(str(path), size)
    if kind == "display" and path == DISPLAY:
        try:
            f.set_variation_by_axes([96, weight or 800, 84])
        except Exception:
            pass
    elif kind == "sans" and weight is not None:
        try:
            f.set_variation_by_axes([24, weight])
        except Exception:
            pass
    elif kind == "serif" and path == _FALLBACK_SERIF:
        try:
            f.set_variation_by_axes([weight or 500])
        except Exception:
            pass
    return f


def _ease_out(x):
    u = min(1.0, max(0.0, x))
    return 1.0 - (1.0 - u) ** 3


def _motion(x, mood):
    """Distinct physical easing curve per Nyuwanlex mood."""
    u = min(1.0, max(0.0, x))
    if u in (0.0, 1.0):
        return u
    if mood == "bara":  # snappy print-stamp settle
        return 1.0 - 2.0 ** (-9.0 * u)
    if mood == "kertas":  # calm editorial glide
        return 1.0 - (1.0 - u) ** 4
    if mood == "bahari":  # smooth damped wave rise
        return sin(u * pi * 0.5) ** 0.85
    if mood == "kunyit":  # gentle warm back-out overshoot
        c1 = 1.25
        return 1.0 + (c1 + 1.0) * (u - 1.0) ** 3 + c1 * (u - 1.0) ** 2
    if mood == "pandan":  # soft botanical spring
        return 1.0 - exp(-5.4 * u) * cos(7.0 * u)
    return _ease_out(u)


def _hex(color):
    return ImageColor.getrgb(color)


def _diamond(d, cx, cy, r, fill=None, outline=None, width=2):
    pts = [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)]
    d.polygon(pts, fill=fill, outline=outline, width=width)


def _double_rule(d, x, y, width, rgb, alpha, thick=5, ratio=0.34, align="left"):
    """Signature Nyuwanlex double-step datum rule: short thick accent + full 1px ivory hair."""
    w = max(12.0, width)
    seg = max(8.0, w * ratio)
    if align == "center":
        x0 = x - w * 0.5
        d.line([(x0, y + 6), (x0 + w, y + 6)], fill=(*IVORY, int(135 * alpha)), width=2)
        d.line([(x - seg * 0.5, y), (x + seg * 0.5, y)], fill=(*rgb, int(242 * alpha)), width=thick)
    elif align == "right":
        d.line([(x - w, y + 6), (x, y + 6)], fill=(*IVORY, int(135 * alpha)), width=2)
        d.line([(x - seg, y), (x, y)], fill=(*rgb, int(242 * alpha)), width=thick)
    else:
        d.line([(x, y + 6), (x + w, y + 6)], fill=(*IVORY, int(135 * alpha)), width=2)
        d.line([(x, y), (x + seg, y)], fill=(*rgb, int(242 * alpha)), width=thick)


def _draw_icon(d, name, cx, cy, r, stroke, width=3):
    """Crisp geometric vector icons drawn cleanly at any scale."""
    c = stroke
    if name == "bolt":
        pts = [(cx + r * 0.12, cy - r * 0.72), (cx - r * 0.42, cy + r * 0.05),
               (cx - r * 0.02, cy + r * 0.05), (cx - r * 0.16, cy + r * 0.72),
               (cx + r * 0.44, cy - r * 0.08), (cx + r * 0.02, cy - r * 0.08)]
        d.polygon(pts, fill=c)
    elif name == "alert":
        pts = [(cx, cy - r * 0.66), (cx + r * 0.64, cy + r * 0.56), (cx - r * 0.64, cy + r * 0.56)]
        d.polygon(pts, outline=c, width=width)
        d.line([(cx, cy - r * 0.22), (cx, cy + r * 0.16)], fill=c, width=width)
        d.ellipse((cx - width * 0.7, cy + r * 0.3, cx + width * 0.7, cy + r * 0.3 + width * 1.4), fill=c)
    elif name == "check":
        d.line([(cx - r * 0.46, cy + r * 0.04), (cx - r * 0.12, cy + r * 0.38),
                (cx + r * 0.50, cy - r * 0.38)], fill=c, width=width + 1, joint="curve")
    elif name == "heart":
        d.ellipse((cx - r * 0.58, cy - r * 0.48, cx + r * 0.06, cy + r * 0.14), fill=c)
        d.ellipse((cx - r * 0.06, cy - r * 0.48, cx + r * 0.58, cy + r * 0.14), fill=c)
        d.polygon([(cx - r * 0.54, cy + r * 0.02), (cx + r * 0.54, cy + r * 0.02), (cx, cy + r * 0.64)], fill=c)
    elif name == "eye":
        d.arc((cx - r * 0.68, cy - r * 0.46, cx + r * 0.68, cy + r * 0.46), 195, 345, fill=c, width=width)
        d.arc((cx - r * 0.68, cy - r * 0.46, cx + r * 0.68, cy + r * 0.46), 15, 165, fill=c, width=width)
        d.ellipse((cx - r * 0.2, cy - r * 0.2, cx + r * 0.2, cy + r * 0.2), fill=c)
    elif name == "clock":
        d.ellipse((cx - r * 0.6, cy - r * 0.6, cx + r * 0.6, cy + r * 0.6), outline=c, width=width)
        d.line([(cx, cy), (cx, cy - r * 0.34)], fill=c, width=width)
        d.line([(cx, cy), (cx + r * 0.28, cy + r * 0.12)], fill=c, width=width)
    elif name == "flame":
        pts = [(cx, cy - r * 0.68), (cx + r * 0.46, cy - r * 0.08), (cx + r * 0.40, cy + r * 0.42),
               (cx, cy + r * 0.66), (cx - r * 0.40, cy + r * 0.42), (cx - r * 0.46, cy - r * 0.08)]
        d.polygon(pts, fill=c)
    else:  # spark
        pts = []
        for k in range(8):
            ang = k * pi / 4 - pi / 2
            rad = r * (0.72 if k % 2 == 0 else 0.22)
            pts.append((cx + cos(ang) * rad, cy + sin(ang) * rad))
        d.polygon(pts, fill=c)


def audio_rms(media_path, n_frames, fps=FPS):
    """Normalized per-frame RMS envelope [0..1] directly from the clip audio track."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(media_path), "-vn", "-ac", "1", "-ar", "48000", "-f", "s16le", "-"]
    try:
        raw = sp.run(cmd, capture_output=True, check=True).stdout
    except (sp.SubprocessError, FileNotFoundError):
        return np.zeros(n_frames, dtype=np.float32)
    pcm = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    step = 48000 // fps
    out = np.zeros(n_frames, dtype=np.float32)
    for i in range(n_frames):
        chunk = pcm[i * step:(i + 1) * step]
        if len(chunk):
            out[i] = float(np.sqrt(np.mean(chunk * chunk)))
    peak = float(np.percentile(out, 98)) if np.any(out) else 1.0
    out = np.clip(out / max(peak, 1e-4), 0.0, 1.0)
    return cv.GaussianBlur(out.reshape(1, -1), (5, 1), 1.0).ravel()


VARIANTS = {
    "lapis-judul": ("bare", "stabilo", "poster", "paper"),
    "busur-kompas": ("paper", "stickers", "steps"),
    "tanda-tunjuk": ("arrow", "paper"),
    "strip-suara": ("editorial", "bar", "paper"),
    "susun-tipografi": ("brush", "minimal", "paper"),
    "bilah-rana": ("wipe", "paper"),
}


def resolve_variant(beat):
    mode = canonical_mode(beat.get("mode"))
    choices = VARIANTS.get(mode, ())
    if not choices:
        return None
    v = beat.get("variant")
    return choices[0] if v is None else str(v).strip().lower()


def validate(beat):
    mode = canonical_mode(beat.get("mode"))
    if mode not in MODES:
        raise ValueError(f"Choose onfootage mode from {sorted(MODES)}")
    variant = resolve_variant(beat)
    if variant not in VARIANTS[mode]:
        raise ValueError(f"Choose {mode} variant from {VARIANTS[mode]}")
    mood = beat.get("mood", "bara")
    if mood not in MOODS:
        raise ValueError(f"Choose mood from {sorted(MOODS)}")
    span = beat["end"] - beat["start"]
    if span < (0.55 if mode == "bilah-rana" else 0.85):
        raise ValueError("Give onfootage beats enough reading/motion time")
    if mode == "lapis-judul" and beat.get("behind") is not True:
        raise ValueError("lapis-judul requires behind=true for subject depth masking")
    if mode not in ("lapis-judul", "busur-kompas") and beat.get("behind"):
        raise ValueError("Only lapis-judul and busur-kompas support behind=true")
    if mode == "busur-kompas":
        nodes = beat.get("nodes", [])
        if not 2 <= len(nodes) <= 3 or any(not isinstance(n, dict) or not n.get("label") for n in nodes):
            raise ValueError("busur-kompas requires 2-3 nodes with labels")
    if mode == "tanda-tunjuk":
        if not isinstance(beat.get("title"), str) or not beat["title"].strip():
            raise ValueError("tanda-tunjuk requires a short title")
        if "target" in beat:
            tx, ty = beat["target"]
            if not (0.05 <= tx <= 0.95 and 0.08 <= ty <= 0.85):
                raise ValueError("tanda-tunjuk target must be normalized inside frame")
    if mode == "strip-suara":
        items = beat.get("items")
        if items is not None:
            if not 1 <= len(items) <= 3 or any(not isinstance(it, dict) or not it.get("label") for it in items):
                raise ValueError("strip-suara items needs 1-3 {icon, label} entries")
        elif not beat.get("label"):
            raise ValueError("strip-suara requires label or items")
    if mode == "susun-tipografi":
        if not isinstance(beat.get("punch"), str) or not beat["punch"].strip():
            raise ValueError("susun-tipografi requires a punch word/phrase")


def _fit_font(kind, text, target_w, max_size, weight=None):
    size = max_size
    while size > 24:
        f = _font(kind, size, weight)
        if f.getlength(text) <= target_w:
            return f
        size -= 4
    return _font(kind, 24, weight)


def _alpha_blit(frame, layer, matte=None, behind=False):
    """Composite RGBA PIL layer over or behind the subject matte."""
    arr = np.asarray(layer, dtype=np.float32)
    alpha = arr[:, :, 3:4] / 255.0
    if behind and matte is not None:
        m = matte.astype(np.float32)
        if m.ndim == 2:
            m = m[:, :, None]
        if m.max() > 1.5:
            m /= 255.0
        if m.shape[0] < frame.shape[0]:
            pad = np.zeros((frame.shape[0], frame.shape[1], 1), dtype=np.float32)
            pad[:m.shape[0]] = m
            m = pad
        alpha = alpha * (1.0 - m)
    rgb = arr[:, :, 2::-1]  # RGB -> BGR
    frame[:] = np.clip(frame.astype(np.float32) * (1.0 - alpha) + rgb * alpha, 0, 255).astype(np.uint8)


def _print_text(layer, pos, text, f, fill, edge_col=None, radius=0, alpha=1.0):
    """Crisp editorial ink typography with tight grounded shadow (zero AI neon glow)."""
    x, y = pos
    d = ImageDraw.Draw(layer)
    sh_a = int(175 * alpha) if radius >= 0 else 0
    if sh_a > 4:
        d.text((x + 2, y + 3), text, font=f, fill=(14, 11, 10, sh_a))
    d.text((x, y), text, font=f, fill=(*fill, int(255 * alpha)))


def _ink_on(rgb):
    """Pick dark charcoal or warm ivory ink with crisp print contrast over a highlighter swipe."""
    luma = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]
    return (22, 18, 15) if luma > 128 else IVORY


def _beat_seed(beat, extra=0):
    return int(round(float(beat.get("start", 0.0)) * 1000)) * 31 + extra + len(canonical_mode(beat.get("mode", ""))) * 7


def _wobble_swipe(layer, x0, y0, x1, y1, rgb, alpha, progress=1.0, seed=7, angle=-1.4):
    """Organic tilted stabilo highlighter stroke wiping left-to-right (deterministic per beat)."""
    p = min(1.0, max(0.0, progress))
    if p <= 0.02 or alpha <= 0.02 or x1 <= x0 + 6:
        return
    rng = np.random.default_rng(seed)
    w = max(14, int(x1 - x0))
    h = max(18, int(y1 - y0))
    strip = Image.new("RGBA", (w + 30, h + 26), (0, 0, 0, 0))
    sd = ImageDraw.Draw(strip)
    steps = max(4, min(14, w // 42))
    top_edge = [(10 + (w * k / steps), 8 + float(rng.uniform(-2.6, 2.6))) for k in range(steps + 1)]
    bot_edge = [(10 + (w * k / steps) + float(rng.uniform(-2, 2)), h + 15 + float(rng.uniform(-2.6, 2.6))) for k in range(steps, -1, -1)]
    sd.polygon(top_edge + bot_edge, fill=(*rgb, int(234 * alpha)))
    if p < 0.999:
        cut_x = int(10 + (w + 18) * p)
        mask = Image.new("L", strip.size, 0)
        ImageDraw.Draw(mask).polygon([(0, 0), (cut_x + 10, 0), (cut_x - 4, strip.height), (0, strip.height)], fill=255)
        arr = np.asarray(strip).copy()
        arr[:, :, 3] = (arr[:, :, 3].astype(np.float32) * (np.asarray(mask, dtype=np.float32) / 255.0)).astype(np.uint8)
        strip = Image.fromarray(arr, "RGBA")
    rot = strip.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
    layer.alpha_composite(rot, (int(x0 - 14), int(y0 - 12)))


def _hand_stroke(d, pts, color, width, progress=1.0, seed=11, wobble=1.8):
    """Draw a deterministic organic pen stroke with progressive draw-on animation."""
    if len(pts) < 2 or progress <= 0.02:
        return
    rng = np.random.default_rng(seed)
    dense = []
    for k in range(len(pts) - 1):
        ax, ay = pts[k]
        bx, by = pts[k + 1]
        seg_len = max(1.0, float(np.hypot(bx - ax, by - ay)))
        sub = max(2, min(14, int(seg_len / 28)))
        nx, ny = -(by - ay) / seg_len, (bx - ax) / seg_len
        for j in range(sub):
            t = j / sub
            jit = 0.0 if (k == 0 and j == 0) else float(rng.uniform(-wobble, wobble))
            dense.append((ax + (bx - ax) * t + nx * jit, ay + (by - ay) * t + ny * jit))
    dense.append(pts[-1])
    total = max(2, int(round(len(dense) * min(1.0, progress))))
    d.line(dense[:total], fill=color, width=width, joint="curve")


def _hand_underline(d, x0, y0, width_px, color, width=4, progress=1.0, seed=13):
    """Slightly bowed hand-inked underline drawn left-to-right."""
    w = max(16.0, float(width_px))
    pts = [(x0 + w * (k / 6.0), y0 + sin(pi * k / 6.0) * 2.8) for k in range(7)]
    _hand_stroke(d, pts, color, width=width, progress=progress, seed=seed, wobble=1.5)


def _hand_circle(d, cx, cy, rx, ry, color, width=4, progress=1.0, seed=17):
    """Imperfect hand-drawn pen loop overlapping slightly past 360 degrees."""
    rng = np.random.default_rng(seed)
    n = 28
    pts = []
    for k in range(n + 1):
        ang = -pi * 0.65 + (2.08 * pi) * (k / n)
        dr = 1.0 + float(rng.uniform(-0.045, 0.045)) + 0.04 * (k / n)
        pts.append((cx + rx * dr * cos(ang), cy + ry * dr * sin(ang)))
    total = max(2, int(round(len(pts) * min(1.0, progress))))
    d.line(pts[:total], fill=color, width=width, joint="curve")


def _hand_arrow(d, pts, color, width=4, progress=1.0, seed=19):
    """Natural curved ink arrow with hand-drawn open V-tip."""
    _hand_stroke(d, pts, color, width=width, progress=min(1.0, progress * 1.08), seed=seed, wobble=1.6)
    if progress >= 0.86 and len(pts) >= 2:
        p0, p1 = pts[-2], pts[-1]
        ang = np.arctan2(p1[1] - p0[1], p1[0] - p0[0])
        head = 17.0
        for off in (0.58, -0.58):
            ex = p1[0] - head * cos(ang + off)
            ey = p1[1] - head * sin(ang + off)
            d.line([p1, (ex, ey)], fill=color, width=width, joint="curve")


def _speaker_anchor(frame, matte=None, clearance=0):
    """Measure (head_cx, head_top_y, head_w) from live matte or face detector for any framing."""
    if matte is not None:
        m = matte if matte.ndim == 2 else matte[:, :, 0]
        fg = m > (100 if m.max() > 1.5 else 0.4)
        rows = np.flatnonzero(fg.sum(axis=1) >= 12)
        if len(rows):
            top_y = int(rows[0])
            band = fg[top_y + 12 : min(top_y + 150, fg.shape[0])]
            cols = np.flatnonzero(band.mean(axis=0) > 0.25) if len(band) else np.array([])
            if len(cols) >= 24:
                return int(cols.mean()), top_y, int(cols[-1] - cols[0])
    yunet = ROOT / "bin/models/face_detection_yunet_2023mar.onnx"
    if yunet.is_file() and hasattr(cv, "FaceDetectorYN"):
        det = _yunet(str(yunet))
        _, faces = det.detect(cv.resize(frame, (288, 512)))
        if faces is not None and len(faces):
            fx, fy, fw, fh = max(faces[:, :4], key=lambda b: b[2] * b[3])
            sx, sy = W / 288.0, H / 512.0
            return int((fx + fw * 0.5) * sx), int(max(40, (fy - fh * 0.16) * sy)), int(fw * sx)
    return W // 2, int(clearance) if clearance else 340, 240


@lru_cache(1)
def _yunet(model_path):
    return cv.FaceDetectorYN.create(model_path, "", (288, 512), 0.6, 0.3, 5)


# MIT Microsoft FluentUI Emoji 3D map (auto-cached outside Git in ~/.nyuwanlex-assets/fluent3d/).
_FLUENT_HOST = "raw.githubusercontent.com"
_FLUENT_BASE = f"https://{_FLUENT_HOST}/microsoft/fluentui-emoji/main/assets/"
FLUENT_MAP = {
    "spark": ("Sparkles", "sparkles_3d.png"),
    "bolt": ("High%20voltage", "high_voltage_3d.png"),
    "flame": ("Fire", "fire_3d.png"),
    "clock": ("Stopwatch", "stopwatch_3d.png"),
    "hourglass": ("Hourglass%20not%20done", "hourglass_not_done_3d.png"),
    "alert": ("Warning", "warning_3d.png"),
    "check": ("Check%20mark%20button", "check_mark_button_3d.png"),
    "heart": ("Red%20heart", "red_heart_3d.png"),
    "eye": ("Eyes", "eyes_3d.png"),
    "pin": ("Round%20pushpin", "round_pushpin_3d.png"),
    "pushpin": ("Pushpin", "pushpin_3d.png"),
    "clip": ("Paperclip", "paperclip_3d.png"),
    "label": ("Label", "label_3d.png"),
    "megaphone": ("Megaphone", "megaphone_3d.png"),
    "money": ("Money%20with%20wings", "money_with_wings_3d.png"),
    "chart": ("Chart%20increasing", "chart_increasing_3d.png"),
    "idea": ("Light%20bulb", "light_bulb_3d.png"),
    "search": ("Magnifying%20glass%20tilted%20left", "magnifying_glass_tilted_left_3d.png"),
    "memo": ("Memo", "memo_3d.png"),
    "target": ("Bullseye", "bullseye_3d.png"),
}
CREAM_PAPER = (245, 237, 218)


def _sticker_dir():
    raw = os.environ.get("NYUWANLEX_ASSETS_DIR", "").strip()
    return (Path(raw) if raw else (Path.home() / ".nyuwanlex-assets")) / "fluent3d"


def _load_fluent_png(key, online=True):
    """Load an MIT Fluent 3D PNG from global/local cache, fetching once if online."""
    spec = FLUENT_MAP.get(str(key or "").lower())
    if not spec:
        return None
    folder, fname = spec
    local_hits = [
        _sticker_dir() / fname,
        ROOT / "public/assets/props" / fname.replace("_", "-"),
        ROOT / "public/assets/3d-clay" / fname.replace("_3d", "").replace("_", "-"),
    ]
    for p in local_hits:
        if p.is_file():
            try:
                return Image.open(p).convert("RGBA")
            except OSError:
                continue
    if not online:
        return None
    dest = _sticker_dir() / fname
    try:
        req = http.Request(_FLUENT_BASE + f"{folder}/3D/{fname}", headers={"User-Agent": "Nyuwanlex/3.1"})
        with http.urlopen(req, timeout=6) as resp:
            data = resp.read(512_001)
        if len(data) <= 512_000 and data[:8] == b"\x89PNG\r\n\x1a\n":
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            return Image.open(dest).convert("RGBA")
    except (OSError, ValueError):
        return None
    return None


@lru_cache(96)
def _torn_paper_strip(w, h, base_col, seed, angle_q):
    """Cached fibrous torn paper scrap with realistic tooth noise and soft cast shadow."""
    rng = np.random.default_rng(seed)
    w, h = max(24, int(w)), max(24, int(h))
    pad = 28
    tw, th = w + pad * 2, h + pad * 2
    pts = []
    for x in range(pad, pad + w + 1, 10):
        pts.append((x, pad + float(rng.uniform(-4.8, 4.8))))
    for y in range(pad, pad + h + 1, 8):
        pts.append((pad + w + float(rng.uniform(-5.5, 5.5)), y))
    for x in range(pad + w, pad - 1, -10):
        pts.append((x, pad + h + float(rng.uniform(-4.8, 4.8))))
    for y in range(pad + h, pad - 1, -8):
        pts.append((pad + float(rng.uniform(-5.5, 5.5)), y))
    m_im = Image.new("L", (tw, th), 0)
    ImageDraw.Draw(m_im).polygon(pts, fill=255)
    m = np.asarray(m_im)
    noise = cv.GaussianBlur(rng.normal(0, 7.0, (th, tw)).astype(np.float32), (3, 3), 0.7)
    arr = np.zeros((th, tw, 4), dtype=np.uint8)
    for c in range(3):
        arr[:, :, c] = np.clip(base_col[c] + noise, 0, 255).astype(np.uint8)
    arr[:, :, 3] = m
    sh_arr = np.zeros((th, tw, 4), dtype=np.uint8)
    sh_arr[:, :, :3] = (8, 6, 4)
    sh_arr[:, :, 3] = (cv.GaussianBlur(m, (25, 25), 9.0) * 0.50).astype(np.uint8)
    out = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    out.alpha_composite(Image.fromarray(sh_arr, "RGBA"), (5, 9))
    out.alpha_composite(Image.fromarray(arr, "RGBA"))
    return out.rotate(angle_q * 0.5, resample=Image.Resampling.BICUBIC, expand=True)


@lru_cache(48)
def _masking_tape(w, h, seed, angle_q):
    """Cached translucent slightly crinkled cream masking tape strip."""
    rng = np.random.default_rng(seed)
    w, h = max(24, int(w)), max(14, int(h))
    pad = 8
    tw, th = w + pad * 2, h + pad * 2
    pts = [
        (pad + float(rng.uniform(-4, 4)), pad),
        (pad + w + float(rng.uniform(-4, 4)), pad),
        (pad + w + float(rng.uniform(-5, 5)), pad + h),
        (pad + float(rng.uniform(-5, 5)), pad + h),
    ]
    m_im = Image.new("L", (tw, th), 0)
    ImageDraw.Draw(m_im).polygon(pts, fill=168)
    grain = rng.normal(0, 6.0, (th, tw))
    arr = np.zeros((th, tw, 4), dtype=np.uint8)
    for c, v in enumerate((234, 222, 192)):
        arr[:, :, c] = np.clip(v + grain, 0, 255).astype(np.uint8)
    arr[:, :, 3] = np.asarray(m_im)
    return Image.fromarray(arr, "RGBA").rotate(angle_q * 0.5, resample=Image.Resampling.BICUBIC, expand=True)


@lru_cache(64)
def _brush_swipe(w, h, rgb, seed, angle_q):
    """Cached translucent bristle-grain stabilo/paint stroke (not a flat polygon)."""
    rng = np.random.default_rng(seed)
    w, h = max(24, int(w)), max(20, int(h))
    pad = 24
    tw, th = w + pad * 2, h + pad * 2
    streaks = rng.uniform(0.68, 1.0, (th, 1)).astype(np.float32)
    fine = cv.resize(rng.uniform(0.76, 1.0, (max(4, th // 3), max(8, tw // 10))).astype(np.float32), (tw, th))
    grain = np.clip(streaks * fine * 1.15, 0.55, 1.0)
    mask = np.zeros((th, tw), dtype=np.float32)
    for row in range(pad - 2, pad + h + 2):
        lx = int(pad - 4 + rng.normal(0, 4.2) + abs(row - (pad + h / 2)) * 0.12)
        rx = int(pad + w + 4 + rng.normal(0, 5.2) - abs(row - (pad + h / 2)) * 0.10)
        if rx > lx:
            mask[row, max(0, lx):min(tw, rx)] = 1.0
    mask = cv.GaussianBlur(mask, (5, 3), 0.9)
    alpha = np.clip(mask * grain * 240.0, 0, 244).astype(np.uint8)
    arr = np.zeros((th, tw, 4), dtype=np.uint8)
    for c in range(3):
        arr[:, :, c] = np.clip(rgb[c] * (0.90 + 0.14 * grain), 0, 255).astype(np.uint8)
    arr[:, :, 3] = alpha
    return Image.fromarray(arr, "RGBA").rotate(angle_q * 0.5, resample=Image.Resampling.BICUBIC, expand=True)


@lru_cache(96)
def _die_cut_sticker(key, size, border, angle_q, online=True):
    """Wrap an MIT Fluent 3D PNG (or crisp vector fallback) in a white die-cut rim + drop shadow."""
    size = max(28, int(size))
    raw = _load_fluent_png(key, online=online)
    if raw is not None:
        im = raw.resize((size, size), Image.Resampling.LANCZOS)
    else:
        im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        di = ImageDraw.Draw(im)
        di.ellipse((4, 4, size - 4, size - 4), fill=(238, 190, 72, 255))
        _draw_icon(di, key if key in ICONS else "spark", size * 0.5, size * 0.5, size * 0.34, (24, 20, 16, 255), width=max(2, size // 18))
    pad = border + 16
    canvas = Image.new("RGBA", (size + pad * 2, size + pad * 2), (0, 0, 0, 0))
    canvas.alpha_composite(im, (pad, pad))
    a = np.asarray(canvas)[:, :, 3]
    k = cv.getStructuringElement(cv.MORPH_ELLIPSE, (border * 2 + 1, border * 2 + 1))
    dil = cv.GaussianBlur(cv.dilate(a, k), (3, 3), 0.7)
    rim = np.zeros((*dil.shape, 4), dtype=np.uint8)
    rim[:, :, :3] = (248, 244, 236)
    rim[:, :, 3] = dil
    sh = np.zeros((*dil.shape, 4), dtype=np.uint8)
    sh[:, :, :3] = (10, 8, 6)
    sh[:, :, 3] = (cv.GaussianBlur(dil, (21, 21), 7.5) * 0.52).astype(np.uint8)
    out = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    out.alpha_composite(Image.fromarray(sh, "RGBA"), (4, 8))
    out.alpha_composite(Image.fromarray(rim, "RGBA"))
    out.alpha_composite(canvas)
    return out.rotate(angle_q * 0.5, resample=Image.Resampling.BICUBIC, expand=True) if angle_q else out


def _paste_rgba(layer, img, pos, alpha=1.0, wipe_p=1.0):
    """Composite a cached RGBA sprite with optional opacity and snappy left-to-right wipe."""
    if alpha <= 0.02 or wipe_p <= 0.02:
        return
    sp_im = img
    if alpha < 0.99 or wipe_p < 0.99:
        arr = np.asarray(img, dtype=np.float32).copy()
        if wipe_p < 0.99:
            w = arr.shape[1]
            cut = int(w * min(1.0, wipe_p))
            arr[:, cut:, 3] = 0.0
        if alpha < 0.99:
            arr[:, :, 3] *= float(alpha)
        sp_im = Image.fromarray(arr.astype(np.uint8), "RGBA")
    layer.alpha_composite(sp_im, (int(pos[0]), int(pos[1])))


def _paint_behind_stack(layer, beat, p_in, p_out, rgb, mood, anchor, online=True):
    a = p_in * p_out
    if a <= 0.01:
        return
    seed = _beat_seed(beat, 1)
    variant = resolve_variant(beat) or "bare"
    top = str(beat.get("top", "")).upper()
    bot = str(beat.get("bottom", beat.get("anchor", ""))).upper()
    pill = str(beat.get("pill", "")).strip()
    head_cx, head_top_y, head_w = anchor
    dy = int(16 * (1.0 - p_in))

    top_margin = 104
    base_pill = 42 if pill else 0
    base_gap = 14 if pill else 0
    base_top = 108 if top else 0
    base_bot = 132 if bot else 0
    unit_h = base_pill + base_gap + base_top + base_bot + (44 if variant == "paper" else 22)
    budget = max(120, head_top_y - top_margin + 18)
    scale = float(np.clip(budget / max(unit_h, 1), 0.48, 1.06))
    cx = int(np.clip((head_cx + W // 2) * 0.5, 360, 720))
    label_txt = (pill.capitalize() if pill.isupper() else pill) if pill else ""

    if variant == "paper":
        tf = _fit_font("display", top, 540, int(84 * scale), 700) if top else None
        bf = _fit_font("display", bot, 560, int((114 if top else 132) * scale), 800) if bot else None
        pf = _font("serif", max(26, int(40 * scale))) if pill else None
        text_w = max(tf.getlength(top) if tf else 0, bf.getlength(bot) if bf else 0, pf.getlength(label_txt) + 48 if pf else 0)
        paper_w = int(np.clip(text_w + 116, 360, 700))
        paper_h = int((pf.size + 10 if pf else 0) + (tf.size * 0.92 if tf else 0) + (bf.size * 1.02 if bf else 0) + 46)
        y_base = int(beat["y"]) if "y" in beat else max(top_margin, head_top_y + 4 - paper_h)
        px = int(np.clip(cx - paper_w // 2, 48, W - 48 - paper_w))
        py = max(56, y_base - 24) + dy
        _paste_rgba(layer, _torn_paper_strip(paper_w, paper_h, CREAM_PAPER, seed, -3), (px - 28, py - 28), alpha=a)
        _paste_rgba(layer, _masking_tape(112, 30, seed + 1, -34), (px - 36, py - 10), alpha=a)
        _paste_rgba(layer, _masking_tape(112, 30, seed + 2, 26), (px + paper_w - 86, py - 16), alpha=a)
        st_sz = max(50, int(82 * scale))
        _paste_rgba(layer, _die_cut_sticker(beat.get("sticker", "clip"), st_sz, 6, -24, online=online), (px - 20, py - st_sz // 2 - 4), alpha=a)
        cur_y = py + 22
        if pf and label_txt:
            _print_text(layer, (int(px + (paper_w - pf.getlength(label_txt)) * 0.5 + 14), cur_y), label_txt, pf, (176, 52, 32), radius=-1, alpha=a)
            cur_y += pf.size + 8
        if tf:
            _print_text(layer, (int(px + (paper_w - tf.getlength(top)) * 0.5), cur_y), top, tf, (28, 24, 20), radius=-1, alpha=a)
            cur_y += int(tf.size * 0.90)
        if bf:
            _print_text(layer, (int(px + (paper_w - bf.getlength(bot)) * 0.5), cur_y), bot, bf, (20, 16, 12), radius=-1, alpha=a)
        return

    # Breathable borderless variants ("bare", "stabilo", "poster") — ZERO paper slab behind head!
    if variant == "poster":
        tf = _fit_font("display", top, 900, int(116 * scale), 800) if top else None
        bf = _fit_font("display", bot, 900, int((146 if top else 172) * scale), 800) if bot else None
        pf = _font("serif", max(28, int(42 * scale))) if pill else None
    else:
        tf = _fit_font("display", top, 860, int(102 * scale), 700) if top else None
        bf = _fit_font("display", bot, 840, int((128 if top else 160) * scale), 800) if bot else None
        pf = _font("serif", max(28, int(42 * scale))) if pill else None

    total_h = (pf.size + int(12 * scale) if pf else 0) + (int(tf.size * 0.90) if tf else 0) + (int(bf.size * 0.94) if bf else 0)
    y_base = int(beat["y"]) if "y" in beat else max(top_margin, head_top_y + 10 - total_h)
    cur_y = y_base + dy
    d = ImageDraw.Draw(layer)

    if pf and label_txt:
        tw = pf.getlength(label_txt)
        tx = int(np.clip(cx - tw * 0.5, 84, W - 84 - tw))
        if variant == "poster":
            # Quiet wide hairline rule flanking eyebrow (A24 documentary title style)
            mid_y = cur_y + pf.size * 0.54
            d.line([(max(72, tx - 56), mid_y), (tx - 16, mid_y)], fill=(*rgb, int(225 * a)), width=2)
            d.line([(tx + tw + 16, mid_y), (min(W - 72, tx + tw + 56), mid_y)], fill=(*rgb, int(225 * a)), width=2)
            _print_text(layer, (tx, cur_y), label_txt, pf, IVORY, alpha=a)
        else:
            _print_text(layer, (tx, cur_y), label_txt, pf, rgb if variant == "bare" else IVORY, alpha=a)
            _hand_underline(d, tx - 2, cur_y + pf.size + 2, tw + 4, (*rgb, int(225 * a)), width=3, progress=min(1.0, p_in * 1.15), seed=seed)
        cur_y += pf.size + int(12 * scale)

    if tf:
        tw = tf.getlength(top)
        tx = int(np.clip(cx - tw * 0.5, 56, W - 56 - tw))
        _print_text(layer, (tx, cur_y), top, tf, IVORY, alpha=a)
        cur_y += int(tf.size * 0.90)

    if bf:
        tw = bf.getlength(bot)
        bx = int(np.clip(cx - tw * 0.5, 64, W - 64 - tw))
        if variant == "stabilo":
            # Single tight wet-bristle swipe strictly behind the punch word (never a whole-stack slab).
            sw_p = min(1.0, max(0.0, (p_in - 0.04) / 0.36))
            _paste_rgba(layer, _brush_swipe(int(tw + 38), int(bf.size + 14), rgb, seed + 4, -3), (bx - 42, cur_y - 16), alpha=a, wipe_p=sw_p)
            if sw_p > 0.30:
                _print_text(layer, (bx, cur_y), bot, bf, _ink_on(rgb), radius=-1, alpha=a)
        elif variant == "poster":
            _print_text(layer, (bx, cur_y), bot, bf, IVORY, alpha=a)
            _hand_underline(d, bx, cur_y + bf.size + 6, tw, (*rgb, int(235 * a)), width=5, progress=min(1.0, p_in * 1.1), seed=seed + 7)
        else:
            # "bare": crisp accent editorial display directly on footage + subtle thin ink rule
            _print_text(layer, (bx, cur_y), bot, bf, rgb, alpha=a)
            _hand_underline(d, bx + int(tw * 0.08), cur_y + bf.size + 4, tw * 0.84, (*IVORY, int(195 * a)), width=3, progress=min(1.0, p_in * 1.1), seed=seed + 9)


_ANCHOR_STATE = {}


def _reset_anchor_cache():
    _ANCHOR_STATE.clear()


def _lock_anchor(frame, beat, matte, clearance):
    """Hold a calm per-beat anchor with deadzone so micro head nods never jitter graphics."""
    raw = _speaker_anchor(frame, matte, clearance)
    key = (canonical_mode(beat.get("mode")), float(beat["start"]), float(beat["end"]), int(clearance))
    prev = _ANCHOR_STATE.get(key)
    if prev is not None:
        if abs(raw[0] - prev[0]) < 60 and abs(raw[1] - prev[1]) < 60 and abs(raw[2] - prev[2]) < 50:
            return prev
    if len(_ANCHOR_STATE) > 64:
        _ANCHOR_STATE.clear()
    _ANCHOR_STATE[key] = raw
    return raw


def _aa_node_sprite(r, rgb, icon_name, ring_diamond=True, circle_fill=True, icon_col=None, scale_aa=2):
    """Render one crisp 2x-supersampled diamond/circle icon badge (retained helper)."""
    pad = 14
    size = int((r + pad) * 2)
    hi = Image.new("RGBA", (size * scale_aa, size * scale_aa), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    c = (size * scale_aa) * 0.5
    rr = r * scale_aa
    if ring_diamond:
        _diamond(hd, c, c, rr + 10 * scale_aa, outline=(*rgb, 185), width=max(2, 3 * scale_aa))
    if circle_fill:
        hd.ellipse((c - rr, c - rr, c + rr, c + rr),
                   fill=(16, 13, 12, 238), outline=(*IVORY, 232), width=max(2, 3 * scale_aa))
    else:
        _diamond(hd, c, c, rr + 2 * scale_aa, fill=(*rgb, 244))
    _draw_icon(hd, icon_name, c, c, rr * 0.54, icon_col or rgb, width=max(2, 3 * scale_aa))
    return hi.resize((size, size), Image.Resampling.LANCZOS)


def _format_count_label(label, progress):
    """Optional smooth rolling count-up for leading integer values (e.g. '100 BULAN')."""
    if progress >= 0.99 or not label:
        return label
    import re
    m = re.search(r"(\d+(?:[.,]\d+)?)", label)
    if not m:
        return label
    raw = m.group(1)
    norm = raw.replace(",", ".")
    try:
        target = float(norm)
    except ValueError:
        return label
    if target <= 1 or len(raw.replace(",", "").replace(".", "")) > 6:
        return label
    val = target * _ease_out(progress)
    if "." in norm:
        dec = len(norm.split(".")[1])
        shown = f"{val:.{dec}f}"
        if "," in raw:
            shown = shown.replace(".", ",")
    else:
        shown = str(max(1, round(val)))
    return label[: m.start()] + shown + label[m.end() :]


def _paint_halo_arc(layer, beat, u, p_in, p_out, rgb, mood, anchor, online=True):
    """Variants: paper* (torn scraps + tape + 3D), stickers (floating 3D + brush), steps (clean numerals)."""
    a = p_in * p_out
    if a <= 0.01:
        return
    nodes = beat["nodes"]
    count = len(nodes)
    seed = _beat_seed(beat, 21)
    variant = resolve_variant(beat) or "paper"
    hx, hy, hw = anchor
    d = ImageDraw.Draw(layer)
    active_f = min(count - 1e-4, max(0.0, u * count * 1.12))
    active_idx = int(active_f)
    top_y = max(150, min(280, hy - 140))
    if count == 2:
        centers = [(int(W * 0.30), top_y + 42, -5), (int(W * 0.70), top_y + 24, 4)]
    else:
        centers = [
            (int(W * 0.19), top_y + 62, -6),
            (int(W * 0.50), top_y - 12, 3),
            (int(W * 0.81), top_y + 72, -4),
        ]

    if variant == "stickers":
        for j, (node, (cx, cy, ang_q)) in enumerate(zip(nodes, centers)):
            enter_t = j * (0.44 / max(1, count))
            np_in = _motion((u - enter_t) / 0.24, mood) * p_out
            if np_in <= 0.02:
                continue
            is_active = j == active_idx
            node_alpha = np_in * (1.0 if is_active else 0.84)
            raw_lbl = str(node["label"]).strip()
            st_key = node.get("sticker") or ("money" if ("jt" in raw_lbl.lower() or "rb" in raw_lbl.lower()) and j == count - 1 else node.get("icon", "spark"))
            sz = 108 if is_active else 88
            st = _die_cut_sticker(st_key, sz, 7, ang_q * 2, online=online)
            _paste_rgba(layer, st, (cx - st.width // 2, cy - 22 - int(12 * (1.0 - np_in))), alpha=node_alpha)
            lf = _fit_font("sans", raw_lbl, 220, 28 if is_active else 24, 800 if is_active else 700)
            tw = lf.getlength(raw_lbl)
            lx = int(np.clip(cx - tw * 0.5, 52, W - 52 - tw))
            ly = cy + sz + 18
            if is_active:
                _paste_rgba(layer, _brush_swipe(int(tw + 26), lf.size + 12, rgb, seed + 30 + j, -2), (lx - 34, ly - 24), alpha=node_alpha)
                _print_text(layer, (lx, ly), raw_lbl, lf, _ink_on(rgb), radius=-1, alpha=node_alpha)
            else:
                _print_text(layer, (lx, ly), raw_lbl, lf, IVORY, alpha=node_alpha)
        return

    if variant == "steps":
        nf = _font("serif", 58)
        lf = _font("sans", 27, 700)
        for j in range(count - 1):
            seg_p = min(1.0, max(0.0, (u - j * 0.24) / 0.24)) * p_out
            if seg_p > 0.02:
                x0, y0, _ = centers[j]
                x1, y1, _ = centers[j + 1]
                d.line([(x0 + 62, y0 + 28), (x0 + 62 + (x1 - x0 - 124) * seg_p, y0 + 28 + (y1 - y0) * seg_p)], fill=(*rgb, int(215 * a)), width=3)
        for j, (node, (cx, cy, _)) in enumerate(zip(nodes, centers)):
            np_in = _motion((u - j * (0.44 / max(1, count))) / 0.24, mood) * p_out
            if np_in <= 0.02:
                continue
            is_active = j == active_idx
            alpha_j = np_in * (1.0 if is_active else 0.72)
            ntxt = f"0{j + 1}"
            _print_text(layer, (cx - nf.getlength(ntxt) * 0.5, cy - 12), ntxt, nf, rgb if is_active else IVORY, alpha=alpha_j)
            lbl = str(node["label"])
            tw = lf.getlength(lbl)
            lx = int(np.clip(cx - tw * 0.5, 48, W - 48 - tw))
            _print_text(layer, (lx, cy + 54), lbl, lf, IVORY, alpha=alpha_j)
            if is_active:
                _hand_underline(d, lx, cy + 54 + lf.size + 6, tw, (*rgb, int(240 * alpha_j)), width=4, progress=min(1.0, np_in * 1.1), seed=seed + j)
        return

    # Connecting hand-drawn curved pen arrows behind paper scraps
    for j in range(count - 1):
        seg_p = min(1.0, max(0.0, (u - j * 0.24) / 0.24)) * p_out
        if seg_p <= 0.02:
            continue
        x0, y0, _ = centers[j]
        x1, y1, _ = centers[j + 1]
        mx, my = (x0 + x1) * 0.5, min(y0, y1) - 12
        _hand_stroke(d, [(x0 + 70, y0 + 40), (mx, my + 24), (x1 - 70, y1 + 40)], (*IVORY, int(225 * a)), width=4, progress=seg_p, seed=seed + j * 5, wobble=2.0)

    for j, (node, (cx, cy, ang_q)) in enumerate(zip(nodes, centers)):
        enter_t = j * (0.48 / max(1, count))
        np_in = _motion((u - enter_t) / 0.26, mood) * p_out
        if np_in <= 0.02:
            continue
        is_active = j == active_idx
        node_alpha = np_in * (1.0 if is_active else 0.86)
        raw_lbl = str(node["label"]).strip()
        parts = raw_lbl.split("/", 1)
        stat = parts[0].strip()
        unit = ("/ " + parts[1].strip()) if len(parts) > 1 else ""
        sf = _fit_font("display", stat, 178, 42 if is_active else 36, 800)
        uf = _font("serif", 28 if is_active else 24) if unit else None
        sw = max(196, min(252, int(max(sf.getlength(stat), uf.getlength(unit) if uf else 0) + 106)))
        sh = 96 if is_active else 86
        px = int(np.clip(cx - sw // 2, 42, W - 42 - sw))
        py = int(cy - int(14 * (1.0 - np_in)))
        base_col = rgb if is_active else CREAM_PAPER
        paper = _torn_paper_strip(sw, sh, base_col, seed + j * 7, ang_q)
        _paste_rgba(layer, paper, (px - 28, py - 28), alpha=node_alpha)
        _paste_rgba(layer, _masking_tape(74, 24, seed + 20 + j, -20 if j % 2 == 0 else 18), (px + sw // 2 - 42, py - 14), alpha=node_alpha)
        st_key = node.get("sticker") or ("money" if ("jt" in raw_lbl.lower() or "rb" in raw_lbl.lower()) and j == count - 1 else node.get("icon", "spark"))
        st_sz = 82 if is_active else 72
        _paste_rgba(layer, _die_cut_sticker(st_key, st_sz, 6, ang_q * 2, online=online), (px - 34, py - 24), alpha=node_alpha)
        ink = _ink_on(base_col)
        tx = px + 68
        ty = py + (12 if unit else 22)
        _print_text(layer, (tx, ty), stat, sf, ink, radius=-1, alpha=node_alpha)
        if uf:
            sub_col = (74, 58, 42) if ink[0] < 60 else (245, 236, 224)
            _print_text(layer, (tx + 4, ty + sf.size + 2), unit, uf, sub_col, radius=-1, alpha=node_alpha)


def _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor, online=True):
    """Variants: arrow* (bare editorial text + curved ink arrow off face) | paper (pinned torn note)."""
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    seed = _beat_seed(beat, 41)
    variant = resolve_variant(beat) or "arrow"
    hx, hy, hw = anchor
    if "target" in beat:
        tx = int(beat["target"][0] * W)
        ty = int(beat["target"][1] * H)
        side = beat.get("side") or ("left" if tx > W * 0.5 else "right")
    else:
        side = beat.get("side") or ("left" if hx > W * 0.5 else "right")
        dir_sign = -1 if side == "left" else 1
        tx = int(np.clip(hx + dir_sign * max(156, hw * 0.98), 140, W - 140))
        ty = int(np.clip(hy + hw * 0.90, 340, 940))
    title = str(beat["title"])
    sub = str(beat.get("sub", ""))
    tf = _fit_font("display", title, 280, 44, 800)
    sf = _fit_font("serif", sub, 270, 34) if sub else None
    nw = int(np.clip(max(tf.getlength(title), sf.getlength(sub) if sf else 0) + (64 if variant == "paper" else 16), 200, 340))
    nh = int(tf.size + (sf.size + 14 if sf else 0) + (44 if variant == "paper" else 18))
    bx = max(36, min(72, tx - nw - 32)) if side == "left" else min(W - 36 - nw, max(W - 72 - nw, tx + 24))
    by = int(np.clip(ty - nh - 120, 180, 740)) + int(14 * (1.0 - p_in))
    ba = _motion(max(0.0, (p_in - 0.05) / 0.95), mood) * p_out
    if ba > 0.02:
        if variant == "paper":
            paper = _torn_paper_strip(nw, nh, CREAM_PAPER, seed, 4 if side == "right" else -4)
            _paste_rgba(layer, paper, (bx - 28, by - 28), alpha=ba)
            _paste_rgba(layer, _die_cut_sticker(beat.get("sticker", "pin"), 68, 5, 18 if side == "right" else -18, online=online), (bx + nw // 2 - 48, by - 52), alpha=ba)
            _print_text(layer, (bx + 30, by + 20), title, tf, (22, 18, 14), radius=-1, alpha=ba)
            if sf:
                _print_text(layer, (bx + 30, by + 22 + tf.size), sub, sf, (176, 52, 32), radius=-1, alpha=ba)
        else:
            tx0 = bx if side == "left" else bx + nw - tf.getlength(title)
            _print_text(layer, (tx0, by), title, tf, IVORY, alpha=ba)
            _hand_underline(d, tx0 - 2, by + tf.size + 6, tf.getlength(title) + 4, (*rgb, int(238 * ba)), width=4, progress=min(1.0, ba * 1.1), seed=seed)
            if sf:
                sx0 = bx if side == "left" else bx + nw - sf.getlength(sub)
                _print_text(layer, (sx0, by + tf.size + 14), sub, sf, rgb, alpha=ba)

    sx = int(bx + nw * 0.5)
    sy = int(by + nh + (18 if variant == "paper" else 8))
    mx = int(sx + (tx - sx) * 0.45)
    my = int(sy + (ty - sy) * 0.58)
    arrow_p = min(1.0, max(0.0, (p_in - 0.14) / 0.86))
    _hand_arrow(d, [(sx, sy), (mx, my), (tx, ty)], (*IVORY, int(242 * a)), width=4, progress=arrow_p, seed=seed + 5)
    if arrow_p > 0.88:
        d.ellipse((tx - 7, ty - 7, tx + 7, ty + 7), fill=(*rgb, int(250 * a)), outline=(*IVORY, int(245 * a)), width=3)


def _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, rms_val, online=True):
    """Variants: editorial* (bare serif numbers + active brush) | bar (Swiss vertical tick) | paper (torn notepad)."""
    a = p_in * p_out
    if a <= 0.01:
        return
    seed = _beat_seed(beat, 61)
    variant = resolve_variant(beat) or "editorial"
    if "items" in beat:
        items = beat["items"]
        count = len(items)
        base_y = int(beat.get("y", 772))
        align_x = int(beat.get("x", 78))
        numbered = bool(beat.get("numbered", True))
        a_t, b_t = float(beat["start"]), float(beat["end"])
        span = max(0.01, b_t - a_t)
        starts = [
            float(it["at"]) if "at" in it else (a_t + span * 0.62 * (j / max(1, count)))
            for j, it in enumerate(items)
        ]
        now = a_t + u * span
        active_idx = max((j for j, st in enumerate(starts) if now >= st - 0.04), default=0)
        nf = _font("serif", 44 if variant == "editorial" else 36)
        if variant != "paper":
            sc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            sd = ImageDraw.Draw(sc)
            for j, item in enumerate(items):
                ip = _motion((now - starts[j]) / 0.30, mood) * p_out
                if ip <= 0.02:
                    continue
                is_active = j == active_idx
                f = _font("display", 40 if is_active else 33, 800 if is_active else 700)
                tw = f.getlength(str(item["label"]).upper())
                y0 = base_y + j * 102
                sd.ellipse((max(0, align_x - 36), max(0, y0 - 18), min(W, align_x + tw + 150), min(H, y0 + 82)),
                           fill=(12, 10, 8, int((84 if is_active else 58) * ip)))
            layer.alpha_composite(sc.filter(ImageFilter.GaussianBlur(28)))
        d = ImageDraw.Draw(layer)
        for j, item in enumerate(items):
            ip = _motion((now - starts[j]) / 0.30, mood) * p_out
            if ip <= 0.02:
                continue
            is_active = j == active_idx
            alpha_j = ip * (1.0 if is_active else 0.80)
            slide_x = int((1.0 - min(1.0, ip)) * -22)
            f = _font("display", 40 if is_active else 33, 800 if is_active else 700) if variant != "paper" else _font("display", 35 if is_active else 30, 800)
            num_txt = str(item.get("num") or f"{j + 1:02d}")
            raw_lbl = str(item["label"]).upper()
            lbl = _format_count_label(raw_lbl, max(0.0, (now - starts[j]) / 0.45))
            tw = f.getlength(lbl)
            x0 = align_x + slide_x
            if variant == "paper":
                pw = int(np.clip((60 if numbered else 14) + tw + 92, 260, 560))
                ph = 66 if is_active else 58
                y0 = base_y + j * 118
                bg_col = rgb if is_active else CREAM_PAPER
                ink = _ink_on(bg_col)
                wipe_p = min(1.0, max(0.0, (now - starts[j]) / 0.16))
                _paste_rgba(layer, _torn_paper_strip(pw, ph, bg_col, seed + j * 5, -3 if j % 2 == 0 else 2), (x0 - 28, y0 - 28), alpha=alpha_j, wipe_p=wipe_p)
                _paste_rgba(layer, _masking_tape(58, 22, seed + 25 + j, -24 if j % 2 == 0 else 20), (x0 + pw - 42, y0 - 10), alpha=alpha_j * wipe_p)
                st_key = item.get("sticker") or ("hourglass" if "bep" in raw_lbl.lower() or "bulan" in raw_lbl.lower() else item.get("icon", "spark"))
                _paste_rgba(layer, _die_cut_sticker(st_key, 76 if is_active else 66, 6, -10 if j % 2 == 0 else 10, online=online), (x0 - 44, y0 - 22), alpha=alpha_j)
                if wipe_p > 0.65:
                    tx = x0 + 56
                    ty = y0 + (ph - f.size) // 2 - 2
                    if numbered:
                        _print_text(layer, (tx, ty - 2), num_txt, nf, ink, radius=-1, alpha=alpha_j)
                        tx += 46
                    _print_text(layer, (tx, ty), lbl, f, ink, radius=-1, alpha=alpha_j)
            elif variant == "bar":
                y0 = base_y + j * 94
                bar_c = (*rgb, int(250 * alpha_j)) if is_active else (*IVORY, int(118 * alpha_j))
                d.rectangle((x0, y0 + 6, x0 + (7 if is_active else 4), y0 + 58), fill=bar_c)
                tx = x0 + 24
                if numbered:
                    _print_text(layer, (tx, y0 + 6), num_txt, nf, rgb if is_active else IVORY, alpha=alpha_j)
                    tx += 54
                _print_text(layer, (tx, y0 + (8 if is_active else 12)), lbl, f, IVORY, alpha=alpha_j)
            else:
                # "editorial": bare serif numerals + crisp text; only active row gets a tight brush swipe.
                y0 = base_y + j * 102
                tx = x0
                if numbered:
                    _print_text(layer, (tx, y0), num_txt, nf, rgb if is_active else IVORY, alpha=alpha_j)
                    tx += 60
                if is_active:
                    sw_p = min(1.0, max(0.0, (now - starts[j]) / 0.18))
                    _paste_rgba(layer, _brush_swipe(int(tw + 28), f.size + 14, rgb, seed + j * 13, -3 if j % 2 == 0 else 2), (tx - 34, y0 - 20), alpha=alpha_j, wipe_p=sw_p)
                    if sw_p > 0.35:
                        _print_text(layer, (tx, y0 + 4), lbl, f, _ink_on(rgb), radius=-1, alpha=alpha_j)
                else:
                    _print_text(layer, (tx, y0 + 6), lbl, f, IVORY, alpha=alpha_j)
                    _hand_underline(d, tx, y0 + f.size + 12, tw, (*rgb, int(210 * alpha_j)), width=3, progress=min(1.0, ip * 1.1), seed=seed + j * 7)
        return

    lbl = str(beat["label"]).upper()
    f = _font("display", 30, 800)
    has_wave = bool(beat.get("waveform", True))
    tw = f.getlength(lbl)
    wave_w = 114 if has_wave else 0
    pw = int(tw + 52 + wave_w) if variant != "paper" else int(tw + 96 + wave_w)
    px = (W - pw) // 2 if beat.get("align") == "center" else int(beat.get("x", 72))
    py = int(beat.get("y", 214)) - int(14 * (1.0 - p_in))
    if variant == "paper":
        _paste_rgba(layer, _torn_paper_strip(pw, 58, CREAM_PAPER, seed, -2), (px - 28, py - 28), alpha=a)
        _paste_rgba(layer, _die_cut_sticker(beat.get("sticker", "megaphone"), 66, 5, -12, online=online), (px - 36, py - 20), alpha=a)
        _print_text(layer, (px + 54, py + 12), lbl, f, (22, 18, 14), radius=-1, alpha=a)
        bar_base = (32, 26, 20)
        wx0 = int(px + 70 + tw)
    else:
        _paste_rgba(layer, _brush_swipe(int(tw + 26), f.size + 14, rgb, seed, -2), (px - 30, py - 14), alpha=a, wipe_p=min(1.0, p_in * 1.15))
        _print_text(layer, (px + 2, py + 10), lbl, f, _ink_on(rgb), radius=-1, alpha=a)
        bar_base = IVORY
        wx0 = int(px + 34 + tw)
    if has_wave:
        d = ImageDraw.Draw(layer)
        for k in range(10):
            taper = sin(pi * (k + 0.5) / 10)
            phase = 0.52 + 0.48 * abs(sin(u * 24.0 + k * 0.85))
            amp = max(0.14, min(1.0, rms_val * phase * (0.45 + 0.75 * taper)))
            bh = int(6 + 28 * amp)
            x = wx0 + k * 10
            d.line([(x, py + 27 - bh // 2), (x, py + 27 + bh // 2)], fill=(*(rgb if k % 2 == 0 else bar_base), int(242 * a)), width=4)


def _paint_type_cluster(layer, beat, p_in, p_out, rgb, online=True):
    """Variants: brush* (bare italic lead + wet bristle punch) | minimal (scale + thin rule) | paper (memo scrap)."""
    a = p_in * p_out
    if a <= 0.01:
        return
    seed = _beat_seed(beat, 81)
    variant = resolve_variant(beat) or "brush"
    tag = str(beat.get("tag", "")).strip()
    lead = str(beat.get("lead", ""))
    punch = str(beat["punch"]).upper()
    x0 = int(beat.get("x", 82))
    y0 = int(np.clip(beat.get("y", 820), 180, 960)) + int(16 * (1.0 - p_in))
    sf = _font("serif", 52 if variant != "paper" else 42) if lead else None
    pf = _fit_font("display", punch, W - x0 - 110, 92 if variant == "minimal" else 84, 800)
    d = ImageDraw.Draw(layer)
    if variant == "paper":
        if lead and sf:
            lw = int(max(240, sf.getlength(lead) + 74))
            _paste_rgba(layer, _torn_paper_strip(lw, 58, CREAM_PAPER, seed, 3), (x0 - 28, y0 - 28), alpha=a)
            _paste_rgba(layer, _die_cut_sticker(beat.get("sticker", "megaphone"), 84, 6, -20, online=online), (x0 + lw - 42, y0 - 38), alpha=a)
            _print_text(layer, (x0 + 30, y0 + 6), lead, sf, (22, 18, 14), radius=-1, alpha=a)
            y0 += 84
        elif tag:
            tf = _font("sans", 24, 700)
            _paste_rgba(layer, _masking_tape(int(tf.getlength(tag) + 48), 34, seed + 1, -4), (x0 - 8, y0 - 10), alpha=a)
            _print_text(layer, (x0 + 16, y0 - 2), tag, tf, (28, 22, 16), radius=-1, alpha=a)
            y0 += 48
    else:
        if tag:
            tf = _font("sans", 24, 700)
            d.line([(x0, y0 + 15), (x0 + 22, y0 + 15)], fill=(*rgb, int(245 * a)), width=4)
            _print_text(layer, (x0 + 32, y0), tag.capitalize() if tag.isupper() else tag, tf, IVORY, alpha=a)
            y0 += 36
        if lead and sf:
            _print_text(layer, (x0, y0), lead, sf, IVORY, alpha=a)
            if variant == "brush":
                _hand_underline(d, x0, y0 + sf.size + 4, sf.getlength(lead), (*rgb, int(225 * a)), width=3, progress=min(1.0, p_in * 1.1), seed=seed)
            y0 += 66
    if variant == "minimal":
        _print_text(layer, (x0, y0), punch, pf, rgb, alpha=a)
        _hand_underline(d, x0, y0 + pf.size + 6, pf.getlength(punch), (*IVORY, int(210 * a)), width=4, progress=min(1.0, p_in * 1.1), seed=seed + 5)
    else:
        pw = int(pf.getlength(punch) + 44)
        swipe_p = min(1.0, max(0.0, (p_in - 0.04) / 0.24))
        _paste_rgba(layer, _brush_swipe(pw, pf.size + 18, rgb, seed + 4, -3), (x0 - 30, y0 - 18), alpha=a, wipe_p=swipe_p)
        if swipe_p > 0.35:
            _print_text(layer, (x0, y0 + 4), punch, pf, _ink_on(rgb), radius=-1, alpha=a)


def _paint_wipe_bar(frame, layer, beat, u, rgb, online=True):
    """Variants: wipe* (slim editorial diagonal ink wipe + bare brush label) | paper (ripped cream sheet)."""
    if 0.0 < u < 1.0:
        zoom = 1.0 + 0.026 * sin(pi * u)
        if zoom > 1.002:
            M = np.float32([[zoom, 0, W / 2 * (1 - zoom)], [0, zoom, H / 2 * (1 - zoom)]])
            frame[:] = cv.warpAffine(frame, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
    seed = _beat_seed(beat, 99)
    variant = resolve_variant(beat) or "wipe"
    rng = np.random.default_rng(seed)
    edge_x = int(-140 + (W + 280) * _ease_out(u))
    fade = sin(pi * min(1.0, max(0.0, u)))
    d = ImageDraw.Draw(layer)
    if variant == "paper":
        pts = [(edge_x + int(rng.uniform(-16, 16)), y) for y in range(0, H + 40, 32)]
        d.polygon(pts + [(edge_x + 150, H + 20), (edge_x + 150, 0)], fill=(*CREAM_PAPER, int(235 * fade)))
        d.line(pts, fill=(*rgb, int(230 * fade)), width=7, joint="curve")
    else:
        skew = 135
        d.polygon([(edge_x - 22 + skew, 0), (edge_x + 18 + skew, 0), (edge_x + 14 - skew, H), (edge_x - 26 - skew, H)], fill=(*rgb, int(205 * fade)))
        d.polygon([(edge_x - 4 + skew, 0), (edge_x + 4 + skew, 0), (edge_x + 2 - skew, H), (edge_x - 6 - skew, H)], fill=(*IVORY, int(235 * fade)))
    lbl = str(beat.get("label", "")).upper()
    if lbl and 0.14 < u < 0.88:
        la = min(1.0, (u - 0.14) / 0.16, (0.88 - u) / 0.16)
        lf = _fit_font("display", lbl, 680, 78, 800)
        ly = int(beat.get("y", 976))
        if variant == "paper":
            lw = int(lf.getlength(lbl) + 96)
            lx = (W - lw) // 2
            _paste_rgba(layer, _torn_paper_strip(lw, lf.size + 34, rgb, seed + 3, -3), (lx - 28, ly - 28), alpha=la)
            _paste_rgba(layer, _die_cut_sticker(beat.get("sticker", "label"), 82, 6, 22, online=online), (lx + lw - 46, ly - 32), alpha=la)
            _print_text(layer, (lx + 42, ly + 12), lbl, lf, _ink_on(rgb), radius=-1, alpha=la)
        else:
            tw = lf.getlength(lbl)
            lx = int((W - tw) * 0.5)
            _paste_rgba(layer, _brush_swipe(int(tw + 44), lf.size + 18, rgb, seed + 5, -3), (lx - 42, ly - 18), alpha=la)
            _print_text(layer, (lx, ly + 2), lbl, lf, _ink_on(rgb), radius=-1, alpha=la)


def paint(frame, beat, t, color, matte=None, rms_val=0.35, clearance=0, dim=0.0, zoom_pulse=0.0, online=True):
    """Render one on-footage beat directly onto the live 1080x1920 BGR frame."""
    a, b = beat["start"], beat["end"]
    u = min(1.0, max(0.0, (t - a) / max(0.001, b - a)))
    mood = beat.get("mood", "bara")
    rgb = _hex(beat.get("accent", color))
    p_in = _motion((t - a) / 0.34, mood)
    p_out = _ease_out((b - t) / 0.20)
    env = float(p_in * p_out)
    mode = canonical_mode(beat["mode"])
    is_online = bool(beat.get("online", online))

    zp = float(beat.get("zoomPulse", zoom_pulse))
    if zp > 0.001 and mode in ("lapis-judul", "susun-tipografi", "tanda-tunjuk") and 0.0 < u < 1.0:
        zoom = 1.0 + min(0.05, zp) * sin(pi * u)
        if zoom > 1.001:
            M = np.float32([[zoom, 0, W * 0.5 * (1 - zoom)], [0, zoom, H * 0.44 * (1 - zoom)]])
            frame[:] = cv.warpAffine(frame, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
            if matte is not None:
                matte = cv.warpAffine(matte, M, (matte.shape[1], matte.shape[0]), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)

    bg_dim = float(beat.get("dim", dim))
    if mode == "lapis-judul" and matte is not None and bg_dim > 0.005 and env > 0.01:
        m = matte.astype(np.float32)
        if m.ndim == 2:
            m = m[:, :, None]
        if m.max() > 1.5:
            m /= 255.0
        if m.shape[0] < frame.shape[0]:
            pad = np.zeros((frame.shape[0], frame.shape[1], 1), dtype=np.float32)
            pad[:m.shape[0]] = m
            m = pad
        factor = 1.0 - (1.0 - m) * min(0.45, bg_dim) * env
        frame[:] = np.clip(frame.astype(np.float32) * factor, 0, 255).astype(np.uint8)

    anchor = _lock_anchor(frame, beat, matte, clearance)

    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if mode == "lapis-judul":
        _paint_behind_stack(layer, beat, p_in, p_out, rgb, mood, anchor, online=is_online)
    elif mode == "busur-kompas":
        _paint_halo_arc(layer, beat, u, p_in, p_out, rgb, mood, anchor, online=is_online)
    elif mode == "tanda-tunjuk":
        _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor, online=is_online)
    elif mode == "strip-suara":
        _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, float(rms_val), online=is_online)
    elif mode == "susun-tipografi":
        _paint_type_cluster(layer, beat, p_in, p_out, rgb, online=is_online)
    elif mode == "bilah-rana":
        _paint_wipe_bar(frame, layer, beat, u, rgb, online=is_online)

    _alpha_blit(frame, layer, matte=matte, behind=bool(beat.get("behind")))
