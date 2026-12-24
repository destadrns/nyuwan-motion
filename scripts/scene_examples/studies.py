"""Trusted renderers for explicit story decisions, never guessed from a noun."""

from functools import partial
from inspect import signature
from pathlib import Path
from scene_studio import film, font
from scene_examples import editorial, physical, tabletop

PAINTERS = {
    **tabletop.PAINTERS,
    "divergence": editorial.divergence,
    "branches": editorial.branches,
    "dial": editorial.dial,
    "aperture": editorial.aperture,
    "tailoring": editorial.tailoring,
    "commute": editorial.commute,
    "morning": physical.morning,
    "road": physical.road,
}


def paint(study):
    if not isinstance(study, dict) or not isinstance(study.get("name"), str):
        raise ValueError("Choose a named study")
    key = study["name"]
    if key not in PAINTERS:
        raise ValueError("Unknown study. Author an original video when none fit.")
    options = {k: v for k, v in study.items() if k != "name"}
    try:
        signature(PAINTERS[key]).bind(0, 0, **options)
    except TypeError as error:
        raise ValueError(f"Invalid {key} options: {error}") from error
    for field, value in options.items():
        if field in ("start", "end"):
            if type(value) is not int or not 0 <= value <= 23:
                raise ValueError("Use whole hours 0..23")
        elif field in ("turn", "settle", "second"):
            if type(value) not in (int, float) or not 0 < value < 1:
                raise ValueError("Use a fractional cue inside the scene")
        elif not isinstance(value, str) or not value.strip() or len(value) > 32:
            raise ValueError("Use short study labels")
        else:
            size, family, width = {
                "sign": (85, "display", 265),
                "word": (145, "book", 490),
                "phrase": (78, "book", 570),
                "origin": (63, "book", 395) if key == "commute" else (78, "book", 865),
            }.get(field, (56, "sans", 430))
            if (
                len(value.splitlines()) != 1
                or font(size, family).getlength(value) > width
            ):
                raise ValueError(f"Shorten {field} to fit the scene")
    if key == "dial" and (
        options.get("settle", 0.78) <= options.get("turn", 0.39)
        or options["end"] <= options["start"]
    ):
        raise ValueError("Order the spoken time range and cues")
    return partial(PAINTERS[key], **options)


def materialize(scenes, work):
    result = []
    for i, event in enumerate(scenes):
        if "study" in event:
            if event["effect"] != "video" or "src" in event:
                raise ValueError("A study generates its own video source")
            duration = event["end"] - event["start"]
            if not 0.3 <= duration <= 30:
                raise ValueError("Use a study between 0.3 and 30 seconds")
            path = Path(work).resolve() / f"study-{i}.mp4"
            film(path, duration, paint(event["study"]))
            event = dict(event, src=str(path), playback="complete")
        result.append(event)
    return result


def composite(source, insert, mode, u):
    """Keep live action above an insert, or return through its opening iris."""
    import numpy as np
    from scene_studio import smooth

    h, w = source.shape[:2]
    y, x = np.ogrid[:h, :w]
    if mode == "lower":
        # Keep texture and movement behind the ink. Never tint the eyes.
        shift = round(h * 0.105)
        insert = np.concatenate((source[:shift], insert[: h - shift]))
        field = np.clip((y.astype("f") / h - 0.31) / 0.30, 0, 1)
        field = field * field * (3 - 2 * field)
        ink = np.clip((insert.max(axis=2).astype("f") - 76) / 85, 0, 1)
        ink[: round(h * 0.38)] = 0
        alpha = np.maximum(0.79 * field, ink)
    elif mode == "iris":
        radius = smooth((u - 0.61) / 0.36) * 1.5
        alpha = np.clip(
            (np.hypot((x - w * 0.5) / w, (y - h * 0.414) / w) - radius) * 15, 0, 1
        ).astype("f")
        if radius == 0:
            return insert
    else:
        raise ValueError("Choose lower or iris for compositing a video")
    alpha = (alpha * alpha * (3 - 2 * alpha))[:, :, None]
    return (alpha * insert + (1 - alpha) * source).astype("uint8")
