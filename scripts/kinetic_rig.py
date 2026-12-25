"""2.5D Kinetic Camera Rig engine with 9 original Nyuwanlex choreography styles.

Uses word-level premultiplied RGBA sprites cached once and mapped through a smooth
camera rig (pan, zoom, roll, whip-pan blur, impact shake, word-push, split-mask
slicing, depth-zoom tunnel, split-flap glyph scramble, editorial scroll highlight)
via OpenCV ROI affine transforms — fast on CPU (~35 fps), zero card containers,
zero AI neon glow. Style #10 (`kolase-tangan`) routes to `on_footage.py` paper/stickers.
"""

from functools import lru_cache
from math import cos, exp, pi, radians, sin
from pathlib import Path
import re
import unicodedata

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
W, H, FPS = 1080, 1920, 30
IVORY = (251, 245, 236)
DARK_INK = (20, 14, 12)
DISPLAY = ROOT / "public/fonts/nyuwan/BricolageGrotesque.ttf"
SERIF = ROOT / "public/fonts/nyuwan/InstrumentSerif-Italic.ttf"
MONO = ROOT / "public/fonts/nyuwan/SpaceMono-Bold.ttf"
SANS = ROOT / "public/fonts/dm-sans/DM-Sans.ttf"

RIG_STYLES = (
    "hentak-panggung",  # 2.5D whip-pan poster + slam + shake + strike
    "geser-rel",        # Horizontal datum ribbon pan (chronology / compare)
    "fokus-lensa",      # Quiet cinema slow-burn + tracking-out (reflection)
    "susun-arsip",      # Swiss orthogonal grid + mono 01/02/03 (data/points)
    "sorot-pukul",      # Percussive hard-snap word-pop (fast hook/punchline)
    "belah-bidang",     # Split-mask slicing + opposite slide (conflict/twist)
    "terowong-kata",    # Depth-zoom vanishing tunnel (escalation/climax)
    "papan-balik",      # Split-flap glyph/digit scramble (stats/years/prices)
    "lintas-sorot",     # Editorial scrolling highlight line (long quotes)
)
ALL_STYLES = (*RIG_STYLES, "kolase-tangan")

_CONFLICT_RE = re.compile(r"\b(bukan|tapi|tetapi|ternyata|bohong|rahasia|salah|konflik|pisah|pecah|lawan|versus|vs|hancur)\b", re.I)
_SEQ_RE = re.compile(r"\b(pertama|kedua|ketiga|awalnya|dulu|sekarang|lalu|setelah|akhirnya|mulai|sampai|terus|dari)\b", re.I)
_DATA_RE = re.compile(r"\b(data|modal|untung|rugi|riset|biaya|langkah|poin|cara|syarat|tips|aturan|rumus|bep|margin)\b", re.I)
_NUM_RE = re.compile(r"(\d|rp\s?\d|persen|%|juta|ribu|miliar|bulan|tahun|jam)", re.I)
_URGENT_RE = re.compile(r"\b(harus|wajib|bahaya|parah|capek|takut|gagal|berhenti|mati|ancur|gila|seram)\b", re.I)
_REFLECT_RE = re.compile(r"\b(hidup|waktu|sabar|hati|ibu|ayah|orang\s?tua|keluarga|doa|tenang|makna|syukur|ikhlas|maaf)\b", re.I)
_ARCHIVE_RE = re.compile(r"\b(surat|foto|arsip|catatan|bukti|dokumen|koran|faktur|kontrak|struk)\b", re.I)


def pick_rig_style(text, rate_wps=3.0, is_hook=False, mood="bara"):
    """Deterministically choose the best Nyuwanlex choreography style from dialog context."""
    s = str(text or "").strip()
    n_words = len(s.split())
    if _ARCHIVE_RE.search(s):
        return "kolase-tangan"
    if _NUM_RE.search(s) and n_words <= 6:
        return "papan-balik"
    if _CONFLICT_RE.search(s):
        return "belah-bidang" if re.search(r"\b(rahasia|bohong|pisah|pecah|ternyata|konflik)\b", s, re.I) else "hentak-panggung"
    if _URGENT_RE.search(s) and n_words >= 3:
        return "terowong-kata"
    if _SEQ_RE.search(s) and n_words >= 3:
        return "geser-rel"
    if _DATA_RE.search(s):
        return "susun-arsip"
    if is_hook or (rate_wps >= 4.2 and n_words <= 5):
        return "sorot-pukul"
    if _REFLECT_RE.search(s) or rate_wps < 2.3 or mood in ("kertas", "pandan"):
        return "fokus-lensa"
    if n_words >= 7:
        return "lintas-sorot"
    return "hentak-panggung"


def resolve_rig_style(beat, fallback_text=""):
    raw = str(beat.get("rigStyle", "")).strip().lower()
    if not raw:
        return None
    if raw == "auto":
        txt = fallback_text or " ".join(
            str(beat.get(k, "")) for k in ("text", "lead", "top", "bottom", "punch", "title") if beat.get(k)
        )
        span = max(0.3, float(beat.get("end", 2.0)) - float(beat.get("start", 0.0)))
        wps = max(1.0, len(txt.split()) / span)
        return pick_rig_style(txt, rate_wps=wps, is_hook=float(beat.get("start", 1.0)) < 1.2, mood=beat.get("mood", "bara"))
    if raw not in ALL_STYLES:
        raise ValueError(f"Choose rigStyle from {('auto', *ALL_STYLES)}")
    return raw


def validate_rig(beat):
    if "rigStyle" in beat:
        resolve_rig_style(beat)


@lru_cache(128)
def _font(kind, size, weight=800, width=84):
    path = {"display": DISPLAY, "serif": SERIF, "mono": MONO}.get(kind, SANS)
    if not path.is_file():
        path = SANS
    f = ImageFont.truetype(str(path), int(max(12, size)))
    if kind == "display" and path == DISPLAY:
        try:
            f.set_variation_by_axes([96, int(weight), int(width)])
        except Exception:
            pass
    elif kind == "sans":
        try:
            f.set_variation_by_axes([24, int(weight)])
        except Exception:
            pass
    return f


def _ease_out_expo(x):
    u = min(1.0, max(0.0, x))
    return 1.0 if u >= 1.0 else 1.0 - 2.0 ** (-9.0 * u)


def _ease_out_cubic(x):
    u = min(1.0, max(0.0, x))
    return 1.0 - (1.0 - u) ** 3


def _ease_out_back(x, c1=1.7):
    u = min(1.0, max(0.0, x))
    c3 = c1 + 1.0
    return 1.0 + c3 * (u - 1.0) ** 3 + c1 * (u - 1.0) ** 2


def _ease_in_out_expo(x):
    u = min(1.0, max(0.0, x))
    if u in (0.0, 1.0):
        return u
    return (2.0 ** (20.0 * u - 10.0)) * 0.5 if u < 0.5 else (2.0 - 2.0 ** (-20.0 * u + 10.0)) * 0.5


