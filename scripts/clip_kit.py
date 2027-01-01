"""One set of steps for every Remotion podcast batch, instead of scripts rewritten per project.

python scripts/clip_kit.py <step> <video-id> [clip ...]

  cut       snap cuts to silence, join them, crop to 9:16 on the speaker, draw one picture per shot
  smoke     list the hands in each clip, or take out the cigarettes named in clips.json
  captions  time caps.txt on the voice, listen a second time and compare (drafts caps.txt when a clip is missing from it)
  preview   type-check, bundle, render stills and contact sheets, find text under the app buttons or over the opening face
  render    encode two clips at a time, then run finish
  finish    music, loudness, bleeps, caption check and pictures of every transition and the ending

projects/<id>/clips.json:
  {"parkir": {"cuts": [[2810.2, 2847.9], [2854.5, 2881.8]], "teaser": [2868.0, 2869.6],
              "smoke": {"hands": [1, 3], "marks": [[26.3, 217, 1657, 262, 1687]]},
              "music": {"track": "bgm_comedy_banter", "quiet": [[31.2, 33.0]], "start": 12.5}}}
teaser plays first and repeats a later moment. Before render, smoke must be present, as {} when nobody smokes, and
music, as null for a clip without it. quiet lists seconds in the clip where the music stops; start is optional, without it the music avoids rests in the track.
"""
import argparse
import json
import os
import re
import shutil
import subprocess as sp
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2 as cv
import numpy as np

import music_bed

ROOT = Path(__file__).resolve().parents[1]
FPS = 30
RAIL = (888, 860, 1080, 1560)  # like, comment and share buttons of TikTok, Reels and Shorts on a 1080x1920 picture
YUNET = ROOT / "bin" / "models" / "face_detection_yunet_2023mar.onnx"
os.environ["PATH"] = f"{ROOT / 'bin'}{os.pathsep}{os.environ['PATH']}"
os.environ.setdefault("PYTHONUTF8", "1")


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8-sig"))


def write(path, data):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def run(*args, log=None):
    done = sp.run([str(a) for a in args], cwd=ROOT, stdout=sp.PIPE, stderr=sp.STDOUT, text=True, encoding="utf-8", errors="replace")
    if log:
        Path(log).write_text(done.stdout, encoding="utf-8")
    if done.returncode:
        raise OSError(f"{Path(str(args[0])).stem} {args[1] if len(args) > 1 else ''} failed:\n{done.stdout[-1500:]}")
    return done.stdout


def script(name, *args, **kw):
    return run(sys.executable, ROOT / "scripts" / name, *args, **kw)


def npx(*args, **kw):
    return run(shutil.which("npx"), *args, **kw)


