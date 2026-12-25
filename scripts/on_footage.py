"""In-scene (on-footage) motion graphics composited live around the tracked speaker.

Zero cutaway scene change — every mode renders over, around, or behind (with matte)
the live 1080x1920 portrait frame, adapting to any accent color and mood preset:

  behind-stack    Multi-line depth-masked display title + optional top eyebrow behind speaker matte (zero card/panel)
  halo-arc        Overhead curved dashed arc with 2-3 glowing circular icon nodes + bare labels (zero box)
  callout-leader  Bare floating title + hairline underline linked via animated leader line (+ optional viewfinder)
  hud-pill        Bare live voice-reactive RMS waveform readout or sliding icon-dot hairline list (zero capsule/card)
  type-cluster    Mixed typography ([MONO TAG] + italic serif lead + bold accent punch, zero box)
  wipe-bar        Sweeping glowing accent bar wipe + micro zoom pulse over live footage
"""

from functools import lru_cache
from math import cos, exp, pi, sin
from pathlib import Path
import subprocess as sp

import cv2 as cv
import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
MODES = {"behind-stack", "halo-arc", "callout-leader", "hud-pill", "type-cluster", "wipe-bar"}
MOODS = {"noir", "glass", "bounce", "hud", "acid"}
ICONS = {"spark", "bolt", "heart", "alert", "eye", "clock", "check", "flame"}
SANS = ROOT / "public/fonts/dm-sans/DM-Sans.ttf"
DISPLAY = ROOT / "public/fonts/anton/Anton-Regular.ttf"
SERIF = ROOT / "animations/styles/stick-figure/engine/template/web/fonts/Lora-Variable.ttf"
W, H, FPS = 1080, 1920, 30

