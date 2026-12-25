"""Bounded public image search. Only a public object query leaves the computer."""

import hashlib
import io
import json
import os
import re
import urllib.parse as url
import urllib.request as http
from pathlib import Path
from PIL import Image, ImageOps

HOSTS = {
    "api.openverse.org",
    "live.staticflickr.com",
    "commons.wikimedia.org",
    "thumb.wikimedia.org",
    "upload.wikimedia.org",
    "images-assets.nasa.gov",
    "images.metmuseum.org",
    "api.pexels.com",
    "images.pexels.com",
    "pixabay.com",
    "cdn.pixabay.com",
}
AGENT = "Nyuwanlex/3.1 (https://github.com/destadrns/nyuwan-motion)"
PROVIDERS = ("openverse", "wikimedia", "pexels", "pixabay")
_OPEN_LIC = re.compile(r"^(cc0|public domain|pd\b|pd-|cc[- ]by(?:[- ]sa)?(?:\s*\d|\s*$))", re.I)


class NoRedirect(http.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def fetch(uri, limit, headers=None):
    parts = url.urlsplit(uri)
    if parts.scheme != "https" or parts.netloc not in HOSTS:
        raise ValueError("Unsupported asset host")
    hdrs = {"User-Agent": AGENT, **(headers or {})}
    with http.build_opener(NoRedirect).open(
        http.Request(uri, headers=hdrs), timeout=8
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


def _download_candidate(uri, work, used, meta):
    data = fetch(uri, 8_000_000)
    im = picture(data)
    digest = hashlib.sha256(data).hexdigest()
    if digest in used:
        return None
    work = Path(work)
    work.mkdir(parents=True, exist_ok=True)
    path = work / (digest[:20] + ".jpg")
    im.save(path, quality=94)
    return dict(src=str(path.resolve()), sha256=digest, **meta)


def _is_open_license(text):
    clean = str(text or "").strip()
    if not clean or re.search(r"\b(nc|nd|non[- ]?commercial|no[- ]?deriv)\b", clean, re.I):
        return False
    return bool(_OPEN_LIC.match(clean))


def _from_openverse(query, work, used):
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
            or rank(hit) == 1000
        ):
            continue
        uri = hit.get("url")
        if not isinstance(uri, str) or uri in used:
            continue
        try:
            tries += 1
            asset = _download_candidate(
                uri,
                work,
                used,
                dict(
                    origin="openverse",
                    query=query,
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
                ),
            )
            if asset:
                return asset
        except (OSError, ValueError, Image.DecompressionBombError, SyntaxError):
            if tries >= 3:
                break
    return None


def _from_wikimedia(query, work, used):
    endpoint = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrnamespace=6&gsrsearch={url.quote(query)}&gsrlimit=12"
        "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1400&format=json"
    )
    try:
        pages = list((json.loads(fetch(endpoint, 600000)).get("query") or {}).get("pages", {}).values())
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None
    target = set(query.split())
    scored = []
    for p in pages:
        if not isinstance(p, dict):
            continue
        ii = (p.get("imageinfo") or [{}])[0]
        if ii.get("mime") not in ("image/jpeg", "image/png", "image/webp"):
            continue
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        if not _is_open_license(lic):
            continue
        title = str(p.get("title", "")).removeprefix("File:")
        toks = set(re.findall(r"[a-z0-9]+", title.casefold()))
        overlap = len(target & toks)
        if not overlap:
            continue
        if (toks & {"logo", "icon"}) and not (target & {"logo", "icon"}):
            continue
        uri = ii.get("thumburl") or ii.get("url")
        if not isinstance(uri, str) or uri in used:
            continue
        scored.append((-overlap, len(toks), uri, title, lic, ii, meta))
    tries = 0
    for _, _, uri, title, lic, ii, meta in sorted(scored, key=lambda x: (x[0], x[1])):
        try:
            tries += 1
            asset = _download_candidate(
                uri,
                work,
                used,
                dict(
                    origin="wikimedia",
                    query=query,
                    url=uri,
                    foreign_landing_url=ii.get("descriptionurl"),
                    license=lic,
                    license_url=(meta.get("LicenseUrl") or {}).get("value"),
                    creator=re.sub(r"<[^>]+>", "", str((meta.get("Artist") or {}).get("value", ""))).strip() or None,
                    title=title,
                ),
            )
            if asset:
                return asset
        except (OSError, ValueError, Image.DecompressionBombError, SyntaxError):
            if tries >= 3:
                break
    return None


def _from_pexels(query, work, used):
    key = os.environ.get("PEXELS_API_KEY", "").strip()
    if not key:
        return None
    endpoint = f"https://api.pexels.com/v1/search?query={url.quote(query)}&orientation=portrait&per_page=8"
    try:
        photos = json.loads(fetch(endpoint, 600000, headers={"Authorization": key})).get("photos", [])
        if not isinstance(photos, list):
            return None
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None
    tries = 0
    for p in photos:
        if not isinstance(p, dict):
            continue
        src = p.get("src") or {}
        uri = src.get("large2x") or src.get("large")
        if not isinstance(uri, str) or uri in used:
            continue
        try:
            tries += 1
            asset = _download_candidate(
                uri,
                work,
                used,
                dict(
                    origin="pexels",
                    query=query,
                    url=uri,
                    foreign_landing_url=p.get("url"),
                    license="pexels-license",
                    license_url="https://www.pexels.com/license/",
                    creator=p.get("photographer"),
                    title=p.get("alt") or query,
                ),
            )
            if asset:
                return asset
        except (OSError, ValueError, Image.DecompressionBombError, SyntaxError):
            if tries >= 3:
                break
    return None


def _from_pixabay(query, work, used):
    key = os.environ.get("PIXABAY_API_KEY", "").strip()
    if not key:
        return None
    endpoint = (
        f"https://pixabay.com/api/?key={url.quote(key)}&q={url.quote(query)}"
        "&image_type=photo&orientation=vertical&safesearch=true&per_page=8"
    )
    try:
        hits = json.loads(fetch(endpoint, 600000)).get("hits", [])
        if not isinstance(hits, list):
            return None
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None
    tries = 0
    for hit in hits:
        if not isinstance(hit, dict):
            continue
        uri = hit.get("largeImageURL")
        if not isinstance(uri, str) or uri in used:
            continue
        try:
            tries += 1
            asset = _download_candidate(
                uri,
                work,
                used,
                dict(
                    origin="pixabay",
                    query=query,
                    url=uri,
                    foreign_landing_url=hit.get("pageURL"),
                    license="pixabay-license",
                    license_url="https://pixabay.com/service/license-summary/",
                    creator=hit.get("user"),
                    title=hit.get("tags") or query,
                ),
            )
            if asset:
                return asset
        except (OSError, ValueError, Image.DecompressionBombError, SyntaxError):
            if tries >= 3:
                break
    return None


_SEARCHERS = {
    "openverse": _from_openverse,
    "wikimedia": _from_wikimedia,
    "pexels": _from_pexels,
    "pixabay": _from_pixabay,
}


def find_public(query, work, used, providers=PROVIDERS):
    """Search public image providers in order: Openverse, Wikimedia Commons, Pexels, Pixabay."""
    if not re.fullmatch(r"[a-z0-9][a-z0-9 -]{1,63}", query):
        raise ValueError("Use a short public English object query")
    for name in providers:
        fn = _SEARCHERS.get(name)
        if not fn:
            continue
        asset = fn(query, work, used)
        if asset:
            return asset
    return None
