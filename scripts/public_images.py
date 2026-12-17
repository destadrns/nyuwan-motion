"""Bounded public image search. Only a public object query leaves the computer."""

import hashlib
import io
import json
import re
import urllib.parse as url
import urllib.request as http
from pathlib import Path
from PIL import Image, ImageOps

HOSTS = {
    "api.openverse.org",
    "live.staticflickr.com",
    "upload.wikimedia.org",
    "images-assets.nasa.gov",
    "images.metmuseum.org",
    "images.pexels.com",
    "cdn.pixabay.com",
}
AGENT = "Nyuwanlex/3.1 (https://github.com/destadrns/nyuwan-motion)"


class NoRedirect(http.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(uri, limit):
    parts = url.urlsplit(uri)
    if parts.scheme != "https" or parts.netloc not in HOSTS:
        raise ValueError("Unsupported asset host")
    with http.build_opener(NoRedirect).open(
        http.Request(uri, headers={"User-Agent": AGENT}), timeout=5
    ) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Asset exceeds size limit")
    return data


def picture(data):
    with Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"]) as im:
        w, h = im.size
        if min(w, h) < 480 or w * h > 16000000 or max(w / h, h / w) > 2.1:
            raise ValueError("Insufficient size or unsuitable aspect ratio")
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
        if im.convert("L").getextrema()[1] - im.convert("L").getextrema()[0] < 35:
            raise ValueError("Blank image")
        return im


def find_public(query, work, used):
    if not re.fullmatch(r"[a-z0-9][a-z0-9 -]{1,63}", query):
        raise ValueError("Use a short public English object query")
    endpoint = (
        "https://api.openverse.org/v1/images/?q="
        + url.quote(query)
        + "&license=cc0,pdm&page_size=15"
    )
    try:
        hits = json.loads(fetch(endpoint, 600000))["results"]
        if not isinstance(hits, list):
            return None
    except (OSError, ValueError, KeyError, TypeError):
        return None
    tries = 0

    # Prefer a literal subject, not an incidental mention in a caption or location.
    def rank(hit):
        if not isinstance(hit, dict):
            return 1000
        title = str(hit.get("title", "")).casefold().split(" / ")[0]
        tokens = re.findall(r"[a-z0-9]+", title)
        target = query.split()
        if tokens[: len(target)] != target:
            return 1000
        extra = tokens[len(target) :]
        if len(extra) > 2 or any(
            t
            not in {
                "cup",
                "mug",
                "beans",
                "texture",
                "close",
                "up",
                "macro",
                "detail",
                "portrait",
                "landscape",
            }
            and not t.isdigit()
            for t in extra
        ):
            return 1000
        return len(extra)

    for hit in sorted(hits[:15], key=rank):
        if (
            not isinstance(hit, dict)
            or hit.get("license") not in ("cc0", "pdm")
            or hit.get("mature") is not False
        ):
            continue
        if rank(hit) == 1000:
            continue
        uri = hit.get("url")
        if not isinstance(uri, str) or uri in used:
            continue
        try:
            tries += 1
            data = fetch(uri, 8_000_000)
            im = picture(data)
        except (OSError, ValueError, Image.DecompressionBombError, SyntaxError):
            if tries >= 3:
                break
            continue
        digest = hashlib.sha256(data).hexdigest()
        if digest in used:
            continue
        path = work / (digest[:20] + ".jpg")
        im.save(path, quality=94)
        return dict(
            src=str(path.resolve()),
            origin="openverse",
            query=query,
            sha256=digest,
            **{
                k: hit.get(k)
                for k in (
                    "url",
                    "foreign_landing_url",
                    "license",
                    "license_url",
                    "creator",
                    "title",
                )
            },
        )
    return None
