#!/usr/bin/env python3
"""Convert any isolated product/prop image into a trimmed transparent PNG cutout for Nyuwanlex."""
import argparse
import pathlib
from PIL import Image
from rembg import new_session, remove


def main() -> None:
    p = argparse.ArgumentParser(description="Extract crisp transparent PNG cutout prop with rembg isnet-general-use.")
    p.add_argument("input_img", help="Source image path")
    p.add_argument("output_png", help="Destination transparent PNG (e.g. public/assets/props/bike.png)")
    p.add_argument("--model", default="isnet-general-use", help="rembg model name")
    p.add_argument("--max-size", type=int, default=900, help="Resize max dimension to keep Remotion renders fast")
    args = p.parse_args()

    out = pathlib.Path(args.output_png)
    out.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(args.input_img).convert("RGBA")
    cut = remove(im, session=new_session(args.model))
    bbox = cut.getchannel("A").point(lambda v: 255 if v > 28 else 0).getbbox()
    if bbox:
        cut = cut.crop(bbox)
    if max(cut.size) > args.max_size:
        cut.thumbnail((args.max_size, args.max_size), Image.Resampling.LANCZOS)
    cut.save(out, optimize=True)
    print(f"OK {out} {cut.size}")


if __name__ == "__main__":
    main()