def _hex(c):
    if isinstance(c, tuple):
        return c[:3]
    h = c.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def _ink_on(rgb):
    return DARK_INK if (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) > 128 else IVORY


def scramble_text(text, progress, step_seed=0):
    """Deterministic split-flap mechanical glyph scramble locking cleanly left-to-right."""
    p = min(1.0, max(0.0, progress))
    if p >= 0.99:
        return text
    alpha_pool = "ABCDEFGHJKLMNPQRSTUVWXYZ#/"
    digit_pool = "0123456789"
    out = []
    n = max(1, len(text))
    for i, ch in enumerate(text):
        if ch in " .,:-+/!?" or i < int(p * (n + 1)):
            out.append(ch)
        elif ch.isdigit():
            out.append(digit_pool[(i * 7 + step_seed * 3) % len(digit_pool)])
        else:
            c = alpha_pool[(i * 11 + step_seed * 5) % len(alpha_pool)]
            out.append(c if ch.isupper() else c.lower())
    return "".join(out)


@lru_cache(256)
def word_sprite(text, kind, size, color_rgb, weight=800, width=84, tracking=0, shadow=True):
    """Rasterize one word into a tight padded premultiplied BGRA float32 sprite."""
    f = _font(kind, size, weight, width)
    pad = max(24, int(size * 0.22))
    if tracking == 0:
        w = max(8, int(np.ceil(f.getlength(text))))
    else:
        w = max(8, int(np.ceil(sum(f.getlength(ch) + tracking for ch in text) - tracking)))
    asc, desc = f.getmetrics()
    h = asc + desc
    im = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    def _draw_at(ox, oy, fill_rgba):
        if tracking == 0:
            d.text((ox, oy), text, font=f, fill=fill_rgba)
        else:
            cx = ox
            for ch in text:
                d.text((cx, oy), ch, font=f, fill=fill_rgba)
                cx += f.getlength(ch) + tracking

    if shadow:
        _draw_at(pad + 4, pad + 7, (10, 7, 6, 178))
    _draw_at(pad, pad, (*color_rgb, 255))
    arr = np.asarray(im, dtype=np.float32)
    bgra = np.empty_like(arr)
    a = arr[:, :, 3] / 255.0
    bgra[:, :, 0] = arr[:, :, 2] * a
    bgra[:, :, 1] = arr[:, :, 1] * a
    bgra[:, :, 2] = arr[:, :, 0] * a
    bgra[:, :, 3] = a
    return bgra, (w, h, pad)


def _blur_premult(bgra, vx, vy):
    speed = float(np.hypot(vx, vy))
    if speed < 1.8:
        return bgra
    klen = int(min(33, max(3, round(speed * 0.85))))
    if klen % 2 == 0:
        klen += 1
    k = np.zeros((klen, klen), dtype=np.float32)
    c = klen // 2
    ux, uy = vx / speed, vy / speed
    for s in np.linspace(-c, c, klen * 2):
        px, py = int(round(c + ux * s)), int(round(c + uy * s))
        if 0 <= px < klen and 0 <= py < klen:
            k[py, px] += 1.0
    k /= max(float(k.sum()), 1e-5)
    return cv.filter2D(bgra, -1, k, borderType=cv.BORDER_CONSTANT)


def camera_at(t, keys):
    if not keys:
        return 0.0, 0.0, 1.0, 0.0, 0.0, 0.0
    if t <= keys[0]["t"]:
        k = keys[0]
        return float(k["x"]), float(k["y"]), float(k["zoom"]), float(k["rot"]), 0.0, 0.0

    def _sample(ts):
        if ts <= keys[0]["t"]:
            k = keys[0]
            return k["x"], k["y"], k["zoom"], k["rot"]
        for a, b in zip(keys, keys[1:]):
            if ts <= b["t"]:
                dur = max(0.01, b["t"] - a["t"])
                u = (ts - a["t"]) / dur
                ease = _ease_in_out_expo if b.get("ease") == "whip" else _ease_out_expo
                if b.get("ease") == "linear":
                    p = min(1.0, max(0.0, u))
                elif b.get("ease") == "smooth":
                    p = _ease_out_cubic(u)
                else:
                    p = ease(u)
                z = exp((1.0 - p) * np.log(max(0.08, a["zoom"])) + p * np.log(max(0.08, b["zoom"])))
                return (
                    a["x"] + (b["x"] - a["x"]) * p,
                    a["y"] + (b["y"] - a["y"]) * p,
                    z,
                    a["rot"] + (b["rot"] - a["rot"]) * p,
                )
        k = keys[-1]
        return k["x"], k["y"], k["zoom"], k["rot"]

    x, y, z, r = _sample(t)
    px, py, _, _ = _sample(max(keys[0]["t"], t - 1.0 / FPS))
    return float(x), float(y), float(z), float(r), float((x - px) * z), float((y - py) * z)


def shake_offset(t, hits):
    sx, sy, sr = 0.0, 0.0, 0.0
    for th, mag in hits:
        dt = t - th
        if 0.0 <= dt < 0.28:
            env = exp(-dt * 20.0) * mag
            sx += sin(dt * 115.0) * env
            sy += cos(dt * 145.0) * env * 0.8
            sr += sin(dt * 95.0) * env * 0.06
    return sx, sy, sr


