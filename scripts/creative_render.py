"""Shared shot direction, atmospheric compositing, procedural foley and review."""
from functools import lru_cache
from pathlib import Path
from math import pi
import cv2 as cv
import numpy as np
from PIL import Image
from v2_motion import gl_context, ease


@lru_cache(1)
def aircraft_setup():
    ctx = gl_context()
    program = ctx.program(
        vertex_shader="#version 330\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}",
        fragment_shader=Path(__file__).with_name("aircraft.frag").read_text(encoding="utf-8-sig"))
    return program, ctx.vertex_array(program, []), ctx.simple_framebuffer((960,432),components=4)


def aircraft(sec, progress, width):
    program, vao, buf = aircraft_setup()
    buf.use()
    program["turn"] = progress
    program["t"] = sec
    vao.render(vertices=3)
    rgba = np.frombuffer(buf.read(components=4),np.uint8).reshape(432,960,4)
    return Image.fromarray(rgba[::-1]).resize((width,round(width*.45)),Image.Resampling.LANCZOS)


@lru_cache(1)
def haze():
    rng = np.random.default_rng(81)
    field = sum(cv.resize(rng.standard_normal((n,n),dtype="f"),(720,720),interpolation=cv.INTER_CUBIC)
                * (.63**i) for i,n in enumerate((4,8,16,32,64,128)))
    return cv.normalize(field,None,0,1,cv.NORM_MINMAX)


def clouds(h, u, speed=1):
    # Unrelated drift and scale between depth planes avoid a rigid sliding texture.
    field = haze()
    dx = round(80+160*u*speed)
    dy = round(102-44*u*speed)
    return cv.resize(field[dy:dy+460,dx:dx+345],(1080,h))


def mist(bg,u,depth):
    h = len(bg)
    noise = clouds(h,u,depth)
    y = np.linspace(0,1,h,dtype="f")[:,None]
    density = np.exp(-((y-.57+.15*noise)/.19)**2)*np.maximum(0,noise-.18)
    alpha = np.minimum(.8,density*(.48 if depth<1 else .86))[:,:,None]
    bg[:] = bg*(1-alpha)+np.float32([222,219,205])*alpha


def drift(h,sec,left):
    u = min(sec/.43,left/.38)
    if u>=1:
        return 1.
    z = np.clip(u*4.4-2.45*clouds(h,u)-.95*np.linspace(0,1,h,dtype="f")[:,None],0,1)
    return (z*z*(3-2*z))[:,:,None]


@lru_cache(4)
def vignette_mask(h, w):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot((xx - w * 0.5) / (w * 0.62), (yy - h * 0.42) / (h * 0.58))
    return np.clip((r - 0.52) / 0.78, 0.0, 1.0) ** 1.7


def grade(frame, art):
    if not art:
        return
    gray = cv.cvtColor(frame,cv.COLOR_BGR2GRAY)
    cv.addWeighted(frame,.76,cv.cvtColor(gray,cv.COLOR_GRAY2BGR),.24,0,dst=frame)
    # Split tone using a per-channel LUT so skin midtones retain their balance.
    frame[:] = cv.LUT(frame,curve(art["shadow"]))
    vig = float(art.get("vignette", 0))
    if vig > 0.005:
        h, w = frame.shape[:2]
        m = vignette_mask(h, w) * min(0.55, vig)
        frame[:] = np.clip(frame.astype(np.float32) * (1.0 - m[:, :, None]), 0, 255).astype(np.uint8)


@lru_cache(16)
def curve(shadow):
    tint = np.array(list(bytes.fromhex(shadow[1:]))[::-1])
    x = np.arange(256)[:,None,None]/255
    return np.clip(242*x+(1-x)**3*tint*.59,0,255).astype("uint8")


