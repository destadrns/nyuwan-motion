"""Shot-local recurrent matting and temporal checks for portrait overlays."""
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np

MODEL = Path(__file__).resolve().parents[1]/"bin/models/rvm_mobilenetv3_fp32.onnx"
URL = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/" + MODEL.name
DIGEST = "88d4531297118f595bf2fd60f6f566aec2e559393802d1f436c380f0cbbd2828"


@lru_cache(1)
def session(online=True):
    import onnxruntime as ort
    from setup_bins import ensure_model
    ensure_model(MODEL, URL, DIGEST, online, "python scripts/video_matte.py")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    return ort.InferenceSession(str(MODEL),options,providers=["CPUExecutionProvider"])


def stability(gray, matte, previous):
    """Measure matte changes where the underlying shot barely moved."""
    if previous is None:
        return 0.
    old, alpha = previous
    stable = cv.blur(cv.absdiff(old,gray),(5,5)) < 5
    return float(np.mean(stable & (cv.absdiff(alpha,matte)>64)))


def check(frames, cuts, model=None, height=1920, min_headroom=198, hand_window=None):
    model = session() if model is None else model
    names = [i.name for i in model.get_inputs()]
    previous = None
    packed, issues = {}, []
    clearance = 1920
    worst = 0.
    for index, frame in frames:
        if previous is None or index in cuts:
            state = [np.zeros((1,1,1,1),"f")]*4
            previous = None
        rgb = cv.resize(frame,(720,1280),interpolation=cv.INTER_AREA)
        src = rgb[:,:,::-1].transpose(2,0,1)[None].astype("f")/255
        _,a,*state = model.run(None,dict(zip(names,[src,*state,np.array([.375],"f")],strict=True)))
        if not np.isfinite(a).all():
            issues.append([index,"invalid alpha"])
            break
        alpha = cv.convertScaleAbs(np.clip(a[0,0],0,1),alpha=255)
        gray = cv.resize(cv.cvtColor(rgb,cv.COLOR_BGR2GRAY),(180,320))
        small = cv.resize(alpha,(180,320))
        limit = (height+5)//6
        prior = None if previous is None else (previous[0][:limit],previous[1][:limit])
        drift = stability(gray[:limit],small[:limit],prior)
        if hand_window and hand_window[0] <= index <= hand_window[1]:
            drift = max(drift, stability(gray,small,previous))
        previous = gray,small
        worst = max(worst,drift)
        rows = np.flatnonzero((small>128).sum(axis=1)>=5)
        if not len(rows) or not .025 < np.mean(small>128) < .94:
            issues.append([index,"subject missing or mask saturated"])
        elif drift > .009:
            issues.append([index,"unstable stationary edges"])
        else:
            clearance = min(clearance,int(rows[0])*6)
        packed[index] = cv.imencode(".png",alpha,[cv.IMWRITE_PNG_COMPRESSION,1])[1]
    if clearance < min_headroom:
        issues.append([None,"insufficient headroom"])
    return packed,dict(frames=len(packed),headroom=clearance,maxDrift=round(worst,6),issues=issues)


def refine(frame, packed, keep=None):
    # Guided filter at output resolution follows real hair edges without a wide blur.
    mask = cv.resize(cv.imdecode(packed,cv.IMREAD_GRAYSCALE),(1080,1920)).astype("f")/255
    guide = cv.cvtColor(frame,cv.COLOR_BGR2GRAY).astype("f")/255
    def avg(x):
        return cv.blur(x,(9,9))
    x,y = avg(guide),avg(mask)
    slope = (avg(mask*guide)-x*y)/(avg(guide*guide)-x*x+.001)
    result = np.clip((avg(slope)*guide+avg(y-slope*x)-.035)/.94,0,1)
    if keep:
        prop = np.zeros(result.shape,"uint8")
        cv.fillPoly(prop,[np.int32(keep)],255)
        np.maximum(result,cv.GaussianBlur(prop,(13,13),2.4)/255,out=result)
    return result


if __name__ == "__main__":
    session()