# Channel-level style presets — keep one coherent brand voice across a batch.
PROFILES = {
    "noir-cinema": dict(accent="#E11D48", mood="noir", shadow="#11090c", vignette=0.28, dimOnBehind=0.24, zoomPulse=0.022, autoSfx=True),
    "clean-glass": dict(accent="#FF6B00", mood="glass", shadow="#121010", vignette=0.14, dimOnBehind=0.16, zoomPulse=0.016, autoSfx=True),
    "fresh-bounce": dict(accent="#4ADE80", mood="bounce", shadow="#0b140e", vignette=0.18, dimOnBehind=0.18, zoomPulse=0.024, autoSfx=True),
    "pixel-hud": dict(accent="#22D3EE", mood="hud", shadow="#09101a", vignette=0.24, dimOnBehind=0.20, zoomPulse=0.018, autoSfx=True),
    "acid-kinetic": dict(accent="#A3E635", mood="acid", shadow="#090c08", vignette=0.30, dimOnBehind=0.26, zoomPulse=0.026, autoSfx=True),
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
    base = dict(PROFILES[raw["preset"]]) if "preset" in raw else dict(PROFILES["noir-cinema"])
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
        mode = b["mode"]
        if mode == "wipe-bar":
            out.append(dict(start=a, end=end, sound="whoosh"))
        elif mode == "behind-stack":
            out.append(dict(start=a, end=min(end, a + 0.42), sound="sub"))
            out.append(dict(start=a, end=min(end, a + 0.36), sound="air"))
        elif mode == "type-cluster":
            out.append(dict(start=a, end=min(end, a + 0.36), sound="sub"))
        elif mode == "callout-leader":
            out.append(dict(start=min(end - 0.08, a + 0.24), end=min(end, a + 0.38), sound="click"))
        elif mode == "halo-arc":
            for j in range(len(b.get("nodes", []))):
                t0 = a + j * 0.14
                if t0 + 0.12 <= end:
                    out.append(dict(start=t0, end=t0 + 0.12, sound="click"))
        elif mode == "hud-pill":
            out.append(dict(start=a, end=min(end, a + 0.14), sound="click"))
    return out


@lru_cache(64)
def _font(kind, size, weight=None):
    path = DISPLAY if kind == "display" else SERIF if kind == "serif" else SANS
    f = ImageFont.truetype(str(path), size)
    if kind == "sans" and weight is not None:
        try:
            f.set_variation_by_axes([24, weight])
        except Exception:
            pass
    elif kind == "serif":
        try:
            f.set_variation_by_axes([weight or 500])
        except Exception:
            pass
    return f


def _ease_out(x):
    u = min(1.0, max(0.0, x))
    return 1.0 - (1.0 - u) ** 3


def _ease_spring(x):
    u = min(1.0, max(0.0, x))
    if u in (0.0, 1.0):
        return u
    return 1.0 - exp(-6.2 * u) * cos(9.5 * u)


def _motion(x, mood):
    return _ease_spring(x) if mood == "bounce" else _ease_out(x)


def _hex(color):
    return ImageColor.getrgb(color)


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
    mode = beat.get("mode")
    if mode not in MODES:
        raise ValueError(f"Choose onfootage mode from {sorted(MODES)}")
    mood = beat.get("mood", "glass")
    if mood not in MOODS:
        raise ValueError(f"Choose mood from {sorted(MOODS)}")
    span = beat["end"] - beat["start"]
    if span < (0.55 if mode == "wipe-bar" else 0.85):
        raise ValueError("Give onfootage beats enough reading/motion time")
    if mode == "behind-stack" and beat.get("behind") is not True:
        raise ValueError("behind-stack requires behind=true for subject depth masking")
    if mode not in ("behind-stack", "halo-arc") and beat.get("behind"):
        raise ValueError("Only behind-stack and halo-arc support behind=true")
    if mode == "halo-arc":
        nodes = beat.get("nodes", [])
        if not 2 <= len(nodes) <= 3 or any(not isinstance(n, dict) or not n.get("label") for n in nodes):
            raise ValueError("halo-arc requires 2-3 nodes with labels")
    if mode == "callout-leader":
        if not isinstance(beat.get("title"), str) or not beat["title"].strip():
            raise ValueError("callout-leader requires a short title")
        if "target" in beat:
            tx, ty = beat["target"]
            if not (0.05 <= tx <= 0.95 and 0.08 <= ty <= 0.85):
                raise ValueError("callout-leader target must be normalized inside frame")
    if mode == "hud-pill":
        items = beat.get("items")
        if items is not None:
            if not 1 <= len(items) <= 3 or any(not isinstance(it, dict) or not it.get("label") for it in items):
                raise ValueError("hud-pill items needs 1-3 {icon, label} entries")
        elif not beat.get("label"):
            raise ValueError("hud-pill requires label or items")
    if mode == "type-cluster":
        if not isinstance(beat.get("punch"), str) or not beat["punch"].strip():
            raise ValueError("type-cluster requires a punch word/phrase")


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
        # Resize mask if matte covers only upper band
        if m.shape[0] < frame.shape[0]:
            pad = np.zeros((frame.shape[0], frame.shape[1], 1), dtype=np.float32)
            pad[:m.shape[0]] = m
            m = pad
        alpha = alpha * (1.0 - m)
    rgb = arr[:, :, 2::-1]  # RGB -> BGR
    frame[:] = np.clip(frame.astype(np.float32) * (1.0 - alpha) + rgb * alpha, 0, 255).astype(np.uint8)


def _glow_text(layer, pos, text, f, fill, glow_col=None, radius=14, alpha=1.0):
    x, y = pos
    if glow_col and alpha > 0.05:
        gl = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        gd = ImageDraw.Draw(gl)
        gd.text((x, y), text, font=f, fill=(*glow_col, int(145 * alpha)))
        gl = gl.filter(ImageFilter.GaussianBlur(radius))
        layer.alpha_composite(gl)
    d = ImageDraw.Draw(layer)
    d.text((x + 2, y + 3), text, font=f, fill=(0, 0, 0, int(150 * alpha)))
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
    # Fallback: lightweight YuNet check if model exists locally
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
    dy = int(26 * (1.0 - p_in))

    # Auto-size typography from exact available headroom so only ~18% of the bottom
    # line tucks gently behind ANY speaker's crown (tight or wide framing alike).
    top_margin = 104
    base_pill = 38 if pill else 0
    base_gap = 8 if pill else 0
    base_top = 132 if top else 0
    base_bot = 152 if bot else 0
    unit_h = base_pill + base_gap + int(base_top * 0.80) + int(base_bot * 0.86)
    budget = max(120, head_top_y - top_margin + 26)
    scale = float(np.clip(budget / max(unit_h, 1), 0.45, 1.12))
    pill_h = int(base_pill * scale) if pill else 0
    gap = int(base_gap * scale) if pill else 0
    tf = _fit_font("display", top, 900, int(base_top * scale)) if top else None
    bf = _fit_font("display", bot, 920, int((base_bot if top else 190) * scale)) if bot else None
    top_step = int(tf.size * 0.80) if tf else 0
    bot_step = int(bf.size * 0.86) if bf else 0
    total_h = pill_h + gap + top_step + bot_step

    if "y" in beat:
        y_base = int(beat["y"])
    else:
        tuck = int(bf.size * 0.18) if bf else 20
        y_base = max(top_margin, head_top_y + tuck - total_h)
    # Nudge softly toward speaker X while staying inside frame margins
    cx = int(np.clip((head_cx + W // 2) * 0.5, 360, 720))

    # Optional soft radial ambient glow directly behind text (zero card/box/border!)
    if beat.get("panel", False):
        gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        gw = int(min(820, max(520, head_w * 2.5)))
        gh = max(80, int(total_h * 0.85))
        gx0 = int(np.clip(cx - gw // 2, 20, W - 20 - gw))
        gy0 = max(24, y_base - int(28 * scale) + dy)
        ImageDraw.Draw(gl).ellipse((gx0, gy0, gx0 + gw, gy0 + gh), fill=(*rgb, int(52 * a)))
        layer.alpha_composite(gl.filter(ImageFilter.GaussianBlur(52)))

    cur_y = y_base + dy
    if pill:
        # Bare eyebrow label with tiny accent flanks (no pill capsule/box)
        pf = _font("sans", max(18, int(24 * scale)), 750)
        tw = pf.getlength(pill)
        tx = np.clip(cx - tw / 2, 68, W - 68 - tw)
        ty = cur_y + max(0, (pill_h - pf.size) // 2)
        d.line([(tx - 34, ty + pf.size * 0.52), (tx - 12, ty + pf.size * 0.52)], fill=(*rgb, int(235 * a)), width=3)
        d.line([(tx + tw + 12, ty + pf.size * 0.52), (tx + tw + 34, ty + pf.size * 0.52)], fill=(*rgb, int(235 * a)), width=3)
        _glow_text(layer, (tx, ty), pill, pf, rgb, glow_col=rgb, radius=8, alpha=a)
        cur_y += pill_h + gap

    if tf:
        tw = tf.getlength(top)
        tx = np.clip(cx - tw / 2, 56, W - 56 - tw)
        _glow_text(layer, (tx, cur_y), top, tf, (252, 250, 245), alpha=a)
        cur_y += top_step

    if bf:
        tw = bf.getlength(bot)
        bx = np.clip(cx - tw / 2, 56, W - 56 - tw)
        glow_r = 22 if mood in ("acid", "noir") else 12
        _glow_text(layer, (bx, cur_y), bot, bf, rgb, glow_col=rgb, radius=glow_r, alpha=a)


def _paint_halo_arc(layer, beat, u, p_in, p_out, rgb, mood, anchor):
    a = p_in * p_out
    if a <= 0.01:
        return
    nodes = beat["nodes"]
    hx, hy, hw = anchor
    cx = int(np.clip(hx, 340, 740))
    rx = int(np.clip(hw * 1.38, 270, 390))
    ry = int(np.clip(hw * 0.96, 185, 265))
    cy = int(np.clip(hy + int(ry * 0.52), 290 + ry // 2, 860))
    d = ImageDraw.Draw(layer)
    # Dashed curved overhead halo arc
    n_seg = 46
    drawn = int(n_seg * min(1.0, p_in * 1.15))
    for k in range(drawn):
        if k % 2:
            continue
        a0 = pi * (1.12 + 0.76 * (k / n_seg))
        a1 = pi * (1.12 + 0.76 * ((k + 1) / n_seg))
        pts = [(cx + rx * cos(ang), cy + ry * sin(ang)) for ang in (a0, (a0 + a1) / 2, a1)]
        d.line(pts, fill=(*rgb, int(175 * a)), width=4)

    count = len(nodes)
    angles = [pi * 1.24, pi * 1.76] if count == 2 else [pi * 1.22, pi * 1.50, pi * 1.78]
    lf = _font("sans", 24, 700)
    for j, (node, ang) in enumerate(zip(nodes, angles)):
        np_in = _motion((u * 4.2) - j * 0.28, mood) * p_out
        if np_in <= 0.02:
            continue
        nx = cx + rx * cos(ang)
        ny = max(138, cy + ry * sin(ang) + 6 * sin(u * 4.5 + j * 1.9))
        r = int(40 * (0.6 + 0.4 * np_in))
        gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(gl).ellipse((nx - r - 12, ny - r - 12, nx + r + 12, ny + r + 12), fill=(*rgb, int(90 * np_in)))
        layer.alpha_composite(gl.filter(ImageFilter.GaussianBlur(14)))
        d.ellipse((nx - r, ny - r, nx + r, ny + r),
                  fill=(14, 18, 22, int(228 * np_in)), outline=(*rgb, int(245 * np_in)), width=4)
        _draw_icon(d, node.get("icon", "spark"), nx, ny, r * 0.56, rgb, width=3)
        lbl = node["label"].upper()
        tw = lf.getlength(lbl)
        lx = np.clip(nx - tw / 2, 48, W - 48 - tw)
        ly = ny - r - 38
        _glow_text(layer, (lx, ly), lbl, lf, (252, 250, 245), glow_col=(0, 0, 0), radius=8, alpha=np_in)


def _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    # Optional 4 corner viewfinder L-brackets framing live speaker
    if beat.get("viewfinder", False):
        m, bl = 58, 54
        va = int(205 * a)
        for sx, sy in ((m, m + 90), (W - m, m + 90), (m, H - 520), (W - m, H - 520)):
            dx = bl if sx < W // 2 else -bl
            dy = bl if sy < H // 2 else -bl
            d.line([(sx, sy + dy), (sx, sy), (sx + dx, sy)], fill=(*rgb, va), width=5)

    hx, hy, hw = anchor
    tx = int(beat["target"][0] * W) if "target" in beat else int(hx)
    ty = int(beat["target"][1] * H) if "target" in beat else int(np.clip(hy + hw * 0.35, 190, 900))
    side = beat.get("side") or ("left" if tx > W * 0.5 else "right")
    title = beat["title"].upper()
    sub = beat.get("sub", "")
    tf = _fit_font("sans", title, 340, 32, 800)
    sf = _font("sans", 24, 550)
    bw = int(max(tf.getlength(title), sf.getlength(sub) if sub else 0) + 12)
    bx = 78 if side == "left" else W - 78 - bw
    by = int(np.clip(ty - 190, 220, 860))
    # Pure hairline underline extending seamlessly into leader line (zero box/card!)
    line_y = by + 46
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
            d.line(drawn, fill=(*rgb, int(245 * a)), width=4, joint="curve")
        if lp > 0.85:
            pulse = 10 + 4 * sin(u * 12)
            d.ellipse((tx - pulse, ty - pulse, tx + pulse, ty + pulse), outline=(*rgb, int(215 * a)), width=3)
            d.ellipse((tx - 6, ty - 6, tx + 6, ty + 6), fill=(255, 255, 255, int(255 * a)))

    # Bare typography floating cleanly above/below the hairline (zero card box)
    ba = _motion(max(0.0, (p_in - 0.12) / 0.88), mood) * p_out
    if ba > 0.02:
        tx0 = bx if side == "left" else bx + bw - tf.getlength(title)
        _glow_text(layer, (tx0, by + 4), title, tf, (252, 250, 245), glow_col=(0, 0, 0), radius=10, alpha=ba)
        if sub:
            sx0 = bx if side == "left" else bx + bw - sf.getlength(sub)
            _glow_text(layer, (sx0, line_y + 10), sub, sf, rgb, glow_col=(0, 0, 0), radius=8, alpha=ba)


def _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, rms_val):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    if "items" in beat:
        # Bare icon-node + animated hairline rule + floating text (zero pill/capsule/card!)
        base_y = int(beat.get("y", 930))
        align_x = int(beat.get("x", 84))
        f = _font("sans", 30, 800)
        for j, item in enumerate(beat["items"]):
            ip = _motion((u * 3.8) - j * 0.25, mood) * p_out
            if ip <= 0.02:
                continue
            lbl = item["label"].upper()
            tw = f.getlength(lbl)
            y0 = base_y + j * 74
            r = int(23 * min(1.0, ip * 1.15))
            d.ellipse((align_x + 24 - r, y0 + 24 - r, align_x + 24 + r, y0 + 24 + r),
                      fill=(*rgb, int(240 * ip)))
            ic_col = (14, 18, 20) if mood in ("acid", "bounce") else (255, 255, 255)
            _draw_icon(d, item.get("icon", "spark"), align_x + 24, y0 + 24, 14, ic_col, width=3)
            rule_p = max(0.0, (ip - 0.14) / 0.86)
            if rule_p > 0.02:
                _glow_text(layer, (align_x + 62, y0 + 4), lbl, f, (252, 250, 245), glow_col=(0, 0, 0), radius=10, alpha=rule_p)
                d.line([(align_x + 62, y0 + 46), (align_x + 62 + tw * rule_p, y0 + 46)],
                       fill=(*rgb, int(220 * rule_p)), width=3)
        return

    # Bare floating status readout + real voice-reactive audio waveform (zero capsule/card!)
    lbl = beat["label"].upper()
    f = _font("sans", 26, 800)
    has_wave = bool(beat.get("waveform", True))
    tw = f.getlength(lbl)
    wave_w = 104 if has_wave else 0
    pw = int(tw + 38 + wave_w)
    px = (W - pw) // 2 if beat.get("align") == "center" else int(beat.get("x", 64))
    # Default y=214 clears top-left watermarks across platforms (typical y=92..190)
    py = int(beat.get("y", 214)) - int(18 * (1.0 - p_in))
    dr = 7 + 2 * rms_val
    d.ellipse((px + 12 - dr, py + 24 - dr, px + 12 + dr, py + 24 + dr), fill=(*rgb, int(255 * a)))
    _glow_text(layer, (px + 30, py + 8), lbl, f, (252, 250, 245), glow_col=(0, 0, 0), radius=9, alpha=a)
    if has_wave:
        wx0 = int(px + 44 + tw)
        for k in range(10):
            phase = 0.55 + 0.45 * abs(sin(u * 26.0 + k * 0.9))
            amp = max(0.14, min(1.0, rms_val * phase * (0.7 + 0.35 * sin(k * 0.7))))
            bh = int(6 + 28 * amp)
            x = wx0 + k * 9
            d.line([(x, py + 24 - bh // 2), (x, py + 24 + bh // 2)], fill=(*rgb, int(245 * a)), width=4)


def _paint_type_cluster(layer, beat, p_in, p_out, rgb):
    a = p_in * p_out
    if a <= 0.01:
        return
    d = ImageDraw.Draw(layer)
    tag = beat.get("tag", "").upper()
    lead = beat.get("lead", "")
    punch = beat["punch"].upper()
    x0 = int(beat.get("x", 92))
    y0 = int(np.clip(beat.get("y", 910), 160, 1020)) + int(22 * (1.0 - p_in))
    # Soft diffused ellipse shadow behind mixed type (zero visible card edge!)
    sc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sc).ellipse((max(0, x0 - 70), max(0, y0 - 50), min(W, x0 + 690), min(H, y0 + 250)),
                               fill=(6, 8, 12, int(90 * a)))
    layer.alpha_composite(sc.filter(ImageFilter.GaussianBlur(58)))
    if tag:
        tf = _font("sans", 24, 700)
        bt = f"[ {tag} ]"
        d.text((x0 + 2, y0 + 2), bt, font=tf, fill=(0, 0, 0, int(170 * a)))
        d.text((x0, y0), bt, font=tf, fill=(*rgb, int(245 * a)))
        y0 += 36
    if lead:
        sf = _font("serif", 46, 550)
        d.text((x0 + 2, y0 + 2), lead, font=sf, fill=(0, 0, 0, int(170 * a)))
        d.text((x0, y0), lead, font=sf, fill=(252, 250, 245, int(248 * a)))
        y0 += 56
    pf = _fit_font("display", punch, W - x0 - 96, 108)
    _glow_text(layer, (x0, y0), punch, pf, rgb, glow_col=rgb, radius=16, alpha=a)
    # Drawn glowing accent underline
    uw = int(pf.getlength(punch) * min(1.0, p_in * 1.15))
    uy = y0 + int(pf.size * 0.94)
    d.line([(x0, uy + 4), (x0 + max(8, uw), uy + 4)], fill=(*rgb, int(240 * a)), width=7)


def _paint_wipe_bar(frame, layer, beat, u, rgb):
    # Subtle micro zoom-pulse (speaker never leaves frame!)
    if 0.0 < u < 1.0:
        zoom = 1.0 + 0.036 * sin(pi * u)
        if zoom > 1.002:
            M = np.float32([[zoom, 0, W / 2 * (1 - zoom)], [0, zoom, H / 2 * (1 - zoom)]])
            frame[:] = cv.warpAffine(frame, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
    # Diagonal glowing accent light bar sweeping across footage
    pos = -260 + (W + 520) * _ease_out(u)
    bar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bar)
    skew = 220
    poly = [(pos - 42 + skew, 0), (pos + 42 + skew, 0), (pos + 42 - skew, H), (pos - 42 - skew, H)]
    fade = sin(pi * min(1.0, max(0.0, u)))
    bd.polygon(poly, fill=(*rgb, int(195 * fade)))
    layer.alpha_composite(bar.filter(ImageFilter.GaussianBlur(30)))
    # Crisp bright core streak
    core = [(pos - 10 + skew, 0), (pos + 10 + skew, 0), (pos + 10 - skew, H), (pos - 10 - skew, H)]
    ImageDraw.Draw(layer).polygon(core, fill=(255, 255, 255, int(210 * fade)))
    lbl = beat.get("label", "").upper()
    if lbl and 0.16 < u < 0.88:
        la = min(1.0, (u - 0.16) / 0.16, (0.88 - u) / 0.16)
        lf = _fit_font("display", lbl, 820, 92)
        tw = lf.getlength(lbl)
        _glow_text(layer, ((W - tw) / 2, 1020), lbl, lf, (252, 250, 245), glow_col=rgb, radius=16, alpha=la)


def paint(frame, beat, t, color, matte=None, rms_val=0.35, clearance=0, dim=0.0, zoom_pulse=0.0):
    """Render one on-footage beat directly onto the live 1080x1920 BGR frame."""
    a, b = beat["start"], beat["end"]
    u = min(1.0, max(0.0, (t - a) / max(0.001, b - a)))
    mood = beat.get("mood", "glass")
    rgb = _hex(beat.get("accent", color))
    p_in = _motion((t - a) / 0.34, mood)
    p_out = _ease_out((b - t) / 0.20)
    env = float(p_in * p_out)
    mode = beat["mode"]

    # Subtle local zoom push so active emphasis beats breathe organically
    zp = float(beat.get("zoomPulse", zoom_pulse))
    if zp > 0.001 and mode in ("behind-stack", "type-cluster", "callout-leader") and 0.0 < u < 1.0:
        zoom = 1.0 + min(0.05, zp) * sin(pi * u)
        if zoom > 1.001:
            M = np.float32([[zoom, 0, W * 0.5 * (1 - zoom)], [0, zoom, H * 0.44 * (1 - zoom)]])
            frame[:] = cv.warpAffine(frame, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT)
            if matte is not None:
                matte = cv.warpAffine(matte, M, (matte.shape[1], matte.shape[0]), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)

    # Subtle background-only dim behind speaker matte during behind-stack (lifts subject & text)
    bg_dim = float(beat.get("dim", dim))
    if mode == "behind-stack" and matte is not None and bg_dim > 0.005 and env > 0.01:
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

    anchor = _speaker_anchor(frame, matte, clearance)

    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if mode == "behind-stack":
        _paint_behind_stack(layer, beat, p_in, p_out, rgb, mood, anchor)
    elif mode == "halo-arc":
        _paint_halo_arc(layer, beat, u, p_in, p_out, rgb, mood, anchor)
    elif mode == "callout-leader":
        _paint_callout_leader(layer, beat, u, p_in, p_out, rgb, mood, anchor)
    elif mode == "hud-pill":
        _paint_hud_pill(layer, beat, u, p_in, p_out, rgb, mood, float(rms_val))
    elif mode == "type-cluster":
        _paint_type_cluster(layer, beat, p_in, p_out, rgb)
    elif mode == "wipe-bar":
        _paint_wipe_bar(frame, layer, beat, u, rgb)

    _alpha_blit(frame, layer, matte=matte, behind=bool(beat.get("behind")))