def composite_sprite(canvas, bgra, meta, world_x, world_y, scale, rot_deg, cam, alpha=1.0,
                     blur_vx=0.0, blur_vy=0.0, mask_clip_y=None, strike_p=0.0, strike_col=(232, 90, 52),
                     dim_mask=None, soft_blur=0.0, split_dx=0.0, bg_bar=None, align="center"):
    """Map one cached premultiplied word sprite through the 2.5D camera onto float32 BGR canvas."""
    if alpha <= 0.01 or scale <= 0.02:
        return
    src = bgra
    if bg_bar is not None:
        bar_rgb, bar_p = bg_bar
        w, h, pad = meta
        src = src.copy()
        bar = np.zeros_like(src)
        bx0 = max(0, pad - 16)
        bx1 = min(src.shape[1], int(bx0 + (w + 32) * min(1.0, max(0.0, bar_p))))
        by0, by1 = max(0, pad + int(h * 0.08)), min(src.shape[0], pad + int(h * 0.94))
        if bx1 > bx0 and by1 > by0:
            bar[by0:by1, bx0:bx1, :3] = (bar_rgb[2], bar_rgb[1], bar_rgb[0])
            bar[by0:by1, bx0:bx1, 3] = 1.0
        # Place bar behind glyph alpha (premultiplied over)
        src = src + bar * (1.0 - src[:, :, 3:4])
    if mask_clip_y is not None and 0.0 < mask_clip_y < 1.0:
        w, h, pad = meta
        cut = int(round(pad + h * mask_clip_y))
        src = src.copy()
        src[max(0, min(src.shape[0], cut)):, :, :] = 0.0
    if abs(split_dx) > 1.0:
        # Clean optical-waist split-mask slicing with crisp 4px shear seam (zero messy glitch).
        w, h, pad = meta
        mid = int(pad + h * 0.46)
        seam = 2
        shift = int(round(split_dx))
        sliced = np.zeros_like(src)
        top_part = src[: max(1, mid - seam)]
        bot_part = src[min(src.shape[0] - 1, mid + seam) :]
        M_top = np.float32([[1, 0, shift], [0, 1, 0]])
        M_bot = np.float32([[1, 0, -shift], [0, 1, 0]])
        sliced[: top_part.shape[0]] = cv.warpAffine(top_part, M_top, (src.shape[1], top_part.shape[0]), borderMode=cv.BORDER_CONSTANT)
        sliced[src.shape[0] - bot_part.shape[0] :] = cv.warpAffine(bot_part, M_bot, (src.shape[1], bot_part.shape[0]), borderMode=cv.BORDER_CONSTANT)
        cv.line(sliced, (max(0, pad - 14), mid), (min(src.shape[1] - 1, pad + w + 14), mid),
                (strike_col[2], strike_col[1], strike_col[0], 0.92), 2, cv.LINE_AA)
        src = sliced
    if strike_p > 0.01:
        w, h, pad = meta
        src = src.copy()
        sy = int(pad + h * 0.50)
        sx0 = pad - 14
        sx1 = int(sx0 + (w + 28) * min(1.0, strike_p))
        thick = max(6, int(h * 0.10))
        cv.line(src, (sx0, sy + 6), (sx1, sy - 6), (strike_col[2], strike_col[1], strike_col[0], 1.0), thick, cv.LINE_AA)
    if soft_blur >= 0.8:
        src = cv.GaussianBlur(src, (0, 0), float(soft_blur))
    if np.hypot(blur_vx, blur_vy) >= 1.8:
        src = _blur_premult(src, blur_vx, blur_vy)

    cx_cam, cy_cam, cz, crot = cam
    sh, sw = src.shape[:2]
    _, _, pad = meta
    shift_x = -float(pad) if align == "left" else (-sw * 0.5)
    a_loc = radians(rot_deg)
    ca, sa = cos(a_loc) * scale, sin(a_loc) * scale
    T_loc = np.array([[ca, -sa, world_x], [sa, ca, world_y], [0.0, 0.0, 1.0]], dtype=np.float64)
    T_shift = np.array([[1.0, 0.0, shift_x], [0.0, 1.0, -sh * 0.5], [0.0, 0.0, 1.0]], dtype=np.float64)
    a_cam = radians(-crot)
    cc, sc = cos(a_cam) * cz, sin(a_cam) * cz
    T_cam = np.array([
        [cc, -sc, W * 0.5 - (cc * cx_cam - sc * cy_cam)],
        [sc, cc, H * 0.5 - (sc * cx_cam + cc * cy_cam)],
        [0.0, 0.0, 1.0],
    ], dtype=np.float64)
    M = (T_cam @ T_loc @ T_shift)[:2, :]
    corners = np.array([[0, 0, 1], [sw, 0, 1], [sw, sh, 1], [0, sh, 1]], dtype=np.float64).T
    pts = M @ corners
    x0 = max(0, int(np.floor(pts[0].min())) - 2)
    x1 = min(W, int(np.ceil(pts[0].max())) + 2)
    y0 = max(0, int(np.floor(pts[1].min())) - 2)
    y1 = min(H, int(np.ceil(pts[1].max())) + 2)
    if x1 <= x0 or y1 <= y0:
        return
    M_roi = M.copy()
    M_roi[0, 2] -= x0
    M_roi[1, 2] -= y0
    warped = cv.warpAffine(src, M_roi, (x1 - x0, y1 - y0), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_CONSTANT)
    gate = float(alpha) if dim_mask is None else (float(alpha) * dim_mask[y0:y1, x0:x1])
    wa = warped[:, :, 3:4] * gate
    canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1.0 - wa) + warped[:, :, :3] * gate


