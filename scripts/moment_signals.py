"""Local acoustic and facial movement cues for editorial inspection."""
import subprocess
from pathlib import Path

import numpy as np


def audio_events(path):
    # Stream mono PCM in one-second blocks. Estimate pitch only on periodic frames.
    command = ["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-vn", "-ac", "1",
               "-ar", "8000", "-f", "s16le", "-"]
    levels, pitches = [], []
    bursts = []
    with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
        while chunk := process.stdout.read(16000):
            samples = np.frombuffer(chunk, dtype="<i2").astype(float)
            levels.append(10 * np.log10(1 + np.mean(samples ** 2)))
            # Repeated short pulses are a listening cue, also possible in speech or music.
            if len(samples) == 8000:
                envelope = np.sqrt(np.mean(samples.reshape(40, 200)**2, axis=1))
                active = envelope > max(300, envelope.max() * .35)
                peaks = np.flatnonzero(np.diff(active.astype(int)) == 1)
                if 4 <= len(peaks) <= 8 and np.all((np.diff(peaks) >= 4) & (np.diff(peaks) <= 11)):
                    bursts.append(len(levels)-1)
            frames = samples[:len(samples)//400*400].reshape(-1, 400)[::2]
            if not len(frames):
                pitches.append(0)
                continue
            frames -= frames.mean(axis=1, keepdims=True)
            spectrum = np.fft.rfft(frames, n=800)
            corr = np.fft.irfft(abs(spectrum)**2)
            delays = corr[:, 20:110].argmax(axis=1) + 20
            reliable = corr[np.arange(len(delays)), delays] > .5 * corr[:, 0]
            pitches.append(np.median(8000 / delays[reliable]) if reliable.sum() >= 3 else 0)
        if process.wait():
            raise ValueError("Unable to read source audio")
    for second in bursts:
        yield second, "pulses", "check for laughter or rhythmic sound"
    for second, level in enumerate(levels):
        baseline = np.median(levels[max(0, second-12):second+13])
        if level > baseline + 7 and level > 50:
            yield second, "volume", f"+{level-baseline:.1f} dB"
        if second and min(pitches[second-1], pitches[second]) > 0 and level > 50:
            change = 12 * np.log2(pitches[second] / pitches[second-1])
            if abs(change) > 5:
                yield second, "pitch", f"{change:+.1f} semitones"


def face_events(path):
    import cv2 as cv

    model = Path(__file__).resolve().parents[1] / "bin/models/face_detection_yunet_2023mar.onnx"
    capture = cv.VideoCapture(str(path))
    try:
        if not model.exists() or not capture.isOpened():
            raise ValueError("Use a video with YuNet installed or omit --faces")
        step = max(1, round(capture.get(cv.CAP_PROP_FPS) / 2))
        detector = cv.FaceDetectorYN.create(str(model), "", (640, 360), .65, .3, 10)
        previous = []
        index = 0
        while capture.grab():
            index += 1
            if (index - 1) % step:
                continue
            ok, frame = capture.retrieve()
            if not ok:
                continue
            _, faces = detector.detect(cv.resize(frame, (640, 360)))
            current = []
            for face in faces if faces is not None else []:
                x, y, width, height = face[:4]
                if width < 30:
                    continue
                mouth = np.linalg.norm(face[10:12] - face[12:14]) / width
                current.append((x, y, width, mouth))
                for left, top, size, last in previous:
                    if (abs(x-left) + abs(y-top) < width * .35 and
                            abs(width-size) < width * .15 and abs(mouth-last) > .08):
                        yield capture.get(cv.CAP_PROP_POS_MSEC)/1000, "face", "mouth width change"
                        break
            previous = current
    finally:
        capture.release()


def media_events(path, faces=False):
    events = list(audio_events(path))
    if faces:
        events.extend(face_events(path))
    return events