def insert_cues(scenes):
    events = []
    for scene in scenes:
        if scene.get("join") not in (None,"blur","mist","cut","develop"):
            raise ValueError("Choose blur, mist, develop or cut for insert join")
        for cue in scene.get("cues",[]):
            at = float(cue["at"])
            length = float(cue["length"])
            kind = cue["sound"]
            if kind not in ("tap","click","air","motor","chime","rotor") or not (
                    0 <= at and .06 <= length and at+length <= scene["end"]-scene["start"]+.00001):
                raise ValueError("Invalid insert sound or timing")
            events.append(dict(start=scene["start"]+at,end=scene["start"]+at+length,sound=kind))
    return events


def join_shot(source, insert, mode, elapsed, left):
    if mode=="cut":
        return insert
    if mode=="develop":
        # Develop the brightest ink first. Work at low resolution only for
        # the feather mask. Both pictures keep their native detail.
        phase = min(elapsed/.42, left/.32)
        if phase <= 0:
            return source
        if phase >= 1:
            return insert
        h,w=source.shape[:2]
        small=cv.resize(insert,(135,240),interpolation=cv.INTER_AREA)
        light=cv.GaussianBlur(cv.cvtColor(small,cv.COLOR_BGR2GRAY),(15,15),4)
        y=np.linspace(0,1,240,dtype='f')[:,None]
        t=phase*phase*(3-2*phase)
        weight=np.clip(t*2.5+.45*light.astype('f')/255+1.05*y-1.5,0,1)
        a=cv.resize(weight*weight*(3-2*weight),(w,h))[:,:,None]
        return (source*(1-a)+insert*a+.5).astype('uint8')
    if mode=="mist":
        weight = drift(len(insert),elapsed,left)
        return (source*(1-weight)+insert*weight).astype("uint8")
    phase = min(elapsed,left)/.29
    if phase>=1:
        return insert
    if phase<=0:
        return source
    weight = ease(phase)
    mixed = cv.addWeighted(source,1-weight,insert,weight,0)
    radius = round(28*weight*(1-weight))
    if not radius:
        return mixed
    reduced = cv.resize(mixed,(360,640),interpolation=cv.INTER_AREA)
    return cv.resize(cv.GaussianBlur(reduced,(0,0),radius*.65),(1080,1920))


