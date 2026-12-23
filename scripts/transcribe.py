"""Stabilized word-level transcription, forced script alignment, optional speaker diarization, and ASS phrase export.

Stack: stable-ts + faster-whisper (CUDA float16 on RTX 4060) + optional pyannote.audio + pysubs2.
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _register_cuda_dlls() -> None:
    if sys.platform != "win32":
        return
    candidates = [ROOT / "bin" / "whisper-cpp" / "Release"]
    try:
        import torch  # type: ignore

        candidates.insert(0, Path(torch.__file__).parent / "lib")
    except Exception:
        pass
    for d in candidates:
        if d.is_dir():
            os.add_dll_directory(str(d))
            os.environ["PATH"] = str(d) + os.pathsep + os.environ.get("PATH", "")


_register_cuda_dlls()


def cuda_ready() -> bool:
    """A visible GPU is not enough: without cuBLAS the model loads, then crashes on the first segment."""
    import ctranslate2  # type: ignore

    if ctranslate2.get_cuda_device_count() == 0:
        return False
    if sys.platform != "win32":
        return True
    import ctypes

    try:
        ctypes.WinDLL("cublas64_12.dll")
    except OSError:
        print("GPU found but cublas64_12.dll is missing. Transcribing on the CPU.", file=sys.stderr)
        return False
    return True


def probe_duration(path: str) -> float:
    try:
        import av  # type: ignore

        with av.open(Path(path)) as inp:
            if inp.duration:
                return float(inp.duration / av.time_base)
    except Exception:
        pass
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", path,
    ], text=True).strip()
    return float(out)


def align_script_proportional(text: str, duration: float, offset: float = 0.15) -> list[dict]:
    words = [w for w in text.strip().split() if w]
    if not words:
        return []
    usable = max(0.5, duration - offset * 2)
    weights = [max(2, len(w)) for w in words]
    total_w = sum(weights)
    cursor = offset
    tokens = []
    for w, wt in zip(words, weights):
        span = usable * (wt / total_w)
        tokens.append({"word": w, "startSec": round(cursor, 3), "endSec": round(cursor + span, 3)})
        cursor += span
    return tokens


def group_phrases(tokens: list[dict], max_words: int = 4) -> list[dict]:
    phrases = []
    for i in range(0, len(tokens), max_words):
        chunk = tokens[i : i + max_words]
        setup = " ".join(t["word"] for t in chunk[:-1]) if len(chunk) > 1 else ""
        highlight = chunk[-1]["word"]
        phrases.append({
            "startSec": chunk[0]["startSec"],
            "endSec": chunk[-1]["endSec"],
            "setup": setup,
            "highlight": highlight,
            "words": chunk,
        })
    return phrases


def load_audio_16k(media_path: str):
    """Decode any audio/video to 16kHz mono float32 ndarray via PyAV (avoids faster-whisper + PyAV 19 metadata_errors bug)."""
    import av  # type: ignore
    import numpy as np  # type: ignore

    chunks = []
    resampler = av.AudioResampler(format="fltp", layout="mono", rate=16000)
    with av.open(Path(media_path)) as inp:
        for frame in inp.decode(audio=0):
            for out_f in resampler.resample(frame):
                chunks.append(out_f.to_ndarray())
        for out_f in resampler.resample(None):
            chunks.append(out_f.to_ndarray())
    return np.concatenate(chunks, axis=1).squeeze(0).astype(np.float32)


def run_diarization(media_path: str, hf_token: str, min_speakers: int | None, max_speakers: int | None) -> list[dict]:
    """Run pyannote.audio using in-memory PyAV waveform (bypasses Windows torchcodec DLL failures)."""
    import torch  # type: ignore
    from pyannote.audio import Pipeline  # type: ignore
    from pyannote.core import Annotation  # type: ignore

    os.environ["PYANNOTE_METRICS_ENABLED"] = "0"

    waveform = torch.from_numpy(load_audio_16k(media_path)).unsqueeze(0)

    model_id = os.environ.get("PYANNOTE_MODEL", "pyannote/speaker-diarization-community-1")
    pipeline = Pipeline.from_pretrained(model_id, token=hf_token)
    if torch.cuda.is_available():
        pipeline.to(torch.device("cuda"))
    pipeline.segmentation_batch_size = 32
    pipeline.embedding_batch_size = 32

    out = pipeline({"waveform": waveform, "sample_rate": 16000}, min_speakers=min_speakers, max_speakers=max_speakers)
    diar = out if isinstance(out, Annotation) else out.exclusive_speaker_diarization
    return [
        {"start": round(seg.start, 3), "end": round(seg.end, 3), "speaker": spk}
        for seg, _, spk in diar.itertracks(yield_label=True)
    ]


def assign_speakers(words: list[dict], turns: list[dict], max_gap: float = 0.5) -> None:
    for w in words:
        ws, we = w["startSec"], w["endSec"]
        best_spk, best_ov = None, 0.0
        for t in turns:
            if t["end"] <= ws:
                continue
            if t["start"] >= we:
                break
            ov = min(we, t["end"]) - max(ws, t["start"])
            if ov > best_ov:
                best_ov, best_spk = ov, t["speaker"]
        if best_spk is None and turns:
            mid = 0.5 * (ws + we)
            nearest = min(turns, key=lambda t: 0.0 if t["start"] <= mid <= t["end"] else min(abs(mid - t["start"]), abs(mid - t["end"])))
            if min(abs(mid - nearest["start"]), abs(mid - nearest["end"])) <= max_gap:
                best_spk = nearest["speaker"]
        w["speaker"] = best_spk or "UNKNOWN"


def _ass_groups(phrases):
    """Join brief adjacent captions without crossing a pause or speaker turn."""
    groups = []
    for phrase in phrases:
        words = phrase.get("words")
        if not words:
            continue
        if groups:
            prev = groups[-1]
            gap = words[0]["startSec"] - prev[-1]["endSec"]
            brief = any(g[-1]["endSec"] - g[0]["startSec"] < 0.45 for g in (prev, words))
            if (brief and 0 <= gap <= 0.25
                    and prev[-1].get("speaker") == words[0].get("speaker")
                    and not prev[-1]["word"].endswith(("?", "!"))
                    and len(" ".join(w["word"] for w in prev + words)) <= 38):
                groups[-1] = prev + words
                continue
        groups.append(words)
    return groups


def export_ass(phrases: list[dict], out_ass: Path) -> None:
    import pysubs2  # type: ignore

    subs = pysubs2.SSAFile()
    subs.info["PlayResX"] = "1080"
    subs.info["PlayResY"] = "1920"
    subs.info["ScaledBorderAndShadow"] = "yes"
    subs.info["WrapStyle"] = "0"
    subs.styles["Calm"] = pysubs2.SSAStyle(
        fontname="DM Sans 550",
        fontsize=68.0,  # libass scales by ascender + descender, not the em square
        primarycolor=pysubs2.Color(252, 250, 245),
        backcolor=pysubs2.Color(0, 0, 0, 65),
        outline=0.0,
        shadow=3.0,
        alignment=pysubs2.Alignment.MIDDLE_CENTER,
        marginl=135,
        marginr=135,
    )
    if __package__:
        from .v2_captions import phrase_motion
    else:
        from v2_captions import phrase_motion

    groups = _ass_groups(phrases)
    for i, words in enumerate(groups):
        start = round(words[0]["startSec"] * 1000)
        end = max(start + 40, round(words[-1]["endSec"] * 1000))
        text = " ".join(w["word"] for w in words)
        text = text.replace("\\", "＼").replace("{", "｛").replace("}", "｝")
        pause = i == 0 or start - groups[i - 1][-1]["endSec"] * 1000 >= 180
        rest = i + 1 == len(groups) or groups[i + 1][0]["startSec"] * 1000 - end >= 180
        rise, lift = phrase_motion((end - start) / 1000, len(words), pause)
        ms = round(1000 * rise)
        motion = r"\pos(540,1282)"
        if ms:
            motion = rf"\move(540,{1282 + lift},540,1282,0,{ms})"
            motion += rf"\fade({191 if pause else 64},0,255,0,{ms},{end-start-min(ms,100) if rest else end-start},{end-start})"
        subs.append(pysubs2.SSAEvent(
            start=start, end=end, style="Calm", text="{" + motion + r"\blur1}" + text,
        ))

    out_ass.parent.mkdir(parents=True, exist_ok=True)
    subs.save(str(out_ass), encoding="utf-8")
    print(f"Exported 9:16 safe-zone ASS captions: {out_ass}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Stabilized word-level transcription & alignment")
    parser.add_argument("media", nargs="?", help="Path to audio or video file")
    parser.add_argument("-o", "--output", required=True, help="Output JSON path")
    parser.add_argument("--script", default=None, help="Known transcript/lyrics for forced alignment or fallback")
    parser.add_argument("--duration", type=float, default=None)
    parser.add_argument("--lang", default="auto", help="auto keeps each speaker's own language. Forcing id turns English speech into invented Indonesian")
    parser.add_argument("--model", default="small")
    parser.add_argument("--max-words", type=int, default=4)
    parser.add_argument("--max-chars", type=int, default=24)
    parser.add_argument("--cpu", action="store_true")
    parser.add_argument("--diarize", action="store_true", help="Attach speaker labels via pyannote.audio (needs hf auth login or HF_TOKEN)")
    parser.add_argument("--min-speakers", type=int, default=None)
    parser.add_argument("--max-speakers", type=int, default=None)
    parser.add_argument("--ass", default=None, help="Also export 9:16 safe-zone phrase ASS file")
    args = parser.parse_args()
    # Forced alignment needs one language. Free transcription follows the speaker.
    auto = args.lang == "auto"
    spoken = dict(language=None, multilingual=True) if auto else dict(language=args.lang)
    if args.diarize:
        if not args.media:
            parser.error("--diarize requires audio or video input")
        from huggingface_hub import get_token
        hf_token = get_token()
        if not hf_token:
            parser.error("Log in with hf auth login or set HF_TOKEN for pyannote speaker diarization.")

    duration = args.duration or (probe_duration(args.media) if args.media else None)
    tokens: list[dict] = []
    phrases: list[dict] = []

    use_stable = False
    if args.media:
        try:
            import stable_whisper  # type: ignore

            use_stable = True
            has_cuda = (not args.cpu) and cuda_ready()
            device = "cuda" if has_cuda else "cpu"
            compute = "float16" if has_cuda else "int8"
            model = stable_whisper.load_faster_whisper(args.model, device=device, compute_type=compute)
            regroup_dsl = f"isp_cm_sp=.* /。/?/？_sg=.4_sl={args.max_chars}+{args.max_words}_cm"

            audio_np = load_audio_16k(args.media)
            if args.script:
                res = model.align(audio_np, args.script, language="id" if auto else args.lang, vad=True, regroup=regroup_dsl)
            else:
                res = model.transcribe(
                    audio_np,
                    **spoken,
                    vad=True,
                    vad_threshold=0.35,
                    suppress_silence=True,
                    regroup=regroup_dsl,
                    batch_size=16 if has_cuda else 1,
                )

            for seg in res.segments:
                seg_words = [
                    {
                        "word": w.word.strip(),
                        "startSec": round(float(w.start), 3),
                        "endSec": round(float(w.end), 3),
                    }
                    for w in seg.words
                    if w.word.strip()
                ]
                if not seg_words:
                    continue
                tokens.extend(seg_words)
                phrases.append({
                    "startSec": seg_words[0]["startSec"],
                    "endSec": seg_words[-1]["endSec"],
                    "setup": " ".join(w["word"] for w in seg_words[:-1]) if len(seg_words) > 1 else "",
                    "highlight": seg_words[-1]["word"],
                    "words": seg_words,
                })
        except ImportError:
            use_stable = False

    if not use_stable:
        if args.media and not args.script:
            from faster_whisper import WhisperModel  # type: ignore

            has_cuda = (not args.cpu) and cuda_ready()
            model = WhisperModel(args.model, device="cuda" if has_cuda else "cpu", compute_type="float16" if has_cuda else "int8")
            audio_np = load_audio_16k(args.media)
            segments, _ = model.transcribe(audio_np, **spoken, word_timestamps=True, vad_filter=True)
            for seg in segments:
                for w in seg.words or []:
                    if w.word.strip():
                        tokens.append({"word": w.word.strip(), "startSec": round(float(w.start), 3), "endSec": round(float(w.end), 3)})
            phrases = group_phrases(tokens, max_words=args.max_words)
        else:
            if not args.script or not duration:
                sys.stderr.write("Provide <media>, or --script plus <media>/--duration.\n")
                sys.exit(1)
            tokens = align_script_proportional(args.script, duration)
            phrases = group_phrases(tokens, max_words=args.max_words)

    if args.diarize:
        turns = run_diarization(args.media, hf_token, args.min_speakers, args.max_speakers)
        assign_speakers(tokens, turns)
        for ph in phrases:
            if ph["words"]:
                ph["speaker"] = ph["words"][0].get("speaker", "UNKNOWN")

    payload = {
        "durationSec": round(duration or (tokens[-1]["endSec"] if tokens else 0), 3),
        "words": tokens,
        "captions": phrases,
    }
    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(tokens)} words ({len(phrases)} phrases, stable_ts={use_stable}) to {out_path}")

    if args.ass:
        export_ass(phrases, Path(args.ass))


if __name__ == "__main__":
    main()