def render_word(canvas, spec, t, cam, cam_v, dim_mask=None):
    t0 = float(spec["at"])
    t_end = float(spec.get("end", 99.0))
    if t < t0 or t > t_end:
        return
    local = t - t0
    act = spec.get("act", "mask")
    dur = float(spec.get("dur", 0.30))
    u = min(1.0, max(0.0, local / max(0.06, dur)))
    u_prev = min(1.0, max(0.0, (local - 1.0 / FPS) / max(0.06, dur)))

    text = spec["text"]
    tracking = int(spec.get("tracking", 0))
    txt_col = _hex(spec.get("color", IVORY))
    if act == "count":
        cnt_p = _ease_out_expo(local / max(0.18, float(spec.get("countDur", 0.55))))
        val = max(1, round(float(spec.get("value", 100)) * cnt_p))
        text = f"{spec.get('prefix', '')}{val}{spec.get('suffix', '')}"
    elif act == "flap":
        fp = min(1.0, local / max(0.24, float(spec.get("flapDur", 0.52))))
        text = scramble_text(text, fp, step_seed=int(local * 24))
    elif act == "track":
        tp = _ease_out_cubic(local / max(0.35, float(spec.get("trackDur", 0.85))))
        tracking = int(round(int(spec.get("fromTrack", 26)) * (1.0 - tp) + tracking * tp))
    elif act == "highlight":
        a0 = float(spec.get("activeAt", t0))
        a1 = float(spec.get("activeEnd", t_end))
        txt_col = _ink_on(_hex(spec.get("barColor", "#E85A34"))) if (a0 <= t <= a1) else IVORY

    w_target = int(spec.get("weight", 800))
    if "weightFrom" in spec:
        wp = _ease_out_expo(min(1.0, local / max(0.10, float(spec.get("weightDur", 0.18)))))
        w_cur = int(round((int(spec["weightFrom"]) + (w_target - int(spec["weightFrom"])) * wp) / 100.0) * 100)
    else:
        w_cur = w_target

    bgra, meta = word_sprite(
        text, spec.get("kind", "display"), int(spec.get("size", 110)),
        txt_col, w_cur,
        int(spec.get("width", 84)), tracking, bool(spec.get("shadow", True)),
    )

    wx, wy = float(spec["x"]), float(spec["y"])
    rot = float(spec.get("rot", 0.0))
    sc = float(spec.get("scale", 1.0))
    alpha = 1.0
    vx, vy = -cam_v[0] * 0.42, -cam_v[1] * 0.42
    mask_clip = None
    soft_blur = 0.0
    split_dx = 0.0
    bg_bar = None

    if act == "slam":
        p, pp = _ease_out_expo(u), _ease_out_expo(u_prev)
        sc *= 1.0 + (float(spec.get("fromScale", 2.35)) - 1.0) * (1.0 - p)
        alpha = min(1.0, u / 0.22)
        vy += (pp - p) * 24.0
    elif act == "fall":
        p, pp = _ease_out_back(u, 1.4), _ease_out_back(u_prev, 1.4)
        dist = float(spec.get("drop", 210.0))
        wy -= dist * (1.0 - p)
        vy += (p - pp) * dist * 0.9
        alpha = min(1.0, u / 0.20)
    elif act == "slide":
        dx, dy = float(spec.get("dx", -220.0)), float(spec.get("dy", 0.0))
        p, pp = _ease_out_expo(u), _ease_out_expo(u_prev)
        wx += dx * (1.0 - p)
        wy += dy * (1.0 - p)
        vx -= (p - pp) * dx * 0.85
        vy -= (p - pp) * dy * 0.85
        alpha = min(1.0, u / 0.25)
    elif act == "split":
        p = _ease_out_expo(local / max(0.24, float(spec.get("splitDur", 0.48))))
        split_dx = float(spec.get("splitGap", 56.0)) * (1.0 - p)
        alpha = min(1.0, u / 0.24)
        if spec.get("crackAt") is not None and t >= float(spec["crackAt"]):
            cp = _ease_out_expo((t - float(spec["crackAt"])) / 0.26)
            split_dx += float(spec.get("crackGap", 34.0)) * cp
    elif act == "tunnel":
        # Fly from tiny vanishing point past viewer on smooth exponential curve.
        life = max(0.35, t_end - t0)
        tu = min(1.0, local / life)
        sc *= 0.18 * (12.0 ** tu)
        alpha = min(1.0, tu / 0.14) * (1.0 if tu < 0.62 else max(0.0, (1.0 - tu) / 0.38))
        soft_blur = max(0.0, (1.0 - min(1.0, tu / 0.38)) * 4.5 + max(0.0, (tu - 0.62) / 0.38) * 6.0)
    elif act == "track":
        tp = _ease_out_cubic(local / max(0.35, float(spec.get("trackDur", 0.85))))
        alpha = tp
        soft_blur = (1.0 - tp) * 5.5
    elif act == "pop":
        p = _ease_out_expo(local / 0.11)
        sc *= 0.72 + 0.28 * p
        alpha = min(1.0, local / 0.06)
    elif act == "count":
        p = _ease_out_back(u, 1.25)
        sc *= 0.82 + 0.18 * p
        alpha = min(1.0, u / 0.20)
    elif act == "flap":
        alpha = min(1.0, u / 0.18)
    elif act == "highlight":
        active_start = float(spec.get("activeAt", t0))
        active_end = float(spec.get("activeEnd", t_end))
        if active_start <= t <= active_end:
            bar_p = _ease_out_expo((t - active_start) / 0.12)
            bg_bar = (_hex(spec.get("barColor", "#E85A34")), bar_p)
            alpha = 1.0
        else:
            alpha = 0.62 if t < active_start else 0.78
    else:  # "mask"
        p, pp = _ease_out_expo(u), _ease_out_expo(u_prev)
        rise = float(spec.get("size", 110)) * 0.85
        wy += rise * (1.0 - p)
        vy += (pp - p) * rise * 1.1
        mask_clip = 1.0 if p >= 0.98 else min(1.0, 0.2 + 0.82 * p)
        alpha = min(1.0, u / 0.26)

    for push in spec.get("pushes", ()):
        pt = t - float(push["at"])
        if pt > 0.0:
            pp = _ease_out_expo(pt / max(0.08, float(push.get("dur", 0.30))))
            wx += float(push.get("dx", 0.0)) * pp
            wy += float(push.get("dy", 0.0)) * pp
            sc *= 1.0 + (float(push.get("scale", 1.0)) - 1.0) * pp
            alpha *= 1.0 + (float(push.get("alpha", 1.0)) - 1.0) * pp

    if float(spec.get("drift", 1.0)) > 0:
        ph = (len(spec["text"]) * 17 + int(spec["x"])) % 60 * 0.11
        amp = float(spec.get("drift", 1.0))
        wy += 2.8 * amp * sin(t * 2.1 + ph)
        wx += 1.2 * amp * sin(t * 1.5 + ph * 1.3)

    ex_dur = float(spec.get("exitDur", 0.18))
    if act != "tunnel" and t > t_end - ex_dur:
        pe = _ease_out_cubic(max(0.0, (t_end - t) / max(0.05, ex_dur)))
        alpha *= pe
        wy -= (1.0 - pe) * 24.0

    strike_p = 0.0
    if "strikeAt" in spec and t >= float(spec["strikeAt"]):
        strike_p = _ease_out_expo((t - float(spec["strikeAt"])) / 0.16)

    composite_sprite(
        canvas, bgra, meta, wx, wy, sc, rot, cam,
        alpha=alpha, blur_vx=vx, blur_vy=vy, mask_clip_y=mask_clip,
        strike_p=strike_p, strike_col=_hex(spec.get("strikeColor", "#E85A34")),
        dim_mask=dim_mask, soft_blur=soft_blur, split_dx=split_dx, bg_bar=bg_bar,
        align=spec.get("align", "center"),
    )


def _beat_words(beat):
    """Extract clean short word list from any standard Nyuwanlex onfootage/rig beat."""
    if beat.get("text"):
        return str(beat["text"]).split()
    parts = []
    for k in ("lead", "top", "title", "bottom", "punch", "sub", "label"):
        v = str(beat.get(k, "")).strip()
        if v:
            parts.extend(v.split())
    if not parts and beat.get("nodes"):
        parts = [str(n.get("label", "")) for n in beat["nodes"] if n.get("label")]
    return parts[:12] or ["MOMEN"]


def _norm_tok(w):
    raw = unicodedata.normalize("NFKD", str(w or "")).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "", raw.casefold())


