"""Opt-in photographic beats. Coordinates refer to a portrait 1080p edit."""
from functools import lru_cache
from math import cos, pi, sin

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

from podcast_overlay import ROOT, WHITE, ease, face, subject
from v2_captions import subtitle_font
import creative_render as creative


@lru_cache(32)
def display(label, width, height, color):
    font = ImageFont.truetype(str(ROOT/"public/fonts/anton/Anton-Regular.ttf"), 240)
    x,y,r,b = font.getbbox(label)
    mask = Image.new("L",(r-x,b-y))
    ImageDraw.Draw(mask).text((-x,-y),label,font=font,fill=255)
    scale = min(width/mask.width,height/mask.height)
    mask = mask.resize((round(mask.width*scale),round(mask.height*scale)),Image.Resampling.LANCZOS)
    tile = Image.new("RGBA",mask.size,color)
    tile.putalpha(mask)
    return tile


def reveal(layer, tile, center, u):
    h = round(tile.height*u)
    if h:
        layer.alpha_composite(tile.crop((0,0,tile.width,h)),
                              (540-tile.width//2,center+tile.height//2-h))


def prepare_photo(base, beat):
    spec = beat["photo"]
    with Image.open(base/spec["src"]) as image:
        source = np.asarray(ImageOps.exif_transpose(image).convert("RGB"))
    # Map the shadows into deep blue and keep texture in the highlights.
    return np.clip(cv.cvtColor(source,cv.COLOR_RGB2BGR).astype("f")*1.23-49,0,255).astype("uint8")


def landscape(source, focus, height, u, approach=False):
    h,w = source.shape[:2]
    x,y = focus
    scale = max(540/(w*min(x,1-x)),.64*height/h)*(1.02+.075*u)
    peak = height*(.40-.032*u) if height==1920 else 364-27*u
    center = 540
    if approach:
        scale *= 1.13+.38*ease(u)
        center += 202-472*ease(u)
        center = np.clip(center,1080-(1-x)*w*scale+2,x*w*scale-2)
        peak = height*(.375-.15*ease(u))
    matrix = np.float32([[scale,0,center-x*w*scale],[0,scale,peak-y*h*scale]])
    im = cv.warpAffine(source,matrix,(1080,height),borderMode=cv.BORDER_REPLICATE)
    a = np.arange(height,dtype="f")[:,None,None]
    weight = np.clip((a-peak)/(.17*height)+.95,0,1)*np.clip((height*.91-a)/(.26*height),0,1)
    if height < 1920 or approach:
        # Extend the sky above the ridge without stretching clouds into vertical lines.
        sky = cv.resize(cv.GaussianBlur(cv.resize(im,(108, height//10)),(0,0),2.8),(1080,height))
        mix = np.clip((peak-a)/110,0,1)
        im = im*(1-mix)+sky*mix
        weight = (.46+.48*np.clip(a/peak,0,1))*np.clip((height-a)/(height*.49),0,1)
    weight = weight**2*(3-2*weight)
    return (im*weight+np.float32([44,30,15])*(1-weight)).astype("uint8")


def air_taxi(sec, pitch, color):
    # Draw at double resolution. Keep the mast attached while the skids bank.
    image = Image.new("RGBA",(840,440))
    d = ImageDraw.Draw(image)
    ink = "#10293b"
    d.line((190,232,90,109,74,110,108,231,330,262),fill=ink,width=15)
    d.polygon([(88,111),(113,111),(179,194),(474,204),(451,276),(110,228)],fill=color)
    d.polygon([(117,213),(445,230),(445,273),(117,228)],fill="#c87623")
    for x in (196,222):
        d.line((x,194,x-7,234),fill=WHITE,width=13)
    for x in (432,585):
        d.line((x,296,x-22,364),fill=ink,width=13)
    d.line((339,365,643,365,678,349),fill=ink,width=13,joint="curve")
    d.line((471,140,471,65),fill=ink,width=17)
    d.rounded_rectangle((362,106,550,181),radius=33,fill=ink)
    d.rounded_rectangle((401,101,566,155),radius=27,fill=color)
    for x in range(435,494,15):
        d.line((x,111,x-6,133),fill=ink,width=6)
    d.rounded_rectangle((318,137,676,326),radius=94,fill=color)
    d.pieslice((463,142,718,322),-85,109,fill=color)
    d.polygon([(357,286),(694,276),(651,313),(594,325),(409,325)],fill=ink)
    d.line((348,265,702,258),fill=WHITE,width=12)
    for x in (394,477):
        d.rounded_rectangle((x,156,x+66,233),radius=12,fill=ink)
        d.line((x+10,167,x+50,167),fill="#497185",width=6)
    d.polygon([(564,155),(607,156),(655,176),(687,205),(704,238),(565,235)],fill=ink)
    d.polygon([(586,162),(609,163),(654,182),(674,204),(623,196)],fill="#4f7787")
    d.line((599,149,643,238),fill=color,width=8)
    d.ellipse((676,263,701,279),fill=WHITE)
    d.ellipse((147,33,795,95),fill=(19,43,52,45))
    for phase in (0,pi/2):
        a = sec*22+phase
        for x,y,dx,dy,w in [(471,64,327*cos(a),28*sin(a),8),(127,201,61*cos(a),61*sin(a),10)]:
            d.line((x-dx,y-dy,x+dx,y+dy),fill=ink,width=w)
            d.ellipse((x-12,y-12,x+12,y+12),fill=WHITE)
    return image.rotate(pitch,resample=Image.Resampling.BICUBIC).resize((420,220),Image.Resampling.LANCZOS)


def paint_photo(frame, beat, now, color, source, matte=None, clearance=0):
    spec = beat["photo"]
    sec = now-beat["start"]
    left = beat["end"]-now
    u = sec/(left+sec)
    place = beat["kind"]=="location"
    approach = beat.get("camera")=="approach"
    fog = beat.get("transition")=="mist"
    h = 1920 if place or approach else 1320 if matte is not None else 850
    bg = landscape(source,spec["focus"],h,u,approach)
    if fog:
        creative.mist(bg,u,.52)
    layer = Image.new("RGBA",(1080,h))
    d = ImageDraw.Draw(layer)
    if place:
        reveal(layer,display(beat["label"],854,186,WHITE),370,ease(sec/.51))
        if beat.get("kicker"):
            d.text((540,round(553+25*(1-ease((sec-.35)/.4)))),
                   "   ".join(beat["kicker"]),font=face(50),anchor="mm",
                   fill=color+f"{round(255*ease((sec-.35)/.4)):02x}")
        y = round(h*(.40-.032*u))-18
        length = round((y-611)*ease((sec-.56)/.45))
        if length:
            d.line((540,y-length,540,y),fill=color,width=3)
            d.ellipse((532,y-8,548,y+8),fill=color)
        d.text((540,1590),spec["credit"],font=subtitle_font(29),anchor="mm",fill="#bdd0dc")
    elif approach:
        launch = beat.get("takeoff",beat["start"])
        if now >= launch:
            v = (now-launch)/(beat["end"]-launch)
            q = v*(1.18-.18*v)
            x,y = round(72+807*q),round(1030-385*q-104*sin(q*pi))
            size = round(442+383*sin(q*pi*.89))
            heli = creative.aircraft(sec,q,size)
            heli.putalpha(heli.getchannel("A").point(lambda a: round(a*ease(v/.22))))
            layer.alpha_composite(heli,(x-size//2,y-heli.height//2))
    elif now >= beat.get("takeoff",beat["start"]):
        launch = beat.get("takeoff",beat["start"])
        v = (now-launch)/(beat["end"]-launch)
        q = v*(1.18-.18*v)
        def point(v):
            return (round(-190+1170*v),round(375-148*v-65*sin(v*pi)+31*sin(2*pi*v)))
        for j in range(18,int(q*100)-18,4):
            d.line((point(j/100),point((j+2.1)/100)),fill=WHITE,width=5)
        x,y = point(q)
        size = round(340+116*q)
        heli = air_taxi(sec,5*cos(q*pi)-3*sin(q*2*pi),color)
        heli = heli.resize((size,round(size*11/21)),Image.Resampling.LANCZOS)
        layer.alpha_composite(heli,(x-size//2,y-heli.height//2))
    if beat.get("holdEnd"):
        left = 1.
    alpha = creative.drift(h,sec,left) if fog else transition(h,sec,left)
    merge(frame,bg,layer,alpha,not place and beat.get("behind",False),matte,u if fog else None)


def transition(height,sec,left):
    # Let the skyline arrive before the foreground. Reverse the wipe on exit.
    y = np.linspace(0,1,height,dtype="f")[:,None,None]
    mix = np.clip(min(sec/.36,left/.24)*1.8-.8*y,0,1)
    return mix*mix*(3-2*mix)


def merge(frame,bg,layer,alpha,behind,matte=None,fog=None):
    h = len(bg)
    target = np.asarray(Image.alpha_composite(Image.fromarray(bg[:,:,::-1]).convert("RGBA"),layer))
    if fog is not None:
        target = target.copy()
        creative.mist(target[:,:,2::-1],fog,1.35)
        if not np.isscalar(alpha):
            # A passing bright cloud occludes the outgoing shot at the seam.
            veil = 3.3*alpha*(1-alpha)
            frame[:h] = frame[:h]*(1-veil)+np.float32([213,205,183])*veil
    if matte is not None and behind:
        mask = matte[:h]
        fade = np.clip((h-np.arange(h,dtype="f"))/(h*.34),0,1)
        alpha = alpha*(fade*fade*(3-2*fade))[:,None,None]
        # Ambient light wraps the silhouette. Keep the interior skin tone intact.
        rim = np.maximum(0,mask-cv.GaussianBlur(mask,(31,31),6))
        wrap = rim[:,:,None]*alpha*.22
        frame[:h] = frame[:h]*(1-wrap)+bg*wrap
        alpha = alpha * (1-mask[:,:,None])
    elif h != 1920 and frame.shape[0] > h:
        fade = np.clip((h-np.arange(h,dtype="f"))/(h*.47),0,1)
        alpha = alpha*fade[:,None,None]
        if behind:
            alpha = alpha * (1-subject(frame,h)[:,:,None])
    frame[:h] = (frame[:h]*(1-alpha)+target[:,:,2::-1]*alpha).astype("uint8")


def paint_type(frame,beat,now,color,split,matte=None,clearance=0):
    sec,left = now-beat["start"],beat["end"]-now
    echo = beat["kind"]=="echo"
    h = 540 if echo else 760
    layer = Image.new("RGBA",(1080,h))
    d = ImageDraw.Draw(layer)
    alpha = ease(sec/.14)*ease(left/.19)
    label = beat.get("label",beat["anchor"]).upper()
    if echo:
        center = 960 if split else 1180
        roi = frame[center-h//2:center+h//2]
        shade = .92*np.sin(np.linspace(0,pi,h,dtype="f"))[:,None,None]**2
        bg = (roi*(1-shade)+np.float32([39,24,11])*shade).astype("uint8")
        reveal(layer,display(label,780,146,color),270,ease(sec/.24))
        merge(roi,bg,layer,alpha,False)
    else:
        bg = cv.resize(cv.GaussianBlur(cv.resize(frame[:h],(108,76)),(0,0),3),(1080,h))
        bg = cv.addWeighted(bg,.21,np.full_like(bg,(44,30,15)),.85,0)
        bottom = min(350,clearance+10) if clearance else 350
        kicker_y = min(107,bottom//3)
        if beat.get("kicker"):
            line = "  ".join(beat["kicker"])
            font = face(min(47,int(47*570/max(1,face(47).getlength(line)))))
            d.text((540,kicker_y),line,anchor="mm",fill=WHITE,font=font)
            start = font.getlength(line)/2+26
            for sign in (-1,1):
                d.line((540+sign*start,kicker_y,540+sign*(start+85*ease(sec/.5)),kicker_y),fill=color,width=3)
        tile = display(label,850,min(175,bottom-kicker_y-40),color)
        reveal(layer,tile,bottom-tile.height//2,ease((sec-.07)/.45))
        merge(frame,bg,layer,transition(h,sec,left),beat.get("behind",False),matte)
