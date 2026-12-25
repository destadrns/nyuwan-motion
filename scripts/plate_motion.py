"""Generic 2.5D plate compositor for real photos, stock images, or AI plates (1080x1920, 30 fps, bt709)."""

import argparse
import math
import subprocess
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONT_DISPLAY = ROOT / "public/fonts/nyuwan/BricolageGrotesque.ttf"
FONT_SANS = ROOT / "public/fonts/dm-sans/DM-Sans.ttf"
W, H, FPS = 1080, 1920, 30
PRESETS = ("dolly", "spotlight", "impact-beats", "beam-reveal")


def _smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def _ease_out(x):
    x = np.clip(x, 0.0, 1.0)
    return 1.0 - (1.0 - x) ** 3


def _hex_bgr(color):
    s = str(color or "#FACE72").lstrip("#")
    if len(s) != 6:
        s = "FACE72"
    r, g, b = int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)
    return np.float32([b, g, r]), (r, g, b)


def cover_resize(img, w=W, h=H):
    """Resize and center-crop any aspect-ratio image to full-bleed w x h without distortion."""
    ih, iw = img.shape[:2]
    scale = max(w / iw, h / ih)
    nw, nh = max(w, round(iw * scale)), max(h, round(ih * scale))
    resized = cv.resize(img, (nw, nh), interpolation=cv.INTER_LANCZOS4)
    x0, y0 = (nw - w) // 2, (nh - h) // 2
    return resized[y0 : y0 + h, x0 : x0 + w]