def align_word_times(words, subs, t0, t1, explicit=None):
    """Map beat words to exact spoken onset seconds from captions/subs (monotonic, clamped)."""
    n = len(words)
    if n == 0:
        return []
    dur = max(0.35, float(t1) - float(t0))
    if explicit and len(explicit) == n:
        vals = [float(x) for x in explicit]
        if max(vals) < float(t0) - 0.2:
            vals = [float(t0) + v for v in vals]
        return [min(float(t1) - 0.14, max(float(t0), v)) for v in vals]

    spoken = []
    if subs:
        for row in subs:
            toks = row.get("text", "").split()
            tms = row.get("times", [])
            for tok, tm in zip(toks, tms):
                tm = float(tm)
                if float(t0) - 0.25 <= tm <= float(t1) + 0.15:
                    nt = _norm_tok(tok)
                    if nt:
                        spoken.append((nt, tm))

    out = [None] * n
    cur = 0
    for i, w in enumerate(words):
        nw = _norm_tok(w)
        if not nw:
            continue
        hit = None
        for k in range(cur, len(spoken)):
            st, tm = spoken[k]
            if st == nw or (len(nw) >= 4 and (nw in st or st in nw)):
                hit = (k, tm)
                break
        if hit is not None:
            cur = hit[0] + 1
            out[i] = max(float(t0), min(float(t1) - 0.16, hit[1]))

    # Interpolate any unmatched words smoothly between matched neighbors.
    if all(v is None for v in out):
        step = (dur * 0.62) / n
        return [float(t0) + j * step for j in range(n)]
    for i in range(n):
        if out[i] is not None:
            continue
        prev_i = next((k for k in range(i - 1, -1, -1) if out[k] is not None), None)
        next_i = next((k for k in range(i + 1, n) if out[k] is not None), None)
        if prev_i is not None and next_i is not None:
            frac = (i - prev_i) / (next_i - prev_i)
            out[i] = out[prev_i] + (out[next_i] - out[prev_i]) * frac
        elif prev_i is not None:
            out[i] = min(float(t1) - 0.16, out[prev_i] + 0.24 * (i - prev_i))
        else:
            out[i] = max(float(t0), out[next_i] - 0.24 * (next_i - i))

    for i in range(1, n):
        if out[i] < out[i - 1] + 0.05:
            out[i] = min(float(t1) - 0.12, out[i - 1] + 0.05)
    return out


def replaces_subtitle(beat, active_text):
    """True when a kinetic beat should suppress the bottom subtitle to prevent duplicate reading."""
    if not beat or beat.get("kind") != "onfootage":
        return False
    if "replaceCaption" in beat:
        return bool(beat["replaceCaption"])
    if beat.get("stage") == "world" and bool(beat.get("rigStyle")):
        return True
    if not beat.get("rigStyle") or not active_text:
        return False
    a_toks = [_norm_tok(w) for w in str(active_text).split() if _norm_tok(w)]
    b_toks = {_norm_tok(w) for w in _beat_words(beat) if _norm_tok(w)}
    if not a_toks or not b_toks:
        return False
    return (sum(1 for w in a_toks if w in b_toks) / len(a_toks)) >= 0.75


def rig_cues(beats, subs=None, enabled=True):
    """Generate exact hit-locked SFX cues reusing build_choreography() timestamps."""
    if not enabled:
        return []
    out = []
    for b in beats:
        if b.get("kind") != "onfootage" or b.get("sfx") is False:
            continue
        style = resolve_rig_style(b)
        if not style or style == "kolase-tangan":
            continue
        t0, t1 = float(b["start"]), float(b["end"])
        words = _beat_words(b)
        wt = align_word_times(words, subs, t0, t1, b.get("wordTimes"))
        cam_keys, hits, specs, _ = build_choreography(style, words, t0, t1, word_times=wt)
        if b.get("stage", "world" if style in ("terowong-kata", "lintas-sorot") else "overlay") == "world":
            out.append(dict(start=t0, end=min(t1, t0 + 0.34), sound="whoosh"))
        for k in cam_keys:
            if k.get("ease") == "whip" and t0 < float(k["t"]) < t1 - 0.08:
                kt = max(t0, float(k["t"]) - 0.14)
                out.append(dict(start=kt, end=min(t1, kt + 0.24), sound="whoosh"))
        for th, _ in hits:
            if t0 <= th <= t1 - 0.06:
                out.append(dict(start=float(th), end=min(t1, float(th) + 0.38), sound="sub"))
        if style == "papan-balik":
            for j in range(3):
                tk = t0 + 0.06 + j * 0.12
                if tk + 0.08 <= t1:
                    out.append(dict(start=tk, end=tk + 0.08, sound="click"))
        elif style in ("susun-arsip", "geser-rel"):
            for at in wt:
                if t0 <= at <= t1 - 0.08:
                    out.append(dict(start=float(at), end=min(t1, float(at) + 0.09), sound="click"))
    return out


