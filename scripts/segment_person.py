"""Full-FPS PyAV + rembg transparent foreground speaker matte generator (VP9 yuva420p alpha).

Improvements over v1:
- Defaults to --stride 1 (every frame segmented) so foreground occlusion matches live video smoothly without 12fps stutter.
- Alpha edge erosion (1px) + soft Gaussian feather + gentle green/studio spill suppression along semi-transparent edge pixels.
- Writes exact start timestamp metadata JSON alongside output so Remotion <Sequence> locks frame-accurately.
"""
import argparse
import json
import sys
from pathlib import Path


def refine_matte(rgba, despill: bool = True):
    import cv2  # type: ignore
    import numpy as np  # type: ignore

    out = rgba.copy()
    alpha = out[:, :, 3]
    # Trim 1px outer fringe and feather edge smoothly for clean compositing
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    eroded = cv2.erode(alpha, kernel, iterations=1)
    feathered = cv2.GaussianBlur(eroded, (5, 5), 0.9)
    out[:, :, 3] = feathered

    if despill:
        # Suppress green-screen / studio-wall spill on semi-transparent hair/shoulder edges
        edge_mask = (feathered > 8) & (feathered < 245)
        if np.any(edge_mask):
            r = out[:, :, 0].astype(np.float32)
            g = out[:, :, 1].astype(np.float32)
            b = out[:, :, 2].astype(np.float32)
            max_rb = np.maximum(r, b)
            spill = np.maximum(0.0, g - max_rb)
            g_clean = np.where(edge_mask, g - spill * 0.72, g)
            out[:, :, 1] = np.clip(g_clean, 0, 255).astype(np.uint8)
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="Create smooth full-FPS feathered foreground speaker matte")
    parser.add_argument("input", help="Prepared 9:16 talking-head MP4")
    parser.add_argument("output", help="Output transparent .webm path (e.g. public/media/fg.webm)")
    parser.add_argument("--start", type=float, default=0.0, help="Start second (default: 0.0)")
    parser.add_argument("--duration", type=float, default=None, help="Duration in seconds (default: full video)")
    parser.add_argument("--stride", type=int, default=1, help="Segment every Nth frame (default: 1 = full smooth FPS)")
    parser.add_argument("--no-despill", action="store_true")
    args = parser.parse_args()
    if args.start < 0 or (args.duration is not None and args.duration <= 0):
        parser.error("Start must be nonnegative and duration positive")

    try:
        import av  # type: ignore
        import numpy as np  # type: ignore
        from PIL import Image  # type: ignore
        from rembg import new_session, remove  # type: ignore
    except ImportError as exc:
        sys.stderr.write(f"Missing dependency ({exc.name}).\n")
        sys.exit(2)

    src, dst = Path(args.input), Path(args.output)
    dst.parent.mkdir(parents=True, exist_ok=True)
    session = new_session("u2net_human_seg")

    end_sec = (args.start + args.duration) if args.duration is not None else float("inf")

    with av.open(src) as inp, av.open(dst, mode="w") as out:
        in_v = inp.streams.video[0]
        in_v.codec_context.thread_type = "AUTO"
        fps = float(in_v.average_rate or 30)
        if args.start > 0:
            inp.seek(max(0, int((args.start - 0.5) / float(in_v.time_base))), backward=True, stream=in_v)

        out_v = out.add_stream("libvpx-vp9", rate=in_v.average_rate or 30, options={"b": "6M", "auto-alt-ref": "0", "cpu-used": "4"})
        out_v.width = in_v.width
        out_v.height = in_v.height
        out_v.pix_fmt = "yuva420p"

        last_rgba = None
        stride = max(1, args.stride)
        out_idx = 0
        actual_start: float | None = None
        actual_end: float = args.start

        for frame in inp.decode(in_v):
            t = float(frame.time or 0.0)
            if t < args.start - 1e-8:
                continue
            if t >= end_sec - 1e-8:
                break
            if actual_start is None:
                actual_start = t
            actual_end = t

            if out_idx % stride == 0 or last_rgba is None:
                rgb = frame.to_ndarray(format="rgb24")
                cut = remove(Image.fromarray(rgb), session=session).convert("RGBA")
                raw_rgba = np.asarray(cut, dtype=np.uint8)
                last_rgba = refine_matte(raw_rgba, despill=not args.no_despill)

            vf = av.VideoFrame.from_ndarray(last_rgba, format="rgba").reformat(format="yuva420p")
            vf.pts = out_idx
            out_idx += 1
            for pkt in out_v.encode(vf):
                out.mux(pkt)
            if out_idx % 20 == 0:
                print(f"Segmented {out_idx} frames (t={t:.3f}s)")

        if not out_idx:
            raise ValueError("No video frames in requested interval")
        out.mux(out_v.encode(None))

    meta = {
        "file": str(dst),
        "frames": out_idx,
        "fps": fps,
        "actualStartSec": round(actual_start or args.start, 4),
        "actualEndSec": round(actual_end + (1.0 / fps), 4),
    }
    meta_path = dst.with_suffix(".meta.json")
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"Created smooth feathered matte ({out_idx} frames, start={meta['actualStartSec']}s): {dst}")


if __name__ == "__main__":
    main()