def make_fog_tex(seed, w=1600, h=460):
    rng = np.random.default_rng(seed)
    acc = np.zeros((h // 4, w // 4), dtype=np.float32)
    for div, amp in ((56, 0.55), (26, 0.28), (12, 0.17)):
        sh, sw = max(2, h // 4 // div), max(2, w // 4 // div)
        grid = rng.normal(0, 1, (sh, sw)).astype(np.float32)
        acc += cv.resize(grid, (w // 4, h // 4), interpolation=cv.INTER_CUBIC) * amp
    tex = cv.resize(acc, (w, h), interpolation=cv.INTER_CUBIC)
    tex = (tex - tex.min()) / (tex.max() - tex.min() + 1e-6)
    vy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    env = np.maximum(np.sin(np.pi * vy), 0.0) ** 1.6
    return np.clip((tex - 0.34) / 0.58, 0.0, 1.0) * env


def beam_cone(xx, yy, ox, oy, tx, ty, spread, length, feather=0.35):
    dx, dy = xx - ox, yy - oy
    dist = np.hypot(dx, dy)
    ang0 = math.atan2(ty - oy, tx - ox)
    ang = np.arctan2(dy, dx)
    diff = np.abs(np.arctan2(np.sin(ang - ang0), np.cos(ang - ang0)))
    ang_mask = 1.0 - np.clip((diff - spread * (1.0 - feather)) / max(spread * feather, 1e-4), 0.0, 1.0)
    dist_mask = (1.0 - np.clip((dist - length * 0.65) / max(length * 0.35, 1.0), 0.0, 1.0)) * np.clip(dist / 80.0, 0.0, 1.0)
    return (ang_mask * ang_mask * dist_mask).astype(np.float32)


def draw_camera_frame(img, scale, cx, cy):
    cw, ch = W / scale, H / scale
    x1 = float(np.clip(cx - cw / 2, 0, W - cw))
    y1 = float(np.clip(cy - ch / 2, 0, H - ch))
    M = np.float32([[scale, 0, -x1 * scale], [0, scale, -y1 * scale]])
    return cv.warpAffine(img, M, (W, H), flags=cv.INTER_CUBIC, borderMode=cv.BORDER_REFLECT)


def radial_zoom_blur(img, strength, cx=540, cy=960):
    if strength <= 0.002:
        return img
    acc = img.astype(np.float32)
    weights = 1.0
    for s in (0.014, 0.028, 0.045):
        sc = 1.0 + s * strength
        M = np.float32([[sc, 0, cx * (1 - sc)], [0, sc, cy * (1 - sc)]])
        acc += cv.warpAffine(img, M, (W, H), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT) * 0.55
        weights += 0.55
    return np.clip(acc / weights, 0, 255).astype(np.uint8)


def _locate_reveal(base_bgr, after_bgr):
    diff = np.abs(after_bgr.astype(np.float32) - base_bgr.astype(np.float32)).mean(axis=2)
    ys, xs = np.where(diff[: round(H * 0.65), :] > 24)
    if len(xs) >= 120:
        return float(np.median(xs)), float(np.median(ys))
    return W * 0.5, H * 0.36


def _load_font(size, weight="Bold"):
    if FONT_DISPLAY.is_file():
        f = ImageFont.truetype(str(FONT_DISPLAY), size)
        try:
            f.set_variation_by_axes([96, 800, 84])
        except Exception:
            pass
        return f
    if FONT_SANS.is_file():
        f = ImageFont.truetype(str(FONT_SANS), size)
        try:
            f.set_variation_by_name(weight)
        except Exception:
            pass
        return f
    return ImageFont.load_default()


def render_plate(
    plate,
    out_mp4,
    preset="dolly",
    duration=4.5,
    plate_after=None,
    beats=(),
    audio=None,
    caption=None,
    accent="#FACE72",
    surge=False,
    seed=42,
    fade=True,
):
    if preset not in PRESETS:
        raise ValueError(f"Unknown preset {preset}; choose from {PRESETS}")
    if duration <= 0.4 or duration > 30:
        raise ValueError("Duration must be between 0.4 and 30 seconds")
    raw = cv.imread(str(plate), cv.IMREAD_COLOR)
    if raw is None:
        raise FileNotFoundError(plate)
    base_bgr = cover_resize(raw)
    if plate_after is not None:
        raw2 = cv.imread(str(plate_after), cv.IMREAD_COLOR)
        if raw2 is None:
            raise FileNotFoundError(plate_after)
        after_bgr = cover_resize(raw2)
    else:
        after_bgr = None

    accent_bgr, accent_rgb = _hex_bgr(accent)
    base_f = base_bgr.astype(np.float32)
    after_f = after_bgr.astype(np.float32) if after_bgr is not None else np.clip(base_f * 1.28 + accent_bgr * 0.08, 0, 255)
    dark_f = base_f * 0.36
    rx, ry = _locate_reveal(base_bgr, after_bgr) if after_bgr is not None else (W * 0.5, H * 0.38)

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    vig = 1.0 - 0.32 * np.clip(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2, 0.0, 1.0)
    fog1 = make_fog_tex(seed, w=1600, h=460)
    fog2 = make_fog_tex(seed + 17, w=1600, h=520)
    rng = np.random.default_rng(seed + 5)
    motes = np.column_stack([
        rng.uniform(40, W - 40, 34),
        rng.uniform(120, H - 180, 34),
        rng.uniform(1.6, 3.6, 34),
        rng.uniform(0, 2 * math.pi, 34),
        rng.uniform(0.35, 0.85, 34),
    ])
    beat_ts = sorted(float(b) for b in beats if 0.0 <= float(b) <= duration)
    font_cap = _load_font(86, "Bold") if caption else None
    n = max(1, round(duration * FPS))

    out_mp4 = Path(out_mp4)
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-nostdin", "-loglevel", "error",
        "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0",
    ]
    if audio:
        cmd += ["-i", str(audio), "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-shortest"]
    else:
        cmd += ["-an"]
    cmd += [
        "-c:v", "libx264", "-preset", "medium", "-crf", "16",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out_mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    try:
        for i in range(n):
            t = i / FPS
            u = t / max(duration, 1e-3)
            end_surge = _smooth((u - 0.78) / 0.22) if surge else 0.0
            hit = max((math.exp(-((t - bt) * 9.0) ** 2) for bt in beat_ts if t >= bt - 0.03), default=0.0)

            if preset == "dolly":
                frame = base_f * (0.94 + 0.08 * _smooth(u))
                scale = 1.0 + 0.095 * _smooth(u) + 0.12 * end_surge
                cx = W / 2 + 18 * math.sin(u * math.pi)
                cy = H / 2 - 42 * _smooth(u)
            elif preset == "spotlight":
                p = _ease_out(min(1.0, u / 0.68))
                tx = W * (0.38 + 0.26 * math.sin(p * math.pi * 0.85))
                ty = H * (0.78 - 0.42 * p)
                cone = beam_cone(xx, yy, W * 0.5, H + 140, tx, ty, 0.42 + 0.08 * p, 1450 + 380 * p)
                mask = np.clip(cone * 1.45 * _smooth(u / 0.22), 0.0, 1.0)
                frame = dark_f * (1.0 - mask[:, :, None]) + after_f * mask[:, :, None]
                frame += (cone * 0.16)[:, :, None] * accent_bgr
                scale = 1.0 + 0.075 * _smooth(u) + 0.12 * end_surge
                cx = W / 2 + 14 * math.sin(t * 0.7)
                cy = H / 2 - 36 * p
            elif preset == "beam-reveal":
                road_on = _smooth((u - 0.14) / 0.20)
                rev_on = _smooth((u - 0.34) / 0.18)
                if 0.38 < u < 0.40 or 0.42 < u < 0.435:
                    rev_on *= 0.32
                p = _ease_out(max(0.0, (u - 0.32) / 0.26))
                tx = W * 0.52 + (rx - W * 0.52) * p
                ty = H * 0.68 + (ry - H * 0.68) * p
                cone = beam_cone(xx, yy, W * 0.5, H + 140, tx, ty, 0.46 + 0.12 * p, 1300 + 520 * p)
                dist_r = np.hypot((xx - rx) / 270.0, (yy - ry) / 320.0)
                spot = np.clip(1.0 - dist_r, 0.0, 1.0) ** 1.4 * rev_on
                mask = np.clip(np.maximum(cone * 1.4 * road_on, spot * 1.35) + end_surge * 0.28, 0.0, 1.0)
                frame = base_f * (1.0 - mask[:, :, None]) + after_f * mask[:, :, None]
                frame += (cone * (0.14 * road_on + 0.12 * rev_on))[:, :, None] * accent_bgr
                scale = 1.0 + 0.065 * _smooth(u) + 0.18 * (end_surge ** 1.6)
                cx = W / 2 - 18 * p + 28 * end_surge
                cy = H * 0.52 - 72 * p
            else:  # impact-beats
                glow = 0.06 + 0.24 * hit
                frame = base_f * (0.92 + 0.18 * hit) + accent_bgr * glow * 0.4
                scale = 1.0 + 0.055 * _smooth(u) + 0.065 * hit + 0.12 * end_surge
                cx = W / 2 + 5 * math.sin(t * 2.3)
                cy = H / 2 + 4 * math.cos(t * 1.9)

            frame *= vig[:, :, None]
            # Layered drifting parallax fog
            o1 = int((t * 34.0) % 520)
            f1 = fog1[:, o1 : o1 + W]
            frame[840 : 840 + 460] = frame[840 : 840 + 460] * (1.0 - f1[:, :, None] * 0.18) + np.float32([175, 174, 168]) * (f1[:, :, None] * 0.18)
            o2 = int(520 - (t * 54.0) % 520)
            f2 = fog2[:, o2 : o2 + W]
            frame[1260 : 1260 + 520] = frame[1260 : 1260 + 520] * (1.0 - f2[:, :, None] * 0.16) + np.float32([158, 166, 172]) * (f2[:, :, None] * 0.16)

            out = np.clip(frame, 0, 255).astype(np.uint8)
            # Soft drifting dust motes
            mote_ov = np.zeros_like(out)
            for mx, my, mr, mph, ma in motes:
                px = int((mx + 20 * math.sin(t * 0.9 + mph)) % W)
                py = int((my - t * 26 * (0.6 + ma)) % H)
                col = tuple(int(c * ma * 0.85) for c in accent_bgr)
                cv.circle(mote_ov, (px, py), int(mr), col, -1, cv.LINE_AA)
            out = cv.add(out, cv.GaussianBlur(mote_ov, (7, 7), 1.8))

            out = draw_camera_frame(out, scale, cx, cy)
            # Shockwave ring on impact-beats
            if hit > 0.12 and preset == "impact-beats":
                ca = max(1, int(5 * hit))
                b, g, r = cv.split(out)
                out = cv.merge([np.roll(b, -ca, axis=1), g, np.roll(r, ca, axis=1)])
                ring = out.copy()
                rad = int(120 + (1.0 - hit) * 620)
                cv.circle(ring, (W // 2, H // 2), rad, tuple(int(c) for c in accent_bgr), 3, cv.LINE_AA)
                out = cv.addWeighted(out, 1.0 - 0.35 * hit, ring, 0.35 * hit, 0)
            if end_surge > 0.05:
                out = radial_zoom_blur(out, end_surge * 1.1)

            if caption:
                ca_a = _smooth((u - 0.16) / 0.12) * (1.0 - _smooth((u - 0.84) / 0.12))
                if ca_a > 0.01:
                    pil = Image.fromarray(cv.cvtColor(out, cv.COLOR_BGR2RGB)).convert("RGBA")
                    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                    d = ImageDraw.Draw(ov, "RGBA")
                    bb = d.textbbox((0, 0), caption, font=font_cap)
                    tw = bb[2] - bb[0]
                    yo = int(18 * (1.0 - ca_a))
                    tx, ty = (W - tw) / 2, 1340 + yo
                    d.text((tx + 3, ty + 4), caption, font=font_cap, fill=(0, 0, 0, int(195 * ca_a)))
                    d.text((tx, ty), caption, font=font_cap, fill=(*accent_rgb, int(250 * ca_a)))
                    out = cv.cvtColor(np.asarray(Image.alpha_composite(pil, ov).convert("RGB")), cv.COLOR_RGB2BGR)

            if fade:
                env = min(_smooth(t / 0.22), 1.0 - _smooth((t - (duration - 0.28)) / 0.28))
                if env < 0.999:
                    out = (out.astype(np.float32) * env).astype(np.uint8)
            proc.stdin.write(out.tobytes())
    finally:
        proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed with exit code {rc}")
    return out_mp4


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("plate", help="Source image path (photo, stock, or AI plate)")
    p.add_argument("out", help="Output MP4 path")
    p.add_argument("--preset", choices=PRESETS, default="dolly")
    p.add_argument("--duration", type=float, default=4.5)
    p.add_argument("--plate-after", help="Optional second lit/changed state plate")
    p.add_argument("--beats", default="", help="Comma-separated beat timestamps in seconds")
    p.add_argument("--audio", help="Optional audio bed/SFX WAV or MP3")
    p.add_argument("--caption", help="Optional clean borderless punchline text")
    p.add_argument("--accent", default="#FACE72")
    p.add_argument("--surge", action="store_true")
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--no-fade", action="store_true", help="Keep edge frames bright for embedded crossfades")
    args = p.parse_args()
    beats = [float(x) for x in args.beats.split(",") if x.strip()]
    out = render_plate(
        args.plate,
        args.out,
        preset=args.preset,
        duration=args.duration,
        plate_after=args.plate_after,
        beats=beats,
        audio=args.audio,
        caption=args.caption,
        accent=args.accent,
        surge=args.surge,
        seed=args.seed,
        fade=not args.no_fade,
    )
    print(f"OK {out} ({out.stat().st_size / 1048576:.2f} MB)")


if __name__ == "__main__":
    main()
