"""Convert the official Real-ESRGAN general x4v3 SRVGG weights to NCNN."""

import hashlib
from pathlib import Path
import torch
import sys

root = Path(__file__).resolve().parents[1] / "bin/realesrgan/models"
src = Path(sys.argv[1])
if (
    hashlib.sha256(src.read_bytes()).hexdigest()
    != "8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292"
):
    raise ValueError("Expected official realesr-general-x4v3.pth v0.2.5.0")
weights = torch.load(src, map_location="cpu", weights_only=True)["params"]
layers = ["Input input 0 1 data", "Split split 1 2 data skip v0"]
model = root / "realesr-general-x4v3"
with model.with_suffix(".bin").open("wb") as f:
    for i in range(67):
        w = weights[f"body.{i}.weight"].numpy()
        if i % 2:
            layers.append(f"PReLU act{i} 1 1 v{i} v{i+1} 0=64")
            f.write(w.tobytes())
        else:
            layers.append(
                f"Convolution conv{i} 1 1 v{i} v{i+1} 0={len(w)} 1=3 4=1 5=1 6={w.size}"
            )
            f.write(bytes(4))
            f.write(w.tobytes())
            f.write(weights[f"body.{i}.bias"].numpy().tobytes())
layers.extend(
    [
        "PixelShuffle expand 1 1 v67 detail 0=4",
        "Interp nearest 1 1 skip base 0=1 1=4.0 2=4.0",
        "BinaryOp add 2 1 detail base output 0=0",
    ]
)
model.with_suffix(".param").write_text("7767517\n72 73\n" + "\n".join(layers) + "\n")