def soundbed(beats, path):
    import soundfile
    from scipy.signal import butter, sosfilt
    events = []
    seen = set()
    for b in beats:
        snd = b.get("sound")
        if not snd:
            continue
        start = float(b.get("takeoff", b["start"]) if snd == "rotor" else b["start"])
        key = (snd, round(start * 20))  # dedupe cues within 50ms window
        if key in seen:
            continue
        seen.add(key)
        events.append(b)
    if not events:
        return None
    rate = 48000
    rng = np.random.default_rng(724)
    bed = np.zeros((round(rate*max(b["end"] for b in events)),2),dtype="f")
    for b in events:
        start = b.get("takeoff",b["start"]) if b["sound"]=="rotor" else b["start"]
        out = bed[round(rate*start):round(rate*b["end"])]
        if b["sound"].startswith("file:"):
            # Procedural recordings made by generate_sfx.py, levelled so none jumps out.
            wave, native = soundfile.read(Path(__file__).resolve().parents[1]/"public/sfx"/(b["sound"][5:]+".wav"),always_2d=True)
            wave = wave[np.minimum(len(wave)-1,np.arange(round(len(wave)*rate/native))*native//rate)]
            wave = np.repeat(wave,2,axis=1)[:len(out),:2] if wave.shape[1]==1 else wave[:len(out),:2]
            fade = np.minimum(1,np.arange(len(wave),0,-1)/2400)[:,None]
            out[:len(wave)] += (wave*fade*.75/max(.05,np.abs(wave).max())).astype("f")
            continue
        t = np.arange(len(out))/rate
        u = t/(len(t)/rate)
        air = sosfilt(butter(2,[80,940],fs=rate,btype="bandpass",output="sos"),rng.standard_normal(len(t)))
        pan = 0
        if b["sound"]=="rotor":
            phase = 2*pi*(24*t+1.8*t*t)
            wave = (air*.65+.09*np.sin(3*phase))*(.5+.5*np.cos(phase))**2
            wave *= np.sin(pi*u)**1.4
            pan = .44*(u-.5)
        elif b["sound"]=="motor":
            phase = 2*pi*(86*t+23*t*u)
            wave = (.087*np.sin(phase)+.046*np.sin(phase*2)+.28*air)*np.sin(pi*u)**1.5
            pan = .55*(u-.5)
        elif b["sound"] in ("click","chime"):
            rate_decay = 9 if b["sound"]=="chime" else 65
            wave = (.12*np.sin(2*pi*694*t)+.067*np.sin(2*pi*1381*t)+air*.4)*np.exp(-rate_decay*t)
            wave *= np.minimum(1,t*950)*np.minimum(1,(1-u)*10)
        elif b["sound"]=="tap":
            wave = (air+.18*np.sin(2*pi*185*t))*np.exp(-32*t)*np.minimum(1,t*800)
        elif b["sound"]=="whoosh":
            # Soft sweeping stereo air burst for wipe bars and transitions
            sweep = sosfilt(butter(2,[140,1800],fs=rate,btype="bandpass",output="sos"),rng.standard_normal(len(t)))
            wave = sweep * 0.75 * (np.sin(pi * u) ** 1.35)
            pan = 0.55 * (u - 0.5)
        elif b["sound"]=="sub":
            # Clean low punch landing (58 -> 32 Hz) without harsh clipping
            freq = 32.0 + 26.0 * np.exp(-t * 14.0)
            phase = 2 * pi * np.cumsum(freq) / rate
            wave = 0.34 * np.sin(phase) * np.exp(-t * 6.5) * np.minimum(1, t * 400)
        else:
            wave = air*.4*np.sin(pi*u)**2
        out[:,0] += wave*(1-pan)
        out[:,1] += wave*(1+pan)
    soundfile.write(path,bed,rate)
    return dict(src=str(path.resolve()),gain=.16)


def review(brief, report, scenes=(), mixed=False):
    beats = (brief or {}).get("beats", [])
    notes = []
    for s in scenes:
        if s["effect"] in ("video", "plate"):
            has_auto_sfx = s["effect"] == "plate" and s.get("sfx", True) is not False
            if not s.get("cues") and not has_auto_sfx and not mixed and not s.get("silenceReason"):
                notes.append(f'{s["start"]}: no sound design or intentional silence recorded')
            if not s.get("craft"):
                notes.append(f'{s["start"]}: inspect material, depth, contact and secondary motion')
            if s.get("join")=="cut" and not s.get("cutReason"):
                notes.append(f'{s["start"]}: check hard cut motivation')
    if beats and not brief.get("art"):
        notes.append("Check visual continuity and document the rejected alternative")
    kinds = [b["kind"] for b in beats]
    if any(a==b for a,b in zip(kinds,kinds[1:])):
        notes.append("Check repeated staging on consecutive beats")
    for b in beats:
        if b.get("sound") and b.get("behind"):
            notes.append(f'{b["start"]}: verify sound still matches any matte fallback')
        if b.get("camera")=="approach" and b["end"]-b.get("takeoff",b["start"])<1.2:
            notes.append(f'{b["start"]}: check time to read depth change')
    for shot in report["motionReview"]:
        if shot["inspectHold"] or shot["inspectEnding"]:
            notes.append(f'{shot["startFrame"]}f: inspect hold or exit against dialogue')
    for mask in report["matteReview"]:
        if mask["issues"]:
            notes.append(f'{mask["start"]}f: redesign skipped foreground beat')
    return dict(inspect=notes,foley=[dict(cue=b["sound"],start=b.get("takeoff",b["start"])
                if b["sound"]=="rotor" else b["start"],end=b["end"]) for b in beats+insert_cues(scenes) if "sound" in b])
