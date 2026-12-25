"""In-scene (on-footage) motion graphics composited live around the tracked speaker.

Original Nyuwanlex visual identity — warm editorial Indonesian-cinema palette,
bundled OFL typography (Bricolage Grotesque, Instrument Serif Italic, Space Mono),
distinct easing curves, and the "Tanda Siku & Garis Jeda" motif (zero card/box/capsule):

  lapis-judul      Depth-masked display stack + Space Mono diamond eyebrow + datum rule
  busur-kompas     Graduated compass dial arc with diamond-rimmed circular icon nodes
  tanda-tunjuk     Registration crosshair (+), corner ticks, stepped leader & mono/serif label
  strip-suara      Voice-reactive tapered RMS waveform strip or diamond-node rule list
  susun-tipografi  [SPACE MONO] + Instrument Serif italic lead + Bricolage punch & double rule
  bilah-rana       Cinema shutter blade sweep + film-gate flash + micro zoom pulse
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


def _print_text(layer, pos, text, f, fill, edge_col=None, radius=8, alpha=1.0):
    """Crisp editorial press-shadow typography (warm subtle halo, zero heavy neon blur)."""
    x, y = pos
    if edge_col and alpha > 0.05 and radius > 0:
        gl = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        ImageDraw.Draw(gl).text((x, y), text, font=f, fill=(*edge_col, int(72 * alpha)))
        layer.alpha_composite(gl.filter(ImageFilter.GaussianBlur(radius)))
    d = ImageDraw.Draw(layer)
    d.text((x + 3, y + 4), text, font=f, fill=(10, 8, 8, int(195 * alpha)))
    d.text((x, y), text, font=f, fill=(*fill, int(255 * alpha)))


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
    top = str(beat.get("top", "")).upper()
    bot = str(beat.get("bottom", beat.get("anchor", ""))).upper()
    pill = str(beat.get("pill", "")).upper()
    head_cx, head_top_y, head_w = anchor
    dy = int(22 * (1.0 - p_in))

    top_margin = 104
    base_pill = 34 if pill else 0
    base_gap = 20 if pill else 0
    base_top = 122 if top else 0
    base_bot = 142 if bot else 0
    unit_h = base_pill + base_gap + int(base_top * 0.88) + int(base_bot * 0.92)
    budget = max(120, head_top_y - top_margin + 24)
    scale = float(np.clip(budget / max(unit_h, 1), 0.45, 1.08))
    pill_h = int(base_pill * scale) if pill else 0
    gap = int(base_gap * scale) if pill else 0
    tf = _fit_font("display", top, 900, int(base_top * scale), 700) if top else None
    bf = _fit_font("display", bot, 920, int((base_bot if top else 178) * scale), 800) if bot else None
    top_step = int(tf.size * 0.88) if tf else 0
    bot_step = int(bf.size * 0.92) if bf else 0
    total_h = pill_h + gap + top_step + bot_step

    if "y" in beat:
        y_base = int(beat["y"])
    else:
        tuck = int(bf.size * 0.08) if bf else 12
        y_base = max(top_margin, head_top_y + tuck - total_h)
    cx = int(np.clip((head_cx + W // 2) * 0.5, 360, 720))

    # Subtle warm ambient rim (never a harsh neon blob or card edge).
    if beat.get("panel", False):
        gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        gw = int(min(780, max(500, head_w * 2.3)))
        gh = max(76, int(total_h * 0.80))
        gx0 = int(np.clip(cx - gw // 2, 24, W - 24 - gw))
        gy0 = max(28, y_base - int(22 * scale) + dy)
        ImageDraw.Draw(gl).ellipse((gx0, gy0, gx0 + gw, gy0 + gh), fill=(*rgb, int(36 * a)))
        layer.alpha_composite(gl.filter(ImageFilter.GaussianBlur(56)))

    cur_y = y_base + dy
    if pill:
        pf = _font("mono", max(16, int(21 * scale)))
        tw = pf.getlength(pill)
        tx = np.clip(cx - tw / 2, 82, W - 82 - tw)
        ty = cur_y + max(0, (pill_h - pf.size) // 2)
        mid_y = ty + pf.size * 0.52
        _diamond(d, tx - 20, mid_y, 5, fill=(*rgb, int(245 * a)))
        _diamond(d, tx + tw + 20, mid_y, 5, fill=(*rgb, int(245 * a)))
        _print_text(layer, (tx, ty), pill, pf, IVORY, edge_col=rgb, radius=4, alpha=a)
        _double_rule(d, cx, cur_y + pill_h + 2, min(420, tw + 110) * p_in, rgb, a, thick=3, ratio=0.28, align="center")
        cur_y += pill_h + gap

    if tf:
        tw = tf.getlength(top)
        tx = np.clip(cx - tw / 2, 56, W - 56 - tw)
        _print_text(layer, (tx, cur_y), top, tf, IVORY, radius=0, alpha=a)
        cur_y += top_step

    if bf:
        tw = bf.getlength(bot)
        bx = np.clip(cx - tw / 2, 56, W - 56 - tw)
        halo = 10 if mood in ("bara", "kunyit") else 6
        _print_text(layer, (bx, cur_y), bot, bf, rgb, edge_col=rgb, radius=halo, alpha=a)


_ANCHOR_STATE = {}


def _reset_anchor_cache():
    _ANCHOR_STATE.clear()


def _lock_anchor(frame, beat, matte, clearance):
    """Hold a calm per-beat anchor with deadzone so micro head nods never jitter graphics."""
    raw = _speaker_anchor(frame, matte, clearance)
    key = (canonical_mode(beat.get("mode")), float(beat["start"]), float(beat["end"]), int(clearance))
    prev = _ANCHOR_STATE.get(key)
    if prev is not None:
        # Snap only on real shot/subject jumps (>60px); ignore small nods/sways.
        if abs(raw[0] - prev[0]) < 60 and abs(raw[1] - prev[1]) < 60 and abs(raw[2] - prev[2]) < 50:
            return prev
    if len(_ANCHOR_STATE) > 64:
        _ANCHOR_STATE.clear()
    _ANCHOR_STATE[key] = raw
    return raw


def _aa_node_sprite(r, rgb, icon_name, ring_diamond=True, circle_fill=True, icon_col=None, scale_aa=2):
    """Render one crisp 2x-supersampled diamond/circle icon badge (zero jagged edges)."""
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
    hx, hy, hw = anchor
    cx = int(np.clip(hx, 340, 740))
    rx = int(np.clip(hw * 1.40, 275, 395))
    ry = int(np.clip(hw * 0.94, 180, 255))
    cy = int(np.clip(hy + int(ry * 0.52), 290 + ry // 2, 850))
    d = ImageDraw.Draw(layer)
    # Determine active node index smoothly along clip progress
    active_f = min(count - 1e-4, max(0.0, u * count * 1.12))
    active_idx = int(active_f)
    # Graduated compass base arc (dim ivory) + illuminated progress sweep arc (accent)
    n_seg = 56
    base_pts = [
        (cx + rx * cos(pi * (1.12 + 0.76 * (k / n_seg))), cy + ry * sin(pi * (1.12 + 0.76 * (k / n_seg))))
        for k in range(n_seg + 1)
    ]
    d.line(base_pts, fill=(*IVORY, int(72 * a)), width=2, joint="curve")
    sweep_n = max(2, int(n_seg * min(1.0, active_f / max(1, count - 1) * 0.85 + 0.15 * p_in)))
    d.line(base_pts[: sweep_n + 1], fill=(*rgb, int(218 * a)), width=4, joint="curve")
    for k in range(0, n_seg + 1, 2):
        ang = pi * (1.12 + 0.76 * (k / n_seg))
        tlen = 13 if k % 6 == 0 else 6
        lit = k <= sweep_n
        d.line(
            [
                (cx + (rx - tlen * 0.45) * cos(ang), cy + (ry - tlen * 0.45) * sin(ang)),
                (cx + (rx + tlen * 0.80) * cos(ang), cy + (ry + tlen * 0.80) * sin(ang)),
            ],
            fill=(*(rgb if lit else IVORY), int((230 if (lit and k % 6 == 0) else 135 if lit else 65) * a)),
            width=3 if k % 6 == 0 else 2,
        )

    angles = [pi * 1.24, pi * 1.76] if count == 2 else [pi * 1.22, pi * 1.50, pi * 1.78]
    lf = _font("mono", 21)
    for j, (node, ang) in enumerate(zip(nodes, angles)):
        enter_t = j * (0.58 / max(1, count))
        np_in = _motion((u - enter_t) / 0.24, mood) * p_out
        if np_in <= 0.02:
            continue
        is_active = j == active_idx
        focus_gain = 1.12 if is_active else (0.92 if j < active_idx else 0.84)
        node_alpha = np_in * (1.0 if is_active else (0.76 if j < active_idx else 0.58))
        nx = cx + rx * cos(ang)
        ny = max(142, cy + ry * sin(ang))
        r = max(24, int(44 * (0.68 + 0.32 * np_in) * focus_gain))
        # Solid backing disc keeps the compass arc from showing through dimmed inactive nodes.
        d.ellipse((nx - r, ny - r, nx + r, ny + r), fill=(16, 13, 12, int(238 * np_in)))
        sprite = _aa_node_sprite(r, rgb, node.get("icon", "spark"), ring_diamond=True, circle_fill=True)
        if node_alpha < 0.99:
            sp_arr = np.asarray(sprite, dtype=np.float32).copy()
            sp_arr[:, :, 3] *= node_alpha
            sprite = Image.fromarray(sp_arr.astype(np.uint8), "RGBA")
        layer.alpha_composite(sprite, (int(nx - sprite.width * 0.5), int(ny - sprite.height * 0.5)))
        lbl = node["label"].upper()
        tw = lf.getlength(lbl)
        lx = np.clip(nx - tw / 2, 48, W - 48 - tw)
        ly = ny - r - 48
        _print_text(layer, (lx, ly), lbl, lf, IVORY if is_active else (220, 212, 200), radius=6 if is_active else 0, edge_col=rgb if is_active else None, alpha=node_alpha)


def _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    # Two opposite editorial registration corner ticks (not 4 CCTV viewfinder brackets).
    if beat.get("viewfinder", False):
        m, bl = 58, 48
        va = int(205 * a)
        d.line([(m, m + 92 + bl), (m, m + 92), (m + bl, m + 92)], fill=(*rgb, va), width=4)
        d.line([(W - m - bl, H - 520), (W - m, H - 520), (W - m, H - 520 - bl)], fill=(*IVORY, int(170 * a)), width=3)

    hx, hy, hw = anchor
    if "target" in beat:
        tx = int(beat["target"][0] * W)
        ty = int(beat["target"][1] * H)
        side = beat.get("side") or ("left" if tx > W * 0.5 else "right")
    else:
        # Place crosshair cleanly outside the face/forehead (outer shoulder/collar zone).
        side = beat.get("side") or ("left" if hx > W * 0.5 else "right")
        dir_sign = -1 if side == "left" else 1
        tx = int(np.clip(hx + dir_sign * max(115, hw * 0.78), 160, W - 160))
        ty = int(np.clip(hy + hw * 0.92, 320, 960))
    title = beat["title"].upper()
    sub = beat.get("sub", "")
    tf = _fit_font("mono", title, 320, 26)
    sf = _fit_font("serif", sub, 300, 36) if sub else _font("serif", 36)
    bw = int(max(tf.getlength(title), sf.getlength(sub) if sub else 0) + 12)
    bx = max(44, min(78, tx - bw - 52)) if side == "left" else min(W - 44 - bw, max(W - 78 - bw, tx + 52))
    by = int(np.clip(ty - 190, 220, 860))
    line_y = by + 40
    ax = bx + bw if side == "left" else bx
    far_x = bx if side == "left" else bx + bw
    elbow_x = int(ax + (tx - ax) * 0.45)
    pts = [(far_x, line_y), (ax, line_y), (elbow_x, line_y), (tx, ty)]
    lp = min(1.0, p_in * 1.25)
    if lp > 0.02:
        segs = [np.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) for k in range(3)]
        rem = sum(segs) * lp
        drawn = [pts[0]]
        for k, seg in enumerate(segs):
            if rem >= seg:
                drawn.append(pts[k + 1])
                rem -= seg
            else:
                frac = rem / max(seg, 1e-4)
                drawn.append((pts[k][0] + (pts[k + 1][0] - pts[k][0]) * frac,
                              pts[k][1] + (pts[k + 1][1] - pts[k][1]) * frac))
                break
        if len(drawn) >= 2:
            d.line(drawn, fill=(*rgb, int(242 * a)), width=3, joint="curve")
        if lp > 0.85:
            cr = 12 + 3 * sin(u * 9)
            d.line([(tx - cr, ty), (tx + cr, ty)], fill=(*IVORY, int(235 * a)), width=2)
            d.line([(tx, ty - cr), (tx, ty + cr)], fill=(*IVORY, int(235 * a)), width=2)
            _diamond(d, tx, ty, 6, fill=(*rgb, int(255 * a)))

    ba = _motion(max(0.0, (p_in - 0.12) / 0.88), mood) * p_out
    if ba > 0.02:
        tx0 = bx if side == "left" else bx + bw - tf.getlength(title)
        _print_text(layer, (tx0, by + 2), title, tf, IVORY, radius=0, alpha=ba)
        _double_rule(d, far_x if side == "left" else bx + bw, line_y, bw, rgb, ba, thick=3, ratio=0.35, align=side)
        if sub:
            sx0 = bx if side == "left" else bx + bw - sf.getlength(sub)
            _print_text(layer, (sx0, line_y + 12), sub, sf, rgb, radius=0, alpha=ba)


def _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, rms_val):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    if "items" in beat:
        items = beat["items"]
        count = len(items)
        base_y = int(beat.get("y", 780))
        align_x = int(beat.get("x", 78))
        numbered = bool(beat.get("numbered", True))
        # Determine per-item reveal fractions [0..1] using optional explicit 'at' or even stagger
        a_t, b_t = float(beat["start"]), float(beat["end"])
        span = max(0.01, b_t - a_t)
        starts = [
            float(it["at"]) if "at" in it else (a_t + span * 0.62 * (j / max(1, count)))
            for j, it in enumerate(items)
        ]
        now = a_t + u * span
        active_idx = max((j for j, st in enumerate(starts) if now >= st - 0.04), default=0)
        nf = _font("mono", 22)
        for j, item in enumerate(items):
            local = (now - starts[j]) / 0.36
            ip = _motion(local, mood) * p_out
            if ip <= 0.02:
                continue
            is_active = j == active_idx
            dim_mult = 1.0 if is_active else 0.58
            alpha_j = ip * dim_mult
            slide_x = int((1.0 - min(1.0, ip)) * -26 + (10 if is_active else 0))
            f = _font("mono", 27 if is_active else 24)
            num_txt = str(item.get("num") or f"{j + 1:02d}")
            raw_lbl = item["label"].upper()
            lbl = _format_count_label(raw_lbl, max(0.0, (now - starts[j]) / 0.52))
            tw = f.getlength(lbl)
            y0 = base_y + j * 92 + int((1.0 - min(1.0, ip)) * 12)
            x0 = align_x + slide_x
            r = int((23 if is_active else 19) * min(1.0, ip * 1.15))
            ic_col = (18, 14, 10) if mood in ("kunyit", "pandan", "bahari") else IVORY
            badge = _aa_node_sprite(r, rgb, item.get("icon", "spark"), ring_diamond=is_active, circle_fill=False, icon_col=ic_col)
            if alpha_j < 0.99:
                arr = np.asarray(badge, dtype=np.float32).copy()
                arr[:, :, 3] *= alpha_j
                badge = Image.fromarray(arr.astype(np.uint8), "RGBA")
            layer.alpha_composite(badge, (int(x0 + 24 - badge.width * 0.5), int(y0 + 26 - badge.height * 0.5)))
            text_x = x0 + 68
            if numbered:
                _print_text(layer, (text_x, y0 + 8), num_txt, nf, rgb if is_active else IVORY, radius=0, alpha=alpha_j)
                text_x += 44
            rule_p = max(0.0, (ip - 0.12) / 0.88)
            if rule_p > 0.02:
                _print_text(
                    layer, (text_x, y0 + (4 if is_active else 7)), lbl, f,
                    IVORY, edge_col=rgb if is_active else None, radius=6 if is_active else 0, alpha=alpha_j,
                )
                _double_rule(d, x0 + 68, y0 + 50, max(96, tw + (44 if numbered else 0)) * rule_p, rgb, alpha_j, thick=4 if is_active else 2, ratio=0.45 if is_active else 0.25)
        return

    lbl = beat["label"].upper()
    f = _font("mono", 22)
    has_wave = bool(beat.get("waveform", True))
    tw = f.getlength(lbl)
    wave_w = 112 if has_wave else 0
    pw = int(tw + 38 + wave_w)
    px = (W - pw) // 2 if beat.get("align") == "center" else int(beat.get("x", 64))
    py = int(beat.get("y", 214)) - int(16 * (1.0 - p_in))
    _diamond(d, px + 12, py + 22, 7 + 3 * rms_val, fill=(*rgb, int(255 * a)))
    _print_text(layer, (px + 30, py + 8), lbl, f, IVORY, radius=0, alpha=a)
    if has_wave:
        wx0 = int(px + 44 + tw)
        count = 11
        for k in range(count):
            taper = sin(pi * (k + 0.5) / count)
            phase = 0.52 + 0.48 * abs(sin(u * 24.0 + k * 0.85))
            amp = max(0.10, min(1.0, rms_val * phase * (0.45 + 0.75 * taper)))
            bh = int(4 + 30 * amp)
            x = wx0 + k * 9
            col = rgb if k % 2 == 0 else IVORY
            d.line([(x, py + 22 - bh // 2), (x, py + 22 + bh // 2)], fill=(*col, int(242 * a)), width=3)


def _paint_type_cluster(layer, beat, p_in, p_out, rgb):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    tag = beat.get("tag", "").upper()
    lead = beat.get("lead", "")
    punch = beat["punch"].upper()
    x0 = int(beat.get("x", 92))
    y0 = int(np.clip(beat.get("y", 910), 160, 1020)) + int(20 * (1.0 - p_in))
    sf = _font("serif", 52) if lead else None
    pf = _fit_font("display", punch, W - x0 - 96, 104, 800)
    est_w = max(pf.getlength(punch), sf.getlength(lead) if sf else 0)
    # Soft diffused editorial shadow sized tightly to text block (zero card border).
    sc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sc).ellipse((max(0, x0 - 50), max(0, y0 - 36), min(W, x0 + est_w + 90), min(H, y0 + 245)),
                               fill=(10, 8, 8, int(52 * a)))
    layer.alpha_composite(sc.filter(ImageFilter.GaussianBlur(56)))
    if tag:
        tf = _font("mono", 21)
        mid_y = y0 + 13
        _diamond(d, x0 + 6, mid_y, 5, fill=(*rgb, int(248 * a)))
        _print_text(layer, (x0 + 20, y0), tag, tf, rgb, radius=0, alpha=a)
        y0 += 36
    if sf:
        _print_text(layer, (x0, y0), lead, sf, IVORY, radius=0, alpha=a)
        y0 += 58
    _print_text(layer, (x0, y0), punch, pf, rgb, edge_col=rgb, radius=8, alpha=a)
    uw = pf.getlength(punch) * min(1.0, p_in * 1.15)
    uy = y0 + int(pf.size * 1.14)
    _double_rule(d, x0, uy, uw, rgb, a, thick=6, ratio=0.42)


def _paint_wipe_bar(frame, layer, beat, u, rgb):
    if 0.0 < u < 1.0:
        zoom = 1.0 + 0.032 * sin(pi * u)
        if zoom > 1.002:
            M = np.float32([[zoom, 0, W / 2 * (1 - zoom)], [0, zoom, H / 2 * (1 - zoom)]])
            frame[:] = cv.warpAffine(frame, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
    # Cinema shutter blade: narrow crisp ivory flash + warm feathered trail (zero thick neon laser).
    pos = -200 + (W + 400) * _ease_out(u)
    fade = sin(pi * min(1.0, max(0.0, u)))
    skew = 150
    trail = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(trail).polygon(
        [(pos - 24 + skew, 0), (pos + 24 + skew, 0), (pos + 24 - skew, H), (pos - 24 - skew, H)],
        fill=(*rgb, int(155 * fade)),
    )
    layer.alpha_composite(trail.filter(ImageFilter.GaussianBlur(26)))
    d = ImageDraw.Draw(layer)
    d.polygon([(pos - 4 + skew, 0), (pos + 4 + skew, 0), (pos + 4 - skew, H), (pos - 4 - skew, H)],
              fill=(*IVORY, int(235 * fade)))
    # Brief horizontal film-gate flash line at mid-sweep
    if 0.30 < u < 0.70:
        ga = sin(pi * (u - 0.30) / 0.40)
        d.line([(64, H // 2 - 40), (W - 64, H // 2 - 40)], fill=(*IVORY, int(130 * ga)), width=2)
    lbl = beat.get("label", "").upper()
    if lbl and 0.16 < u < 0.88:
        la = min(1.0, (u - 0.16) / 0.16, (0.88 - u) / 0.16)
        lf = _fit_font("display", lbl, 820, 88, 800)
        tw = lf.getlength(lbl)
        _print_text(layer, ((W - tw) / 2, 1020), lbl, lf, IVORY, edge_col=rgb, radius=8, alpha=la)
        _double_rule(d, W * 0.5, 1020 + int(lf.size * 1.16), tw * la, rgb, la, thick=5, ratio=0.36, align="center")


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
