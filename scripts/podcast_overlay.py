"""Caption-safe editorial accents over a 1080x1920 live shot."""
from functools import lru_cache
from math import cos, sin, pi
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from v2_captions import layout, norm, subtitle_font

ROOT = Path(__file__).resolve().parents[1]
WHITE = "#fff9e9"


def caption_shade(frame, split):
    """Give captions contrast over textured clothing without a solid box."""
    center = 957 if split else 1302
    roi = frame[center-270:center+270]
    falloff = np.cos(np.linspace(-pi/2,pi/2,540,dtype="f"))**2
    roi[:] = (roi * (1-.38*falloff[:,None,None])).astype("uint8")


def ease(x):
    u = min(1, max(0, x))
    return 1-(1-u)**3


def subject(frame, height):
    # Single-frame previews only. Production shares recurrent state across a shot.
    from video_matte import check, refine
    masks, quality = check([(0,frame)],set(),height=height)
    if quality['issues']:
        raise ValueError(quality['issues'])
    return refine(frame,masks[0])[:height]


@lru_cache(24)
def face(size):
    f = ImageFont.truetype(str(ROOT/"public/fonts/dm-sans/DM-Sans.ttf"),size)
    f.set_variation_by_axes([32,950])
    return f


@lru_cache(80)
def lettering(text, size, width, color):
    f = face(size)
    box = f.getbbox(text)
    image = Image.new("RGBA",(max(1,box[2]-box[0]+8),max(1,box[3]-box[1]+8)))
    ImageDraw.Draw(image).text((4-box[0],4-box[1]),text,font=f,fill=color)
    return image.resize((min(width,round(image.width*.87)), image.height), Image.Resampling.LANCZOS)