def sound(media, start=None, length=None):
    at = [] if start is None else ["-ss", f"{max(0, start):.3f}", "-t", f"{length:.3f}"]
    raw = sp.run(["ffmpeg", "-nostdin", "-v", "error", *at, "-i", str(media), "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                 stdout=sp.PIPE, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def tiles(images, path, wide):
    images += [np.zeros_like(images[0])] * (-len(images) % wide)
    cv.imwrite(str(path), cv.vconcat([cv.hconcat(images[i:i + wide]) for i in range(0, len(images), wide)]))


def pictures(video, numbers):
    reader = cv.VideoCapture(str(video))
    for n in numbers:
        reader.set(cv.CAP_PROP_POS_FRAMES, n)
        ok, image = reader.read()
        if not ok:
            raise ValueError(f"{Path(video).name} has no frame {n}")
        yield image


def frames(video, numbers, size):
    out = []
    for n, image in zip(numbers, pictures(video, numbers)):
        image = cv.resize(image, size, interpolation=cv.INTER_AREA)
        cv.putText(image, f"{n / FPS:.2f}", (4, 18), 0, 0.55, (0, 255, 255), 2)
        out.append(image)
    return out


def face_in(image):
    """Box of the largest clear face on a 1080x1920 picture, or None."""
    small = cv.resize(image, (288, 512), interpolation=cv.INTER_AREA)
    faces = cv.FaceDetectorYN.create(str(YUNET), "", (288, 512), 0.7, 0.3, 10).detect(small)[1]
    x, y, w, h = max(faces, key=lambda f: f[2])[:4] * 3.75 if faces is not None else (0, 0, 0, 0)
    return (float(x), float(y), float(x + w), float(y + h)) if w > 150 else None


def shared(a, b):
    """Width and height that two boxes have in common."""
    return max(0, min(a[2], b[2]) - max(a[0], b[0])), max(0, min(a[3], b[3]) - max(a[1], b[1]))


def covered(texts, box, most):
    """Words whose boxes reach further into box than most pixels, both ways."""
    return " ".join(t["text"] for t in texts if min(shared(t["box"], box)) > most)


def plain(rows):
    """Captions in the form caption_check compares."""
    out = [dict(text=" ".join(w["text"] for w in r["words"]), times=[w["at"] for w in r["words"]], end=r["end"], spoken=r["spoken"]) for r in rows]
    for r in out:
        if r["spoken"] == r["text"]:
            del r["spoken"]
    return out


def second_look(rows, again, first):
    """Move lines that trail the second hearing, unless the first hearing disagrees. Returns what still needs an ear."""
    from caption_check import blocking, check, retime, tell

    moved, _ = retime(plain(rows), again)
    if len(blocking(check(moved, first))) <= len(blocking(check(plain(rows), first))):
        for i, (row, new) in enumerate(zip(rows, moved)):
            if new["times"] != [w["at"] for w in row["words"]]:
                for word, t in zip(row["words"], new["times"]):
                    word["at"] = round(t, 2)
                row["start"] = round(max(new["times"][0] - 0.06, moved[i - 1]["times"][-1] + 0.05 if i else 0), 2)
            row["end"] = round(new["end"], 2)
        for a, b in zip(rows, rows[1:]):
            a["end"] = min(a["end"], b["start"])
    return [tell(x) for x in blocking(check(plain(rows), again))]


def quiet(source, t):
    """Quietest 40 ms within a quarter second of t, preferring the middle."""
    x = sound(source, t - 0.25, 0.5)
    e = np.array([np.sqrt(np.mean(np.square(x[i:i + 640]))) for i in range(0, len(x) - 640, 80)])
    if not len(e):
        raise ValueError(f"No audio at {t}s in {source}")
    i = int(np.argmin(e * (1 + 0.6 * abs(np.arange(len(e)) / len(e) - 0.5))))
    return max(0, t - 0.25) + (i * 80 + 320) / 16000


def spans(source, cuts):
    """Cuts on silence. Each length is a whole number of frames, so picture and sound stay together."""
    out = []
    for a, b in cuts:
        if not 0 <= a < b:
            raise ValueError(f"Cut {a}..{b} runs backwards")
        a, b = quiet(source, a), quiet(source, b)
        a = round(a * FPS) / FPS
        out.append([round(a, 3), round(a + round((b - a) * FPS) / FPS, 3)])
    return out


def seconds(segments):
    return sum(round((b - a) * FPS) for a, b in segments) / FPS


def sequences(batch, key):
    """(start, length) of every timed layer inside the composition that plays this clip."""
    at = batch.find(f'src="{key}"')
    if at < 0:
        raise ValueError(f'Batch.tsx has no <A.Base src="{key}">')
    body = batch[at:]
    body = body[:body.index("</A.Base>")]
    return [(float(a), float(d)) for a, d in re.findall(r"from=\{fAt\(([\d.]+)\)\} durationInFrames=\{fAt\(([\d.]+)\)\}", body)]


class Project:
    def __init__(self, video, only):
        self.id, self.dir = video, ROOT / "projects" / video
        self.work, self.cut = self.dir / "render-work", self.dir / "render-work" / "cut"
        self.source = ROOT / "raw" / video / "source.mp4"
        self.clips = read(self.dir / "clips.json")
        unknown = set(only) - self.clips.keys()
        if unknown:
            raise ValueError(f"Not in clips.json: {', '.join(sorted(unknown))}")
        self.keys = only or list(self.clips)
        self.cut.mkdir(parents=True, exist_ok=True)

    def each(self, job, at_once=2):
        with ThreadPoolExecutor(at_once) as pool:
            return list(pool.map(job, self.keys))

    def segments(self, key):
        return read(self.cut / f"{key}-seg.json")

    def vertical(self, key):
        return self.cut / f"{key}-916.mp4"

    # cut ------------------------------------------------------------------
    def do_cut(self, key):
        clip = self.clips[key]
        segments = spans(self.source, ([clip["teaser"]] if clip.get("teaser") else []) + clip["cuts"])
        inputs, graph = [], ""
        for i, (a, b) in enumerate(segments):
            d = b - a
            inputs += ["-ss", a, "-t", f"{d + 0.1:.3f}", "-i", self.source]
            graph += (f"[{i}:v]fps={FPS},trim=end_frame={round(d * FPS)},setpts=PTS-STARTPTS[v{i}];"
                      f"[{i}:a]atrim=end={d:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={d - 0.02:.3f}:d=0.02[a{i}];")
        graph += "".join(f"[v{i}][a{i}]" for i in range(len(segments))) + f"concat=n={len(segments)}:v=1:a=1[v][a]"
        flat = self.cut / f"{key}.mp4"
        run("ffmpeg", "-nostdin", "-v", "error", "-y", *inputs, "-filter_complex", graph, "-map", "[v]", "-map", "[a]", "-c:v", "libx264",
            "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", flat)
        for old in (f"{key}-916-smoke.mp4", f"{key}-hands.json"):
            (self.cut / old).unlink(missing_ok=True)
        script("media_prep.py", "smart-crop", flat, self.vertical(key), "--stride", 3, "--no-motion-blur",
               "--track-json", self.cut / f"{key}-track.json", log=self.cut / f"{key}.log")
        write(self.cut / f"{key}-seg.json", segments)
        track = read(self.cut / f"{key}-track.json")
        if track["frames"] != round(seconds(segments) * FPS):
            raise ValueError(f"{key}: {track['frames']} frames, expected {round(seconds(segments) * FPS)}")
        edges = [0, *sorted({*track["cuts"], *track.get("speakerCuts", [])}), track["frames"]]
        tiles(frames(self.vertical(key), [a + min(12, (b - a) // 2) for a, b in zip(edges, edges[1:]) if b - a >= 4], (150, 267)),
              self.work / f"shots-{key}.jpg", 13)
        return f"{key}: {seconds(segments):.2f}s {segments}"

    # smoke ----------------------------------------------------------------
    def do_smoke(self, key):
        """The untouched crop is kept as -916-smoke.mp4, so choosing other hands starts from a clean picture."""
        clear, hands = self.cut / f"{key}-916-smoke.mp4", self.cut / f"{key}-hands.json"
        picture = clear if clear.exists() else self.vertical(key)
        if not hands.exists() or read(hands).get("version") != 2:
            script("smoke_censor.py", "scan", picture, hands, self.work / f"hands-{key}.jpg", "--cuts", self.cut / f"{key}-track.json")
        choice = self.clips[key].get("smoke")
        if choice is None:
            return f"{key}: look at render-work/hands-{key}.jpg, then write \"smoke\" in clips.json"
        if not any(choice.get(k) for k in ("hands", "marks", "add")):
            if clear.exists():
                clear.replace(self.vertical(key))
            return f"{key}: no cigarette"
        if not clear.exists():
            self.vertical(key).replace(clear)
        part = self.cut / f"{key}-part.mp4"
        script("smoke_censor.py", "apply", clear, part, hands, "--hands", *choice.get("hands", []),
               *(x for k in ("marks", "add") for x in (f"--{k}", *(",".join(map(str, p)) for p in choice.get(k, [])))))
        part.replace(self.vertical(key))
        done = {int(f): shapes for f, shapes in read(part.with_suffix(".json")).items()}
        data = read(hands)
        seen, edges = sorted(done), [0, *data["cuts"], data["frames"]]
        if not seen:
            raise ValueError(f"{key}: no cigarette found at those hands or marks")
        # the last rows show moments left alone in the same shots, wider and labelled in red
        shots = [(a, b) for a, b in zip(edges, edges[1:]) if any(a <= f < b for f in seen)]
        left = [f for a, b in shots for f in range(a, b) if f not in done]
        views = []
        for group, half, color, most in ((seen, 150, (0, 255, 255), 40), (left, 300, (0, 0, 255), 24)):
            pick = sorted({group[round(i)] for i in np.linspace(0, len(group) - 1, min(most, len(group)))})
            for n, image in zip(pick, pictures(self.vertical(key), pick)):
                x, y = done[min(seen, key=lambda f: abs(f - n))][0][:2]
                x, y = int(np.clip(x - half, 0, 1080 - 2 * half)), int(np.clip(y - half, 0, 1920 - 2 * half))
                view = cv.resize(image[y:y + 2 * half, x:x + 2 * half], (300, 300), interpolation=cv.INTER_AREA)
                cv.putText(view, f"{n / data['fps']:.1f}", (8, 290), 0, 0.8, color, 2)
                views.append(view)
            views += [np.zeros((300, 300, 3), np.uint8)] * (-len(views) % 8)
        tiles(views, self.work / f"smoke-{key}.jpg", 8)
        return f"{key}: {len(done)} frames cleaned, check render-work/smoke-{key}.jpg"

    # captions -------------------------------------------------------------
    def captions(self):
        sys.path.insert(0, str(ROOT / "scripts"))
        import caption_build
        import censor
        from caption_check import listen

        text, out = self.dir / "caps.txt", self.dir / "data" / "captions.json"
        written = caption_build.parse(text.read_text(encoding="utf-8")) if text.is_file() else {}
        done = read(out) if out.is_file() else {}
        platform = ROOT / "raw" / self.id / "words-yt.json"
        platform = read(platform) if platform.is_file() else []
        for key in self.keys:
            flat = self.cut / f"{key}.mp4"
            heard, again = (listen(flat, lang, cache=self.cut) for lang in (self.clips[key].get("lang", "auto"), "auto"))
            if key not in written:
                with text.open("a", encoding="utf-8") as f:
                    f.write(f"== {key}\n" + "\n".join(caption_build.draft(heard)) + "\n")
                print(f"{key}: drafted in {text.relative_to(ROOT)}. Correct the words, then run captions again.")
                continue
            second, before = [], 0.0
            for a, b in self.segments(key):
                second += [(w, before + t - a) for t, w in platform if a - 0.05 <= t < b and not w.startswith("[")]
                before += b - a
            rows, notes = caption_build.build(written[key], heard, second, sound(flat), seconds(self.segments(key)))
            notes += second_look(rows, again, heard)
            censor.mask_rows(rows)
            done[key] = rows
            print(f"{key}: {len(rows)} lines, {len(notes)} to check by ear")
            for note in notes:
                print("  ", note)
        write(out, done)

    # preview --------------------------------------------------------------
    def stage(self):
        """Hard links, so the bundle copies only this podcast and no extra disk space is used."""
        pub = self.work / "pub"
        wanted = {f"{d}/{p.relative_to(ROOT / 'public' / d).as_posix()}": p for d in ("fonts", "sfx/real")
                  for p in (ROOT / "public" / d).rglob("*") if p.is_file()}
        media = ROOT / "public" / "media" / self.id
        wanted |= {f"media/{self.id}/{p.relative_to(media).as_posix()}": p for p in media.rglob("*") if p.is_file()}
        wanted |= {f"media/{self.id}/{k}.mp4": self.vertical(k) for k in self.clips if self.vertical(k).exists()}
        for name, origin in wanted.items():
            target = pub / name
            if target.exists() and target.samefile(origin):
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            target.unlink(missing_ok=True)
            try:
                os.link(origin, target)
            except OSError:
                shutil.copyfile(origin, target)
        return pub

    def bundle(self):
        pub = self.stage()
        with ThreadPoolExecutor(2) as pool:
            types = pool.submit(npx, "tsc", "--noEmit", "-p", self.dir)
            pool.submit(npx, "remotion", "bundle", self.dir / "Batch.tsx", f"--out-dir={self.work / 'bundle'}", f"--public-dir={pub}").result()
            types.result()

    def do_stills(self, key):
        times = {0.0, 2.0}
        for a, d in sequences((self.dir / "Batch.tsx").read_text(encoding="utf-8"), key):
            times |= {round(a + d * q, 2) for q in ((0.3, 0.62, 0.93) if d > 2.6 else (0.45, 0.9))} if a else {0.5, round(d - 0.4, 2)}
        folder = self.work / "st"
        for old in folder.glob(f"{key}-*.jpg"):
            old.unlink()
        last = round(seconds(self.segments(key)) * FPS) - 2
        jobs = [dict(composition=key, frame=min(last, round(t * FPS)), output=str(folder / f"{key}-{i:02d}.jpg")) for i, t in enumerate(sorted(times))]
        write(self.work / f"jobs-{key}.json", jobs)
        run("node", "scripts/fast_stills.mjs", self.work / "bundle", self.work / f"jobs-{key}.json", f"--text={self.work / f'text-{key}.json'}")
        tiles([cv.resize(cv.imread(j["output"]), (306, 544), interpolation=cv.INTER_AREA) for j in jobs], self.work / f"sheet-{key}.jpg", 6)
        notes, hidden, texts = [], {}, read(self.work / f"text-{key}.json")
        for job in jobs:
            t, shown = job["frame"] / FPS, texts[job["output"]]
            under = covered(shown, RAIL, 16)
            if under and job["frame"] < last - 10:  # LoopClose slides everything past the buttons
                hidden.setdefault(under, []).append(f"{t:.2f}s")
            if t > 4:
                continue
            face = face_in(cv.imread(job["output"]))
            over = face and covered(shown, face, 0.12 * (face[3] - face[1]))
            if over:
                notes.append(f"{t:.2f}s the title covers the face: {over}")
            elif not t and not face:
                notes.append("the first picture shows no clear face: it is the cover, so start the cut on another frame or move the title")
        notes += [f"the like and share buttons cover: {words} ({', '.join(times)})" for words, times in hidden.items()]
        return "\n  ".join([f"{key}: render-work/sheet-{key}.jpg", *notes])

    # render ---------------------------------------------------------------
    def stale(self, key):
        """Files changed after the last preview. A render would still show the old ones."""
        made = self.work / "bundle" / "index.html"
        used = [self.vertical(key), self.dir / "data" / "captions.json", *self.dir.glob("*.tsx"),
                *(ROOT / "src").rglob("*.ts*"), *(ROOT / "public" / "media" / self.id).glob("*.*")]
        return [p.name for p in used if not made.exists() or p.exists() and p.stat().st_mtime > made.stat().st_mtime]

    def do_render(self, key):
        raw = self.work / "raw" / f"{key}.mp4"
        raw.parent.mkdir(exist_ok=True)
        npx("remotion", "render", self.work / "bundle", key, raw, "--concurrency=3", "--color-space=bt709",
            "--offthreadvideo-video-threads=4", "--log=error")
        return f"{key}: encoded"

    def do_finish(self, key, folder):
        from caption_check import blocking, check, listen, tell

        raw, out, loud = self.work / "raw" / f"{key}.mp4", folder / f"{key}.mp4", self.work / "raw" / f"{key}-loud.mp4"
        level, audio, notes = "loudnorm=I=-14:TP=-1.5:LRA=11", raw, []
        music = self.clips[key].get("music")
        if music:
            audio = self.work / "raw" / f"{key}-mix.wav"
            under, rest = music_bed.mix(raw, audio, music["track"], music.get("quiet", ()), music.get("start"))
            notes.append(f"music {under:.0f} dB under the voice")
            if rest >= music_bed.REST:
                notes.append(f"the music pauses for {rest:.1f}s by itself: remove start, or take another track")
        seen = run("ffmpeg", "-nostdin", "-hide_banner", "-i", audio, "-af", f"{level}:print_format=json", "-vn", "-f", "null", "-")
        m = json.loads(seen[seen.rindex("{"):seen.rindex("}") + 1])
        run("ffmpeg", "-nostdin", "-y", "-v", "error", "-i", raw, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af",
            f"{level}:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}", "-ar", "48000", "-c:a", "aac", "-b:a", "320k",
            "-movflags", "+faststart", loud)
        captions = self.dir / "data" / "captions.json"
        bleeps = script("censor.py", captions, "--clip", key, "--audio", loud, out).strip()
        loud.unlink()
        if audio != raw:
            audio.unlink()
        rows = plain(read(captions)[key])
        write(self.work / f"{key}-rows.json", rows)
        wrong = blocking(check(rows, listen(out)))
        # Laughter and music make one line sound different each time. It counts when the cut without music says so too.
        before = {x["at"] for x in blocking(check(rows, listen(self.cut / f"{key}.mp4", cache=self.cut)))} if wrong else set()
        told = [f"{tell(x)}{'' if x['at'] in before else ' (fine in the cut without music)'}" for x in wrong]
        told.append(f"{len(rows)} rows, {len(wrong)} to check")
        end = int(cv.VideoCapture(str(out)).get(cv.CAP_PROP_FRAME_COUNT))
        first, last = (cv.resize(p, (54, 96), interpolation=cv.INTER_AREA).astype(float) for p in pictures(out, (0, end - 1)))
        if abs(first - last).mean() > 8:
            notes.append("the last picture differs from the first: wrap the clip in LoopClose")
        said = np.flatnonzero(music_bed.talking(music_bed.level(music_bed.decode(raw))))
        rest = end / FPS - (said[-1] + 1) / 50 if len(said) else 0
        if rest > 1.2:
            notes.append(f"{rest:.1f}s without a voice at the end: cut it shorter")
        times = {0, (end - 45) / FPS, (end - 2) / FPS}
        for a, d in sequences((self.dir / "Batch.tsx").read_text(encoding="utf-8"), key):
            times |= {a + 0.1, a + d / 2, a + d - 0.12, a + d + 0.07}
        tiles(frames(out, sorted({min(end - 1, round(t * FPS)) for t in times}), (176, 313)), self.work / f"rev-{key}.jpg", 11)
        return f"{key}: {bleeps}\n{'; '.join(notes)}\n" + "\n".join(told)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("step", choices=["cut", "smoke", "captions", "preview", "render", "finish"])
    p.add_argument("video")
    p.add_argument("clip", nargs="*")
    p.add_argument("--run", default="final-01", help="folder inside render-work for the finished MP4s")
    a = p.parse_args()
    work = Project(a.video, a.clip)
    folder = work.work / a.run
    if a.step == "captions":
        work.captions()
        return
    if a.step == "preview":
        work.bundle()
        print(*work.each(work.do_stills, 1), sep="\n")  # fast_stills already draws three at once
        return
    if a.step == "render":
        for choice in ("smoke", "music"):
            undecided = [k for k in work.keys if choice not in work.clips[k]]
            if undecided:
                p.error(f"Record the {choice} choice in clips.json first: {', '.join(undecided)}")
        changed = sorted({name for k in work.keys for name in work.stale(k)})
        if changed:
            p.error(f"Run preview again and look at it, these changed since: {', '.join(changed[:6])}")
        tracks = {}
        for k, clip in work.clips.items():
            tracks.setdefault((clip["music"] or {}).get("track") if "music" in clip else None, []).append(k)
        for track, same in tracks.items():
            if track and len(same) > 1:
                print(f"{track} plays in {', '.join(same)}: give each clip its own track")
        print(*work.each(work.do_render), sep="\n")
    if a.step in ("render", "finish"):
        folder.mkdir(exist_ok=True)
        print(*work.each(lambda k: work.do_finish(k, folder)), sep="\n\n")
        return
    print(*work.each(work.do_cut if a.step == "cut" else work.do_smoke), sep="\n")


if __name__ == "__main__":
    main()
