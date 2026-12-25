"""In-scene (on-footage) motion graphics composited live around the tracked speaker.

Original Nyuwanlex "Stabilo & Tinta Tangan" editorial language — warm hand-inked
typography (Bricolage Grotesque, Instrument Serif Italic, DM Sans), organic tilted
highlighter swipes, imperfect pen underlines, and natural curved arrows (zero AI
HUD diamonds, zero neon glow halos, zero card/box/capsule containers):

  lapis-judul      Depth-masked display stack over tilted stabilo swipe + italic note
  busur-kompas     Hand-drawn curved ink trail linking pen-circled nodes & swipe focus
  tanda-tunjuk     Natural curved ink arrow + small pen ring pointing off the face
  strip-suara      Editorial serif-numbered list with active stabilo swipe or ink bars
  susun-tipografi  Italic serif lead + Bricolage punch slammed across stabilo marker
  bilah-rana       Bold dry-brush ink wipe sweep + tilted marker label
"""

from functools import lru_cache
from math import cos, exp, pi, sin
from pathlib import Path
import subprocess as sp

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


def validate(beat):
    mode = canonical_mode(beat.get("mode"))
    if mode not in MODES:
        raise ValueError(f"Choose onfootage mode from {sorted(MODES)}")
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


def _paint_behind_stack(layer, beat, p_in, p_out, rgb, mood, anchor):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    seed = _beat_seed(beat, 1)
    top = str(beat.get("top", "")).upper()
    bot = str(beat.get("bottom", beat.get("anchor", ""))).upper()
    pill = str(beat.get("pill", "")).strip()
    head_cx, head_top_y, head_w = anchor
    dy = int(18 * (1.0 - p_in))

    top_margin = 104
    base_pill = 44 if pill else 0
    base_gap = 24 if pill else 0
    base_top = 114 if top else 0
    base_bot = 132 if bot else 0
    unit_h = base_pill + base_gap + int(base_top * 0.88) + int(base_bot * 0.94)
    budget = max(120, head_top_y - top_margin + 24)
    scale = float(np.clip(budget / max(unit_h, 1), 0.45, 1.06))
    pill_h = int(base_pill * scale) if pill else 0
    gap = int(base_gap * scale) if pill else 0
    tf = _fit_font("display", top, 880, int(base_top * scale), 800) if top else None
    bf = _fit_font("display", bot, 860, int((base_bot if top else 168) * scale), 800) if bot else None
    top_step = int(tf.size * 0.90) if tf else 0
    bot_step = int(bf.size * 0.96) if bf else 0
    total_h = pill_h + gap + top_step + bot_step

    if "y" in beat:
        y_base = int(beat["y"])
    else:
        tuck = int(bf.size * 0.08) if bf else 12
        y_base = max(top_margin, head_top_y + tuck - total_h)
    cx = int(np.clip((head_cx + W // 2) * 0.5, 360, 720))

    cur_y = y_base + dy
    if pill:
        pf = _font("serif", max(30, int(44 * scale)))
        label_txt = pill.capitalize() if pill.isupper() else pill
        tw = pf.getlength(label_txt)
        tx = np.clip(cx - tw / 2, 76, W - 76 - tw)
        ty = cur_y + max(0, (pill_h - pf.size) // 2) - 4
        _print_text(layer, (tx, ty), label_txt, pf, IVORY, alpha=a)
        _hand_underline(d, tx - 4, ty + pf.size + 4, tw + 8, (*rgb, int(242 * a)), width=max(2, int(4 * scale)), progress=min(1.0, p_in * 1.15), seed=seed)
        cur_y += pill_h + gap

    if tf:
        tw = tf.getlength(top)
        tx = np.clip(cx - tw / 2, 56, W - 56 - tw)
        _print_text(layer, (tx, cur_y), top, tf, IVORY, alpha=a)
        cur_y += top_step

    if bf:
        tw = bf.getlength(bot)
        bx = np.clip(cx - tw / 2, 68, W - 68 - tw)
        pad_x = max(14, int(24 * scale))
        pad_y = max(4, int(8 * scale))
        swipe_p = min(1.0, max(0.0, (p_in - 0.05) / 0.85))
        _wobble_swipe(layer, bx - pad_x, cur_y + pad_y, bx + tw + pad_x, cur_y + bf.size + pad_y, rgb, a, progress=swipe_p, seed=seed + 3, angle=-1.4)
        _print_text(layer, (bx, cur_y), bot, bf, _ink_on(rgb), radius=-1, alpha=a)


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


def _paint_halo_arc(layer, beat, u, p_in, p_out, rgb, mood, anchor):
    a = p_in * p_out
    if a <= 0.01:
        return
    nodes = beat["nodes"]
    count = len(nodes)
    seed = _beat_seed(beat, 21)
    hx, hy, hw = anchor
    cx = int(np.clip(hx, 340, 740))
    rx = int(np.clip(hw * 1.40, 275, 395))
    ry = int(np.clip(hw * 0.92, 180, 250))
    cy = int(np.clip(hy + int(ry * 0.50), 290 + ry // 2, 850))
    d = ImageDraw.Draw(layer)
    active_f = min(count - 1e-4, max(0.0, u * count * 1.12))
    active_idx = int(active_f)
    # Organic hand-drawn curved ink trail (zero CAD compass tick marks).
    n_seg = 16
    trail_pts = [
        (cx + rx * cos(pi * (1.14 + 0.72 * (k / n_seg))), cy + ry * sin(pi * (1.14 + 0.72 * (k / n_seg))))
        for k in range(n_seg + 1)
    ]
    _hand_stroke(d, trail_pts, (*IVORY, int(92 * a)), width=3, progress=p_in, seed=seed, wobble=2.6)
    sweep_p = min(1.0, active_f / max(1, count - 1) * 0.85 + 0.15 * p_in)
    _hand_stroke(d, trail_pts, (*rgb, int(232 * a)), width=5, progress=sweep_p, seed=seed, wobble=2.6)

    angles = [pi * 1.24, pi * 1.76] if count == 2 else [pi * 1.22, pi * 1.50, pi * 1.78]
    nf = _font("serif", 42)
    lf = _font("sans", 27, 700)
    for j, (node, ang) in enumerate(zip(nodes, angles)):
        enter_t = j * (0.52 / max(1, count))
        np_in = _motion((u - enter_t) / 0.26, mood) * p_out
        if np_in <= 0.02:
            continue
        is_active = j == active_idx
        node_alpha = np_in * (1.0 if is_active else (0.80 if j < active_idx else 0.64))
        nx = cx + rx * cos(ang)
        ny = max(168, cy + ry * sin(ang))
        r = max(28, int((44 if is_active else 36) * (0.72 + 0.28 * np_in)))
        d.ellipse((nx - r, ny - r, nx + r, ny + r), fill=(20, 17, 15, int(218 * node_alpha)))
        _hand_circle(d, nx, ny, r, r * 0.96, (*(rgb if is_active else IVORY), int(244 * node_alpha)), width=4 if is_active else 3, progress=min(1.0, np_in * 1.15), seed=seed + j * 11)
        ntxt = str(j + 1)
        ntw = nf.getlength(ntxt)
        _print_text(layer, (nx - ntw * 0.5, ny - nf.size * 0.56), ntxt, nf, rgb if is_active else IVORY, alpha=node_alpha)
        lbl = node["label"]
        tw = lf.getlength(lbl)
        lx = np.clip(nx - tw / 2, 54, W - 54 - tw)
        ly = ny - r - 58
        if is_active:
            _wobble_swipe(layer, lx - 12, ly - 2, lx + tw + 12, ly + lf.size + 8, rgb, node_alpha, progress=min(1.0, np_in * 1.1), seed=seed + 30 + j, angle=-1.6 if j % 2 == 0 else 1.2)
            _print_text(layer, (lx, ly), lbl, lf, _ink_on(rgb), radius=-1, alpha=node_alpha)
        else:
            _print_text(layer, (lx, ly), lbl, lf, IVORY, alpha=node_alpha)


def _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    seed = _beat_seed(beat, 41)
    hx, hy, hw = anchor
    if "target" in beat:
        tx = int(beat["target"][0] * W)
        ty = int(beat["target"][1] * H)
        side = beat.get("side") or ("left" if tx > W * 0.5 else "right")
    else:
        side = beat.get("side") or ("left" if hx > W * 0.5 else "right")
        dir_sign = -1 if side == "left" else 1
        tx = int(np.clip(hx + dir_sign * max(148, hw * 0.96), 140, W - 140))
        ty = int(np.clip(hy + hw * 0.88, 320, 940))
    title = beat["title"]
    sub = beat.get("sub", "")
    tf = _fit_font("sans", title, 310, 38, 800)
    sf = _fit_font("serif", sub, 290, 42) if sub else _font("serif", 42)
    bw = int(max(tf.getlength(title), sf.getlength(sub) if sub else 0) + 16)
    bx = max(44, min(78, tx - bw - 48)) if side == "left" else min(W - 44 - bw, max(W - 78 - bw, tx + 32))
    by = int(np.clip(ty - 244, 180, 820))
    ba = _motion(max(0.0, (p_in - 0.06) / 0.94), mood) * p_out
    if ba > 0.02:
        tx0 = bx if side == "left" else bx + bw - tf.getlength(title)
        _print_text(layer, (tx0, by), title, tf, IVORY, alpha=ba)
        _hand_underline(d, tx0 - 2, by + tf.size + 8, tf.getlength(title) + 4, (*rgb, int(242 * ba)), width=4, progress=min(1.0, ba * 1.1), seed=seed)
        if sub:
            sx0 = bx if side == "left" else bx + bw - sf.getlength(sub)
            _print_text(layer, (sx0, by + tf.size + 18), sub, sf, rgb, alpha=ba)

    # Smooth natural curved arrow from below text directly toward outer shoulder target (zero CCTV crosshair).
    start_x = int(bx + bw * (0.45 if side == "left" else 0.55))
    start_y = int(by + tf.size + (sf.size + 26 if sub else 22))
    mid_x = int(start_x + (tx - start_x) * 0.42)
    mid_y = int(start_y + (ty - start_y) * 0.68)
    arrow_p = min(1.0, max(0.0, (p_in - 0.14) / 0.86))
    _hand_arrow(d, [(start_x, start_y), (mid_x, mid_y), (tx, ty)], (*IVORY, int(240 * a)), width=4, progress=arrow_p, seed=seed + 5)
    if arrow_p > 0.88:
        _hand_circle(d, tx, ty, 13, 12, (*rgb, int(240 * a)), width=3, progress=(arrow_p - 0.88) / 0.12, seed=seed + 9)
        d.ellipse((tx - 4, ty - 4, tx + 4, ty + 4), fill=(*IVORY, int(245 * a)))


def _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, rms_val):
    a = p_in * p_out
    if a <= 0.01:
        return
    seed = _beat_seed(beat, 61)
    if "items" in beat:
        items = beat["items"]
        count = len(items)
        base_y = int(beat.get("y", 780))
        align_x = int(beat.get("x", 76))
        numbered = bool(beat.get("numbered", True))
        a_t, b_t = float(beat["start"]), float(beat["end"])
        span = max(0.01, b_t - a_t)
        starts = [
            float(it["at"]) if "at" in it else (a_t + span * 0.62 * (j / max(1, count)))
            for j, it in enumerate(items)
        ]
        now = a_t + u * span
        active_idx = max((j for j, st in enumerate(starts) if now >= st - 0.04), default=0)
        nf = _font("serif", 48)
        sc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sc)
        for j, item in enumerate(items):
            ip = _motion((now - starts[j]) / 0.36, mood) * p_out
            if ip <= 0.02:
                continue
            is_active = j == active_idx
            f = _font("display", 44 if is_active else 34, 800 if is_active else 700)
            tw = f.getlength(item["label"].upper())
            y0 = base_y + j * 108
            sd.ellipse((max(0, align_x - 36), max(0, y0 - 20), min(W, align_x + tw + 145), min(H, y0 + 88)),
                       fill=(14, 12, 10, int((84 if is_active else 64) * ip)))
        layer.alpha_composite(sc.filter(ImageFilter.GaussianBlur(28)))
        d = ImageDraw.Draw(layer)
        for j, item in enumerate(items):
            ip = _motion((now - starts[j]) / 0.36, mood) * p_out
            if ip <= 0.02:
                continue
            is_active = j == active_idx
            alpha_j = ip * (1.0 if is_active else 0.80)
            slide_x = int((1.0 - min(1.0, ip)) * -22 + (6 if is_active else 0))
            f = _font("display", 44 if is_active else 34, 800 if is_active else 700)
            num_txt = str(item.get("num") or f"{j + 1:02d}")
            raw_lbl = item["label"].upper()
            lbl = _format_count_label(raw_lbl, max(0.0, (now - starts[j]) / 0.48))
            tw = f.getlength(lbl)
            y0 = base_y + j * 108 + int((1.0 - min(1.0, ip)) * 10)
            x0 = align_x + slide_x
            text_x = x0
            if numbered:
                _print_text(layer, (text_x, y0 - (2 if is_active else 6)), num_txt, nf, rgb if is_active else IVORY, alpha=alpha_j)
                text_x += 64
            if is_active:
                # Snappy marker swipe leads the text so dark ink never sits off-swipe over dark footage.
                swipe_p = min(1.0, max(0.0, (now - starts[j]) / 0.16))
                txt_a = min(1.0, max(0.0, (now - starts[j] - 0.03) / 0.18)) * p_out
                _wobble_swipe(layer, text_x - 14, y0 - 2, text_x + tw + 18, y0 + f.size + 10, rgb, alpha_j, progress=swipe_p, seed=seed + j * 13, angle=-1.4 if j % 2 == 0 else 1.1)
                if txt_a > 0.05:
                    _print_text(layer, (text_x, y0), lbl, f, _ink_on(rgb), radius=-1, alpha=txt_a)
            else:
                _print_text(layer, (text_x, y0 + 4), lbl, f, IVORY, alpha=alpha_j)
                _hand_underline(d, text_x, y0 + f.size + 12, tw, (*rgb, int(218 * alpha_j)), width=3, progress=min(1.0, ip * 1.1), seed=seed + j * 7)
        return

    lbl = beat["label"]
    f = _font("sans", 30, 700)
    has_wave = bool(beat.get("waveform", True))
    tw = f.getlength(lbl)
    wave_w = 116 if has_wave else 0
    pw = int(tw + 42 + wave_w)
    px = (W - pw) // 2 if beat.get("align") == "center" else int(beat.get("x", 68))
    py = int(beat.get("y", 214)) - int(14 * (1.0 - p_in))
    _wobble_swipe(layer, px - 10, py + 2, px + tw + 14, py + f.size + 10, rgb, a, progress=min(1.0, p_in * 1.15), seed=seed, angle=-1.2)
    _print_text(layer, (px, py + 2), lbl, f, _ink_on(rgb), radius=-1, alpha=a)
    if has_wave:
        d = ImageDraw.Draw(layer)
        wx0 = int(px + 30 + tw)
        count = 10
        for k in range(count):
            taper = sin(pi * (k + 0.5) / count)
            phase = 0.52 + 0.48 * abs(sin(u * 24.0 + k * 0.85))
            amp = max(0.12, min(1.0, rms_val * phase * (0.45 + 0.75 * taper)))
            bh = int(6 + 28 * amp)
            x = wx0 + k * 10
            col = IVORY if k % 2 == 0 else rgb
            d.line([(x, py + 21 - bh // 2), (x, py + 21 + bh // 2)], fill=(*col, int(242 * a)), width=4)


def _paint_type_cluster(layer, beat, p_in, p_out, rgb):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    seed = _beat_seed(beat, 81)
    tag = beat.get("tag", "").strip()
    lead = beat.get("lead", "")
    punch = beat["punch"].upper()
    x0 = int(beat.get("x", 86))
    y0 = int(np.clip(beat.get("y", 910), 160, 1020)) + int(18 * (1.0 - p_in))
    sf = _font("serif", 58) if lead else None
    pf = _fit_font("display", punch, W - x0 - 110, 96, 800)
    est_w = max(pf.getlength(punch), sf.getlength(lead) if sf else 0)
    sc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sc).ellipse((max(0, x0 - 44), max(0, y0 - 28), min(W, x0 + est_w + 80), min(H, y0 + 230)),
                               fill=(12, 10, 8, int(52 * a)))
    layer.alpha_composite(sc.filter(ImageFilter.GaussianBlur(44)))
    if tag:
        tf = _font("sans", 24, 700)
        d.line([(x0, y0 + 16), (x0 + 24, y0 + 16)], fill=(*rgb, int(248 * a)), width=4)
        _print_text(layer, (x0 + 34, y0), tag.capitalize() if tag.isupper() else tag, tf, IVORY, alpha=a)
        y0 += 38
    if sf:
        _print_text(layer, (x0, y0), lead, sf, IVORY, alpha=a)
        _hand_underline(d, x0, y0 + sf.size + 4, sf.getlength(lead), (*rgb, int(235 * a)), width=4, progress=min(1.0, p_in * 1.1), seed=seed)
        y0 += 68
    pw = pf.getlength(punch)
    _wobble_swipe(layer, x0 - 14, y0 + 4, x0 + pw + 18, y0 + pf.size + 12, rgb, a, progress=min(1.0, max(0.0, (p_in - 0.04) / 0.88)), seed=seed + 5, angle=-1.5)
    _print_text(layer, (x0, y0), punch, pf, _ink_on(rgb), radius=-1, alpha=a)


def _paint_wipe_bar(frame, layer, beat, u, rgb):
    if 0.0 < u < 1.0:
        zoom = 1.0 + 0.028 * sin(pi * u)
        if zoom > 1.002:
            M = np.float32([[zoom, 0, W / 2 * (1 - zoom)], [0, zoom, H / 2 * (1 - zoom)]])
            frame[:] = cv.warpAffine(frame, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
    # Bold editorial marker/ink brush wipe across frame (zero glowing laser).
    seed = _beat_seed(beat, 99)
    pos = -220 + (W + 440) * _ease_out(u)
    fade = sin(pi * min(1.0, max(0.0, u)))
    skew = 135
    d = ImageDraw.Draw(layer)
    d.polygon(
        [(pos - 30 + skew, 0), (pos + 24 + skew, 0), (pos + 18 - skew, H), (pos - 38 - skew, H)],
        fill=(*rgb, int(195 * fade)),
    )
    d.polygon(
        [(pos - 6 + skew, 0), (pos + 5 + skew, 0), (pos + 2 - skew, H), (pos - 9 - skew, H)],
        fill=(*IVORY, int(225 * fade)),
    )
    lbl = beat.get("label", "").upper()
    if lbl and 0.14 < u < 0.88:
        la = min(1.0, (u - 0.14) / 0.16, (0.88 - u) / 0.16)
        lf = _fit_font("display", lbl, 800, 86, 800)
        tw = lf.getlength(lbl)
        lx, ly = (W - tw) / 2, 1004
        _wobble_swipe(layer, lx - 22, ly + 4, lx + tw + 24, ly + lf.size + 12, rgb, la, progress=min(1.0, (u - 0.14) / 0.22), seed=seed, angle=-1.6)
        _print_text(layer, (lx, ly), lbl, lf, _ink_on(rgb), radius=-1, alpha=la)


def paint(frame, beat, t, color, matte=None, rms_val=0.35, clearance=0, dim=0.0, zoom_pulse=0.0):
    """Render one on-footage beat directly onto the live 1080x1920 BGR frame."""
    a, b = beat["start"], beat["end"]
    u = min(1.0, max(0.0, (t - a) / max(0.001, b - a)))
    mood = beat.get("mood", "bara")
    rgb = _hex(beat.get("accent", color))
    p_in = _motion((t - a) / 0.34, mood)
    p_out = _ease_out((b - t) / 0.20)
    env = float(p_in * p_out)
    mode = canonical_mode(beat["mode"])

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
        _paint_behind_stack(layer, beat, p_in, p_out, rgb, mood, anchor)
    elif mode == "busur-kompas":
        _paint_halo_arc(layer, beat, u, p_in, p_out, rgb, mood, anchor)
    elif mode == "tanda-tunjuk":
        _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor)
    elif mode == "strip-suara":
        _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, float(rms_val))
    elif mode == "susun-tipografi":
        _paint_type_cluster(layer, beat, p_in, p_out, rgb)
    elif mode == "bilah-rana":
        _paint_wipe_bar(frame, layer, beat, u, rgb)

    _alpha_blit(frame, layer, matte=matte, behind=bool(beat.get("behind")))