def word(layer, text, y, size, width, color, progress, center=540):
    if not text.strip() or progress<=0:
        return
    tile = lettering(text.upper(), size, width, color)
    dy = round(34*(1-progress))
    top = round(y-tile.height/2)+dy
    shown = round(tile.height*progress)
    if shown:
        layer.alpha_composite(tile.crop((0,0,tile.width,shown)),(center-tile.width//2,top))


def stroke(draw, points, progress, color, width=6):
    path = points[:max(1,round(progress*len(points)))]
    if len(path)>1:
        draw.line(path,fill=color,width=width,joint="curve")
    return path[-1]


def aircraft(d, x, y, sec, color, pitch):
    def p(a,b):
        return (round(x+a*cos(pitch)-b*sin(pitch)),round(y+b*cos(pitch)+a*sin(pitch)))
    def line(points,c,w):
        d.line([p(*v) for v in points],fill=c,width=w,joint="curve")
    ink="#162029"
    line([(-6,0),(-96,-15),(-108,-39)],color,11)
    line([(4,-15),(4,-46)],WHITE,5)
    for a in (0,pi/2):
        length=88*cos(sec*32+a)
        line([(4-length,-46),(4+length,-46)],WHITE,4)
    for a in (-20,25):
        line([(a,18),(a-6,35)],WHITE,4)
    line([(-43,35),(36,35),(46,29)],WHITE,5)
    d.polygon([p(-45,-6),p(-27,-31),p(24,-31),p(52,-8),p(54,11),p(36,22),p(-31,22)],fill=color)
    d.polygon([p(12,-25),p(22,-25),p(45,-6),p(12,-6)],fill=ink)
    for a in (-22,-5):
        d.polygon([p(a,-23),p(a+11,-23),p(a+11,-6),p(a,-6)],fill=ink)
    for a in (0,pi/2):
        dx,dy=17*cos(sec*26+a),17*sin(sec*26+a)
        line([(-96-dx,-15-dy),(-96+dx,-15+dy)],WHITE,4)


@lru_cache(64)
def underline(text, anchor):
    size, lines = layout(text, max_size=60)
    font = subtitle_font(size)
    for i, words in enumerate(lines):
        x = 540 - font.getlength(" ".join(words))/2
        for w in words:
            if norm(w) == norm(anchor):
                return x, font.getlength(w), 294 + (72*i-36 if lines[1] else 0)
            x += font.getlength(w+" ")


def paint(frame, beat, now, accent, split=False, caption="", matte=None):
    kind = beat["kind"]
    text = beat.get("label",beat["anchor"])
    sub = beat.get("kicker","")
    sec, left = now-beat["start"], beat["end"]-now
    alpha = ease(sec/.19)*ease(left/.22)
    if alpha <= 0:
        return
    u = ease(sec/.4)
    v = ease((sec-.12)/.48)
    # Work in a narrow strip; never apply a global zoom to the host.
    middle = kind=="echo" and split
    bottom = kind=="ink" or (kind=="echo" and not split)
    top,h = (740,440) if middle else (1050,480) if bottom else (0,615)
    if kind=="ink" and split:
        top -= 345
    layer = Image.new("RGBA",(1080,h))
    d = ImageDraw.Draw(layer)
    if kind=="headline":
        word(layer,sub,157,58,620,WHITE,u)
        word(layer,text,293 if sub else 259,248,925,accent,v)
    elif kind=="location":
        # A contour drawn from left to right, followed by the place name.
        ridge=[(132,334),(194,275),(226,293),(302,208),(331,239),(356,225),(450,332)]
        pts=[(x+(a-x)*k/12,y+(b-y)*k/12) for (x,y),(a,b) in zip(ridge,ridge[1:]) for k in range(12)]
        stroke(d,pts,u,accent,8)
        stroke(d,[(302-k*2,208+5*k) for k in range(19)],v,WHITE,4)
        x,y=302,188
        word(layer,text,293,84,472,WHITE,v,716)
        d.ellipse((x-9,y-9,x+9,y+9),fill=accent)
    elif kind=="echo":
        word(layer,text,206 if middle else 76,173 if middle else 114,792,accent,u)
        for s in (-1,1):
            w=lettering(text.upper(),173 if middle else 114,792,accent).width/2+24
            for j in (-1,0,1):
                x=540+s*w
                y=(206 if middle else 76)+j*22
                d.line((x,y,x+s*v*(46-abs(j)*10),y+v*j*19),fill=WHITE,width=6)
    elif kind=="ink":
        mark=underline(caption,beat["anchor"]) if caption else None
        if not mark:
            return
        x,width,y=mark
        stroke(d,[(x+width*j/99,y-5*sin(j*pi/99)-j*.05) for j in range(100)],v,accent,6)
    else:
        q=min(1,max(0,sec/(beat["end"]-beat["start"])))
        q=q*q*(3-2*q)
        path=[(142+7.45*j,357-132*j/100-48*sin(j*pi/100)) for j in range(101)]
        for j in range(0,round(100*q),4):
            d.line(path[j:min(j+3,round(q*100)+1)],fill=WHITE,width=5)
        x,y=path[round(q*100)]
        if kind=="flight":
            aircraft(d,x,y,sec,accent,-.17*cos(q*pi))
        else:
            d.ellipse((x-12,y-12,x+12,y+12),fill=accent)
            word(layer,text,190,90,620,accent,u)
    roi=frame[top:top+h]
    pixels=np.asarray(layer)
    cover=pixels[:,:,3].astype("f")/255
    shade=np.linspace(0,1,h,dtype="f")
    shade=(.78*np.sin(pi*shade)**2 if middle else .12*np.sin(pi*shade)**2 if bottom
           else .9*(1-shade**3)**2)[:,None]
    if beat.get("behind") and not bottom and not middle:
        mask=matte[:h] if matte is not None else subject(frame,h)
        cover*=1-mask
        shade=shade*(1-mask)
    original=roi.astype("f")
    base=original*(1-alpha*shade[:,:,None])
    roi[:]=np.clip(base+(pixels[:,:,2::-1]-base)*(cover*alpha)[:,:,None],0,255).astype("uint8")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install-mask", action="store_true", required=True)
    parser.parse_args()
    from video_matte import session
    session()