def build_choreography(style, words, t0, t1, accent="#E85A34", y_center=-20, word_times=None):
    """Generate (cam_keys, hit_shakes, word_specs, decor_fn) for any of the 9 rig styles."""
    dur = max(0.8, t1 - t0)
    ac = accent
    n = max(1, len(words))
    step = (dur * 0.62) / n
    wt = list(word_times) if (word_times and len(word_times) == n) else [t0 + j * step for j in range(n)]
    hits = []
    decor = None
    cam = [{"t": t0, "x": 0, "y": y_center, "zoom": 1.0, "rot": 0.0}]
    specs = []

    if style == "hentak-panggung":
        # 2.5D whip-pan poster with exact spoken onset locking & slam shake on hero word.
        head_words = words[:-1]
        hero = words[-1].upper()
        t_hero = wt[-1]
        cam = [{"t": t0, "x": -40, "y": y_center - 120, "zoom": 1.38, "rot": -3.0}]
        if len(head_words) >= 2:
            cam.append({"t": wt[min(1, len(wt) - 1)], "x": -90, "y": y_center + 20, "zoom": 1.44, "rot": 2.4, "ease": "whip"})
        cam.append({"t": t_hero, "x": 10, "y": y_center + 90, "zoom": 1.30, "rot": -1.5, "ease": "whip"})
        cam.append({"t": min(t1 - 0.08, t_hero + 0.34), "x": 0, "y": y_center, "zoom": 1.00, "rot": 0.0, "ease": "snap"})
        for j, w in enumerate(head_words[:3]):
            at = wt[j]
            is_mid = (j == len(head_words[:3]) - 1 and len(head_words) >= 2)
            push_t = wt[min(j + 1, n - 1)]
            specs.append({
                "text": w.lower() if is_mid else w.upper(),
                "at": at, "end": t1, "act": "slide" if is_mid else "mask",
                "dx": -220 if is_mid else 0,
                "kind": "serif" if is_mid else "display",
                "size": 106 if is_mid else 96,
                "color": "#E2AF34" if is_mid else IVORY,
                "x": -180 if is_mid else -10,
                "y": y_center - 150 + j * 118,
                "rot": -4.0 if is_mid else -1.8,
                "strikeAt": min(t1 - 0.15, t_hero + 0.32) if (j == 0 and len(words) >= 3) else None,
                "strikeColor": ac,
                "pushes": [{"at": push_t, "scale": 0.90, "alpha": 0.66, "dur": 0.25}],
            })
        hits.append((t_hero, 20.0))
        specs.append({
            "text": hero, "at": t_hero, "end": t1, "act": "slam", "fromScale": 2.35,
            "kind": "display", "size": 176 if len(hero) <= 8 else 132, "width": 96,
            "weightFrom": 500, "weight": 800, "weightDur": 0.16,
            "color": ac, "x": 15, "y": y_center + 110, "rot": 1.2,
        })
        for sp in specs:
            if sp.get("strikeAt") is None:
                sp.pop("strikeAt", None)

    elif style == "geser-rel":
        # Smooth horizontal datum track (chronology / process) — zero shake, single-axis glide.
        gap = 430
        start_x = -((n - 1) * gap) * 0.5
        cam = []
        for j, w in enumerate(words):
            wx = start_x + j * gap
            at = wt[j]
            next_at = wt[j + 1] if j + 1 < n else t1
            cam.append({"t": at, "x": wx, "y": y_center, "zoom": 1.18, "rot": 0.0, "ease": "smooth"})
            specs.append({
                "text": w.upper(), "at": max(t0, at - 0.08), "end": t1,
                "act": "slide", "dx": 90, "kind": "display" if j % 2 == 0 else "serif",
                "size": 114 if j % 2 == 0 else 124,
                "color": ac if j == n - 1 else IVORY,
                "x": wx, "y": y_center - 40, "rot": 0.0, "drift": 0.5,
                "pushes": [{"at": next_at, "scale": 0.82, "alpha": 0.45, "dur": 0.28}] if j < n - 1 else (),
            })
        cam.append({"t": min(t1 - 0.1, max(wt[-1] + 0.35, t0 + dur * 0.78)), "x": 0, "y": y_center, "zoom": max(0.55, min(0.84, 820 / max(820, n * gap))), "rot": 0.0, "ease": "smooth"})

        def _datum(canvas, t, c):
            _, cy, cz, _ = c
            sy = int(np.clip(H * 0.5 + (y_center + 68 - cy) * cz, 60, H - 60))
            cv.line(canvas, (72, sy), (W - 72, sy), (236, 245, 251), 2, cv.LINE_AA)
            for j in range(n):
                tx = int(W * 0.5 + (start_x + j * gap - c[0]) * cz)
                if 30 <= tx <= W - 30:
                    cv.circle(canvas, (tx, sy), 7, (_hex(ac)[2], _hex(ac)[1], _hex(ac)[0]), -1, cv.LINE_AA)
        decor = _datum

    elif style == "fokus-lensa":
        # Quiet cinema slow-burn + tracking-out locked to spoken onsets.
        cam = [
            {"t": t0, "x": 0, "y": y_center, "zoom": 0.98, "rot": 0.0},
            {"t": t1, "x": 0, "y": y_center - 14, "zoom": 1.05, "rot": 0.0, "ease": "linear"},
        ]
        line_h = 132
        top_y = y_center - ((min(n, 4) - 1) * line_h) * 0.5
        for j, w in enumerate(words[:4]):
            is_last = j == min(n, 4) - 1
            specs.append({
                "text": w if not is_last else w.upper(),
                "at": wt[j], "end": t1, "act": "track",
                "fromTrack": 28, "tracking": 8 if is_last else 2, "trackDur": 0.72,
                "kind": "display" if is_last else "serif",
                "size": 92 if is_last else 108,
                "color": ac if is_last else IVORY,
                "x": 0, "y": top_y + j * line_h, "rot": 0.0, "drift": 0.35, "shadow": False,
            })

    elif style == "susun-arsip":
        # True Swiss orthogonal flush-left grid: shared left axis for indices & labels + datum rows.
        cam = [
            {"t": t0, "x": 0, "y": y_center, "zoom": 1.04, "rot": 0.0},
            {"t": t0 + dur * 0.72, "x": 0, "y": y_center, "zoom": 1.00, "rot": 0.0, "ease": "snap"},
        ]
        row_h = 136
        shown = words[:4]
        top_y = y_center - ((len(shown) - 1) * row_h) * 0.5
        for j, w in enumerate(shown):
            at = wt[j]
            next_at = wt[j + 1] if j + 1 < len(shown) else t1
            ry = top_y + j * row_h
            is_last = j == len(shown) - 1
            specs.append({
                "text": f"0{j + 1}", "at": at, "end": t1, "act": "slide", "dx": -60,
                "kind": "mono", "size": 44, "color": ac if is_last else "#E2AF34",
                "x": -390, "y": ry, "rot": 0.0, "drift": 0.0, "align": "left",
            })
            specs.append({
                "text": w.upper(), "at": at + 0.03, "end": t1, "act": "mask",
                "kind": "display", "size": 98 if is_last else 80, "width": 88,
                "color": IVORY, "x": -250, "y": ry, "rot": 0.0, "drift": 0.0, "align": "left",
                "pushes": [{"at": next_at, "dy": -10, "alpha": 0.60, "dur": 0.18}] if not is_last else (),
            })

        def _grid(canvas, t, c):
            _, cy, cz, _ = c
            p_rule = _ease_out_expo((t - t0) / 0.35)
            sy = int(np.clip(H * 0.5 + (top_y - 78 - cy) * cz, 80, H - 80))
            ex = int(146 + 788 * p_rule)
            cv.line(canvas, (146, sy), (ex, sy), (_hex(ac)[2], _hex(ac)[1], _hex(ac)[0]), 4, cv.LINE_AA)
            for j in range(len(shown)):
                if t >= wt[j]:
                    ry_s = int(np.clip(H * 0.5 + (top_y + j * row_h + 62 - cy) * cz, 80, H - 80))
                    rp = _ease_out_expo((t - wt[j]) / 0.25)
                    cv.line(canvas, (146, ry_s), (int(146 + 788 * rp), ry_s), (210, 215, 220), 1, cv.LINE_AA)
        decor = _grid

    elif style == "sorot-pukul":
        # Percussive hard-snap center word-pop + editorial registration ticks & cadence bar.
        cam = [{"t": t0, "x": 0, "y": y_center, "zoom": 1.0, "rot": 0.0}]
        for j, w in enumerate(words):
            at = wt[j]
            end_w = wt[j + 1] + 0.02 if j + 1 < n else t1
            hits.append((at, 8.0 if j % 2 == 0 else 13.0))
            specs.append({
                "text": w.upper(), "at": at, "end": min(t1, end_w),
                "act": "pop", "exitDur": 0.04,
                "kind": "display", "size": 182 if len(w) <= 6 else 138, "width": 94,
                "weightFrom": 500, "weight": 800, "weightDur": 0.14,
                "color": ac if (j % 2 == 1 or j == n - 1) else IVORY,
                "x": 0, "y": y_center, "rot": -1.5 if j % 2 == 0 else 1.5, "drift": 0.4,
            })

        def _frame_rig(canvas, t, c):
            ac_bgr = (_hex(ac)[2], _hex(ac)[1], _hex(ac)[0])
            # Corner registration ticks (zero box container)
            m, L = 96, 22
            for cx0, cy0, dx, dy in ((m, 560, 1, 1), (W - m, 560, -1, 1), (m, 1280, 1, -1), (W - m, 1280, -1, -1)):
                cv.line(canvas, (cx0, cy0), (cx0 + dx * L, cy0), (220, 225, 232), 2, cv.LINE_AA)
                cv.line(canvas, (cx0, cy0), (cx0, cy0 + dy * L), (220, 225, 232), 2, cv.LINE_AA)
            # Active segmented cadence progress bar below hero word
            cur_idx = max((j for j, tw in enumerate(wt) if t >= tw - 0.02), default=0)
            bar_w, gap = 520, 12
            seg_w = (bar_w - gap * (n - 1)) / max(1, n)
            bx0 = (W - bar_w) * 0.5
            by = int(H * 0.5 + (y_center + 148 - c[1]) * c[2])
            for j in range(n):
                x_s = int(bx0 + j * (seg_w + gap))
                x_e = int(x_s + seg_w)
                col = ac_bgr if j <= cur_idx else (90, 86, 82)
                cv.line(canvas, (x_s, by), (x_e, by), col, 4 if j == cur_idx else 2, cv.LINE_AA)
        decor = _frame_rig

    elif style == "belah-bidang":
        # Split-mask slicing synced to spoken hero word with deliberate subtle shear fracture.
        cam = [
            {"t": t0, "x": 0, "y": y_center, "zoom": 1.12, "rot": -1.2},
            {"t": t0 + dur * 0.45, "x": 0, "y": y_center, "zoom": 1.00, "rot": 0.0, "ease": "snap"},
        ]
        top_txt = " ".join(words[:-1]).upper() if len(words) > 1 else ""
        hero = words[-1].upper()
        t_hero = wt[-1]
        if top_txt:
            specs.append({
                "text": top_txt, "at": wt[0], "end": t1, "act": "split", "splitGap": 52, "splitDur": 0.38,
                "kind": "mono", "size": 50, "tracking": 4, "color": IVORY,
                "x": 0, "y": y_center - 132, "rot": 0.0, "drift": 0.4,
            })
        hits.append((t_hero + 0.12, 16.0))
        specs.append({
            "text": hero, "at": t_hero, "end": t1, "act": "split", "splitGap": 88, "splitDur": 0.40,
            "crackAt": min(t1 - 0.18, t_hero + 0.72), "crackGap": 12,
            "kind": "display", "size": 168 if len(hero) <= 9 else 124, "width": 96,
            "color": ac, "x": 0, "y": y_center + 20, "rot": 0.0, "drift": 0.5,
        })

        def _cutline(canvas, t, c):
            p = _ease_out_expo((t - t0) / 0.22)
            cy_s = int(H * 0.5 + (y_center + 20 - c[1]) * c[2])
            hx = int(W * 0.44 * p)
            cv.line(canvas, (W // 2 - hx, cy_s), (W // 2 + hx, cy_s), (236, 245, 251), 2, cv.LINE_AA)
        decor = _cutline

    elif style == "terowong-kata":
        # Depth-zoom tunnel launching words on exact spoken timestamps.
        cam = [
            {"t": t0, "x": 0, "y": y_center, "zoom": 0.96, "rot": -2.0},
            {"t": t1, "x": 0, "y": y_center, "zoom": 1.08, "rot": 2.0, "ease": "linear"},
        ]
        slot = max(0.38, dur / max(1, n))
        for j, w in enumerate(words):
            at = wt[j]
            specs.append({
                "text": w.upper(), "at": at, "end": min(t1, at + slot * 1.55),
                "act": "tunnel", "kind": "display", "size": 176 if len(w) <= 8 else 130,
                "color": ac if j % 2 == 1 else IVORY,
                "x": (j % 3 - 1) * 72, "y": y_center + ((j % 2) * 2 - 1) * 74,
                "rot": ((j % 3) - 1) * 3.0, "drift": 0.0,
            })

    elif style == "papan-balik":
        # Split-flap mechanical glyph scramble locking crisp right on spoken value.
        cam = [
            {"t": t0, "x": 0, "y": y_center, "zoom": 1.06, "rot": 0.0},
            {"t": t0 + dur * 0.55, "x": 0, "y": y_center, "zoom": 1.00, "rot": 0.0, "ease": "snap"},
        ]
        top_txt = " ".join(words[:-1]).upper() if len(words) > 1 else ""
        hero = words[-1].upper()
        if top_txt:
            specs.append({
                "text": top_txt, "at": wt[0], "end": t1, "act": "flap", "flapDur": 0.45,
                "kind": "mono", "size": 52, "tracking": 5, "color": IVORY,
                "x": 0, "y": y_center - 118, "rot": 0.0, "drift": 0.0,
            })
        specs.append({
            "text": hero, "at": wt[-1] - 0.12 if wt[-1] > t0 + 0.16 else t0 + 0.08, "end": t1,
            "act": "flap", "flapDur": 0.52,
            "kind": "mono", "size": 134 if len(hero) <= 7 else 96, "tracking": 4,
            "color": ac, "x": 0, "y": y_center + 30, "rot": 0.0, "drift": 0.0,
        })

        def _flap_rule(canvas, t, c):
            cy_s = int(H * 0.5 + (y_center + 30 - c[1]) * c[2])
            cv.line(canvas, (110, cy_s), (W - 110, cy_s), (18, 14, 12), 4, cv.LINE_AA)
        decor = _flap_rule

    else:  # "lintas-sorot"
        # Editorial scroll highlight locked word-by-word to spoken audio!
        cam = [
            {"t": t0, "x": 0, "y": y_center - 20, "zoom": 1.0, "rot": 0.0},
            {"t": t1, "x": 0, "y": y_center + 28, "zoom": 1.02, "rot": 0.0, "ease": "linear"},
        ]
        rows = [words[i:i + 3] for i in range(0, min(len(words), 9), 3)]
        row_h = 116
        top_y = y_center - ((len(rows) - 1) * row_h) * 0.5
        total_shown = sum(len(r) for r in rows)
        idx = 0
        for r_i, row in enumerate(rows):
            f_tmp = _font("display", 68, 800, 84)
            widths = [f_tmp.getlength(w.upper()) for w in row]
            gap = 34
            total_w = sum(widths) + gap * (len(row) - 1)
            cur_x = -total_w * 0.5
            for w, ww in zip(row, widths):
                a_w = wt[idx] if idx < len(wt) else t0
                b_w = wt[idx + 1] if (idx + 1 < total_shown and idx + 1 < len(wt)) else t1
                specs.append({
                    "text": w.upper(), "at": t0, "end": t1, "act": "highlight",
                    "activeAt": a_w, "activeEnd": b_w + 0.03,
                    "barColor": ac, "kind": "display", "size": 68,
                    "color": IVORY, "x": cur_x + ww * 0.5,
                    "y": top_y + r_i * row_h, "rot": 0.0, "drift": 0.3, "shadow": False,
                })
                cur_x += ww + gap
                idx += 1

    return cam, hits, specs, decor


@lru_cache(2)
def _world_glow():
    yy = np.linspace(-1, 1, H, dtype=np.float32)[:, None]
    xx = np.linspace(-1, 1, W, dtype=np.float32)[None, :]
    glow = np.exp(-((xx / 0.85) ** 2 + (yy / 0.65) ** 2))[:, :, None]
    return glow * np.float32([10, 22, 40])


def lead_room_offset(matte, frame_w=W):
    """Return horizontal negative-space bias (px) opposite a leaning speaker centroid."""
    if matte is None:
        return 0
    m = matte if matte.ndim == 2 else matte[:, :, 0]
    fg = m > (100 if m.max() > 1.5 else 0.4)
    band = fg[: max(120, int(m.shape[0] * 0.55))]
    cols = np.flatnonzero(band.sum(axis=0) >= 8)
    if len(cols) < 40:
        return 0
    cx = float(cols.mean())
    if cx < frame_w * 0.43:
        return 140
    if cx > frame_w * 0.57:
        return -140
    return 0


def paint_rig(frame, beat, t, color, matte=None, clearance=0, words=None, subs=None):
    """Render any Nyuwanlex kinetic rig style live onto a 1080x1920 BGR frame."""
    t0, t1 = float(beat["start"]), float(beat["end"])
    style = resolve_rig_style(beat)
    if style is None or style == "kolase-tangan":
        return False
    accent = beat.get("accent", color)
    wlist = words if words else _beat_words(beat)
    wt = align_word_times(wlist, subs, t0, t1, beat.get("wordTimes"))
    stage = beat.get("stage", "world" if style in ("terowong-kata", "lintas-sorot") else "overlay")
    behind = bool(beat.get("behind")) and stage != "world"
    y_center = int(beat["y"]) - H // 2 if "y" in beat else (-40 if stage == "world" else 0)

    canvas = frame.astype(np.float32)
    if stage == "world":
        mix = 1.0
        if t < t0 + 0.14:
            mix = _ease_out_expo((t - t0) / 0.14)
        elif t > t1 - 0.14:
            mix = _ease_out_expo((t1 - t) / 0.14)
        # 1/8 downsample bokeh blur — creamier falloff and ~30x faster than full-res GaussianBlur.
        small = cv.resize(frame, (W // 8, H // 8), interpolation=cv.INTER_AREA)
        bg = cv.resize(cv.GaussianBlur(small, (0, 0), 4.2), (W, H), interpolation=cv.INTER_LINEAR).astype(np.float32) * 0.36
        bg = np.clip(bg + _world_glow(), 0, 255)
        canvas = canvas * (1.0 - mix) + bg * mix

    dim_mask = None
    m_full = None
    if behind and matte is not None:
        m = matte.astype(np.float32)
        if m.ndim == 2:
            m = m[:, :, None]
        if m.max() > 1.5:
            m /= 255.0
        if m.shape[0] < H:
            pad = np.zeros((H, W, 1), dtype=np.float32)
            pad[:m.shape[0]] = m
            m = pad
        m_full = m
        dim_mask = 1.0 - m

    cam_keys, hits, specs, decor = build_choreography(style, wlist, t0, t1, accent=accent, y_center=y_center, word_times=wt)
    lead_x = 0 if "x" in beat else (lead_room_offset(matte) if stage != "world" else 0)
    if stage != "world":
        # Lock overlay lockups strictly inside visible speaker headroom above the crown at ANY zoom.
        # Formula: screen_y = H/2 + (word_y - cam_y) * cz  =>  cam_y = (H/2 - target_y) / cz
        target_y = int(beat["y"]) if "y" in beat else int(np.clip((clearance * 0.56) if clearance >= 180 else 250, 175, 315))
        scale_fit = 0.72
        for sp in specs:
            sp["x"] = float(sp["x"]) * scale_fit + lead_x
            sp["y"] = float(sp["y"]) * scale_fit
            sp["size"] = max(28, int(round(int(sp["size"]) * scale_fit)))
            if "dx" in sp:
                sp["dx"] = float(sp["dx"]) * scale_fit
            if "dy" in sp:
                sp["dy"] = float(sp["dy"]) * scale_fit
        cam_keys = [
            {**k, "zoom": min(1.18, max(0.86, float(k["zoom"]))), "y": (H * 0.5 - target_y) / max(0.5, min(1.18, max(0.86, float(k["zoom"]))))}
            for k in cam_keys
        ]
    cx, cy, cz, crot, vx, vy = camera_at(t, cam_keys)
    sx, sy, sr = shake_offset(t, hits)
    cam = (cx + sx, cy + sy, cz, crot + sr)
    if behind and m_full is not None:
        # Render text separately inside tight ROI for ambient light wrap + DOF softness + occlusion shadow.
        base_copy = canvas.copy()
        for sp in specs:
            render_word(canvas, sp, t, cam, (vx, vy), dim_mask=None)
        if decor is not None:
            decor(canvas, t, cam)
        y_top = 0
        y_bot = min(H, int(max(360, (clearance + 140) if clearance >= 150 else 560)))
        diff = canvas[y_top:y_bot] - base_copy[y_top:y_bot]
        # Ambient color from actual unmasked upper studio wall pixels (zero neon paste look).
        wall_mask = (dim_mask[y_top:y_bot, :, 0] > 0.5)
        ambient = base_copy[y_top:y_bot][wall_mask].mean(axis=0) if np.any(wall_mask) else np.array([32.0, 26.0, 24.0], dtype=np.float32)
        blended = base_copy[y_top:y_bot] + diff
        soft = cv.GaussianBlur(blended, (3, 3), 0.65)
        changed = (np.abs(diff).sum(axis=2, keepdims=True) > 1.5).astype(np.float32)
        # Subtle 14% room ambient light wrap + soft head occlusion halo directly behind silhouette edge.
        lit = soft * 0.86 + ambient.reshape(1, 1, 3) * 0.14
        dil = cv.dilate(m_full[y_top:y_bot, :, 0], np.ones((15, 15), np.uint8))
        shadow = (1.0 - 0.18 * cv.GaussianBlur(dil, (17, 17), 5.0))[:, :, None]
        lit = lit * shadow
        dm = dim_mask[y_top:y_bot]
        frame[y_top:y_bot] = np.clip(
            base_copy[y_top:y_bot] * (1.0 - dm * changed) + lit * (dm * changed),
            0, 255,
        ).astype(np.uint8)
        return True
    for sp in specs:
        render_word(canvas, sp, t, cam, (vx, vy), dim_mask=dim_mask)
    if decor is not None:
        decor(canvas, t, cam)
    frame[:] = np.clip(canvas, 0, 255).astype(np.uint8)
    return True
