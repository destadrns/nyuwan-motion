"""Optional stdlib HTTP adapters for AI image generation (OpenAI, fal.ai, local ComfyUI).

No extra Python dependencies required. Strictly honors asset_catalog.generation_policy()
and maxGeneratedPerBatch budget, never logs or stores secret API keys, and falls back
cleanly with clear errors when unconfigured.
"""

import argparse
import base64
import io
import json
import os
import time
import urllib.parse as url
import urllib.request as http
from pathlib import Path
from PIL import Image

import asset_catalog

MAX_BYTES = 16_000_000


def _http_json(uri, payload=None, headers=None, timeout=60, allow_local_http=False):
    parts = url.urlsplit(uri)
    local = parts.hostname in ("localhost", "127.0.0.1")
    if parts.scheme != "https" and not (allow_local_http and parts.scheme == "http" and local):
        raise ValueError("Unsupported URL scheme or host for image provider")
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    hdrs = {"Content-Type": "application/json", **(headers or {})}
    req = http.Request(uri, data=data, headers=hdrs, method="POST" if data is not None else "GET")
    with http.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read(MAX_BYTES).decode("utf-8"))


def _http_bytes(uri, timeout=60, allow_local_http=False):
    parts = url.urlsplit(uri)
    local = parts.hostname in ("localhost", "127.0.0.1")
    if parts.scheme != "https" and not (allow_local_http and parts.scheme == "http" and local):
        raise ValueError("Unsupported URL scheme for downloaded image")
    with http.urlopen(http.Request(uri), timeout=timeout) as resp:
        blob = resp.read(MAX_BYTES + 1)
    if len(blob) > MAX_BYTES:
        raise ValueError("Generated image exceeds size limit")
    return blob


def _save_image_bytes(blob, out_path):
    with Image.open(io.BytesIO(blob)) as im:
        rgb = im.convert("RGB")
        out_path = Path(out_path)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        fmt = "PNG" if out_path.suffix.lower() == ".png" else "JPEG"
        rgb.save(out_path, format=fmt, quality=94)
    return out_path


def _gen_openai(prompt, out_path, size="1024x1536"):
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise RuntimeError("OPENAI_API_KEY is not set")
    res = _http_json(
        "https://api.openai.com/v1/images/generations",
        payload={"model": "gpt-image-1", "prompt": prompt, "size": size, "n": 1},
        headers={"Authorization": f"Bearer {key}"},
    )
    item = (res.get("data") or [{}])[0]
    if "b64_json" in item:
        blob = base64.b64decode(item["b64_json"])
    elif "url" in item:
        blob = _http_bytes(item["url"])
    else:
        raise RuntimeError("OpenAI response did not include image data")
    return _save_image_bytes(blob, out_path), "openai"


def _gen_fal(prompt, out_path):
    key = os.environ.get("FAL_KEY", "").strip()
    if not key:
        raise RuntimeError("FAL_KEY is not set")
    res = _http_json(
        "https://fal.run/fal-ai/flux/schnell",
        payload={"prompt": prompt, "image_size": "portrait_16_9", "num_images": 1},
        headers={"Authorization": f"Key {key}"},
    )
    images = res.get("images") or []
    if not images or "url" not in images[0]:
        raise RuntimeError("fal.ai response did not include an image URL")
    return _save_image_bytes(_http_bytes(images[0]["url"]), out_path), "fal"


def _gen_comfyui(prompt, out_path, timeout=90):
    base = os.environ.get("COMFYUI_URL", "").strip().rstrip("/")
    if not base:
        raise RuntimeError("COMFYUI_URL is not set")
    workflow = {
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["4", 1]}},
        "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": os.environ.get("COMFYUI_MODEL", "sd_xl_base_1.0.safetensors")}},
        "5": {"class_type": "EmptyLatentImage", "inputs": {"width": 768, "height": 1344, "batch_size": 1}},
        "6": {"class_type": "KSampler", "inputs": {"seed": 42, "steps": 20, "cfg": 7.0, "sampler_name": "euler", "scheduler": "normal", "denoise": 1.0, "model": ["4", 0], "positive": ["3", 0], "negative": ["7", 0], "latent_image": ["5", 0]}},
        "7": {"class_type": "CLIPTextEncode", "inputs": {"text": "blurry, watermark, text, logo", "clip": ["4", 1]}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["6", 0], "vae": ["4", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": "nyuwanlex", "images": ["8", 0]}},
    }
    queued = _http_json(f"{base}/prompt", payload={"prompt": workflow}, allow_local_http=True)
    pid = queued.get("prompt_id")
    if not pid:
        raise RuntimeError("ComfyUI did not return prompt_id")
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        hist = _http_json(f"{base}/history/{url.quote(str(pid))}", allow_local_http=True)
        entry = hist.get(pid) or {}
        for node in (entry.get("outputs") or {}).values():
            imgs = node.get("images") or []
            if imgs:
                img = imgs[0]
                qs = url.urlencode({"filename": img["filename"], "subfolder": img.get("subfolder", ""), "type": img.get("type", "output")})
                blob = _http_bytes(f"{base}/view?{qs}", allow_local_http=True)
                return _save_image_bytes(blob, out_path), "comfyui"
        time.sleep(1.5)
    raise TimeoutError(f"ComfyUI job {pid} timed out after {timeout}s")


_ADAPTERS = {"openai": _gen_openai, "fal": _gen_fal, "comfyui": _gen_comfyui}


def generate_image(prompt, out_path, provider="auto", budget=2, used_count=0, cache=False, query=""):
    """Generate one editorial plate within batch budget using configured provider."""
    pol = asset_catalog.generation_policy({"imageProvider": provider, "maxGeneratedPerBatch": budget})
    if not pol["allowGenerated"]:
        raise RuntimeError(pol["note"])
    if used_count >= pol["maxGeneratedPerBatch"]:
        raise RuntimeError(f"Generation budget reached ({used_count}/{pol['maxGeneratedPerBatch']})")
    chosen = pol["imageProvider"]
    if chosen == "auto":
        chosen = next((k for k in ("openai", "fal", "comfyui") if pol["configuredEnv"].get(k)), None)
        if not chosen:
            raise RuntimeError("No API image provider configured; set OPENAI_API_KEY, FAL_KEY, or COMFYUI_URL, or use Tier 2 stock.")
    saved, origin = _ADAPTERS[chosen](prompt, out_path)
    meta = {
        "src": str(Path(saved).resolve()),
        "origin": origin,
        "query": query or prompt[:48],
        "license": f"generated-{origin}",
        "title": query or prompt[:64],
    }
    if cache:
        asset_catalog.cache_asset(meta, meta["query"])
    return meta


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("prompt")
    p.add_argument("out")
    p.add_argument("--provider", choices=asset_catalog.IMAGE_PROVIDERS, default="auto")
    p.add_argument("--budget", type=int, default=2)
    p.add_argument("--used", type=int, default=0)
    p.add_argument("--cache", action="store_true")
    p.add_argument("--query", default="")
    args = p.parse_args()
    res = generate_image(args.prompt, args.out, args.provider, args.budget, args.used, args.cache, args.query)
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
